import type { Metadata } from "next";
import { M9PackPrint } from "@/components/moscova-9/m9-pack";
import type { SpaceKey } from "@/data/moscova-9-leasing";

/** Internal A4-landscape source of the Moscova 9 Leasing Pack (OWNER R2 §10) — printed by docs/moscova-9/tools/m9-pack-pdf.cjs; noindex; «offer-print» is removed from the production artifact. */
export const metadata: Metadata = { title: "Moscova 9 — Leasing Pack (print source)", robots: { index: false, follow: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ block: "floor" }, { block: "a" }, { block: "b" }];
}

export default async function Page({ params }: { params: Promise<{ block: string }> }) {
  const { block } = await params;
  return <M9PackPrint locale="ro" edition={block as SpaceKey} />;
}
