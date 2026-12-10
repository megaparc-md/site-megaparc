import { assetOccupancy } from "@/data/demo-content";
import { spaces, type AvailableSpace } from "@/data/leasing-inventory";
import { m20Commercial, rentCalculation } from "@/data/moscova-20-commercial";
import { m9Explication, m9Split, m9Terms, spaceTotals } from "@/data/moscova-9-leasing";
import { registeredData } from "@/data/registered";
import type { Localized } from "@/lib/site-data";

/**
 * COMMERCIAL REGISTER — the one list of the APPROVED commercial terms of the objects (OWNER directive 09.12.2026 «WEBSITE MANAGEMENT /
 * CMS + COMMERCIAL DATA» and the OWNER decisions D1–D6 of the same day; survey docs/desk-cms-data/SURVEY_2026-12-09.md).
 *
 * NOTHING IS TYPED HERE: every figure is READ from the module that already holds it — the rates, the deposit, the fee and the lease term
 * from src/data/moscova-20-commercial.ts, the areas from the unit records (src/data/leasing-inventory.ts), the Moscova 9 areas from its
 * room explication (src/data/moscova-9-leasing.ts), the building and registered areas from src/data/demo-content.ts and
 * src/data/registered.ts. The old files stay the sources; this module gathers them, names the kind and the source of every figure,
 * stamps it with the OWNER decision that approved it and gives the set a version («версия 1 от 04.12.2026»).
 *
 * D5 — every amount carries its VAT mark (`vat`); the register keeps exact values (16,666… is kept, 16,67 is only its display); an
 *      external platform gets the full amount, rounded only where the platform itself takes whole numbers.
 * D6 — the areas are never one «area»: building · registered · premises · offer · rent basis · commercial · auxiliary, each with its
 *      purpose and source (`AREA_KINDS`); `external: false` marks a figure that never goes into an advert (Moscova 9: the floor by the
 *      explication includes rooms whose ownership is being verified — OWNER R2). Moscova 20 has no documented auxiliary area and no
 *      registered area of its own — none is computed or invented.
 *
 * THE VERSION DISCIPLINE: `version` (number · date · decision) and `fingerprint` are written by hand; the fingerprint of the figures is
 * computed. When a source figure changes, the computed fingerprint no longer matches the written one: the Desk shows «условия изменены —
 * новая версия не утверждена» instead of the version, and scripts/qa-commercial-register.mjs fails until the version is raised with the
 * date and the name of the OWNER decision (D3: rates and terms change only after a separate OWNER decision). Read only — nothing here
 * changes an external advert, a document or a public text.
 */

export type Approval = { by: "OWNER"; decision: string; date: string };
export type AreaKind = "building" | "registered" | "premises" | "offer" | "rent-basis" | "commercial" | "auxiliary";
/** OWNER_CONFIRMED — approved by an OWNER decision · PROVISIONAL — approved for publication with that caveat */
export type FigureEvidence = "OWNER_CONFIRMED" | "PROVISIONAL";
type FigureBase = { key: string; value: number; label: Localized; evidence: FigureEvidence; approval: Approval;
  /** the module and the field the value is read from */
  source: string;
  /** may an external advert (999.md, LinkedIn) name this figure */
  external: boolean };
export type AreaFigure = FigureBase & { kind: "area"; areaKind: AreaKind; unit: "m²" };
export type MoneyFigure = FigureBase & { kind: "rate" | "monthly"; unit: "€/m²/month" | "€/month"; currency: "EUR"; vat: "excl" | "incl" };
export type RegisterFigure = AreaFigure | MoneyFigure;
export type RegisterTerms = {
  /** "published" — the rates are on the site; "on-request" — no approved rate, never a price in an advert */
  rates: "published" | "on-request";
  depositMonths: number | null;
  /** % of the utility cost for the administration and maintenance of the engineering networks — never charged twice */
  feePercentOfUtilities: number;
  leaseTermYears: readonly [number, number];
  leaseTermExtendedYears: number;
  indexation: "annual";
  /** the first date the space is offered from (null — available now) */
  availableFrom: string | null;
};
export type RegisterEntry = {
  object: string;
  unit: string;
  name: string;
  version: { n: number; date: string; by: "OWNER"; decision: string };
  /** the fingerprint the version was approved with — compare with fingerprintOf(entry) */
  fingerprint: string;
  figures: RegisterFigure[];
  terms: RegisterTerms;
};

const L = (ro: string, ru: string, en: string): Localized => ({ ro, ru, en });

/** D6 — the seven kinds of area, each with its purpose (shown in the Desk; never merged into one «area») */
export const AREA_KINDS: Record<AreaKind, { label: Localized; purpose: Localized }> = {
  building: { label: L("Suprafața clădirii", "Площадь здания", "Building area"), purpose: L("Suprafața totală a obiectului deținut", "Общая площадь объекта собственности", "The total area of the owned property") },
  registered: { label: L("Suprafața înregistrată", "Зарегистрированная площадь", "Registered area"), purpose: L("După evidențele fiscale / cadastrale", "По налоговым / кадастровым записям", "As in the tax / cadastral records") },
  premises: { label: L("Suprafața spațiului", "Площадь помещения", "Premises area"), purpose: L("Suprafața unui spațiu sau a unui nivel după planuri", "Площадь помещения или уровня по планам", "The area of a premises or a level by the plans") },
  offer: { label: L("Suprafața ofertei", "Площадь предложения", "Area offered"), purpose: L("Suprafața unei oferte comerciale concrete", "Площадь конкретного коммерческого предложения", "The area of a specific commercial offer") },
  "rent-basis": { label: L("Suprafața de calcul a chiriei", "Площадь расчёта аренды", "Rent calculation area"), purpose: L("Suprafața pe care se calculează chiria", "Площадь, на которую начисляется аренда", "The area the rent is calculated on") },
  commercial: { label: L("Suprafața comercială", "Коммерческая площадь", "Commercial area"), purpose: L("Sălile de vânzare / suprafața utilă comercială", "Торговые залы / полезная коммерческая площадь", "Sales floors / useful commercial area") },
  auxiliary: { label: L("Suprafețe auxiliare", "Вспомогательные площади", "Auxiliary areas"), purpose: L("Depozitare, tehnice, circulație, birou", "Склад, технические, коридоры, офис", "Storage, technical, circulation, office") },
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const unitByCode = (code: string): AvailableSpace => {
  const space = spaces.find((item) => item.code === code);
  if (!space) throw new Error(`commercial-register: the unit ${code} is not in the unit register`);
  return space;
};
const level = (space: AvailableSpace, key: string) => {
  const found = space.breakdown?.find((item) => item.key === key);
  if (!found) throw new Error(`commercial-register: ${space.code} has no level «${key}»`);
  return found;
};

/* ------------------------------------------------------------------ */
/* The OWNER decisions the figures come from (metadata, not figures)    */
/* ------------------------------------------------------------------ */

const D = {
  m20Rates: { by: "OWNER", decision: "MOSCOVA 20 PRICING UPDATE", date: "2026-12-04" },
  m20Areas: { by: "OWNER", decision: "Moscova 20 mandate §3–4 (unit record M20-01)", date: "2026-11-06" },
  m9: { by: "OWNER", decision: "MOSCOVA 9 · R1 / R2 / FINAL OWNER GO", date: "2026-12-03" },
  building: { by: "OWNER", decision: "OWNER confirmed asset data", date: "2026-10-09" },
  registered: { by: "OWNER", decision: "R3.3.1 · OWNER tax records", date: "2026-11-10" },
} as const satisfies Record<string, Approval>;

const area = (key: string, areaKind: AreaKind, value: number, label: Localized, source: string, approval: Approval, evidence: FigureEvidence = "OWNER_CONFIRMED", external = true): AreaFigure =>
  ({ key, kind: "area", areaKind, unit: "m²", value, label, source, approval, evidence, external });
const money = (key: string, kind: MoneyFigure["kind"], value: number, label: Localized, source: string, approval: Approval): MoneyFigure =>
  ({ key, kind, unit: kind === "rate" ? "€/m²/month" : "€/month", currency: "EUR", vat: "excl", value, label, source, approval, evidence: "OWNER_CONFIRMED", external: true });

/* ------------------------------------------------------------------ */
/* Moscova 20                                                           */
/* ------------------------------------------------------------------ */

function moscova20(): RegisterEntry {
  const unit = unitByCode("M20-01");
  const ground = level(unit, "ground"), lower = level(unit, "lower"), terrace = level(unit, "terrace");
  const rent = rentCalculation(unit.breakdown ?? [], "ro");
  const basis = round2(rent.lines.reduce((sum, line) => sum + line.area, 0));
  const inv = "leasing-inventory.ts › M20-01";
  if (m20Commercial.currency !== "EUR") throw new Error("commercial-register: Moscova 20 rates are not in EUR");
  return {
    object: "moscova-20",
    unit: unit.code,
    name: "Moscova 20",
    version: { n: 1, date: "2026-12-04", by: "OWNER", decision: "MOSCOVA 20 PRICING UPDATE" },
    fingerprint: "eef612b9",
    figures: [
      area("building", "building", assetOccupancy["moscova-20"].total, L("Suprafața totală a obiectului", "Общая площадь объекта", "Total property area"), "demo-content.ts › assetOccupancy", D.building),
      area("premises-ground", "premises", ground.area, L("Parter", "Первый этаж", "Ground floor"), `${inv} › breakdown.ground.area`, D.m20Areas),
      area("premises-lower", "premises", lower.area, L("Nivel inferior", "Нижний уровень", "Lower ground floor"), `${inv} › breakdown.lower.area`, D.m20Areas),
      area("premises-terrace", "premises", terrace.area, L("Terasă", "Терраса", "Terrace"), `${inv} › breakdown.terrace.area`, D.m20Areas),
      area("offer", "offer", unit.area, L("Spațiul întreg: două niveluri și terasa", "Помещение целиком: два уровня и терраса", "The whole space: two levels and the terrace"), `${inv} › area`, D.m20Areas),
      // the two levels the preliminary rent is calculated on, the terrace apart (its regime is not approved) — the area of a 999 advert
      area("rent-basis", "rent-basis", basis, L("Parter + nivel inferior, fără terasă", "Первый этаж + нижний уровень, без террасы", "Ground + lower ground floor, terrace apart"), "moscova-20-commercial.ts › rentCalculation", D.m20Rates),
      ...(ground.useful ? [area("commercial-ground", "commercial", ground.useful, L("Parter · suprafață utilă", "Первый этаж · полезная", "Ground floor · useful"), `${inv} › breakdown.ground.useful`, D.m20Areas)] : []),
      ...(lower.useful ? [area("commercial-lower", "commercial", lower.useful, L("Nivel inferior · suprafață utilă", "Нижний уровень · полезная", "Lower ground floor · useful"), `${inv} › breakdown.lower.useful`, D.m20Areas)] : []),
      ...(unit.usefulArea ? [area("commercial", "commercial", unit.usefulArea, L("Suprafață utilă, total", "Полезная площадь, всего", "Useful area, total"), `${inv} › usefulArea`, D.m20Areas)] : []),
      money("rate-ground", "rate", m20Commercial.rates.ground, L("Tarif · parter", "Ставка · первый этаж", "Rate · ground floor"), "moscova-20-commercial.ts › rates.ground", D.m20Rates),
      money("rate-lower", "rate", m20Commercial.rates.lower, L("Tarif · nivel inferior", "Ставка · нижний уровень", "Rate · lower ground floor"), "moscova-20-commercial.ts › rates.lower", D.m20Rates),
      // the preliminary monthly rent (never a contractual price) — the site's own calculation, exact to the cent
      money("monthly", "monthly", rent.monthly, L("Chirie lunară, preliminar", "Аренда в месяц, предварительно", "Monthly rent, preliminary"), "moscova-20-commercial.ts › rentCalculation", D.m20Rates),
    ],
    terms: {
      rates: "published",
      depositMonths: m20Commercial.deposit.months,
      feePercentOfUtilities: m20Commercial.fee.percentOfUtilities,
      leaseTermYears: m20Commercial.leaseTerm.years,
      leaseTermExtendedYears: m20Commercial.leaseTerm.extendedYears,
      indexation: "annual",
      availableFrom: unit.status === "AVAILABLE_FROM_DATE" ? unit.availableFrom ?? null : null,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Moscova 9 (rates not approved — «по запросу»; areas PROVISIONAL)     */
/* ------------------------------------------------------------------ */

function moscova9(): RegisterEntry {
  const unit = unitByCode("M9-01");
  const ev: FigureEvidence = m9Split.status === "PROVISIONAL" ? "PROVISIONAL" : "OWNER_CONFIRMED";
  const exp = "moscova-9-leasing.ts › spaceTotals";
  const floor = spaceTotals("floor");
  const registered = registeredData["moscova-9"]?.area ?? null;
  return {
    object: "moscova-9",
    unit: unit.code,
    name: "Moscova 9",
    version: { n: 1, date: "2026-12-03", by: "OWNER", decision: "MOSCOVA 9 · R1 / R2 / FINAL OWNER GO" },
    fingerprint: "967730ec",
    figures: [
      area("building", "building", assetOccupancy["moscova-9"].total, L("Suprafața totală a obiectului", "Общая площадь объекта", "Total property area"), "demo-content.ts › assetOccupancy", D.building),
      ...(registered ? [area("registered", "registered", registered, L("Clădirea, după evidențele fiscale", "Здание, по налоговым записям", "The building, by the tax records"), "registered.ts › moscova-9", D.registered)] : []),
      // the floor by the explication INCLUDES rooms whose ownership is being verified — never in an advert or an offer (OWNER R2)
      area("premises-floor", "premises", m9Explication.total, L("Etajul după explicație, inclusiv încăperile în verificare", "Этаж по экспликации, включая помещения на проверке", "The floor by the explication, incl. rooms under verification"), "moscova-9-leasing.ts › m9Explication.total", D.m9, ev, false),
      area("offer", "offer", unit.area, L("Etajul întreg", "Весь этаж", "The whole floor"), "leasing-inventory.ts › M9-01 › area", D.m9, ev),
      area("offer-a", "offer", spaceTotals("a").total, L("Blocul A", "Блок A", "Block A"), `${exp}("a")`, D.m9, ev),
      area("offer-b", "offer", spaceTotals("b").total, L("Blocul B", "Блок B", "Block B"), `${exp}("b")`, D.m9, ev),
      area("commercial", "commercial", floor.trading, L("Săli de vânzare ale etajului", "Торговые залы этажа", "The floor's sales halls"), `${exp}("floor").trading`, D.m9, ev),
      area("commercial-hall", "commercial", m9Split.hall.total, L("Sala principală de vânzare", "Основной торговый зал", "The main sales floor"), "moscova-9-leasing.ts › m9Split.hall.total", D.m9, ev),
      area("auxiliary", "auxiliary", floor.support, L("Auxiliare ale etajului", "Вспомогательные этажа", "The floor's auxiliary rooms"), `${exp}("floor").support`, D.m9, ev),
    ],
    terms: {
      rates: [m9Terms.rates.a, m9Terms.rates.b, m9Terms.rates.floor, ...Object.values(m9Terms.rates.byCategory)].every((rate) => rate === null) ? "on-request" : "published",
      depositMonths: null,
      feePercentOfUtilities: m9Terms.engineeringFee,
      leaseTermYears: [m9Terms.term.min, m9Terms.term.max],
      leaseTermExtendedYears: m9Terms.term.long,
      indexation: m9Terms.indexation,
      availableFrom: unit.status === "AVAILABLE_FROM_DATE" ? unit.availableFrom ?? null : null,
    },
  };
}

/** The register — one entry per object with approved commercial terms (Dacia 31: on request · Creangă 78: fully let — no entry). */
export const commercialRegister: RegisterEntry[] = [moscova20(), moscova9()];
export const registerEntry = (object: string) => commercialRegister.find((entry) => entry.object === object) ?? null;

/* ------------------------------------------------------------------ */
/* The fingerprint (FNV-1a over the canonical figures and terms)         */
/* ------------------------------------------------------------------ */

/** the figures and the terms in a fixed order and precision — labels, sources, approvals and the version are not part of it */
export function canonicalOf(entry: Pick<RegisterEntry, "object" | "unit" | "figures" | "terms">): string {
  const figures = [...entry.figures].sort((a, b) => a.key.localeCompare(b.key))
    // full precision (twelve significant digits — the float noise of 50 / 3 stays out): a rate moved by less than a cent is a change too
    .map((f) => [f.key, f.kind, f.kind === "area" ? f.areaKind : f.vat, f.unit, Number(f.value.toPrecision(12)), f.evidence, f.external]);
  const t = entry.terms;
  const terms = [t.rates, t.depositMonths, t.feePercentOfUtilities, [...t.leaseTermYears], t.leaseTermExtendedYears, t.indexation, t.availableFrom];
  return JSON.stringify([entry.object, entry.unit, figures, terms]);
}
export function fingerprintOf(entry: Pick<RegisterEntry, "object" | "unit" | "figures" | "terms">): string {
  let hash = 0x811c9dc5;
  for (const char of canonicalOf(entry)) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
/** the written version still describes the figures (false → the terms changed and no new version was approved) */
export const isCurrent = (entry: RegisterEntry) => fingerprintOf(entry) === entry.fingerprint;

/* ------------------------------------------------------------------ */
/* What the Commercial Desk receives (plain data — the register stays   */
/* on the server page, out of the cabinet's bundle)                    */
/* ------------------------------------------------------------------ */

export type DeskTerms = {
  version: number;
  /** YYYY-MM-DD */
  date: string;
  decision: string;
  current: boolean;
  /** the m² figures an advert of this object may name (external areas only) */
  areas: number[];
  /** the exact € amounts an advert may name (the rates and the preliminary monthly rent); empty when the rates are on request */
  prices: number[];
  /** the exact preliminary monthly rent (null — none approved); 999.md takes whole euros, the exact amount goes into the advert text */
  monthly: number | null;
  /** D5: the VAT mark every amount of this object carries (null — no amount) */
  vat: "excl" | "incl" | null;
  ratesOnRequest: boolean;
};
export function deskTermsOf(object: string): DeskTerms | null {
  const entry = registerEntry(object);
  if (!entry) return null;
  const amounts = entry.figures.filter((f): f is MoneyFigure => f.kind !== "area" && f.external);
  const marks = [...new Set(amounts.map((f) => f.vat))];
  if (marks.length > 1) throw new Error(`commercial-register: ${object} mixes amounts with and without VAT (D5)`);
  return {
    version: entry.version.n,
    date: entry.version.date,
    decision: entry.version.decision,
    current: isCurrent(entry),
    areas: entry.figures.filter((f) => f.kind === "area" && f.external).map((f) => f.value),
    prices: entry.terms.rates === "published" ? amounts.map((f) => f.value) : [],
    monthly: entry.terms.rates === "published" ? amounts.find((f) => f.kind === "monthly")?.value ?? null : null,
    vat: entry.terms.rates === "published" ? marks[0] ?? null : null,
    ratesOnRequest: entry.terms.rates === "on-request",
  };
}
