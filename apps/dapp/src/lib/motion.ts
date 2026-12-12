import type { Transition, Variants } from "motion/react";

/** One easing and one spring for the whole app, so motion feels like one system. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING: Transition = { type: "spring", stiffness: 380, damping: 32 };
export const SOFT_SPRING: Transition = { type: "spring", stiffness: 220, damping: 28 };

/** Items rise into place. Parents drive them with `initial="hidden" animate="show"`. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

export const stagger = (each = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: delay } },
});
