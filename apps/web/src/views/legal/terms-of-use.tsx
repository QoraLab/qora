import type { Metadata } from "next";

import { LEGAL_UPDATED, termsOfUse } from "@/data/mocks/legal";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";

import { LegalDocument } from "./legal-document";

export const termsOfUseMetadata: Metadata = generateMetadata({
  title: `${termsOfUse.title} — Qora`,
  description: termsOfUse.intro,
  url: "/terms-of-use",
});

export const TermsOfUseView = () => (
  <LegalDocument {...termsOfUse} updated={LEGAL_UPDATED} />
);
