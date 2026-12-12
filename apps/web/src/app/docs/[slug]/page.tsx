import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { docPages, findDoc } from "@/data/docs/pages";
import { generateMetadata as pageMetadata } from "@/utils/seo/generate-page-metadata";
import { DocPageView } from "@/views/docs/doc-page";

interface Params {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return docPages.filter((page) => page.slug !== "overview").map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = findDoc(slug);
  if (!page) return {};
  return pageMetadata({ title: `${page.title} — Qora docs`, description: page.lead, url: `/docs/${slug}` });
}

export default async function DocPage({ params }: Params) {
  const { slug } = await params;
  const page = findDoc(slug);
  if (!page || slug === "overview") notFound();
  return <DocPageView page={page} />;
}
