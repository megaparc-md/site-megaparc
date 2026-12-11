import { FUNNEL_OPEN, SIGNED, funnelRows, laneOf, normalize, type StageRow } from "@/components/commercial-desk/funnel";
import { UNQUALIFIED, type Opportunity } from "@/components/commercial-desk/lost-deals";
import { opportunitiesOf, waitingConversations, type DeskState } from "@/components/visit-planner/store";
import { normalizeSource } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — THE ONE METHODOLOGY OF THE DEMONSTRATION'S LEASING FIGURES (OWNER preview without a server, 11.12.2026). A pure
 * mirror of the server's `active-leasing-metrics-v1` (server/assistant/src/visits/active-leasing.ts activeLeasingMetrics) and of the
 * leads of its commercial report (commercial.ts leadsCte — what GET /v1/desk/executive reads for metrics.qualified / .negotiations),
 * counted over the demonstration's opportunities exactly as the board (Kanban) reads them: opportunitiesOf + funnel.ts normalize.
 * «Главная» (executive-demo.ts) and «Аналитика» (leasing-analytics-demo.ts) read these functions — never a second count, never a fixed
 * figure. What the demonstration's record does not hold (the broker register, the publication terms) is not here: its consumer shows
 * «нет данных», never 0.
 *
 *  · NOW: active negotiations (open, stage negotiation · contract_review), next actions and overdue (open or postponed, complete;
 *    overdue = next due before this instant — time, not day), postponed, clarifications, stalled, potential rent;
 *  · the PERIOD: potential tenants and outbound prospects (created), qualified clients and offers (reached in the period — by the stage
 *    journal where the record keeps one, otherwise by the normalised stage of an opportunity created in the period), signed contracts.
 *  · potential rent: a FORECAST (the offered monthly rent of the open, complete opportunities), never revenue; the largest figure of a
 *    (client, property) pair once, and one space (property · unit, the area where no unit is named) once — two clients offered the same
 *    space are alternatives of it, never added; the currencies apart.
 */
const DAY = 86_400_000;
const STAGES: readonly string[] = [...FUNNEL_OPEN, SIGNED];
const fromStage = (stage: string) => STAGES.slice(STAGES.indexOf(stage));
/** qualification or a later stage (opportunities.ts QUALIFIED_STAGES) */
export const QUALIFIED_STAGES: readonly string[] = fromStage("qualification");
/** the offer or a later stage (active-leasing.ts OFFERED_SQL) */
export const OFFERED_STAGES: readonly string[] = fromStage("offer");
/** offer · negotiation · contract_review (opportunities.ts NEGOTIATION_STAGES) — «negotiated» for the leads */
export const NEGOTIATION_STAGES: readonly string[] = ["offer", "negotiation", "contract_review"];
/** the contract talks now (active_negotiations) */
const TALKS: readonly string[] = ["negotiation", "contract_review"];
/** the risk «без движения»: no change of the opportunity nor of its card for this many days (commercial.ts STILL, executive.ts) */
export const STALE_DAYS = 14;
/** the risk «без ответа»: the visitor's last message older than this (executive.ts UNANSWERED_MS) */
const UNANSWERED_MS = 24 * 3_600_000;

/** an older stage code read in the nine-stage funnel (migration 0019, funnel.ts laneOf); an unknown stage stays unknown («») */
const stageOf = (code: string) => (code ? laneOf({ outcome: null, stage: code }) : code);
const excluded = (record: object) => (record as { excludedFromReports?: boolean }).excludedFromReports === true;
const live = (o: Pick<Opportunity, "outcome">) => o.outcome === null || o.outcome === "postponed";
const unqualified = (o: Pick<Opportunity, "outcome">) => o.outcome !== null && UNQUALIFIED.includes(o.outcome);

/** every opportunity of the record as the board reads it (opportunitiesOf + normalize), the stages in the nine-stage funnel */
export function demoOpportunities(state: DeskState): Opportunity[] {
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  return opportunitiesOf(state).map((item) => {
    const o = normalize(item, clients.get(item.clientId));
    return { ...o, stage: o.outcome === "won" ? SIGNED : stageOf(o.stage), lostStage: o.lostStage === null ? null : stageOf(o.lostStage) };
  });
}

/** the stage journal of the record by opportunity (DeskState.leasing.stages — the server's opportunity_stage_history), in time order */
export function stageJournal(state: DeskState): Map<string, StageRow[]> {
  const out = new Map<string, StageRow[]>();
  for (const row of state.leasing?.stages ?? []) {
    if (!row.opportunity_id) continue;
    const list = out.get(row.opportunity_id);
    if (list) list.push(row);
    else out.set(row.opportunity_id, [row]);
  }
  for (const list of out.values()) list.sort((a, b) => a.changed_at - b.changed_at);
  return out;
}

/**
 * the instants at which an opportunity counts as having REACHED `stages` (the server's rule, active-leasing.ts): its creation when its
 * stage now is one of them (or it was won and `wonCounts`), and every row of its journal into one of `journal` (default: `stages`).
 * A figure of a period counts the opportunity when one of these instants falls in it — once.
 */
export function reachedTimes(o: Opportunity, history: StageRow[] | undefined, stages: readonly string[], journal: readonly string[] = stages, wonCounts = true): number[] {
  const times: number[] = [];
  if (stages.includes(o.stage) || (wonCounts && o.outcome === "won")) times.push(o.createdAt);
  for (const row of history ?? []) if (journal.includes(row.to_stage)) times.push(row.changed_at);
  return times;
}
/** qualified in a period (qualified_clients): complete, never not_target / duplicate, reached qualification or later in [from, to) */
export const qualifiedTimes = (o: Opportunity, history: StageRow[] | undefined) => (o.needsClarification || unqualified(o) ? [] : reachedTimes(o, history, QUALIFIED_STAGES));
/** an offer in a period (offers): created in [from, to) at the offer or later, or moved to «offer» in [from, to) */
export const offerTimes = (o: Opportunity, history: StageRow[] | undefined) => reachedTimes(o, history, OFFERED_STAGES, ["offer"], false);

/**
 * the active negotiations NOW by property — the SAME definition as funnel.negotiations on «Главная» (open, current stage negotiation ·
 * contract_review, over the board's opportunities): the property cards add up to the header and the funnel step, never a card stage.
 * @example negotiationsByProperty(state).get("moscova-20") ?? 0
 */
export function negotiationsByProperty(state: DeskState): Map<string, number> {
  const out = new Map<string, number>();
  // the same population as demoMetrics: an opportunity of a client in the record and not excluded from reports
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  for (const o of demoOpportunities(state)) if (clients.has(o.clientId) && !excluded(clients.get(o.clientId) as object) && isNegotiatingNow(o)) out.set(o.propertyId, (out.get(o.propertyId) ?? 0) + 1);
  return out;
}
/** open and at negotiation / contract review now (active-leasing-metrics-v1 active_negotiations) */
export const isNegotiatingNow = (o: Pick<Opportunity, "outcome" | "stage">) => o.outcome === null && TALKS.includes(o.stage);

/**
 * the potential rent (a FORECAST, never revenue): the open, complete opportunities with an offered monthly rent — the largest of a
 * (client, property) pair once (the server's rule), then one space once (property · unit, the area where no unit is named — two clients
 * offered the same space are alternatives of it, never added); the currencies apart. «opportunities» = the spaces counted.
 */
export function rentForecast(list: Opportunity[]): RentRow[] {
  const space = (o: Opportunity) => { const area = o.area ?? o.finance?.area ?? null; return o.unit.trim() || (area !== null ? `area:${area}` : `opportunity:${o.id}`); };
  const pairs = new Map<string, { o: Opportunity; currency: string; monthly: number }>();
  for (const o of list) {
    const f = o.finance;
    if (!live(o) || o.needsClarification || !f || typeof f.offeredMonthly !== "number" || !Number.isFinite(f.offeredMonthly) || !f.currency) continue;
    const key = `${o.clientId}|${o.propertyId}|${f.currency}`;
    if ((pairs.get(key)?.monthly ?? -1) < f.offeredMonthly) pairs.set(key, { o, currency: f.currency, monthly: f.offeredMonthly });
  }
  const spaces = new Map<string, { currency: string; monthly: number }>();
  for (const { o, currency, monthly } of pairs.values()) {
    const key = `${o.propertyId}|${space(o)}|${currency}`;
    if ((spaces.get(key)?.monthly ?? -1) < monthly) spaces.set(key, { currency, monthly });
  }
  return [...new Set([...spaces.values()].map((row) => row.currency))].sort().map((currency) => {
    const rows = [...spaces.values()].filter((row) => row.currency === currency);
    return { currency, amountMinor: Math.round(rows.reduce((sum, row) => sum + row.monthly, 0) * 100), opportunities: rows.length };
  });
}

export type MetricsSlice = { property?: string | null; staff?: string | null; source?: string | null };
export type RentRow = { currency: string; amountMinor: number; opportunities: number };
export type DemoMetrics = {
  /** the period [from, to) the period figures are counted over (the same rolling window as commercialAnalytics) */
  from: number; to: number;
  potential: number; outbound: number; qualified: number; offers: number; contracts: number;
  negotiations: number; nextActions: number; overdue: number; postponed: number; clarifications: number;
  /** open opportunities without a change of their own or of their card for STALE_DAYS */
  stalled: number;
  /** open dialogues whose visitor wrote last more than 24 h ago and nobody answered after it */
  unanswered24h: number;
  potentialRent: RentRow[];
  /** the leads of the commercial report (cards created in the period): with a qualified / a negotiated opportunity of their object */
  leads: { current: { qualified: number; negotiations: number }; previous: { qualified: number; negotiations: number } };
};

export function demoMetrics(state: DeskState, now: number, days: number, slice: MetricsSlice = {}): DemoMetrics {
  const span = days * DAY;
  const from = now - span;
  // the Desk clock ticks once a minute: a record written since its last tick (a deal just signed) counts at once, not a minute later
  const to = Math.max(now, Date.now()) + 1;
  const inRange = (at: number | null | undefined, a: number, b: number) => typeof at === "number" && at >= a && at < b;
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  const code = (raw: string | null | undefined) => { const value = (raw ?? "").trim().toLowerCase(); return normalizeSource(value) ?? value; };
  const all = demoOpportunities(state).filter((o) => clients.has(o.clientId) && !excluded(clients.get(o.clientId) as object));
  const list = all.filter((o) => (!slice.property || o.propertyId === slice.property) && (!slice.staff || o.ownerId === slice.staff)
    && (!slice.source || code(o.initialSource ?? clients.get(o.clientId)?.source) === code(slice.source)));
  const journal = stageJournal(state);
  const within = (times: number[]) => times.some((t) => inRange(t, from, to));
  const complete = (o: Opportunity) => !o.needsClarification;

  // the card's last activity (clients.last_activity_at): its journal lines, offers, viewings and dialogues
  const activity = new Map<string, number>();
  const touch = (clientId: string | null | undefined, at: number | null | undefined) => {
    if (!clientId || typeof at !== "number") return;
    if (at > (activity.get(clientId) ?? 0)) activity.set(clientId, at);
  };
  for (const event of state.events) touch(event.clientId, event.at);
  for (const offer of state.offers) touch(offer.clientId, offer.sentAt ?? offer.at);
  for (const visit of state.visits) touch(visit.clientId, Math.max(visit.createdAt, visit.updatedAt ?? 0));
  for (const talk of state.conversations) touch(talk.clientId, Math.max(talk.lastVisitorAt, talk.lastManagerAt ?? 0));

  // the leads (commercial.ts leadsCte): cards created in the period; an opportunity counts for its card when it is about the card's object
  const byClient = new Map<string, Opportunity[]>();
  for (const o of all) byClient.set(o.clientId, [...(byClient.get(o.clientId) ?? []), o]);
  const qualifiedEver = (o: Opportunity) => !unqualified(o) && (QUALIFIED_STAGES.includes(o.stage) || o.outcome === "won" || (journal.get(o.id) ?? []).some((row) => QUALIFIED_STAGES.includes(row.to_stage)));
  const negotiated = (o: Opportunity) => NEGOTIATION_STAGES.includes(o.stage) || o.outcome === "won" || (o.lostStage !== null && NEGOTIATION_STAGES.includes(o.lostStage));
  const leads = (a: number, b: number) => {
    const cards = state.clients.filter((client) => !excluded(client) && inRange(client.createdAt, a, b)
      && (!slice.property || client.propertyId === slice.property) && (!slice.staff || client.ownerId === slice.staff) && (!slice.source || code(client.source) === code(slice.source)));
    const ofObject = (clientId: string, object: string) => (byClient.get(clientId) ?? []).filter((o) => !object || o.propertyId === object);
    return {
      qualified: cards.filter((client) => ofObject(client.id, client.propertyId).some(qualifiedEver)).length,
      negotiations: cards.filter((client) => ofObject(client.id, client.propertyId).some(negotiated)).length,
    };
  };

  const open = list.filter((o) => live(o) && complete(o));
  return {
    from, to,
    potential: list.filter((o) => inRange(o.createdAt, from, to)).length,
    outbound: list.filter((o) => inRange(o.createdAt, from, to) && o.originKind === "outbound").length,
    qualified: new Set(list.filter((o) => within(qualifiedTimes(o, journal.get(o.id)))).map((o) => o.clientId)).size,
    offers: list.filter((o) => within(offerTimes(o, journal.get(o.id)))).length,
    contracts: list.filter((o) => o.outcome === "won" && inRange(o.closedAt, from, to)).length,
    negotiations: list.filter(isNegotiatingNow).length,
    nextActions: open.length,
    overdue: open.filter((o) => typeof o.nextDue === "number" && o.nextDue < now).length,
    postponed: list.filter((o) => o.outcome === "postponed").length,
    clarifications: list.filter((o) => live(o) && o.needsClarification).length,
    stalled: list.filter((o) => o.outcome === null && Math.max(o.updatedAt, activity.get(o.clientId) ?? 0) < now - STALE_DAYS * DAY).length,
    unanswered24h: waitingConversations(state).filter((talk) => !excluded(talk) && talk.lastVisitorAt < now - UNANSWERED_MS
      && (!slice.property || talk.propertyId === slice.property) && (!slice.staff || talk.assigneeId === slice.staff)).length,
    potentialRent: rentForecast(list),
    leads: { current: leads(from, to), previous: leads(from - span, from) },
  };
}

/**
 * ONE CONCEPT — ONE NUMBER (OWNER «PRODUCT EXCELLENCE», 11.12.2026): the contracted monthly rent — the opportunities won (outcome «won») and
 * closed since `from`, their monthly rent, one amount per currency (currencies are never added), the clients excluded from reports left out,
 * optionally one object. The one rule for every screen that shows «договорная аренда» (Search Intelligence «Обзор», «Договоры», …). A published
 * offer is never contracted rent. An empty list = no contract in the period (a real zero), never «no data».
 */
export function contractedRent(state: DeskState, now: number, from: number, property: string | null = null): { currency: string; minor: number }[] {
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  const sums = new Map<string, number>();
  for (const view of funnelRows(state, now)) {
    if (view.outcome !== "won" || view.closedAt === null || view.closedAt < from || !view.potential) continue;
    const client = clients.get(view.clientId);
    if ((client && excluded(client)) || (property !== null && view.propertyId !== property)) continue;
    sums.set(view.potential.currency, (sums.get(view.potential.currency) ?? 0) + view.potential.minor);
  }
  return [...sums].map(([currency, minor]) => ({ currency, minor }));
}
