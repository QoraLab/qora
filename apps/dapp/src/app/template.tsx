"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { stagger } from "@/lib/motion";

/** Remounts on every route change: headers and tiles rise in, one after another. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div initial="hidden" animate="show" variants={stagger(0.06)}>
      {children}
    </motion.div>
  );
}
