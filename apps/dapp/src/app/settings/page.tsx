"use client";

import { Action, erc20Abi, isPasskeyKeystore, toHex, voucherGeneration } from "@qora/sdk";
import { useState } from "react";
import type { Address } from "viem";
import { usePublicClient } from "wagmi";

import { PageHeader } from "@/components/app/page-header";
import { ReviewCard } from "@/components/app/review-card";
import { UnlockPanel } from "@/components/app/unlock-panel";
import { VaultGate } from "@/components/app/vault-gate";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Tile } from "@/components/ui/tile";
import { readCustomTokens, writeCustomTokens } from "@/config/tokens";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions, type PreparedAction } from "@/hooks/use-vault-actions";
import { buildTreeInWorker } from "@/lib/build-tree";
import { isAddress, shortAddress } from "@/lib/format";
import { storage } from "@/lib/storage";
import { useSession } from "@/state/session";

export default function SettingsPage() {
  const state = useVault();
  const actions = useVaultActions(state);
  const lock = useSession((s) => s.lock);

  const [recovery, setRecovery] = useState("");
  const [prepared, setPrepared] = useState<PreparedAction>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [rekeyProgress, setRekeyProgress] = useState(0);
  const [tokenInput, setTokenInput] = useState("");
  const [removeText, setRemoveText] = useState("");
  const client = usePublicClient();

  const run = async (task: () => Promise<void>, ok: string) => {
    setBusy(true);
    setMessage(undefined);
    try {
      await task();
      setMessage({ ok: true, text: ok });
      state.refetch();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message.split("\n")[0] : "Failed" });
    } finally {
      setBusy(false);
    }
  };

  const prepareRecovery = async () => {
    setMessage(undefined);
    try {
      setPrepared(await actions.prepare({ action: Action.SetRecovery, to: recovery.trim() as Address }));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not sign" });
    }
  };

  const rekey = () =>
    run(async () => {
      if (!actions.master || !state.owner) throw new Error("Unlock your keys first");
      const next = state.generation + 1;
      const master = toHex(actions.master);
      const ops = await buildTreeInWorker({ master, generation: next }, (d, t) => setRekeyProgress((d / t) * 0.5));
      const vouchers = await buildTreeInWorker({ master, generation: voucherGeneration(next) }, (d, t) => setRekeyProgress(0.5 + (d / t) * 0.5));
      await actions.rekey(ops, vouchers);
      setRekeyProgress(0);
    }, "Re-keyed: 1,024 fresh keys are active.");

  const rebuildCache = () =>
    run(
      async () => {
        const profile = state.profile;
        if (!actions.master || !state.owner || !profile?.ops || !profile.vouchers) throw new Error("Unlock your keys first");

        if (state.mode === "live") {
          if (!state.opsRoot || !state.voucherRoot || !state.pubSeed || !state.voucherPubSeed) {
            throw new Error("The vault roots are still loading. Try again in a moment.");
          }
          if (
            profile.ops.generation !== state.generation ||
            profile.vouchers.generation !== voucherGeneration(state.generation)
          ) {
            throw new Error("This device holds keys for another tree. Re-key or restore the matching backup.");
          }
        }

        const master = toHex(actions.master);
        const entries = [
          {
            info: profile.ops,
            root: state.opsRoot ?? profile.ops.root,
            pubSeed: state.pubSeed ?? profile.ops.pubSeed,
          },
          {
            info: profile.vouchers,
            root: state.voucherRoot ?? profile.vouchers.root,
            pubSeed: state.voucherPubSeed ?? profile.vouchers.pubSeed,
          },
        ];

        for (const { info, root, pubSeed } of entries) {
          const tree = await buildTreeInWorker({ master, generation: info.generation }, () => undefined);
          if (tree.root.toLowerCase() !== root.toLowerCase()) {
            throw new Error(
              state.mode === "live"
                ? "These words do not match the vault's on-chain keys."
                : "These words do not match this vault's keys.",
            );
          }
          if (tree.pubSeed.toLowerCase() !== pubSeed.toLowerCase()) {
            throw new Error("These words do not match the vault's public seed.");
          }
          storage.setLeaves(state.owner, info.generation, tree.leaves);
        }

        storage.setProfile({
          ...profile,
          ops: { ...profile.ops, root: entries[0].root, pubSeed: entries[0].pubSeed },
          vouchers: { ...profile.vouchers, root: entries[1].root, pubSeed: entries[1].pubSeed },
        });
      },
      state.mode === "live"
        ? "Key cache rebuilt and checked against the on-chain roots."
        : "Key cache rebuilt and checked against the roots.",
    );

  const addToken = () =>
    run(async () => {
      if (!state.chainId || !client) throw new Error("Connect a wallet");
      const address = tokenInput.trim() as Address;
      const [symbol, decimals] = await Promise.all([
        client.readContract({ address, abi: erc20Abi, functionName: "symbol" }),
        client.readContract({ address, abi: erc20Abi, functionName: "decimals" }),
      ]);
      const list = readCustomTokens(state.chainId).filter((t) => t.address.toLowerCase() !== address.toLowerCase());
      writeCustomTokens(state.chainId, [...list, { address, symbol, name: symbol, decimals }]);
      setTokenInput("");
    }, "Token added.");

  const unlocked = Boolean(actions.master);

  return (
    <>
      <PageHeader eyebrow="Settings" title="Keys, recovery and this device" />
      <VaultGate state={state}>
        <div className="grid max-w-[64rem] gap-3 md:grid-cols-2">
          {!unlocked && state.owner && state.profile && (
            <div className="md:col-span-2">
              <UnlockPanel owner={state.owner} profile={state.profile} compact />
            </div>
          )}

          <Tile title="Recovery address">
            <p className="text-ink font-mono">{shortAddress(state.recovery)}</p>
            <p className="text-ink-muted mt-2 text-[0.875rem] leading-[1.55]">After {Math.round(state.inactivityDays)} days without activity, anyone can trigger recovery and every token goes here. Changing it uses one key.</p>
            {prepared ? (
              <div className="mt-5">
                <ReviewCard
                  prepared={prepared}
                  simulated={state.mode === "demo"}
                  busy={busy}
                  onCancel={() => setPrepared(undefined)}
                  onConfirm={() => run(async () => { await actions.execute(prepared, {}); setPrepared(undefined); setRecovery(""); }, "Recovery address updated.")}
                  sentence={<>set the recovery address to <span className="text-ink font-mono">{shortAddress(prepared.to)}</span>.</>}
                />
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <Input label="New recovery address" placeholder="0x…" value={recovery} onChange={(e) => setRecovery(e.target.value)} error={recovery && !isAddress(recovery) ? "Not a valid address" : undefined} />
                <Button onClick={prepareRecovery} disabled={!unlocked || !isAddress(recovery)}>Sign change</Button>
              </div>
            )}
          </Tile>

          <Tile title="Keys" action={<Badge tone="muted">Tree {state.generation}</Badge>}>
            <dl className="grid grid-cols-2 gap-3 text-[0.875rem]">
              <div><dt className="text-ink-quiet">Operation keys used</dt><dd className="text-ink font-mono">{state.nextLeaf} / 1,024</dd></div>
              <div><dt className="text-ink-quiet">ColdNote keys used here</dt><dd className="text-ink font-mono">{state.profile?.voucherCursor ?? 0} / 1,024</dd></div>
            </dl>
            <p className="text-ink-muted mt-4 text-[0.875rem] leading-[1.55]">Re-keying builds a new tree from the same 24 words and authorizes it with your next key.</p>
            {rekeyProgress > 0 && <div className="mt-4"><Progress value={rekeyProgress} /></div>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={rekey} disabled={!unlocked || busy}>{busy && rekeyProgress > 0 ? "Building…" : "Re-key"}</Button>
              <Button variant="ghost" onClick={rebuildCache} disabled={!unlocked || busy}>Rebuild key cache</Button>
            </div>
          </Tile>

          {state.mode === "live" && (
            <Tile title="Tokens">
              <p className="text-ink-muted text-[0.875rem]">Add a BEP-20 token by its contract address. Check the address on BscScan first.</p>
              <div className="mt-4 flex gap-2">
                <Input className="flex-1" label="Token address" placeholder="0x…" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} />
                <Button className="mt-auto" onClick={addToken} disabled={!isAddress(tokenInput) || busy}>Add</Button>
              </div>
            </Tile>
          )}

          <Tile title="This device" action={state.profile?.backedUpAt ? <Badge tone="accent" dot>Backed up</Badge> : <Badge tone="warn" dot>Not backed up</Badge>}>
            <p className="text-ink-muted text-[0.875rem] leading-[1.55]">
              Your vault key is stored here, sealed by {state.profile && isPasskeyKeystore(state.profile.keystore) ? "a passkey" : "your passphrase"}. Removing it does not touch the vault; restore it later from your 24 words or a backup file.
            </p>
            <ButtonLink href="/backup" variant="ghost" className="mt-4 self-start">Back up vault key</ButtonLink>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={lock} disabled={!unlocked}>Lock keys</Button>
              {state.mode === "demo" && state.owner && (
                <Button variant="ghost" onClick={() => { storage.setDemo(state.owner!, undefined); setMessage({ ok: true, text: "Demo vault reset." }); }}>Reset demo vault</Button>
              )}
            </div>
            <div className="border-line mt-6 border-t pt-5">
              <Input label='Type "REMOVE" to delete the vault key from this device' value={removeText} onChange={(e) => setRemoveText(e.target.value)} />
              <Button
                variant="danger"
                className="mt-3"
                disabled={removeText !== "REMOVE"}
                onClick={() => { if (state.owner) { lock(); storage.removeProfile(state.owner); setRemoveText(""); } }}
              >
                Remove keys from this device
              </Button>
            </div>
          </Tile>

          {message && <p className={`md:col-span-2 text-[0.875rem] ${message.ok ? "text-accent" : "text-danger"}`}>{message.text}</p>}
        </div>
      </VaultGate>
    </>
  );
}
