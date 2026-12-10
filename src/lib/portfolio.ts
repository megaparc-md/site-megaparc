import { availabilityOf, getProject, spacesFor, type ProjectEntry } from "@/content/source";
import type { AvailableSpace } from "@/data/leasing-inventory";
import { landRecords } from "@/data/demo-content";
import { localePath, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * PORTFOLIO STRUCTURE — OWNER «R3.3 STRICT OWNER CORRECTION» §5 (2026-11-10). One source for every listing
 * (Projects, Leasing, the header dropdown, the footer, Home, History): three categories, OWNER order.
 *   A · LEASING — Moscova 20 · Moscova 9 · Dacia 31 · Creangă 78, ordered by status (leasingRank — each with its own status, never copied)
 *   B · LAND FOR DEVELOPMENT — Hîncești · Drochia · Orhei · Chișinău · Florilor 32/2 (never mixed with operating assets)
 *   C · PROJECTS UNDER DEVELOPMENT / CONSTRUCTION — VATRA · Vasile Lupu 48/3 (never presented as leasing)
 * Only OWNER-confirmed values are shown; a missing value is an OWNER INPUT (docs/OWNER_INPUTS_R3.md), never invented.
 */
export type PortfolioKey = "leasing" | "land" | "development";

export const portfolioCategories: { key: PortfolioKey; anchor: string; label: Localized; title: Localized; lead: Localized }[] = [
  {
    key: "leasing",
    anchor: "leasing",
    label: { ro: "Închiriere", ru: "Аренда", en: "Leasing" },
    title: { ro: "Clădiri MEGAPARC pentru închiriere.", ru: "Объекты MEGAPARC в\u00a0аренде.", en: "MEGAPARC buildings for lease." },
    lead: { ro: "Clădiri în exploatare, deținute de companie — fiecare cu statusul său actual.", ru: "Действующие здания в\u00a0собственности компании\u00a0— у\u00a0каждого свой актуальный статус.", en: "Operating buildings owned by the company — each with its own current status." },
  },
  {
    key: "land",
    anchor: "land",
    // OWNER «LAND DEVELOPMENT OPPORTUNITIES» §20 (2026-11-10): land appears as development opportunities, not generic projects
    label: { ro: "Oportunități de dezvoltare", ru: "Возможности для\u00a0девелопмента", en: "Development opportunities" },
    title: { ro: "Terenul ca oportunitate de dezvoltare.", ru: "Земля как возможность для\u00a0девелопмента.", en: "Land as a development opportunity." },
    lead: { ro: "Terenuri în proprietatea MEGAPARC. Planurile pentru fiecare teren se publică după aprobare.", ru: "Участки в\u00a0собственности MEGAPARC. Планы по\u00a0каждому участку публикуем после утверждения.", en: "Plots owned by MEGAPARC. Plans for each plot will be published once approved." },
  },
  {
    key: "development",
    anchor: "development",
    label: { ro: "Proiecte în dezvoltare și construcție", ru: "Проекты в\u00a0разработке и\u00a0строительстве", en: "Projects under development and construction" },
    title: { ro: "Proiecte proprii în lucru.", ru: "Собственные проекты в\u00a0работе.", en: "Our own projects in progress." },
    lead: { ro: "Spațiile din aceste proiecte nu se oferă deocamdată spre închiriere.", ru: "Помещения в\u00a0этих проектах пока не\u00a0предлагаются в\u00a0аренду.", en: "Space in these projects is not offered for lease yet." },
  },
];

/** A · LEASING — the base order (OWNER «LEASING NAVIGATION FIX» §2, 07.12.2026); the public order follows the status (leasingRank). */
export const leasingSlugs = ["moscova-20", "moscova-9", "dacia-31", "creanga-78"] as const;

/**
 * Leasing status where no unit is published and the building is not fully let. Dacia 31 (OWNER R3 / R3.1 / R3.2: an
 * active leasing asset with a viewing) — the draft offer «5 223 m² from 1 January 2027» is not OWNER-confirmed
 * (OWNER data 2026-10-09: unpublished until confirmed; R3.3 §7: «Do not assume 01.01.2027 applies to Dacia 31»), so
 * area and timing are «on request» until the OWNER confirms them.
 */
export const leasingOnRequest: Partial<Record<string, Localized>> = {
  "dacia-31": { ro: "Se închiriază · suprafața și termenele — la cerere", ru: "Сдаётся в\u00a0аренду · площадь и\u00a0сроки\u00a0— по\u00a0запросу", en: "For lease · area and timing on request" },
};

/**
 * THE LEASING ORDER — OWNER «LEASING NAVIGATION FIX» §3 (07.12.2026): read from the one unit register, so a change of status moves the
 * building in every listing without a code change — 0 available now · 1 open to commercial proposals (a scheduled vacancy: never
 * «available now» before the vacancy is confirmed in fact) · 2 upcoming availability (a dated offer) · 3 partly let with space offered
 * (a reserved unit; a building offered on request) · 4 fully let (no published space — a physical vacancy is never shown as available).
 * The base order breaks a tie.
 */
export type LeasingRank = 0 | 1 | 2 | 3 | 4;
const unitRank = (space: AvailableSpace): LeasingRank => {
  const availability = availabilityOf(space);
  if (availability.key === "now") return 0;
  if (space.scheduledVacancy && availability.key === "soon") return 1;
  return availability.key === "soon" ? 2 : 3;
};
export function leasingRank(slug: string): LeasingRank {
  const units = spacesFor(slug);
  if (units.length) return Math.min(...units.map(unitRank)) as LeasingRank;
  return leasingOnRequest[slug] ? 3 : 4;
}
/** the leasing buildings in the public order: current offers by status, fully let last */
export const leasingProjects = (): ProjectEntry[] =>
  leasingSlugs
    .map((slug, order) => ({ project: getProject(slug), rank: leasingRank(slug), order }))
    .filter((item): item is { project: ProjectEntry; rank: LeasingRank; order: number } => Boolean(item.project))
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map((item) => item.project);

/** A fully let building in the leasing portfolio keeps a waiting list (OWNER 2026-10-09: «only fully let and a waitlist»). */
export const waitlistLabel: Localized = { ro: "Înscrieți-vă pe lista de așteptare", ru: "Встать в\u00a0лист ожидания", en: "Join the waiting list" };
export const waitlistHref = (locale: SiteLocale, slug: string) => `${localePath(locale, "/contact")}?subject=lease&property=${slug}#occupier`;
export const viewingPropertyHref = (locale: SiteLocale, slug: string) => `${localePath(locale, "/contact")}?subject=lease&property=${slug}#occupier`;

export const hasPublishedOffer = (slug: string) => spacesFor(slug).length > 0;

/** OWNER CORRECTION — MOSCOVA 9 (2026-11-23): a fully let building that takes no lease requests — no waiting list, no lease CTA, no form. */
export const leaseRequestsClosed: ReadonlySet<string> = new Set(["moscova-9"]);

/** B · LAND FOR DEVELOPMENT — OWNER order; areas only where OWNER-confirmed (landRecords). */
export type LandItem = { slug: string; name: Localized; place: Localized | null; area: Localized | null; page: string | null };
const landArea = (slug: string): Localized | null => {
  const record = landRecords.find((plot) => plot.slug === slug);
  return record && record.area ? record.point.value : null;
};
export const landPortfolio: LandItem[] = [
  { slug: "hincesti", name: { ro: "Hîncești", ru: "Hîncești", en: "Hîncești" }, place: { ro: "Hîncești", ru: "Хынчешты", en: "Hîncești" }, area: landArea("hincesti"), page: null },
  { slug: "drochia", name: { ro: "Drochia", ru: "Drochia", en: "Drochia" }, place: { ro: "Drochia", ru: "Дрокия", en: "Drochia" }, area: landArea("drochia"), page: "drochia" },
  { slug: "orhei", name: { ro: "Orhei", ru: "Orhei", en: "Orhei" }, place: { ro: "Orhei", ru: "Орхей", en: "Orhei" }, area: landArea("orhei"), page: null },
  { slug: "chisinau", name: { ro: "Chișinău", ru: "Chișinău", en: "Chișinău" }, place: { ro: "Chișinău", ru: "Кишинэу", en: "Chișinău" }, area: null, page: null },
  // a repositioning / redevelopment opportunity: 0,847 ha of land + 1 490 m² of registered existing construction (OWNER, LAND brief §18)
  { slug: "florilor-32-2", name: { ro: "Florilor 32/2", ru: "Florilor 32/2", en: "Florilor 32/2" }, place: null, area: { ro: "0,847 ha + construcție 1\u00a0490 m²", ru: "0,847 га + постройка 1 490 м²", en: "0.847 ha + 1,490 m² building" }, page: null },
];
export const landWithoutArea = landPortfolio.filter((plot) => !plot.area).length;

/** C · PROJECTS UNDER DEVELOPMENT / CONSTRUCTION — OWNER order. Vasile Lupu 48/3: name and category only (OWNER R3.3). */
export type DevelopmentItem = { slug: string; name: string; status: Localized; page: string | null };
export const developmentPortfolio = (): DevelopmentItem[] => {
  const vatra = getProject("vatra");
  return [
    ...(vatra ? [{ slug: vatra.slug, name: vatra.name, status: vatra.card.status, page: vatra.slug }] : []),
    // OWNER tax data (R3.3.1 §14): the plot and the registered existing building — never read as the future project's GBA
    { slug: "vasile-lupu-48-3", name: "Vasile Lupu 48/3", status: { ro: "Teren 1\u00a0000 m² · construcție existentă înregistrată 172,1 m²", ru: "Участок 1 000 м² · зарегистрированная существующая постройка 172,1 м²", en: "Plot 1,000 m² · registered existing building 172.1 m²" }, page: null },
  ];
};

/** Where an item without its own page links to: its category on the Projects page. */
export const itemHref = (locale: SiteLocale, page: string | null, anchor: string) => (page ? localePath(locale, `/projects/${page}`) : `${localePath(locale, "/projects")}#${anchor}`);

export const portfolioCounts = () => ({ leasing: leasingSlugs.length, land: landPortfolio.length, development: developmentPortfolio().length });
