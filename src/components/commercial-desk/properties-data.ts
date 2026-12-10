import { availabilityLabel, availabilityOf, getProject, isDemoField, spaceArea, spacesFor } from "@/content/source";
import { deskTermsOf, isCurrent, registerEntry, type AreaFigure } from "@/data/commercial-register";
import { assetOccupancy, type OperatingSlug } from "@/data/demo-content";
import { commercialCopy, rateText, rentCalculation } from "@/data/moscova-20-commercial";
import { visitProperties, visitRoute } from "@/data/visit-planner";
import { localePath, locales } from "@/lib/site-data";
import type { DeskArea, DeskConfiguration, DeskPortfolio, DeskProperty, DeskTermsDetail } from "@/components/commercial-desk/properties";

/**
 * COMMERCIAL DESK — the property cards of «Объекты», built on the SERVER page from the website's own property records (content/source.ts):
 * the same place, area, status and published offer the public pages show, in RO / RU / EN — never typed again, nothing the site does not
 * publish. Only plain strings reach the browser (the data layer stays out of the cabinet's bundle).
 */
const ORDER = ["moscova-20", "moscova-9", "dacia-31", "creanga-78"] as const;
const each = (fn: (locale: (typeof locales)[number]) => string) => ({ ro: fn("ro"), ru: fn("ru"), en: fn("en") });

/** the date of the OWNER's occupancy figures (src/data/demo-content.ts → assetOccupancy, «OWNER 2026-10-09») */
const OCCUPANCY_AS_OF = "2026-10-09";
const PORTFOLIO_SOURCE = {
  ro: "Suprafața clădirii și gradul de ocupare — datele proprietarului; spațiile libere și viitoare — ofertele publicate pe site.",
  ru: "Площадь здания и\u00a0занятость\u00a0— данные собственника; свободные и\u00a0будущие помещения\u00a0— опубликованные предложения сайта.",
  en: "Building area and occupancy — the owner's figures; free and upcoming spaces — the offers published on the website.",
};

/**
 * the property's place in the portfolio for «Главная» (DeskPortfolio, the type of d5): the owner's building area and occupied area (never the
 * registered area), the free area as the site publishes it — «fully-let» when the occupied area is the whole building, «offered» = the published
 * spaces available now (a space with a smaller agreed part counts once, at its marketed area), «on-request» when a vacancy exists but nothing is
 * published (Dacia 31) — and the published spaces available from a date. A scheduled vacancy (Moscova 9) is provisional: its date is the planned
 * vacating of an occupied floor, not a hand-over date. null — the property has no owner occupancy figures («нет данных»).
 */
function portfolioOf(slug: string): DeskPortfolio | null {
  const figures = (assetOccupancy as Partial<Record<string, { total: number; occupied: number }>>)[slug as OperatingSlug];
  if (!figures) return null;
  const spaces = spacesFor(slug);
  const now = spaces.filter((space) => space.status === "AVAILABLE_NOW" && availabilityOf(space).key === "now" && !isDemoField(space, "area"));
  const offered = Math.round(now.reduce((sum, space) => sum + space.area, 0) * 100) / 100;
  const free: DeskPortfolio["free"] = figures.occupied >= figures.total ? { state: "fully-let" } : now.length ? { state: "offered", area: offered } : { state: "on-request" };
  const upcoming = spaces.filter((space) => space.status === "AVAILABLE_FROM_DATE" && space.availableFrom).map((space) => ({
    from: space.availableFrom as string,
    area: isDemoField(space, "area") ? null : space.area,
    provisional: Boolean(space.scheduledVacancy) || isDemoField(space, "availableFrom"),
    scheduledVacancy: Boolean(space.scheduledVacancy),
  }));
  return { buildingArea: figures.total, occupied: figures.occupied, free, upcoming, source: PORTFOLIO_SOURCE, asOf: OCCUPANCY_AS_OF };
}

/**
 * the commercial register of the object for the property card (d5, 09.12.2026), read on the server page: every area by its kind (D6 — never
 * one «area»; an internal figure keeps external: false), the alternative configurations of one space (M9: the whole floor · block A · block B
 * — the offers of the register, never added up), and the terms with the version they were approved in. Absent for an object without an
 * entry (Dacia 31 — on request, Creangă 78 — fully let): the card shows no block, never a zero.
 */
const PROVISIONAL_NOTE = {
  ro: "Suprafață preliminară — până la confirmarea arhitectului.",
  ru: "Предварительная площадь\u00a0— до подтверждения архитектором.",
  en: "Provisional area — until the architect confirms it.",
};
const FLOOR_NOTE = {
  ro: "Fără încăperile a căror proprietate se verifică.",
  ru: "Без помещений, собственность которых проверяется.",
  en: "Without the rooms whose ownership is being verified.",
};
function registerOf(slug: string): { areas?: DeskArea[]; configurations?: DeskConfiguration[]; termsDetail?: DeskTermsDetail } {
  const entry = registerEntry(slug);
  if (!entry) return {};
  const figures = entry.figures.filter((figure): figure is AreaFigure => figure.kind === "area");
  const areas: DeskArea[] = figures.map((figure) => ({
    key: figure.key, kind: figure.areaKind, value: figure.value, label: figure.label, evidence: figure.evidence,
    decision: figure.approval.decision, date: figure.approval.date, external: figure.external,
  }));
  // the offers of one space are its configurations — shown only where there is a choice (two or more)
  const offers = figures.filter((figure) => figure.areaKind === "offer");
  const space = spacesFor(slug).find((item) => item.code === entry.unit);
  const configurations: DeskConfiguration[] | undefined = space && offers.length > 1 ? [{
    space: space.id,
    options: offers.map((figure) => {
      const notes = [figure.key === "offer" && slug === "moscova-9" ? FLOOR_NOTE : null, figure.evidence === "PROVISIONAL" ? PROVISIONAL_NOTE : null].filter((note): note is typeof FLOOR_NOTE => Boolean(note));
      return {
        key: figure.key, label: figure.label, area: figure.value,
        note: notes.length ? { ro: notes.map((n) => n.ro).join(" "), ru: notes.map((n) => n.ru).join(" "), en: notes.map((n) => n.en).join(" ") } : null,
      };
    }),
  }] : undefined;
  const { terms } = entry;
  const termsDetail: DeskTermsDetail = {
    rates: terms.rates, depositMonths: terms.depositMonths, feePercentOfUtilities: terms.feePercentOfUtilities,
    leaseTermYears: [terms.leaseTermYears[0], terms.leaseTermYears[1]], leaseTermExtendedYears: terms.leaseTermExtendedYears,
    indexation: terms.indexation, availableFrom: terms.availableFrom,
    // stage 1 keeps the current version only (its history arrives with the register's own journal)
    versions: [{ n: entry.version.n, date: entry.version.date, decision: entry.version.decision }],
    current: isCurrent(entry),
  };
  return { areas, ...(configurations ? { configurations } : {}), termsDetail };
}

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
      terms: deskTermsOf(slug),
      portfolio: portfolioOf(slug),
      ...registerOf(slug),
      spaces: spacesFor(slug).map((space) => {
        const area = spaceArea(space, "ro");
        // the published monthly rent exists only where the site publishes rates (Moscova 20: the levels × their rates, the terrace apart)
        const calc = slug === "moscova-20" && space.breakdown ? rentCalculation(space.breakdown, "ro") : null;
        const charged = calc && calc.lines.length ? Math.round(calc.lines.reduce((sum, line) => sum + line.area, 0) * 100) / 100 : null;
        return {
          id: space.id, code: space.code, unit: space.unit, area: area === null ? null : each((locale) => spaceArea(space, locale) ?? ""), availability: each((locale) => availabilityLabel(space, locale)),
          areaValue: isDemoField(space, "area") || space.areaMin !== undefined ? null : space.area, chargedArea: charged, monthly: calc && calc.lines.length ? calc.monthly : null,
          levels: space.breakdown && !isDemoField(space, "area") ? space.breakdown.map((level) => ({ key: level.key, label: level.label, area: level.area, charged: Boolean(calc?.lines.some((line) => line.key === level.key)) })) : null,
          rates: calc && calc.lines.length ? calc.lines.map((line) => ({ key: line.key, rate: Math.round(line.rate * 100) / 100, text: each((locale) => `${commercialCopy.level[line.key][locale]} — ${rateText(line.rate, locale)}`) })) : null,
        };
      }),
    }];
  });
}

/** the sign-in page's photograph: Dacia 31 (the site's strongest exterior, its home hero) as an upright crop */
export function deskSignInImage(): string | null {
  return getProject("dacia-31")?.media?.portrait ?? null;
}
