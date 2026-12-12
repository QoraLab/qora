import type { DocBlock } from "@/data/docs/types";

import { DocInline } from "./doc-inline";

/**
 * Renders a page's blocks. The only place doc styling lives: content files
 * carry words, this file carries the look.
 */
const Block = ({ block }: { block: DocBlock }) => {
  switch (block.type) {
    case "p":
      return (
        <p className="text-foreground-lead mt-4 text-[1rem] leading-[1.65]">
          <DocInline text={block.text} />
        </p>
      );
    case "h2":
      return (
        <h2
          id={block.id}
          className="font-display text-foreground-strong mt-14 scroll-mt-28 text-[1.5rem] leading-[1.2] tracking-[0.01em] uppercase"
        >
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3 className="font-display text-foreground-strong mt-8 text-[1.125rem] leading-[1.3] uppercase">
          {block.text}
        </h3>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          className={`text-foreground-lead mt-4 space-y-2 pl-6 text-[1rem] leading-[1.6] ${
            block.ordered ? "marker:text-accent list-decimal" : "marker:text-accent list-disc"
          }`}
        >
          {block.items.map((item) => (
            <li key={item} className="pl-1">
              <DocInline text={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "table":
      return (
        <div className="shadow-glass bg-surface-glass-subtle rounded-panel mt-6 overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-[0.9375rem]">
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th
                    key={cell}
                    className="font-display text-foreground-quiet border-divider border-b px-4 py-3 text-[0.75rem] font-medium tracking-[0.08em] uppercase"
                  >
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-rule border-b last:border-b-0">
                  {row.map((cell, index) => (
                    <td
                      key={`${index}-${cell}`}
                      className={`px-4 py-3 align-top leading-[1.5] ${index === 0 ? "text-foreground-strong" : "text-foreground-subtle"}`}
                    >
                      <DocInline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "code":
      return (
        <figure className="shadow-glass bg-code rounded-panel mt-6 overflow-hidden">
          <figcaption className="font-display text-foreground-quiet border-rule border-b px-4 py-2 text-[0.6875rem] tracking-[0.12em] uppercase">
            {block.lang}
          </figcaption>
          <pre className="text-foreground-panel overflow-x-auto px-4 py-4 font-mono text-[0.8125rem] leading-[1.65]">
            <code>{block.code}</code>
          </pre>
        </figure>
      );
    case "callout":
      return (
        <aside
          className={`rounded-panel mt-6 border-l-[0.1875rem] px-5 py-4 ${
            block.tone === "warn" ? "bg-surface-glass border-accent" : "bg-surface-glass-subtle border-divider"
          }`}
        >
          <p className="font-display text-accent text-[0.75rem] tracking-[0.1em] uppercase">{block.title}</p>
          <p className="text-foreground-lead mt-2 text-[0.9375rem] leading-[1.6]">
            <DocInline text={block.text} />
          </p>
        </aside>
      );
  }
};

export const DocBlocks = ({ blocks }: { blocks: readonly DocBlock[] }) => (
  <>
    {blocks.map((block, index) => (
      <Block key={index} block={block} />
    ))}
  </>
);
