import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Inline markup for doc copy: `code`, **bold** and [label](href). Kept to these
 * three on purpose - a page that needs more is a page that wants a block.
 */
const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

export const DocInline = ({ text }: { text: string }) => {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push(text.slice(last, start));
    const token = match[0];
    const key = `${start}-${token}`;
    if (token.startsWith("`")) {
      parts.push(
        <code key={key} className="bg-code text-foreground-strong rounded-[0.25rem] px-[0.375rem] py-[0.0625rem] font-mono text-[0.875em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      parts.push(
        <strong key={key} className="text-foreground-strong font-medium">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      const [, label, href] = /\[([^\]]+)\]\(([^)]+)\)/.exec(token) ?? [];
      const external = href?.startsWith("http");
      parts.push(
        <Link
          key={key}
          href={href ?? "#"}
          {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
          className="text-accent underline decoration-[0.0625rem] underline-offset-[0.25rem] transition-opacity duration-[var(--duration-fast)] hover:opacity-75"
        >
          {label}
        </Link>,
      );
    }
    last = start + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
};
