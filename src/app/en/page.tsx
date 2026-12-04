import type { Metadata } from "next";
import { HomePage } from "@/components/pages/home";
import { JsonLd } from "@/components/json-ld";
import { organizationJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("en", "home", "/");

export default function Page() {
  return <><JsonLd data={organizationJsonLd("en")} /><HomePage locale="en" /></>;
}
