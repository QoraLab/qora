"use client";

import { erc20Abi } from "@qora/sdk";
import Link from "next/link";
import { useState } from "react";
import type { Address } from "viem";
import { useReadContract } from "wagmi";

import { PageHeader } from "@/components/app/page-header";
import { TokenSelect } from "@/components/app/token-select";
import { VaultGate } from "@/components/app/vault-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tile } from "@/components/ui/tile";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions } from "@/hooks/use-vault-actions";
import { formatAmount, parseAmount } from "@/lib/format";

export default function DepositPage() {
  const state = useVault();
  const actions = useVaultActions(state);
  const [tokenAddress, setTokenAddress] = useState<string>();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const selected = state.balances.find((b) => b.token.address === tokenAddress);
  const walletBalance = useReadContract({
    address: tokenAddress as Address | undefined,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: state.owner ? [state.owner] : undefined,
    query: { enabled: Boolean(tokenAddress && state.owner && state.mode === "live") },
  });
  const amount = selected ? parseAmount(input, selected.token.decimals) : undefined;
  const tooMuch = state.mode === "live" && amount !== undefined && walletBalance.data !== undefined && amount > walletBalance.data;

  const submit = async () => {
    if (!selected || !amount) return;
    setBusy(true);
    setMessage(undefined);
    try {
      await actions.deposit(selected.token.address, selected.token.symbol, selected.token.decimals, amount);
      setMessage({ ok: true, text: `Deposited ${formatAmount(amount, selected.token.decimals)} ${selected.token.symbol}${state.mode === "demo" ? " (simulated)" : ""}.` });
      setInput("");
      state.refetch();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message.split("\n")[0] : "Deposit failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Deposit" title="Move tokens into your vault" lead="Deposits need only your wallet: tokens can come in freely, and only leave with a one-time signature." />
      <VaultGate state={state}>
        {state.profile && !state.profile.backedUpAt && (
          <p className="border-warn/40 bg-warn/[0.06] text-ink-soft mb-3 max-w-[60rem] rounded-tile border px-4 py-3 text-[0.875rem]">
            Back up your vault key before depositing large amounts.{" "}
            <Link href="/backup" className="text-accent underline underline-offset-2">Back up now</Link>
          </p>
        )}
        <div className="grid max-w-[60rem] gap-3 md:grid-cols-[1fr_20rem]">
          <Tile title="Deposit" action={state.mode === "demo" ? <Badge tone="warn" dot>Simulated</Badge> : undefined}>
            <div className="space-y-5">
              <TokenSelect balances={state.balances} value={tokenAddress} onChange={setTokenAddress} />
              <Input
                label="Amount"
                inputMode="decimal"
                placeholder="0.0"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                hint={
                  state.mode === "live" && selected && walletBalance.data !== undefined ? (
                    <button type="button" className="text-accent" onClick={() => setInput(formatAmount(walletBalance.data!, selected.token.decimals, 18).replace(/,/g, ""))}>
                      Wallet {formatAmount(walletBalance.data, selected.token.decimals)} · Max
                    </button>
                  ) : undefined
                }
                error={input && !amount ? "Enter a positive amount" : tooMuch ? "More than your wallet holds" : undefined}
              />
              <Button onClick={submit} disabled={!amount || tooMuch || busy} className="w-full">
                {busy ? "Depositing…" : state.mode === "live" ? "Approve and deposit" : "Deposit (simulated)"}
              </Button>
              {message && <p className={`text-[0.875rem] ${message.ok ? "text-accent" : "text-danger"}`}>{message.text}</p>}
            </div>
          </Tile>
          <Tile title="What happens">
            <ol className="text-ink-muted list-decimal space-y-3 pl-5 text-[0.875rem] leading-[1.55] marker:text-accent">
              <li>Your wallet approves the vault for this amount (first time per token).</li>
              <li>The vault pulls the tokens and mints a receipt that cannot be transferred or approved.</li>
              <li>To take them out, you will sign with your next one-time key.</li>
            </ol>
          </Tile>
        </div>
      </VaultGate>
    </>
  );
}
