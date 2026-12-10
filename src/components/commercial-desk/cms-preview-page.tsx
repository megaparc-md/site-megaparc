import type { Metadata } from "next";
import { CmsPreview } from "@/components/commercial-desk/cms-preview";
import { cmsPreviewTargets } from "@/components/commercial-desk/cms-targets";

/**
 * WEBSITE CONTENT · the preview page of the page editor — the same rules as the cabinet (/desk/): never indexed, no canonical, hreflang,
 * Open Graph or Twitter card, not in the sitemap, never linked from a public page, the address never sent as a Referer. It works ONLY inside
 * a frame of the Desk's own origin: opened by itself, or framed by another site, the page stays blank before anything renders. It holds no
 * data — the Desk tab posts the draft (cms-preview-protocol.ts).
 */
export const cmsPreviewMetadata: Metadata = {
  title: "Предпросмотр · Commercial Desk · MEGAPARC",
  description: "Предпросмотр страницы в кабинете коммерческого отдела MEGAPARC.",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true, googleBot: { index: false, follow: false, noarchive: true, nosnippet: true } },
  alternates: { canonical: null, languages: {} },
  openGraph: null,
  twitter: null,
  referrer: "no-referrer",
};

/** blank unless framed by a page of the same origin (the Desk); a cross-origin parent throws on `location` → blank as well */
const FRAME_ONLY = "try { if (window.top === window.self || window.parent.location.origin !== window.location.origin) document.documentElement.style.display = 'none'; } catch (e) { document.documentElement.style.display = 'none'; }";

export function CmsPreviewPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FRAME_ONLY }} />
      <CmsPreview targets={cmsPreviewTargets()} />
    </>
  );
}
