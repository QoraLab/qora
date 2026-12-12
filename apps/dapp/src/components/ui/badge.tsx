import type { ReactNode } from "react";

type Tone = "accent" | "info" | "warn" | "danger" | "muted";
const tones: Record<Tone, string> = {
  accent: "bg-accent/15 text-accent",
  info: "bg-info/15 text-info",
  warn: "bg-warn/15 text-warn",
  danger: "bg-danger/15 text-danger",
  muted: "bg-surface-strong text-ink-muted",
};

export const Badge = ({ tone = "muted", dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) => (
  <span className={`font-display inline-flex items-center gap-1.5 rounded-full whitespace-nowrap px-2.5 py-1 text-[0.6875rem] tracking-[0.1em] uppercase ${tones[tone]}`}>
    {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
    {children}
  </span>
);
