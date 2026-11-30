import type { Metadata } from "next";
import { SitePrivacyPage } from "@/components/pages/site-privacy";
import { sitePrivacyMetadata } from "@/lib/seo";

/** The site's privacy policy (RM, 30.11) — production keeps this route only once the lawyer approved it with no placeholder left (scripts/package-production.mjs). */
export const metadata: Metadata = sitePrivacyMetadata("ru");

export default function Page() {
  return <SitePrivacyPage locale="ru" />;
}
