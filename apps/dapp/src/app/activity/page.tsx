"use client";

import { Download, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import { ACTIVITY_ICON, ActivityStatus } from "@/components/app/activity-list";
import { PageHeader } from "@/components/app/page-header";
import { VaultGate } from "@/components/app/vault-gate";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pills } from "@/components/ui/pills";
import { Skeleton } from "@/components/ui/skeleton";
import { Tile } from "@/components/ui/tile";
import { useChainActivity } from "@/hooks/use-chain-activity";
import { useStored } from "@/hooks/use-stored";
import { useVault } from "@/hooks/use-vault";
import { EASE } from "@/lib/motion";
import { storage, type ActivityItem, type ActivityKind } from "@/lib/storage";

type Filter = "all" | "in" | "out" | "vouchers" | "keys";

const GROUPS: Record<Exclude<Filter, "all">, ActivityKind[]> = {
  in: ["deposit", "claim"],
  out: ["withdraw", "send"],
  vouchers: ["voucher", "fund", "claim"],
  keys: ["rekey", "recovery", "create"],
};

const dayLabel = (at: number) => {
  const d = new Date(at);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
};

const toCsv = (items: ActivityItem[]) => {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = items.map((a) => [new Date(a.at).toISOString(), a.kind, a.title, a.detail, a.amount, a.keyIndex, a.hash, a.simulated ? "simulated" : "onchain"].map(esc).join(","));
  return ["time,kind,title,detail,amount,key,tx,status", ...rows].join("\n");
};

/**
 * Full history as a timeline, grouped by day, with type filters and search.
 * Structure from 21st.dev "Audit Log" (https://21st.dev/@corr/components/audit-log).
 */
export default function ActivityPage() {
  const state = useVault();
  const scope = state.mode === "demo" ? "demo" : String(state.chainId ?? 0);
  const local = useStored(() => (state.owner ? storage.getActivity(state.owner, scope) : []), [state.owner, scope]) ?? [];
  const { items, loading, error, live } = useChainActivity(state, local);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((a) => (filter === "all" || GROUPS[filter].includes(a.kind)) && (!q || `${a.title} ${a.detail} ${a.amount ?? ""} ${a.hash ?? ""}`.toLowerCase().includes(q)));
  }, [items, filter, query]);

  const groups = useMemo(() => {
    const out: { day: string; items: ActivityItem[] }[] = [];
    for (const a of visible) {
      const day = dayLabel(a.at);
      const last = out[out.length - 1];
      if (last?.day === day) last.items.push(a);
      else out.push({ day, items: [a] });
    }
    return out;
  }, [visible]);

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(visible)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `qora-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        eyebrow="Activity"
        title="Every key, every move"
        lead={live ? "Everything your vault has done on BNB Chain, plus what this device signed offline. Each outbound action names the one-time key it burned." : "What this device has done with your vault. Each outbound action names the one-time key it burned."}
        action={items.length > 0 ? <Button variant="ghost" onClick={exportCsv}><Download className="size-4" />Export CSV</Button> : undefined}
      />
      <VaultGate state={state}>
        <Tile className="max-w-[56rem]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="max-w-full overflow-x-auto">
              <Pills
                label="Filter"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "in", label: "In" },
                  { value: "out", label: "Out" },
                  { value: "vouchers", label: "ColdNotes" },
                  { value: "keys", label: "Keys" },
                ]}
              />
            </div>
            <label className="border-line bg-code focus-within:border-accent/70 ml-auto flex h-10 min-w-[12rem] flex-1 items-center gap-2 rounded-full border px-4 transition-colors sm:max-w-[16rem]">
              <Search className="text-ink-quiet size-4 shrink-0" />
              <span className="sr-only">Search activity</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="text-ink placeholder:text-ink-quiet w-full bg-transparent text-[0.875rem] outline-none" />
            </label>
          </div>

          {error && <p className="text-danger mt-4 text-[0.8125rem]">{error}</p>}
          <div className="mt-6">
            {loading ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading history">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-4">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center py-14 text-center">
                <span className="bg-surface-strong text-ink-muted grid size-14 place-items-center rounded-full">
                  <ACTIVITY_ICON.create className="size-6" />
                </span>
                <p className="font-display text-ink mt-4 text-[0.9375rem] tracking-[0.06em] uppercase">Nothing yet</p>
                <p className="text-ink-muted mt-1 max-w-[22rem] text-[0.875rem]">Deposits, sends, ColdNotes and re-keys made from this device show up here.</p>
                <ButtonLink href="/deposit" className="mt-5">Make a deposit</ButtonLink>
              </div>
            ) : visible.length === 0 ? (
              <p className="text-ink-quiet py-10 text-center text-[0.875rem]">Nothing matches this filter.</p>
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                {groups.map((g) => (
                  <motion.section key={g.day} layout className="mb-6 last:mb-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <h2 className="font-display text-ink-quiet bg-page/0 mb-2 text-[0.6875rem] tracking-[0.14em] uppercase">{g.day}</h2>
                    <ol className="relative">
                      {g.items.map((a, i) => {
                        const Icon = ACTIVITY_ICON[a.kind];
                        return (
                          <motion.li
                            key={a.id}
                            layout
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 8) * 0.035, duration: 0.35, ease: EASE } }}
                            exit={{ opacity: 0, x: 8, transition: { duration: 0.15 } }}
                            className="relative flex gap-4 py-3"
                          >
                            {i < g.items.length - 1 && <span className="bg-line absolute top-12 bottom-0 left-[1.125rem] w-px" aria-hidden />}
                            <span className="border-line bg-page-raised text-ink relative z-[1] grid size-9 shrink-0 place-items-center rounded-full border">
                              <Icon className="size-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                <p className="text-ink text-[0.9375rem]">{a.title}</p>
                                <time className="text-ink-quiet font-mono text-[0.75rem]" dateTime={new Date(a.at).toISOString()}>
                                  {new Date(a.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                                </time>
                              </div>
                              <p className="text-ink-muted mt-0.5 text-[0.8125rem]">{a.detail}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {a.amount && <span className="text-ink font-mono text-[0.8125rem] tabular-nums">{a.amount}</span>}
                                {a.keyIndex !== undefined && <span className="border-line text-ink-muted rounded-full border px-2 py-0.5 font-mono text-[0.6875rem]">key #{a.keyIndex}</span>}
                                <ActivityStatus item={a} chainId={state.chainId} />
                              </div>
                            </div>
                          </motion.li>
                        );
                      })}
                    </ol>
                  </motion.section>
                ))}
              </AnimatePresence>
            )}
          </div>
        </Tile>
      </VaultGate>
    </>
  );
}
