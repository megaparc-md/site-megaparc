import { linkConversation, opportunitiesOf, registerClient, type DemoClient, type DeskState } from "@/components/visit-planner/store";
import { normalizeSource, sourceEntry } from "@/lib/visits/sources";
import { BASES, CATEGORIES, CURRENCIES, FINANCE_NUMBERS, UNQUALIFIED, VATS, cleanFinance, closeProblem, type Finance, type Opportunity, type Outcome } from "@/components/commercial-desk/lost-deals";
import { can, type DealStage, type StaffRole, type VisitSource } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — ACTIVE LEASING 1.0, the funnel's model (OWNER 10.12.2026; Codex contract docs/ACTIVE_LEASING_API_CONTRACT.md @ bc18fc69,
 * core d2627892). Pure functions, no React, no store writes:
 *
 *  · the nine stages (prospect … contract_review open, contract_signed terminal with outcome won) and the board's lanes — the stages plus
 *    postponed, lost and disqualified (not_target / duplicate);
 *  · the ONE view of an opportunity that the board, the table and the card draw (viewOf) — the card never reads the record itself;
 *  · an older record (an older server, an older demonstration) is read the way migration 0019 backfills it — never an invented value: an
 *    open opportunity without its responsible employee, action or due date enters the clarification queue;
 *  · the demonstration's implementation of every operation over the browser's record: the server's checks in the server's order and with
 *    the server's refusal codes, the same rows as opportunity_actions / opportunity_stage_history, the same journal lines. The working mode
 *    never runs them — funnel-adapter.ts sends the operation to the server, which decides.
 */

export const FUNNEL_OPEN = ["prospect", "initial_contact", "qualification", "presentation", "viewing", "offer", "negotiation", "contract_review"] as const;
export type OpenStage = (typeof FUNNEL_OPEN)[number];
export const SIGNED = "contract_signed" as const;
export const FUNNEL_STAGES = [...FUNNEL_OPEN, SIGNED] as const;
export type FunnelStage = (typeof FUNNEL_STAGES)[number];
/** the board's columns: the nine stages, then the paused and the finished */
export const LANES = [...FUNNEL_STAGES, "postponed", "lost", "disqualified"] as const;
export type Lane = (typeof LANES)[number];
export const DISPOSITIONS = ["next", "stage", "postpone", "close"] as const;
export type Disposition = (typeof DISPOSITIONS)[number];
export const ORIGINS = ["inbound", "outbound", "broker", "legacy"] as const;

const INBOUND = new Set(["site", "assistant", "telegram", "999", "999-call", "phone"]);
/** migration 0019: the stages of the earlier board */
const LEGACY_STAGE: Record<string, OpenStage> = { new: "initial_contact", visit_planned: "viewing", visited: "viewing", offer_sent: "offer", negotiation: "negotiation" };
const MAX_DUE = 730 * 86_400_000;
/** the server's own words for a return action (0019, complete) — server-text.ts translates them */
export const RETURN_TEXT = "Вернуться к отложенным переговорам.";
const PROPERTY = /^[a-z0-9][a-z0-9-]{1,63}$/;
const SOURCE = /^[a-z0-9][a-z0-9_.:-]{0,63}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------------ */
/* the journals (GET /v1/desk/opportunities/:id/history)               */
/* ------------------------------------------------------------------ */
export type ActionStatus = "planned" | "completed" | "rescheduled" | "transferred" | "cancelled";
/** one row of opportunity_actions, as the history answer sends it (the demonstration adds the opportunity it belongs to) */
export type ActionRow = {
  id: string; opportunity_id?: string; action_text: string; due_at: number; assigned_to: string | null; status: ActionStatus; created_by: string | null; created_at: number;
  completed_by: string | null; completed_at: number | null; result: string | null; result_code: string | null; previous_due_at: number | null; reschedule_reason: string | null; superseded_by: string | null;
};
/** one row of opportunity_stage_history */
export type StageRow = { id: number | string; opportunity_id?: string; from_stage: string | null; to_stage: string; changed_by: string | null; changed_at: number; reason: string | null; action_id: string | null };
export type FunnelHistory = { opportunityId: string; actions: ActionRow[]; stages: StageRow[] };
/** the demonstration keeps both journals in its record (DeskState.leasing) */
export type LeasingRows = { v: 1; actions: ActionRow[]; stages: StageRow[] };

export const isOpenStage = (stage: unknown): stage is OpenStage => (FUNNEL_OPEN as readonly string[]).includes(String(stage));
export const isFunnelStage = (stage: unknown): stage is FunnelStage => (FUNNEL_STAGES as readonly string[]).includes(String(stage));
/** the record already carries the Active Leasing fields (the server's opportunityView, or a demonstration row written by this module) */
export const carriesContract = (o: Opportunity) => o.actionVersion !== undefined || o.needsClarification !== undefined;
const live = (o: Pick<Opportunity, "outcome">) => o.outcome === null || o.outcome === "postponed";

/** an opportunity as the contract reads it — an older record is read the way migration 0019 backfills it */
export function normalize(o: Opportunity, client: DemoClient | undefined): Opportunity {
  if (carriesContract(o)) return o;
  const stage = o.outcome === "won" ? SIGNED : LEGACY_STAGE[o.stage] ?? o.stage;
  const source = client?.source ?? null;
  const owner = o.ownerId ?? client?.negotiatorId ?? client?.ownerId ?? null;
  const nextAction = client?.nextAction?.text ?? (o.outcome === "postponed" && o.nextContactAt ? RETURN_TEXT : null);
  const nextDue = client?.nextAction?.dueUtc ?? o.nextContactAt ?? null;
  const reason = !live(o) ? null : !owner ? "responsible_required" : !nextAction ? "next_action_required" : !nextDue ? "next_due_required" : null;
  const active = live(o) && reason === null;
  return {
    ...o, stage, ownerId: owner, originKind: source && INBOUND.has(source) ? "inbound" : "legacy", initialSource: source ?? "legacy", sourceDetail: null, initiatorId: null,
    brokerReferralId: null, businessSegment: null, nextAction, nextDue, currentActionId: active ? `act-backfill-${o.id}` : null, actionVersion: active ? 1 : 0,
    needsClarification: reason !== null, clarificationReason: reason,
  };
}

/* ------------------------------------------------------------------ */
/* the view: what the board, the table and the card draw               */
/* ------------------------------------------------------------------ */
export type FunnelView = {
  id: string; clientId: string; person: string; company: string; masked: boolean;
  propertyId: string; unit: string; area: number | null; category: string; segment: string | null;
  source: string; sourceDetail: string | null; originKind: string | null; initiatorId: string | null; ownerId: string | null;
  stage: string; lane: Lane; outcome: Outcome | null; primaryReason: string | null;
  /** the offered monthly rent — a forecast, never revenue; minor units of ONE currency */
  potential: { minor: number; currency: string } | null;
  nextAction: string | null; nextDue: number | null; overdue: boolean;
  needsClarification: boolean; clarificationReason: string | null;
  closedAt: number | null; nextContactAt: number | null; createdAt: number; updatedAt: number;
  /** the last completed action and its result — the server's lastResult, the demonstration's journal otherwise */
  lastResult: LastResult | null;
  /** the inquiries this opportunity carries (moved in or linked) */
  inquiries: NonNullable<Opportunity["inquiries"]>;
};
export type LastResult = NonNullable<Opportunity["lastResult"]>;

export function laneOf(o: Pick<Opportunity, "outcome" | "stage">): Lane {
  if (o.outcome === null) return isFunnelStage(o.stage) ? o.stage : LEGACY_STAGE[o.stage] ?? "prospect";
  if (o.outcome === "won") return SIGNED;
  if (o.outcome === "postponed") return "postponed";
  return UNQUALIFIED.includes(o.outcome) ? "disqualified" : "lost";
}

const potentialOf = (finance: Finance | null) => (finance?.offeredMonthly !== undefined && finance.offeredMonthly > 0 && finance.currency ? { minor: Math.round(finance.offeredMonthly * 100), currency: finance.currency } : null);

export function viewOf(o: Opportunity, client: DemoClient | undefined, now: number, last: LastResult | null = null): FunnelView {
  const open = live(o) && !o.needsClarification;
  return {
    id: o.id, clientId: o.clientId, person: client?.name ?? "", company: client?.company ?? "", masked: Boolean(client?.masked || client?.minimal),
    propertyId: o.propertyId, unit: o.unit, area: o.area ?? o.finance?.area ?? null, category: o.category, segment: o.businessSegment ?? null,
    source: o.initialSource ?? client?.source ?? "legacy", sourceDetail: o.sourceDetail ?? null, originKind: o.originKind ?? null, initiatorId: o.initiatorId ?? null, ownerId: o.ownerId,
    stage: o.stage, lane: laneOf(o), outcome: o.outcome, primaryReason: o.primaryReason,
    potential: potentialOf(o.finance),
    nextAction: live(o) ? o.nextAction ?? null : null, nextDue: live(o) ? o.nextDue ?? null : null, overdue: open && o.nextDue !== null && o.nextDue !== undefined && o.nextDue < now,
    needsClarification: Boolean(o.needsClarification), clarificationReason: o.clarificationReason ?? null,
    closedAt: o.closedAt, nextContactAt: o.nextContactAt, createdAt: o.createdAt, updatedAt: o.updatedAt,
    lastResult: o.lastResult ?? last, inquiries: o.inquiries ?? [],
  };
}

/** every opportunity of the record as the funnel reads it */
export function funnelRows(state: DeskState, now: number): FunnelView[] {
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  // the demonstration reads the last result from its own journal (the server sends lastResult with the opportunity)
  const last = new Map<string, LastResult>();
  for (const row of state.leasing?.actions ?? []) {
    if (row.status !== "completed" || !row.opportunity_id) continue;
    const seen = last.get(row.opportunity_id);
    if (!seen || (row.completed_at ?? 0) >= (seen.completedAt ?? 0)) last.set(row.opportunity_id, { actionId: row.id, action: row.action_text, result: row.result ?? "", disposition: row.result_code, completedAt: row.completed_at, completedBy: row.completed_by });
  }
  return opportunitiesOf(state).map((o) => { const client = clients.get(o.clientId); return viewOf(normalize(o, client), client, now, last.get(o.id) ?? null); });
}
/** the record (normalized) behind a view — the forms read its version-free fields */
export function opportunityOf(state: DeskState, id: string): Opportunity | null {
  const o = opportunitiesOf(state).find((item) => item.id === id);
  return o ? normalize(o, state.clients.find((client) => client.id === o.clientId)) : null;
}

/* ------------------------------------------------------------------ */
/* the filters (object · employee · source · stage), kept in the address */
/* ------------------------------------------------------------------ */
/** origin is optional: a caller that does not filter by it (22's «Договоры») passes the four others */
export type FunnelFilters = { object: string; owner: string; source: string; stage: string; origin?: string };
export const NO_FUNNEL_FILTERS: FunnelFilters = { object: "", owner: "", source: "", stage: "", origin: "" };
/** the filter's value of a source: its code in the ONE dictionary (src/lib/visits/sources.ts), a value it does not know as stored — on both sides, so a
 *  linked older value (?source=telegram) finds the rows its code stands for */
export const sourceKey = (raw: string) => normalizeSource(raw) ?? raw;
/** origin: a record without one counts as «inbound» — the server reads it so (COALESCE(o.origin_kind, 'inbound'), leasing-analytics.ts); 0019 wrote «legacy» explicitly */
export const filterRows = (rows: FunnelView[], f: FunnelFilters) => rows.filter((row) =>
  (!f.object || row.propertyId === f.object) && (!f.owner || row.ownerId === f.owner) && (!f.source || sourceKey(row.source) === sourceKey(f.source)) && (!f.stage || row.lane === f.stage) && (!f.origin || (row.originKind ?? "inbound") === f.origin));
/** the employees who may answer for an opportunity: active, administrator or manager (the server's staff(…, true)) */
export const leadersOf = (state: DeskState) => state.staff.filter((person) => person.active && person.roles.some((role) => role === "administrator" || role === "manager"));

/* ------------------------------------------------------------------ */
/* the inputs of the operations (the server's bodies)                  */
/* ------------------------------------------------------------------ */
export type CompleteInput = {
  disposition: string; actionResult: string;
  nextAction?: string; nextDue?: number | null; nextStage?: string; stageReason?: string;
  reason?: string; returnAt?: number | null;
  outcome?: string; primaryReason?: string | null; secondaryReasons?: string[]; reasonBasis?: "client" | "manager" | null; note?: string; finance?: Finance | null; closedAt?: number;
};
export type CompleteAnswer = { ok: true; opportunityId: string; completedActionId: string; disposition: string; stage: string; outcome: string | null; nextAction: { id: string; text: string; dueAt: number; assignedTo: string | null } | null };
export type RescheduleInput = { dueAt: number | null; reason: string };
export type AssignInput = { ownerId: string; reason: string };
export type ActivateInput = { ownerId: string; stage: string; nextAction: string; nextDue: number | null; reason?: string };
export type ProspectInput = {
  company: string; businessSegment: string; contactName: string; phone: string; email: string; propertyId: string; needs: string; source: string; sourceDetail?: string;
  initiatorId: string; ownerId: string; firstAction: string; firstActionDue: number | null; duplicateDecision?: "apart"; duplicateReason?: string;
};
export type ProspectAnswer = { ok: true; clientId: string; opportunityId: string; stage: "prospect"; ownerId: string; initiatorId: string; initialSource: string; duplicateReview: boolean };
/** POST /v1/desk/clients/:id/opportunities — another property or block of a known client */
export type AddInput = {
  propertyId: string; unit?: string; category?: string; area?: number | null; ownerId: string; stage?: string; nextAction: string; nextDue: number | null;
  originKind?: string; initialSource?: string; sourceDetail?: string;
};
export type AddAnswer = { ok: true; opportunityId: string; clientId: string; stage: string; ownerId: string; nextAction: { id: string; text: string; dueAt: number } };
/** PATCH /v1/desk/opportunities/:id — what the contract still lets an edit change (never the stage) */
export type EditInput = { unit?: string; category?: string; area?: number | null; finance?: Finance | null };

/**
 * the source an add offers first (86, owner of the dictionary, 10.12): the card's first opportunity (none yet, closed ones included) — the
 * client's own code, never a partner's (a broker's attribution is the referral registration's), otherwise none; every later one — «repeat»
 * (the first channel never gets an opportunity it did not bring); the employee changes it when a channel brought the new interest
 */
export function sourceOfClient(state: DeskState, client: Pick<DemoClient, "id" | "source">): string {
  if (opportunitiesOf(state).some((item) => item.clientId === client.id)) return "repeat";
  const code = normalizeSource(client.source ?? "");
  return code && sourceEntry(code)?.origin !== "broker" ? code : "";
}
/** what an add sends for the chosen code: the code and the dictionary's origin; nothing when none was chosen — the server then records «desk» («Источник не указан») */
export function originOfCode(code: string): { originKind?: string; initialSource?: string } {
  const entry = code ? sourceEntry(code) : null;
  return entry && entry.origin !== "broker" ? { originKind: entry.origin, initialSource: entry.code } : {};
}

/* ------------------------------------------------------------------ */
/* possible duplicates in the working set (a hint; the server decides)  */
/* ------------------------------------------------------------------ */
const digits = (phone: string) => phone.replace(/\D/g, "");
const companyKey = (company: string) => company.trim().toLowerCase();
export type Match = { client: DemoClient; kinds: ("phone" | "email" | "company")[] };
export function matchesOf(state: DeskState, input: { phone: string; email: string; company: string }): Match[] {
  const phone = digits(input.phone), email = input.email.trim().toLowerCase(), company = companyKey(input.company);
  const out: Match[] = [];
  for (const client of state.clients) {
    const kinds: Match["kinds"] = [];
    if (phone.length >= 8 && digits(client.phone).length >= 8 && digits(client.phone).slice(-8) === phone.slice(-8)) kinds.push("phone");
    if (email && client.email.trim().toLowerCase() === email) kinds.push("email");
    if (company.length >= 2 && companyKey(client.company) === company) kinds.push("company");
    if (kinds.length) out.push({ client, kinds });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* the demonstration: the server's operations over the browser's record */
/* ------------------------------------------------------------------ */
type Actor = { id: string; roles: readonly StaffRole[] };
export type DemoAnswer<T> = { ok: true; state: DeskState; data: T } | { ok: false; error: string; details?: Record<string, unknown> };
const no = (error: string): { ok: false; error: string } => ({ ok: false, error });
const clone = (state: DeskState): DeskState => JSON.parse(JSON.stringify(state));
let counter = 0;
const token = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const clean = (value: unknown, max: number) => (typeof value === "string" || typeof value === "number" ? String(value) : "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const dueOk = (value: unknown, now: number) => { const due = Number(value); return value !== null && value !== undefined && Number.isSafeInteger(due) && due >= now - 60_000 && due <= now + MAX_DUE; };
const leads = (state: DeskState, id: string, leader: boolean) => { const person = state.staff.find((item) => item.id === id); return Boolean(person && person.active && person.roles.length && (!leader || person.roles.some((role) => role === "administrator" || role === "manager"))); };
const findOpportunity = (state: DeskState, id: string) => (state.opportunities ?? []).find((item) => item.id === id);
const journal = (state: DeskState, at: number, actor: string, clientId: string, text: string) => { state.events.push({ id: token("e"), at, actor, clientId, visitId: null, kind: "stage", text, internal: true }); };
const planned = (p: { id: string; opportunity: string; text: string; due: number; owner: string | null; by: string | null; at: number; previous?: number | null; reason?: string | null }): ActionRow => ({
  id: p.id, opportunity_id: p.opportunity, action_text: p.text, due_at: p.due, assigned_to: p.owner, status: "planned", created_by: p.by, created_at: p.at,
  completed_by: null, completed_at: null, result: null, result_code: null, previous_due_at: p.previous ?? null, reschedule_reason: p.reason ?? null, superseded_by: null,
});
const stageRow = (opportunity: string, from: string | null, to: string, by: string | null, at: number, reason: string | null, action: string | null): StageRow => ({ id: token("sh"), opportunity_id: opportunity, from_stage: from, to_stage: to, changed_by: by, changed_at: at, reason, action_id: action });

/**
 * the demonstration's record as the contract keeps it: every opportunity carries the Active Leasing fields and the journals exist — an older
 * row is migrated as 0019 does (a backfilled planned action for a complete open row, the clarification queue otherwise, a stage row)
 */
export function ensureLeasing(state: DeskState): LeasingRows {
  const list = opportunitiesOf(state); // before the journals exist: an older record still derives its cards' rows as 0019 did
  const rows = (state.leasing ??= { v: 1, actions: [], stages: [] });
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  state.opportunities = list.map((o) => {
    if (carriesContract(o)) return o;
    const n = normalize(o, clients.get(o.clientId));
    if (n.currentActionId && n.nextAction && n.nextDue) rows.actions.push(planned({ id: n.currentActionId, opportunity: n.id, text: n.nextAction, due: n.nextDue, owner: n.ownerId, by: n.ownerId, at: n.updatedAt }));
    rows.stages.push(stageRow(n.id, null, n.stage, null, n.createdAt, "migration_0019", null));
    return n;
  });
  return rows;
}

/** the server's primaryCard: the client card follows its opportunity (responsible, next action and due; the stage on the card's own property) */
const CARD_STAGE = (stage: string) => (stage === SIGNED ? "won" : stage === "prospect" || stage === "initial_contact" ? "new" : stage === "viewing" ? "visit_planned" : stage === "offer" ? "offer_sent" : stage === "contract_review" ? "negotiation" : stage);
function primaryCard(state: DeskState, o: Opportunity, owner: string | null, action: string | null, due: number | null, stage: string, at: number) {
  const client = state.clients.find((item) => item.id === o.clientId);
  if (!client) return;
  if (owner) { client.ownerId = owner; client.negotiatorId = owner; }
  client.nextAction = action && due ? { text: action, dueUtc: due } : null;
  if ((client.propertyId || "moscova-20") === o.propertyId) client.stage = CARD_STAGE(stage) as DealStage;
  client.updatedAt = at;
}

/** POST /opportunities/:id/complete — result + exactly one disposition, in the server's order of checks */
export function demoComplete(current: DeskState, id: string, input: CompleteInput, actor: Actor, now: number): DemoAnswer<CompleteAnswer> {
  const disposition = String(input.disposition ?? "");
  if (!(DISPOSITIONS as readonly string[]).includes(disposition)) return no("disposition");
  if (!can(actor.roles, disposition === "close" ? "deal.close" : "offer.send")) return no("forbidden");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const o = findOpportunity(state, id);
  if (!o) return no("not_found");
  if (o.needsClarification) return no("clarification_required");
  if (!o.ownerId || !o.currentActionId || !o.nextAction || !o.nextDue) return no("invalid_active_opportunity");
  const result = clean(input.actionResult, 1600);
  if (result.length < 2) return no("result_required");
  let nextAction: string | null = null, nextDue: number | null = null, nextStage = o.stage, outcome: Outcome | null = null, nextContact: number | null = null, reason: string | null = null;
  if (disposition === "next" || disposition === "stage") {
    nextAction = clean(input.nextAction, 300);
    if (nextAction.length < 2) return no("next_action_required");
    if (!dueOk(input.nextDue, now)) return no("next_due");
    nextDue = Number(input.nextDue);
    if (disposition === "stage") { if (!isOpenStage(input.nextStage)) return no("stage"); nextStage = String(input.nextStage); }
  } else if (disposition === "postpone") {
    reason = clean(input.reason, 600);
    if (reason.length < 2) return no("reason_required");
    if (!dueOk(input.returnAt, now)) return no("return_at");
    nextContact = Number(input.returnAt);
    nextAction = clean(input.nextAction, 300) || RETURN_TEXT;
    nextDue = nextContact;
    outcome = "postponed";
  } else {
    if (input.outcome === "postponed") return no("use_postpone");
    const problem = closeProblem({ outcome: String(input.outcome ?? ""), primaryReason: input.primaryReason, secondaryReasons: input.secondaryReasons, reasonBasis: input.reasonBasis, note: input.note, finance: input.finance, closedAt: input.closedAt }, now, o.createdAt);
    if (problem) return no(problem);
    outcome = input.outcome as Outcome;
    if (outcome !== "won") { reason = clean(input.reason ?? input.note, 1000); if (reason.length < 2) return no("reason_required"); }
    nextStage = outcome === "won" ? SIGNED : o.stage;
  }
  // the batch's guard: the opportunity still live and its planned action still the current one
  const old = rows.actions.find((row) => row.id === o.currentActionId && row.status === "planned");
  if (!live(o) || !old) return no("state");
  Object.assign(old, { status: "completed", completed_by: actor.id, completed_at: now, result, result_code: disposition });
  let nextId: string | null = null;
  if (nextAction !== null && nextDue !== null) { nextId = token("act"); rows.actions.push(planned({ id: nextId, opportunity: o.id, text: nextAction, due: nextDue, owner: o.ownerId, by: actor.id, at: now })); }
  const fromStage = o.stage;
  if (nextStage !== fromStage) rows.stages.push(stageRow(o.id, fromStage, nextStage, actor.id, now, clean(input.stageReason, 600) || result, old.id));
  if (disposition === "close" && outcome) {
    const primary = input.primaryReason || null;
    const given = Number(input.closedAt);
    if (live(o)) o.lostStage = o.stage;
    Object.assign(o, {
      stage: nextStage, outcome, primaryReason: primary, secondaryReasons: [...new Set(input.secondaryReasons ?? [])].filter((code) => code !== primary),
      reasonBasis: input.reasonBasis === "client" || input.reasonBasis === "manager" ? input.reasonBasis : null, note: clean(input.note, 1000) || reason || "",
      closedAt: Number.isSafeInteger(given) && given > Date.UTC(2026, 0, 1) && given <= now + 60_000 ? given : now, closedBy: actor.id,
      nextContactAt: null, nextAction: null, nextDue: null, currentActionId: null, actionVersion: (o.actionVersion ?? 0) + 1, updatedAt: now,
    });
    const finance = cleanFinance(input.finance);
    if (finance) o.finance = { ...(o.finance ?? {}), ...finance };
    primaryCard(state, o, o.ownerId, null, null, nextStage, now);
    journal(state, now, actor.id, o.clientId, `Действие завершено; результат переговоров: ${outcome}.`);
  } else {
    Object.assign(o, { stage: nextStage, outcome, nextContactAt: nextContact, nextAction, nextDue, currentActionId: nextId, actionVersion: (o.actionVersion ?? 0) + 1, updatedAt: now });
    primaryCard(state, o, o.ownerId, nextAction, nextDue, nextStage, now);
    journal(state, now, actor.id, o.clientId, disposition === "postpone" ? "Действие завершено; переговоры отложены с датой возврата." : nextStage !== fromStage ? `Действие завершено; этап ${fromStage} → ${nextStage}; следующее действие назначено.` : "Действие завершено; следующее действие назначено.");
  }
  return { ok: true, state, data: { ok: true, opportunityId: o.id, completedActionId: old.id, disposition, stage: nextStage, outcome, nextAction: nextId && nextAction && nextDue ? { id: nextId, text: nextAction, dueAt: nextDue, assignedTo: o.ownerId } : null } };
}

const active = (o: Opportunity) => !o.needsClarification && Boolean(o.ownerId && o.currentActionId && o.nextAction && o.nextDue) && live(o);

/** POST /opportunities/:id/reschedule — the earlier due date is kept on the replacement row */
export function demoReschedule(current: DeskState, id: string, input: RescheduleInput, actor: Actor, now: number): DemoAnswer<{ ok: true; opportunityId: string; actionId: string; previousDueAt: number; dueAt: number; reason: string }> {
  if (!can(actor.roles, "offer.send")) return no("forbidden");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const o = findOpportunity(state, id);
  if (!o) return no("not_found");
  if (!active(o)) return no("state");
  if (!dueOk(input.dueAt, now)) return no("next_due");
  const due = Number(input.dueAt), reason = clean(input.reason, 600);
  if (reason.length < 2) return no("reason_required");
  if (due === o.nextDue) return no("same_due");
  const old = rows.actions.find((row) => row.id === o.currentActionId && row.status === "planned");
  if (!old) return no("state");
  const next = token("act"), previous = o.nextDue as number;
  Object.assign(old, { status: "rescheduled", completed_by: actor.id, completed_at: now, result: reason, result_code: "rescheduled", superseded_by: next });
  rows.actions.push(planned({ id: next, opportunity: o.id, text: o.nextAction as string, due, owner: o.ownerId, by: actor.id, at: now, previous, reason }));
  Object.assign(o, { nextDue: due, currentActionId: next, actionVersion: (o.actionVersion ?? 0) + 1, updatedAt: now });
  primaryCard(state, o, o.ownerId, o.nextAction ?? null, due, o.stage, now);
  journal(state, now, actor.id, o.clientId, "Срок следующего действия перенесён; предыдущий срок сохранён.");
  return { ok: true, state, data: { ok: true, opportunityId: o.id, actionId: next, previousDueAt: previous, dueAt: due, reason } };
}

/** POST /opportunities/:id/assign — the opportunity and its planned action move together */
export function demoAssign(current: DeskState, id: string, input: AssignInput, actor: Actor, now: number): DemoAnswer<{ ok: true; opportunityId: string; ownerId: string; actionId: string }> {
  if (!can(actor.roles, "client.transfer")) return no("forbidden");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const o = findOpportunity(state, id);
  if (!o) return no("not_found");
  if (!active(o)) return no("state");
  const owner = clean(input.ownerId, 64), reason = clean(input.reason, 600);
  if (owner.length < 2) return no("responsible");
  if (reason.length < 2) return no("reason_required");
  if (owner === o.ownerId) return no("same_responsible");
  if (!leads(state, owner, true)) return no("responsible");
  const old = rows.actions.find((row) => row.id === o.currentActionId && row.status === "planned");
  if (!old) return no("state");
  const next = token("act");
  Object.assign(old, { status: "transferred", completed_by: actor.id, completed_at: now, result: reason, result_code: "transferred", superseded_by: next });
  rows.actions.push(planned({ id: next, opportunity: o.id, text: o.nextAction as string, due: o.nextDue as number, owner, by: actor.id, at: now }));
  Object.assign(o, { ownerId: owner, currentActionId: next, actionVersion: (o.actionVersion ?? 0) + 1, updatedAt: now });
  primaryCard(state, o, owner, o.nextAction ?? null, o.nextDue ?? null, o.stage, now);
  journal(state, now, actor.id, o.clientId, "Ответственный за коммерческую возможность изменён.");
  return { ok: true, state, data: { ok: true, opportunityId: o.id, ownerId: owner, actionId: next } };
}

/** POST /opportunities/:id/clarify (a quarantined record) and POST /opportunities/:id/reopen (a finished one): the full active state at once */
function activate(kind: "clarify" | "reopen", current: DeskState, id: string, input: ActivateInput, actor: Actor, now: number): DemoAnswer<{ ok: true; opportunityId: string; stage: string; ownerId: string; nextAction: { id: string; text: string; dueAt: number } }> {
  if (!can(actor.roles, kind === "reopen" ? "deal.close" : "offer.send")) return no("forbidden");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const o = findOpportunity(state, id);
  if (!o) return no("not_found");
  if (kind === "clarify" ? !o.needsClarification || !live(o) : live(o)) return no("state");
  const owner = clean(input.ownerId, 64);
  if (owner.length < 2) return no("responsible");
  const stage = kind === "reopen" ? String(input.stage || o.stage) : String(input.stage ?? "");
  if (!isOpenStage(stage)) return no("stage");
  const reason = clean(input.reason, 600);
  if (kind === "reopen" && reason.length < 2) return no("reason_required");
  const nextAction = clean(input.nextAction, 300);
  if (nextAction.length < 2) return no("next_action_required");
  if (!dueOk(input.nextDue, now)) return no("next_due");
  const nextDue = Number(input.nextDue);
  if (!leads(state, owner, true)) return no("responsible");
  if (kind === "reopen" && (state.opportunities ?? []).some((row) => row.id !== o.id && row.clientId === o.clientId && row.propertyId === o.propertyId && row.unit === o.unit && live(row))) return no("exists");
  const next = token("act");
  for (const row of rows.actions) if (row.opportunity_id === o.id && row.status === "planned") Object.assign(row, { status: "cancelled", completed_by: actor.id, completed_at: now, result: reason, result_code: "reopen_reset" });
  rows.actions.push(planned({ id: next, opportunity: o.id, text: nextAction, due: nextDue, owner, by: actor.id, at: now }));
  rows.stages.push(stageRow(o.id, o.stage, stage, actor.id, now, reason || null, next));
  if (kind === "reopen") Object.assign(o, { outcome: null, primaryReason: null, secondaryReasons: [], reasonBasis: null, note: "", reopenedAt: now, reopenCount: o.reopenCount + 1, closedAt: null, closedBy: null });
  else Object.assign(o, { outcome: null });
  Object.assign(o, { stage, ownerId: owner, nextContactAt: null, nextAction, nextDue, currentActionId: next, actionVersion: (o.actionVersion ?? 0) + 1, needsClarification: false, clarificationReason: null, updatedAt: now });
  primaryCard(state, o, owner, nextAction, nextDue, stage, now);
  journal(state, now, actor.id, o.clientId, kind === "reopen" ? "Коммерческая возможность повторно открыта; следующее действие назначено." : "Неполная историческая запись уточнена; обязательные поля заполнены.");
  return { ok: true, state, data: { ok: true, opportunityId: o.id, stage, ownerId: owner, nextAction: { id: next, text: nextAction, dueAt: nextDue } } };
}
export const demoClarify = (current: DeskState, id: string, input: ActivateInput, actor: Actor, now: number) => activate("clarify", current, id, input, actor, now);
export const demoReopen = (current: DeskState, id: string, input: ActivateInput, actor: Actor, now: number) => activate("reopen", current, id, input, actor, now);

/** POST /v1/desk/leasing/prospects — a self-sourced tenant: the client and its opportunity at «prospect», source / initiator / owner apart */
export function demoProspect(current: DeskState, input: ProspectInput, actor: Actor, now: number): DemoAnswer<ProspectAnswer> {
  if (!can(actor.roles, "offer.send")) return no("forbidden");
  const company = clean(input.company, 160), segment = clean(input.businessSegment, 100), contact = clean(input.contactName, 120);
  if (company.length < 2) return no("company");
  if (segment.length < 2) return no("business_segment");
  if (contact.length < 2) return no("contact");
  const phoneText = clean(input.phone, 40), phone = digits(phoneText).length >= 8 ? phoneText : "";
  const email = clean(input.email, 160);
  if (email && !EMAIL.test(email)) return no("email");
  if (!phone && !email) return no("contact");
  const property = clean(input.propertyId, 64);
  if (!PROPERTY.test(property)) return no("property");
  const needs = clean(input.needs, 1200);
  if (needs.length < 2) return no("needs");
  const source = clean(input.source, 64).toLowerCase();
  if (!SOURCE.test(source)) return no("source");
  const initiator = clean(input.initiatorId, 64);
  if (initiator.length < 2) return no("initiator");
  const owner = clean(input.ownerId, 64);
  if (owner.length < 2) return no("responsible");
  const action = clean(input.firstAction, 300);
  if (action.length < 2) return no("next_action_required");
  if (!dueOk(input.firstActionDue, now)) return no("next_due");
  const due = Number(input.firstActionDue);
  if (!leads(current, initiator, false) || !leads(current, owner, true)) return no("responsible");
  const matches = matchesOf(current, { phone, email, company });
  if (matches.some((match) => match.kinds.some((kind) => kind === "phone" || kind === "email"))) return no("duplicate_client");
  if (matches.length && input.duplicateDecision !== "apart") return no("duplicate_review");
  if (matches.length && !clean(input.duplicateReason, 600)) return no("duplicate_reason");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const clientId = token("c"), opportunityId = `op-${clientId}`, actionId = `act-init-op-${clientId}`;
  state.clients.push({
    id: clientId, name: contact, company, phone, email, locale: "ru", propertyId: property, source: "outbound" as VisitSource, stage: "new", ownerId: owner, negotiatorId: owner,
    needs, nextAction: { text: action, dueUtc: due }, createdAt: now, lostReason: "", links: [], duplicateOf: null, updatedAt: now,
  });
  (state.opportunities ??= []).push({
    id: opportunityId, clientId, propertyId: property, unit: "", category: "", area: null, stage: "prospect", outcome: null, primaryReason: null, secondaryReasons: [], reasonBasis: null, note: "",
    finance: null, ownerId: owner, lostStage: null, closedAt: null, closedBy: null, reopenedAt: null, reopenCount: 0, nextContactAt: null, createdAt: now, updatedAt: now,
    businessSegment: segment, originKind: "outbound", initialSource: source, sourceDetail: clean(input.sourceDetail, 300) || null, initiatorId: initiator, brokerReferralId: null,
    nextAction: action, nextDue: due, currentActionId: actionId, actionVersion: 1, needsClarification: false, clarificationReason: null,
  });
  rows.actions.push(planned({ id: actionId, opportunity: opportunityId, text: action, due, owner, by: owner, at: now }));
  rows.stages.push(stageRow(opportunityId, null, "prospect", owner, now, "outbound_prospect", actionId));
  journal(state, now, actor.id, clientId, "Потенциальный арендатор найден сотрудником; первое действие назначено.");
  return { ok: true, state, data: { ok: true, clientId, opportunityId, stage: "prospect", ownerId: owner, initiatorId: initiator, initialSource: source, duplicateReview: matches.length > 0 } };
}

/**
 * POST /v1/desk/clients/:id/opportunities — another property or block of a card's client: never without its responsible employee, first action
 * and due date (core createAdditionalOpportunity: the same checks in the same order; a live twin of the same client, property and block is the
 * batch's guard → «state»)
 */
export function demoAdd(current: DeskState, clientId: string, input: AddInput, actor: Actor, now: number): DemoAnswer<AddAnswer> {
  if (!can(actor.roles, "offer.send")) return no("forbidden");
  const client = current.clients.find((item) => item.id === clientId);
  if (!client) return no("not_found");
  if (client.masked || client.minimal) return no("scope");
  const property = clean(input.propertyId, 64);
  if (!PROPERTY.test(property)) return no("property");
  const stage = String(input.stage ?? "prospect");
  if (!isOpenStage(stage)) return no("stage");
  const owner = clean(input.ownerId, 64);
  if (owner.length < 2) return no("responsible");
  const unit = clean(input.unit, 40);
  const category = input.category === undefined || input.category === null || input.category === "" ? "" : String(input.category);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return no("category");
  const area = input.area === undefined || input.area === null ? null : Number(input.area);
  if (area !== null && (!Number.isFinite(area) || area <= 0 || area > 1e6)) return no("area");
  const origin = String(input.originKind ?? "legacy");
  if (!(ORIGINS as readonly string[]).includes(origin)) return no("origin");
  const source = clean(input.initialSource ?? "desk", 64).toLowerCase();
  if (!SOURCE.test(source)) return no("source");
  const action = clean(input.nextAction, 300);
  if (action.length < 2) return no("next_action_required");
  if (!dueOk(input.nextDue, now)) return no("next_due");
  const due = Number(input.nextDue);
  if (!leads(current, owner, true)) return no("responsible");
  // the batch's guard: the card live, the employee still leads, no live opportunity of the same client, property and block
  if ((current.opportunities ?? []).some((row) => row.clientId === clientId && row.propertyId === property && (row.unit || "") === unit && live(row))) return no("state");
  const state = clone(current);
  const rows = ensureLeasing(state);
  const id = token("op"), actionId = token("act");
  const o: Opportunity = {
    id, clientId, propertyId: property, unit, category, area, stage, outcome: null, primaryReason: null, secondaryReasons: [], reasonBasis: null, note: "",
    finance: null, ownerId: owner, lostStage: null, closedAt: null, closedBy: null, reopenedAt: null, reopenCount: 0, nextContactAt: null, createdAt: now, updatedAt: now,
    businessSegment: null, originKind: origin, initialSource: source, sourceDetail: clean(input.sourceDetail, 300) || null, initiatorId: actor.id, brokerReferralId: null,
    nextAction: action, nextDue: due, currentActionId: actionId, actionVersion: 1, needsClarification: false, clarificationReason: null,
  };
  (state.opportunities ??= []).push(o);
  // 0019 opportunity_initial_action: the planned action and the opening stage row, by the initiator
  rows.actions.push(planned({ id: actionId, opportunity: id, text: action, due, owner, by: actor.id, at: now }));
  rows.stages.push(stageRow(id, null, stage, actor.id, now, "created", actionId));
  primaryCard(state, o, owner, action, due, stage, now);
  journal(state, now, actor.id, clientId, "Новая коммерческая возможность; ответственное лицо и первое действие назначены.");
  return { ok: true, state, data: { ok: true, opportunityId: id, clientId, stage, ownerId: owner, nextAction: { id: actionId, text: action, dueAt: due } } };
}

/** the core's financeOf: every figure finite, 0 … 1e9, two decimals; a known currency, VAT and basis; false = the server's 422 «finance» */
function financeOf(input: unknown): Finance | null | false {
  if (input === undefined || input === null || input === "") return null;
  if (typeof input !== "object" || Array.isArray(input)) return false;
  const raw = input as Record<string, unknown>;
  const out: Finance = {};
  for (const key of FINANCE_NUMBERS) {
    if (raw[key] === undefined || raw[key] === null || raw[key] === "") continue;
    const value = Number(raw[key]);
    if (!Number.isFinite(value) || value < 0 || value > 1e9) return false;
    out[key] = Math.round(value * 100) / 100;
  }
  if (raw.currency !== undefined) { if (!(CURRENCIES as readonly string[]).includes(String(raw.currency))) return false; out.currency = String(raw.currency); }
  if (raw.vat !== undefined) { if (!(VATS as readonly string[]).includes(String(raw.vat))) return false; out.vat = String(raw.vat); }
  if (raw.basis !== undefined) { if (!(BASES as readonly string[]).includes(String(raw.basis))) return false; out.basis = String(raw.basis); }
  const competitor = clean(raw.competitor, 300);
  if (competitor) out.competitor = competitor;
  return Object.keys(out).length ? out : null;
}

/** PATCH /v1/desk/opportunities/:id — the descriptive fields and the forecast only; the stage moves only through an action's completion */
export function demoEdit(current: DeskState, id: string, input: EditInput & { stage?: unknown }, actor: Actor, now: number): DemoAnswer<{ ok: true }> {
  const o = findOpportunity(current, id);
  if (!o) return no("not_found");
  const client = current.clients.find((item) => item.id === o.clientId);
  if (!client) return no("not_found");
  if (!can(actor.roles, "offer.send")) return no("forbidden");
  if (client.masked || client.minimal) return no("scope");
  if (input.stage !== undefined) return no("use_action_completion");
  const patch: Partial<Opportunity> = {};
  if (input.unit !== undefined) patch.unit = clean(input.unit, 40);
  if (input.category !== undefined) { const category = input.category === null || input.category === "" ? "" : String(input.category); if (category && !(CATEGORIES as readonly string[]).includes(category)) return no("category"); patch.category = category; }
  if (input.area !== undefined) { const area = input.area === null ? null : Number(input.area); if (area !== null && (!Number.isFinite(area) || area <= 0 || area > 1e6)) return no("area"); patch.area = area; }
  if (input.finance !== undefined) { const finance = financeOf(input.finance); if (finance === false) return no("finance"); patch.finance = finance; }
  if (!Object.keys(patch).length) return no("nothing");
  // the partial UNIQUE index of 0011: a block changed onto a live twin
  const unit = patch.unit ?? o.unit;
  if (live(o) && patch.unit !== undefined && (current.opportunities ?? []).some((row) => row.id !== o.id && row.clientId === o.clientId && row.propertyId === o.propertyId && (row.unit || "") === unit && live(row))) return no("exists");
  const state = clone(current);
  ensureLeasing(state);
  const target = findOpportunity(state, id) as Opportunity;
  Object.assign(target, patch, { updatedAt: now });
  journal(state, now, actor.id, o.clientId, `Коммерческая возможность изменена · ${o.propertyId}${unit ? ` · ${unit}` : ""}.`);
  return { ok: true, state, data: { ok: true } };
}

/** a journal row without the demonstration's own column (the server's rows carry none) */
const withoutColumn = <T extends { opportunity_id?: string }>(row: T): T => { const copy = { ...row }; delete copy.opportunity_id; return copy; };
/** GET /opportunities/:id/history — the journals of one opportunity, oldest first, without the demonstration's own column */
export function demoHistory(current: DeskState, id: string): FunnelHistory | null {
  const state = clone(current);
  const rows = ensureLeasing(state);
  if (!findOpportunity(state, id)) return null;
  return {
    opportunityId: id,
    actions: rows.actions.filter((row) => row.opportunity_id === id).sort((a, b) => a.created_at - b.created_at).map(withoutColumn),
    stages: rows.stages.filter((row) => row.opportunity_id === id).sort((a, b) => a.changed_at - b.changed_at).map(withoutColumn),
  };
}

/* ------------------------------------------------------------------ */
/* an inquiry → the commercial funnel                                   */
/* ------------------------------------------------------------------ */
/**
 * OWNER «INQUIRY TO ACTIVE LEASING» (RM 10.12.2026; the server's inquiryToFunnel @ 34be8d75, migration 0021): not every inquiry is an
 * opportunity — a dialogue, a viewing request or a card enters the funnel only when an employee moves it there with the inquiry's result,
 * the stage, the responsible employee, the next action and its due date (unknown money is never required). A live opportunity of the
 * client for the same property answers «in_funnel» and the form links the inquiry to it; another property is a new opportunity in the
 * same card. The dialogue is never closed, a viewing request stays requested, Telegram writes nothing here.
 */
export const INQUIRY_STAGES = FUNNEL_OPEN.filter((stage) => stage !== "prospect");
export type InquiryKind = "conversation" | "visit" | "client";
export type InquiryChannel = "site" | "telegram" | "999" | "visit" | "call" | "other";
/** the completed action that carries the inquiry's result — the server's sentence per channel (the cabinet translates it: funnel-text saidWords) */
export const HANDLED_TEXT: Record<InquiryChannel, string> = {
  site: "Обработка обращения с сайта.", telegram: "Обработка обращения в Telegram.", "999": "Обработка обращения с 999.md.",
  visit: "Обработка заявки на просмотр.", call: "Обработка звонка.", other: "Обработка обращения.",
};
const CALL_SOURCES = new Set(["phone", "999-call", "calls"]);
const SITE_SOURCES = new Set(["site", "assistant", "tour", "terms"]);
/** the channel of a card's own inquiry by its source (the server's cardChannel) */
export const cardChannel = (source: string | null | undefined): InquiryChannel =>
  CALL_SOURCES.has(source ?? "") ? "call" : source === "999" ? "999" : SITE_SOURCES.has(source ?? "") ? "site" : source === "telegram" ? "telegram" : "other";

/** what the form knows of an inquiry before it is moved: its card (when one), channel, property, source and the contacts the visitor gave */
export type InquirySubject = {
  kind: InquiryKind; refId: string; channel: InquiryChannel; clientId: string | null; propertyId: string; source: string;
  contact: { name: string; phone: string; email: string } | null; locale: DemoClient["locale"];
};
export function inquirySubject(state: DeskState, kind: InquiryKind, refId: string): InquirySubject | null {
  if (kind === "conversation") {
    const talk = state.conversations.find((item) => item.id === refId);
    if (!talk) return null;
    const card = talk.clientId ? state.clients.find((item) => item.id === talk.clientId) : undefined;
    return {
      kind, refId, channel: talk.channel === "999" ? "999" : talk.channel === "telegram" ? "telegram" : "site", clientId: card?.id ?? null,
      propertyId: talk.propertyId || "moscova-20", source: talk.channel === "999" ? "999" : talk.channel === "telegram" ? "telegram" : "site",
      contact: talk.contact && !talk.contact.masked ? { name: talk.contact.name, phone: talk.contact.phone, email: talk.contact.email } : null, locale: talk.locale,
    };
  }
  if (kind === "visit") {
    const visit = state.visits.find((item) => item.id === refId);
    const card = visit ? state.clients.find((item) => item.id === visit.clientId) : undefined;
    if (!visit || !card) return null;
    return { kind, refId, channel: "visit", clientId: card.id, propertyId: visit.propertyId || card.propertyId || "moscova-20", source: card.source || "site", contact: null, locale: card.locale };
  }
  const card = state.clients.find((item) => item.id === refId);
  if (!card) return null;
  return { kind, refId, channel: cardChannel(card.source), clientId: card.id, propertyId: card.propertyId || "moscova-20", source: card.source, contact: null, locale: card.locale };
}
/** the client's live negotiation for the property (any block when none is named) — the server's TWIN */
export function twinOf(state: DeskState, clientId: string, propertyId: string, unit: string | null): Opportunity | null {
  return opportunitiesOf(state).filter((row) => row.clientId === clientId && row.propertyId === propertyId && (!unit || (row.unit || "") === unit) && live(row))
    .sort((a, b) => a.createdAt - b.createdAt)[0] ?? null;
}
/** the inquiry already moved or linked — the opportunity that carries it */
export function carrierOf(state: DeskState, kind: InquiryKind, refId: string): Opportunity | null {
  return opportunitiesOf(state).find((row) => (row.inquiries ?? []).some((item) => item.kind === kind && item.refId === refId)) ?? null;
}

/** POST /v1/desk/{conversations|visits|clients}/:id/funnel — the server's body */
export type InquiryInput = {
  mode?: "link"; opportunityId?: string;
  propertyId?: string; unit?: string; category?: string; area?: number | null;
  stage?: string; inquiryResult?: string; ownerId?: string; nextAction?: string; nextDue?: number | null;
  initialSource?: string; businessSegment?: string; needs?: string; finance?: Finance | null;
  /** a dialogue without a card: the contacts of the new card (name + telephone or e-mail) */
  client?: { name?: string; phone?: string; email?: string; company?: string };
};
export type InquiryAnswer = { ok: true; mode: "created" | "linked"; opportunityId: string; clientId: string; stage: string; ownerId: string | null; nextAction: { id: string | null; text: string; dueAt: number | null } | null };
/** 409 in_funnel — the negotiation already under way for the client and the property */
export type InFunnel = { opportunityId: string; stage: string; ownerId: string | null; nextAction: string | null; nextDue: number | null };
export const inFunnelOf = (details: Record<string, unknown> | undefined): InFunnel | null =>
  details && typeof details.opportunityId === "string"
    ? { opportunityId: details.opportunityId, stage: String(details.stage ?? ""), ownerId: typeof details.ownerId === "string" ? details.ownerId : null, nextAction: typeof details.nextAction === "string" ? details.nextAction : null, nextDue: typeof details.nextDue === "number" ? details.nextDue : null }
    : null;

/** the demonstration of POST …/funnel: desk.ts's checks (the card, its scope) then the core's, in the server's order and with its codes */
export function demoInquiry(current: DeskState, kind: InquiryKind, refId: string, input: InquiryInput, actor: Actor, now: number): DemoAnswer<InquiryAnswer> {
  if (!can(actor.roles, "offer.send")) return no("forbidden");
  const subject = inquirySubject(current, kind, refId);
  if (!subject) return no("not_found");
  let state = clone(current);
  let clientId = subject.clientId;
  if (!clientId) {
    // desk.ts findOrMakeClient: the known contact's card, or a new one — a name and a telephone (8 digits) or an e-mail
    const given = input.client ?? {};
    const name = clean(given.name || subject.contact?.name, 120), phone = clean(given.phone || subject.contact?.phone, 40), email = clean(given.email || subject.contact?.email, 160).toLowerCase();
    if (name.length < 2 || (digits(phone).length < 8 && !email)) return no("client");
    if (email && !EMAIL.test(email)) return no("email");
    const made = registerClient(state, { name, company: clean(given.company, 160), phone, email, needs: "", source: subject.source as VisitSource, locale: subject.locale, propertyId: subject.propertyId, conversationId: refId }, actor.id, now);
    const card = made.state.clients.find((item) => item.id === made.clientId);
    if (made.existed && (card?.masked || card?.minimal)) return no("known_client");
    state = linkConversation(made.state, refId, made.clientId, actor.id, now);
    clientId = made.clientId;
  }
  const client = state.clients.find((item) => item.id === clientId);
  if (!client) return no("not_found");
  if (client.masked || client.minimal) return no("scope");
  const rows = ensureLeasing(state);
  const link = { kind, refId, channel: subject.channel, linkedAt: now };

  if (input.mode === "link") {
    const target = findOpportunity(state, clean(input.opportunityId, 64));
    if (!target) return no("not_found");
    if (target.clientId !== clientId) return no("opportunity");
    if (!live(target)) return no("closed");
    const result = clean(input.inquiryResult, 1600);
    if (result && result.length < 2) return no("result_required");
    const handled = result ? token("act") : null;
    if (handled) rows.actions.push({ ...planned({ id: handled, opportunity: target.id, text: HANDLED_TEXT[subject.channel], due: now, owner: actor.id, by: actor.id, at: now - 1 }), status: "completed", completed_by: actor.id, completed_at: now, result, result_code: "inquiry_link" });
    if (!(target.inquiries ?? []).some((item) => item.kind === kind && item.refId === refId)) target.inquiries = [...(target.inquiries ?? []), { ...link, mode: "linked" }];
    journal(state, now, actor.id, clientId, "Обращение связано с текущими коммерческими переговорами.");
    return { ok: true, state, data: { ok: true, mode: "linked", opportunityId: target.id, clientId, stage: target.stage, ownerId: target.ownerId, nextAction: target.nextAction ? { id: target.currentActionId ?? null, text: target.nextAction, dueAt: target.nextDue ?? null } : null } };
  }

  const property = clean(input.propertyId ?? subject.propertyId, 64);
  if (!PROPERTY.test(property)) return no("property");
  const unit = clean(input.unit, 40);
  const category = input.category === undefined || input.category === null || input.category === "" ? "" : String(input.category);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return no("category");
  const area = input.area === undefined || input.area === null ? null : Number(input.area);
  if (area !== null && (!Number.isFinite(area) || area <= 0 || area > 1e6)) return no("area");
  const twin = twinOf(state, clientId, property, unit || null);
  if (twin) return { ok: false, error: "in_funnel", details: { opportunityId: twin.id, stage: twin.stage, ownerId: twin.ownerId, nextAction: twin.nextAction ?? null, nextDue: twin.nextDue ?? null } };
  const stage = String(input.stage ?? "");
  if (!(INQUIRY_STAGES as readonly string[]).includes(stage)) return no("stage");
  const result = clean(input.inquiryResult, 1600);
  if (result.length < 2) return no("result_required");
  const owner = clean(input.ownerId, 64);
  if (owner.length < 2) return no("responsible");
  const action = clean(input.nextAction, 300);
  if (action.length < 2) return no("next_action_required");
  if (!dueOk(input.nextDue, now)) return no("next_due");
  const due = Number(input.nextDue);
  const source = clean(input.initialSource ?? normalizeSource(subject.source) ?? subject.source ?? "desk", 64).toLowerCase();
  if (!SOURCE.test(source) || sourceEntry(normalizeSource(source) ?? "")?.origin === "broker") return no("source");
  const finance = financeOf(input.finance);
  if (finance === false) return no("finance");
  const segment = clean(input.businessSegment, 100) || null, needs = clean(input.needs, 1200);
  if (!leads(state, owner, true)) return no("responsible");
  const id = token("op"), actionId = token("act"), handled = token("act");
  const o: Opportunity = {
    id, clientId, propertyId: property, unit, category, area, stage, outcome: null, primaryReason: null, secondaryReasons: [], reasonBasis: null, note: "",
    finance, ownerId: owner, lostStage: null, closedAt: null, closedBy: null, reopenedAt: null, reopenCount: 0, nextContactAt: null, createdAt: now, updatedAt: now,
    businessSegment: segment, originKind: "inbound", initialSource: source, sourceDetail: null, initiatorId: actor.id, brokerReferralId: null,
    nextAction: action, nextDue: due, currentActionId: actionId, actionVersion: 1, needsClarification: false, clarificationReason: null,
    inquiries: [{ ...link, mode: "created" }],
  };
  (state.opportunities ??= []).push(o);
  rows.actions.push(planned({ id: actionId, opportunity: id, text: action, due, owner, by: actor.id, at: now }));
  rows.stages.push(stageRow(id, null, stage, actor.id, now, "inquiry", actionId));
  rows.actions.push({ ...planned({ id: handled, opportunity: id, text: HANDLED_TEXT[subject.channel], due: now, owner: actor.id, by: actor.id, at: now - 1 }), status: "completed", completed_by: actor.id, completed_at: now, result, result_code: "inquiry" });
  if (needs && !client.needs?.trim()) client.needs = needs;
  primaryCard(state, o, owner, action, due, stage, now);
  journal(state, now, actor.id, clientId, "Обращение переведено в коммерческую воронку; ответственное лицо и следующее действие назначены.");
  return { ok: true, state, data: { ok: true, mode: "created", opportunityId: id, clientId, stage, ownerId: owner, nextAction: { id: actionId, text: action, dueAt: due } } };
}
