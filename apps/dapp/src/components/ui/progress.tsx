"use client";

import { motion } from "motion/react";

import { SOFT_SPRING } from "@/lib/motion";

export const Progress = ({ value, tone = "accent" }: { value: number; tone?: "accent" | "warn" | "danger" }) => {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <div className="bg-line h-1.5 w-full overflow-hidden rounded-full" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={`h-full rounded-full ${tone === "accent" ? "bg-accent" : tone === "warn" ? "bg-warn" : "bg-danger"}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={SOFT_SPRING}
      />
    </div>
  );
};
