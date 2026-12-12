import { notFound } from "next/navigation";

import { findDoc } from "@/data/docs/pages";
import { generateMetadata as pageMetadata } from "@/utils/seo/generate-page-metadata";
import { DocPageView } from "@/views/docs/doc-page";

const page = findDoc("overview");

export const metadata = pageMetadata({
  title: "Docs — Qora",
  description: page?.lead,
  url: "/docs",
});

export default function DocsIndexPage() {
  if (!page) notFound();
  return <DocPageView page={page} />;
}
