"use client";

import { ArrowUpRight, KeyRound, ShieldCheck, Ticket, Wallet } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useId, useState, type MouseEvent } from "react";

import { ButtonLink } from "@/components/ui/button";
import { FACTORY, SITE_URL } from "@/config/contracts";
import { fadeUp, stagger } from "@/lib/motion";

import { ConnectButton } from "./connect-button";

/**
 * First screen before a wallet is connected: two keys feed one vault.
 * Hub, traces and travelling pulses adapted from 21st.dev "Flash Technologies
 * Crypto Wallet Hero" (https://21st.dev/@wrapcoders/components/flash-crypto-hero),
 * redrawn for Qora: four inputs, lime on night, no brand marks.
 */
type Node = { id: string; title: string; sub: string; side: "left" | "right"; y: number; path: string; begin: string; dur: string };

// Hub sits at (500, 230) in a 1000 x 460 viewBox; ports at x = 448 / 552.
const NODES: Node[] = [
  { id: "wallet", title: "Owner wallet", sub: "ECDSA signature", side: "left", y: 120, path: "M 230 120 L 330 120 L 380 170 L 420 170 L 448 205", begin: "0s", dur: "2.8s" },
  { id: "chain", title: "BNB Chain", sub: "Vault clone per wallet", side: "left", y: 340, path: "M 230 340 L 330 340 L 380 290 L 420 290 L 448 255", begin: "0.9s", dur: "3.2s" },
  { id: "wots", title: "One-time key", sub: "WOTS+ · 1 of 1,024", side: "right", y: 120, path: "M 770 120 L 670 120 L 620 170 L 580 170 L 552 205", begin: "0.4s", dur: "2.9s" },
  { id: "merkle", title: "Merkle proof", sub: "keccak256 only", side: "right", y: 340, path: "M 770 340 L 670 340 L 620 290 L 580 290 L 552 255", begin: "1.3s", dur: "3.1s" },
];

/** The bends of a trace, where a solder pad sits. */
const vias = (path: string): [number, number][] => {
  const n = path.replace(/[ML]/g, " ").trim().split(/\s+/).map(Number);
  const pts: [number, number][] = [];
  for (let i = 2; i < n.length - 2; i += 2) pts.push([n[i], n[i + 1]]);
  return pts;
};

const Traces = ({ active }: { active: string | null }) => {
  const glow = useId();
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 1000 460" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <filter id={glow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {NODES.map((n) => {
        const on = active === n.id;
        return (
          <g key={n.id}>
            <path d={n.path} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path
              d={n.path}
              fill="none"
              stroke={on ? "var(--accent)" : "rgba(187,252,158,0.28)"}
              strokeWidth={on ? 2 : 1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-[stroke] duration-200"
            />
            {!reduce && (
              <>
                <path d={n.path} fill="none" stroke="var(--accent)" strokeWidth={on ? 3 : 2} strokeDasharray="40 300" strokeLinecap="round" filter={`url(#${glow})`}>
                  <animate attributeName="stroke-dashoffset" values="340;0" dur={on ? "1.4s" : n.dur} begin={n.begin} repeatCount="indefinite" />
                </path>
                <circle r={on ? 4 : 3} fill="#fff" filter={`url(#${glow})`}>
                  <animateMotion path={n.path} dur={on ? "1.4s" : n.dur} begin={n.begin} repeatCount="indefinite" />
                </circle>
              </>
            )}
            {vias(n.path).map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="var(--page)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

const Hub = ({ lit }: { lit: boolean }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const move = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -16, y: ((e.clientX - r.left) / r.width - 0.5) * 20 });
  }, []);
  return (
    <div className="relative z-10 grid place-items-center" style={{ perspective: "800px" }}>
      <div className={`bg-accent/30 pointer-events-none absolute -inset-12 rounded-full blur-3xl transition-[opacity,transform] duration-300 ${lit ? "scale-125 opacity-90" : "opacity-60"}`} />
      <motion.div
        onMouseMove={move}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        animate={{ rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="relative grid size-28 place-items-center rounded-[1.75rem] border border-white/40 bg-[linear-gradient(180deg,#d8ffc6_0%,var(--accent)_55%,#8fe06b_100%)] shadow-[0_16px_50px_rgba(187,252,158,0.35)] sm:size-32"
        style={{ transformStyle: "preserve-3d" }}
      >
        <span className="absolute inset-x-5 top-1.5 h-[2px] rounded-full bg-white/60" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo-glyph.svg" alt="" className="size-14 drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] sm:size-16" />
      </motion.div>
    </div>
  );
};

const NodePill = ({ node, onHover }: { node: Node; onHover: (id: string | null) => void }) => (
  <motion.div
    variants={fadeUp}
    onMouseEnter={() => onHover(node.id)}
    onMouseLeave={() => onHover(null)}
    onFocus={() => onHover(node.id)}
    onBlur={() => onHover(null)}
    tabIndex={0}
    className="border-line bg-page-raised/80 hover:border-accent/50 focus-visible:border-accent/60 rounded-tile border px-4 py-3 backdrop-blur-[12px] transition-colors outline-none"
  >
    <p className="font-display text-ink text-[0.75rem] tracking-[0.1em] uppercase">{node.title}</p>
    <p className="text-ink-quiet mt-0.5 text-[0.75rem]">{node.sub}</p>
  </motion.div>
);

const STEPS = [
  { icon: Wallet, title: "Connect a wallet", text: "It owns the vault and signs transactions on BNB Chain." },
  { icon: KeyRound, title: "Write down 24 words", text: "They derive 1,024 one-time keys on this device. Nothing leaves it." },
  { icon: ShieldCheck, title: "Deploy your vault", text: "From then on, every withdrawal needs both keys." },
];

export const Welcome = () => {
  const [active, setActive] = useState<string | null>(null);

  return (
    <motion.div variants={stagger(0.07)} initial="hidden" animate="show" className="flex flex-col items-center">
      <motion.p variants={fadeUp} className="font-display text-accent text-[0.75rem] tracking-[0.16em] uppercase">
        Qora app · BNB Chain
      </motion.p>
      <motion.h1 variants={fadeUp} className="font-display text-ink mt-3 max-w-[48rem] text-center text-[3.25rem] leading-[1.02] text-balance uppercase max-md:text-[2.5rem] max-sm:text-[2rem]">
        Lose the key. Keep the vault.
      </motion.h1>
      <motion.p variants={fadeUp} className="text-ink-muted mt-4 max-w-[38rem] text-center text-[1.0625rem] leading-[1.6] text-pretty max-sm:text-[0.9375rem]">
        A vault for your BEP-20 tokens that only opens with your wallet <em className="text-ink not-italic">and</em> a one-time hash-based key. A stolen wallet key alone moves nothing.
      </motion.p>
      <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <ConnectButton large />
        <ButtonLink href="/claim" variant="ghost" className="h-12 px-6">
          <Ticket className="size-4" /> Claim a ColdNote
        </ButtonLink>
      </motion.div>

      {/* Desktop: traces from four inputs into the vault */}
      <motion.div variants={fadeUp} className="relative mt-12 hidden aspect-[1000/460] w-full max-w-[64rem] md:block">
        <Traces active={active} />
        <div className="absolute inset-0 grid place-items-center">
          <Hub lit={active !== null} />
        </div>
        {NODES.map((n) => (
          <div
            key={n.id}
            className="absolute w-[22%] -translate-y-1/2"
            style={n.side === "left" ? { top: `${(n.y / 460) * 100}%`, right: "77%" } : { top: `${(n.y / 460) * 100}%`, left: "77%" }}
          >
            <NodePill node={n} onHover={setActive} />
          </div>
        ))}
      </motion.div>

      {/* Phone: hub with the four inputs as a grid */}
      <motion.div variants={fadeUp} className="mt-10 flex w-full flex-col items-center gap-8 md:hidden">
        <Hub lit={false} />
        <motion.div variants={stagger(0.05)} className="grid w-full grid-cols-2 gap-2">
          {NODES.map((n) => (
            <NodePill key={n.id} node={n} onHover={() => undefined} />
          ))}
        </motion.div>
      </motion.div>

      <motion.ol variants={stagger(0.08)} className="mt-14 grid w-full max-w-[64rem] gap-3 md:grid-cols-3 max-sm:mt-10">
        {STEPS.map((s, i) => (
          <motion.li key={s.title} variants={fadeUp} className="border-line bg-surface rounded-tile border p-5">
            <div className="flex items-center justify-between">
              <span className="bg-accent/15 text-accent grid size-10 place-items-center rounded-[0.75rem]">
                <s.icon className="size-[1.15rem]" />
              </span>
              <span className="font-display text-ink-quiet text-[0.75rem] tracking-[0.12em]">0{i + 1}</span>
            </div>
            <h2 className="font-display text-ink mt-4 text-[0.9375rem] tracking-[0.06em] uppercase">{s.title}</h2>
            <p className="text-ink-muted mt-1.5 text-[0.875rem] leading-[1.55]">{s.text}</p>
          </motion.li>
        ))}
      </motion.ol>

      <motion.p variants={fadeUp} className="text-ink-quiet mt-8 text-center text-[0.8125rem]">
        {!FACTORY[56] && !FACTORY[97] && "Contracts are not live yet: after connecting you get a demo vault with real keys and simulated balances. "}
        <Link href={`${SITE_URL}/docs/how-it-works`} className="text-accent inline-flex items-center gap-0.5 hover:underline">
          How it works <ArrowUpRight className="size-3.5" />
        </Link>
      </motion.p>
    </motion.div>
  );
};
