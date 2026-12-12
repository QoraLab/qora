import { Eye, EyeOff, Fingerprint, KeyRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/primitives";
import { VAULT } from "@/data/mock";
import { cn, EASE, short, SPRING } from "@/lib/util";
import { useApp } from "@/store/app";

/** The padlock: the shackle lifts and swings open when the passphrase is accepted. */
const Padlock = ({ open, error }: { open: boolean; error: boolean }) => (
  <svg viewBox="0 0 120 140" className="h-[7.5rem] w-[6.5rem] overflow-visible" aria-hidden>
    <defs>
      <linearGradient id="lock-body" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="#d8ffc6" />
        <stop offset="55%" stopColor="var(--accent)" />
        <stop offset="100%" stopColor="#7fd05c" />
      </linearGradient>
      <linearGradient id="lock-shackle" x1="0" x2="1">
        <stop offset="0%" stopColor="#5a6b8f" />
        <stop offset="50%" stopColor="#c9d6f0" />
        <stop offset="100%" stopColor="#5a6b8f" />
      </linearGradient>
    </defs>
    <motion.path
      d="M 32 64 V 42 a 28 28 0 0 1 56 0 V 64"
      fill="none"
      stroke="url(#lock-shackle)"
      strokeWidth="11"
      strokeLinecap="round"
      style={{ originX: "88px", originY: "64px" }}
      animate={open ? { y: -14, rotate: 28 } : { y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
    />
    <motion.g animate={error ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }} transition={{ duration: 0.45 }}>
      <rect x="14" y="60" width="92" height="74" rx="18" fill="url(#lock-body)" />
      <rect x="14" y="60" width="92" height="74" rx="18" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
      <rect x="24" y="66" width="72" height="3" rx="1.5" fill="rgba(255,255,255,0.55)" />
      <circle cx="60" cy="92" r="9" fill="var(--on-accent)" />
      <rect x="56.5" y="96" width="7" height="18" rx="3.5" fill="var(--on-accent)" />
    </motion.g>
  </svg>
);

const Clock = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-center">
      <p className="font-display text-ink text-[3.75rem] leading-none tracking-[0.04em] tabular-nums">
        {now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      </p>
      <p className="text-ink-muted mt-2 text-[0.9375rem]">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
    </div>
  );
};

/**
 * Lock screen. Card shape after 21st.dev "Padlock OTP"
 * (https://21st.dev/@renderloop/components/padlock-otp), with a passphrase
 * instead of a code: Qora decrypts the keystore locally, nothing is sent.
 */
export const Lock = () => {
  const unlock = useApp((s) => s.unlock);
  const hello = useApp((s) => s.settings.windowsHello);
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "error" | "open">("idle");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!pass) return;
    setState("busy");
    // Preview: any passphrase of 8+ characters opens. The real build derives the key with PBKDF2 (600k) and AES-GCM.
    window.setTimeout(() => {
      if (pass.length < 8) {
        setState("error");
        window.setTimeout(() => setState("idle"), 700);
        return;
      }
      setState("open");
      window.setTimeout(unlock, 650);
    }, 650);
  };

  return (
    <motion.div className="relative flex h-full flex-col items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.03, filter: "blur(10px)" }} transition={{ duration: 0.45, ease: EASE }}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(30rem_20rem_at_50%_110%,rgba(187,252,158,0.06),transparent_70%)]" />
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6, ease: EASE }}>
        <Clock />
      </motion.div>

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...SPRING, delay: 0.2 }}
        className="border-line-strong bg-page-raised/70 relative mt-10 w-[24rem] rounded-[1.25rem] border px-8 pt-6 pb-7 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-[24px]"
      >
        <div className="-mt-16 flex justify-center">
          <Padlock open={state === "open"} error={state === "error"} />
        </div>
        <h2 className="font-display text-ink mt-3 text-center text-[1rem] tracking-[0.08em] uppercase">Unlock your vault</h2>
        <p className="text-ink-muted mt-1 text-center text-[0.8125rem]">
          Vault <span className="text-ink font-mono">{short(VAULT.address)}</span> · {VAULT.network}
        </p>

        <div className={cn("border-line bg-code focus-within:border-accent/70 mt-6 flex h-12 items-center gap-2 rounded-panel border px-3 transition-colors", state === "error" && "border-danger/70 animate-[shake_0.45s]")}>
          <KeyRound className="text-ink-quiet size-4 shrink-0" />
          <input
            ref={input}
            type={show ? "text" : "password"}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="Passphrase"
            aria-label="Passphrase"
            autoComplete="current-password"
            className="text-ink placeholder:text-ink-quiet h-full flex-1 bg-transparent text-[0.9375rem] outline-none"
          />
          <button type="button" onClick={() => setShow((v) => !v)} className="text-ink-quiet hover:text-ink" aria-label={show ? "Hide passphrase" : "Show passphrase"}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <div className="h-6 pt-1.5">
          <AnimatePresence>
            {state === "error" && (
              <motion.p className="text-danger text-[0.8125rem]" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                That passphrase did not open the keystore.
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={!pass || state === "busy" || state === "open"}>
          {state === "busy" ? (
            <>
              <span className="border-on-accent/30 border-t-on-accent size-4 animate-spin rounded-full border-2" /> Decrypting
            </>
          ) : state === "open" ? (
            "Unlocked"
          ) : (
            "Unlock"
          )}
        </Button>
        {hello && (
          <Button variant="ghost" size="lg" className="mt-2 w-full" onClick={() => { setState("open"); window.setTimeout(unlock, 650); }}>
            <Fingerprint className="size-4" /> Windows Hello
          </Button>
        )}
        <p className="text-ink-quiet mt-5 text-center text-[0.75rem] leading-[1.5]">Your keys are decrypted on this computer only. Preview build: any passphrase of 8+ characters opens it.</p>
      </motion.form>
    </motion.div>
  );
};
