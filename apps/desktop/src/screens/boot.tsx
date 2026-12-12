import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { EASE } from "@/lib/util";

const STEPS = ["Opening encrypted keystore", "Loading key tree · 1,024 leaves", "Verifying Merkle root", "Connecting to BNB Chain"];

/** Three counter-rotating conic rings around the vault mark. After 21st.dev "Loader" (kokonutui), recoloured. */
const Rings = () => {
  const ring = (from: number, inner: number, outer: number, color: string, opacity: number) => ({
    background: `conic-gradient(from ${from}deg, transparent 0deg, ${color} 110deg, transparent 220deg)`,
    mask: `radial-gradient(circle, transparent ${inner}%, black ${inner + 1.5}%, black ${outer - 1.5}%, transparent ${outer}%)`,
    WebkitMask: `radial-gradient(circle, transparent ${inner}%, black ${inner + 1.5}%, black ${outer - 1.5}%, transparent ${outer}%)`,
    opacity,
  });
  return (
    <>
      <motion.div className="absolute inset-0 rounded-full" style={ring(0, 44, 50, "var(--accent)", 0.95)} animate={{ rotate: 360 }} transition={{ duration: 2.4, repeat: Infinity, ease: [0.4, 0, 0.6, 1] }} />
      <motion.div className="absolute inset-0 rounded-full" style={ring(180, 53, 57, "var(--info)", 0.45)} animate={{ rotate: -360 }} transition={{ duration: 4, repeat: Infinity, ease: [0.4, 0, 0.6, 1] }} />
      <motion.div className="absolute inset-0 rounded-full" style={ring(90, 61, 63.5, "#ffffff", 0.35)} animate={{ rotate: 360 }} transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }} />
    </>
  );
};

/** Startup: mark, rings, staged boot lines and a progress hairline, then hands off to the lock screen. */
export const Boot = ({ onDone }: { onDone: () => void }) => {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const total = reduce ? 600 : 2800;
    const per = total / STEPS.length;
    const timers = STEPS.map((_, i) => window.setTimeout(() => setStep(i + 1), per * (i + 1)));
    const done = window.setTimeout(onDone, total + 350);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(done);
    };
  }, [onDone, reduce]);

  return (
    <motion.div className="relative grid h-full place-items-center overflow-hidden" exit={{ opacity: 0, scale: 1.04, filter: "blur(8px)" }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_28rem_at_50%_45%,rgba(187,252,158,0.07),transparent_70%)]" />
      <div className="relative flex flex-col items-center">
        <motion.div className="relative size-44" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: [1, 1.025, 1], opacity: 1 }} transition={{ scale: { duration: 4, repeat: Infinity }, opacity: { duration: 0.6 } }}>
          <Rings />
          <motion.div
            className="absolute inset-[30%] grid place-items-center rounded-[1.4rem] bg-[linear-gradient(180deg,#d8ffc6,var(--accent)_55%,#8fe06b)] shadow-[0_12px_40px_rgba(187,252,158,0.35)]"
            initial={{ scale: 0, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
          >
            <img src="/logo-glyph.svg" alt="" className="size-10" />
          </motion.div>
        </motion.div>

        <motion.h1 className="font-display text-ink mt-8 text-[1.5rem] tracking-[0.3em] uppercase" initial={{ opacity: 0, y: 10, letterSpacing: "0.6em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.3em" }} transition={{ delay: 0.35, duration: 0.9, ease: EASE }}>
          Qora
        </motion.h1>

        <div className="mt-6 h-5 overflow-hidden text-center" aria-live="polite">
          <motion.p key={step} className="text-ink-muted text-[0.8125rem]" initial={{ opacity: 0, y: 12, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.35, ease: EASE }}>
            {step < STEPS.length ? STEPS[step] : "Ready"}
          </motion.p>
        </div>

        <div className="bg-line mt-4 h-[2px] w-56 overflow-hidden rounded-full">
          <motion.div className="bg-accent h-full rounded-full shadow-[0_0_12px_var(--accent)]" animate={{ width: `${(step / STEPS.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
        </div>
      </div>

      <p className="text-ink-quiet absolute bottom-6 font-mono text-[0.6875rem] tracking-[0.12em]">v0.1.0 · WOTS+ / keccak256 · BNB Chain</p>
    </motion.div>
  );
};
