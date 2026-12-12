import { cn } from "@/lib/cn";

/** Shimmering placeholder while chain reads load. */
export const Skeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "bg-surface-strong relative block overflow-hidden rounded-panel before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.6s_infinite] before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.06),transparent)]",
      className,
    )}
  />
);
