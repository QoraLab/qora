"use client";

import { erc20Abi, qoraVaultAbi } from "@qora/sdk";
import { FastForward, LifeBuoy, LockOpen, Timer } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { Address } from "viem";
import { useReadContracts } from "wagmi";

import { PageHeader } from "@/components/app/page-header";
import { AnimatedDigits } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tile } from "@/components/ui/tile";
import { INACTIVITY_DAYS } from "@/config/contracts";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions } from "@/hooks/use-vault-actions";
import { formatAmount, isAddress, shortAddress } from "@/lib/format";
import { SOFT_SPRING } from "@/lib/motion";
import { storage } from "@/lib/storage";

const DAY = 86_400_000;
const pad = (n: number, size = 2) => String(Math.max(0, n)).padStart(size, "0");

/** Ring that fills as the inactivity window runs out. */
const Ring = ({ value, open }: { value: number; open: boolean }) => {
  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 160 160" className="size-40 -rotate-90" aria-hidden>
      <circle cx="80" cy="80" r={r} fill="none" stroke="var(--line)" strokeWidth="8" />
      <motion.circle
        cx="80"
        cy="80"
        r={r}
        fill="none"
        stroke={open ? "var(--accent)" : "var(--info)"}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }}
        transition={SOFT_SPRING}
      />
    </svg>
  );
};

/**
 * Recovery: after the inactivity period anyone may sweep a vault to the
 * recovery address its owner fixed. Works for your own vault or any other.
 */
export default function RecoverPage() {
  const state = useVault();
  const actions = useVaultActions(state);
  const [target, setTarget] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!target && state.vault) setTarget(state.vault);
  }, [state.vault, target]);

  const valid = isAddress(target);
  const own = valid && state.vault?.toLowerCase() === target.toLowerCase();
  const demo = state.mode === "demo";
  const tokens = state.balances.map((b) => b.token);

  const reads = useReadContracts({
    allowFailure: true,
    contracts: (valid && state.mode === "live"
      ? [
          { address: target as Address, abi: qoraVaultAbi, functionName: "recovery" },
          { address: target as Address, abi: qoraVaultAbi, functionName: "lastActivity" },
          { address: target as Address, abi: qoraVaultAbi, functionName: "inactivityPeriod" },
          ...tokens.map((t) => ({ address: t.address, abi: erc20Abi, functionName: "balanceOf", args: [target as Address] }) as const),
        ]
      : []) as never,
    query: { enabled: valid && state.mode === "live" },
  });

  const info = useMemo(() => {
    if (!valid) return undefined;
    if (demo) {
      if (!own) return undefined;
      return {
        recovery: state.recovery,
        last: state.lastActivity ?? now,
        periodMs: state.inactivityDays * DAY,
        balances: state.balances.map((b) => ({ token: b.token, amount: b.amount + b.budget })),
      };
    }
    const r = (reads.data ?? []) as readonly { status: string; result?: unknown }[];
    const val = <T,>(i: number) => (r[i]?.status === "success" ? (r[i].result as T) : undefined);
    const last = val<bigint>(1);
    if (last === undefined) return undefined;
    return {
      recovery: val<Address>(0),
      last: Number(last) * 1000,
      periodMs: Number(val<bigint>(2) ?? BigInt(INACTIVITY_DAYS * 86_400)) * 1000,
      balances: tokens.map((token, i) => ({ token, amount: val<bigint>(3 + i) ?? 0n })),
    };
  }, [valid, demo, own, state, reads.data, tokens, now]);

  const opensAt = info ? info.last + info.periodMs : 0;
  const remaining = Math.max(0, opensAt - now);
  const open = Boolean(info) && remaining === 0;
  const elapsed = info ? 1 - remaining / info.periodMs : 0;
  const d = Math.floor(remaining / DAY);
  const h = Math.floor((remaining % DAY) / 3_600_000);
  const m = Math.floor((remaining % 3_600_000) / 60_000);
  const s = Math.floor((remaining % 60_000) / 1000);
  const held = info?.balances.filter((b) => b.amount > 0n) ?? [];

  const trigger = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await actions.recover(target as Address, held.map((b) => b.token.address));
      state.refetch();
    } catch {
      /* explained by the toast */
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Recovery"
        title="When a vault goes quiet"
        lead={`If a vault sees no activity for ${INACTIVITY_DAYS} days, anyone can send its tokens to the recovery address its owner fixed. Nobody can choose where they go.`}
      />
      <div className="grid max-w-[64rem] gap-3 md:grid-cols-5">
        <Tile className="md:col-span-3" title="Vault">
          <Input label="Vault address" placeholder="0x…" value={target} onChange={(e) => setTarget(e.target.value.trim())} error={target && !valid ? "Not a valid address" : undefined} hint={own ? "Your vault" : undefined} />

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative grid place-items-center">
              <Ring value={elapsed} open={open} />
              <span className={`absolute grid size-14 place-items-center rounded-full ${open ? "bg-accent/15 text-accent" : "bg-info/10 text-info"}`}>
                {open ? <LockOpen className="size-6" /> : <Timer className="size-6" />}
              </span>
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              {info ? (
                <>
                  <p className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">{open ? "Recovery is open" : "Recovery opens in"}</p>
                  <AnimatedDigits value={`${pad(d, 3)}:${pad(h)}:${pad(m)}:${pad(s)}`} label={`${d} days ${h} hours ${m} minutes`} className="text-ink mt-2 font-mono text-[2.25rem] leading-none max-sm:text-[1.875rem]" />
                  <p className="text-ink-quiet mt-1 font-mono text-[0.6875rem] tracking-[0.2em]">DAYS HRS MIN SEC</p>
                  <p className="text-ink-muted mt-4 text-[0.875rem]">
                    Last activity {new Date(info.last).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · sends to <span className="text-ink font-mono">{shortAddress(info.recovery)}</span>
                  </p>
                </>
              ) : (
                <p className="text-ink-muted text-[0.9375rem]">
                  {!valid ? "Enter a vault address." : demo ? "Demo mode can only show your own demo vault." : state.mode === "disconnected" ? "Connect a wallet to read the vault from BNB Chain." : reads.isLoading ? "Reading the vault…" : "No Qora vault found at this address."}
                </p>
              )}
            </div>
          </div>
        </Tile>

        <Tile className="md:col-span-2" title="Will be sent" action={open ? <Badge tone="accent" dot>Open</Badge> : info ? <Badge tone="info" dot>Locked</Badge> : undefined}>
          {held.length === 0 ? (
            <p className="text-ink-quiet py-6 text-center text-[0.875rem]">{info ? "Nothing to recover." : "—"}</p>
          ) : (
            <ul className="divide-line divide-y">
              {held.map(({ token, amount }) => (
                <li key={token.address} className="flex justify-between py-2.5 text-[0.9375rem]">
                  <span className="text-ink-soft">{token.symbol}</span>
                  <span className="text-ink font-mono tabular-nums">{formatAmount(amount, token.decimals)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto space-y-2 pt-6">
            <Button className="w-full" onClick={trigger} disabled={!open || busy || held.length === 0 || state.mode === "disconnected"}>
              <LifeBuoy className="size-4" />
              {busy ? "Recovering…" : demo ? "Trigger recovery (simulated)" : "Trigger recovery"}
            </Button>
            {demo && own && !open && state.owner && (
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => {
                  // Demo only: pretend the vault has been idle for the whole period.
                  const v = storage.getDemo(state.owner!);
                  if (v) storage.setDemo(state.owner!, { ...v, lastActivity: Date.now() - state.inactivityDays * DAY - 1000 });
                }}
              >
                <FastForward className="size-4" /> Skip {INACTIVITY_DAYS} days (demo)
              </Button>
            )}
            <p className="text-ink-quiet text-[0.75rem] leading-[1.5]">Any owner action, such as a deposit or a withdrawal, resets the clock.</p>
          </div>
        </Tile>
      </div>
    </>
  );
}
