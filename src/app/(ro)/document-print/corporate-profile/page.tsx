import type { Metadata } from "next";
import { CorporateProfilePrint } from "@/components/documents/corporate-profile-print";
import { corporateProfile } from "@/data/corporate-profile";
import { buildMetadata } from "@/lib/seo";

/** Internal 16:9 source of the MEGAPARC Corporate Profile 2026 — printed by scripts/print-documents.mjs; noindex; the whole document-print tree is removed from the production artifact (scripts/package-production.mjs). */
export const metadata: Metadata = buildMetadata("ro", "/document-print/corporate-profile", { title: corporateProfile.name, description: corporateProfile.name }, { noindex: true });

export default function Page() {
  return <CorporateProfilePrint locale="ro" />;
}
