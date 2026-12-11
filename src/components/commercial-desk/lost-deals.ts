/**
 * COMMERCIAL DESK — commercial opportunities and the outcome of negotiations (OWNER «LOST DEALS MANAGEMENT & COMMERCIAL INTELLIGENCE»,
 * 04.12.2026). The cabinet's mirror of the server's classifier (server/assistant/src/visits/opportunities.ts — the server decides), the
 * check of a close before it is sent, and the figures of «Lost Deals Intelligence». Pure functions, no React, no store.
 *
 *  · A client is a person or a company; an OPPORTUNITY is that client's interest in ONE property (and block / unit). A client can decline
 *    Moscova 20 and keep negotiating Moscova 9 — two opportunities; closing a conversation never loses the client.
 *  · Outcomes: won · client_declined · megaparc_declined · competitor · postponed · no_response · not_target · duplicate. Postponed is not
 *    lost (it carries the agreed next contact); not_target and duplicate never count in the conversion of qualified opportunities.
 *  · A lost outcome needs ONE primary reason; «unknown» is a valid answer — an employee is never made to invent a reason; «other» needs
 *    an explanation; whether the client said it or the manager assumes it is recorded and shown apart.
 *  · Figures are compared only within one currency, VAT treatment and rate basis; a potential rent is never called a loss, and nothing here
 *    ever recommends lowering the rate.
 *  · Analytics read the opportunities the server sent in the employee's scope; nothing personal (names, contacts, messages, notes) leaves
 *    the cabinet through an export — aggregated counts only.
 */
import { normalizeSource } from "@/lib/visits/sources";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
export const OUTCOMES = ["won", "client_declined", "megaparc_declined", "competitor", "postponed", "no_response", "not_target", "duplicate"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const LOST_OUTCOMES: readonly Outcome[] = ["client_declined", "megaparc_declined", "competitor", "no_response"];
export const UNQUALIFIED: readonly Outcome[] = ["not_target", "duplicate"];
export const OPEN_STAGES = ["new", "visit_planned", "visited", "offer_sent", "negotiation"] as const;
export type OpenStage = (typeof OPEN_STAGES)[number];
export const CATEGORIES = ["retail", "food", "showroom", "services", "office", "production", "other"] as const;

export const REASON_GROUPS = ["financial", "premises", "engineering", "location", "terms", "competition", "client", "megaparc", "owner", "other"] as const;
export type ReasonGroup = (typeof REASON_GROUPS)[number];
export const REASONS: Record<ReasonGroup, readonly string[]> = {
  financial: ["fin_rate_high", "fin_deposit_high", "fin_indexation", "fin_utilities", "fin_fitout_costs", "fin_insufficient_funding"],
  premises: ["prem_area_small", "prem_area_large", "prem_layout", "prem_structure", "prem_commercial_share", "prem_condition"],
  engineering: ["eng_power", "eng_ventilation", "eng_ac", "eng_heating", "eng_other"],
  location: ["loc_parking", "loc_transport", "loc_traffic", "loc_surroundings", "loc_visibility"],
  terms: ["term_duration", "term_rent_free", "term_guarantees", "term_restrictions", "term_availability_date"],
  competition: ["comp_lower_rate", "comp_better_terms", "comp_better_space", "comp_better_location"],
  client: ["cli_plans_changed", "cli_opening_cancelled", "cli_financial_limits", "cli_no_decision"],
  megaparc: ["mp_slow_response", "mp_viewing_time", "mp_late_offer", "mp_insufficient_support"],
  owner: ["own_activity", "own_concept", "own_financial_reliability", "own_client_terms", "own_legal_technical"],
  other: ["other", "unknown"],
};
const ALL_REASONS = new Set(Object.values(REASONS).flat());
export const reasonGroup = (code: string): ReasonGroup => (REASON_GROUPS.find((group) => REASONS[group].includes(code)) ?? "other");

export const CURRENCIES = ["EUR", "MDL", "USD"] as const;
export const VATS = ["excluded", "included"] as const;
export const BASES = ["m2_month", "month"] as const;
export const FINANCE_NUMBERS = ["offeredRate", "clientRate", "area", "offeredMonthly", "clientBudgetMonthly", "termMonths", "investment", "rentFreeMonths"] as const;
export type Finance = Partial<Record<(typeof FINANCE_NUMBERS)[number], number>> & { currency?: string; vat?: string; basis?: string; competitor?: string };

/** an opportunity as the server sends it (desk.ts opportunityView) and as the demonstration keeps it */
export type Opportunity = {
  id: string; clientId: string; propertyId: string; unit: string; category: string; area: number | null; stage: string; outcome: Outcome | null;
  primaryReason: string | null; secondaryReasons: string[]; reasonBasis: "client" | "manager" | null; note: string; finance: Finance | null;
  ownerId: string | null; lostStage: string | null; closedAt: number | null; closedBy: string | null; reopenedAt: number | null; reopenCount: number;
  nextContactAt: number | null; createdAt: number; updatedAt: number;
} & LeasingFields;
/**
 * the Active Leasing fields of the server's opportunityView (Codex contract docs/ACTIVE_LEASING_API_CONTRACT.md, 10.12.2026): optional —
 * an older server and an older demonstration record have none (commercial-desk/funnel.ts then reads them as migration 0019 does)
 */
export type LeasingFields = {
  businessSegment?: string | null; originKind?: string | null; initialSource?: string | null; sourceDetail?: string | null; initiatorId?: string | null;
  brokerReferralId?: string | null; nextAction?: string | null; nextDue?: number | null; currentActionId?: string | null; actionVersion?: number;
  needsClarification?: boolean; clarificationReason?: string | null;
  /** the last completed action with its result (server 3c65a280; the result is empty where the role does not see notes) */
  lastResult?: { actionId: string; action: string; result: string; disposition: string | null; completedAt: number | null; completedBy: string | null } | null;
  /** the inquiries moved into or linked to this opportunity (server 34be8d75, opportunity_inquiries) */
  inquiries?: { kind: "conversation" | "visit" | "client"; refId: string; channel: string; mode: "created" | "linked"; linkedAt: number }[];
};
export type CloseInput = { outcome: string; primaryReason?: string | null; secondaryReasons?: string[]; reasonBasis?: "client" | "manager" | null; note?: string; finance?: Finance | null; nextContactAt?: number | null; closedAt?: number };

export const isLost = (o: Pick<Opportunity, "outcome">) => o.outcome !== null && LOST_OUTCOMES.includes(o.outcome);
export const isQualified = (o: Pick<Opportunity, "outcome">) => o.outcome === null || !UNQUALIFIED.includes(o.outcome);
/** open or postponed: the negotiation still lives */
export const isLive = (o: Pick<Opportunity, "outcome">) => o.outcome === null || o.outcome === "postponed";

const DAY = 86_400_000;
/** the problem of a close the server would refuse — the same codes, in the same order (opportunities.ts closeOf); null when it is fine */
export function closeProblem(input: CloseInput, now: number, createdAt?: number): string | null {
  if (!OUTCOMES.includes(input.outcome as Outcome)) return "outcome";
  // (Codex LD-P2-003) an outcome is never dated before the opportunity existed
  if (createdAt !== undefined && input.closedAt !== undefined && input.closedAt < createdAt) return "closed_at";
  const lost = LOST_OUTCOMES.includes(input.outcome as Outcome);
  const primary = input.primaryReason || null;
  if (primary !== null && !ALL_REASONS.has(primary)) return "reason";
  if (lost && !primary) return "reason_required";
  const secondary = (input.secondaryReasons ?? []).filter((code) => code !== primary);
  if (secondary.some((code) => !ALL_REASONS.has(code) || code === "unknown") || secondary.length > 8) return "reason";
  if (lost && primary !== "unknown" && !input.reasonBasis) return "basis_required";
  if ((primary === "other" || secondary.includes("other")) && !(input.note ?? "").trim()) return "note_required";
  if (financeProblem(input.finance)) return "finance";
  if (input.outcome === "postponed") {
    const next = Number(input.nextContactAt);
    if (!Number.isSafeInteger(next) || next < now - DAY || next > now + 730 * DAY) return "next_contact";
  }
  return null;
}
/** a figure that is not a finite non-negative number (as the server's financeOf) */
export function financeProblem(finance: Finance | null | undefined): boolean {
  if (!finance) return false;
  for (const key of FINANCE_NUMBERS) {
    const value = finance[key];
    if (value === undefined || value === null) continue;
    if (!Number.isFinite(value) || value < 0 || value > 1e9) return true;
  }
  return false;
}
/** the figures as they are sent: known keys only, empty ones dropped; null when nothing is left */
export function cleanFinance(finance: Finance | null | undefined): Finance | null {
  if (!finance) return null;
  const out: Finance = {};
  for (const key of FINANCE_NUMBERS) { const value = finance[key]; if (value !== undefined && value !== null && Number.isFinite(value)) out[key] = Math.round(value * 100) / 100; }
  if (finance.competitor?.trim()) out.competitor = finance.competitor.trim().slice(0, 300);
  const hasNumbers = FINANCE_NUMBERS.some((key) => out[key] !== undefined);
  if (hasNumbers || out.competitor) { if (finance.currency) out.currency = finance.currency; if (finance.vat) out.vat = finance.vat; if (finance.basis) out.basis = finance.basis; }
  return Object.keys(out).length ? out : null;
}

/**
 * the client's budget against MEGAPARC's offer — a comparison of two figures of ONE record (same currency, VAT and basis by construction):
 * the monthly amounts when both are given, otherwise the rates. Negative = the client's budget is below the offer. Never a «loss».
 */
export type Deviation = { kind: "monthly" | "rate"; offered: number; client: number; abs: number; pct: number; currency: string; vat: string; basis: string };
export function deviationOf(finance: Finance | null | undefined): Deviation | null {
  if (!finance) return null;
  const base = { currency: finance.currency ?? "", vat: finance.vat ?? "", basis: finance.basis ?? "" };
  if (finance.offeredMonthly && finance.clientBudgetMonthly !== undefined) {
    const abs = finance.clientBudgetMonthly - finance.offeredMonthly;
    return { kind: "monthly", offered: finance.offeredMonthly, client: finance.clientBudgetMonthly, abs, pct: (abs / finance.offeredMonthly) * 100, ...base, basis: "month" };
  }
  if (finance.offeredRate && finance.clientRate !== undefined) {
    const abs = finance.clientRate - finance.offeredRate;
    return { kind: "rate", offered: finance.offeredRate, client: finance.clientRate, abs, pct: (abs / finance.offeredRate) * 100, ...base };
  }
  return null;
}

/**
 * the earlier single-property model (a card = one negotiation), as migration 0011 backfills it — the demonstration and a server without
 * opportunities. A closed card keeps no record of the stage it closed at nor of when it closed: a lost one is read with its stage
 * UNKNOWN («», lostStage null — never «lost at negotiations» for a client who was never shown the space) and its close dated only by the
 * card's own last change when the record has one (never its creation — never «0 days to the refusal»).
 */
export function derivedOpportunities(clients: { id: string; propertyId: string; stage: string; ownerId: string | null; lostReason: string; createdAt: number; updatedAt?: number }[]): Opportunity[] {
  return clients.map((client) => {
    const won = client.stage === "won";
    const lost = client.stage === "lost";
    const at = client.updatedAt ?? client.createdAt;
    return {
      id: `op-${client.id}`, clientId: client.id, propertyId: client.propertyId || "moscova-20", unit: "", category: "", area: null,
      stage: won ? "negotiation" : lost ? "" : client.stage, outcome: won ? "won" : lost ? "client_declined" : null,
      primaryReason: lost ? "unknown" : null, secondaryReasons: [], reasonBasis: lost ? "manager" : null,
      note: lost ? client.lostReason : "", finance: null, ownerId: client.ownerId, lostStage: won ? "negotiation" : null,
      closedAt: won || lost ? client.updatedAt ?? null : null, closedBy: null, reopenedAt: null, reopenCount: 0, nextContactAt: null, createdAt: client.createdAt, updatedAt: at,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Lost Deals Intelligence                                               */
/* ------------------------------------------------------------------ */

type ClientLite = { id: string; ownerId: string | null; source: string };
export type LostFilters = { property: string; unit: string; area: string; category: string; days: number; staff: string; source: string; stage: string; reason: string };
export const NO_FILTERS: LostFilters = { property: "", unit: "", area: "", category: "", days: 90, staff: "", source: "", stage: "", reason: "" };
export const AREA_BUCKETS = ["lt100", "100-300", "300-600", "gt600"] as const;
const areaOf = (o: Opportunity) => o.area ?? o.finance?.area ?? null;
export const areaBucket = (area: number | null) => (area === null ? "" : area < 100 ? "lt100" : area < 300 ? "100-300" : area < 600 ? "300-600" : "gt600");

const sourceCode = (raw: string) => normalizeSource(raw) ?? raw;
/** the periods of the section; 7 days arrives from «Главная» / «Аналитика» (their period) */
export const LOST_DAYS = [7, 30, 90, 180, 365, 0] as const;
/** the address keys of the filters (R2 drill-down) — the property is «object», as everywhere in the Desk's addresses */
export const LOST_KEYS: Record<keyof LostFilters, string> = { property: "object", unit: "unit", area: "area", category: "category", days: "days", staff: "staff", source: "source", stage: "stage", reason: "reason" };
/**
 * (OWNER R2 drill-down, RM 10.12.2026) the address of «Потерянные сделки» with its filters: the block of «Аналитика» (#analytics, view=lost
 * brings it into view). «Аналитика» (6f) and «Главная» (d5) open it with openLink / deskHref; a filter left out is «all», days 90 by default.
 * @example openLink(lostDealsLink({ reason: "fin_rate_high", days: 30, object: "moscova-20" }))
 */
export function lostDealsLink(filters: Partial<Record<"object" | "unit" | "area" | "category" | "staff" | "source" | "stage" | "reason", string>> & { days?: number } = {}): DeskLink {
  const { days, ...rest } = filters;
  return { section: "analytics", filters: { view: "lost", ...rest, ...(days !== undefined && days !== NO_FILTERS.days ? { days: String(days) } : {}) } };
}

/** the opportunities of the filters: closed ones by the day they closed (within the period), open ones always (the current pipeline) */
export function filterOpportunities(list: Opportunity[], clients: ClientLite[], filters: LostFilters, now: number): Opportunity[] {
  const byId = new Map(clients.map((client) => [client.id, client]));
  const from = filters.days > 0 ? now - filters.days * DAY : 0;
  return list.filter((o) => {
    const client = byId.get(o.clientId);
    if (o.closedAt !== null && o.closedAt < from) return false;
    if (filters.property && o.propertyId !== filters.property) return false;
    if (filters.unit && o.unit !== filters.unit) return false;
    if (filters.area && areaBucket(areaOf(o)) !== filters.area) return false;
    if (filters.category && o.category !== filters.category) return false;
    if (filters.staff && (o.ownerId ?? client?.ownerId ?? "") !== filters.staff) return false;
    // a source by its code in the ONE dictionary: a link of «Аналитика» sends the code, an older record keeps its raw word (tour → site)
    if (filters.source && sourceCode(client?.source ?? "") !== sourceCode(filters.source)) return false;
    if (filters.stage && (o.outcome === null ? o.stage : o.lostStage ?? o.stage) !== filters.stage) return false;
    if (filters.reason && o.primaryReason !== filters.reason && !o.secondaryReasons.includes(filters.reason)) return false;
    return true;
  });
}

const median = (values: number[]) => { if (!values.length) return null; const sorted = [...values].sort((a, b) => a - b); const mid = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2; };
const countBy = <T,>(items: T[], key: (item: T) => string | null | undefined) => { const out: Record<string, number> = {}; for (const item of items) { const k = key(item); if (k) out[k] = (out[k] ?? 0) + 1; } return out; };
const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** the fewest closed qualified opportunities before a reason or a comparison is read as a pattern */
export const MIN_CLOSED = 10;
/** the fewest comparable figures before a budget gap is shown as typical */
export const MIN_GAP = 5;

export type GapSummary = { n: number; excluded: number; currency: string; vat: string; basis: string; kind: "monthly" | "rate"; medianPct: number; medianAbs: number } | null;
function gapOf(items: Opportunity[]): GapSummary {
  const groups = new Map<string, Deviation[]>();
  for (const o of items) { const d = deviationOf(o.finance); if (!d) continue; const key = `${d.currency}|${d.vat}|${d.basis}|${d.kind}`; groups.set(key, [...(groups.get(key) ?? []), d]); }
  if (!groups.size) return null;
  const [key, main] = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const [currency, vat, basis, kind] = key.split("|");
  const total = [...groups.values()].reduce((sum, list) => sum + list.length, 0);
  return { n: main.length, excluded: total - main.length, currency, vat, basis, kind: kind as "monthly" | "rate", medianPct: median(main.map((d) => d.pct)) ?? 0, medianAbs: median(main.map((d) => d.abs)) ?? 0 };
}

export type PropertyRow = { propertyId: string; qualified: number; open: number; postponed: number; won: number; lost: number; winRate: number | null; topReason: string | null; gap: GapSummary };
export type LostStats = {
  total: number; qualified: number; unqualified: number; open: number; postponed: number; won: number; lost: number; closedQualified: number;
  winRate: number | null; lossRate: number | null; byOutcome: Record<string, number>; byReason: Record<string, number>; byGroup: Record<string, number>;
  secondary: Record<string, number>; stated: number; assumed: number; unknown: number; byStage: Record<string, number>;
  daysToWin: number | null; daysToLose: number | null; gap: GapSummary; competitor: number; reopened: number; byProperty: PropertyRow[];
};
export function lostStats(list: Opportunity[]): LostStats {
  const qualified = list.filter(isQualified);
  const lost = list.filter(isLost);
  const won = list.filter((o) => o.outcome === "won");
  const closedQualified = won.length + lost.length;
  const days = (o: Opportunity) => (o.closedAt !== null ? (o.closedAt - o.createdAt) / DAY : null);
  const props = [...new Set(list.map((o) => o.propertyId))].sort();
  return {
    total: list.length, qualified: qualified.length, unqualified: list.length - qualified.length,
    open: list.filter((o) => o.outcome === null).length, postponed: list.filter((o) => o.outcome === "postponed").length,
    won: won.length, lost: lost.length, closedQualified, winRate: ratio(won.length, closedQualified), lossRate: ratio(lost.length, closedQualified),
    byOutcome: countBy(list, (o) => o.outcome), byReason: countBy(lost, (o) => o.primaryReason), byGroup: countBy(lost, (o) => (o.primaryReason ? reasonGroup(o.primaryReason) : null)),
    secondary: countBy(lost.flatMap((o) => o.secondaryReasons), (code) => code),
    stated: lost.filter((o) => o.primaryReason !== "unknown" && o.reasonBasis === "client").length,
    assumed: lost.filter((o) => o.primaryReason !== "unknown" && o.reasonBasis !== "client").length,
    unknown: lost.filter((o) => o.primaryReason === "unknown").length,
    byStage: countBy(lost, (o) => o.lostStage ?? o.stage),
    daysToWin: median(won.map(days).filter((d): d is number => d !== null && d >= 0)), daysToLose: median(lost.map(days).filter((d): d is number => d !== null && d >= 0)),
    gap: gapOf(lost),
    competitor: lost.filter((o) => o.outcome === "competitor" || reasonGroup(o.primaryReason ?? "") === "competition" || o.secondaryReasons.some((code) => code.startsWith("comp_"))).length,
    reopened: list.filter((o) => o.reopenCount > 0).length,
    byProperty: props.map((propertyId) => {
      const mine = list.filter((o) => o.propertyId === propertyId);
      const mineLost = mine.filter(isLost);
      const mineWon = mine.filter((o) => o.outcome === "won").length;
      const top = Object.entries(countBy(mineLost, (o) => o.primaryReason)).sort((a, b) => b[1] - a[1])[0];
      return { propertyId, qualified: mine.filter(isQualified).length, open: mine.filter((o) => o.outcome === null).length, postponed: mine.filter((o) => o.outcome === "postponed").length, won: mineWon, lost: mineLost.length, winRate: ratio(mineWon, mineWon + mineLost.length), topReason: top ? top[0] : null, gap: gapOf(mineLost) };
    }),
  };
}

/**
 * management insights — facts of the record, never advice on the rate. Each carries what it rests on; below the minimum the only insight is
 * that there is not enough data yet.
 */
export type Insight =
  | { kind: "insufficient"; closed: number; need: number }
  | { kind: "topReason"; reason: string; n: number; of: number; share: number; stated: number }
  | { kind: "topGroup"; group: string; n: number; of: number; share: number }
  | { kind: "assumed"; share: number; n: number; of: number }
  | { kind: "unknown"; share: number; n: number; of: number }
  | { kind: "stage"; stage: string; n: number; of: number }
  | { kind: "gap"; gap: NonNullable<GapSummary> }
  | { kind: "gapFew"; n: number; need: number }
  | { kind: "competitor"; n: number; of: number }
  | { kind: "compare"; a: PropertyRow; b: PropertyRow }
  | { kind: "compareFew"; a: string; b: string; need: number };
export function insightsOf(stats: LostStats, compare: [string, string] = ["moscova-9", "moscova-20"]): Insight[] {
  const out: Insight[] = [];
  if (stats.closedQualified < MIN_CLOSED) out.push({ kind: "insufficient", closed: stats.closedQualified, need: MIN_CLOSED });
  else {
    const [reason, n] = Object.entries(stats.byReason).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (reason && n) out.push({ kind: "topReason", reason, n, of: stats.lost, share: n / stats.lost, stated: stats.lost ? 0 : 0 });
    const [group, g] = Object.entries(stats.byGroup).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (group && g && group !== reasonGroup(reason ?? "")) out.push({ kind: "topGroup", group, n: g, of: stats.lost, share: g / stats.lost });
    const named = stats.stated + stats.assumed;
    if (named && stats.assumed / named >= 0.5) out.push({ kind: "assumed", share: stats.assumed / named, n: stats.assumed, of: named });
    if (stats.lost && stats.unknown / stats.lost >= 0.3) out.push({ kind: "unknown", share: stats.unknown / stats.lost, n: stats.unknown, of: stats.lost });
    const [stage, s] = Object.entries(stats.byStage).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (stage && s) out.push({ kind: "stage", stage, n: s, of: stats.lost });
    if (stats.competitor) out.push({ kind: "competitor", n: stats.competitor, of: stats.lost });
  }
  if (stats.gap && stats.gap.n >= MIN_GAP) out.push({ kind: "gap", gap: stats.gap });
  else if (stats.lost) out.push({ kind: "gapFew", n: stats.gap?.n ?? 0, need: MIN_GAP });
  const a = stats.byProperty.find((row) => row.propertyId === compare[0]);
  const b = stats.byProperty.find((row) => row.propertyId === compare[1]);
  if (a && b && a.won + a.lost >= MIN_CLOSED / 2 && b.won + b.lost >= MIN_CLOSED / 2) out.push({ kind: "compare", a, b });
  else if (a || b) out.push({ kind: "compareFew", a: compare[0], b: compare[1], need: MIN_CLOSED / 2 });
  return out;
}

/**
 * reactivation: postponed opportunities whose agreed contact is due (overdue or within a week), and lost ones whose reason may have changed
 * (money, terms, competition, the client's plans, the availability date, the area) — closed 30 days to two years ago, never one MEGAPARC or
 * the owner declined. Contact is the employee's decision on the client's consent and the legal basis; the card's term of storage applies.
 */
const REVIVABLE_GROUPS: readonly ReasonGroup[] = ["financial", "terms", "competition"];
const REVIVABLE = new Set(["cli_plans_changed", "cli_no_decision", "cli_financial_limits", "prem_area_small", "prem_area_large", "term_availability_date"]);
export function reactivation(list: Opportunity[], now: number): { due: Opportunity[]; candidates: Opportunity[] } {
  const due = list.filter((o) => o.outcome === "postponed" && o.nextContactAt !== null && o.nextContactAt <= now + 7 * DAY).sort((a, b) => (a.nextContactAt ?? 0) - (b.nextContactAt ?? 0));
  const live = new Set(list.filter(isLive).map((o) => `${o.clientId}|${o.propertyId}|${o.unit}`));
  const candidates = list.filter((o) => isLost(o) && o.outcome !== "megaparc_declined" && o.closedAt !== null && o.closedAt <= now - 30 * DAY && o.closedAt >= now - 730 * DAY
    && o.primaryReason !== null && reasonGroup(o.primaryReason) !== "owner" && (REVIVABLE_GROUPS.includes(reasonGroup(o.primaryReason)) || REVIVABLE.has(o.primaryReason))
    && !live.has(`${o.clientId}|${o.propertyId}|${o.unit}`)).sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0));
  return { due, candidates };
}

/** the filters of an export, as written into it: codes only — the employee filter is named, never its id (Codex LD-P2-002) */
export function filtersLine(filters: LostFilters): string {
  return Object.entries(filters).filter(([key, value]) => key !== "days" && value).map(([key, value]) => (key === "staff" ? "staff=filtered" : `${key}=${value}`)).join(" ") || "—";
}

/** the aggregated export — counts only: never a name, a contact, a message, a note or a record id */
export function aggregatedRows(stats: LostStats): (string | number)[][] {
  const rows: (string | number)[][] = [["metric", "value"], ["opportunities", stats.total], ["qualified", stats.qualified], ["unqualified", stats.unqualified], ["open", stats.open], ["postponed", stats.postponed], ["won", stats.won], ["lost", stats.lost], ["win_rate", stats.winRate === null ? "" : Math.round(stats.winRate * 1000) / 10], ["reasons_stated_by_client", stats.stated], ["reasons_assumed_by_manager", stats.assumed], ["reason_unknown", stats.unknown], ["competitor", stats.competitor], ["reopened", stats.reopened], []];
  rows.push(["outcome", "count"], ...OUTCOMES.map((code) => [code, stats.byOutcome[code] ?? 0]), []);
  rows.push(["primary_reason", "group", "count"], ...Object.entries(stats.byReason).sort((a, b) => b[1] - a[1]).map(([code, n]) => [code, reasonGroup(code), n]), []);
  rows.push(["lost_at_stage", "count"], ...Object.entries(stats.byStage).map(([code, n]) => [code, n]), []);
  rows.push(["property", "qualified", "open", "postponed", "won", "lost", "win_rate", "top_reason", "median_gap_pct", "gap_n"], ...stats.byProperty.map((row) => [row.propertyId, row.qualified, row.open, row.postponed, row.won, row.lost, row.winRate === null ? "" : Math.round(row.winRate * 1000) / 10, row.topReason ?? "", row.gap ? Math.round(row.gap.medianPct * 10) / 10 : "", row.gap?.n ?? 0]));
  return rows;
}
