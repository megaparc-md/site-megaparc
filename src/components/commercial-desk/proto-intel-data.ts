/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the demonstration data of the tabs overview · demand · competitors · seo · sources
 * (OWNER «SEARCH & MARKET INTELLIGENCE», 11.12.2026 — a UI prototype for the 12:00 presentation; session 6f). Every figure is conditional
 * and carries its kind (Trust); nothing here is read from a real source, nothing is sent anywhere. Competitors are never named («Объект A ·
 * центр (демо)»). The search interest is never a confirmed leasing demand; the contracted rent is never received income. Imported only by
 * proto-intel.tsx (behind prototypes.tsx) → the production edition never carries these figures.
 */
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import type { SourceState, Trust } from "@/components/commercial-desk/proto-intel-common";

export type Lang = "ro" | "ru" | "en";
export type Segment = "retail" | "horeca" | "office" | "services" | "warehouse";
export type Geo = "centre" | "riscani" | "botanica" | "ciocana" | "buiucani";
export type Intent = "commercial" | "info" | "local";
export type Period = 7 | 30 | 90;
export const PERIODS: readonly Period[] = [7, 30, 90];
export const LANGS: readonly Lang[] = ["ro", "ru", "en"];
export const SEGMENTS: readonly Segment[] = ["retail", "horeca", "office", "services", "warehouse"];
export const GEOS: readonly Geo[] = ["centre", "riscani", "botanica", "ciocana", "buiucani"];
/** the properties a query or an offer can match (the Desk's own slugs) */
export const OBJECTS = ["moscova-20", "moscova-9", "dacia-31", "creanga-78"] as const;
export type ObjectSlug = (typeof OBJECTS)[number];

/** the volumes below are per 30 days; 7 / 90 days scale them (a demonstration, never a real split by days) */
export const periodScale = (p: Period): number => p / 30;

/* ── overview ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
export type OverviewKey = "searchDemand" | "visibility" | "organic" | "enquiries" | "qualified" | "contracts";
/** the search and site figures are this prototype's estimates; the CRM rows have no figure here — the tab reads them from the Desk record
 *  (commercialAnalytics, the same function as «Главная» and «Аналитика»: one concept, one number — RM audit 11.12) */
export type OverviewFigure = { key: OverviewKey; value?: number; previous?: number; unit?: "pct"; trust: Trust; source: SourceKey };
export const overview: OverviewFigure[] = [
  { key: "searchDemand", value: 4860, previous: 4310, trust: "estimate", source: "keywordPlanner" },
  { key: "visibility", value: 6.4, previous: 5.1, unit: "pct", trust: "estimate", source: "searchConsole" },
  { key: "organic", value: 1240, previous: 1105, trust: "fact", source: "ga4" },
  { key: "enquiries", trust: "fact", source: "crm" },
  { key: "qualified", trust: "fact", source: "crm" },
  { key: "contracts", trust: "fact", source: "crm" },
];
/* the potential and the contracted rent are read from the Desk record by the tab (never a constant here: 7 687,25 € is the published monthly
   rent of Moscova 20, never «договорная аренда»); the received income lives in «Бюджеты и расходы» */
/** the weekly search interest of the semantic core (12 weeks) and the same weeks a year earlier — an external estimate */
export const weekly: { current: number[]; previous: number[] } = {
  current: [980, 1010, 1060, 1040, 1110, 1150, 1120, 1180, 1230, 1210, 1260, 1290],
  previous: [920, 940, 960, 950, 990, 1000, 1010, 1020, 1050, 1060, 1070, 1080],
};

/* ── demand: the semantic core RO / RU / EN ─────────────────────────────────────────────────────────────────────────────────────── */
export type Query = {
  id: string; text: string; lang: Lang; volume: number; growthPct: number; season: "spring" | "summer" | "autumn" | "winter" | "even";
  geo: Geo | null; segment: Segment; intent: Intent; potential: "high" | "medium" | "low"; fits: ObjectSlug[]; trust: Trust;
};
export const queries: Query[] = [
  { id: "q1", text: "spațiu restaurant chișinău", lang: "ro", volume: 390, growthPct: 41, season: "spring", geo: "centre", segment: "horeca", intent: "commercial", potential: "high", fits: ["moscova-20"], trust: "estimate" },
  { id: "q2", text: "chirie spațiu pizzerie", lang: "ro", volume: 170, growthPct: 58, season: "spring", geo: null, segment: "horeca", intent: "commercial", potential: "high", fits: ["moscova-20"], trust: "estimate" },
  { id: "q3", text: "помещение под ресторан кишинев", lang: "ru", volume: 320, growthPct: 36, season: "spring", geo: "centre", segment: "horeca", intent: "commercial", potential: "high", fits: ["moscova-20"], trust: "estimate" },
  { id: "q4", text: "аренда помещения под пиццерию", lang: "ru", volume: 140, growthPct: 52, season: "spring", geo: null, segment: "horeca", intent: "commercial", potential: "high", fits: ["moscova-20"], trust: "estimate" },
  { id: "q5", text: "restaurant premises chisinau", lang: "en", volume: 40, growthPct: 25, season: "even", geo: "centre", segment: "horeca", intent: "commercial", potential: "medium", fits: ["moscova-20"], trust: "estimate" },
  { id: "q6", text: "chirie spațiu comercial chișinău", lang: "ro", volume: 880, growthPct: 9, season: "even", geo: null, segment: "retail", intent: "commercial", potential: "high", fits: ["moscova-20", "moscova-9"], trust: "estimate" },
  { id: "q7", text: "аренда коммерческого помещения кишинев", lang: "ru", volume: 720, growthPct: 7, season: "even", geo: null, segment: "retail", intent: "commercial", potential: "high", fits: ["moscova-20", "moscova-9"], trust: "estimate" },
  { id: "q8", text: "spațiu comercial rîșcani", lang: "ro", volume: 110, growthPct: 14, season: "even", geo: "riscani", segment: "retail", intent: "local", potential: "high", fits: ["moscova-20", "moscova-9"], trust: "estimate" },
  { id: "q9", text: "аренда офиса кишинев", lang: "ru", volume: 590, growthPct: -4, season: "autumn", geo: null, segment: "office", intent: "commercial", potential: "medium", fits: ["dacia-31"], trust: "estimate" },
  { id: "q10", text: "chirie oficiu chișinău", lang: "ro", volume: 480, growthPct: -2, season: "autumn", geo: null, segment: "office", intent: "commercial", potential: "medium", fits: ["dacia-31"], trust: "estimate" },
  { id: "q11", text: "office for rent chisinau", lang: "en", volume: 90, growthPct: 3, season: "even", geo: null, segment: "office", intent: "commercial", potential: "medium", fits: ["dacia-31"], trust: "estimate" },
  { id: "q12", text: "spațiu salon frumusețe chirie", lang: "ro", volume: 150, growthPct: 11, season: "winter", geo: "botanica", segment: "services", intent: "commercial", potential: "medium", fits: ["moscova-9"], trust: "estimate" },
  { id: "q13", text: "помещение под клинику аренда", lang: "ru", volume: 130, growthPct: 6, season: "even", geo: "ciocana", segment: "services", intent: "commercial", potential: "medium", fits: ["moscova-9"], trust: "estimate" },
  { id: "q14", text: "depozit chirie chișinău", lang: "ro", volume: 260, growthPct: 1, season: "even", geo: "buiucani", segment: "warehouse", intent: "commercial", potential: "low", fits: [], trust: "estimate" },
  { id: "q15", text: "что такое коммерческая недвижимость", lang: "ru", volume: 210, growthPct: 0, season: "even", geo: null, segment: "retail", intent: "info", potential: "low", fits: [], trust: "estimate" },
];
/** the monthly HoReCa interest (Jan … Dec, two years) — the spring rise behind «помещение под ресторан / пиццерию» */
export const horecaMonthly: { current: number[]; previous: number[] } = {
  current: [520, 540, 690, 760, 820, 740, 610, 600, 650, 700, 720, 880],
  previous: [480, 500, 560, 600, 640, 610, 560, 540, 570, 590, 600, 640],
};

/* ── competitors (never named) ──────────────────────────────────────────────────────────────────────────────────────────────── */
export type Competitor = {
  id: string; letter: string; geo: Geo; segment: Segment; offers: number; areaFrom: number; areaTo: number;
  rateFrom: number; rateTo: number; terms: "short" | "standard" | "long"; visibility: number; siteScore: number; positioning: "price" | "location" | "service" | "brand";
};
export const competitors: Competitor[] = [
  { id: "a", letter: "A", geo: "centre", segment: "retail", offers: 6, areaFrom: 40, areaTo: 320, rateFrom: 14, rateTo: 22, terms: "standard", visibility: 18, siteScore: 72, positioning: "location" },
  { id: "b", letter: "B", geo: "riscani", segment: "retail", offers: 4, areaFrom: 60, areaTo: 450, rateFrom: 10, rateTo: 15, terms: "long", visibility: 9, siteScore: 48, positioning: "price" },
  { id: "c", letter: "C", geo: "botanica", segment: "office", offers: 11, areaFrom: 25, areaTo: 900, rateFrom: 9, rateTo: 14, terms: "standard", visibility: 24, siteScore: 81, positioning: "brand" },
  { id: "d", letter: "D", geo: "centre", segment: "horeca", offers: 3, areaFrom: 120, areaTo: 380, rateFrom: 15, rateTo: 24, terms: "short", visibility: 7, siteScore: 39, positioning: "service" },
  { id: "e", letter: "E", geo: "ciocana", segment: "warehouse", offers: 5, areaFrom: 200, areaTo: 1500, rateFrom: 4, rateTo: 7, terms: "long", visibility: 5, siteScore: 44, positioning: "price" },
];
/** MEGAPARC beside them — a hypothesis to discuss, never a measured ranking */
export const megaparcVisibility = 6.4;

/* ── SEO and AI Search ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
export const indexing = { indexed: 61, discovered: 64, excluded: 3, errors: 1 };
export type Issue = { id: string; kind: "redirect" | "duplicateTitle" | "noMeta" | "image" | "schema"; pages: number; severity: "high" | "medium" | "low" };
export const issues: Issue[] = [
  { id: "i1", kind: "duplicateTitle", pages: 4, severity: "medium" },
  { id: "i2", kind: "noMeta", pages: 2, severity: "medium" },
  { id: "i3", kind: "redirect", pages: 3, severity: "low" },
  { id: "i4", kind: "image", pages: 7, severity: "low" },
  { id: "i5", kind: "schema", pages: 1, severity: "high" },
];
/** Core Web Vitals of the field data (Search Console report) — share of good URLs; the lab speed (PageSpeed) is not connected */
export const vitals = { lcpGoodPct: 88, inpGoodPct: 96, clsGoodPct: 99 };
export type PageRow = { id: string; path: string; impressions: number; clicks: number; position: number; enquiries: number };
export const pages: PageRow[] = [
  { id: "p1", path: "/projects/moscova-20/", impressions: 5400, clicks: 310, position: 7.8, enquiries: 9 },
  { id: "p2", path: "/leasing/", impressions: 3900, clicks: 205, position: 11.2, enquiries: 6 },
  { id: "p3", path: "/projects/moscova-9/", impressions: 2100, clicks: 96, position: 14.6, enquiries: 3 },
  { id: "p4", path: "/projects/dacia-31/", impressions: 1800, clicks: 61, position: 18.9, enquiries: 1 },
  { id: "p5", path: "/", impressions: 6900, clicks: 420, position: 5.1, enquiries: 4 },
];

/* ── the eleven sources of the brief ─────────────────────────────────────────────────────────────────────────────────────────── */
export type SourceKey = "crm" | "searchConsole" | "ga4" | "keywordPlanner" | "trends" | "businessProfile" | "pageSpeed" | "listings999" | "market999" | "social" | "competitorSites" | "finance";
export type Source = { key: SourceKey; state: SourceState; auto: boolean; updated: string | null; period: string | null; completenessPct: number | null; link: DeskLink | null };
/** «Работает» only for what works today (the Desk's own records); GA4 property 566753133 and sc-domain:megaparc.md wait for the Desk OAuth */
export const sources: Source[] = [
  { key: "crm", state: "working", auto: true, updated: "2026-12-11", period: "2026-11-30", completenessPct: 100, link: { section: "deals" } },
  { key: "searchConsole", state: "prepared", auto: true, updated: null, period: null, completenessPct: null, link: null },
  { key: "ga4", state: "prepared", auto: true, updated: null, period: null, completenessPct: null, link: { section: "channels", filters: { part: "google" } } },
  { key: "keywordPlanner", state: "unchecked", auto: true, updated: null, period: null, completenessPct: null, link: null },
  { key: "trends", state: "unchecked", auto: true, updated: null, period: null, completenessPct: null, link: null },
  { key: "businessProfile", state: "unchecked", auto: true, updated: null, period: null, completenessPct: null, link: null },
  { key: "pageSpeed", state: "off", auto: true, updated: null, period: null, completenessPct: null, link: null },
  // 999.md in two roles (OWNER 11.12.2026): the working integration of the own adverts (sync every 15 minutes) ≠ the planned market statistics
  { key: "listings999", state: "working", auto: true, updated: "2026-12-11", period: null, completenessPct: null, link: { section: "channels", filters: { part: "ads" } } },
  { key: "market999", state: "unchecked", auto: false, updated: null, period: null, completenessPct: null, link: null },
  { key: "social", state: "off", auto: true, updated: null, period: null, completenessPct: null, link: null },
  { key: "competitorSites", state: "manual", auto: false, updated: "2026-12-09", period: "2026-12-09", completenessPct: 40, link: null },
  { key: "finance", state: "manual", auto: false, updated: "2026-12-10", period: "2026-12-01", completenessPct: 70, link: { section: "marketing" } },
];
