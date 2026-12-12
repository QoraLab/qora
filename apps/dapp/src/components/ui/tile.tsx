"use client";

import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

import { fadeUp } from "@/lib/motion";

/**
 * Bento tile. Shell from 21st.dev "Web3Bento"
 * (https://21st.dev/@romanvasnev/components/web3-bento), restyled to Qora tokens.
 * Rises into place when a parent drives the `hidden` → `show` variants
 * (every page does, through app/template.tsx).
 */
export const Tile = ({
  title,
  action,
  className = "",
  style,
  children,
}: {
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => (
  <motion.section
    variants={fadeUp}
    className={`border-line bg-surface relative flex min-w-0 flex-col overflow-hidden rounded-tile border p-5 backdrop-blur-[1.25rem] ${className}`}
    style={style}
  >
    {(title || action) && (
      <header className="mb-4 flex items-center justify-between gap-3">
        {title && <h3 className="font-display text-ink-muted text-[0.75rem] tracking-[0.12em] uppercase">{title}</h3>}
        {action}
      </header>
    )}
    {children}
  </motion.section>
);
