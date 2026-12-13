import { ArrowLeft, Check, CircleCheck, Fingerprint, Wallet } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Field, Panel, Segmented, TokenMark } from "@/components/ui/primitives";
import { cn, EASE, num, short, SPRING } from "@/lib/util";
import { useApp } from "@/store/app";

type Step = 0 | 1 | 2 | 3;
const STEPS = ["Details", "Review", "Sign", "Done"];

const digits = (seed: string) => {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: 67 }, () => ((h = (h * 1103515245 + 12345) >>> 0) % 16));
};

/** Stepper header. Structure after 21st.dev "Steps" (adit-firdaus), as used in the web app. */
const Stepper = ({ step }: { step: Step }) => (
  // The last step is "done" as soon as it is reached.
  <ol className="flex items-center gap-2" aria-label="Progress">
    {STEPS.map((s, i) => {
      const done = i < step || (step === 3 && i === 3);
      return (
      <li key={s} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
        <span className={cn("font-display grid size-6 place-items-center rounded-full text-[0.6875rem] transition-colors duration-300", done ? "bg-accent text-on-accent" : i === step ? "bg-accent/15 text-accent ring-accent/25 ring-4" : "bg-surface-strong text-ink-quiet")}>
          {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
        </span>
        <span className={cn("font-display text-[0.625rem] tracking-[0.14em] uppercase", i <= step ? "text-ink-soft" : "text-ink-quiet")}>{s}</span>
        {i < STEPS.length - 1 && (
          <span className="bg-line relative mx-1 h-[2px] w-10 overflow-hidden rounded-full">
            <motion.span className="bg-accent absolute inset-y-0 left-0" animate={{ width: i < step ? "100%" : "0%" }} transition={{ duration: 0.5, ease: EASE }} />
          </span>
        )}
      </li>
      );
    })}
  </ol>
);

/** 67 Winternitz chains climb to the digit they encode, then the 10-node auth path folds up to the root. */
const SignatureAnatomy = ({ seed, running, onDone }: { seed: string; running: boolean; onDone: () => void }) => {
  const d = useMemo(() => digits(seed), [seed]);
  return (
    <div>
      <div className="flex h-28 items-end gap-[3px]" aria-hidden>
        {d.map((v, i) => (
          <motion.span
            key={i}
            className={cn("flex-1 rounded-t-[2px]", i >= 64 ? "bg-info" : "bg-accent")}
            initial={{ height: 2, opacity: 0.4 }}
            animate={running ? { height: `${8 + (v / 15) * 92}%`, opacity: 1 } : { height: 2, opacity: 0.4 }}
            transition={{ delay: i * 0.012, duration: 0.5, ease: EASE }}
            onAnimationComplete={() => running && i === d.length - 1 && window.setTimeout(onDone, 700)}
          />
        ))}
      </div>
      <div className="text-ink-quiet mt-2 flex justify-between font-mono text-[0.6875rem]">
        <span>64 message chains</span>
        <span>3 checksum</span>
      </div>
      <div className="mt-5 flex items-center gap-1.5" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <motion.span
            key={i}
            className="border-accent/60 grid h-7 flex-1 place-items-center rounded-[0.35rem] border font-mono text-[0.625rem]"
            initial={{ opacity: 0.2, y: 6 }}
            animate={running ? { opacity: 1, y: 0, backgroundColor: "rgba(187,252,158,0.12)" } : { opacity: 0.2, y: 6 }}
            transition={{ delay: 0.9 + i * 0.06 }}
          >
            {i + 1}
          </motion.span>
        ))}
        <motion.span className="bg-accent text-on-accent font-display grid h-7 place-items-center rounded-[0.35rem] px-2 text-[0.625rem] tracking-[0.1em] uppercase" initial={{ opacity: 0.2 }} animate={running ? { opacity: 1 } : { opacity: 0.2 }} transition={{ delay: 1.6 }}>
          Root
        </motion.span>
      </div>
    </div>
  );
};

export const Send = () => {
  const { assets, usedKeys, spend, offline, settings, account, vault, generation } = useApp();
  const [step, setStep] = useState<Step>(0);
  const [mode, setMode] = useState<"withdraw" | "send">("withdraw");
  const [symbol, setSymbol] = useState(assets[0].symbol);
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [pass, setPass] = useState("");
  const [signing, setSigning] = useState(false);
  const [sentKey, setSentKey] = useState<number>();
  const [submitting, setSubmitting] = useState(false);

  const asset = assets.find((a) => a.symbol === symbol)!;
  const value = Number(amount);
  const amountOk = value > 0 && value <= asset.amount;
  const toOk = mode === "withdraw" || /^0x[0-9a-fA-F]{40}$/.test(to.trim());
  const dest = mode === "withdraw" ? account ?? "" : to.trim();

  const reset = () => {
    setStep(0);
    setAmount("");
    setTo("");
    setPass("");
    setSigning(false);
  };

  const confirm = async () => {
    setSubmitting(true);
    try {
      const key = await spend(mode, symbol, value, dest);
      setSentKey(key);
      setStep(3);
      toast.success(mode === "send" ? "Sent" : "Withdrawn", { description: `${num(value)} ${symbol} · key #${key}` });
    } catch (error) {
      toast.error("Transaction failed", { description: error instanceof Error ? error.message : "The node rejected it" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Send" title="Move tokens out" lead="Your device signs the exact token, amount, recipient and key number. A copied signature cannot be redirected." action={<Stepper step={step} />} />

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-7 max-[1100px]:col-span-12 min-h-[26rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28, ease: EASE }} className="flex h-full flex-col">
              {step === 0 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">Details</h3>
                    <Segmented label="Type" value={mode} onChange={setMode} options={[{ value: "withdraw", label: "Withdraw" }, { value: "send", label: "Send" }]} />
                  </div>
                  <div role="radiogroup" aria-label="Token" className="grid grid-cols-5 gap-2">
                    {assets.map((a) => (
                      <button
                        key={a.symbol}
                        type="button"
                        role="radio"
                        aria-checked={a.symbol === symbol}
                        onClick={() => setSymbol(a.symbol)}
                        className={cn("flex flex-col items-center gap-2 rounded-[0.75rem] border p-3 transition-colors", a.symbol === symbol ? "border-accent/60 bg-accent/[0.07]" : "border-line hover:border-line-strong hover:bg-surface")}
                      >
                        <TokenMark symbol={a.symbol} size={30} />
                        <span className="text-ink text-[0.8125rem]">{a.symbol}</span>
                        <span className="text-ink-quiet font-mono text-[0.6875rem]">{num(a.amount, 3)}</span>
                      </button>
                    ))}
                  </div>
                  <Field
                    label="Amount"
                    inputMode="decimal"
                    placeholder="0.0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                    hint={<button type="button" className="text-accent" onClick={() => setAmount(String(asset.amount))}>Max {num(asset.amount)}</button>}
                    error={amount && !amountOk ? (value > asset.amount ? "More than the vault holds" : "Enter a positive amount") : undefined}
                  />
                  <AnimatePresence initial={false}>
                    {mode === "send" ? (
                      <motion.div key="to" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                        <Field label="Recipient" placeholder="0x…" value={to} onChange={(e) => setTo(e.target.value)} error={to && !toOk ? "Not a valid address" : undefined} />
                      </motion.div>
                    ) : (
                      <motion.p key="w" className="text-ink-muted text-[0.875rem]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        Withdraws to your owner wallet <span className="text-ink font-mono">{short(account)}</span>.
                      </motion.p>
                    )}
                  </AnimatePresence>
                  <Button size="lg" className="w-full" disabled={!amountOk || !toOk} onClick={() => setStep(1)}>Review</Button>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-1 flex-col">
                  <h3 className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">Review</h3>
                  <p className="text-ink mt-4 text-[1.375rem] leading-[1.35]">
                    <span className="text-accent font-display tracking-[0.04em] uppercase">Key #{usedKeys}</span> will authorize: {mode} <span className="font-mono">{num(value)} {symbol}</span> to <span className="font-mono">{short(dest)}</span>.
                  </p>
                  <dl className="border-line mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-5 text-[0.8125rem]">
                    {[
                      ["Amount", `${num(value)} ${symbol}`],
                      ["Network", "BNB Chain"],
                      ["Vault", short(vault)],
                      ["Tree / key", `${generation} / #${usedKeys}`],
                      ["Signature", "2,464 bytes"],
                      ["Network fee", "Estimated by the node"],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-ink-quiet">{k}</dt>
                        <dd className="text-ink font-mono">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {settings.requirePassphraseOnSend && (
                    <Field className="mt-6" label="Passphrase" type="password" value={pass} onChange={(e) => setPass(e.target.value)} hint="Required for every send" />
                  )}
                  <div className="mt-auto flex gap-2 pt-6">
                    <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft className="size-4" />Back</Button>
                    <Button className="flex-1" size="lg" disabled={settings.requirePassphraseOnSend && pass.length < 8} onClick={() => { setStep(2); setSigning(true); }}>
                      <Fingerprint className="size-4" />Sign with key #{usedKeys}
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">Signing on this computer</h3>
                    <Badge tone={signing ? "info" : "accent"} dot pulse={signing}>{signing ? "Hashing" : "Verified locally"}</Badge>
                  </div>
                  <div className="mt-6">
                    <SignatureAnatomy seed={`${symbol}${amount}${dest}${usedKeys}`} running onDone={() => setSigning(false)} />
                  </div>
                  <div className="mt-auto flex gap-2 pt-6">
                    <Button variant="ghost" onClick={() => setStep(1)} disabled={signing}><ArrowLeft className="size-4" />Back</Button>
                    <Button className="flex-1" size="lg" disabled={signing || submitting || offline} onClick={() => void confirm()}>
                      <Wallet className="size-4" />{offline ? "Go online to submit" : submitting ? "Submitting" : "Confirm in wallet"}
                    </Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <motion.div className="relative" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: 0.05 }}>
                    <motion.span className="bg-accent/30 absolute inset-0 rounded-full" animate={{ scale: [1, 1.8], opacity: [0.6, 0] }} transition={{ duration: 1.2, repeat: 2 }} />
                    <span className="bg-accent text-on-accent relative grid size-20 place-items-center rounded-full"><CircleCheck className="size-10" /></span>
                  </motion.div>
                  <p className="font-display text-ink mt-6 text-[1.25rem] tracking-[0.06em] uppercase">{mode === "send" ? "Sent" : "Withdrawn"}</p>
                  <p className="text-ink-muted mt-1 text-[0.9375rem]">{num(value)} {symbol} to {short(dest)} · key #{sentKey} is now spent.</p>
                  <Button variant="ghost" className="mt-8" onClick={reset}>New transfer</Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </Panel>

        <Panel className="col-span-5 max-[1100px]:col-span-12" title="What the signature binds">
          <ul className="space-y-3 text-[0.875rem]">
            {[
              ["Network", "BNB Chain · 56", true],
              ["Vault", short(vault), true],
              ["Key", `Tree ${generation} · #${usedKeys}`, true],
              ["Action", mode === "send" ? "Send" : "Withdraw", true],
              ["Token", symbol, true],
              ["Recipient", dest ? short(dest) : "-", Boolean(dest) && toOk],
              ["Amount", amount ? `${num(value)} ${symbol}` : "-", amountOk],
            ].map(([k, v, ok], i) => (
              <motion.li key={String(k)} className="flex items-center gap-3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04 }}>
                <span className={cn("grid size-5 place-items-center rounded-full transition-colors", ok ? "bg-accent/15 text-accent" : "bg-surface-strong text-ink-quiet")}>
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <span className="text-ink-muted flex-1">{k}</span>
                <span className="text-ink font-mono text-[0.8125rem]">{v}</span>
              </motion.li>
            ))}
          </ul>
          <p className="text-ink-quiet border-line mt-6 border-t pt-4 text-[0.8125rem] leading-[1.55]">Change any field and the signature no longer verifies, so nobody can replay it to a different address, amount or chain.</p>
        </Panel>
      </div>
    </>
  );
};
