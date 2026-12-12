"use client";

import { useState } from "react";

export const CopyButton = ({ value, label = "Copy" }: { value: string; label?: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      className="font-display text-ink-muted hover:text-accent text-[0.6875rem] tracking-[0.12em] uppercase transition-colors"
    >
      {copied ? "Copied" : label}
    </button>
  );
};
