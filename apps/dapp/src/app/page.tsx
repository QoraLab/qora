"use client";

import { ArrowDownToLine, ArrowRight, Send, Ticket, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { ActivityList } from "@/components/app/activity-list";
import { PageHeader } from "@/components/app/page-header";
import { UnlockPanel } from "@/components/app/unlock-panel";
import { VaultGate } from "@/components/app/vault-gate";
import { Welcome } from "@/components/app/welcome";
import { AnimatedDigits, CountUp } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy";
import { Progress } from "@/components/ui/progress";
import { Tile } from "@/components/ui/tile";
import { chainName, explorerFor } from "@/config/chains";
import { useChainActivity } from "@/hooks/use-chain-activity";
import { useStored } from "@/hooks/use-stored";
import { useVault } from "@/hooks/use-vault";
import { formatAmount, shortAddress } from "@/lib/format";
import { fadeUp, stagger } from "@/lib/motion";
import { storage } from "@/lib/storage";
import { useSession } from "@/state/session";

const KEYS = 1024;
/** Warn once 900 keys are used; re-keying itself costs one key. */
const REKEY_AT = KEYS - 900;

export default function VaultPage() {
  const state = useVault();
  const scope = state.mode === "demo" ? "demo" : String(state.chainId ?? 0);
  const localActivity = useStored(() => (state.owner ? storage.getActivity(state.owner, scope) : []), [state.owner, scope]) ?? [];
  const { items: activity } = useChainActivity(state, localActivity);
  const unlocked = useSession((s) => Boolean(state.owner && s.unlockedFor === state.owner.toLowerCase()));

  if (state.mode === "disconnected") return <Welcome />;

  const left = KEYS - state.nextLeaf;
  const reserveTone = left < 50 ? "danger" : left <= REKEY_AT ? "warn" : "accent";
  const idleDays = state.lastActivity ? (Date.now() - state.lastActivity) / 86_400_000 : 0;
  const recoveryIn = Math.max(0, Math.ceil(state.inactivityDays - idleDays));
  const held = state.balances.filter((b) => b.amount > 0n);

  return (
    <>
      <PageHeader
        eyebrow={state.mode === "demo" ? "Demo vault" : "Your vault"}
        title="Lose the key. Keep the vault."
        lead="Every withdrawal needs your wallet and a one-time hash-based key. Keys burn after one use."
      />
      <VaultGate state={state}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {state.profile && !state.profile.backedUpAt && (
            <Tile className="border-warn/40 bg-warn/[0.06] md:col-span-2 lg:col-span-4">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <TriangleAlert className="text-warn size-5 shrink-0" />
                  <p className="text-ink-soft text-[0.9375rem] leading-[1.5]">
                    Your vault key is not backed up. If this device is lost, funds wait {Math.round(state.inactivityDays)} days for the recovery address. It takes a minute.
                  </p>
                </div>
                <ButtonLink href="/backup" className="w-full sm:ml-auto sm:w-auto">Back up now</ButtonLink>
              </div>
            </Tile>
          )}

          {left <= REKEY_AT && (
            <Tile className="border-warn/40 bg-warn/[0.06] md:col-span-2 lg:col-span-4">
              <div className="flex flex-wrap items-center gap-4">
                <TriangleAlert className="text-warn size-5 shrink-0" />
                <p className="text-ink-soft flex-1 text-[0.9375rem]">
                  {left} one-time keys left. Re-key soon: it moves the vault to 1,024 fresh keys from the same 24 words.
                </p>
                <ButtonLink href="/settings" variant="ghost">Re-key</ButtonLink>
              </div>
            </Tile>
          )}

          <Tile className="md:col-span-2" title="Vault" action={state.mode === "demo" ? <Badge tone="warn" dot>Simulated</Badge> : <Badge tone="accent" dot>{chainName(state.chainId)}</Badge>}>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-ink font-mono text-[1.25rem] tabular-nums">{shortAddress(state.vault)}</p>
              {state.vault && <CopyButton value={state.vault} />}
              {state.vault && state.mode === "live" && (
                <a href={`${explorerFor(state.chainId)}/address/${state.vault}`} target="_blank" rel="noreferrer" className="font-display text-accent text-[0.6875rem] tracking-[0.12em] uppercase">
                  BscScan ↗
                </a>
              )}
            </div>
            <p className="text-ink-muted mt-2 text-[0.875rem]">
              Owner {shortAddress(state.owner)} · {held.length} token{held.length === 1 ? "" : "s"} held · tree {state.generation}
            </p>
            <div className="mt-6 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
              <ButtonLink href="/deposit" className="max-sm:px-2"><ArrowDownToLine className="size-4 max-sm:hidden" />Deposit</ButtonLink>
              <ButtonLink href="/send" variant="ghost" className="max-sm:px-2"><Send className="size-4 max-sm:hidden" />Send</ButtonLink>
              <ButtonLink href="/coldnotes" variant="ghost" className="max-sm:px-2"><Ticket className="size-4 max-sm:hidden" />ColdNotes</ButtonLink>
            </div>
          </Tile>

          <Tile title="Key reserve" action={<span className="text-ink-quiet font-mono text-[0.75rem]">WOTS+ · h=10</span>}>
            <p className="text-ink font-mono text-[2.5rem] leading-none">
              <CountUp value={left} />
              <span className="text-ink-quiet text-[1rem]"> / {KEYS.toLocaleString("en-US")}</span>
            </p>
            <p className="text-ink-muted mt-2 text-[0.8125rem]">One-time keys left. Next: #{state.nextLeaf}</p>
            <div className="mt-auto pt-5">
              <Progress value={left / KEYS} tone={reserveTone} />
            </div>
          </Tile>

          <Tile title="Recovery">
            <p className="text-ink font-mono text-[1rem]">{shortAddress(state.recovery)}</p>
            <p className="text-ink-muted mt-2 text-[0.8125rem] leading-[1.5]">
              After {Math.round(state.inactivityDays)} days with no activity, anyone can send everything here.
            </p>
            <Link href="/recover" className="group mt-auto flex items-end justify-between gap-2 pt-5 text-[0.8125rem]">
              <span>
                <CountUp value={recoveryIn} className="text-ink font-mono text-[1.5rem]" />
                <span className="text-ink-quiet"> days until recovery opens</span>
              </span>
              <ArrowRight className="text-ink-muted group-hover:text-accent size-4 transition-[color,transform] group-hover:translate-x-0.5" />
            </Link>
          </Tile>

          <Tile className="md:col-span-2 lg:row-span-2" title="Balances" action={<span className="text-ink-quiet text-[0.75rem]">In vault · ColdNote budget</span>}>
            {state.balances.length === 0 ? (
              <p className="text-ink-quiet py-6 text-center text-[0.875rem]">No tokens configured for this network. Add one in Settings.</p>
            ) : (
              <motion.ul variants={stagger(0.05, 0.15)} initial="hidden" animate="show" className="divide-line divide-y">
                {state.balances.map(({ token, amount, budget }) => (
                  <motion.li key={token.address} variants={fadeUp} className="flex items-center gap-4 py-3">
                    <span className="bg-surface-strong font-display text-ink grid size-10 shrink-0 place-items-center rounded-full text-[0.6875rem] tracking-[0.04em]">
                      {token.symbol.slice(0, 4)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-ink text-[0.9375rem]">{token.symbol}</p>
                      <p className="text-ink-quiet truncate text-[0.75rem]">{token.name}</p>
                    </div>
                    <div className="text-right">
                      <AnimatedDigits value={formatAmount(amount, token.decimals)} className="text-ink font-mono text-[1rem]" />
                      {budget > 0n && <p className="text-ink-quiet font-mono text-[0.75rem] tabular-nums">+{formatAmount(budget, token.decimals)} ColdNotes</p>}
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </Tile>

          <Tile
            className="md:col-span-2"
            title="Activity"
            action={
              activity.length > 0 ? (
                <Link href="/activity" className="font-display text-ink-muted hover:text-accent text-[0.6875rem] tracking-[0.12em] uppercase transition-colors">
                  View all
                </Link>
              ) : undefined
            }
          >
            <ActivityList items={activity} chainId={state.chainId} limit={5} />
          </Tile>

          {state.owner && state.profile && !unlocked && (
            <div className="md:col-span-2">
              <UnlockPanel owner={state.owner} profile={state.profile} compact />
            </div>
          )}
        </div>
      </VaultGate>
    </>
  );
}
