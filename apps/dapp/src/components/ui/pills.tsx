"use client";

import { LayoutGroup, motion } from "motion/react";
import { useId } from "react";

/** Segmented control with a sliding highlight. From 21st.dev "Web3Bento" Pills, on Qora tokens. */
export function Pills<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  const id = useId();
  return (
    <LayoutGroup id={id}>
      <div role="radiogroup" aria-label={label} className="border-line inline-flex rounded-full border p-0.5">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(option.value)}
              className={`font-display relative rounded-full px-4 py-1.5 text-[0.75rem] tracking-[0.1em] whitespace-nowrap uppercase transition-colors ${on ? "text-on-accent" : "text-ink-muted hover:text-ink"}`}
            >
              {on && <motion.span layoutId="pill" className="bg-accent absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{option.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
