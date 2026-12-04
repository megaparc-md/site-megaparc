import type { Metadata } from "next";
import { HomePage } from "@/components/pages/home";
import { JsonLd } from "@/components/json-ld";
import { organizationJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("ro", "home", "/");

export default function Page() {
  return <><JsonLd data={organizationJsonLd("ro")} /><HomePage locale="ro" /></>;
}
