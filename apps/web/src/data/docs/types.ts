/**
 * The shape of a documentation page.
 *
 * Pages are data, not components: the renderer in `components/docs` owns every
 * class name, so a page never carries styling and a new page is a new object.
 * Inline text supports `code`, **bold** and [links](/docs/…).
 */
export type DocBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string }
  | { type: "list"; items: readonly string[]; ordered?: boolean }
  | { type: "table"; head: readonly string[]; rows: readonly (readonly string[])[] }
  | { type: "code"; lang: string; code: string }
  | { type: "callout"; tone: "note" | "warn"; title: string; text: string };

export interface DocPage {
  slug: string;
  title: string;
  /** One sentence: the page's point. Also the meta description. */
  lead: string;
  blocks: readonly DocBlock[];
}

export interface DocGroup {
  title: string;
  slugs: readonly string[];
}
