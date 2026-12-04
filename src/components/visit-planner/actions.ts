"use client";

import { deskStore, eraseClientRemote, eraseConversationRemote, sendDesk, serverMode, type DeskCall } from "@/components/visit-planner/remote";
import * as store from "@/components/visit-planner/store";
import { cleanFinance } from "@/components/commercial-desk/lost-deals";

/**
 * The actions of the cabinet in BOTH modes, with the signatures of the store. The demonstration (no endpoint) works on the browser's
 * own record exactly as before. In the working mode every action returns the same optimistic state for the screen and sends the
 * agreed server call(s) in order — one queue, so two actions never overtake each other; the server's answer decides and the working
 * set is read again. The components import their actions from here, never from the store directly.
 */
export * from "@/components/visit-planner/store";

let queue: Promise<void> = Promise.resolve();
const send = (calls: DeskCall[]) => { if (!serverMode || !calls.length) return; queue = queue.then(() => sendDesk(calls)).catch(() => undefined); };
/** an id the server knows (the last working set it sent) — an optimistic id is never sent */
const known = (kind: "clients" | "visits" | "conversations" | "staff" | "opportunities", id: string | null | undefined) => Boolean(id) && Boolean((deskStore.get().state?.[kind] as { id: string }[] | undefined)?.some((item) => item.id === id));

function wrap<A extends unknown[], R>(fn: (...args: A) => R, calls: (args: A, result: R) => DeskCall[]): (...args: A) => R {
  return (...args: A) => {
    const result = fn(...args);
    if (serverMode) send(calls(args, result));
    return result;
  };
}

/* ---------------- visits ---------------- */
export const requestVisit = wrap(store.requestVisit, ([, input], result) => (!result.ok || !input.by ? [] : [{
  method: "POST", path: "/v1/desk/visits", label: "создание визита",
  body: {
    propertyId: input.propertyId, start: input.startUtc, staffId: input.staffId ?? undefined, conversationId: known("conversations", input.conversationId) ? input.conversationId : undefined,
    source: input.source, locale: input.locale, note: input.note,
    ...(known("clients", input.clientId) ? { clientId: input.clientId } : { client: { name: input.name, company: input.company, phone: input.phone, email: input.email, locale: input.locale, propertyId: input.propertyId } }),
  },
}]));
export const confirmVisit = wrap(store.confirmVisit, ([, id]) => [{ method: "POST", path: `/v1/desk/visits/${id}/confirm`, label: "подтверждение" }]);
export const declineVisit = wrap(store.declineVisit, ([, id, , message]) => [{ method: "POST", path: `/v1/desk/visits/${id}/decline`, body: { message }, label: "отклонение" }]);
export const cancelVisit = wrap(store.cancelVisit, ([, id, , message]) => [{ method: "POST", path: `/v1/desk/visits/${id}/cancel`, body: { message }, label: "отмена визита" }]);
export const moveVisit = wrap(store.moveVisit, ([, id, start, , , staffId], result) => (result.ok ? [{ method: "POST", path: `/v1/desk/visits/${id}/move`, body: { start, staffId: staffId ?? undefined }, label: "перенос" }] : []));
export const assignVisit = wrap(store.assignVisit, ([, id, staffId], result) => (result.ok ? [{ method: "POST", path: `/v1/desk/visits/${id}/assign`, body: { staffId }, label: "назначение проводящего" }] : []));
export const recordResult = wrap(store.recordResult, ([, id, outcome, text]) => [{ method: "POST", path: `/v1/desk/visits/${id}/result`, body: { outcome, text }, label: "результат просмотра" }]);

/* ---------------- clients ---------------- */
export const registerClient = wrap(store.registerClient, ([, input]) => [{
  method: "POST", path: "/v1/desk/clients", label: "карточка клиента",
  // a card made from a dialogue is linked to it by the server in the same write (the guides check of 02.12.2026: the separate link call
  // skipped a card the cabinet did not know yet, so the dialogue stayed unlinked)
  body: { name: input.name, company: input.company, phone: input.phone, email: input.email, needs: input.needs, source: input.source, locale: input.locale, propertyId: input.propertyId, conversationId: known("conversations", input.conversationId) ? input.conversationId : undefined },
}]);
export const addNote = wrap(store.addNote, ([, clientId, visitId, text]) => (known("clients", clientId) ? [{ method: "POST", path: `/v1/desk/clients/${clientId}/notes`, body: { text, visitId: visitId ?? undefined }, label: "комментарий" }] : []));
export const setNextAction = wrap(store.setNextAction, ([, clientId, text, dueUtc]) => [{ method: "PATCH", path: `/v1/desk/clients/${clientId}`, body: { nextAction: text, nextDue: dueUtc ?? undefined }, label: "следующее действие" }]);
export const sendOffer = wrap(store.sendOffer, ([, clientId, title, note, , , channel, sentAt]) => [{ method: "POST", path: `/v1/desk/clients/${clientId}/offers`, body: { title, note, channel, sentAt }, label: "отметка о переданном предложении" }]);
/** «Показать контакты» — a supervisor opens a masked card or a dialogue's contacts (the server journals it, 30 minutes) — the working mode only */
export function revealContacts(kind: "clients" | "conversations", id: string): void {
  send([{ method: "POST", path: `/v1/desk/${kind}/${id}/reveal`, label: "просмотр контактов" }]);
}
/** Stage A — the administrator ends every Commercial Desk session of an employee (the server may ask for the step-up first) — the working mode only */
export function endStaffSessions(staffId: string): void {
  send([{ method: "DELETE", path: `/v1/desk/staff/${staffId}/sessions`, label: "завершение сеансов сотрудника" }]);
}
export const setStage = wrap(store.setStage, ([, clientId, stage, reason]) => [{ method: "PATCH", path: `/v1/desk/clients/${clientId}`, body: { stage, lostReason: reason }, label: "этап переговоров" }]);
export const setOwner = wrap(store.setOwner, ([, clientId, staffId]) => [{ method: "POST", path: `/v1/desk/clients/${clientId}/duties`, body: { duties: ["owner"], to: staffId }, label: "ответственный" }]);
export const assignDuties = wrap(store.assignDuties, ([, clientId, duties, to, note]) => [{ method: "POST", path: `/v1/desk/clients/${clientId}/duties`, body: { duties: duties.filter((duty) => duty !== "viewing"), to, note }, label: "назначение ответственных" }]);
export const transferClient = wrap(store.transferClient, ([, clientId, to, note]) => [{ method: "POST", path: `/v1/desk/clients/${clientId}/duties`, body: { duties: ["owner", "chat"], to, note }, label: "передача клиента" }]);
export const mergeClients = wrap(store.mergeClients, ([, from, into]) => [{ method: "POST", path: `/v1/desk/clients/${from}/merge`, body: { into }, label: "объединение карточек" }]);
export const keepApart = wrap(store.keepApart, ([, clientId]) => [{ method: "POST", path: `/v1/desk/clients/${clientId}/apart`, label: "разные клиенты" }]);
/** the working mode shows server-verified links only — nothing to send */
export const verifyLink = store.verifyLink;
/** «Удалить данные клиента» — the working mode only (the demonstration has no such action); in the same queue as every other call */
export function eraseClient(clientId: string): Promise<void> {
  if (!serverMode) return Promise.resolve();
  const job = queue.then(() => eraseClientRemote(clientId));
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
export const addOpportunity = wrap(store.addOpportunity, ([, clientId, input], result) => (result.ok && known("clients", clientId) && Array.isArray(deskStore.get().state?.opportunities) ? [{
  method: "POST", path: `/v1/desk/clients/${clientId}/opportunities`, label: "коммерческая возможность",
  body: { propertyId: input.propertyId, unit: input.unit || undefined, category: input.category || undefined, area: input.area ?? undefined },
}] : []));
export const editOpportunity = wrap(store.editOpportunity, ([, id, patch], result) => (result.ok && known("opportunities", id) ? [{
  method: "PATCH", path: `/v1/desk/opportunities/${id}`, label: "коммерческая возможность",
  body: { ...patch, ...(patch.finance !== undefined ? { finance: cleanFinance(patch.finance) } : {}) },
}] : []));
export const closeOpportunity = wrap(store.closeOpportunity, ([, id, input], result) => (result.ok && known("opportunities", id) ? [{
  method: "POST", path: `/v1/desk/opportunities/${id}/close`, label: "итог переговоров",
  body: { outcome: input.outcome, primaryReason: input.primaryReason || undefined, secondaryReasons: input.secondaryReasons?.length ? input.secondaryReasons : undefined, reasonBasis: input.reasonBasis ?? undefined, note: input.note?.trim() || undefined, finance: cleanFinance(input.finance) ?? undefined, nextContactAt: input.outcome === "postponed" ? input.nextContactAt ?? undefined : undefined, closedAt: input.closedAt },
}] : []));
export const reopenOpportunity = wrap(store.reopenOpportunity, ([, id, note], result) => (result.ok && known("opportunities", id) ? [{ method: "POST", path: `/v1/desk/opportunities/${id}/reopen`, body: { note: note.trim() || undefined }, label: "возобновление переговоров" }] : []));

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
export const addStaff = wrap(store.addStaff, ([, input], result) => (result.ok ? [{ method: "POST", path: "/v1/desk/staff", body: input, label: "новый сотрудник" }] : []));
export const editStaff = wrap(store.editStaff, ([, id, patch], result) => (result.ok ? [{ method: "PATCH", path: `/v1/desk/staff/${id}`, body: patch, label: "сотрудник" }] : []));
export const updateStaff = wrap(store.updateStaff, ([current, id, patch]) => {
  const calls: DeskCall[] = [];
  const person = current.staff.find((item) => item.id === id);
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
});
export const handOver = wrap(store.handOver, ([, from, to, duties, note]) => [{ method: "POST", path: `/v1/desk/staff/${from}/handover`, body: { to, duties, note }, label: "передача ответственности" }]);

/* ---------------- the chat ---------------- */
export const acceptConversation = wrap(store.acceptConversation, ([, id]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/accept`, label: "принятие обращения" }]);
export const replyConversation = wrap(store.replyConversation, ([, id, body]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/messages`, body: { text: body, clientId: `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(2)).join("")}` }, label: "ответ клиенту" }]);
export const assignConversation = wrap(store.assignConversation, ([, id, staffId]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/assign`, body: { staffId }, label: "оператор диалога" }]);
export const setConversationStatus = wrap(store.setConversationStatus, ([, id, status]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/status`, body: { status }, label: "статус диалога" }]);
export const noteConversation = wrap(store.noteConversation, ([, id, text]) => [{ method: "POST", path: `/v1/desk/conversations/${id}/notes`, body: { text }, label: "комментарий" }]);
export const linkConversation = wrap(store.linkConversation, ([, id, clientId]) => (known("clients", clientId) ? [{ method: "POST", path: `/v1/desk/conversations/${id}/link`, body: { clientId }, label: "связь с карточкой" }] : []));

