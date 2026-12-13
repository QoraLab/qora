import { Atom, Copy, Flame, Lock, Plane, Ticket, Wifi, WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Field, Panel, Switch, TokenMark } from "@/components/ui/primitives";
import { cn, EASE, num, short, SPRING } from "@/lib/util";
import { useApp } from "@/store/app";

/** Within what the code does: hash-based and "quantum-resistant", never "quantum-proof". */
const FACTS = [
  { icon: Atom, title: "Quantum-resistant", text: "One-time WOTS+ key, keccak256 only. No elliptic-curve key to break." },
  { icon: WifiOff, title: "No internet needed", text: "Sign air-gapped. Only the claim needs a network." },
  { icon: Lock, title: "Locked to one recipient", text: "Token, amount, recipient, chain and expiry are all signed." },
  { icon: Flame, title: "One key, one note", text: "Each ColdNote burns its own key. It can be claimed once." },
] as const;

const B45 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
/** Preview payload in the real voucher's shape and length (QORA1: + Base45). Not valid on chain. */
const previewCode = () => "QORA1:" + Array.from({ length: 3866 }, () => B45[Math.floor(Math.random() * B45.length)]).join("");

export const Vouchers = () => {
  const { assets, vouchers, usedVoucherKeys, offline, setOffline, signVoucher, live } = useApp();
  const funded = assets.filter((a) => a.budget > 0);
  const [symbol, setSymbol] = useState(funded[0]?.symbol ?? assets[0].symbol);
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [days, setDays] = useState("30");
  const [current, setCurrent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const asset = assets.find((a) => a.symbol === symbol)!;
  const value = Number(amount);
  const ok = value > 0 && value <= asset.budget && /^0x[0-9a-fA-F]{40}$/.test(to.trim()) && Number(days) > 0;

  const sign = () => {
    setBusy(true);
    window.setTimeout(() => {
      const code = previewCode();
      signVoucher(symbol, value, to.trim(), Number(days), code);
      setCurrent(code);
      setBusy(false);
      setAmount("");
      toast.success("ColdNote signed offline", { description: `${num(value)} ${symbol} · ColdNote key #${usedVoucherKeys}` });
    }, 900);
  };

  if (live)
    return (
      <>
        <PageHeader eyebrow="Offline payments" title="ColdNotes" lead="Quantum-resistant payments signed on this computer, even with the network off." />
        <Panel title="Signing is not enabled in this desktop build">
          <p className="text-ink-muted text-[0.875rem] leading-[1.6]">
            Fund a ColdNote budget and sign vouchers in the web app at <span className="text-accent">qora.sh</span>. The desktop build reads the same vault and verifies every signature locally, but it does not emit claimable ColdNote codes yet.
          </p>
        </Panel>
      </>
    );

  return (
    <>
      <PageHeader eyebrow="Offline payments" title="ColdNotes" lead="Quantum-resistant payments signed on this computer, even with the network off. Whoever submits one, the tokens go only to the recipient named inside." />

      <ul className="mb-3 grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2" aria-label="About ColdNotes">
        {FACTS.map((f, i) => (
          <motion.li key={f.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.35, ease: EASE }} className="border-line bg-surface rounded-tile border p-4">
            <f.icon className="text-accent size-4" aria-hidden />
            <p className="text-ink mt-2.5 text-[0.875rem]">{f.title}</p>
            <p className="text-ink-muted mt-1 text-[0.75rem] leading-[1.5]">{f.text}</p>
          </motion.li>
        ))}
      </ul>

      <div className="grid grid-cols-12 gap-3">
        <Panel className={cn("col-span-12 transition-colors duration-500", offline && "border-warn/40 bg-warn/[0.05]")}>
          <div className="flex items-center gap-5">
            <motion.span className={cn("grid size-12 place-items-center rounded-full", offline ? "bg-warn/15 text-warn" : "bg-accent/15 text-accent")} animate={{ rotate: offline ? [0, -12, 12, 0] : 0 }} transition={{ duration: 0.6 }}>
              {offline ? <WifiOff className="size-5" /> : <Wifi className="size-5" />}
            </motion.span>
            <div className="flex-1">
              <p className="font-display text-ink text-[0.9375rem] tracking-[0.06em] uppercase">{offline ? "Air-gapped" : "Online"}</p>
              <p className="text-ink-muted text-[0.8125rem]">{offline ? "Every network call is paused. Signing works; nothing leaves this computer." : "Turn this on before signing if you want this computer offline while it holds decrypted keys."}</p>
            </div>
            <Plane className={cn("size-4", offline ? "text-warn" : "text-ink-quiet")} />
            <Switch checked={offline} onChange={setOffline} label="Air-gap mode" />
          </div>
        </Panel>

        <Panel className="col-span-5 max-[1100px]:col-span-12" title="Sign a ColdNote" action={<Badge tone="info">ColdNote key #{usedVoucherKeys}</Badge>}>
          <div className="space-y-4">
            <div role="radiogroup" aria-label="Token" className="flex flex-wrap gap-2">
              {assets.map((a) => (
                <button key={a.symbol} type="button" role="radio" aria-checked={symbol === a.symbol} onClick={() => setSymbol(a.symbol)} className={cn("flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[0.8125rem] transition-colors", symbol === a.symbol ? "border-accent/60 bg-accent/[0.07] text-ink" : "border-line text-ink-muted hover:border-line-strong")}>
                  <TokenMark symbol={a.symbol} size={22} />
                  {a.symbol}
                </button>
              ))}
            </div>
            <Field label="Amount" inputMode="decimal" placeholder="0.0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} hint={`Budget ${num(asset.budget)} ${symbol}`} error={amount && value > asset.budget ? "More than the ColdNote budget" : undefined} />
            <Field label="Recipient" placeholder="0x…" value={to} onChange={(e) => setTo(e.target.value)} error={to && !/^0x[0-9a-fA-F]{40}$/.test(to.trim()) ? "Not a valid address" : undefined} />
            <Field label="Valid for (days)" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} />
            <Button size="lg" className="w-full" disabled={!ok || busy} onClick={sign}>
              {busy ? <><span className="border-on-accent/30 border-t-on-accent size-4 animate-spin rounded-full border-2" />Signing</> : <><Ticket className="size-4" />Sign ColdNote</>}
            </Button>
            {asset.budget === 0 && <p className="text-warn text-[0.8125rem]">No ColdNote budget for {symbol}. Fund it from the web app first; funding uses an operation key.</p>}
          </div>
        </Panel>

        <Panel className="col-span-7 max-[1100px]:col-span-12" title="ColdNote QR">
          <AnimatePresence mode="wait">
            {current ? (
              <motion.div key={current.slice(-12)} className="flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div className="rounded-panel bg-white p-3 shadow-[0_30px_60px_-30px_rgba(187,252,158,0.5)]" initial={{ scale: 0.8, rotate: -3, filter: "blur(10px)" }} animate={{ scale: 1, rotate: 0, filter: "blur(0px)" }} transition={SPRING}>
                  <QRCodeSVG value={current} size={300} level="L" />
                </motion.div>
                <div className="mt-4 flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => { void navigator.clipboard?.writeText(current); toast.success("ColdNote copied"); }}><Copy className="size-3.5" />Copy ColdNote</Button>
                  <Button variant="quiet" size="sm" onClick={() => setCurrent(null)}>Close</Button>
                </div>
                <p className="text-ink-quiet mt-3 text-[0.75rem]">Preview ColdNote: same size and format as a real one, not valid on chain.</p>
              </motion.div>
            ) : (
              <motion.div key="empty" className="flex h-full min-h-[20rem] flex-col items-center justify-center text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="border-line-strong grid size-40 place-items-center rounded-tile border border-dashed">
                  <Ticket className="text-ink-quiet size-8" />
                </div>
                <p className="text-ink-muted mt-4 max-w-[20rem] text-[0.875rem]">Signed ColdNotes appear here as a QR. The recipient scans it into the claim page and submits it.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        <Panel className="col-span-12" title="Signed on this computer">
          {vouchers.length === 0 ? (
            <p className="text-ink-quiet py-4 text-center text-[0.875rem]">No ColdNotes signed in this session.</p>
          ) : (
            <ul className="divide-line divide-y">
              {vouchers.map((v) => (
                <motion.li key={v.id} layout className="flex items-center gap-4 py-3" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                  <TokenMark symbol={v.symbol} size={30} />
                  <div className="flex-1">
                    <p className="text-ink text-[0.875rem]">{num(v.amount)} {v.symbol} → <span className="font-mono">{short(v.recipient)}</span></p>
                    <p className="text-ink-quiet text-[0.75rem]">ColdNote key #{v.key} · expires {new Date(v.expires).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
                  </div>
                  <Badge tone="info">Unclaimed</Badge>
                  <Button variant="quiet" size="sm" onClick={() => setCurrent(v.code)}>Show QR</Button>
                </motion.li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
};
