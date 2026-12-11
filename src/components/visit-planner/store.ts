import { refOf, seedState } from "@/components/visit-planner/seed";
import {
  addDays, book, canDo, matchClient, slotsForDate, toZoned,
  type Block, type DealStage, type LocalDate, type ScheduleConfig, type ScheduleSnapshot, type Staff, type StaffRole, type VisitSource, type VisitStatus,
} from "@/lib/visits/engine";
import { LOST_OUTCOMES, OPEN_STAGES, closeProblem, cleanFinance, derivedOpportunities, type CloseInput, type Finance, type Opportunity } from "@/components/commercial-desk/lost-deals";
import { serverMode } from "@/components/visit-planner/remote";
import type { LeasingRows } from "@/components/commercial-desk/funnel";

/**
 * VISIT PLANNER — THE DEMONSTRATION STORE (OWNER «VISIT PLANNER & COMMERCIAL DESK V1», stage 1, 2026-11-27).
 *
 * The OWNER preview has no server: the visitor's planner and the employees' cabinet read and write ONE record kept in this
 * browser's localStorage, so a request made in the planner appears in the cabinet on the same device and an employee's action
 * (confirm, move, cancel) is seen on the visitor's status page. Nothing leaves the browser; every client, visit and comment in the
 * seed is invented and marked «ТЕСТ». The shapes mirror the server tables of docs/VISIT_PLANNER_ARCHITECTURE.md, and every change
 * goes through the same engine (src/lib/visits/engine.ts) the server will use — availability is never typed, always computed.
 */

export type Locale = "ro" | "ru" | "en";

/**
 * An employee as the Commercial Desk keeps them (the server: table `staff`). The engine reads only the scheduling part (roles,
 * conducts, active, properties, hours, time off); the rest is the administrator's data: what a client sees instead of a name, and
 * the identifiers the working version signs the person in with — in the demonstration they are test values and sign nobody in.
 */
export type StaffCard = Staff & {
  /** what a client sees: a role, never a private name unless the OWNER decides otherwise */
  publicName: string;
  telegramId: string;
  email: string;
  createdAt: number;
};

export type DemoVisit = {
  id: string;
  /** the number the visitor and the employees quote */
  ref: string;
  /** the visitor's key to the status page (the server stores only its hash) */
  token: string;
  propertyId: string;
  clientId: string;
  staffId: string | null;
  startUtc: number;
  endUtc: number;
  status: VisitStatus;
  source: VisitSource;
  locale: Locale;
  createdAt: number;
  updatedAt: number;
  /** the first action of an employee on the request */
  firstResponseAt: number | null;
  cancelledBy: "client" | "staff" | null;
  /** what the visitor is told about a change (never an internal comment) */
  clientMessage: string;
  /** the visitor's own comment */
  clientNote: string;
  /** the outcome of the viewing — internal */
  result: string;
  /** the previous start when an employee moved the visit — the visitor is told the time changed */
  movedFrom: number | null;
  /** the dialogue the visit was planned from (the server: visits.conversation_id) */
  conversationId?: string | null;
  /** who confirmed the visit — recorded apart from who conducts it */
  confirmedBy?: string | null;
};

export type DemoClient = {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  locale: Locale;
  propertyId: string;
  source: VisitSource;
  stage: DealStage;
  /** who answers for the client (the relationship as a whole) */
  ownerId: string | null;
  /** who leads the commercial negotiations — a function of its own; may be the same person or another */
  negotiatorId?: string | null;
  needs: string;
  nextAction: { text: string; dueUtc: number } | null;
  createdAt: number;
  lostReason: string;
  /** the contact of this card also belongs to another card: a possible duplicate that waits for an employee (the server: client_matches) */
  duplicateOf?: { clientId: string; by: "phone" | "email" } | null;
  /** the channels this record is known by; a link is «verified» only after the contact was confirmed */
  links: { channel: VisitSource; label: string; verified: boolean }[];
  /** the working mode, a supervisor's view (P1-ACC-001): the server sent the card masked — «Показать контакты» opens it, journaled */
  masked?: boolean;
  /** the working mode, a specialist's view (P1-ACC-001): the minimum of the viewing (name, telephone, company) */
  minimal?: boolean;
  /** the working mode: the card's last change (the cursor of the client pages, P2-SCALE-001) */
  updatedAt?: number;
};

export type EventKind = "request" | "confirm" | "decline" | "move" | "cancel" | "assign" | "result" | "no_show" | "note" | "offer" | "stage" | "next" | "client" | "link" | "schedule" | "message" | "accept" | "reply" | "transfer" | "status" | "staff" | "ads";

export type DemoEvent = {
  id: string;
  at: number;
  /** an employee id, «client» or «system» */
  actor: string;
  clientId: string | null;
  visitId: string | null;
  /** the dialogue the action belongs to (the server: activity.conversation_id) */
  conversationId?: string | null;
  /** a transfer: from whom to whom */
  fromStaff?: string | null;
  toStaff?: string | null;
  kind: EventKind;
  text: string;
  /** internal: never shown to the visitor */
  internal: boolean;
};

/** an offer the employee handed to the client OUTSIDE the cabinet (P1-BIZ-001): the channel and when — the cabinet never sends it */
export type DemoOffer = { id: string; clientId: string; at: number; by: string; title: string; note: string; channel?: string; sentAt?: number | null };
/** a commercial opportunity: a client's interest in ONE property (and block) and the outcome of those negotiations (OWNER «LOST DEALS …», 04.12.2026) */
export type DemoOpportunity = Opportunity;

/**
 * THE COMMERCIAL CHAT (OWNER «VISIT PLANNER & COMMERCIAL DESK V2» §3) — the shapes of the server's own tables `conversations` and
 * `messages` (Commercial Assistant backend): the same statuses, the same directions; the cabinet adds who accepted and who answered.
 */
export type ChatStatus = "new" | "progress" | "viewing" | "negotiation" | "closed";
export type DemoConversation = {
  id: string;
  /** the short code of the dialogue — the same one the Telegram topic carries */
  code: string;
  /** where the visitor writes: the site's window, their own Telegram after «continue in Telegram», or the chat of a 999.md advert */
  channel: "site" | "telegram" | "999";
  locale: Locale;
  pageName: string;
  propertyId: string;
  status: ChatStatus;
  /** the assigned operator */
  assigneeId: string | null;
  acceptedBy: string | null;
  acceptedAt: number | null;
  clientId: string | null;
  createdAt: number;
  lastVisitorAt: number;
  lastManagerAt: number | null;
  /** variant B (OWNER, 01.12.2026): the contacts the visitor gave in the chat — in the cabinet only, never in Telegram (working mode) */
  contact?: { name: string; phone: string; email: string; masked?: boolean };
  /** the working mode: the dialogue's last change (the cursor of the dialogue pages) */
  updatedAt?: number;
};
export type DemoMessage = { id: string; conversationId: string; at: number; direction: "visitor" | "manager" | "system"; body: string; staffId: string | null; via: "site" | "telegram" | "desk" | "999" };

/** an enquiry that arrived by telephone and has no visit yet */
export type DemoEnquiry = { id: string; channel: VisitSource; at: number; title: string; excerpt: string; locale: Locale; propertyId: string; clientId: string | null; handled: boolean };

export type DeskState = {
  v: number;
  seedDay: LocalDate;
  config: ScheduleConfig;
  staff: StaffCard[];
  blocks: Block[];
  clients: DemoClient[];
  visits: DemoVisit[];
  events: DemoEvent[];
  offers: DemoOffer[];
  enquiries: DemoEnquiry[];
  conversations: DemoConversation[];
  messages: DemoMessage[];
  seq: number;
  /** the commercial opportunities (the working mode: in the scope of the negotiating roles and management; absent from an older server —
   *  then, and in an older demonstration record, every card stands for one opportunity: opportunitiesOf) */
  opportunities?: DemoOpportunity[];
  /** the demonstration's Active Leasing journals — the same rows as the server's opportunity_actions / opportunity_stage_history
   *  (commercial-desk/funnel.ts); the working mode never keeps them here: GET /opportunities/:id/history reads them */
  leasing?: LeasingRows;
  /** the server's external channels that are on (the working mode; absent in the demonstration = off) — the 999.md sources need «999» */
  channels?: { "999"?: boolean };
};

const KEY = "megaparc:visit-demo:v1";
const VERSION = 11;
const CHANGED = "megaparc:visit-demo:changed";

/** the instant of an action (a visitor's or an employee's) — read at the moment of the action, never while rendering */
export const clock = () => Date.now();

export const snapshotOf = (state: DeskState): ScheduleSnapshot => ({ config: state.config, staff: state.staff, blocks: state.blocks, visits: state.visits });

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
const tokenOf = () => Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8)).join("");

/* ------------------------------------------------------------------ */
/* Persistence                                                          */
/* ------------------------------------------------------------------ */

export function loadState(nowMs: number): DeskState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DeskState;
      if (parsed && parsed.v === VERSION && Array.isArray(parsed.visits)) return parsed;
    }
  } catch { /* a blocked or broken storage: the demonstration starts from the seed */ }
  const fresh = { ...seedState(nowMs), v: VERSION };
  saveState(fresh);
  return fresh;
}

export function saveState(state: DeskState) {
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* a blocked storage: the page keeps its in-memory record */ }
  window.dispatchEvent(new Event(CHANGED));
}

export function resetState(nowMs: number): DeskState {
  const fresh = { ...seedState(nowMs), v: VERSION };
  saveState(fresh);
  return fresh;
}

/** the other tab (the planner ↔ the cabinet) or this tab changed the record */
export function onStateChange(listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === KEY) listener(); };
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGED, listener);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(CHANGED, listener); };
}

/* ------------------------------------------------------------------ */
/* Changes — every one goes through the engine and leaves a trace       */
/* ------------------------------------------------------------------ */

const clone = (state: DeskState): DeskState => JSON.parse(JSON.stringify(state));
const push = (state: DeskState, event: Omit<DemoEvent, "id">) => { state.events.push({ ...event, id: uid("e") }); };

export type RequestInput = {
  propertyId: string; startUtc: number; name: string; company: string; phone: string; email: string; note: string; locale: Locale; source: VisitSource;
  /** an employee creates the visit by hand */
  by?: string; clientId?: string; staffId?: string | null;
  /** the dialogue the visit is planned from */
  conversationId?: string | null;
};

export type ChangeResult = { ok: true; state: DeskState; visit: DemoVisit; matched?: "phone" | "email" } | { ok: false; reason: "slot_taken" | "staff_busy" | "not_allowed" };

/** a new request: the interval is re-checked at the moment of writing, the client is matched by telephone / e-mail, the visit is «requested» */
export function requestVisit(current: DeskState, input: RequestInput, nowMs: number): ChangeResult {
  const state = clone(current);
  const internal = Boolean(input.by);
  const check = book(snapshotOf(state), { propertyId: input.propertyId, startUtc: input.startUtc, staffId: input.staffId ?? undefined, internal }, nowMs);
  if (!check.ok) return { ok: false, reason: check.reason };
  let client = input.clientId ? state.clients.find((item) => item.id === input.clientId) ?? null : null;
  let matched: "phone" | "email" | undefined;
  // A PUBLIC REQUEST ALWAYS GETS A CARD OF ITS OWN (the server's rule): whoever typed somebody's telephone never lands in that
  // person's card. The match is kept as a possible duplicate and waits for an employee. An employee who books by hand for a
  // contact already known takes the existing card — that is their own decision.
  let duplicate: DemoClient["duplicateOf"] = null;
  if (!client) {
    const match = matchClient(state.clients, { phone: input.phone, email: input.email });
    if (match && internal) client = match.client;
    else if (match) { duplicate = { clientId: match.client.id, by: match.by }; matched = match.by; }
  }
  if (!client) {
    client = {
      id: uid("c"), name: input.name, company: input.company, phone: input.phone, email: input.email, locale: input.locale, propertyId: input.propertyId, source: input.source, stage: "new",
      ownerId: null, needs: "", nextAction: null, createdAt: nowMs, lostReason: "", duplicateOf: duplicate, links: [{ channel: input.source, label: internal ? "создано сотрудником" : "форма записи", verified: true }],
    };
    state.clients.push(client);
    if (duplicate) push(state, { at: nowMs, actor: "system", clientId: client.id, visitId: null, kind: "link", text: `Контакт совпал с другой карточкой (по ${duplicate.by === "phone" ? "телефону" : "e-mail"}). Записи не объединены — решение за сотрудником.`, internal: true });
  }
  if (["new", "lost"].includes(client.stage)) client.stage = "visit_planned";
  state.seq += 1;
  const visit: DemoVisit = {
    id: uid("v"), ref: refOf(state.seq), token: tokenOf(), propertyId: input.propertyId, clientId: client.id, staffId: check.staffId, startUtc: check.slot.startUtc, endUtc: check.slot.endUtc,
    confirmedBy: internal ? input.by ?? null : null,
    status: internal ? "confirmed" : "requested", source: input.source, locale: input.locale, createdAt: nowMs, updatedAt: nowMs, firstResponseAt: internal ? nowMs : null, cancelledBy: null,
    clientMessage: "", clientNote: input.note, result: "", movedFrom: null, conversationId: input.conversationId ?? null,
  };
  state.visits.push(visit);
  // a visit planned from a dialogue: the dialogue gets the client and the status «viewing» (the server's own status value)
  const talk = input.conversationId ? state.conversations.find((item) => item.id === input.conversationId) : null;
  if (talk) {
    talk.clientId = client.id;
    if (talk.status !== "closed") talk.status = "viewing";
    state.messages.push({ id: uid("m"), conversationId: talk.id, at: nowMs, direction: "system", body: internal ? `Назначен просмотр · ${visit.ref}` : "Клиент отправил запрос на просмотр.", staffId: input.by ?? null, via: "desk" });
  }
  if (internal && !client.ownerId) client.ownerId = input.by === "s-op" || input.by === "s-admin" ? check.staffId : input.by ?? check.staffId;
  push(state, { at: nowMs, actor: input.by ?? "client", clientId: client.id, visitId: visit.id, kind: "request", text: internal ? `Визит создан сотрудником и подтверждён · ${visit.ref}` : `Запрос на просмотр · ${visit.ref}`, internal: false });
  return { ok: true, state, visit, matched };
}

type Found = { state: DeskState; visit: DemoVisit; client: DemoClient } | null;
const find = (current: DeskState, visitId: string): Found => {
  const state = clone(current);
  const visit = state.visits.find((item) => item.id === visitId);
  const client = visit ? state.clients.find((item) => item.id === visit.clientId) : undefined;
  return visit && client ? { state, visit, client } : null;
};
const touch = (visit: DemoVisit, nowMs: number, staff: boolean) => { visit.updatedAt = nowMs; if (staff && visit.firstResponseAt === null) visit.firstResponseAt = nowMs; };

export function confirmVisit(current: DeskState, visitId: string, by: string, nowMs: number): DeskState {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, "confirm")) return current;
  const { state, visit, client } = found;
  visit.status = "confirmed";
  visit.confirmedBy = by;
  visit.clientMessage = "";
  touch(visit, nowMs, true);
  if (!client.ownerId) client.ownerId = visit.staffId;
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "confirm", text: "Просмотр подтверждён.", internal: false });
  return state;
}

export function declineVisit(current: DeskState, visitId: string, by: string, message: string, nowMs: number): DeskState {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, "decline")) return current;
  const { state, visit, client } = found;
  visit.status = "declined";
  visit.clientMessage = message;
  touch(visit, nowMs, true);
  if (client.stage === "visit_planned") client.stage = "new";
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "decline", text: `Запрос отклонён${message ? `: ${message}` : "."}`, internal: false });
  return state;
}

/** move a visit: by an employee → stays confirmed (the visitor is told the time changed); by the visitor → waits for confirmation again */
export function moveVisit(current: DeskState, visitId: string, startUtc: number, by: string, nowMs: number, staffId?: string | null): ChangeResult {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, "reschedule")) return { ok: false, reason: "not_allowed" };
  const { state, visit, client } = found;
  const staff = by !== "client";
  const check = book(snapshotOf(state), { propertyId: visit.propertyId, startUtc, staffId: staffId ?? undefined, ignoreVisitId: visit.id, internal: staff }, nowMs);
  if (!check.ok) return { ok: false, reason: check.reason };
  visit.movedFrom = visit.startUtc;
  visit.startUtc = check.slot.startUtc;
  visit.endUtc = check.slot.endUtc;
  visit.staffId = check.staffId;
  visit.status = staff ? "confirmed" : "requested";
  touch(visit, nowMs, staff);
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "move", text: staff ? "Визит перенесён сотрудником." : "Клиент попросил другое время — ждёт подтверждения.", internal: false });
  return { ok: true, state, visit };
}

export function cancelVisit(current: DeskState, visitId: string, by: string, message: string, nowMs: number): DeskState {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, "cancel")) return current;
  const { state, visit, client } = found;
  const staff = by !== "client";
  visit.status = "cancelled";
  visit.cancelledBy = staff ? "staff" : "client";
  visit.clientMessage = staff ? message : "";
  touch(visit, nowMs, staff);
  if (client.stage === "visit_planned") client.stage = "new";
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "cancel", text: staff ? `Визит отменён сотрудником${message ? `: ${message}` : "."}` : "Клиент отменил запрос.", internal: false });
  return state;
}

export function assignVisit(current: DeskState, visitId: string, staffId: string, by: string, nowMs: number): ChangeResult {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, "assign")) return { ok: false, reason: "not_allowed" };
  const { state, visit, client } = found;
  const check = book(snapshotOf(state), { propertyId: visit.propertyId, startUtc: visit.startUtc, staffId, ignoreVisitId: visit.id, internal: true }, Math.min(nowMs, visit.startUtc));
  if (!check.ok) return { ok: false, reason: "staff_busy" };
  visit.staffId = staffId;
  client.ownerId = staffId;
  touch(visit, nowMs, true);
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "assign", text: `Ответственный: ${state.staff.find((person) => person.id === staffId)?.name ?? staffId}.`, internal: true });
  return { ok: true, state, visit };
}

export function recordResult(current: DeskState, visitId: string, outcome: "completed" | "no_show", text: string, by: string, nowMs: number): DeskState {
  const found = find(current, visitId);
  if (!found || !canDo(found.visit.status, outcome === "completed" ? "complete" : "no_show")) return current;
  const { state, visit, client } = found;
  visit.status = outcome;
  visit.result = text;
  touch(visit, nowMs, true);
  if (outcome === "completed" && ["new", "visit_planned"].includes(client.stage)) client.stage = "visited";
  if (outcome === "no_show" && client.stage === "visit_planned") client.stage = "new";
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: outcome === "completed" ? "result" : "no_show", text: text || (outcome === "completed" ? "Просмотр состоялся." : "Клиент не пришёл."), internal: true });
  return state;
}

const withClient = (current: DeskState, clientId: string, change: (state: DeskState, client: DemoClient) => void): DeskState => {
  const state = clone(current);
  const client = state.clients.find((item) => item.id === clientId);
  if (!client) return current;
  change(state, client);
  return state;
};

export const addNote = (current: DeskState, clientId: string, visitId: string | null, text: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => push(state, { at: nowMs, actor: by, clientId: client.id, visitId, kind: "note", text, internal: true }));

export const setNextAction = (current: DeskState, clientId: string, text: string, dueUtc: number | null, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    client.nextAction = text && dueUtc ? { text, dueUtc } : null;
    push(state, { at: nowMs, actor: by, clientId: client.id, visitId: null, kind: "next", text: client.nextAction ? `Следующее действие: ${text}` : "Следующее действие снято.", internal: true });
  });

/**
 * P1-BIZ-001: records that the employee ALREADY handed the offer to the client outside the cabinet (channel + time) — nothing is sent from
 * here. Idempotent (11.12.2026): the same document to the same client on the same local day is ONE record — a second click returns the
 * record as it is (no second offer, no second journal line).
 */
export const sendOffer = (current: DeskState, clientId: string, title: string, note: string, by: string, nowMs: number, channel = "email", sentAt: number = nowMs) => {
  const dayOf = (ms: number) => toZoned(ms, current.config.timezone).date;
  if (current.offers.some((offer) => offer.clientId === clientId && offer.title.trim() === title.trim() && dayOf(offer.sentAt ?? offer.at) === dayOf(sentAt))) return current;
  return withClient(current, clientId, (state, client) => {
    state.offers.push({ id: uid("o"), clientId, at: nowMs, by, title, note, channel, sentAt });
    if (["new", "visit_planned", "visited"].includes(client.stage)) client.stage = "offer_sent";
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "offer", text: `Отмечено: коммерческое предложение передано клиенту вне кабинета (${offerChannelLabel[channel] ?? channel}).`, internal: true });
  });
};

/** how the offer reached the client — the same list as the server's (desk.ts OFFER_CHANNELS) */
export const offerChannelLabel: Record<string, string> = { email: "E-mail", telegram: "Telegram", whatsapp: "WhatsApp", viber: "Viber", meeting: "Лично на встрече", phone: "По телефону", other: "Другой канал" };

export const setStage = (current: DeskState, clientId: string, stage: DealStage, reason: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    client.stage = stage;
    client.lostReason = stage === "lost" ? reason : "";
    if (stage === "won" || stage === "lost") client.nextAction = null;
    const primary = (state.opportunities ?? []).find((item) => item.clientId === clientId && item.propertyId === client.propertyId && (item.outcome === null || item.outcome === "postponed" || stage === "won" || stage === "lost"));
    if (primary) {
      if (stage === "won" || stage === "lost") {
        if (primary.outcome === null || primary.outcome === "postponed") primary.lostStage = primary.stage;
        primary.outcome = stage === "won" ? "won" : "client_declined";
        primary.primaryReason = stage === "lost" ? "unknown" : null;
        primary.reasonBasis = stage === "lost" ? "manager" : null;
        if (stage === "lost") primary.note = reason;
        primary.closedAt ??= nowMs;
        primary.closedBy ??= by;
      } else primary.stage = stage;
      primary.updatedAt = nowMs;
    }
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "stage", text: stage === "won" ? "Переговоры завершены: договор аренды." : stage === "lost" ? `Переговоры завершены без договора${reason ? `: ${reason}` : "."}` : `Этап: ${stage}.`, internal: true });
  });

/* ------------------------------------------------------------------ */
/* Commercial opportunities (OWNER «LOST DEALS MANAGEMENT & COMMERCIAL INTELLIGENCE», 04.12.2026) — the same rules and journal lines as   */
/* the server (server/assistant/src/visits/desk.ts, opportunities.ts); the server decides in the working mode                            */
/* ------------------------------------------------------------------ */

/**
 * the opportunities of the record — an older record (or an older server) has none: every card then stands for one. In the demonstration
 * a card registered later gets its opportunity the way the server's trigger gives it (migration 0011); in the working mode only the server
 * says which opportunities exist — nothing is derived next to its answer.
 */
const withMissing = (state: DeskState, list: DemoOpportunity[]): DemoOpportunity[] => {
  // migration 0021 (OWNER «INQUIRY TO ACTIVE LEASING», 10.12.2026): a new card opens no opportunity by itself — an employee moves the
  // inquiry into the funnel. A record that already carries the Active Leasing journals derives none; an older one is read as 0019 did
  if (serverMode || state.leasing) return list;
  const have = new Set(list.map((item) => item.clientId));
  const missing = state.clients.filter((client) => !have.has(client.id));
  return missing.length ? [...list, ...derivedOpportunities(missing)] : list;
};
export const opportunitiesOf = (state: DeskState): DemoOpportunity[] => (state.opportunities ? withMissing(state, state.opportunities) : derivedOpportunities(state.clients));
const ensureOpportunities = (state: DeskState): DemoOpportunity[] => (state.opportunities = state.opportunities ? withMissing(state, state.opportunities) : derivedOpportunities(state.clients));
const placeOf = (propertyId: string, unit: string | null | undefined) => `${propertyId}${unit ? ` · ${unit}` : ""}`;
const withNote = (line: string, note: string | null | undefined) => (note?.trim() ? `${line} — ${note.trim()}` : line);
/** the card's stage after its opportunities change (the server's syncCard): won while one is won; lost when none is open or postponed */
function syncCardStage(state: DeskState, client: DemoClient) {
  const mine = ensureOpportunities(state).filter((item) => item.clientId === client.id);
  if (mine.some((item) => item.outcome === "won")) client.stage = "won";
  else if (!mine.some((item) => item.outcome === null || item.outcome === "postponed")) client.stage = "lost";
  else if (client.stage === "won" || client.stage === "lost") client.stage = (([...mine].filter((item) => item.outcome === null).sort((a, b) => b.updatedAt - a.updatedAt)[0]?.stage ?? "negotiation") as DealStage);
}
export type OpportunityResult = { state: DeskState; ok: boolean; error?: string; id?: string };
/** another live opportunity of the same client, property and unit (the server's opportunities_live index, Codex LD-P1-002) */
const liveTwin = (state: DeskState, item: DemoOpportunity) => ensureOpportunities(state).some((row) => row.id !== item.id && row.clientId === item.clientId && row.propertyId === item.propertyId && row.unit === item.unit && (row.outcome === null || row.outcome === "postponed"));
const PROPERTY_ID = /^[a-z0-9-]{2,40}$/;

/** a new opportunity of a card: another property or block the client is interested in — one open one per client, property and unit */
export function addOpportunity(current: DeskState, clientId: string, input: { propertyId: string; unit: string; category: string; area: number | null }, by: string, nowMs: number): OpportunityResult {
  if (!PROPERTY_ID.test(input.propertyId)) return { state: current, ok: false, error: "property" };
  if (input.area !== null && (!Number.isFinite(input.area) || input.area <= 0 || input.area > 1e6)) return { state: current, ok: false, error: "area" };
  const state = clone(current);
  const client = state.clients.find((item) => item.id === clientId);
  if (!client) return { state: current, ok: false, error: "client" };
  const list = ensureOpportunities(state);
  const unit = input.unit.trim().slice(0, 40);
  if (list.some((item) => item.clientId === clientId && item.propertyId === input.propertyId && item.unit === unit && (item.outcome === null || item.outcome === "postponed"))) return { state: current, ok: false, error: "exists" };
  const id = uid("op");
  list.push({ id, clientId, propertyId: input.propertyId, unit, category: input.category, area: input.area, stage: "new", outcome: null, primaryReason: null, secondaryReasons: [], reasonBasis: null, note: "", finance: null, ownerId: client.ownerId, lostStage: null, closedAt: null, closedBy: null, reopenedAt: null, reopenCount: 0, nextContactAt: null, createdAt: nowMs, updatedAt: nowMs });
  syncCardStage(state, client);
  push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "stage", text: `Новая коммерческая возможность · ${placeOf(input.propertyId, unit)}.`, internal: true });
  return { state, ok: true, id };
}

/** an open opportunity's own fields: the stage on the open path, the block, the category, the area, the figures */
export function editOpportunity(current: DeskState, id: string, patch: { stage?: string; unit?: string; category?: string; area?: number | null; finance?: Finance | null }, by: string, nowMs: number): OpportunityResult {
  const state = clone(current);
  const item = ensureOpportunities(state).find((row) => row.id === id);
  const client = item ? state.clients.find((row) => row.id === item.clientId) : undefined;
  if (!item || !client) return { state: current, ok: false, error: "not_found" };
  if (patch.stage !== undefined && !OPEN_STAGES.includes(patch.stage as (typeof OPEN_STAGES)[number])) return { state: current, ok: false, error: "stage" };
  if (patch.stage !== undefined && item.outcome !== null && item.outcome !== "postponed") return { state: current, ok: false, error: "state" };
  if (patch.area !== undefined && patch.area !== null && (!Number.isFinite(patch.area) || patch.area <= 0 || patch.area > 1e6)) return { state: current, ok: false, error: "area" };
  if (patch.stage !== undefined) item.stage = patch.stage;
  if (patch.unit !== undefined) item.unit = patch.unit.trim().slice(0, 40);
  if (patch.category !== undefined) item.category = patch.category;
  if (patch.area !== undefined) item.area = patch.area;
  if (patch.finance !== undefined) item.finance = cleanFinance(patch.finance);
  item.updatedAt = nowMs;
  if (patch.stage !== undefined && client.stage !== "won" && client.stage !== "lost" && client.propertyId === item.propertyId) client.stage = patch.stage as DealStage;
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId: null, kind: "stage", text: `Коммерческая возможность изменена · ${placeOf(item.propertyId, item.unit)}.`, internal: true });
  return { state, ok: true };
}

/** the close: a structured outcome (never deletes); a changed result is a new journal line, the record holds the current one */
export function closeOpportunity(current: DeskState, id: string, input: CloseInput, by: string, nowMs: number): OpportunityResult {
  const problem = closeProblem(input, nowMs);
  if (problem) return { state: current, ok: false, error: problem };
  const state = clone(current);
  const item = ensureOpportunities(state).find((row) => row.id === id);
  const client = item ? state.clients.find((row) => row.id === item.clientId) : undefined;
  if (!item || !client) return { state: current, ok: false, error: "not_found" };
  if (input.closedAt !== undefined && input.closedAt < item.createdAt) return { state: current, ok: false, error: "closed_at" };
  const outcome = input.outcome as DemoOpportunity["outcome"] & string;
  if (outcome === "postponed" && liveTwin(state, item)) return { state: current, ok: false, error: "exists" };
  const lost = LOST_OUTCOMES.includes(outcome);
  const primary = input.primaryReason || null;
  if (item.outcome === null || item.outcome === "postponed") item.lostStage = item.stage;
  item.outcome = outcome;
  item.primaryReason = lost || primary ? primary : null;
  item.secondaryReasons = lost ? [...new Set(input.secondaryReasons ?? [])].filter((code) => code !== primary) : [];
  item.reasonBasis = lost ? input.reasonBasis ?? "manager" : null;
  item.note = (input.note ?? "").trim().slice(0, 1000);
  const finance = cleanFinance(input.finance);
  // the figures sent with a close are merged into the earlier ones, as the server does (json_patch): a later change never wipes the offer
  if (finance) item.finance = { ...(item.finance ?? {}), ...finance };
  item.closedAt = input.closedAt && input.closedAt <= nowMs + 60_000 ? input.closedAt : nowMs;
  item.closedBy = by;
  item.nextContactAt = outcome === "postponed" ? Number(input.nextContactAt) : null;
  item.updatedAt = nowMs;
  syncCardStage(state, client);
  if (outcome === "postponed") client.nextAction = { text: `Повторный контакт по отложенным переговорам · ${placeOf(item.propertyId, item.unit)}.`, dueUtc: Number(input.nextContactAt) };
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId: null, kind: "stage", text: withNote(`Итог переговоров · ${placeOf(item.propertyId, item.unit)}: ${outcome}${lost && primary ? ` (${primary})` : ""}.`, item.note), internal: true });
  return { state, ok: true };
}

/** reopening: open again at the stage it closed at, the reasons cleared, counted and journaled */
export function reopenOpportunity(current: DeskState, id: string, note: string, by: string, nowMs: number): OpportunityResult {
  const state = clone(current);
  const item = ensureOpportunities(state).find((row) => row.id === id);
  const client = item ? state.clients.find((row) => row.id === item.clientId) : undefined;
  if (!item || !client) return { state: current, ok: false, error: "not_found" };
  if (item.outcome === null) return { state: current, ok: false, error: "state" };
  if (liveTwin(state, item)) return { state: current, ok: false, error: "exists" };
  item.outcome = null; item.primaryReason = null; item.secondaryReasons = []; item.reasonBasis = null; item.note = "";
  item.stage = item.lostStage ?? item.stage; item.closedAt = null; item.closedBy = null; item.nextContactAt = null;
  item.reopenedAt = nowMs; item.reopenCount += 1; item.updatedAt = nowMs;
  syncCardStage(state, client);
  push(state, { at: nowMs, actor: by, clientId: client.id, visitId: null, kind: "stage", text: withNote(`Переговоры возобновлены · ${placeOf(item.propertyId, item.unit)}.`, note), internal: true });
  return { state, ok: true };
}

export const setOwner = (current: DeskState, clientId: string, staffId: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    client.ownerId = staffId;
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "assign", text: `Ответственный за клиента: ${state.staff.find((person) => person.id === staffId)?.name ?? staffId}.`, internal: true });
  });

export const verifyLink = (current: DeskState, clientId: string, index: number, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    if (!client.links[index]) return;
    client.links[index].verified = true;
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "link", text: "Связь записей подтверждена сотрудником.", internal: true });
  });

export type NewClient = { name: string; company: string; phone: string; email: string; needs: string; source: VisitSource; locale: Locale; propertyId: string; enquiryId?: string; conversationId?: string };

/** register a client after a call or from a conversation — or return the existing record when the contact is already known */
export function registerClient(current: DeskState, input: NewClient, by: string, nowMs: number): { state: DeskState; clientId: string; existed: boolean } {
  const state = clone(current);
  const match = matchClient(state.clients, { phone: input.phone, email: input.email });
  let clientId: string;
  if (match) {
    clientId = match.client.id;
    if (!match.client.links.some((link) => link.channel === input.source)) match.client.links.push({ channel: input.source, label: "добавлено сотрудником", verified: true });
    if (input.needs) push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "note", text: input.needs, internal: true });
  } else {
    clientId = uid("c");
    state.clients.push({
      id: clientId, name: input.name, company: input.company, phone: input.phone, email: input.email, locale: input.locale, propertyId: input.propertyId, source: input.source, stage: "new",
      ownerId: state.staff.find((person) => person.id === by)?.conducts ? by : null, needs: input.needs, nextAction: null, createdAt: nowMs, lostReason: "", links: [{ channel: input.source, label: "создано сотрудником", verified: true }],
    });
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "client", text: "Клиент зарегистрирован сотрудником.", internal: true });
  }
  if (input.enquiryId) {
    const enquiry = state.enquiries.find((item) => item.id === input.enquiryId);
    if (enquiry) { enquiry.handled = true; enquiry.clientId = clientId; }
  }
  return { state, clientId, existed: Boolean(match) };
}

export function addBlock(current: DeskState, block: Omit<Block, "id">, by: string, nowMs: number): DeskState {
  const state = clone(current);
  state.blocks.push({ ...block, id: uid("b") });
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, kind: "schedule", text: `Время закрыто: ${block.date} ${block.from}–${block.to}${block.reason ? ` · ${block.reason}` : ""}.`, internal: true });
  return state;
}

export function removeBlock(current: DeskState, blockId: string, by: string, nowMs: number): DeskState {
  const state = clone(current);
  state.blocks = state.blocks.filter((block) => block.id !== blockId);
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, kind: "schedule", text: "Блокировка времени снята.", internal: true });
  return state;
}

export function updateConfig(current: DeskState, patch: Partial<ScheduleConfig>, by: string, nowMs: number): DeskState {
  const state = clone(current);
  state.config = { ...state.config, ...patch };
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, kind: "schedule", text: "Параметры расписания изменены.", internal: true });
  return state;
}

export function updateStaff(current: DeskState, staffId: string, patch: Partial<StaffCard>, by: string, nowMs: number): DeskState {
  const state = clone(current);
  state.staff = state.staff.map((person) => (person.id === staffId ? { ...person, ...patch } : person));
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, kind: "schedule", text: `Расписание сотрудника изменено: ${state.staff.find((person) => person.id === staffId)?.name ?? staffId}.`, internal: true });
  return state;
}

/** the visit a visitor's link opens — by its key, never by a guessable number */
export const visitByToken = (state: DeskState, token: string) => state.visits.find((visit) => visit.token === token) ?? null;

/** the first day with a free interval, for the planner's first view */
export function firstOpenDate(state: DeskState, propertyId: string, nowMs: number): LocalDate | null {
  const today = toZoned(nowMs, state.config.timezone).date;
  for (let i = 0; i <= state.config.horizonDays; i += 1) {
    const date = addDays(today, i);
    if (slotsForDate(snapshotOf(state), propertyId, date, nowMs).length) return date;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* The commercial chat and the responsibility of employees              */
/* ------------------------------------------------------------------ */

const withTalk = (current: DeskState, id: string, change: (state: DeskState, talk: DemoConversation) => void): DeskState => {
  const state = clone(current);
  const talk = state.conversations.find((item) => item.id === id);
  if (!talk) return current;
  change(state, talk);
  return state;
};
const nameOf = (state: DeskState, staffId: string | null) => state.staff.find((person) => person.id === staffId)?.name ?? "не назначен";

/** an employee takes a dialogue: they become its operator, a new dialogue goes «in work» — who accepted is recorded */
export const acceptConversation = (current: DeskState, id: string, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => {
    talk.assigneeId = by;
    if (!talk.acceptedBy) { talk.acceptedBy = by; talk.acceptedAt = nowMs; }
    if (talk.status === "new") talk.status = "progress";
    push(state, { at: nowMs, actor: by, clientId: talk.clientId, visitId: null, conversationId: talk.id, kind: "accept", text: `Обращение принято · диалог ${talk.code}`, internal: true });
  });

/** an answer to the visitor from the cabinet; the first answer makes the employee the operator, as a reply in Telegram does on the server */
export const replyConversation = (current: DeskState, id: string, body: string, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => {
    state.messages.push({ id: uid("m"), conversationId: talk.id, at: nowMs, direction: "manager", body, staffId: by, via: "desk" });
    talk.lastManagerAt = nowMs;
    if (!talk.assigneeId) { talk.assigneeId = by; talk.acceptedBy = talk.acceptedBy ?? by; talk.acceptedAt = talk.acceptedAt ?? nowMs; }
    if (talk.status === "new" || talk.status === "closed") talk.status = "progress";
    push(state, { at: nowMs, actor: by, clientId: talk.clientId, visitId: null, conversationId: talk.id, kind: "reply", text: `Ответ клиенту · диалог ${talk.code}`, internal: true });
  });

export const assignConversation = (current: DeskState, id: string, staffId: string, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => {
    const from = talk.assigneeId;
    talk.assigneeId = staffId;
    if (talk.status === "new") talk.status = "progress";
    push(state, { at: nowMs, actor: by, clientId: talk.clientId, visitId: null, conversationId: talk.id, fromStaff: from, toStaff: staffId, kind: "assign", text: `Оператор диалога ${talk.code}: ${nameOf(state, staffId)}${from && from !== staffId ? ` (был: ${nameOf(state, from)})` : ""}.`, internal: true });
  });

export const setConversationStatus = (current: DeskState, id: string, status: ChatStatus, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => {
    talk.status = status;
    push(state, { at: nowMs, actor: by, clientId: talk.clientId, visitId: null, conversationId: talk.id, kind: "status", text: `Статус диалога ${talk.code}: ${status}.`, internal: true });
  });

/** an internal comment in a dialogue — never shown to the visitor (the server: a «//» note of the Telegram topic lands in the same journal) */
export const noteConversation = (current: DeskState, id: string, text: string, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => push(state, { at: nowMs, actor: by, clientId: talk.clientId, visitId: null, conversationId: talk.id, kind: "note", text, internal: true }));

/** the dialogue gets its client card (an existing one, or the one just registered) */
export const linkConversation = (current: DeskState, id: string, clientId: string, by: string, nowMs: number) =>
  withTalk(current, id, (state, talk) => {
    talk.clientId = clientId;
    push(state, { at: nowMs, actor: by, clientId, visitId: null, conversationId: talk.id, kind: "link", text: `Диалог ${talk.code} связан с карточкой клиента.`, internal: true });
  });

/**
 * The transfer of a client to another employee: the responsibility for the negotiations and the client's open dialogues move,
 * the whole history stays, and the transfer itself is a line of it — from whom, to whom, with what comment.
 */
export const transferClient = (current: DeskState, clientId: string, toStaff: string, note: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    const from = client.ownerId;
    if (from === toStaff) return;
    client.ownerId = toStaff;
    for (const talk of state.conversations) if (talk.clientId === clientId && talk.status !== "closed") talk.assigneeId = toStaff;
    push(state, { at: nowMs, actor: by, clientId, visitId: null, fromStaff: from, toStaff, kind: "transfer", text: `Клиент передан: ${nameOf(state, from)} → ${nameOf(state, toStaff)}${note ? `. ${note}` : "."}`, internal: true });
  });

/** dialogues that wait for an employee: nobody answered after the visitor's last message */
export const waitingConversations = (state: DeskState) => state.conversations.filter((talk) => talk.status !== "closed" && (talk.lastManagerAt === null || talk.lastManagerAt < talk.lastVisitorAt));

/* ------------------------------------------------------------------ */
/* Possible duplicates: an employee joins two cards, or leaves them apart */
/* ------------------------------------------------------------------ */

/** join the card `fromId` into `intoId`: visits, dialogues, offers and the whole history move; nothing is lost; the join is a line of the history */
export function mergeClients(current: DeskState, fromId: string, intoId: string, by: string, nowMs: number): DeskState {
  const state = clone(current);
  const from = state.clients.find((item) => item.id === fromId);
  const into = state.clients.find((item) => item.id === intoId);
  if (!from || !into || from === into) return current;
  for (const visit of state.visits) if (visit.clientId === fromId) visit.clientId = intoId;
  for (const talk of state.conversations) if (talk.clientId === fromId) talk.clientId = intoId;
  for (const offer of state.offers) if (offer.clientId === fromId) offer.clientId = intoId;
  for (const opportunity of state.opportunities ?? []) {
    if (opportunity.clientId !== fromId) continue;
    const live = (row: DemoOpportunity) => row.outcome === null || row.outcome === "postponed";
    if (live(opportunity) && (state.opportunities ?? []).some((row) => row.clientId === intoId && row.propertyId === opportunity.propertyId && row.unit === opportunity.unit && live(row))) {
      opportunity.lostStage = opportunity.stage; opportunity.outcome = "duplicate"; opportunity.primaryReason = null; opportunity.secondaryReasons = []; opportunity.reasonBasis = null;
      opportunity.closedAt = nowMs; opportunity.closedBy = by; opportunity.nextContactAt = null; opportunity.updatedAt = nowMs;
      push(state, { at: nowMs, actor: by, clientId: intoId, visitId: null, kind: "stage", text: `Итог переговоров · ${opportunity.propertyId}${opportunity.unit ? ` · ${opportunity.unit}` : ""}: duplicate.`, internal: true });
    }
    opportunity.clientId = intoId;
  }
  for (const event of state.events) if (event.clientId === fromId) event.clientId = intoId;
  for (const enquiry of state.enquiries) if (enquiry.clientId === fromId) enquiry.clientId = intoId;
  for (const link of from.links) if (!into.links.some((item) => item.channel === link.channel && item.label === link.label)) into.links.push({ ...link, verified: true });
  if (!into.company && from.company) into.company = from.company;
  if (!into.email && from.email) into.email = from.email;
  if (!into.ownerId && from.ownerId) into.ownerId = from.ownerId;
  if (["new", "lost"].includes(into.stage) && !["new", "lost"].includes(from.stage)) into.stage = from.stage;
  state.clients = state.clients.filter((item) => item.id !== fromId);
  for (const other of state.clients) if (other.duplicateOf?.clientId === fromId) other.duplicateOf = { ...other.duplicateOf, clientId: intoId };
  push(state, { at: nowMs, actor: by, clientId: intoId, visitId: null, kind: "link", text: `Карточки объединены сотрудником: «${from.name}» присоединена к этой карточке.`, internal: true });
  return state;
}

/** the two cards are different people: the mark of a possible duplicate is removed, the decision stays in the history */
export const keepApart = (current: DeskState, clientId: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    client.duplicateOf = null;
    push(state, { at: nowMs, actor: by, clientId, visitId: null, kind: "link", text: "Проверено сотрудником: это другой клиент, карточки не объединены.", internal: true });
  });

/* ------------------------------------------------------------------ */
/* Employees and rights (OWNER «EMPLOYEE MANAGEMENT», 2026-11-30)        */
/* ------------------------------------------------------------------ */

export type StaffInput = { name: string; publicName: string; roles: StaffRole[]; conducts: boolean; properties: string[]; telegramId: string; email: string };
export type StaffResult = { ok: true; state: DeskState; staffId: string } | { ok: false; reason: "name" | "roles" | "last_admin" | "duplicate" | "telegram" };

const activeAdmins = (state: DeskState, without?: string) => state.staff.filter((person) => person.active && person.roles.includes("administrator") && person.id !== without).length;

/** the administrator adds an employee: a name, at least one role; the identifiers must not repeat another employee's */
export function addStaff(current: DeskState, input: StaffInput, by: string, nowMs: number): StaffResult {
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, reason: "name" };
  if (!input.roles.length) return { ok: false, reason: "roles" };
  // (OWNER «new employee», 07.12.2026) the server takes a numeric Telegram ID only — said here, before anything is sent
  if (input.telegramId.trim() && !/^\d{3,15}$/.test(input.telegramId.trim())) return { ok: false, reason: "telegram" };
  if (current.staff.some((person) => (input.telegramId && person.telegramId === input.telegramId.trim()) || (input.email && person.email.toLowerCase() === input.email.trim().toLowerCase()))) return { ok: false, reason: "duplicate" };
  const state = clone(current);
  const staffId = uid("s");
  state.staff.push({
    id: staffId, name, publicName: input.publicName.trim() || "менеджер MEGAPARC", roles: [...input.roles], conducts: input.conducts, active: true,
    properties: input.conducts ? [...input.properties] : [], timeOff: [], telegramId: input.telegramId.trim(), email: input.email.trim(), createdAt: nowMs,
  });
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, toStaff: staffId, kind: "staff", text: `Добавлен сотрудник «${name}»: ${input.roles.join(", ")}.`, internal: true });
  return { ok: true, state, staffId };
}

/** the administrator changes an employee: roles, activity, properties, names, identifiers — the last active administrator can never be lost */
export function editStaff(current: DeskState, staffId: string, patch: Partial<StaffInput> & { active?: boolean }, by: string, nowMs: number): StaffResult {
  const person = current.staff.find((item) => item.id === staffId);
  if (!person) return { ok: false, reason: "name" };
  if (patch.name !== undefined && patch.name.trim().length < 2) return { ok: false, reason: "name" };
  if (patch.roles !== undefined && !patch.roles.length) return { ok: false, reason: "roles" };
  if (patch.telegramId !== undefined && patch.telegramId.trim() && !/^\d{3,15}$/.test(patch.telegramId.trim())) return { ok: false, reason: "telegram" };
  const losesAdmin = person.roles.includes("administrator") && person.active && ((patch.roles !== undefined && !patch.roles.includes("administrator")) || patch.active === false);
  if (losesAdmin && activeAdmins(current, staffId) === 0) return { ok: false, reason: "last_admin" };
  const state = clone(current);
  const target = state.staff.find((item) => item.id === staffId) as StaffCard;
  const before = { roles: target.roles.join(", "), active: target.active, conducts: target.conducts, properties: target.properties.join(", ") };
  if (patch.name !== undefined) target.name = patch.name.trim();
  if (patch.publicName !== undefined) target.publicName = patch.publicName.trim() || "менеджер MEGAPARC";
  if (patch.roles !== undefined) target.roles = [...patch.roles];
  if (patch.active !== undefined) target.active = patch.active;
  if (patch.conducts !== undefined) target.conducts = patch.conducts;
  if (patch.properties !== undefined) target.properties = [...patch.properties];
  if (!target.conducts) target.properties = [];
  if (patch.telegramId !== undefined) target.telegramId = patch.telegramId.trim();
  if (patch.email !== undefined) target.email = patch.email.trim();
  const changed: string[] = [];
  if (before.roles !== target.roles.join(", ")) changed.push(`роли: ${before.roles} → ${target.roles.join(", ")}`);
  if (before.active !== target.active) changed.push(target.active ? "доступ включён" : "доступ отключён");
  if (before.conducts !== target.conducts) changed.push(target.conducts ? "проводит просмотры" : "не проводит просмотры");
  if (before.properties !== target.properties.join(", ")) changed.push(`объекты: ${target.properties.join(", ") || "нет"}`);
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, toStaff: staffId, kind: "staff", text: `Сотрудник «${target.name}»: ${changed.join("; ") || "данные изменены"}.`, internal: true });
  return { ok: true, state, staffId };
}

/* ------------------------------------------------------------------ */
/* The six functions of responsibility                                   */
/* ------------------------------------------------------------------ */

/**
 * Recorded apart (OWNER «EMPLOYEE MANAGEMENT» §2): who accepted the enquiry · who leads the chat · who answers for the client ·
 * who confirmed the visit · who conducts the viewing · who leads the commercial negotiations. One employee may hold several of
 * them; each can be handed to another employee; every assignment is a line of the journal.
 */
export type Duty = "owner" | "negotiator" | "chat" | "viewing";
export const dutyLabel: Record<Duty, string> = { owner: "отвечает за клиента", negotiator: "ведёт переговоры", chat: "ведёт чат", viewing: "проводит просмотр" };

/** assign the functions of one client to an employee: the client, the negotiations, the client's open dialogues */
export const assignDuties = (current: DeskState, clientId: string, duties: Duty[], toStaff: string, note: string, by: string, nowMs: number) =>
  withClient(current, clientId, (state, client) => {
    const done: string[] = [];
    const from = new Set<string>();
    if (duties.includes("owner") && client.ownerId !== toStaff) { if (client.ownerId) from.add(client.ownerId); client.ownerId = toStaff; done.push(dutyLabel.owner); }
    if (duties.includes("negotiator") && client.negotiatorId !== toStaff) { if (client.negotiatorId) from.add(client.negotiatorId); client.negotiatorId = toStaff; done.push(dutyLabel.negotiator); }
    if (duties.includes("chat")) {
      const talks = state.conversations.filter((talk) => talk.clientId === clientId && talk.status !== "closed" && talk.assigneeId !== toStaff);
      for (const talk of talks) { if (talk.assigneeId) from.add(talk.assigneeId); talk.assigneeId = toStaff; if (talk.status === "new") talk.status = "progress"; }
      if (talks.length) done.push(dutyLabel.chat);
    }
    if (!done.length) return;
    const names = [...from].map((id) => nameOf(state, id)).join(", ");
    push(state, { at: nowMs, actor: by, clientId, visitId: null, fromStaff: [...from][0] ?? null, toStaff, kind: "transfer", text: `${nameOf(state, toStaff)}: ${done.join(", ")}${names ? ` (ранее: ${names})` : ""}${note ? `. ${note}` : "."}`, internal: true });
  });

export type HandOver = { clients: number; negotiations: number; chats: number; visits: number; visitsLeft: number };

/** what an employee holds now — the cabinet shows it before a transfer or a deactivation */
export function dutiesOf(state: DeskState, staffId: string, nowMs: number): HandOver {
  return {
    clients: state.clients.filter((client) => client.ownerId === staffId && !["won", "lost"].includes(client.stage)).length,
    negotiations: state.clients.filter((client) => client.negotiatorId === staffId && !["won", "lost"].includes(client.stage)).length,
    chats: state.conversations.filter((talk) => talk.assigneeId === staffId && talk.status !== "closed").length,
    visits: state.visits.filter((visit) => visit.staffId === staffId && ["requested", "confirmed"].includes(visit.status) && visit.endUtc > nowMs).length,
    visitsLeft: 0,
  };
}

/**
 * Everything one employee holds goes to another (a leave, a change of duties): the chosen functions of every open client, dialogue
 * and coming viewing. A viewing moves only when the receiver is free at that time — the engine decides; the rest stay and are
 * counted, so nobody is double-booked by a transfer. One line of the journal names what moved.
 */
export function handOver(current: DeskState, fromStaff: string, toStaff: string, duties: Duty[], note: string, by: string, nowMs: number): { state: DeskState; moved: HandOver } {
  const moved: HandOver = { clients: 0, negotiations: 0, chats: 0, visits: 0, visitsLeft: 0 };
  if (fromStaff === toStaff) return { state: current, moved };
  let state = clone(current);
  if (duties.includes("owner")) for (const client of state.clients) if (client.ownerId === fromStaff && !["won", "lost"].includes(client.stage)) { client.ownerId = toStaff; moved.clients += 1; }
  if (duties.includes("negotiator")) for (const client of state.clients) if (client.negotiatorId === fromStaff && !["won", "lost"].includes(client.stage)) { client.negotiatorId = toStaff; moved.negotiations += 1; }
  if (duties.includes("chat")) for (const talk of state.conversations) if (talk.assigneeId === fromStaff && talk.status !== "closed") { talk.assigneeId = toStaff; moved.chats += 1; }
  if (duties.includes("viewing")) {
    for (const visit of state.visits.filter((item) => item.staffId === fromStaff && ["requested", "confirmed"].includes(item.status) && item.endUtc > nowMs)) {
      const check = book(snapshotOf(state), { propertyId: visit.propertyId, startUtc: visit.startUtc, staffId: toStaff, ignoreVisitId: visit.id, internal: true }, Math.min(nowMs, visit.startUtc));
      if (!check.ok) { moved.visitsLeft += 1; continue; }
      state = clone(state);
      const target = state.visits.find((item) => item.id === visit.id);
      if (target) { target.staffId = toStaff; target.updatedAt = nowMs; moved.visits += 1; }
    }
  }
  const parts = [moved.clients ? `клиентов: ${moved.clients}` : "", moved.negotiations ? `переговоров: ${moved.negotiations}` : "", moved.chats ? `диалогов: ${moved.chats}` : "", moved.visits ? `просмотров: ${moved.visits}` : "", moved.visitsLeft ? `просмотров не передано (получатель занят): ${moved.visitsLeft}` : ""].filter(Boolean);
  push(state, { at: nowMs, actor: by, clientId: null, visitId: null, fromStaff, toStaff, kind: "transfer", text: `Ответственность передана: ${nameOf(state, fromStaff)} → ${nameOf(state, toStaff)}. ${parts.join("; ") || "передавать было нечего"}${note ? `. ${note}` : "."}`, internal: true });
  return { state, moved };
}
