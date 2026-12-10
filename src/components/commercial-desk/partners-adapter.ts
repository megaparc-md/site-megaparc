"use client";

import { useCallback, useEffect, useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import { demoPartners } from "@/components/commercial-desk/partners-demo";
import { deskRequest, serverMode, type DeskAnswer } from "@/components/visit-planner/remote";
import { normalizeSource } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — «Риелторы и партнёры»: the ONE adapter between the section and its source (RM 10.12.2026). The section never calls a
 * route, never reads a wire row and never knows which mode it runs in — everything that changes when the server lands is HERE:
 *   · the routes, the rights and the module flag of Codex's draft (Active Leasing 1.0, server/assistant/src/visits/active-leasing.ts —
 *     «broker» on the server, «partner» in the Desk):
 *       GET   /v1/desk/brokers                          offer.send | analytics.read   { companies (+ terms, broker_clients), interactions, referrals (+ source, stage, outcome, contract_monthly), commission }
 *       POST  /v1/desk/brokers                          offer.send                     { company, representative, phone, email, ownerId, status, interestedProperties, terms, result }
 *       PATCH /v1/desk/brokers/:id                      offer.send                     the same fields but company
 *       POST  /v1/desk/brokers/:id/interactions         offer.send                     { kind, result, nextAction, nextDue }
 *       POST  /v1/desk/brokers/:id/referrals            offer.send                     201 a new client · attribution «pending» / 202 a match · «disputed», no client
 *       POST  /v1/desk/broker-referrals/:id/resolve     offer.send                     { status: accepted | disputed | rejected, reason, clientId? }
 *   · the mapping of the server's rows onto the section's view; a field the server does not send (yet) is marked in `supplied` and the
 *     section says so in words — never a guessed value;
 *   · the demonstration: until the handoff the same API runs on the seed (partners-demo.ts — an empty stub in the production edition).
 * Nothing here accrues a commission: the server answers `financialObligation: false` and the Desk has no action that creates one.
 */

/* ------------------------------------------------------------------ */
/* the vocabulary of the server (Codex draft, migration 0019)           */
/* ------------------------------------------------------------------ */
export const COOP_STATUSES = ["prospect", "active", "paused", "closed"] as const;
export type CoopStatus = (typeof COOP_STATUSES)[number];
export const ATTRIBUTIONS = ["pending", "accepted", "disputed", "rejected"] as const;
export type Attribution = (typeof ATTRIBUTIONS)[number];
/** the stages of an opportunity in order (ACTIVE_LEASING_API_CONTRACT.md §1): «reached» = the current stage at or past the step, or a won outcome */
export const FUNNEL = ["prospect", "initial_contact", "qualification", "presentation", "viewing", "offer", "negotiation", "contract_review", "contract_signed"] as const;
export const INTERACTION_KINDS = ["call", "meeting", "email", "message", "viewing", "other"] as const;

/**
 * The source of a referred client reads the Desk's ONE dictionary (src/lib/visits/sources.ts: the choice, the filter, the words, the link to
 * the spend channel). The key of a stored value is its dictionary code, or the stored value itself when the dictionary has no code for it.
 */
export const sourceKey = (raw: string | null): string | null => (raw ? normalizeSource(raw) ?? raw.trim().toLowerCase() : null);

/** state.modules.<name> — the name Codex gives the module; until it gives one the section stays hidden in the working cabinet */
export const PARTNERS_MODULE = "brokers";
export const partnersModuleOn = (state: unknown) => !serverMode || Boolean((state as { modules?: Record<string, unknown> } | null)?.modules?.[PARTNERS_MODULE]);
/** reading: offer.send or analytics.read (administrator · manager · management); every change: offer.send */
export const partnersRead = (may: Ctx["may"]) => may("offer.send") || may("analytics.read");
export const partnersWrite = (may: Ctx["may"]) => may("offer.send");
/** who may answer for a partner or a referred client: an active administrator or manager (the server's check, «responsible») */
export const leadersOf = (ctx: Ctx) => ctx.state.staff.filter((person) => person.active && person.roles.some((role) => role === "administrator" || role === "manager"));

/* ------------------------------------------------------------------ */
/* the view of the section                                             */
/* ------------------------------------------------------------------ */
/**
 * The partner's clients as the SERVER counts them (companies[].broker_clients, the meaning of active-leasing-metrics-v1's
 * counts.brokerClients): accepted = distinct clients of accepted referrals · pending / disputed = referrals; client cards the viewer does
 * not see are not counted. The ONE count of the section — the Desk never recounts it from the referral rows (RM 10.12.2026).
 */
export type BrokerClients = { accepted: number; pending: number; disputed: number };
export type Partner = {
  id: string; company: string; representative: string | null; phone: string | null; email: string | null; ownerId: string; status: CoopStatus;
  properties: string[]; terms: string | null; result: string | null; createdAt: number; updatedAt: number;
  /** null = the source did not send the count (said in words, never recounted) */
  clients: BrokerClients | null;
};
export type Interaction = { id: string; partnerId: string; staffId: string; kind: string; result: string; at: number; nextAction: string | null; nextDue: number | null };
export type Money = { minor: number; currency: string };
export type Referral = {
  id: string; partnerId: string; clientId: string | null; matchedClientId: string | null; opportunityId: string | null; propertyId: string | null;
  company: string | null; contactName: string; phone: string | null; email: string | null; needs: string | null;
  attribution: Attribution; attributionReason: string | null; result: string | null; source: string | null; stage: string | null; outcome: string | null;
  contractMonthly: Money | null; financeLink: string | null; createdBy: string | null; createdAt: number; resolvedBy: string | null; resolvedAt: number | null;
};
export type Commission = { status: string; financialObligation: boolean };
/** which fields the source sends: what is not sent is said in words, never guessed (the server sends them all since dbb5fe83 / migration 0020; an older one does not) */
export type Supplied = { terms: boolean; source: boolean; stage: boolean; money: boolean; clients: boolean };
export type PartnersData = { partners: Partner[]; interactions: Interaction[]; referrals: Referral[]; commission: Commission; supplied: Supplied; asOf: number };

/* ------------------------------------------------------------------ */
/* the mapping of the server's rows                                     */
/* ------------------------------------------------------------------ */
type Row = Record<string, unknown>;
type Wire = { companies?: Row[]; interactions?: Row[]; referrals?: Row[]; commission?: Row };
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T => ((list as readonly string[]).includes(String(value)) ? (value as T) : fallback);
const moneyOf = (value: unknown): Money | null => {
  const row = value as { minor?: unknown; currency?: unknown } | null;
  return row && num(row.minor) !== null && str(row.currency) ? { minor: num(row.minor)!, currency: str(row.currency)! } : null;
};
const has = (rows: Row[], key: string) => rows.some((row) => Object.prototype.hasOwnProperty.call(row, key));
const clientsOf = (value: unknown): BrokerClients | null => {
  const row = value as { accepted?: unknown; pending?: unknown; disputed?: unknown } | null;
  const accepted = num(row?.accepted), pending = num(row?.pending), disputed = num(row?.disputed);
  return accepted === null || pending === null || disputed === null ? null : { accepted, pending, disputed };
};

export function fromWire(wire: Wire, at: number): PartnersData {
  const companies = Array.isArray(wire.companies) ? wire.companies : [];
  const interactions = Array.isArray(wire.interactions) ? wire.interactions : [];
  const referrals = Array.isArray(wire.referrals) ? wire.referrals : [];
  return {
    partners: companies.map((row) => ({
      id: String(row.id), company: str(row.company) ?? String(row.id), representative: str(row.representative), phone: str(row.phone), email: str(row.email),
      ownerId: String(row.owner_id ?? ""), status: oneOf(COOP_STATUSES, row.status, "prospect"),
      properties: Array.isArray(row.interested_properties) ? row.interested_properties.map(String) : [], terms: str(row.terms), result: str(row.result),
      createdAt: num(row.created_at) ?? 0, updatedAt: num(row.updated_at) ?? 0, clients: clientsOf(row.broker_clients),
    })),
    interactions: interactions.map((row) => ({
      id: String(row.id), partnerId: String(row.broker_id), staffId: String(row.staff_id ?? ""), kind: String(row.kind ?? "other"), result: String(row.result ?? ""),
      at: num(row.at) ?? 0, nextAction: str(row.next_action), nextDue: num(row.next_due),
    })),
    // an unknown attribution waits for a decision — never read as accepted
    referrals: referrals.map((row) => ({
      id: String(row.id), partnerId: String(row.broker_id), clientId: str(row.client_id), matchedClientId: str(row.matched_client_id), opportunityId: str(row.opportunity_id),
      propertyId: str(row.property_id), company: str(row.company), contactName: String(row.contact_name ?? ""), phone: str(row.phone), email: str(row.email), needs: str(row.needs),
      attribution: oneOf(ATTRIBUTIONS, row.attribution_status, "pending"), attributionReason: str(row.attribution_reason), result: str(row.result),
      source: str(row.source), stage: str(row.stage), outcome: str(row.outcome), contractMonthly: moneyOf(row.contract_monthly), financeLink: str(row.finance_link),
      createdBy: str(row.created_by), createdAt: num(row.created_at) ?? 0, resolvedBy: str(row.resolved_by), resolvedAt: num(row.resolved_at),
    })),
    commission: { status: String(wire.commission?.status ?? "not_created"), financialObligation: wire.commission?.financialObligation === true },
    supplied: { terms: has(companies, "terms"), source: has(referrals, "source"), stage: has(referrals, "stage"), money: has(referrals, "contract_monthly"), clients: has(companies, "broker_clients") },
    asOf: at,
  };
}

/* ------------------------------------------------------------------ */
/* the partner's figures — each with its data status                    */
/* ------------------------------------------------------------------ */
export type Figure = { value: number | null; status: DataStatusView };
export type PartnerAnalytics = {
  brought: Figure; review: Figure; accepted: Figure; rejected: Figure;
  qualified: Figure; viewings: Figure; offers: Figure; negotiations: Figure; contracts: Figure;
  /** the monthly rent of the signed contracts, one line a currency (never a sum of two) */
  result: { lines: Money[]; status: DataStatusView };
};
const reached = (referral: Referral, step: (typeof FUNNEL)[number]) =>
  referral.outcome === "won" || (referral.stage !== null && FUNNEL.indexOf(referral.stage as (typeof FUNNEL)[number]) >= FUNNEL.indexOf(step));
const signed = (referral: Referral) => referral.outcome === "won" || referral.stage === "contract_signed";

/**
 * The figures of one partner (or of all — `partners` = the partners whose referrals are counted): «на согласовании» and «принято» are the
 * SERVER's count (Partner.clients — summed over the partners for «all»), never recounted from the rows; a source that does not send it
 * gives «нет данных». «Приведено» and «отклонено» are the register's own rows (the list the figure opens). The funnel counts only
 * referrals whose attribution is ACCEPTED (Codex's rule brokerAcceptedOnly) and needs the opportunity's stage — a source that does not
 * send it gives «нет данных» with the reason, never a zero; no referral at all is a confirmed zero.
 */
export function analyticsOf(data: PartnersData, referrals: Referral[], partners: Partner[]): PartnerAnalytics {
  const asOf = data.asOf;
  const count = (value: number, reason: string | null = null): Figure => ({ value, status: { status: value === 0 ? "zero" : "confirmed", reason: value === 0 ? reason : null, asOf } });
  const missing: Figure = { value: null, status: { status: "no_data", reason: "not_in_contract", asOf } };
  const counted = data.supplied.clients && partners.every((partner) => partner.clients !== null);
  const served = (pick: (clients: BrokerClients) => number): Figure => (counted ? count(partners.reduce((total, partner) => total + pick(partner.clients!), 0)) : missing);
  const accepted = referrals.filter((referral) => referral.attribution === "accepted");
  const funnel = (test: (referral: Referral) => boolean) => (!accepted.length ? count(0) : data.supplied.stage ? count(accepted.filter(test).length) : missing);
  const contracts = accepted.filter(signed);
  const byCurrency = new Map<string, number>();
  for (const referral of contracts) if (referral.contractMonthly) byCurrency.set(referral.contractMonthly.currency, (byCurrency.get(referral.contractMonthly.currency) ?? 0) + referral.contractMonthly.minor);
  const resultStatus: DataStatusView = !contracts.length && (data.supplied.stage || !accepted.length)
    ? { status: "zero", reason: null, asOf }
    : !data.supplied.money || !data.supplied.stage ? { status: "no_data", reason: "not_in_contract", asOf }
    : contracts.some((referral) => !referral.contractMonthly) ? { status: "confirmed", reason: "incomplete", asOf } : { status: "confirmed", reason: null, asOf };
  return {
    brought: count(referrals.length, "no_partner_clients"),
    review: served((clients) => clients.pending + clients.disputed),
    accepted: served((clients) => clients.accepted),
    rejected: count(referrals.filter((referral) => referral.attribution === "rejected").length),
    qualified: funnel((referral) => reached(referral, "qualification")),
    viewings: funnel((referral) => reached(referral, "viewing")),
    offers: funnel((referral) => reached(referral, "offer")),
    negotiations: funnel((referral) => reached(referral, "negotiation")),
    contracts: funnel(signed),
    result: { lines: [...byCurrency].map(([currency, minor]) => ({ currency, minor })), status: resultStatus },
  };
}

/* ------------------------------------------------------------------ */
/* the API of the section                                              */
/* ------------------------------------------------------------------ */
export type Outcome<T> = { ok: true; data: T } | { ok: false; code: string; waiting?: boolean };
export type PartnerInput = { company: string; representative: string; phone: string; email: string; ownerId: string; status: CoopStatus; properties: string[]; terms: string; result: string };
export type PartnerPatch = Partial<Omit<PartnerInput, "company">>;
export type InteractionInput = { kind: string; result: string; nextAction: string; nextDue: number | null };
export type ReferralInput = {
  company: string; businessSegment: string; contactName: string; phone: string; email: string; propertyId: string; needs: string;
  source: string; sourceDetail: string; ownerId: string; firstAction: string; firstActionDue: number | null;
};
/** a registration's answer: a new client with the attribution pending, or a match — the request waits for a decision, nobody is assigned */
export type ReferralAnswer = { referralId: string; attribution: Attribution; clientId: string | null; clientCreated: boolean; matches: string[] };
export type ResolveInput = { status: Exclude<Attribution, "pending">; reason: string; clientId?: string };
export type PartnersApi = {
  create: (input: PartnerInput) => Promise<Outcome<{ id: string }>>;
  update: (id: string, patch: PartnerPatch) => Promise<Outcome<{ id: string }>>;
  interact: (id: string, input: InteractionInput) => Promise<Outcome<{ id: string }>>;
  refer: (id: string, input: ReferralInput) => Promise<Outcome<ReferralAnswer>>;
  resolve: (referralId: string, input: ResolveInput) => Promise<Outcome<{ attribution: Attribution }>>;
};
export type PartnersState = { phase: "loading" } | { phase: "ready"; data: PartnersData } | { phase: "forbidden" } | { phase: "error"; code: string } | { phase: "off" };

const ROUTES = {
  list: "/v1/desk/brokers",
  one: (id: string) => `/v1/desk/brokers/${encodeURIComponent(id)}`,
  interactions: (id: string) => `/v1/desk/brokers/${encodeURIComponent(id)}/interactions`,
  referrals: (id: string) => `/v1/desk/brokers/${encodeURIComponent(id)}/referrals`,
  resolve: (id: string) => `/v1/desk/broker-referrals/${encodeURIComponent(id)}/resolve`,
};
const LABEL = "Риелторы и партнёры";

function outcomeOf<W, T>(answer: DeskAnswer<W>, map: (data: W) => T): Outcome<T> {
  if ("data" in answer) return { ok: true, data: map(answer.data) };
  return { ok: false, code: answer.error, waiting: answer.waiting };
}

/** the working cabinet: the server's routes; after a change the list is read again (a step-up's repeated request reloads too) */
function remoteApi(reload: () => void): PartnersApi {
  const send = async <W, T>(method: "POST" | "PATCH", path: string, body: unknown, map: (data: W) => T): Promise<Outcome<T>> => {
    const answer = await deskRequest<W>(method, path, body, LABEL, (again) => { if ("data" in again) reload(); });
    if ("data" in answer) reload();
    return outcomeOf(answer, map);
  };
  const patchBody = (patch: PartnerPatch) => ({
    ...(patch.representative !== undefined ? { representative: patch.representative } : {}), ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
    ...(patch.email !== undefined ? { email: patch.email } : {}), ...(patch.ownerId !== undefined ? { ownerId: patch.ownerId } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}), ...(patch.properties !== undefined ? { interestedProperties: patch.properties } : {}),
    ...(patch.terms !== undefined ? { terms: patch.terms } : {}), ...(patch.result !== undefined ? { result: patch.result } : {}),
  });
  return {
    create: (input) => send<{ brokerId: string }, { id: string }>("POST", ROUTES.list, { ...patchBody(input), company: input.company }, (data) => ({ id: data.brokerId })),
    update: (id, patch) => send<{ brokerId: string }, { id: string }>("PATCH", ROUTES.one(id), patchBody(patch), (data) => ({ id: data.brokerId })),
    interact: (id, input) => send<{ interactionId: string }, { id: string }>("POST", ROUTES.interactions(id), { kind: input.kind, result: input.result, nextAction: input.nextAction, nextDue: input.nextDue }, (data) => ({ id: data.interactionId })),
    refer: (id, input) => send<{ referralId: string; attributionStatus: string; clientId?: string | null; clientCreated?: boolean; duplicate?: { found: boolean; kinds?: string[] } }, ReferralAnswer>(
      "POST", ROUTES.referrals(id), input,
      (data) => ({ referralId: data.referralId, attribution: oneOf(ATTRIBUTIONS, data.attributionStatus, "pending"), clientId: data.clientId ?? null, clientCreated: data.clientCreated === true, matches: data.duplicate?.kinds ?? [] }),
    ),
    resolve: (referralId, input) => send<{ attributionStatus: string }, { attribution: Attribution }>("POST", ROUTES.resolve(referralId), input, (data) => ({ attribution: oneOf(ATTRIBUTIONS, data.attributionStatus, "pending") })),
  };
}

/* ------------------------------------------------------------------ */
/* the demonstration: the same API on the seed, in this tab only        */
/* ------------------------------------------------------------------ */
let demoRecord: PartnersData | null = null;
let demoSeq = 0;
const digits = (value: string) => value.replace(/\D/g, "").slice(-8);
const len = (value: string, minimum: number) => value.trim().length >= minimum;

/** the matches the server looks for: the same telephone, e-mail or company among the clients (the demonstration reads its own record) */
function demoMatches(ctx: Ctx, input: ReferralInput): { clientId: string; kinds: string[] } | null {
  const phone = digits(input.phone), email = input.email.trim().toLowerCase(), company = input.company.trim().toLowerCase();
  for (const client of ctx.state.clients) {
    const kinds = [phone.length >= 8 && digits(client.phone) === phone ? "phone" : "", email && client.email.toLowerCase() === email ? "email" : "", company && client.company.trim().toLowerCase() === company ? "company" : ""].filter(Boolean);
    if (kinds.length) return { clientId: client.id, kinds };
  }
  return null;
}

function demoApi(ctx: Ctx, bump: () => void): PartnersApi {
  const leader = (id: string) => leadersOf(ctx).some((person) => person.id === id);
  const done = <T,>(data: T): Promise<Outcome<T>> => { bump(); return Promise.resolve({ ok: true, data }); };
  const refuse = (code: string): Promise<Outcome<never>> => Promise.resolve({ ok: false, code });
  const at = () => Date.now();
  return {
    create: (input) => {
      if (!demoRecord) return refuse("off");
      if (!len(input.company, 2)) return refuse("company");
      if (!leader(input.ownerId)) return refuse("responsible");
      const id = `br-demo-${++demoSeq}`;
      demoRecord.partners.unshift({ id, company: input.company.trim(), representative: input.representative.trim() || null, phone: input.phone.trim() || null, email: input.email.trim() || null, ownerId: input.ownerId, status: input.status, properties: input.properties, terms: input.terms.trim() || null, result: input.result.trim() || null, createdAt: at(), updatedAt: at(), clients: null });
      return done({ id });
    },
    update: (id, patch) => {
      const partner = demoRecord?.partners.find((item) => item.id === id);
      if (!partner) return refuse("not_found");
      if (patch.ownerId !== undefined && !leader(patch.ownerId)) return refuse("responsible");
      Object.assign(partner, {
        ...(patch.representative !== undefined ? { representative: patch.representative.trim() || null } : {}), ...(patch.phone !== undefined ? { phone: patch.phone.trim() || null } : {}),
        ...(patch.email !== undefined ? { email: patch.email.trim() || null } : {}), ...(patch.ownerId !== undefined ? { ownerId: patch.ownerId } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}), ...(patch.properties !== undefined ? { properties: patch.properties } : {}),
        ...(patch.terms !== undefined ? { terms: patch.terms.trim() || null } : {}), ...(patch.result !== undefined ? { result: patch.result.trim() || null } : {}), updatedAt: at(),
      });
      return done({ id });
    },
    interact: (id, input) => {
      if (!demoRecord?.partners.some((item) => item.id === id)) return refuse("not_found");
      if (!len(input.result, 2)) return refuse("result_required");
      const interaction = `bi-demo-${++demoSeq}`;
      demoRecord.interactions.unshift({ id: interaction, partnerId: id, staffId: ctx.actor.id, kind: input.kind, result: input.result.trim(), at: at(), nextAction: input.nextAction.trim() || null, nextDue: input.nextAction.trim() ? input.nextDue : null });
      return done({ id: interaction });
    },
    refer: (id, input) => {
      if (!demoRecord?.partners.some((item) => item.id === id)) return refuse("not_found");
      if (!len(input.company, 2)) return refuse("company");
      if (!len(input.businessSegment, 2)) return refuse("business_segment");
      if (!len(input.contactName, 2)) return refuse("contact");
      if (digits(input.phone).length < 8 && !input.email.trim()) return refuse("contact");
      if (!input.propertyId) return refuse("property");
      if (!len(input.needs, 2)) return refuse("needs");
      if (!input.source) return refuse("source");
      if (!leader(input.ownerId)) return refuse("responsible");
      if (!len(input.firstAction, 2)) return refuse("next_action_required");
      if (input.firstActionDue === null || input.firstActionDue < at() - 60_000) return refuse("next_due");
      const match = demoMatches(ctx, input);
      const referralId = `ref-demo-${++demoSeq}`;
      const clientId = match ? null : `demo-new-${demoSeq}`;
      demoRecord.referrals.unshift({
        id: referralId, partnerId: id, clientId, matchedClientId: match?.clientId ?? null, opportunityId: match ? null : `op-${clientId}`, propertyId: input.propertyId,
        company: input.company.trim(), contactName: input.contactName.trim(), phone: input.phone.trim() || null, email: input.email.trim() || null, needs: input.needs.trim(),
        attribution: match ? "disputed" : "pending", attributionReason: match ? "existing_client_match" : null, result: null, source: input.source, stage: match ? null : "prospect", outcome: null,
        contractMonthly: null, financeLink: null, createdBy: ctx.actor.id, createdAt: at(), resolvedBy: null, resolvedAt: null,
      });
      return done({ referralId, attribution: match ? "disputed" : "pending", clientId, clientCreated: !match, matches: match?.kinds ?? [] });
    },
    resolve: (referralId, input) => {
      const referral = demoRecord?.referrals.find((item) => item.id === referralId);
      if (!referral) return refuse("not_found");
      if (!len(input.reason, 2)) return refuse("reason_required");
      const client = input.status === "accepted" ? input.clientId || referral.clientId || referral.matchedClientId : referral.clientId;
      if (input.status === "accepted" && !client) return refuse("client");
      Object.assign(referral, { attribution: input.status, attributionReason: input.reason.trim(), resolvedBy: ctx.actor.id, resolvedAt: at(), ...(input.status === "accepted" ? { clientId: client, matchedClientId: null } : {}) });
      return done({ attribution: input.status });
    },
  };
}

/**
 * The demonstration has no server, so it answers in the server's form: each partner's `clients` counted from its own record by the
 * server's rule (accepted = distinct clients of accepted referrals · pending / disputed = referrals) — the ONLY place the Desk counts it.
 */
const demoClients = (referrals: Referral[], partnerId: string): BrokerClients => {
  const own = referrals.filter((referral) => referral.partnerId === partnerId);
  return {
    accepted: new Set(own.filter((referral) => referral.attribution === "accepted" && referral.clientId).map((referral) => referral.clientId)).size,
    pending: own.filter((referral) => referral.attribution === "pending").length,
    disputed: own.filter((referral) => referral.attribution === "disputed").length,
  };
};
/** the demonstration's scope rule as the server applies it: a manager sees the partners they answer for, administrator and management all */
const seesAll = (ctx: Ctx) => ctx.actor.roles.some((role) => role === "administrator" || role === "management");
function demoView(ctx: Ctx, record: PartnersData): PartnersData {
  const own = seesAll(ctx) ? null : new Set(record.partners.filter((partner) => partner.ownerId === ctx.actor.id).map((partner) => partner.id));
  const mine = (id: string) => own === null || own.has(id);
  const referrals = record.referrals.filter((item) => mine(item.partnerId));
  return {
    ...record,
    partners: record.partners.filter((partner) => mine(partner.id)).map((partner) => ({ ...partner, clients: demoClients(referrals, partner.id) })),
    interactions: record.interactions.filter((item) => mine(item.partnerId)),
    referrals,
    supplied: { ...record.supplied, clients: true },
    asOf: Date.now(),
  };
}

/** the demonstration's record, made once a tab from the seed (null in the production edition: the stub) */
function demoStore(): PartnersData | null {
  if (demoRecord === null) demoRecord = demoPartners(Date.now()) as PartnersData | null;
  return demoRecord;
}

/**
 * The section's data and API: the server in the working cabinet, the seed in the demonstration (nothing in the production edition's demo).
 * Only the server's answer is state; the demonstration's view and the missing right are read during the render — a change of the seed
 * bumps `tick`, and the render reads the record again.
 */
export function usePartners(ctx: Ctx): { state: PartnersState; reload: () => void; api: PartnersApi } {
  const [remote, setRemote] = useState<PartnersState>({ phase: "loading" });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  const allowed = partnersRead(ctx.may);
  useEffect(() => {
    if (!allowed || !serverMode) return;
    let live = true;
    void deskRequest<Wire>("GET", ROUTES.list).then((answer) => {
      if (!live) return;
      if ("data" in answer) setRemote({ phase: "ready", data: fromWire(answer.data, Date.now()) });
      else if (answer.status === 403) setRemote({ phase: "forbidden" });
      else if (answer.status === 404) setRemote({ phase: "off" });
      else setRemote({ phase: "error", code: answer.error });
    });
    return () => { live = false; };
  }, [allowed, tick]);
  const record = !allowed || serverMode ? null : demoStore();
  const state: PartnersState = !allowed ? { phase: "forbidden" } : serverMode ? remote : record ? { phase: "ready", data: demoView(ctx, record) } : { phase: "off" };
  const api = serverMode ? remoteApi(reload) : demoApi(ctx, reload);
  return { state, reload, api };
}
