import { availabilityLabel, getProject, spaceArea, spacesFor } from "@/content/source";
import { visitProperties, visitRoute } from "@/data/visit-planner";
import { localePath, locales } from "@/lib/site-data";
import type { DeskProperty } from "@/components/commercial-desk/properties";

/**
 * COMMERCIAL DESK — the property cards of «Объекты», built on the SERVER page from the website's own property records (content/source.ts):
 * the same place, area, status and published offer the public pages show, in RO / RU / EN — never typed again, nothing the site does not
 * publish. Only plain strings reach the browser (the data layer stays out of the cabinet's bundle).
 */
const ORDER = ["moscova-20", "moscova-9", "dacia-31", "creanga-78"] as const;
const each = (fn: (locale: (typeof locales)[number]) => string) => ({ ro: fn("ro"), ru: fn("ru"), en: fn("en") });

export function deskProperties(): DeskProperty[] {
  return ORDER.flatMap((slug) => {
    const project = getProject(slug);
    if (!project) return [];
    const online = visitProperties.includes(slug);
    return [{
      slug,
      name: project.name,
      place: project.card.place,
      size: project.card.size,
      status: project.card.status,
      image: project.media?.card ?? null,
      online,
      pageHref: each((locale) => localePath(locale, `/projects/${slug}`)),
      plannerHref: online ? each((locale) => localePath(locale, visitRoute(slug))) : null,
      spaces: spacesFor(slug).map((space) => {
        const area = spaceArea(space, "ro");
        return { id: space.id, code: space.code, unit: space.unit, area: area === null ? null : each((locale) => spaceArea(space, locale) ?? ""), availability: each((locale) => availabilityLabel(space, locale)) };
      }),
    }];
  });
}

/** the sign-in page's photograph: Dacia 31 (the site's strongest exterior, its home hero) as an upright crop */
export function deskSignInImage(): string | null {
  return getProject("dacia-31")?.media?.portrait ?? null;
}
