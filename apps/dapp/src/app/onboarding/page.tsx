"use client";

import { generateMnemonic, masterFromMnemonic, toHex, validateMnemonic, voucherGeneration } from "@qora/sdk";
import { FileUp, Fingerprint, KeyRound, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Address } from "viem";

import { ConnectButton } from "@/components/app/connect-button";
import { PageHeader } from "@/components/app/page-header";
import { UnlockPanel } from "@/components/app/unlock-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Pills } from "@/components/ui/pills";
import { Progress } from "@/components/ui/progress";
import { Steps } from "@/components/ui/steps";
import { Tile } from "@/components/ui/tile";
import { INACTIVITY_DAYS } from "@/config/contracts";
import { useMounted } from "@/hooks/use-mounted";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions } from "@/hooks/use-vault-actions";
import { buildTreeInWorker } from "@/lib/build-tree";
import { isAddress } from "@/lib/format";
import { EASE } from "@/lib/motion";
import { PasskeyUnsupported, passkeySupport } from "@/lib/passkey";
import { storage } from "@/lib/storage";
import { readBackupFile, sealVaultKey, type Seal } from "@/lib/vault-key";
import { useSession } from "@/state/session";

const STEPS = [{ title: "Vault key" }, { title: "Deploy" }];
type Source = "new" | "restore";

/**
 * Two steps. 1: a vault key is generated on this device (or restored) and
 * sealed with a passkey or a passphrase, then its 2,048 one-time keys are
 * built. 2: the vault is deployed. Writing the 24 words down happens later on
 * /backup, so the first run stays short.
 */
export default function OnboardingPage() {
  const mounted = useMounted();
  const router = useRouter();
  const state = useVault();
  const actions = useVaultActions(state);
  const unlock = useSession((s) => s.unlock);
  const master = useSession((s) => (state.owner && s.unlockedFor === state.owner.toLowerCase() ? s.master : undefined));

  const [step, setStep] = useState(0);
  const [source, setSource] = useState<Source>("new");
  const [support, setSupport] = useState<"yes" | "no" | "unknown">("unknown");
  const [method, setMethod] = useState<"passkey" | "passphrase">("passkey");
  const [pass1, setPass1] = useState("");
  const [pass2, setPass2] = useState("");
  const [words, setWords] = useState("");
  const [backupText, setBackupText] = useState<string>();
  const [backupPass, setBackupPass] = useState("");
  const [progress, setProgress] = useState({ label: "", value: 0 });
  const [recovery, setRecovery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void passkeySupport().then((s) => {
      setSupport(s);
      if (s === "no") setMethod("passphrase");
    });
  }, []);

  // Resume: keys already built on this device → deploy.
  useEffect(() => {
    if (mounted && state.profile?.ops && state.profile.vouchers) setStep(1);
  }, [mounted, state.profile]);

  if (!mounted) return null;

  if (state.mode === "disconnected")
    return (
      <>
        <PageHeader eyebrow="Set up" title="Create your vault" lead="Sign in or connect the wallet that will own the vault." />
        <Tile className="max-w-[32rem] p-8">
          <ConnectButton large />
        </Tile>
      </>
    );

  const owner = state.owner as Address;

  const build = async (mnemonic: string, seal: Seal, backedUp: boolean) => {
    setProgress({ label: seal.kind === "passkey" ? "Waiting for passkey" : "Encrypting", value: 0.01 });
    const keystore = await sealVaultKey(mnemonic, seal, owner);
    storage.setProfile({ version: 1, owner, keystore, voucherCursor: 0, createdAt: Date.now(), backedUpAt: backedUp ? Date.now() : undefined });
    const m = masterFromMnemonic(mnemonic);
    unlock(owner, m);
    const masterHex = toHex(m);
    const ops = await buildTreeInWorker({ master: masterHex, generation: 0 }, (d, t) => setProgress({ label: "Building operation keys", value: (d / t) * 0.5 }));
    const vouchers = await buildTreeInWorker({ master: masterHex, generation: voucherGeneration(0) }, (d, t) => setProgress({ label: "Building ColdNote keys", value: 0.5 + (d / t) * 0.5 }));
    storage.setLeaves(owner, ops.generation, ops.leaves);
    storage.setLeaves(owner, vouchers.generation, vouchers.leaves);
    storage.setProfile({
      ...storage.getProfile(owner)!,
      ops: { generation: ops.generation, root: ops.root, pubSeed: ops.pubSeed },
      vouchers: { generation: vouchers.generation, root: vouchers.root, pubSeed: vouchers.pubSeed },
    });
    setStep(1);
  };

  const createKey = async () => {
    setBusy(true);
    setError(undefined);
    try {
      let mnemonic: string;
      let backedUp = false;
      if (source === "new") {
        mnemonic = generateMnemonic();
      } else if (backupText) {
        mnemonic = (await readBackupFile(backupText, backupPass)).mnemonic;
        backedUp = true;
      } else {
        mnemonic = words.trim().toLowerCase().split(/\s+/).join(" ");
        if (!validateMnemonic(mnemonic)) throw new Error("That is not a valid 24-word vault key.");
        backedUp = true;
      }
      if (method === "passphrase") {
        if (pass1.length < 10) throw new Error("Use at least 10 characters.");
        if (pass1 !== pass2) throw new Error("The passphrases do not match.");
      }
      await build(mnemonic, method === "passkey" ? { kind: "passkey" } : { kind: "passphrase", passphrase: pass1 }, backedUp);
      setPass1("");
      setPass2("");
      setWords("");
    } catch (e) {
      setProgress({ label: "", value: 0 });
      if (e instanceof PasskeyUnsupported) {
        setMethod("passphrase");
        setSupport("no");
        setError(e.message);
      } else if (e instanceof Error && e.name === "NotAllowedError") setError("The passkey prompt was closed. Try again, or use a passphrase.");
      else setError(e instanceof Error ? e.message.split("\n")[0] : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const deploy = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const target = recovery.trim();
      if (!isAddress(target)) throw new Error("Enter a valid recovery address.");
      await actions.createVault(target);
      storage.setProfile({ ...storage.getProfile(owner)!, recovery: target });
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message.split("\n")[0] : "Deployment failed");
    } finally {
      setBusy(false);
    }
  };

  const passkeyOk = support !== "no";
  const ready =
    (source === "new" || (backupText ? backupPass.length > 0 : words.trim().split(/\s+/).length === 24)) && (method === "passkey" || (pass1.length >= 10 && pass1 === pass2));

  return (
    <>
      <PageHeader
        eyebrow="Set up"
        title="Create your vault"
        lead="Two steps. Your vault gets its own key, separate from your wallet, so a stolen wallet alone can never move your funds."
        action={state.mode === "demo" ? <Badge tone="warn" dot>Demo mode</Badge> : undefined}
      />
      <div className="mb-8 max-w-[32rem]">
        <Steps items={STEPS} current={step} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.32, ease: EASE }} className="grid max-w-[52rem] gap-3 md:grid-cols-[1.2fr_1fr]">
          {step === 0 && (
            <>
              <Tile
                title="Your vault key"
                action={<Pills label="Source" value={source} onChange={(v) => { setSource(v); setError(undefined); }} options={[{ value: "new", label: "New" }, { value: "restore", label: "Restore" }]} />}
              >
                {source === "new" ? (
                  <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">
                    We generate a new vault key on this device. It signs every withdrawal together with your wallet, and it never leaves this device.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">Restore from your 24 words or from an encrypted backup file.</p>
                    {backupText ? (
                      <>
                        <p className="text-ink flex items-center gap-2 text-[0.875rem]"><FileUp className="text-accent size-4" />Backup file loaded <button type="button" className="text-ink-quiet hover:text-ink ml-auto text-[0.75rem] underline" onClick={() => setBackupText(undefined)}>Remove</button></p>
                        <Input label="Backup passphrase" type="password" value={backupPass} onChange={(e) => setBackupPass(e.target.value)} />
                      </>
                    ) : (
                      <>
                        <textarea
                          value={words}
                          onChange={(e) => setWords(e.target.value)}
                          rows={4}
                          spellCheck={false}
                          autoComplete="off"
                          aria-label="24 words"
                          placeholder="word1 word2 … word24"
                          className="border-line bg-code text-ink placeholder:text-ink-quiet focus:border-accent/70 w-full rounded-panel border p-3 font-mono text-[0.9375rem] outline-none"
                        />
                        <button type="button" onClick={() => fileInput.current?.click()} className="font-display text-ink-muted hover:text-accent inline-flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] uppercase">
                          <FileUp className="size-3.5" /> Use a backup file instead
                        </button>
                        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBackupText(await f.text()); }} />
                      </>
                    )}
                  </div>
                )}

                <p className="font-display text-ink-muted mt-6 text-[0.6875rem] tracking-[0.14em] uppercase">Protect it on this device</p>
                <div role="radiogroup" aria-label="Protection" className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    { v: "passkey" as const, icon: Fingerprint, title: "Passkey", text: passkeyOk ? "Face, fingerprint or Windows Hello. Recommended." : "Not available in this browser." },
                    { v: "passphrase" as const, icon: KeyRound, title: "Passphrase", text: "Works everywhere. 10+ characters." },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      role="radio"
                      aria-checked={method === o.v}
                      disabled={o.v === "passkey" && !passkeyOk}
                      onClick={() => setMethod(o.v)}
                      className={`rounded-tile border p-4 text-left transition-colors disabled:opacity-40 ${method === o.v ? "border-accent/60 bg-accent/[0.07]" : "border-line hover:border-line-strong"}`}
                    >
                      <o.icon className={`size-5 ${method === o.v ? "text-accent" : "text-ink-muted"}`} />
                      <p className="text-ink mt-2 text-[0.9375rem]">{o.title}</p>
                      <p className="text-ink-quiet mt-0.5 text-[0.8125rem]">{o.text}</p>
                    </button>
                  ))}
                </div>
                {method === "passkey" && (
                  <p className="text-ink-quiet mt-3 text-[0.75rem] leading-[1.5]">
                    A passkey that does not sync (some Windows Hello setups) is tied to this device. If the device is lost, the 24-word backup is the only way back. Back it up right after setup.
                  </p>
                )}
                <AnimatePresence initial={false}>
                  {method === "passphrase" && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <div className="grid gap-4 pt-4 sm:grid-cols-2">
                        <Input label="Passphrase" type="password" autoComplete="new-password" value={pass1} onChange={(e) => setPass1(e.target.value)} hint="10+ characters" />
                        <Input label="Repeat" type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} error={pass2 && pass1 !== pass2 ? "Does not match" : undefined} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {progress.value > 0 && (
                  <div className="mt-6">
                    <div className="text-ink-muted mb-2 flex justify-between text-[0.8125rem]">
                      <span>{progress.label}</span>
                      <span className="font-mono tabular-nums">{Math.round(progress.value * 2048).toLocaleString("en-US")} / 2,048</span>
                    </div>
                    <Progress value={progress.value} />
                  </div>
                )}
                {error && <p className="text-danger mt-4 text-[0.875rem]">{error}</p>}
                <Button className="mt-6 self-start" onClick={createKey} disabled={busy || !ready}>
                  {method === "passkey" ? <Fingerprint className="size-4" /> : <ShieldCheck className="size-4" />}
                  {busy ? "Working…" : source === "new" ? "Create vault key" : "Restore vault key"}
                </Button>
              </Tile>

              <Tile title="Why a second key">
                <ul className="text-ink-muted space-y-3 text-[0.875rem] leading-[1.55]">
                  <li><span className="text-ink">Your wallet</span> signs the transaction. <span className="text-ink">Your vault key</span> signs what it is allowed to do. The vault needs both.</li>
                  <li>The vault key uses only hash functions (WOTS+, keccak256), so a stolen or quantum-broken wallet key alone moves nothing.</li>
                  <li>It is not derived from your wallet or your sign-in. That is what keeps the two keys independent.</li>
                  <li>Back it up after setup: write down 24 words or save an encrypted file.</li>
                </ul>
              </Tile>
            </>
          )}

          {step === 1 && (
            master || state.exists ? (
              <Tile title={state.exists ? "Vault ready" : "Deploy your vault"} className="md:col-span-2">
                {state.exists ? (
                  <>
                    <p className="text-ink-muted text-[0.9375rem]">This wallet already has a vault, and this device now holds its key.</p>
                    <Button className="mt-6 self-start" onClick={() => router.push("/")}>Open vault</Button>
                  </>
                ) : (
                  <>
                    <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">
                      2,048 one-time keys are ready. Only their two Merkle roots go on chain. Choose where funds go if this vault ever sits unused for {INACTIVITY_DAYS} days.
                    </p>
                    <Input
                      className="mt-6"
                      label="Recovery address"
                      hint={`Receives everything after ${INACTIVITY_DAYS} days of inactivity`}
                      placeholder="0x…"
                      value={recovery}
                      onChange={(e) => setRecovery(e.target.value)}
                      error={recovery && !isAddress(recovery) ? "Not a valid address" : undefined}
                    />
                    {isAddress(recovery) && recovery.toLowerCase() === owner.toLowerCase() && (
                      <p className="text-warn mt-2 text-[0.8125rem]">This is the owner wallet. A separate wallet protects you if this one is compromised.</p>
                    )}
                    {error && <p className="text-danger mt-3 text-[0.875rem]">{error}</p>}
                    <Button className="mt-6 self-start" onClick={deploy} disabled={busy || !isAddress(recovery)}>
                      {busy ? "Deploying…" : state.mode === "demo" ? "Create demo vault" : "Deploy vault"}
                    </Button>
                    {state.mode === "demo" && <p className="text-ink-quiet mt-3 text-[0.8125rem]">Qora contracts are not live on this network yet. The demo vault uses your real keys and simulated balances.</p>}
                  </>
                )}
              </Tile>
            ) : (
              state.profile && <div className="md:col-span-2"><UnlockPanel owner={owner} profile={state.profile} compact /></div>
            )
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
