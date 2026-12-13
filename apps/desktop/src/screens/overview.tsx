import { ArrowDownToLine, ArrowUpRight, CircleCheck, CircleDashed, KeyRound, ShieldCheck, Ticket, TrendingUp } from "lucide-react";
import { motion } from "motion/react";

import { AnimatedDigits, CountUp } from "@/components/ui/animated-number";
import { AreaChart, Sparkline } from "@/components/ui/charts";
import { PageHeader, Private } from "@/components/ui/page-header";
import { Badge, Button, Panel, Ring, TokenMark } from "@/components/ui/primitives";
import { HISTORY } from "@/data/mock";
import { ago, cn, fadeUp, num, short, stagger, usd } from "@/lib/util";
import { totalUsd, useApp } from "@/store/app";

const DAY = 86_400_000;
const labels = HISTORY.map((_, i) => new Date(Date.now() - (HISTORY.length - 1 - i) * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" }));

export const Overview = () => {
  const { assets, activity, usedKeys, lastActivity, settings, go, devices, live, vault, recovery, inactivityDays } = useApp();
  const total = totalUsd(assets);
  // The last point is always the live total, so the chart and the headline agree.
  const series = [...HISTORY.slice(0, -1), total];
  const change = ((total - series[0]) / series[0]) * 100;
  const left = 1024 - usedKeys;
  const recoveryIn = Math.max(0, Math.ceil(inactivityDays - (Date.now() - lastActivity) / DAY));
  const checks = [
    { ok: Boolean(recovery), label: "Recovery address set", detail: short(recovery) },
    { ok: true, label: "24-word backup confirmed", detail: "During setup" },
    { ok: settings.autoLockMinutes > 0, label: "Auto-lock on", detail: settings.autoLockMinutes ? `After ${settings.autoLockMinutes} min` : "Off" },
    { ok: devices.filter((d) => d.signsVouchers).length <= 1, label: "One ColdNote-signing device", detail: "Prevents key reuse" },
    { ok: left > 124, label: "Key reserve healthy", detail: `${left} left` },
  ];
  const score = checks.filter((c) => c.ok).length;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Good to see you"
        lead="Your vault, its one-time keys and its recovery clock, as of this moment."
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => go("vouchers")}><Ticket className="size-4" />ColdNote</Button>
            <Button onClick={() => go("send")}><ArrowUpRight className="size-4" />Send</Button>
          </div>
        }
      />

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-8 max-[1100px]:col-span-12" title={live ? "Vault holdings" : "Vault value"} action={<Badge tone={live ? "accent" : "warn"} dot>{live ? "Live · BNB Chain" : "Preview data"}</Badge>}>
          <div className="flex items-end gap-4">
            <p className="font-display text-ink text-[2.75rem] leading-none">
              {live ? (
                <>
                  <CountUp value={assets.filter((a) => a.amount > 0).length} /> <span className="text-ink-muted text-[1.25rem]">tokens</span>
                </>
              ) : (
                <Private hidden={settings.hideBalances}>
                  <AnimatedDigits value={usd(total)} />
                </Private>
              )}
            </p>
            {!live && (
              <span className={cn("mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[0.75rem]", change >= 0 ? "bg-accent/15 text-accent" : "bg-danger/15 text-danger")}>
                <TrendingUp className="size-3" /> {change >= 0 ? "+" : ""}
                {change.toFixed(2)}% · 30d
              </span>
            )}
          </div>
          {!live && (
            <div className="mt-5">
              <AreaChart values={series} labels={labels} />
            </div>
          )}
          {live && (
            <p className="text-ink-muted mt-4 text-[0.875rem]">
              Vault <span className="text-ink font-mono">{short(vault)}</span>. USD prices are not loaded on the desktop; amounts are shown per token.
            </p>
          )}
        </Panel>

        <Panel className="col-span-4 max-[1100px]:col-span-5" title="Key reserve" action={<span className="text-ink-quiet font-mono text-[0.6875rem]">WOTS+ · h=10</span>}>
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <Ring value={left / 1024} size={168} stroke={10} tone={left < 50 ? "danger" : left <= 124 ? "warn" : "accent"}>
              <div className="text-center">
                <CountUp value={left} className="font-display text-ink text-[2.25rem] leading-none" />
                <p className="text-ink-quiet mt-1 text-[0.6875rem] tracking-[0.12em] uppercase">of 1,024 left</p>
              </div>
            </Ring>
            <p className="text-ink-muted text-center text-[0.8125rem]">
              Next signature uses key <span className="text-accent font-mono">#{usedKeys}</span>
            </p>
            <Button variant="ghost" size="sm" onClick={() => go("keys")}><KeyRound className="size-3.5" />View key map</Button>
          </div>
        </Panel>

        <Panel className="col-span-7 max-[1100px]:order-4 max-[1100px]:col-span-12" title="Assets" action={<button type="button" onClick={() => go("assets")} className="font-display text-ink-muted hover:text-accent text-[0.625rem] tracking-[0.14em] uppercase">All assets</button>}>
          <motion.ul variants={stagger(0.05, 0.2)} initial="hidden" animate="show" className="divide-line -my-1 divide-y">
            {assets.map((a) => (
              <motion.li key={a.symbol} variants={fadeUp} className="flex items-center gap-4 py-3">
                <TokenMark symbol={a.symbol} />
                <div className="min-w-0 flex-1">
                  <p className="text-ink text-[0.9375rem]">{a.symbol}</p>
                  <p className="text-ink-quiet truncate text-[0.75rem]">{a.name}</p>
                </div>
                {!live && <Sparkline values={a.spark} up={a.change >= 0} />}
                <div className="w-32 text-right">
                  <p className="text-ink font-mono text-[0.9375rem] tabular-nums"><Private hidden={settings.hideBalances}>{num(a.amount)}</Private></p>
                  {!live && <p className="text-ink-quiet font-mono text-[0.75rem] tabular-nums"><Private hidden={settings.hideBalances}>{usd(a.amount * a.price)}</Private></p>}
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </Panel>

        <div className="col-span-5 grid gap-3 max-[1100px]:order-3 max-[1100px]:col-span-7">
          <Panel title="Security check" action={<Badge tone={score === checks.length ? "accent" : "warn"} dot>{score}/{checks.length}</Badge>}>
            <ul className="space-y-2.5">
              {checks.map((c, i) => (
                <motion.li key={c.label} className="flex items-center gap-3 text-[0.875rem]" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.06 }}>
                  {c.ok ? <CircleCheck className="text-accent size-4 shrink-0" /> : <CircleDashed className="text-warn size-4 shrink-0" />}
                  <span className="text-ink-soft flex-1">{c.label}</span>
                  <span className="text-ink-quiet text-[0.75rem]">{c.detail}</span>
                </motion.li>
              ))}
            </ul>
          </Panel>
          <Panel title="Recovery clock">
            <div className="flex items-center gap-4">
              <Ring value={1 - recoveryIn / inactivityDays} size={64} stroke={6} tone="info">
                <ShieldCheck className="text-info size-5" />
              </Ring>
              <div>
                <p className="text-ink text-[0.9375rem]">
                  <CountUp value={recoveryIn} className="font-mono" /> days of quiet left
                </p>
                <p className="text-ink-quiet mt-0.5 text-[0.75rem]">Then anyone can sweep the vault to {short(recovery)}. Any action resets it.</p>
              </div>
            </div>
          </Panel>
        </div>

        <Panel className="col-span-12 max-[1100px]:order-5" title="Recent activity" action={<button type="button" onClick={() => go("activity")} className="font-display text-ink-muted hover:text-accent text-[0.625rem] tracking-[0.14em] uppercase">View all</button>}>
          <div className="grid grid-cols-4 gap-2 max-[1100px]:grid-cols-2">
            {activity.slice(0, 4).map((a, i) => (
              <motion.div key={a.id} className="border-line bg-code rounded-[0.75rem] border p-3.5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.05 }}>
                <div className="flex items-center justify-between">
                  <span className={cn("grid size-7 place-items-center rounded-[0.5rem]", a.kind === "deposit" || a.kind === "claim" ? "bg-accent/15 text-accent" : "bg-surface-strong text-ink-muted")}>
                    {a.kind === "deposit" ? <ArrowDownToLine className="size-3.5" /> : a.kind === "voucher" || a.kind === "fund" ? <Ticket className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                  </span>
                  <span className="text-ink-quiet text-[0.6875rem]">{ago(a.at)}</span>
                </div>
                <p className="text-ink mt-3 text-[0.875rem]">{a.title}</p>
                <p className="text-ink-muted truncate font-mono text-[0.75rem]">{a.amount ?? a.detail}</p>
              </motion.div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
};
