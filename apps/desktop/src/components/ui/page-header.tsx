import { motion } from "motion/react";
import type { ReactNode } from "react";

import { fadeUp } from "@/lib/util";

export const PageHeader = ({ eyebrow, title, lead, action }: { eyebrow: string; title: string; lead?: ReactNode; action?: ReactNode }) => (
  <motion.div variants={fadeUp} className="mb-7 flex flex-wrap items-end justify-between gap-6">
    <div className="max-w-[44rem]">
      <p className="font-display text-accent text-[0.6875rem] tracking-[0.18em] uppercase">{eyebrow}</p>
      <h1 className="font-display text-ink mt-1.5 text-[2rem] leading-[1.05] uppercase">{title}</h1>
      {lead && <p className="text-ink-muted mt-2 text-[0.9375rem] leading-[1.55]">{lead}</p>}
    </div>
    {action}
  </motion.div>
);

/** Shows `•••••` instead of a value when "Hide balances" is on. */
export const Private = ({ hidden, children }: { hidden: boolean; children: ReactNode }) => (hidden ? <span aria-label="hidden" className="tracking-[0.2em]">•••••</span> : <>{children}</>);
