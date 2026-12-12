import { ArrowDownToLine, ArrowUpFromLine, ExternalLink, KeyRound, LifeBuoy, Search, ShieldCheck, Ticket, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Badge, Panel, Segmented } from "@/components/ui/primitives";
import type { ActivityKind } from "@/data/mock";
import { EASE } from "@/lib/util";
import { useApp } from "@/store/app";

const ICON: Record<ActivityKind, LucideIcon> = {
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

type Filter = "all" | "in" | "out" | "vouchers" | "keys";
const GROUPS: Record<Exclude<Filter, "all">, ActivityKind[]> = {
  in: ["deposit", "claim"],
  out: ["withdraw", "send"],
  vouchers: ["voucher", "fund", "claim"],
  keys: ["rekey", "recovery", "create"],
};

const day = (at: number) => {
  const d = new Date(at);
  if (d.toDateString() === new Date().toDateString()) return "Today";
  if (d.toDateString() === new Date(Date.now() - 86_400_000).toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

/** Timeline grouped by day with filters. Structure after 21st.dev "Audit Log" (corr). */
export const Activity = () => {
  const activity = useApp((s) => s.activity);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const out: { day: string; items: typeof activity }[] = [];
    for (const a of activity) {
      if (filter !== "all" && !GROUPS[filter].includes(a.kind)) continue;
      if (q && !`${a.title} ${a.detail} ${a.amount ?? ""}`.toLowerCase().includes(q.toLowerCase())) continue;
      const d = day(a.at);
      const last = out[out.length - 1];
      if (last?.day === d) last.items.push(a);
      else out.push({ day: d, items: [a] });
    }
    return out;
  }, [activity, filter, q]);

  return (
    <>
      <PageHeader eyebrow="Activity" title="Every key, every move" lead="Each outbound action names the one-time key it burned. Offline ColdNotes are listed until they are claimed." />
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Filter" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "in", label: "In" }, { value: "out", label: "Out" }, { value: "vouchers", label: "ColdNotes" }, { value: "keys", label: "Keys" }]} />
          <label className="border-line bg-code focus-within:border-accent/70 ml-auto flex h-9 w-64 items-center gap-2 rounded-full border px-3.5 transition-colors">
            <Search className="text-ink-quiet size-3.5" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search activity" className="text-ink placeholder:text-ink-quiet w-full bg-transparent text-[0.8125rem] outline-none" />
          </label>
        </div>

        <div className="mt-6">
          {groups.length === 0 && <p className="text-ink-quiet py-10 text-center text-[0.875rem]">Nothing matches.</p>}
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.map((g) => (
              <motion.section key={g.day} layout className="mb-6 last:mb-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h2 className="font-display text-ink-quiet mb-1 text-[0.625rem] tracking-[0.16em] uppercase">{g.day}</h2>
                <ol>
                  {g.items.map((a, i) => {
                    const Icon = ICON[a.kind];
                    return (
                      <motion.li key={a.id} layout className="group relative flex gap-4 rounded-[0.75rem] px-2 py-3 transition-colors hover:bg-surface" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 8) * 0.035, duration: 0.35, ease: EASE } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                        {i < g.items.length - 1 && <span className="bg-line absolute top-12 -bottom-1 left-[1.625rem] w-px" aria-hidden />}
                        <span className="border-line bg-page-raised text-ink relative z-[1] grid size-9 shrink-0 place-items-center rounded-full border">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="text-ink text-[0.9375rem]">{a.title}</p>
                            <time className="text-ink-quiet font-mono text-[0.75rem]">{new Date(a.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
                          </div>
                          <p className="text-ink-muted text-[0.8125rem]">{a.detail}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {a.amount && <span className="text-ink font-mono text-[0.8125rem]">{a.amount}</span>}
                            {a.key !== undefined && <span className="border-line text-ink-muted rounded-full border px-2 py-0.5 font-mono text-[0.6875rem]">key #{a.key}</span>}
                            {a.offline ? <Badge tone="info">Offline</Badge> : a.hash ? <span className="text-ink-quiet inline-flex items-center gap-1 font-mono text-[0.6875rem]">{a.hash}<ExternalLink className="size-3 opacity-0 transition-opacity group-hover:opacity-100" /></span> : null}
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </ol>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      </Panel>
    </>
  );
};
