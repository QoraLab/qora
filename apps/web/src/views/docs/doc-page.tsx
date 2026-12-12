import Link from "next/link";

import { DocBlocks } from "@/components/docs/doc-blocks";
import { DocInline } from "@/components/docs/doc-inline";
import { docGroups, docHref, findDoc } from "@/data/docs/pages";
import type { DocPage } from "@/data/docs/types";

const ORDER = docGroups.flatMap((group) => group.slugs);

/** One documentation page: title, lead, blocks, an on-page index, prev / next. */
export const DocPageView = ({ page }: { page: DocPage }) => {
  const index = ORDER.indexOf(page.slug);
  const prev = index > 0 ? findDoc(ORDER[index - 1]) : undefined;
  const next = index < ORDER.length - 1 ? findDoc(ORDER[index + 1]) : undefined;
  const sections = page.blocks.flatMap((block) => (block.type === "h2" ? [block] : []));
  const group = docGroups.find((g) => g.slugs.includes(page.slug));

  return (
    <div className="flex gap-12">
      <article className="min-w-0 max-w-[46rem] flex-1 py-12">
        <p className="font-display text-accent text-[0.75rem] tracking-[0.14em] uppercase">{group?.title}</p>
        <h1 className="font-display text-foreground-strong mt-3 text-[2.75rem] leading-[1.05] uppercase max-phone:text-[2rem]">
          {page.title}
        </h1>
        <p className="text-foreground-panel mt-5 text-[1.1875rem] leading-[1.55]">
          <DocInline text={page.lead} />
        </p>
        <div className="bg-rule mt-8 h-px w-full" />
        <DocBlocks blocks={page.blocks} />

        <nav aria-label="Pages" className="border-rule mt-16 grid grid-cols-2 gap-4 border-t pt-8">
          {prev ? (
            <Link href={docHref(prev.slug)} className="shadow-glass bg-surface-glass-subtle rounded-panel hover:bg-surface-glass group px-5 py-4">
              <span className="font-display text-foreground-quiet text-[0.6875rem] tracking-[0.12em] uppercase">Previous</span>
              <span className="text-foreground-strong mt-1 block group-hover:text-accent">{prev.slug === "overview" ? "Overview" : prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={docHref(next.slug)} className="shadow-glass bg-surface-glass-subtle rounded-panel hover:bg-surface-glass group px-5 py-4 text-right">
              <span className="font-display text-foreground-quiet text-[0.6875rem] tracking-[0.12em] uppercase">Next</span>
              <span className="text-foreground-strong mt-1 block group-hover:text-accent">{next.title}</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </article>

      {sections.length > 1 && (
        <aside className="sticky top-16 h-fit w-52 shrink-0 py-12 max-laptop:hidden">
          <p className="font-display text-foreground-quiet text-[0.6875rem] tracking-[0.14em] uppercase">On this page</p>
          <ul className="mt-3 space-y-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-foreground-muted hover:text-foreground-strong text-[0.875rem] leading-[1.4]">
                  {section.text}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
};
