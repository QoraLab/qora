/**
 * Site-wide configuration — the single source of truth for SEO.
 *
 * Consumed by the metadata generator, `robots.ts`, `sitemap.ts`, and the
 * JSON-LD structured-data helper.
 *
 * The copy here is the page's own, not a second version of it: the title is
 * the heading the opening screen carries and the description is the line
 * under it, so a search result and the page it opens say the same sentence.
 */
import { getServerEnv, publicEnv } from "@/env";

/**
 * Vercel's production domain, read at build time — the fallback when a deploy
 * doesn't set `NEXT_PUBLIC_SITE_URL` (none did: the live canonical said
 * localhost). Server-only: every consumer of `siteConfig` renders on the server.
 */
const vercelProduction = getServerEnv().VERCEL_PROJECT_PRODUCTION_URL;

export const siteConfig = {
  name: "Qora",
  title: "Qora — lose the key, keep the vault",
  description:
    "Qora vaults lock your BEP-20 tokens behind a second, hash-based signature on BNB Chain. A stolen or quantum-broken private key cannot move your vault.",
  /** Where the full title is too long to stand — the app shell, a tile. */
  tagline: "Lose the key, keep the vault",
  keywords: [
    "quantum-resistant vault",
    "post-quantum",
    "hash-based signatures",
    "WOTS+",
    "BNB Chain",
    "BEP-20",
    "QORA",
  ],
  /**
   * Public origin, no trailing slash. Drives canonical URLs, OG tags, the
   * sitemap, and JSON-LD. Set `NEXT_PUBLIC_SITE_URL` in production.
   */
  url:
    publicEnv.NEXT_PUBLIC_SITE_URL ??
    (vercelProduction ? `https://${vercelProduction}` : "http://localhost:3000"),
  /** Default Open Graph / Twitter share image (path under `public/`). */
  ogImage: "/open-graph.png",
  ogImageAlt: "Qora — lose the key, keep the vault",
  /**
   * The X account, once there is one. Empty is a real answer: the metadata
   * leaves the tag out rather than pointing a card at a handle nobody owns.
   */
  twitterHandle: "",
  author: "Qora",
  /** Browser theme-color (address bar / PWA) — black, like the app and docs. */
  themeColor: "#000000",
} as const;
