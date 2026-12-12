"use client";

import { Action } from "@qora/sdk";
import { useState } from "react";
import type { Address } from "viem";

import { PageHeader } from "@/components/app/page-header";
import { ReviewCard } from "@/components/app/review-card";
import { TokenSelect } from "@/components/app/token-select";
import { UnlockPanel } from "@/components/app/unlock-panel";
import { VaultGate } from "@/components/app/vault-gate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Pills } from "@/components/ui/pills";
import { Tile } from "@/components/ui/tile";
import { chainName } from "@/config/chains";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions, type PreparedAction } from "@/hooks/use-vault-actions";
import { formatAmount, isAddress, parseAmount, shortAddress } from "@/lib/format";

type Mode = "withdraw" | "send";

export default function SendPage() {
  const state = useVault();
  const actions = useVaultActions(state);
  const [mode, setMode] = useState<Mode>("withdraw");
  const [tokenAddress, setTokenAddress] = useState<string>();
  const [input, setInput] = useState("");
  const [to, setTo] = useState("");
  const [prepared, setPrepared] = useState<PreparedAction>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const selected = state.balances.find((b) => b.token.address === tokenAddress);
  const amount = selected ? parseAmount(input, selected.token.decimals) : undefined;
  const tooMuch = amount !== undefined && selected !== undefined && amount > selected.amount;
  const recipientOk = mode === "withdraw" || isAddress(to);

  const review = async () => {
    setMessage(undefined);
    try {
      if (!selected || !amount) return;
      setPrepared(
        await actions.prepare(
          mode === "withdraw"
            ? { action: Action.Withdraw, token: selected.token.address, amount }
            : { action: Action.Send, token: selected.token.address, to: to.trim() as Address, amount },
        ),
      );
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not sign" });
    }
  };

  const confirm = async () => {
    if (!prepared || !selected) return;
    setBusy(true);
    try {
      await actions.execute(prepared, { symbol: selected.token.symbol, decimals: selected.token.decimals });
      setMessage({ ok: true, text: `Done. Key #${prepared.leaf} is now spent.` });
      setPrepared(undefined);
      setInput("");
      setTo("");
      state.refetch();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message.split("\n")[0] : "Transaction failed" });
    } finally {
      setBusy(false);
    }
  };

  const locked = !actions.master;

  return (
    <>
      <PageHeader eyebrow="Send" title="Move tokens out" lead="Each withdrawal is signed by your wallet and by the next one-time key, which then burns." />
      <VaultGate state={state}>
        <div className="grid max-w-[64rem] gap-3 md:grid-cols-2">
          <Tile title="Details" action={<Pills label="Type" value={mode} onChange={(m) => { setMode(m); setPrepared(undefined); }} options={[{ value: "withdraw", label: "Withdraw" }, { value: "send", label: "Send" }]} />}>
            <div className="space-y-5">
              <TokenSelect balances={state.balances} value={tokenAddress} onChange={(v) => { setTokenAddress(v); setPrepared(undefined); }} />
              <Input
                label="Amount"
                inputMode="decimal"
                placeholder="0.0"
                value={input}
                onChange={(e) => { setInput(e.target.value); setPrepared(undefined); }}
                hint={
                  selected ? (
                    <button type="button" className="text-accent" onClick={() => setInput(formatAmount(selected.amount, selected.token.decimals, 18).replace(/,/g, ""))}>
                      Max {formatAmount(selected.amount, selected.token.decimals)}
                    </button>
                  ) : undefined
                }
                error={input && !amount ? "Enter a positive amount" : tooMuch ? "More than the vault holds" : undefined}
              />
              {mode === "send" ? (
                <Input label="Recipient" placeholder="0x…" value={to} onChange={(e) => { setTo(e.target.value); setPrepared(undefined); }} error={to && !isAddress(to) ? "Not a valid address" : undefined} />
              ) : (
                <p className="text-ink-muted text-[0.875rem]">Withdraws to your wallet {shortAddress(state.owner)}.</p>
              )}
              <Button className="w-full" onClick={review} disabled={locked || !amount || tooMuch || !recipientOk || Boolean(prepared)}>
                Sign with key #{state.nextLeaf}
              </Button>
              {message && <p className={`text-[0.875rem] ${message.ok ? "text-accent" : "text-danger"}`}>{message.text}</p>}
            </div>
          </Tile>

          {locked && state.owner && state.profile ? (
            <UnlockPanel owner={state.owner} profile={state.profile} compact />
          ) : prepared && selected ? (
            <ReviewCard
              prepared={prepared}
              simulated={state.mode === "demo"}
              busy={busy}
              onCancel={() => setPrepared(undefined)}
              onConfirm={confirm}
              sentence={
                <>
                  {mode === "withdraw" ? "withdraw" : "send"}{" "}
                  <span className="text-ink font-mono">{formatAmount(prepared.amount!, selected.token.decimals)} {selected.token.symbol}</span> to{" "}
                  <span className="text-ink font-mono">{shortAddress(mode === "withdraw" ? state.owner : prepared.to)}</span> on {chainName(state.chainId)}.
                </>
              }
            />
          ) : (
            <Tile title="How signing works">
              <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">
                Your device signs the exact token, amount, recipient, network and key number with a WOTS+ one-time key, then checks the signature itself before anything is sent. A copied signature cannot be redirected: changing any field makes it invalid.
              </p>
            </Tile>
          )}
        </div>
      </VaultGate>
    </>
  );
}
