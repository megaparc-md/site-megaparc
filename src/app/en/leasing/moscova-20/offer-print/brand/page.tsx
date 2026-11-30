import type { Metadata } from "next";
import { OfferPrintBrand } from "@/components/leasing-toolkit/offer-print-brand";
import { offerBrand } from "@/data/moscova-20-offer-brand";
import { buildMetadata } from "@/lib/seo";

/** Internal A4-landscape source of the Moscova 20 commercial leasing proposal, brand edition B2 — printed by scripts/moscova-20-dossier.mjs --route offer-print/brand; noindex; removed from the production artifact with its parent offer-print. */
export const metadata: Metadata = buildMetadata("en", "/leasing/moscova-20/offer-print/brand", { title: offerBrand.footer, description: offerBrand.footer }, { noindex: true });

export default function Page() {
  return <OfferPrintBrand locale="en" />;
}
