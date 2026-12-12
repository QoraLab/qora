"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/toaster";

/** Shared chrome for both provider trees: honours "reduce motion" and hosts toasts. */
export const Shell = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user">
    {children}
    <Toaster />
  </MotionConfig>
);
