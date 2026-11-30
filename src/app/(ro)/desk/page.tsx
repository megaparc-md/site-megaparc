import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommercialDesk } from "@/components/commercial-desk/desk";
import { visitProperties, visitRoute, visitsEndpoint } from "@/data/visit-planner";
import { localePath } from "@/lib/site-data";
import "@/components/visit-planner/visit-planner.css";
import "@/components/commercial-desk/commercial-desk.css";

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
  other: { "visits-mode": "server" },
};

export default function Page() {
  if (!visitsEndpoint) notFound();
  return <CommercialDesk plannerHref={localePath("ru", visitRoute(visitProperties[0]))} siteHref="/ru/" />;
}
