import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsPreviewPage, cmsPreviewMetadata } from "@/components/commercial-desk/cms-preview-page";
import { visitPlannerOpen } from "@/data/visit-planner";

/** the preview frame of the demonstration cabinet's page editor (OWNER preview only — the owner-demo tree never ships) */
export const metadata: Metadata = { ...cmsPreviewMetadata, title: "Предпросмотр · OWNER DEMO · MEGAPARC" };

export default function Page() {
  if (!visitPlannerOpen) notFound();
  return <CmsPreviewPage />;
}
