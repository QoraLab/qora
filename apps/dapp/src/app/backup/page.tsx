"use client";

import { isPasskeyKeystore } from "@qora/sdk";
import { CircleCheck, Download, Eye, Fingerprint, PenLine } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/page-header";
import { VaultGate } from "@/components/app/vault-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tile } from "@/components/ui/tile";
import { useVault } from "@/hooks/use-vault";
import { EASE } from "@/lib/motion";
import { storage } from "@/lib/storage";
import { downloadJson, makeBackupFile, openVaultKey } from "@/lib/vault-key";

const pick4 = () => {
  const s = new Set<number>();
  while (s.size < 4) s.add(Math.floor(Math.random() * 24));
  return [...s].sort((a, b) => a - b);
};

/**
 * Backing up the vault key, after setup instead of during it. Two ways:
 * write the 24 words down (checked with four of them), or download the words
 * encrypted with a passphrase. Either marks the vault key as backed up.
 */
export default function BackupPage() {
  const state = useVault();
  const profile = state.profile;
  const [mnemonic, setMnemonic] = useState<string>();
  const [unlockPass, setUnlockPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState<number[]>();
  const [answers, setAnswers] = useState(["", "", "", ""]);
  const [filePass1, setFilePass1] = useState("");
  const [filePass2, setFilePass2] = useState("");

  const passkey = profile ? isPasskeyKeystore(profile.keystore) : false;
  const words = mnemonic?.split(" ") ?? [];

  const markBackedUp = () => {
    const current = state.owner && storage.getProfile(state.owner);
    if (current) storage.setProfile({ ...current, backedUpAt: Date.now() });
  };

  const reveal = async () => {
    if (!profile) return;
    setBusy(true);
    setError(undefined);
    try {
      setMnemonic(await openVaultKey(profile.keystore, unlockPass));
      setUnlockPass("");
    } catch (e) {
      setError(e instanceof Error ? (e.name === "NotAllowedError" ? "The passkey prompt was closed." : e.message) : "Could not open the vault key");
    } finally {
      setBusy(false);
    }
  };

  const check = () => {
    if (!confirming) return;
    if (!confirming.every((p, i) => answers[i].trim().toLowerCase() === words[p])) return setError("One or more words do not match your list.");
    markBackedUp();
    setConfirming(undefined);
    setError(undefined);
    toast.success("Backup confirmed", { description: "Keep the paper away from your wallet's seed phrase." });
  };

  const download = async () => {
    if (!mnemonic || !state.owner) return;
    if (filePass1.length < 10 || filePass1 !== filePass2) return setError("Use matching passphrases of 10+ characters.");
    const file = await makeBackupFile(mnemonic, filePass1, state.owner);
    downloadJson(`qora-vault-key-${state.owner.slice(2, 8).toLowerCase()}.json`, file);
    markBackedUp();
    setFilePass1("");
    setFilePass2("");
    setError(undefined);
    toast.success("Encrypted backup saved", { description: "Store it somewhere other than this device, and remember its passphrase." });
  };

  return (
    <>
      <PageHeader
        eyebrow="Backup"
        title="Back up your vault key"
        lead="If this device is lost, your 24 words or an encrypted backup file restore the vault key on any other device. Without either, your funds wait 180 days for the recovery address."
        action={profile?.backedUpAt ? <Badge tone="accent" dot>Backed up {new Date(profile.backedUpAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</Badge> : <Badge tone="warn" dot>Not backed up</Badge>}
      />
      <VaultGate state={state}>
        {!mnemonic ? (
          <Tile className="max-w-[30rem]" title="Open your vault key">
            <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">Shown only on this screen, never sent anywhere. Make sure nobody can see your display.</p>
            {passkey ? (
              <Button className="mt-5 w-full" onClick={reveal} disabled={busy}><Fingerprint className="size-4" />{busy ? "Waiting for passkey…" : "Open with passkey"}</Button>
            ) : (
              <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); void reveal(); }}>
                <Input label="Passphrase" type="password" value={unlockPass} onChange={(e) => setUnlockPass(e.target.value)} />
                <Button type="submit" className="w-full" disabled={busy || !unlockPass}><Eye className="size-4" />{busy ? "Opening…" : "Open"}</Button>
              </form>
            )}
            {error && <p className="text-danger mt-3 text-[0.875rem]">{error}</p>}
          </Tile>
        ) : (
          <div className="grid max-w-[64rem] gap-3 md:grid-cols-2">
            <Tile title="Option 1 · Write down 24 words" action={<PenLine className="text-ink-quiet size-4" />}>
              <AnimatePresence mode="wait">
                {confirming ? (
                  <motion.div key="confirm" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}>
                    <p className="text-ink-muted text-[0.9375rem]">Enter these four words from your paper copy.</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {confirming.map((p, i) => (
                        <Input key={p} label={`Word #${p + 1}`} autoComplete="off" spellCheck={false} value={answers[i]} onChange={(e) => setAnswers((a) => a.map((v, j) => (j === i ? e.target.value : v)))} />
                      ))}
                    </div>
                    <div className="mt-5 flex gap-2">
                      <Button onClick={check} disabled={answers.some((a) => !a.trim())}><CircleCheck className="size-4" />Confirm</Button>
                      <Button variant="ghost" onClick={() => setConfirming(undefined)}>Back to words</Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="words" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -16 }}>
                    <ol className="grid grid-cols-3 gap-2 max-sm:grid-cols-2">
                      {words.map((w, i) => (
                        <motion.li key={`${i}-${w}`} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: i * 0.025, duration: 0.3, ease: EASE }} className="border-line bg-code flex items-baseline gap-2 rounded-panel border px-3 py-2">
                          <span className="text-ink-quiet w-5 font-mono text-[0.75rem] tabular-nums">{i + 1}</span>
                          <span className="text-ink font-mono text-[0.9375rem]" data-selectable>{w}</span>
                        </motion.li>
                      ))}
                    </ol>
                    <p className="text-ink-quiet mt-4 text-[0.8125rem] leading-[1.5]">Paper only. No photos, no cloud notes. Keep it apart from your wallet's seed phrase: anyone holding both can empty the vault.</p>
                    <Button className="mt-5" onClick={() => { setAnswers(["", "", "", ""]); setConfirming(pick4()); }}>I wrote them down</Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </Tile>

            <Tile title="Option 2 · Encrypted backup file" action={<Download className="text-ink-quiet size-4" />}>
              <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">Saves the 24 words in a file encrypted with a passphrase you choose (PBKDF2, 600,000 rounds, AES-256-GCM). Keep the file and the passphrase in different places.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Input label="File passphrase" type="password" autoComplete="new-password" value={filePass1} onChange={(e) => setFilePass1(e.target.value)} hint="10+ characters" />
                <Input label="Repeat" type="password" autoComplete="new-password" value={filePass2} onChange={(e) => setFilePass2(e.target.value)} error={filePass2 && filePass1 !== filePass2 ? "Does not match" : undefined} />
              </div>
              <Button className="mt-5 self-start" onClick={download} disabled={filePass1.length < 10 || filePass1 !== filePass2}><Download className="size-4" />Download backup file</Button>
              {error && <p className="text-danger mt-3 text-[0.875rem]">{error}</p>}
            </Tile>
          </div>
        )}
      </VaultGate>
    </>
  );
}
