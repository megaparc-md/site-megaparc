import type { MetadataRoute } from "next";
import { leasingExperienceForSpace, listProjects, listVacancies, publicSpaces } from "@/content/source";
import { m20TourLive } from "@/data/moscova-20-media";
import { privacyReady } from "@/lib/candidate-privacy";
import { siteUrl } from "@/lib/seo";
import { localePath, locales, type SiteLocale } from "@/lib/site-data";

/**
 * sitemap.xml — OWNER "PRODUCTION V1" (2026-11-09) §8: every public page in RO / RU / EN with its hreflang
 * alternates, on the canonical origin. Internal review routes (brand system, CMS workflow) are not public and
 * are not listed; a unit with a leasing experience is canonical on its property page, so only that is listed.
 */
export const dynamic = "force-static";

const hreflang: Record<SiteLocale, string> = { ro: "ro-MD", ru: "ru", en: "en" };
const pages = ["/", "/about", "/history", "/projects", "/leasing", "/partnership", "/offer", "/careers", "/contact"];

// the static export uses trailing slashes — the canonical URL of every page ends with "/"
const url = (path: string) => `${siteUrl}${path === "/" ? "/" : `${path}/`}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...pages,
    ...listProjects().map((project) => `/projects/${project.slug}`),
    ...publicSpaces.filter((space) => !leasingExperienceForSpace(space.id)).map((space) => `/leasing/${space.id}`),
    // the Moscova 20 Digital Leasing Pack (OWNER toolkit mandate 2026-11-11) — public; its dossier-print source is internal and not listed
    "/leasing/moscova-20/pack",
    // the Moscova 20 360° tour on a page of its own (R4, 2026-11-26) — while the package is delivered
    ...(m20TourLive() ? ["/leasing/moscova-20/tour"] : []),
    // the producer calculator v2.1 — public from Release 2 (OWNER «NEXT ACTIONS 14.11» §3)
    "/producer-economics",
    // open vacancies only (OWNER «MEGAPARC CAREERS», 2026-11-25 §10) — a paused or closed vacancy leaves the sitemap with its next build
    ...listVacancies().map((vacancy) => `/careers/${vacancy.slug}`),
    // the candidate privacy notice — only once approved (Codex P1-02); the draft is OWNER-preview only
    ...(privacyReady ? ["/careers/privacy"] : []),
  ];
  return paths.flatMap((path) =>
    locales.map((locale) => ({
      url: url(localePath(locale, path)),
      alternates: {
        languages: {
          ...Object.fromEntries(locales.map((l) => [hreflang[l], url(localePath(l, path))])),
          "x-default": url(localePath("ro", path)),
        },
      },
    })),
  );
}
