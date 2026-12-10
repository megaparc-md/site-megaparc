import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsPreviewPage, cmsPreviewMetadata } from "@/components/commercial-desk/cms-preview-page";
import { visitsEndpoint } from "@/data/visit-planner";

/**
 * The preview frame of the Desk's page editor (CMS stage 1) — built only with the cabinet (NEXT_PUBLIC_VISITS_ENDPOINT): kept by
 * scripts/package-production.mjs only in a working build (the planner pages carry visits-mode), checked by scripts/qa-production.mjs.
 */
export const metadata: Metadata = { ...cmsPreviewMetadata, other: { "visits-mode": "server" } };

export default function Page() {
  if (!visitsEndpoint) notFound();
  return <CmsPreviewPage />;
}
