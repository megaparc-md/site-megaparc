import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RootDocument } from "@/components/root-document";
import { pageMetadata, siteUrl } from "@/lib/seo";
import "../globals.css";
import "../experience.css";
import "../leasing.css";
import "../history.css";
import "../alive.css";
import "../premium.css";
import "../leasing-experience.css";
import "../r3.css";
import "../r4.css";
import "../leasing-toolkit.css";
import "../commercial.css";
import "../type.css";
import "../r8.css";
import "../r10.css";
import "../operating.css";
import "../m20-media.css";
import "../m20-tour.css";
import "../m20-mobile.css";
import "../careers.css";
import "../analytics.css";
import "../m9.css";
import "../brand.css";

/** Root layout for the RU edition: static HTML is served with lang="ru". */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...pageMetadata("ru", "home", "/"),
};

export default function RURootLayout({ children }: { children: ReactNode }) {
  return <RootDocument locale="ru">{children}</RootDocument>;
}
