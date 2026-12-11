import type { DeskState } from "@/components/visit-planner/store";
import { isQualified } from "@/components/commercial-desk/lost-deals";
import { demoMetrics, type DemoMetrics } from "@/components/commercial-desk/demo-metrics";
import { serverMode } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — the commercial analytics of a period (OWNER P0 «Коммерческая аналитика», 09.12.2026, RM 50). A pure function of the
 * Desk's own record; engine.ts stays as it is (it is shared byte for byte with the server, and its analytics() counts client cards only —
 * so the 999 dialogue of 09.12 that has no card was never counted and every figure read 0).
 *
 * An ENQUIRY is a first contact in the period from any channel, counted once:
 *  · every dialogue created in the period (999 · Telegram · the site's window) — its channel is its source;
 *  · every client card created in the period that has no dialogue of its own (conversation.clientId = card.id) — its own source
 *    (a telephone call, a 999 call, LinkedIn, entered by hand) — except a card found by an employee's own search or brought by a broker
 *    (its first opportunity is outbound / broker: the client did not come to us — the server's rule, commercial.ts flowCte); a card an
 *    employee created without naming a channel (source «desk») counts with no source («Источник не указан»), never as a channel of its own;
 *  · every telephone enquiry of the period that is tied to no card.
 * Further messages of a dialogue never add an enquiry. Kept apart, never mixed: the clients' messages, the dialogues, the unique clients
 * (cards + dialogues without a card), the commercial opportunities (created / qualified), the viewings, the offers, the leases.
 * The first reply is the first message of an employee after the client's first message (dialogues whose messages are loaded); the reaction
 * to a viewing request is the visit's own first response — two different figures; only a request the visitor made counts (a viewing an
 * employee entered has its first response at its creation, never a reaction — the server's count says the same, commercial-report.ts).
 * A record the server marks excludedFromReports (a test) is left out everywhere, with what hangs on it. Nothing is invented: a figure the
 * Desk cannot know is null, and a period the loaded part of the record does not reach is named (`partial`).
 */
export type Slice = { property: string | null; staff: string | null; source: string | null };
type Key = { property: string | null; staff: string | null; source: string | null };
type Excludable = { excludedFromReports?: boolean };
type Talk = DeskState["conversations"][number];

export type Kind = "dialogues" | "clients" | "visits" | "offers";
export type Inbound = Key & { id: string; kind: "dialogue" | "card" | "call"; at: number; reply: number | null };

export type Figures = {
  enquiries: number;
  dialogues: number;
  uniqueClients: number;
  /** the clients' messages of the period; null when no dialogue's messages are loaded */
  messages: number | null;
  opportunities: { created: number; qualified: number } | null;
  planned: number;
  held: number;
  cancelled: number;
  noShow: number;
  offers: number;
  leases: number;
  /** minutes: the median first reply in a dialogue · the median reaction to a viewing request; null without a single one */
  reply: number | null;
  reaction: number | null;
  /** dialogues of the period whose client wrote and no employee has answered yet (loaded messages only) */
  unanswered: number;
  /** the current period only: the Active Leasing figures of the same period and slice (demo-metrics.ts — the ONE count «Главная» reads in
   *  the demonstration, whose caller hands over only `current`) */
  activeLeasing?: DemoMetrics;
};

export type Row = { id: string; enquiries: number; dialogues: number; held: number; offers: number; leases: number; reply: number | null };

export type CommercialAnalytics = {
  current: Figures;
  previous: Figures;
  inbound: Inbound[];
  bySource: Row[];
  byProperty: Row[];
  byStaff: Row[];
  /** the leases come from the opportunities closed «won» in the period (the working server) or, without them, from the won cards of the period */
  leaseBasis: "opportunities" | "cards";
  /** the lists whose loaded part does not reach the start of the period: their figures are those of the loaded part */
  partial: Kind[];
  /** the same for the period of comparison: then no comparison is shown */
  previousPartial: boolean;
  /** dialogues of the period whose messages are not loaded (their first reply and messages are not counted) */
  withoutMessages: number;
  /** records the server marked as tests, left out of the current period */
  excluded: number;
};

const MINUTE = 60_000;
const DAY = 86_400_000;
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
};
const excluded = (record: object) => (record as Excludable).excludedFromReports === true;

/** the source of a dialogue in the vocabulary of the cards and visits: the site's window is the assistant (as the new-visit form reads it) */
export const talkSource = (channel: Talk["channel"]) => (channel === "site" ? "assistant" : channel);

type Pools = {
  inbound: Inbound[];
  dialogues: Key[];
  uniqueClients: Key[];
  planned: Key[];
  held: Key[];
  cancelled: Key[];
  noShow: Key[];
  offers: Key[];
  leases: Key[];
  created: Key[] | null;
  qualified: Key[] | null;
  messages: number | null;
  reactions: number[];
  unanswered: number;
  withoutMessages: number;
};

function pools(state: DeskState, from: number, to: number, slice: Slice): Pools {
  const inRange = (at: number | null | undefined) => typeof at === "number" && at >= from && at < to;
  const fits = (key: Key) => (!slice.property || key.property === slice.property) && (!slice.staff || key.staff === slice.staff) && (!slice.source || key.source === slice.source);
  const clients = new Map(state.clients.filter((client) => !excluded(client)).map((client) => [client.id, client]));
  const tests = new Set(state.clients.filter(excluded).map((client) => client.id));
  const talks = state.conversations.filter((talk) => !excluded(talk));
  const byTalk = new Map<string, DeskState["messages"]>();
  for (const message of state.messages) {
    const list = byTalk.get(message.conversationId);
    if (list) list.push(message);
    else byTalk.set(message.conversationId, [message]);
  }
  const withDialogue = new Set(talks.map((talk) => talk.clientId).filter((id): id is string => Boolean(id)));
  // the origin of a card's first opportunity (by creation, then id) — outbound / broker: found or brought, never an enquiry
  const firstOrigin = new Map<string, { at: number; id: string; origin: string | null }>();
  for (const item of state.opportunities ?? []) {
    const seen = firstOrigin.get(item.clientId);
    if (!seen || item.createdAt < seen.at || (item.createdAt === seen.at && item.id < seen.id)) firstOrigin.set(item.clientId, { at: item.createdAt, id: item.id, origin: item.originKind ?? null });
  }
  const notAnEnquiry = (clientId: string) => { const origin = firstOrigin.get(clientId)?.origin; return origin === "outbound" || origin === "broker"; };
  const keyOfClient = (client: { propertyId: string; ownerId: string | null; source: string }): Key => ({ property: client.propertyId || null, staff: client.ownerId, source: client.source });
  const keyOfTalk = (talk: Talk): Key => ({ property: talk.propertyId || null, staff: talk.assigneeId, source: talkSource(talk.channel) });

  const inbound: Inbound[] = [];
  let unanswered = 0;
  let withoutMessages = 0;
  const periodTalks = talks.filter((talk) => inRange(talk.createdAt) && fits(keyOfTalk(talk)));
  for (const talk of periodTalks) {
    const own = (byTalk.get(talk.id) ?? []).slice().sort((a, b) => a.at - b.at);
    const first = own.find((message) => message.direction === "visitor");
    const answer = first ? own.find((message) => message.direction === "manager" && message.at >= first.at) : undefined;
    if (!own.length) withoutMessages += 1;
    else if (first && !answer) unanswered += 1;
    inbound.push({ id: `d-${talk.id}`, kind: "dialogue", at: talk.createdAt, ...keyOfTalk(talk), reply: first && answer ? (answer.at - first.at) / MINUTE : null });
  }
  const periodCards = [...clients.values()].filter((client) => inRange(client.createdAt) && fits(keyOfClient(client)));
  for (const client of periodCards) {
    if (withDialogue.has(client.id) || notAnEnquiry(client.id)) continue;
    const key = keyOfClient(client);
    inbound.push({ id: `c-${client.id}`, kind: "card", at: client.createdAt, ...key, source: key.source === "desk" ? null : key.source, reply: null });
  }
  for (const call of state.enquiries) {
    const key: Key = { property: call.propertyId || null, staff: null, source: call.channel };
    if (!excluded(call) && !call.clientId && inRange(call.at) && fits(key)) inbound.push({ id: `q-${call.id}`, kind: "call", at: call.at, ...key, reply: null });
  }
  inbound.sort((a, b) => a.at - b.at);

  // a visit belongs to the record unless its client was marked as a test
  const keyOfVisit = (visit: DeskState["visits"][number]): Key => ({ property: visit.propertyId, staff: visit.staffId, source: visit.source });
  const periodVisits = state.visits.filter((visit) => !(visit.clientId && tests.has(visit.clientId)) && inRange(visit.createdAt) && fits(keyOfVisit(visit)));

  const offers: Key[] = [];
  for (const offer of state.offers) {
    const client = clients.get(offer.clientId);
    if (!client || !inRange(offer.sentAt ?? offer.at)) continue;
    const key: Key = { property: client.propertyId || null, staff: offer.by, source: client.source };
    if (fits(key)) offers.push(key);
  }

  const opportunities = Array.isArray(state.opportunities) ? state.opportunities.filter((item) => clients.has(item.clientId)) : null;
  const keyOfOpportunity = (item: NonNullable<DeskState["opportunities"]>[number]): Key => ({ property: item.propertyId || null, staff: item.ownerId, source: clients.get(item.clientId)?.source ?? null });
  const created = opportunities ? opportunities.filter((item) => inRange(item.createdAt)).map((item) => ({ item, key: keyOfOpportunity(item) })).filter(({ key }) => fits(key)) : null;
  const leases = opportunities
    ? opportunities.filter((item) => item.outcome === "won" && inRange(item.closedAt)).map(keyOfOpportunity).filter(fits)
    : periodCards.filter((client) => client.stage === "won").map(keyOfClient);

  const talkIds = new Set(talks.filter((talk) => fits(keyOfTalk(talk))).map((talk) => talk.id));
  const messages = state.messages.length ? state.messages.filter((message) => message.direction === "visitor" && inRange(message.at) && talkIds.has(message.conversationId)).length : null;

  return {
    inbound,
    dialogues: periodTalks.map(keyOfTalk),
    uniqueClients: [...periodCards.map(keyOfClient), ...periodTalks.filter((talk) => !talk.clientId || !clients.has(talk.clientId)).map(keyOfTalk)],
    planned: periodVisits.map(keyOfVisit),
    held: periodVisits.filter((visit) => visit.status === "completed").map(keyOfVisit),
    cancelled: periodVisits.filter((visit) => visit.status === "cancelled" || visit.status === "declined").map(keyOfVisit),
    noShow: periodVisits.filter((visit) => visit.status === "no_show").map(keyOfVisit),
    offers,
    leases,
    created: created ? created.map(({ key }) => key) : null,
    qualified: created ? created.filter(({ item }) => isQualified(item)).map(({ key }) => key) : null,
    messages,
    reactions: periodVisits.filter((visit) => visit.firstResponseAt !== null && visit.firstResponseAt !== visit.createdAt).map((visit) => ((visit.firstResponseAt as number) - visit.createdAt) / MINUTE),
    unanswered,
    withoutMessages,
  };
}

function figuresOf(p: Pools): Figures {
  return {
    enquiries: p.inbound.length,
    dialogues: p.dialogues.length,
    uniqueClients: p.uniqueClients.length,
    messages: p.messages,
    opportunities: p.created && p.qualified ? { created: p.created.length, qualified: p.qualified.length } : null,
    planned: p.planned.length,
    held: p.held.length,
    cancelled: p.cancelled.length,
    noShow: p.noShow.length,
    offers: p.offers.length,
    leases: p.leases.length,
    reply: median(p.inbound.flatMap((item) => (item.reply === null ? [] : [item.reply]))),
    reaction: median(p.reactions),
    unanswered: p.unanswered,
  };
}

/** a row per value of a dimension; `ids` are shown even without a figure (the Desk's properties, in their order) */
function rowsBy(p: Pools, dim: keyof Key, ids: string[] = []): Row[] {
  const rows = new Map<string, Row>();
  const row = (id: string) => {
    let found = rows.get(id);
    if (!found) rows.set(id, (found = { id, enquiries: 0, dialogues: 0, held: 0, offers: 0, leases: 0, reply: null }));
    return found;
  };
  for (const id of ids) row(id);
  const replies = new Map<string, number[]>();
  for (const item of p.inbound) {
    const id = item[dim];
    if (!id) continue;
    row(id).enquiries += 1;
    if (item.kind === "dialogue") row(id).dialogues += 1;
    if (item.reply !== null) replies.set(id, [...(replies.get(id) ?? []), item.reply]);
  }
  const add = (list: Key[], field: "held" | "offers" | "leases") => { for (const key of list) { const id = key[dim]; if (id) row(id)[field] += 1; } };
  add(p.held, "held");
  add(p.offers, "offers");
  add(p.leases, "leases");
  for (const [id, values] of replies) row(id).reply = median(values);
  const fixed = new Set(ids);
  const score = (r: Row) => r.enquiries * 1000 + r.held * 100 + r.offers * 10 + r.leases;
  return [...ids.map((id) => rows.get(id) as Row), ...[...rows.values()].filter((r) => !fixed.has(r.id)).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))];
}

type Limit = { shown: number; total?: number; more?: boolean };
/** the loaded part of a list reaches back to `from` — the list is complete, or its oldest loaded record (by its activity) is older */
function reaches(limit: Limit | undefined, activity: number[], from: number) {
  if (!limit) return true;
  const partial = Boolean(limit.more) || (typeof limit.total === "number" && limit.total > limit.shown);
  return !partial || (activity.length > 0 && Math.min(...activity) <= from);
}

export function commercialAnalytics(state: DeskState, now: number, days: number, slice: Slice, properties: string[] = []): CommercialAnalytics {
  const span = days * DAY;
  const from = now - span;
  // the Desk clock ticks once a minute: a record written since its last tick (a deal just signed) counts at once, not a minute later
  const to = Math.max(now, Date.now()) + 1;
  const current = pools(state, from, to, slice);
  const previous = pools(state, from - span, from, slice);
  const limits = (state as DeskState & { limits?: Record<string, Limit> }).limits;
  const activity: Record<Kind, number[]> = {
    dialogues: state.conversations.map((talk) => Math.max(talk.createdAt, talk.updatedAt ?? 0, talk.lastVisitorAt ?? 0, talk.lastManagerAt ?? 0)),
    clients: state.clients.map((client) => client.createdAt),
    visits: state.visits.map((visit) => Math.max(visit.createdAt, visit.updatedAt ?? 0)),
    offers: state.offers.map((offer) => offer.sentAt ?? offer.at),
  };
  const limitOf: Record<Kind, Limit | undefined> = { dialogues: limits?.conversations, clients: limits?.clients, visits: limits?.visits, offers: limits?.offers };
  const kinds: Kind[] = ["dialogues", "clients", "visits", "offers"];
  const inRange = (at: number) => at >= from && at < to;
  return {
    // the demonstration only: the working cabinet reads these figures from the server (GET /v1/desk/executive), never counts them here
    current: serverMode ? figuresOf(current) : { ...figuresOf(current), activeLeasing: demoMetrics(state, now, days, slice) },
    previous: figuresOf(previous),
    inbound: current.inbound,
    bySource: rowsBy(current, "source"),
    byProperty: rowsBy(current, "property", slice.property ? [slice.property] : properties),
    byStaff: rowsBy(current, "staff"),
    leaseBasis: Array.isArray(state.opportunities) ? "opportunities" : "cards",
    partial: kinds.filter((kind) => !reaches(limitOf[kind], activity[kind], from)),
    previousPartial: kinds.some((kind) => !reaches(limitOf[kind], activity[kind], from - span)),
    withoutMessages: current.withoutMessages,
    excluded: [...state.conversations.filter((talk) => inRange(talk.createdAt)), ...state.clients.filter((client) => inRange(client.createdAt))].filter(excluded).length,
  };
}
