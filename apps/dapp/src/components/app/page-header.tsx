"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { fadeUp } from "@/lib/motion";

export const PageHeader = ({ eyebrow, title, lead, action }: { eyebrow: string; title: ReactNode; lead?: ReactNode; action?: ReactNode }) => (
  <motion.div variants={fadeUp} className="mb-8 flex flex-wrap items-end justify-between gap-6 max-sm:mb-6">
    <div className="max-w-[44rem]">
      <p className="font-display text-accent text-[0.75rem] tracking-[0.16em] uppercase">{eyebrow}</p>
      <h1 className="font-display text-ink mt-2 text-[2.5rem] leading-[1.05] text-balance uppercase max-sm:text-[1.75rem]">{title}</h1>
      {lead && <p className="text-ink-muted mt-3 text-[1rem] leading-[1.6] text-pretty max-sm:text-[0.9375rem]">{lead}</p>}
    </div>
    {action}
  </motion.div>
);
