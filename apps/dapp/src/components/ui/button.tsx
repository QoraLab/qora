import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-105 disabled:opacity-40",
  ghost: "border-line-strong bg-surface-strong text-ink hover:bg-surface-hover border disabled:opacity-40",
  danger: "border-danger/50 text-danger hover:bg-danger/10 border disabled:opacity-40",
};

const base =
  "font-display inline-flex h-11 items-center justify-center gap-2 rounded-panel px-5 text-[0.8125rem] tracking-[0.1em] uppercase transition duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:active:scale-100";

export const Button = ({
  variant = "primary",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; children: ReactNode }) => (
  <button type="button" className={`${base} ${styles[variant]} ${className}`} {...rest}>
    {children}
  </button>
);

export const ButtonLink = ({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) => (
  <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
    {children}
  </Link>
);
