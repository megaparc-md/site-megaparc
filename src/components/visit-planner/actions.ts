"use client";

import { deskStore, eraseClientRemote, eraseConversationRemote, refuseDesk, sendDesk, serverMode, type DeskCall, type DeskOutcome } from "@/components/visit-planner/remote";
import * as store from "@/components/visit-planner/store";
import { cleanFinance } from "@/components/commercial-desk/lost-deals";

/**
 * The actions of the cabinet in BOTH modes, with the signatures of the store. The demonstration (no endpoint) works on the browser's
 * own record exactly as before. In the working mode every action returns the same optimistic state for the screen and sends the
 * agreed server call(s) in order — one queue, so two actions never overtake each other; the server's answer decides and the working
 * set is read again. The components import their actions from here, never from the store directly.
 */
export * from "@/components/visit-planner/store";

/** an action's calls, or its refusal before anything is sent (a record it names was made on this screen and the server did not save it) */
type Built = DeskCall[] | { refuse: string; code: string };
let queue: Promise<unknown> = Promise.resolve();
/**
 * ONE queue for every call. An action's calls are BUILT when its turn comes, after every earlier action has had the server's answer — so an
 * action on a record an earlier action created goes to the server's own id (below). `after` reads the outcome before the next action is built.
 */
function enqueue(build: () => Built, after?: (outcome: DeskOutcome) => void): Promise<DeskOutcome> {
  const job = queue.then(async () => {
    const calls = build();
    const outcome = Array.isArray(calls) ? await sendDesk(calls) : await refuseDesk(calls.refuse, calls.code);
    after?.(outcome);
    return outcome;
  });
  queue = job.catch(() => undefined);
  return job;
}
const send = (build: () => Built) => { if (serverMode) void enqueue(build).catch(() => undefined); };
/** an id the server knows (the last working set it sent) — an optimistic id is never sent */
const known = (kind: "clients" | "visits" | "conversations" | "staff" | "opportunities", id: string | null | undefined) => Boolean(id) && Boolean((deskStore.get().state?.[kind] as { id: string }[] | undefined)?.some((item) => item.id === id));

/*
 * (P3, 10.12.2026) A record made on this screen (a card, a visit, a commercial opportunity, an employee) carries the store's local id until
 * the server answers with its own. Its creation is in the queue, so an action on it — queued after — is built once that answer is in: the
 * call goes to the server's id; if the server did not save the record (or keeps it out of this employee's scope), the action is refused in
 * the error band with the reason. Nothing is dropped in silence; no call ever carries an id the server never gave.
 */
type Saved = { id: string } | { code: string };
const made = new Map<string, Saved>();
/** the server's id of a record made on this screen (a card opened by its local id stays open on the server's record); null — not (yet) saved */
export const serverIdOf = (id: string | null | undefined): string | null => { const ref = id ? made.get(id) : undefined; return ref && "id" in ref ? ref.id : null; };
/** the id to send: the server's own; undefined — a record made here the server did not save */
const idOf = (id: string): string | undefined => { const ref = made.get(id); return !ref ? id : "id" in ref ? ref.id : undefined; };
/** the calls of an action on records: every id goes to the server's own — or the whole action is refused, worded by its own label */
function on(ids: string[], build: (...ids: string[]) => DeskCall[]): Built {
  const lost = ids.map((id) => made.get(id)).find((ref): ref is { code: string } => Boolean(ref) && !("id" in (ref as Saved)));
  if (!lost) return build(...ids.map((id) => idOf(id) ?? id));
  const calls = build(...ids);
  return calls.length ? { refuse: calls[0].label, code: lost.code } : [];
}
/** an optional id (the context of a call, never its subject): the server's own, or left out when the record was not saved */
const soft = (id: string | null | undefined) => (id ? idOf(id) : undefined);
/** a create: its local id waits for the server's answer (read by `answerId`); a refusal or nothing sent — the record was not saved */
function saved(local: string, outcome: DeskOutcome, answerId: (answer: Record<string, unknown>) => Saved | null) {
  const answer = outcome.ok ? (outcome.answers[0] as Record<string, unknown> | undefined) : undefined;
  made.set(local, (answer && answerId(answer)) || { code: "unsaved" });
}
const idFrom = (key: string) => (answer: Record<string, unknown>): Saved | null => (typeof answer[key] === "string" && answer[key] ? { id: answer[key] as string } : answer.inScope === false ? { code: "scope" } : null);

function wrap<A extends unknown[], R>(fn: (...args: A) => R, calls: (args: A, result: R) => Built): (...args: A) => R {
  return (...args: A) => {
    const result = fn(...args);
    send(() => calls(args, result));
    return result;
  };
}
/** a create action: `local` names the record(s) the store made, `answer` reads the server's id(s) from its answer */
function create<A extends unknown[], R>(fn: (...args: A) => R, calls: (args: A, result: R) => Built, local: (args: A, result: R) => [string, (answer: Record<string, unknown>) => Saved | null][]): (...args: A) => R {
  return (...args: A) => {
    const result = fn(...args);
    if (!serverMode) return result;
    // a record the server already holds (an existing card the store matched) is not new
    const records = local(args, result).filter(([id]) => id && !(["clients", "visits", "opportunities", "staff"] as const).some((kind) => known(kind, id)));
    // until the answer: an action on the record waits in the queue; read as «not saved» only if the creation never ran
    for (const [id] of records) if (!made.has(id)) made.set(id, { code: "unsaved" });
    // a record an earlier create already saved keeps its server id (a visit on a card made just before); one not saved takes this answer's
    void enqueue(() => calls(args, result), (outcome) => { for (const [id, read] of records) if (!serverIdOf(id)) saved(id, outcome, read); }).catch(() => undefined);
    return result;
  };
}

/* ---------------- visits ---------------- */
export const requestVisit = create(store.requestVisit, ([, input], result) => {
  if (!result.ok || !input.by) return [];
  // a card made on this screen goes as the server's id; one not saved (or never sent) goes as the client's details, as before — the server decides
  const clientId = input.clientId ? (known("clients", input.clientId) ? input.clientId : serverIdOf(input.clientId)) : null;
  return [{
    method: "POST", path: "/v1/desk/visits", label: "создание визита",
    body: {
      propertyId: input.propertyId, start: input.startUtc, staffId: soft(input.staffId), conversationId: known("conversations", input.conversationId) ? input.conversationId : undefined,
      source: input.source, locale: input.locale, note: input.note,
      ...(clientId ? { clientId } : { client: { name: input.name, company: input.company, phone: input.phone, email: input.email, locale: input.locale, propertyId: input.propertyId } }),
    },
  }];
}, ([, input], result) => (result.ok && input.by ? [[result.visit.id, idFrom("id")], [result.visit.clientId, idFrom("clientId")]] : []));
export const confirmVisit = wrap(store.confirmVisit, ([, id]) => on([id], (visit) => [{ method: "POST", path: `/v1/desk/visits/${visit}/confirm`, label: "подтверждение" }]));
export const declineVisit = wrap(store.declineVisit, ([, id, , message]) => on([id], (visit) => [{ method: "POST", path: `/v1/desk/visits/${visit}/decline`, body: { message }, label: "отклонение" }]));
export const cancelVisit = wrap(store.cancelVisit, ([, id, , message]) => on([id], (visit) => [{ method: "POST", path: `/v1/desk/visits/${visit}/cancel`, body: { message }, label: "отмена визита" }]));
export const moveVisit = wrap(store.moveVisit, ([, id, start, , , staffId], result) => (result.ok ? on([id], (visit) => [{ method: "POST", path: `/v1/desk/visits/${visit}/move`, body: { start, staffId: soft(staffId) }, label: "перенос" }]) : []));
export const assignVisit = wrap(store.assignVisit, ([, id, staffId], result) => (result.ok ? on([id, staffId], (visit, staff) => [{ method: "POST", path: `/v1/desk/visits/${visit}/assign`, body: { staffId: staff }, label: "назначение проводящего" }]) : []));
export const recordResult = wrap(store.recordResult, ([, id, outcome, text]) => on([id], (visit) => [{ method: "POST", path: `/v1/desk/visits/${visit}/result`, body: { outcome, text }, label: "результат просмотра" }]));

/* ---------------- clients ---------------- */
export const registerClient = create(store.registerClient, ([, input]) => [{
  method: "POST", path: "/v1/desk/clients", label: "карточка клиента",
  // a card made from a dialogue is linked to it by the server in the same write (the guides check of 02.12.2026: the separate link call
  // skipped a card the cabinet did not know yet, so the dialogue stayed unlinked)
  body: { name: input.name, company: input.company, phone: input.phone, email: input.email, needs: input.needs, source: input.source, locale: input.locale, propertyId: input.propertyId, conversationId: known("conversations", input.conversationId) ? input.conversationId : undefined },
}], (_args, result) => (result.existed ? [] : [[result.clientId, idFrom("clientId")]]));
export const addNote = wrap(store.addNote, ([, clientId, visitId, text]) => on([clientId], (client) => [{ method: "POST", path: `/v1/desk/clients/${client}/notes`, body: { text, visitId: soft(visitId) }, label: "комментарий" }]));
export const setNextAction = wrap(store.setNextAction, ([, clientId, text, dueUtc]) => on([clientId], (client) => [{ method: "PATCH", path: `/v1/desk/clients/${client}`, body: { nextAction: text, nextDue: dueUtc ?? undefined }, label: "следующее действие" }]));
export const sendOffer = wrap(store.sendOffer, ([, clientId, title, note, , , channel, sentAt]) => on([clientId], (client) => [{ method: "POST", path: `/v1/desk/clients/${client}/offers`, body: { title, note, channel, sentAt }, label: "отметка о переданном предложении" }]));
/** «Показать контакты» — a supervisor opens a masked card or a dialogue's contacts (the server journals it, 30 minutes) — the working mode only */
export function revealContacts(kind: "clients" | "conversations", id: string): void {
  send(() => on([id], (record) => [{ method: "POST", path: `/v1/desk/${kind}/${record}/reveal`, label: "просмотр контактов" }]));
}
/** Stage A — the administrator ends every Commercial Desk session of an employee (the server may ask for the step-up first) — the working mode only */
export function endStaffSessions(staffId: string): void {
  send(() => on([staffId], (staff) => [{ method: "DELETE", path: `/v1/desk/staff/${staff}/sessions`, label: "завершение сеансов сотрудника" }]));
}
export const setStage = wrap(store.setStage, ([, clientId, stage, reason]) => on([clientId], (client) => [{ method: "PATCH", path: `/v1/desk/clients/${client}`, body: { stage, lostReason: reason }, label: "этап переговоров" }]));
export const setOwner = wrap(store.setOwner, ([, clientId, staffId]) => on([clientId, staffId], (client, staff) => [{ method: "POST", path: `/v1/desk/clients/${client}/duties`, body: { duties: ["owner"], to: staff }, label: "ответственный" }]));
export const assignDuties = wrap(store.assignDuties, ([, clientId, duties, to, note]) => on([clientId, to], (client, staff) => [{ method: "POST", path: `/v1/desk/clients/${client}/duties`, body: { duties: duties.filter((duty) => duty !== "viewing"), to: staff, note }, label: "назначение ответственных" }]));
export const transferClient = wrap(store.transferClient, ([, clientId, to, note]) => on([clientId, to], (client, staff) => [{ method: "POST", path: `/v1/desk/clients/${client}/duties`, body: { duties: ["owner", "chat"], to: staff, note }, label: "передача клиента" }]));
export const mergeClients = wrap(store.mergeClients, ([, from, into]) => on([from, into], (source, target) => [{ method: "POST", path: `/v1/desk/clients/${source}/merge`, body: { into: target }, label: "объединение карточек" }]));
export const keepApart = wrap(store.keepApart, ([, clientId]) => on([clientId], (client) => [{ method: "POST", path: `/v1/desk/clients/${client}/apart`, label: "разные клиенты" }]));
/** the working mode shows server-verified links only — nothing to send */
export const verifyLink = store.verifyLink;
/** «Удалить данные клиента» — the working mode only (the demonstration has no such action); in the same queue as every other call */
export function eraseClient(clientId: string): Promise<void> {
  if (!serverMode) return Promise.resolve();
  // a card made on this screen is erased by the server's id; one the server did not save has nothing to erase there — said, not skipped
  const job = queue.then(async () => {
    const id = idOf(clientId);
    const ref = made.get(clientId);
    if (id) await eraseClientRemote(id);
    else await refuseDesk("удаление данных клиента", ref && "code" in ref ? ref.code : "unsaved");
  });
  queue = job.catch(() => undefined);
  return job;
}
/** «Удалить диалог по запросу клиента» — a 999.md dialogue without a card, the administrator, the working mode only (Codex P1-999-05) */
export function eraseConversation(conversationId: string): Promise<void> {
  if (!serverMode) return Promise.resolve();
  const job = queue.then(() => eraseConversationRemote(conversationId));
  queue = job.catch(() => undefined);
  return job;
}

/* ---------------- commercial opportunities (OWNER «LOST DEALS MANAGEMENT & COMMERCIAL INTELLIGENCE», 04.12.2026) ---------------- */
// sent only to a server that knows them (the record carries opportunities): an older server never gets a call it cannot answer
const opportunitiesOn = () => Array.isArray(deskStore.get().state?.opportunities);
export const addOpportunity = create(store.addOpportunity, ([, clientId, input], result) => (result.ok && opportunitiesOn() ? on([clientId], (client) => [{
  method: "POST", path: `/v1/desk/clients/${client}/opportunities`, label: "коммерческая возможность",
  body: { propertyId: input.propertyId, unit: input.unit || undefined, category: input.category || undefined, area: input.area ?? undefined },
}]) : []), (_args, result) => (result.ok && result.id ? [[result.id, idFrom("id")]] : []));
export const editOpportunity = wrap(store.editOpportunity, ([, id, patch], result) => (result.ok && opportunitiesOn() ? on([id], (opportunity) => [{
  method: "PATCH", path: `/v1/desk/opportunities/${opportunity}`, label: "коммерческая возможность",
  body: { ...patch, ...(patch.finance !== undefined ? { finance: cleanFinance(patch.finance) } : {}) },
}]) : []));
export const closeOpportunity = wrap(store.closeOpportunity, ([, id, input], result) => (result.ok && opportunitiesOn() ? on([id], (opportunity) => [{
  method: "POST", path: `/v1/desk/opportunities/${opportunity}/close`, label: "итог переговоров",
  body: { outcome: input.outcome, primaryReason: input.primaryReason || undefined, secondaryReasons: input.secondaryReasons?.length ? input.secondaryReasons : undefined, reasonBasis: input.reasonBasis ?? undefined, note: input.note?.trim() || undefined, finance: cleanFinance(input.finance) ?? undefined, nextContactAt: input.outcome === "postponed" ? input.nextContactAt ?? undefined : undefined, closedAt: input.closedAt },
}]) : []));
export const reopenOpportunity = wrap(store.reopenOpportunity, ([, id, note], result) => (result.ok && opportunitiesOn() ? on([id], (opportunity) => [{ method: "POST", path: `/v1/desk/opportunities/${opportunity}/reopen`, body: { note: note.trim() || undefined }, label: "возобновление переговоров" }]) : []));

/* ---------------- the schedule ---------------- */
export const addBlock = wrap(store.addBlock, ([, block]) => [{ method: "POST", path: "/v1/desk/blocks", body: { propertyId: block.propertyId ?? undefined, staffId: block.staffId ?? undefined, date: block.date, from: block.from, to: block.to, reason: block.reason }, label: "блокировка времени" }]);
export const removeBlock = wrap(store.removeBlock, ([, id]) => [{ method: "DELETE", path: `/v1/desk/blocks/${id}`, label: "снятие блокировки" }]);
export const updateConfig = wrap(store.updateConfig, ([current, patch]) => {
  const calls: DeskCall[] = [];
  if (patch.holidays) {
    const before = new Set(current.config.holidays.map((item) => item.date));
    const after = new Set(patch.holidays.map((item) => item.date));
    for (const item of patch.holidays) if (!before.has(item.date)) calls.push({ method: "POST", path: "/v1/desk/holidays", body: { date: item.date, name: item.name }, label: "нерабочий день" });
    for (const date of before) if (!after.has(date)) calls.push({ method: "DELETE", path: `/v1/desk/holidays/${date}`, label: "нерабочий день" });
  }
  const rest = Object.fromEntries(Object.entries(patch).filter(([key]) => key !== "holidays" && key !== "timezone"));
  if (Object.keys(rest).length) calls.push({ method: "PUT", path: "/v1/desk/schedule", body: rest, label: "параметры записи" });
  return calls;
});

/* ---------------- employees ---------------- */
export const addStaff = create(store.addStaff, ([, input], result) => (result.ok ? [{ method: "POST", path: "/v1/desk/staff", body: input, label: "новый сотрудник" }] : []), (_args, result) => (result.ok ? [[result.staffId, idFrom("id")]] : []));
export const editStaff = wrap(store.editStaff, ([, id, patch], result) => (result.ok ? on([id], (staff) => [{ method: "PATCH", path: `/v1/desk/staff/${staff}`, body: patch, label: "сотрудник" }]) : []));
export const updateStaff = wrap(store.updateStaff, ([current, local, patch]) => on([local], (id) => {
  const calls: DeskCall[] = [];
  const person = current.staff.find((item) => item.id === local);
  if ("week" in patch) calls.push({ method: "PUT", path: `/v1/desk/staff/${id}/hours`, body: { week: patch.week ?? {} }, label: "личные часы" });
  if (patch.timeOff && person) {
    const ids = (list: { id?: string }[]) => new Set(list.map((item) => item.id).filter(Boolean));
    const after = ids(patch.timeOff as { id?: string }[]);
    for (const off of patch.timeOff as { id?: string; from: string; to: string; reason: string }[]) if (!off.id) calls.push({ method: "POST", path: `/v1/desk/staff/${id}/time-off`, body: { from: off.from, to: off.to, reason: off.reason }, label: "отсутствие" });
    for (const offId of ids(person.timeOff as { id?: string }[])) if (!after.has(offId)) calls.push({ method: "DELETE", path: `/v1/desk/staff/${id}/time-off/${offId}`, label: "отсутствие" });
  }
  const rest = Object.fromEntries(Object.entries(patch).filter(([key]) => !["week", "timeOff"].includes(key)));
  if (Object.keys(rest).length) calls.push({ method: "PATCH", path: `/v1/desk/staff/${id}`, body: rest, label: "сотрудник" });
  return calls;
}));
export const handOver = wrap(store.handOver, ([, from, to, duties, note]) => on([from, to], (source, target) => [{ method: "POST", path: `/v1/desk/staff/${source}/handover`, body: { to: target, duties, note }, label: "передача ответственности" }]));

/* ---------------- the chat ---------------- */
export const acceptConversation = wrap(store.acceptConversation, ([, id]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/accept`, label: "принятие обращения" }]);
/** the request id of a reply: the server stores it as «desk:<id>» and takes a repeat of the same id once (the answer lost on the way) */
export const newRequestId = () => `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(2)).join("")}`;
const replyCall = (id: string, text: string, requestId: string): DeskCall => ({ method: "POST", path: `/v1/desk/conversations/${id}/messages`, body: { text, clientId: requestId }, label: "ответ клиенту" });
const noteCall = (id: string, text: string): DeskCall => ({ method: "POST", path: `/v1/desk/conversations/${id}/notes`, body: { text }, label: "комментарий" });
export const replyConversation = wrap(store.replyConversation, ([, id, body]) => [replyCall(id, body, newRequestId())]);
/**
 * (P2, 10.12.2026) The chat's composer in the working mode: the reply and the internal note wait for the server — nothing is shown as sent
 * before its 2xx; a refusal comes back as the worded line for the composer (the text goes back into the field). The same request id sent
 * again after a refusal is taken once by the server (a lost answer never makes two messages to the client).
 */
export const sendReply = (conversationId: string, text: string, requestId: string): Promise<DeskOutcome> => enqueue(() => [replyCall(conversationId, text, requestId)]);
export const sendNote = (conversationId: string, text: string): Promise<DeskOutcome> => enqueue(() => [noteCall(conversationId, text)]);
export const assignConversation = wrap(store.assignConversation, ([, id, staffId]) => on([staffId], (staff) => [{ method: "POST", path: `/v1/desk/conversations/${id}/assign`, body: { staffId: staff }, label: "оператор диалога" }]));
export const setConversationStatus = wrap(store.setConversationStatus, ([, id, status]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/status`, body: { status }, label: "статус диалога" }]);
export const noteConversation = wrap(store.noteConversation, ([, id, text]) => [noteCall(id, text)]);
// a card made from this dialogue was linked by the server in its own write: the link is sent only when the dialogue is not on that card yet
export const linkConversation = wrap(store.linkConversation, ([, id, clientId]) => on([clientId], (client) => (deskStore.get().state?.conversations.find((talk) => talk.id === id)?.clientId === client ? [] : [{ method: "POST", path: `/v1/desk/conversations/${id}/link`, body: { clientId: client }, label: "связь с карточкой" }])));

