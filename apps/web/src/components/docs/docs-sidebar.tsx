"use client";

/**
 * The docs navigation: grouped sections, a hairline guide on the left of each
 * group, the active page highlighted. Active state is read from the router
 * rather than from `window.location`.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";

import { docGroups, docHref, findDoc } from "@/data/docs/pages";

export const DocsSidebar = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="space-y-7">
      {docGroups.map((group) => (
        <div key={group.title}>
          <p className="font-display text-foreground-quiet px-3 text-[0.6875rem] tracking-[0.14em] uppercase">
            {group.title}
          </p>
          <ul className="border-divider mt-2 ml-3 space-y-[0.125rem] border-l pl-2">
            {group.slugs.map((slug) => {
              const page = findDoc(slug);
              if (!page) return null;
              const href = docHref(slug);
              const active = pathname === href;
              return (
                <li key={slug}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`relative block rounded-[0.375rem] px-3 py-[0.4375rem] text-[0.9375rem] transition-colors duration-[var(--duration-fast)] ${
                      active
                        ? "bg-surface-glass text-foreground-strong"
                        : "text-foreground-muted hover:text-foreground-strong hover:bg-surface-glass-subtle"
                    }`}
                  >
                    {active && (
                      <span aria-hidden className="bg-accent absolute top-1/2 -left-[0.5625rem] h-4 w-[0.125rem] -translate-y-1/2 rounded-full" />
                    )}
                    {slug === "overview" ? "Overview" : page.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
};
