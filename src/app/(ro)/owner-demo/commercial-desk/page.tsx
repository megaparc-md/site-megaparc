import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommercialDesk } from "@/components/commercial-desk/desk";
import { deskProperties, deskSignInImage } from "@/components/commercial-desk/properties-data";
import { cmsEditorData } from "@/components/commercial-desk/cms-targets";
import { visitPlannerOpen, visitProperties, visitRoute } from "@/data/visit-planner";
import { localePath, publicAsset } from "@/lib/site-data";
import "@/components/visit-planner/visit-planner.css";
import "@/components/commercial-desk/commercial-desk.css";
import "@/components/commercial-desk/marketing.css";
import "@/components/commercial-desk/leasing-analytics.css";
import "@/components/commercial-desk/linkedin.css";
// the commercial and content sections' own rules (11.12.2026), after the kit
import "@/components/commercial-desk/commerce.css";
import "@/components/commercial-desk/desk-art-direction.css";
import "@/components/commercial-desk/desk-palette.css";

/**
 * COMMERCIAL DESK · OWNER DEMO — the employees' cabinet of the Visit Planner (OWNER «VISIT PLANNER & COMMERCIAL DESK V1», stage 1,
 * 2026-11-27). OWNER preview only: noindex · nofollow · noarchive · nosnippet, no canonical / hreflang / Open Graph, not in the
 * sitemap, the navigation, the footer or any public page of the production edition; scripts/package-production.mjs removes every
 * owner-demo entry except the approved tenant cabinet, and the production gate fails on this path. Test data only.
 */
export const metadata: Metadata = {
  title: "Commercial Desk · OWNER DEMO · MEGAPARC",
  description: "OWNER DEMO · NOT FOR PUBLIC USE — прототип кабинета сотрудников MEGAPARC на тестовых данных.",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true, googleBot: { index: false, follow: false, noarchive: true, nosnippet: true } },
  alternates: { canonical: null, languages: {} },
  openGraph: null,
  twitter: null,
};

export default function Page() {
  if (!visitPlannerOpen) notFound();
  return <CommercialDesk plannerHref={localePath("ru", visitRoute(visitProperties[0]))} siteHref="/ru/" properties={deskProperties()} signInImage={deskSignInImage()} cms={cmsEditorData()} cmsPreviewHref={publicAsset("/owner-demo/commercial-desk/preview/")} />;
}
