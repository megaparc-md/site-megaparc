import type { Metadata } from "next";
import { TechnicalSheetPrint } from "@/components/leasing-toolkit/technical-sheet-print";
import { technicalSheet } from "@/data/moscova-20-technical-sheet";
import { buildMetadata } from "@/lib/seo";

/** Internal A4-landscape source of the Moscova 20 technical sheet B1 (Leasing Pack) — printed by scripts/print-documents.mjs; noindex; removed from the production artifact with its parent offer-print. */
export const metadata: Metadata = buildMetadata("en", "/leasing/moscova-20/offer-print/technical", { title: technicalSheet.name, description: technicalSheet.name }, { noindex: true });

export default function Page() {
  return <TechnicalSheetPrint locale="en" />;
}
