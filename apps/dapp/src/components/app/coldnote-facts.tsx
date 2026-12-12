"use client";

import { Atom, Flame, Lock, WifiOff } from "lucide-react";
import { motion } from "motion/react";

import { EASE } from "@/lib/motion";

/**
 * What a ColdNote is, in four facts. Wording stays within what the code does:
 * "quantum-resistant" (hash-based, no elliptic curve), never "quantum-proof".
 */
export const COLDNOTE_FACTS = [
  {
    icon: Atom,
    title: "Quantum-resistant signature",
    text: "Signed with a one-time WOTS+ key that uses only keccak256 hashing. There is no elliptic-curve key for a quantum computer to break.",
  },
  {
    icon: WifiOff,
    title: "Signs without internet",
    text: "Sign in airplane mode or on an air-gapped computer. Only claiming a ColdNote needs a network, and anyone can do that.",
  },
  {
    icon: Lock,
    title: "Locked to one recipient",
    text: "Token, amount, recipient, chain, vault and expiry are all signed. Whoever submits it, the tokens go to the named recipient.",
  },
  {
    icon: Flame,
    title: "One key, one note",
    text: "Each ColdNote burns its own key from a separate tree of 1,024. A claimed note can never be claimed again.",
  },
] as const;

export const ColdNoteFacts = () => (
  <ul className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="About ColdNotes">
    {COLDNOTE_FACTS.map((f, i) => (
      <motion.li
        key={f.title}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 * i, duration: 0.35, ease: EASE }}
        className="border-line bg-surface/60 rounded-tile border p-4"
      >
        <span className="bg-accent/10 text-accent mb-3 inline-flex size-8 items-center justify-center rounded-full">
          <f.icon className="size-4" aria-hidden />
        </span>
        <p className="text-ink text-[0.9375rem]">{f.title}</p>
        <p className="text-ink-muted mt-1 text-[0.8125rem] leading-[1.5]">{f.text}</p>
      </motion.li>
    ))}
  </ul>
);
