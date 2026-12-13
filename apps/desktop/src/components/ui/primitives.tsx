import { motion } from "motion/react";
import { useId, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";

import { cn, fadeUp, SOFT_SPRING } from "@/lib/util";

/* ── Button ─────────────────────────────────────────────── */
type Variant = "primary" | "ghost" | "danger" | "quiet";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-105 shadow-[0_8px_24px_-12px_rgba(187,252,158,0.7)] disabled:opacity-40 disabled:shadow-none",
  ghost: "border border-line-strong bg-surface-strong text-ink hover:bg-surface-hover disabled:opacity-40",
  danger: "border border-danger/50 text-danger hover:bg-danger/10 disabled:opacity-40",
  quiet: "text-ink-muted hover:text-ink hover:bg-surface-hover disabled:opacity-40",
};

export const Button = ({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; children: ReactNode }) => (
  <button
    type="button"
    className={cn(
      "font-display inline-flex items-center justify-center gap-2 rounded-panel tracking-[0.1em] uppercase outline-none transition-[background-color,color,filter,transform,box-shadow] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:active:scale-100",
      size === "sm" ? "h-8 px-3 text-[0.6875rem]" : size === "lg" ? "h-12 px-6 text-[0.8125rem]" : "h-10 px-4 text-[0.75rem]",
      variants[variant],
      className,
    )}
    {...rest}
  >
    {children}
  </button>
);

/* ── Badge ──────────────────────────────────────────────── */
type Tone = "accent" | "info" | "warn" | "danger" | "muted";
const tones: Record<Tone, string> = {
  accent: "bg-accent/15 text-accent",
  info: "bg-info/15 text-info",
  warn: "bg-warn/15 text-warn",
  danger: "bg-danger/15 text-danger",
  muted: "bg-surface-strong text-ink-muted",
};
export const Badge = ({ tone = "muted", dot, pulse, children }: { tone?: Tone; dot?: boolean; pulse?: boolean; children: ReactNode }) => (
  <span className={cn("font-display inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.625rem] tracking-[0.12em] whitespace-nowrap uppercase", tones[tone])}>
    {dot && (
      <span className="relative flex size-1.5">
        {pulse && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" />}
        <span className="relative size-1.5 rounded-full bg-current" />
      </span>
    )}
    {children}
  </span>
);

/* ── Panel (bento tile) ─────────────────────────────────── */
export const Panel = ({ title, action, className, style, children }: { title?: ReactNode; action?: ReactNode; className?: string; style?: CSSProperties; children: ReactNode }) => (
  <motion.section
    variants={fadeUp}
    style={style}
    className={cn("border-line bg-surface relative flex min-w-0 flex-col overflow-hidden rounded-tile border p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]", className)}
  >
    {(title || action) && (
      <header className="mb-4 flex items-center justify-between gap-3">
        {title && <h3 className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">{title}</h3>}
        {action}
      </header>
    )}
    {children}
  </motion.section>
);

/* ── Segmented control ──────────────────────────────────── */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const lid = useId();
  return (
    <div role="radiogroup" aria-label={label} className="border-line bg-code inline-flex rounded-full border p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn("font-display relative rounded-full px-3.5 py-1.5 text-[0.6875rem] tracking-[0.1em] whitespace-nowrap uppercase transition-colors", on ? "text-on-accent" : "text-ink-muted hover:text-ink")}
          >
            {on && <motion.span layoutId={`seg-${lid}`} className="bg-accent absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── Switch ─────────────────────────────────────────────── */
export const Switch = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/60", checked ? "border-accent/60 bg-accent/90" : "border-line-strong bg-surface-strong")}
  >
    <motion.span
      className={cn("absolute top-0.5 size-[1.125rem] rounded-full shadow", checked ? "bg-on-accent" : "bg-ink-muted")}
      animate={{ left: checked ? 22 : 2 }}
      transition={{ type: "spring", stiffness: 520, damping: 34 }}
    />
  </button>
);

/* ── Field ──────────────────────────────────────────────── */
export const Field = ({ label, hint, error, className, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string }) => {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <span className="flex items-baseline justify-between gap-3">
        <label htmlFor={fid} className="font-display text-ink-muted text-[0.625rem] tracking-[0.16em] uppercase">{label}</label>
        {hint && <span className="text-ink-quiet text-[0.75rem]">{hint}</span>}
      </span>
      <input
        id={fid}
        aria-invalid={error ? true : undefined}
        className={cn(
          "border-line bg-code text-ink placeholder:text-ink-quiet focus:border-accent/70 focus:bg-black/40 mt-2 h-11 w-full rounded-panel border px-3 text-[0.9375rem] outline-none transition-colors",
          error && "border-danger/70",
        )}
        {...rest}
      />
      {error && <span className="text-danger mt-1.5 block text-[0.8125rem]">{error}</span>}
    </div>
  );
};

/* ── Kbd ────────────────────────────────────────────────── */
export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="border-line-strong bg-surface-strong text-ink-muted inline-grid h-5 min-w-5 place-items-center rounded-[0.3rem] border px-1 font-sans text-[0.625rem] shadow-[0_1px_0_rgba(255,255,255,0.08)]">{children}</kbd>
);

/* ── Progress ring ──────────────────────────────────────── */
export const Ring = ({ value, size = 120, stroke = 8, tone = "accent", children }: { value: number; size?: number; stroke?: number; tone?: "accent" | "info" | "warn" | "danger"; children?: ReactNode }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = { accent: "var(--accent)", info: "var(--info)", warn: "var(--warn)", danger: "var(--danger)" }[tone];
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }}
          transition={SOFT_SPRING}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
};

/* ── Skeleton ───────────────────────────────────────────── */
export const Skeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "bg-surface-strong relative block overflow-hidden rounded-panel before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.6s_infinite] before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.07),transparent)]",
      className,
    )}
  />
);

/* -- Token mark ------------------------------------------- */
const TOKEN_FILES: Record<string, string> = { USDT: "usdt", USDC: "usdc", FDUSD: "fdusd", WBNB: "wbnb", BTCB: "btcb", ETH: "eth" };
export const TokenMark = ({ symbol, size = 36 }: { symbol: string; size?: number }) => {
  const file = TOKEN_FILES[symbol];
  if (!file) {
    return (
      <span aria-hidden className="bg-accent/15 text-accent font-display grid shrink-0 place-items-center rounded-full tracking-[0.02em]" style={{ width: size, height: size, fontSize: size < 30 ? 9 : 10 }}>
        {symbol.slice(0, 1)}
      </span>
    );
  }
  return <img src={`/tokens/${file}.png`} alt="" width={size} height={size} loading="lazy" className="shrink-0 rounded-full bg-white/5 object-cover" />;
};
