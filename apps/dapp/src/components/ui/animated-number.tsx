"use client";

import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/**
 * Digits blur-slide when they change; only changed digits move.
 * Adapted from 21st.dev "Animate Digits" (https://21st.dev/@unlumen/components/animate-digits).
 */
type Exit = { id: number; char: string; y: number };
let nextId = 0;

const Digit = ({ char, className }: { char: string; className?: string }) => {
  const reduce = useReducedMotion();
  const [exits, setExits] = useState<Exit[]>([]);
  const prev = useRef(char);
  const first = useRef(true);
  const config = { stiffness: 170, damping: 14 };
  const y = useSpring(0, config);
  const opacity = useSpring(1, config);
  const blur = useSpring(0, config);
  const filter = useTransform(blur, (v) => `blur(${v}px)`);

  useEffect(() => {
    const before = prev.current;
    prev.current = char;
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce || before === char || !/\d/.test(before)) return;
    const up = Number(char) > Number(before);
    const id = nextId++;
    setExits((q) => [...q, { id, char: before, y: up ? -18 : 18 }].slice(-3));
    y.jump(up ? 18 : -18);
    opacity.jump(0);
    blur.jump(8);
    y.set(0);
    opacity.set(1);
    blur.set(0);
  }, [char, reduce, y, opacity, blur]);

  return (
    <span className={cn("relative inline-grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1", className)}>
      <AnimatePresence>
        {exits.map((e) => (
          <motion.span
            key={e.id}
            aria-hidden
            initial={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            animate={{ opacity: 0, y: e.y, filter: "blur(6px)" }}
            transition={{ type: "spring", stiffness: 170, damping: 16 }}
            onAnimationComplete={() => setExits((q) => q.filter((x) => x.id !== e.id))}
          >
            {e.char}
          </motion.span>
        ))}
      </AnimatePresence>
      <motion.span style={{ y, opacity, filter }}>{char}</motion.span>
    </span>
  );
};

export const AnimatedDigits = ({ value, className, label }: { value: string; className?: string; label?: string }) => (
  <span className={cn("inline-flex tabular-nums", className)} role="text" aria-label={label ?? value}>
    {value.split("").map((char, i) =>
      /\d/.test(char) ? <Digit key={i} char={char} /> : <span key={i} aria-hidden>{char}</span>,
    )}
  </span>
);

/** Counts up from zero on first show, then rolls digits on every change. */
export const CountUp = ({ value, className, format = (n) => n.toLocaleString("en-US") }: { value: number; className?: string; format?: (n: number) => string }) => {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const started = useRef(false);

  useEffect(() => {
    if (reduce || started.current) {
      setShown(value);
      return;
    }
    started.current = true;
    const from = 0;
    const t0 = performance.now();
    const duration = 900;
    let frame = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);

  return <AnimatedDigits value={format(shown)} label={format(value)} className={className} />;
};
