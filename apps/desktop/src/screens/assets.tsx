import { ArrowDownToLine, ArrowUpRight, Copy, Search } from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Sparkline } from "@/components/ui/charts";
import { Modal } from "@/components/ui/modal";
import { PageHeader, Private } from "@/components/ui/page-header";
import { Badge, Button, Panel, Segmented, TokenMark } from "@/components/ui/primitives";
import { cn, EASE, num, short, usd } from "@/lib/util";
import { totalUsd, useApp } from "@/store/app";

type Sort = "value" | "change" | "name";

export const Assets = () => {
  const { assets, settings, go, live, vault, account, deposit: depositTx } = useApp();
  const [sort, setSort] = useState<Sort>("value");
  const [q, setQ] = useState("");
  const [deposit, setDeposit] = useState<string | null>(null);
  const [depAmount, setDepAmount] = useState("");
  const [depBusy, setDepBusy] = useState(false);
  const total = totalUsd(assets) || 1;

  const rows = useMemo(() => {
    const f = assets.filter((a) => `${a.symbol} ${a.name}`.toLowerCase().includes(q.toLowerCase()));
    return [...f].sort((a, b) => (sort === "name" ? a.symbol.localeCompare(b.symbol) : sort === "change" ? b.change - a.change : (b.amount + b.budget) * b.price - (a.amount + a.budget) * a.price));
  }, [assets, sort, q]);

  return (
    <>
      <PageHeader eyebrow="Assets" title="What the vault holds" lead="Every token is held by your vault contract. Moving any of it out takes your wallet and a one-time key." />

      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Sort" value={sort} onChange={setSort} options={[{ value: "value", label: "Value" }, { value: "change", label: "24h" }, { value: "name", label: "Name" }]} />
          <label className="border-line bg-code focus-within:border-accent/70 ml-auto flex h-9 w-64 items-center gap-2 rounded-full border px-3.5 transition-colors">
            <Search className="text-ink-quiet size-3.5" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter tokens" aria-label="Filter tokens" className="text-ink placeholder:text-ink-quiet w-full bg-transparent text-[0.8125rem] outline-none" />
          </label>
        </div>

        <table className="mt-5 w-full text-left text-[0.875rem]">
          <thead>
            <tr className="font-display text-ink-quiet border-line border-b text-[0.625rem] tracking-[0.14em] uppercase">
              <th className="pb-3 font-normal">Token</th>
              {!live && <th className="pb-3 text-right font-normal">Price</th>}
              {!live && <th className="pb-3 text-right font-normal">24h</th>}
              {!live && <th className="pb-3 pl-6 font-normal">30 days</th>}
              <th className="pb-3 text-right font-normal">In vault</th>
              <th className="pb-3 text-right font-normal">ColdNote budget</th>
              <th className="pb-3 text-right font-normal">Share</th>
              <th className="pb-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) => {
              const value = (a.amount + a.budget) * a.price;
              return (
                <motion.tr key={a.symbol} layout className="group border-line border-b last:border-0" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.4, ease: EASE }}>
                  <td className="py-3.5">
                    <div className="flex items-center gap-3">
                      <TokenMark symbol={a.symbol} />
                      <div>
                        <p className="text-ink">{a.symbol}</p>
                        <p className="text-ink-quiet text-[0.75rem]">{a.name}</p>
                      </div>
                    </div>
                  </td>
                  {!live && <td className="text-ink-soft text-right font-mono tabular-nums">{usd(a.price, a.price < 10 ? 4 : 2)}</td>}
                  {!live && (
                    <td className={cn("text-right font-mono tabular-nums", a.change > 0 ? "text-accent" : a.change < 0 ? "text-danger" : "text-ink-quiet")}>
                      {a.change > 0 ? "+" : ""}
                      {a.change.toFixed(2)}%
                    </td>
                  )}
                  {!live && <td className="pl-6"><Sparkline values={a.spark} up={a.change >= 0} /></td>}
                  <td className="text-right">
                    <p className="text-ink font-mono tabular-nums"><Private hidden={settings.hideBalances}>{num(a.amount)}</Private></p>
                    {!live && <p className="text-ink-quiet font-mono text-[0.75rem] tabular-nums"><Private hidden={settings.hideBalances}>{usd(a.amount * a.price)}</Private></p>}
                  </td>
                  <td className="text-ink-muted text-right font-mono tabular-nums">{a.budget ? num(a.budget) : "-"}</td>
                  <td className="w-32 pl-6">
                    {!live ? (
                      <div className="flex items-center justify-end gap-2">
                        <div className="bg-line h-1 w-16 overflow-hidden rounded-full">
                          <motion.div className="bg-accent h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${(value / total) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.05, ease: EASE }} />
                        </div>
                        <span className="text-ink-quiet w-10 text-right font-mono text-[0.75rem]">{((value / total) * 100).toFixed(0)}%</span>
                      </div>
                    ) : (
                      <span className="text-ink-quiet block text-right font-mono text-[0.75rem]">-</span>
                    )}
                  </td>
                  <td className="w-[11rem] pl-4 text-right">
                    <span className="inline-flex gap-1.5 opacity-60 transition-opacity group-hover:opacity-100">
                      <Button size="sm" variant="ghost" onClick={() => setDeposit(a.symbol)}><ArrowDownToLine className="size-3.5" />In</Button>
                      <Button size="sm" variant="ghost" onClick={() => go("send")}><ArrowUpRight className="size-3.5" />Out</Button>
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      <Modal open={deposit !== null} onOpenChange={(v) => !v && setDeposit(null)} title={`Deposit ${deposit ?? ""}`} description="Send BEP-20 tokens to your owner wallet, then deposit them from this computer. The vault only accepts deposits from its owner.">
        <div className="flex flex-col items-center">
          <motion.div className="rounded-panel bg-white p-3" initial={{ scale: 0.9, opacity: 0, filter: "blur(6px)" }} animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
            <QRCodeSVG value={account ?? ""} size={176} />
          </motion.div>
          <p className="text-ink mt-4 font-mono text-[0.8125rem] break-all" data-selectable>{account}</p>
          <div className="mt-4 flex w-full gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => { void navigator.clipboard?.writeText(account ?? ""); toast.success("Owner address copied"); }}>
              <Copy className="size-3.5" />Copy owner address
            </Button>
          </div>
          <div className="mt-4 flex w-full gap-2">
            <input value={depAmount} onChange={(e) => setDepAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.0" aria-label="Deposit amount" className="border-line bg-code text-ink placeholder:text-ink-quiet focus:border-accent/70 h-11 flex-1 rounded-panel border px-3 font-mono text-[0.9375rem] outline-none" />
            <Button size="lg" disabled={!Number(depAmount) || depBusy} onClick={async () => {
              if (deposit === null) return;
              setDepBusy(true);
              try {
                await depositTx(deposit, Number(depAmount));
                setDepAmount("");
                setDeposit(null);
              } catch (error) {
                toast.error("Deposit failed", { description: error instanceof Error ? error.message.split("\n")[0] : "The node rejected it" });
              } finally {
                setDepBusy(false);
              }
            }}>
              {depBusy ? "Depositing…" : "Deposit"}
            </Button>
          </div>
          <p className="text-ink-quiet mt-4 text-center text-[0.75rem]">
            <Badge tone="info">BEP-20 only</Badge> Other networks or native BNB sent here are not recoverable. Vault <span className="font-mono">{short(vault)}</span>.
          </p>
        </div>
      </Modal>
    </>
  );
};
