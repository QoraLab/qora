"use client";

import { ArrowDownToLine, ArrowUpFromLine, KeyRound, LifeBuoy, ShieldCheck, Ticket, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";

import { Badge } from "@/components/ui/badge";
import { explorerFor } from "@/config/chains";
import { timeAgo } from "@/lib/format";
import { fadeUp, stagger } from "@/lib/motion";
import type { ActivityItem, ActivityKind } from "@/lib/storage";

export const ACTIVITY_ICON: Record<ActivityKind, LucideIcon> = {
  deposit: ArrowDownToLine,
  claim: ArrowDownToLine,
  withdraw: ArrowUpFromLine,
  send: ArrowUpFromLine,
  rekey: KeyRound,
  voucher: Ticket,
  fund: Ticket,
  recovery: LifeBuoy,
  create: ShieldCheck,
};

export const ActivityStatus = ({ item, chainId }: { item: ActivityItem; chainId?: number }) =>
  item.simulated ? (
    <Badge tone="warn">Simulated</Badge>
  ) : item.hash ? (
    <a href={`${explorerFor(chainId)}/tx/${item.hash}`} target="_blank" rel="noreferrer" className="font-display text-accent text-[0.625rem] tracking-[0.12em] uppercase hover:underline">
      BscScan ↗
    </a>
  ) : (
    <Badge tone="info">Offline</Badge>
  );

/** Compact activity rows for the dashboard. Layout from 21st.dev "Web3Bento" activity tile. */
export const ActivityList = ({ items, chainId, limit = 6 }: { items: ActivityItem[]; chainId?: number; limit?: number }) => {
  if (items.length === 0) return <p className="text-ink-quiet py-6 text-center text-[0.875rem]">No activity yet.</p>;
  return (
    <motion.ul className="-mx-2 -my-1" variants={stagger(0.04, 0.1)} initial="hidden" animate="show">
      {items.slice(0, limit).map((a) => {
        const Icon = ACTIVITY_ICON[a.kind];
        return (
          <motion.li key={a.id} layout variants={fadeUp} className="hover:bg-surface-strong flex items-center gap-3 rounded-[0.75rem] px-2 py-2.5 transition-colors">
            <span className="bg-surface-strong text-ink grid size-9 shrink-0 place-items-center rounded-[0.625rem]">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-ink truncate text-[0.875rem]">{a.title}</p>
              <p className="text-ink-quiet truncate text-[0.75rem]">
                {a.detail} · {timeAgo(a.at)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {a.amount && <p className="text-ink font-mono text-[0.8125rem] tabular-nums">{a.amount}</p>}
              <ActivityStatus item={a} chainId={chainId} />
            </div>
          </motion.li>
        );
      })}
    </motion.ul>
  );
};
