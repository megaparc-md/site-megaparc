import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourPage } from "@/components/tour/tour-page";
import { m20TourLayer, m20TourLive } from "@/data/moscova-20-media";
import { tourMetadata } from "@/lib/seo";
import { publicAsset } from "@/lib/site-data";

/** Moscova 20 · the 360° tour on a page of its own, with the MEGAPARC layer (OWNER «MEGAPARC 360° SIGNATURE EXPERIENCE R4», 2026-11-26). */
export const metadata: Metadata = tourMetadata("ru");

export default function Page() {
  const live = m20TourLive();
  if (!live) notFound();
  return <TourPage src={publicAsset(live.path)} lang="ru" startScene={live.startScene} scenes={live.scenes.map((scene) => scene.id)} layer={m20TourLayer()} title={live.copy.region.ru} fallback={live.copy.openPage.ru} />;
}
