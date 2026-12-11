import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommercialDesk } from "@/components/commercial-desk/desk";
import { deskProperties, deskSignInImage } from "@/components/commercial-desk/properties-data";
import { cmsEditorData } from "@/components/commercial-desk/cms-targets";
import { visitProperties, visitRoute, visitsEndpoint } from "@/data/visit-planner";
import { localePath, publicAsset } from "@/lib/site-data";
import "@/components/visit-planner/visit-planner.css";
import "@/components/commercial-desk/commercial-desk.css";
import "@/components/commercial-desk/leasing-analytics.css";
import "@/components/commercial-desk/linkedin.css";
import "@/components/commercial-desk/marketing.css";
// the commercial and content sections' own rules (11.12.2026), after the kit
import "@/components/commercial-desk/commerce.css";
import "@/components/commercial-desk/desk-art-direction.css";
import "@/components/commercial-desk/desk-palette.css";

/**
 * COMMERCIAL DESK — the working cabinet of the commercial department (OWNER «COMMERCIAL DESK V2» + «FINALIZATION FOR PRODUCTION»,
 * 2026-11-30). It exists only in a build that carries NEXT_PUBLIC_VISITS_ENDPOINT; without it the route is not built (notFound here,
 * removed by scripts/package-production.mjs, failed by scripts/qa-production.mjs). Never indexed, never linked from a public page, not in
 * the sitemap; the cabinet shows nothing before the employee signs in by the bot's one-time link (/desk in a private chat with the bot)
 * and every action is checked by the server (session → active → Telegram id allowed → role → permission). The demonstration cabinet
 * stays at /owner-demo/commercial-desk in the OWNER preview.
 */
export const metadata: Metadata = {
  title: "Commercial Desk · MEGAPARC",
  description: "Кабинет коммерческого отдела MEGAPARC.",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true, googleBot: { index: false, follow: false, noarchive: true, nosnippet: true } },
  alternates: { canonical: null, languages: {} },
  openGraph: null,
  twitter: null,
  // independent audit P2-SEC-001 (interim, until the hosting can send headers): the cabinet's address never travels as a Referer
  referrer: "no-referrer",
  other: { "visits-mode": "server" },
};

/**
 * P2-SEC-001 (interim): GitHub Pages cannot send X-Frame-Options / CSP frame-ancestors, so the cabinet refuses to work inside another
 * page's frame (clickjacking): the page stays blank when framed. Runs before the cabinet renders; nothing else changes.
 */
const FRAME_GUARD = "if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location.replace(window.self.location.href); } catch (e) {} }";

export default function Page() {
  if (!visitsEndpoint) notFound();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FRAME_GUARD }} />
      <CommercialDesk plannerHref={localePath("ru", visitRoute(visitProperties[0]))} siteHref="/ru/" properties={deskProperties()} signInImage={deskSignInImage()} cms={cmsEditorData()} cmsPreviewHref={publicAsset("/desk/preview/")} />
    </>
  );
}
