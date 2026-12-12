"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { APP_URL } from "@/lib/links";

/**
 * Frame for every docs page: a glass header in the hero's idiom, a sticky
 * sidebar, and on narrow frames a menu that opens the same sidebar.
 */
export const DocsShell = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-page text-foreground-lead min-h-lvh w-full font-sans">
      <header className="bg-page/80 border-rule sticky top-0 z-30 border-b backdrop-blur-[1.25rem]">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center justify-between gap-4 px-8 max-phone:px-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3" aria-label="Qora home">
              <span className="bg-accent grid size-8 place-items-center rounded-[0.375rem]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/hero/logo-glyph.svg" alt="" className="size-5" />
              </span>
              <span className="font-display text-foreground-strong text-[1rem] tracking-[0.08em] uppercase">Qora</span>
            </Link>
            <span className="bg-divider h-5 w-px" aria-hidden />
            <Link href="/docs" className="font-display text-foreground-muted text-[0.8125rem] tracking-[0.1em] uppercase hover:text-foreground-strong">
              Docs
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/docs/status"
              className="font-display text-foreground-muted max-phone:hidden px-3 text-[0.8125rem] tracking-[0.1em] uppercase hover:text-foreground-strong"
            >
              Status
            </Link>
            <Link
              href={APP_URL}
              className="bg-accent text-on-accent font-display rounded-panel max-phone:hidden px-4 py-2 text-[0.8125rem] tracking-[0.1em] uppercase"
            >
              Launch app
            </Link>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="docs-menu"
              className="shadow-glass bg-surface-glass rounded-panel font-display text-foreground-strong hidden px-3 py-2 text-[0.8125rem] tracking-[0.1em] uppercase max-tablet:block"
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div id="docs-menu" className="bg-page border-rule border-b px-4 py-6 tablet:hidden">
          <DocsSidebar onNavigate={() => setOpen(false)} />
          <div className="border-rule mt-6 flex gap-3 border-t pt-5">
            <Link href={APP_URL} className="bg-accent text-on-accent font-display rounded-panel px-4 py-2 text-[0.8125rem] tracking-[0.1em] uppercase">
              Launch app
            </Link>
            <Link href="/docs/status" onClick={() => setOpen(false)} className="shadow-glass bg-surface-glass rounded-panel font-display text-foreground-strong px-4 py-2 text-[0.8125rem] tracking-[0.1em] uppercase">
              Status
            </Link>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[90rem] gap-12 px-8 max-phone:px-4">
        <aside className="sticky top-16 h-[calc(100lvh-4rem)] w-60 shrink-0 overflow-y-auto py-10 max-tablet:hidden">
          <DocsSidebar />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
};
