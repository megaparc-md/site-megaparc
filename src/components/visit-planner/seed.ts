import { proposedSchedule } from "@/data/visit-planner";
import { addDays, fromZoned, isHoliday, toZoned, weekdayOf, type DealStage, type LocalDate, type ScheduleConfig, type Staff, type VisitSource, type VisitStatus } from "@/lib/visits/engine";
import type { ChatStatus, DemoClient, DemoVisit, DeskState, EventKind, Locale, StaffCard } from "@/components/visit-planner/store";
import { derivedOpportunities, type Opportunity, type Outcome } from "@/components/commercial-desk/lost-deals";
import type { ActionRow, LeasingRows } from "@/components/commercial-desk/funnel";

/**
 * VISIT PLANNER — THE DEMONSTRATION SEED (OWNER preview only). Every person, client, visit and dialogue below is invented and marked
 * «ТЕСТ» / «демо». The production edition aliases this module to src/editions/production/visit-seed.ts (next.config.ts): a working
 * build never carries it — its cabinet and planner read the server.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** the number of a demonstration request (marked TEST); the production stub has no test numbers */
export const refOf = (seq: number) => `TEST-V-${String(seq).padStart(4, "0")}`;

/**
 * DEMONSTRATION STAFF — roles, never people: NO EMPLOYEE NAME LIVES IN THE SOURCE CODE (OWNER «COMMERCIAL DESK V2 · EMPLOYEE
 * MANAGEMENT», 2026-11-30). The administrator adds the real employees in the Commercial Desk («Сотрудники и права доступа») — their
 * names, roles, properties, schedule and availability are data of the base, never of this file. These rows only fill the OWNER
 * preview so that every role and a person with two roles can be tried.
 */
const demoStaff: Staff[] = [
  { id: "s-admin", name: "Администратор · демо", roles: ["administrator"], conducts: false, active: true, properties: [], timeOff: [] },
  { id: "s-m1", name: "Коммерческий менеджер · демо 1", roles: ["manager"], conducts: true, active: true, properties: ["moscova-20"], timeOff: [] },
  { id: "s-m2", name: "Коммерческий менеджер · демо 2", roles: ["manager", "operator"], conducts: true, active: true, properties: ["moscova-20"], timeOff: [] },
  { id: "s-ps", name: "Специалист по объекту · демо", roles: ["specialist"], conducts: true, active: true, properties: ["moscova-20"], timeOff: [] },
  { id: "s-op", name: "Оператор чата · демо", roles: ["operator"], conducts: false, active: true, properties: [], timeOff: [] },
  { id: "s-mgmt", name: "Руководство · демо", roles: ["management"], conducts: false, active: true, properties: [], timeOff: [] },
];

/* ------------------------------------------------------------------ */
/* Seed — invented, marked «ТЕСТ», placed around today                  */
/* ------------------------------------------------------------------ */

const isWorkday = (config: ScheduleConfig, date: LocalDate) => Boolean(config.week[weekdayOf(date)]?.length) && !isHoliday(config, date);

/** the n-th working day after (n > 0) or before (n < 0) a date; n = 0 → the date itself if it is a working day, else the next one */
function workday(config: ScheduleConfig, from: LocalDate, n: number): LocalDate {
  let date = from;
  if (n === 0) { while (!isWorkday(config, date)) date = addDays(date, 1); return date; }
  const step = n > 0 ? 1 : -1;
  for (let left = Math.abs(n); left > 0;) { date = addDays(date, step); if (isWorkday(config, date)) left -= 1; }
  return date;
}

export function seedState(nowMs: number): DeskState {
  const config: ScheduleConfig = JSON.parse(JSON.stringify(proposedSchedule));
  const today = toZoned(nowMs, config.timezone).date;
  // the second demonstration manager is away for three working days next week — time off is seen in the calendar
  const offFrom = workday(config, today, 6);
  const staff: StaffCard[] = demoStaff.map((person, index) => ({
    ...person, roles: [...person.roles], properties: [...person.properties],
    timeOff: person.id === "s-m2" ? [{ from: offFrom, to: workday(config, offFrom, 2), reason: "Отпуск (демо)" }] : [],
    publicName: "менеджер MEGAPARC", telegramId: `TEST-${1000 + index}`, email: `staff${index + 1}@example.com`, createdAt: nowMs - 30 * DAY,
  }));
  const state: DeskState = { v: 0, seedDay: today, config, staff, blocks: [], clients: [], visits: [], events: [], offers: [], enquiries: [], conversations: [], messages: [], seq: 0 };
  const M = "moscova-20";
  const at = (date: LocalDate, time: string) => fromZoned(date, time, config.timezone) as number;
  const len = config.visitMinutes * 60_000;

  const client = (name: string, company: string, n: number, source: VisitSource, stage: DealStage, ownerId: string | null, needs: string, createdAt: number, locale: Locale = "ru"): DemoClient => {
    const record: DemoClient = {
      id: `c-${n}`, name, company, phone: `+373 00 000 0${String(n).padStart(2, "0")}`, email: `test${n}@example.com`, locale, propertyId: M, source, stage, ownerId, needs,
      nextAction: null, createdAt, lostReason: "", links: [{ channel: source, label: source === "phone" ? "звонок" : source === "telegram" ? "Telegram · тема ТЕСТ" : source === "assistant" ? "чат на сайте · ТЕСТ" : "форма записи", verified: source !== "phone" }],
    };
    state.clients.push(record);
    return record;
  };
  const visit = (owner: DemoClient, date: LocalDate, time: string, status: VisitStatus, staffId: string | null, createdAt: number, extra: Partial<DemoVisit> = {}): DemoVisit => {
    state.seq += 1;
    const startUtc = at(date, time);
    const record: DemoVisit = {
      id: `v-${state.seq}`, ref: refOf(state.seq), token: `demo${state.seq}${"x".repeat(12)}`, propertyId: M, clientId: owner.id, staffId, startUtc, endUtc: startUtc + len, status,
      confirmedBy: status === "requested" || status === "declined" ? null : staffId,
      source: owner.source, locale: owner.locale, createdAt, updatedAt: createdAt, firstResponseAt: status === "requested" ? null : createdAt + (12 + ((state.seq * 17) % 70)) * 60_000, cancelledBy: null, clientMessage: "", clientNote: "", result: "", movedFrom: null, ...extra,
    };
    state.visits.push(record);
    state.events.push({ id: `e-${state.events.length + 1}`, at: createdAt, actor: owner.source === "phone" || owner.source === "desk" ? "s-op" : "client", clientId: owner.id, visitId: record.id, kind: "request", text: `Запрос на просмотр · ${record.ref}`, internal: false });
    return record;
  };
  const log = (atMs: number, actor: string, clientId: string, visitId: string | null, kind: EventKind, text: string, internal = true) => state.events.push({ id: `e-${state.events.length + 1}`, at: atMs, actor, clientId: clientId || null, visitId, kind, text, internal });

  const d = (n: number) => workday(config, today, n);
  // today or the next working day: two confirmed viewings
  const c1 = client("ТЕСТ · Анна Пример", "Кофейня «Пример»", 1, "site", "visit_planned", "s-m1", "Кофейня с посадкой, интересует первый этаж и терраса.", nowMs - 3 * DAY);
  const v1 = visit(c1, d(0), "15:00", "confirmed", "s-m1", nowMs - 3 * DAY, { clientNote: "Приедем вдвоём." });
  log(v1.createdAt + 40 * 60_000, "s-m1", c1.id, v1.id, "confirm", "Просмотр подтверждён.", false);
  const c2 = client("ТЕСТ · Виктор Образец", "Шоурум мебели", 2, "tour", "visit_planned", "s-m2", "Шоурум, важны витрины и высота.", nowMs - 2 * DAY, "ro");
  const v2 = visit(c2, d(1), "10:00", "confirmed", "s-m2", nowMs - 2 * DAY);
  log(v2.createdAt + 25 * 60_000, "s-m2", c2.id, v2.id, "confirm", "Просмотр подтверждён.", false);
  // new requests waiting for an employee
  const c3 = client("ТЕСТ · Мария Демо", "Аптечная сеть", 3, "assistant", "new", null, "Аптека, нужен вход без подъёма по этажам — проверить.", nowMs - 5 * HOUR);
  visit(c3, d(2), "11:00", "requested", "s-m1", nowMs - 5 * HOUR, { clientNote: "Нужна консультация по электрической мощности.", conversationId: "k-2" });
  const c4 = client("ТЕСТ · John Sample", "Retail brand", 4, "terms", "new", null, "Fashion retail, both levels.", nowMs - 2 * HOUR, "en");
  visit(c4, d(3), "14:00", "requested", "s-m1", nowMs - 2 * HOUR);
  // held viewings and what followed
  const c5 = client("ТЕСТ · Игорь Пробный", "Производитель · фирменный магазин", 5, "site", "offer_sent", "s-m1", "Фирменный магазин производителя, склад на нижнем уровне.", nowMs - 12 * DAY);
  const v5 = visit(c5, d(-4), "11:00", "completed", "s-m1", nowMs - 12 * DAY, { result: "Просмотр состоялся. Интересуют оба уровня, просили коммерческое предложение." });
  log(v5.startUtc + 2 * HOUR, "s-m1", c5.id, v5.id, "result", "Просмотр состоялся. Интересуют оба уровня, просили коммерческое предложение.");
  state.offers.push({ id: "o-1", clientId: c5.id, at: v5.startUtc + DAY, by: "s-m1", title: "Moscova 20 — Коммерческое предложение", note: "Отправлено на e-mail (демо)." });
  log(v5.startUtc + DAY, "s-m1", c5.id, null, "offer", "Отправлено коммерческое предложение: Moscova 20 — Коммерческое предложение.");
  c5.nextAction = { text: "Позвонить по коммерческому предложению", dueUtc: at(d(1), "11:00") };
  const c6 = client("ТЕСТ · Елена Тестовая", "Клиентский сервис", 6, "telegram", "negotiation", "s-m2", "Клиентский центр, 12 рабочих мест + зона приёма.", nowMs - 20 * DAY);
  const v6 = visit(c6, d(-9), "10:00", "completed", "s-m2", nowMs - 20 * DAY, { result: "Просмотр состоялся, обсуждаем планировку." });
  log(v6.startUtc + 3 * HOUR, "s-m2", c6.id, v6.id, "result", "Просмотр состоялся, обсуждаем планировку.");
  state.offers.push({ id: "o-2", clientId: c6.id, at: v6.startUtc + 2 * DAY, by: "s-m2", title: "Moscova 20 — Коммерческое предложение", note: "Передано на встрече (демо)." });
  log(v6.startUtc + 2 * DAY, "s-m2", c6.id, null, "offer", "Отправлено коммерческое предложение.");
  c6.nextAction = { text: "Техническая проверка концепции с техническим директором", dueUtc: at(d(2), "15:00") };
  const c7 = client("ТЕСТ · Пётр Условный", "Ритейл одежды", 7, "site", "won", "s-m1", "Магазин одежды.", nowMs - 27 * DAY);
  const v7 = visit(c7, d(-15), "14:00", "completed", "s-m1", nowMs - 27 * DAY, { result: "Просмотр состоялся." });
  log(v7.startUtc + DAY, "s-m1", c7.id, v7.id, "result", "Просмотр состоялся.");
  state.offers.push({ id: "o-3", clientId: c7.id, at: v7.startUtc + 2 * DAY, by: "s-m1", title: "Moscova 20 — Коммерческое предложение", note: "Отправлено (демо)." });
  log(v7.startUtc + 9 * DAY, "s-m1", c7.id, null, "stage", "Переговоры завершены: договор аренды (демо-запись, не реальная сделка).");
  // a no-show and a cancellation
  const c8 = client("ТЕСТ · Ольга Модель", "Салон", 8, "assistant", "new", "s-m2", "Салон красоты, 150–200 м².", nowMs - 8 * DAY);
  const v8 = visit(c8, d(-3), "16:00", "no_show", "s-m2", nowMs - 8 * DAY);
  log(v8.startUtc + HOUR, "s-m2", c8.id, v8.id, "no_show", "Клиент не пришёл, на звонок не ответил.");
  c8.nextAction = { text: "Перезвонить и предложить другое время", dueUtc: at(d(0), "12:00") };
  const c9 = client("ТЕСТ · Сергей Вариант", "Офис продаж", 9, "tour", "lost", "s-m1", "Офис продаж.", nowMs - 6 * DAY);
  const v9 = visit(c9, d(-1), "12:00", "cancelled", "s-m1", nowMs - 6 * DAY, { cancelledBy: "client", clientMessage: "" });
  log(v9.createdAt + DAY, "client", c9.id, v9.id, "cancel", "Клиент отменил запрос.", false);
  c9.lostReason = "Выбрали другое помещение (демо).";
  // enquiries that have no visit yet — a telephone call and two conversations
  const c10 = client("ТЕСТ · Звонок", "", 10, "phone", "new", null, "Звонок: спрашивали про парковку и время просмотра.", nowMs - 90 * 60_000);
  state.enquiries.push({ id: "q-1", channel: "phone", at: nowMs - 90 * 60_000, title: "ТЕСТ · звонок на общий номер", excerpt: "Просили перезвонить и предложить время просмотра.", locale: "ru", propertyId: M, clientId: c10.id, handled: false });
  // the commercial chat: a new dialogue nobody answered, a dialogue in work with a planned viewing, a visitor who continued in Telegram, a closed one
  const talk = (id: string, code: string, channel: "site" | "telegram", locale: Locale, pageName: string, status: ChatStatus, assigneeId: string | null, clientId: string | null, createdAt: number, lines: [number, "visitor" | "manager" | "system", string, string | null, ("site" | "telegram" | "desk")?][]) => {
    const visitorTimes = lines.filter((line) => line[1] === "visitor").map((line) => createdAt + line[0] * 60_000);
    const managerTimes = lines.filter((line) => line[1] === "manager").map((line) => createdAt + line[0] * 60_000);
    state.conversations.push({ id, code, channel, locale, pageName, propertyId: M, status, assigneeId, acceptedBy: assigneeId, acceptedAt: assigneeId ? (managerTimes[0] ?? createdAt + 5 * 60_000) : null, clientId, createdAt, lastVisitorAt: visitorTimes[visitorTimes.length - 1] ?? createdAt, lastManagerAt: managerTimes[managerTimes.length - 1] ?? null });
    lines.forEach((line, index) => state.messages.push({ id: `${id}-m${index + 1}`, conversationId: id, at: createdAt + line[0] * 60_000, direction: line[1], body: line[2], staffId: line[3], via: line[4] ?? (line[1] === "visitor" ? channel : "desk") }));
  };
  talk("k-1", "7QK2M", "site", "ru", "Moscova 20 · страница объекта", "new", null, null, nowMs - 25 * 60_000, [
    [0, "visitor", "Здравствуйте. Можно посмотреть помещение на следующей неделе? Нас интересует первый этаж под шоурум.", null],
    [2, "visitor", "И подскажите, пожалуйста, есть ли парковка для клиентов.", null],
  ]);
  talk("k-2", "D4PXN", "site", "ru", "Moscova 20 · коммерческие условия", "viewing", "s-m1", c3.id, nowMs - 6 * HOUR, [
    [0, "visitor", "Добрый день. Рассматриваем помещение под аптеку. Какая электрическая мощность?", null],
    [14, "manager", "Здравствуйте. Подключённая мощность — 38 кВт. Требования вашего формата проверим вместе с техническим директором.", "s-m1", "telegram"],
    [21, "visitor", "Спасибо. Хотим приехать посмотреть.", null],
    [26, "manager", "Отлично. Выберите удобное время в календаре — заявку подтвержу сразу.", "s-m1", "desk"],
    [58, "system", "Клиент отправил запрос на просмотр.", null],
  ]);
  talk("k-3", "M9RTB", "telegram", "ro", "Moscova 20 · Leasing Pack", "new", null, null, nowMs - 48 * 60_000, [
    [0, "visitor", "Bună ziua. Vrem să vedem spațiul joi după-amiază. Este posibil?", null],
    [1, "system", "Клиент продолжил диалог в Telegram.", null],
  ]);
  talk("k-4", "A2HLW", "site", "ru", "Moscova 20 · тур 360°", "closed", "s-m1", c9.id, nowMs - 6 * DAY, [
    [0, "visitor", "Здравствуйте. Ищем офис продаж на первой линии.", null],
    [9, "manager", "Здравствуйте. Покажем объект в удобное для вас время.", "s-m1", "telegram"],
    [1440, "visitor", "Спасибо, мы выбрали другое помещение.", null],
    [1452, "manager", "Благодарим за ответ. Будем рады помочь в будущем.", "s-m1", "desk"],
  ]);
  for (const item of state.conversations) if (item.acceptedBy) log(item.acceptedAt ?? item.createdAt, item.acceptedBy, item.clientId ?? "", null, "accept", `Обращение принято · диалог ${item.code}`);

  // ACTIVE LEASING 1.0 (OWNER 10.12.2026; Codex contract docs/ACTIVE_LEASING_API_CONTRACT.md) — TEST data of the funnel. The two confirmed
  // viewings carry their action; two advanced clients carry a forecast (the offered monthly rent of Moscova 20 at the published rates — a
  // forecast, never revenue); six TEST tenants stand in the stages an older card cannot express. The older cards are read as 0019 reads them.
  c1.nextAction = { text: "Провести просмотр: первый этаж и терраса", dueUtc: v1.startUtc };
  c2.nextAction = { text: "Провести просмотр: витрины и высота потолков", dueUtc: v2.startUtc };
  // the call card c10 is an inquiry without an opportunity (0021): it waits for «В коммерческую воронку», as the two new dialogues do
  const opportunities: Opportunity[] = derivedOpportunities(state.clients.filter((item) => item.id !== c10.id));
  const leasing: LeasingRows = { v: 1, actions: [], stages: [] };
  const forecast = (id: string, area: number, monthly: number) => { const o = opportunities.find((item) => item.id === id); if (o) { o.area = area; o.finance = { currency: "EUR", vat: "excluded", basis: "month", area, offeredMonthly: monthly }; } };
  forecast("op-c-5", 534.66, 7687.25);
  forecast("op-c-6", 240.96, 4016.8);
  // «Договоры» (RM 10.12.2026): the TEST client's signed lease as the opportunity keeps it — the lower level of Moscova 20 at the published
  // 12,50 €/m² excl. VAT, five years; signed nine days after the viewing (the journal line of the card says so). ТЕСТ, never a real deal.
  const signed7 = opportunities.find((item) => item.id === "op-c-7");
  if (signed7) {
    signed7.unit = "Нижний уровень";
    signed7.area = 293.7;
    signed7.finance = { currency: "EUR", vat: "excluded", basis: "month", area: 293.7, offeredMonthly: 3671.25, termMonths: 60 };
    signed7.closedAt = signed7.updatedAt = v7.startUtc + 9 * DAY;
  }
  let row = 0;
  /** one TEST opportunity as the contract keeps it: its stage journal, its completed actions and, while live, its one planned action */
  const leased = (owner: DemoClient, p: {
    start: string; ownerId: string; origin: "outbound" | "inbound"; source: string; segment: string; propertyId?: string; unit?: string; area?: number; monthly?: number; initiatorId?: string; detail?: string;
    done?: { at: number; action: string; result: string; to?: string }[]; next?: string; due?: number; outcome?: Outcome; returnAt?: number; closedAt?: number; note?: string;
  }) => {
    const id = `op-${owner.id}`;
    let stage = p.start, at = owner.createdAt, prev: string | null = null;
    const closed = p.outcome !== undefined && p.outcome !== "postponed";
    if (p.propertyId) owner.propertyId = p.propertyId;
    const planned = (text: string, due: number, by: string, when: number): ActionRow => ({ id: `act-seed-${(row += 1)}`, opportunity_id: id, action_text: text, due_at: due, assigned_to: p.ownerId, status: "planned", created_by: by, created_at: when, completed_by: null, completed_at: null, result: null, result_code: null, previous_due_at: null, reschedule_reason: null, superseded_by: null });
    leasing.stages.push({ id: `sh-seed-${(row += 1)}`, opportunity_id: id, from_stage: null, to_stage: stage, changed_by: p.initiatorId ?? p.ownerId, changed_at: at, reason: p.origin === "outbound" ? "outbound_prospect" : "created", action_id: null });
    log(at, p.initiatorId ?? p.ownerId, owner.id, null, "stage", p.origin === "outbound" ? "Потенциальный арендатор найден сотрудником; первое действие назначено." : "Новая коммерческая возможность; ответственное лицо и первое действие назначены.");
    (p.done ?? []).forEach((step, index, all) => {
      const last = index === all.length - 1;
      const code = step.to ? "stage" : last && p.outcome === "postponed" ? "postpone" : last && closed ? "close" : "next";
      const action = planned(step.action, step.at, p.ownerId, at);
      Object.assign(action, { status: "completed", completed_by: p.ownerId, completed_at: step.at, result: step.result, result_code: code });
      leasing.actions.push(action);
      if (step.to && step.to !== stage) { leasing.stages.push({ id: `sh-seed-${(row += 1)}`, opportunity_id: id, from_stage: stage, to_stage: step.to, changed_by: p.ownerId, changed_at: step.at, reason: step.result, action_id: action.id }); prev = stage; stage = step.to; }
      log(step.at, p.ownerId, owner.id, null, "stage", code === "postpone" ? "Действие завершено; переговоры отложены с датой возврата." : code === "close" ? `Действие завершено; результат переговоров: ${p.outcome}.` : "Действие завершено; следующее действие назначено.");
      at = step.at;
    });
    const text = p.outcome === "postponed" ? "Вернуться к отложенным переговорам." : p.next ?? null;
    const due = p.outcome === "postponed" ? p.returnAt ?? null : p.due ?? null;
    let currentActionId: string | null = null;
    if (!closed && text && due) { const action = planned(text, due, p.ownerId, at); leasing.actions.push(action); currentActionId = action.id; }
    opportunities.push({
      id, clientId: owner.id, propertyId: p.propertyId ?? M, unit: p.unit ?? "", category: "", area: p.area ?? null, stage, outcome: p.outcome ?? null,
      primaryReason: null, secondaryReasons: [], reasonBasis: null, note: p.note ?? "", finance: p.monthly && p.area ? { currency: "EUR", vat: "excluded", basis: "month", area: p.area, offeredMonthly: p.monthly } : null,
      ownerId: p.ownerId, lostStage: closed ? prev ?? stage : null, closedAt: closed ? p.closedAt ?? at : null, closedBy: closed ? p.ownerId : null, reopenedAt: null, reopenCount: 0,
      nextContactAt: p.outcome === "postponed" ? p.returnAt ?? null : null, createdAt: owner.createdAt, updatedAt: p.closedAt ?? at,
      businessSegment: p.segment, originKind: p.origin, initialSource: p.source, sourceDetail: p.detail ?? null, initiatorId: p.initiatorId ?? p.ownerId, brokerReferralId: null,
      nextAction: closed ? null : text, nextDue: closed ? null : due, currentActionId, actionVersion: 1 + (p.done?.length ?? 0) + (closed ? 1 : 0), needsClarification: false, clarificationReason: null,
    });
    owner.ownerId = p.ownerId;
    owner.negotiatorId = p.ownerId;
    owner.nextAction = !closed && text && due ? { text, dueUtc: due } : null;
  };
  const c11 = client("ТЕСТ · Дмитрий Поиск", "Сеть кофеен «Образец»", 11, "desk", "new", "s-m1", "Кофейня у остановки, 60–90 м², первый этаж.", nowMs - 1 * DAY);
  leased(c11, { start: "prospect", ownerId: "s-m1", initiatorId: "s-m2", origin: "outbound", source: "manager_search", segment: "Кофейня", propertyId: "moscova-9", next: "Позвонить и предложить просмотр", due: at(d(1), "12:00") });
  const c12 = client("ТЕСТ · Наталья Проверка", "Стоматологическая клиника", 12, "phone", "qualification" as string as DealStage, "s-m2", "Клиника на 4 кабинета; вода и вентиляция в каждом кабинете.", nowMs - 4 * DAY);
  leased(c12, { start: "initial_contact", ownerId: "s-m2", origin: "inbound", source: "phone", segment: "Медицинские услуги", done: [{ at: nowMs - 3 * DAY, action: "Перезвонить и уточнить формат", result: "Клиника, 4 кабинета; нужна вода в каждом кабинете — формат требует технической проверки.", to: "qualification" }], next: "Уточнить требования к вентиляции и санузлам", due: at(d(0), "16:00") });
  const c13 = client("ТЕСТ · Алексей Макет", "Офис IT-компании", 13, "site", "presentation" as string as DealStage, "s-m1", "Офис на 40 рабочих мест, переговорные.", nowMs - 9 * DAY);
  leased(c13, { start: "initial_contact", ownerId: "s-m1", origin: "inbound", source: "site", segment: "Офис", propertyId: "dacia-31", done: [{ at: nowMs - 8 * DAY, action: "Связаться и уточнить потребность", result: "40 рабочих мест, нужен отдельный вход и парковка.", to: "qualification" }, { at: nowMs - 5 * DAY, action: "Подготовить подборку площадей", result: "Подходит этаж здания; клиент просит презентацию с планами.", to: "presentation" }], next: "Отправить презентацию объекта и планы", due: at(d(-1), "17:00") });
  const c14 = client("ТЕСТ · Ирина Договор", "Магазин оптики", 14, "telegram", "negotiation", "s-m1", "Оптика, витрина на бульвар, первый этаж.", nowMs - 24 * DAY);
  leased(c14, { start: "viewing", ownerId: "s-m1", origin: "inbound", source: "telegram", segment: "Розничная торговля", area: 240.96, monthly: 4016.8, done: [{ at: nowMs - 20 * DAY, action: "Провести просмотр", result: "Первый этаж подходит; просили коммерческое предложение.", to: "offer" }, { at: nowMs - 14 * DAY, action: "Обсудить коммерческое предложение", result: "Условия в целом приняты; обсуждают срок договора.", to: "negotiation" }, { at: nowMs - 3 * DAY, action: "Согласовать основные условия", result: "Основные условия согласованы; клиент ждёт проект договора.", to: "contract_review" }], next: "Согласовать проект договора с юристом", due: at(d(2), "11:00") });
  const c15 = client("ТЕСТ · Константин Позже", "Пекарня", 15, "assistant", "offer_sent", "s-m2", "Пекарня с небольшим цехом на нижнем уровне.", nowMs - 30 * DAY);
  leased(c15, { start: "viewing", ownerId: "s-m2", origin: "inbound", source: "assistant", segment: "Общественное питание", done: [{ at: nowMs - 25 * DAY, action: "Провести просмотр", result: "Интересует нижний уровень под цех; просили предложение.", to: "offer" }, { at: nowMs - 10 * DAY, action: "Обсудить предложение", result: "Клиент откладывает решение до утверждения бюджета на следующий квартал." }], outcome: "postponed", returnAt: at(d(20), "10:00") });
  const c16 = client("ТЕСТ · Повтор", "Аптечная сеть", 16, "phone", "lost", "s-m2", "Повторное обращение той же сети.", nowMs - 2 * DAY);
  leased(c16, { start: "initial_contact", ownerId: "s-m2", origin: "inbound", source: "phone", segment: "Аптека", done: [{ at: nowMs - 1 * DAY, action: "Перезвонить и уточнить потребность", result: "Та же сеть уже ведётся в другой записи — дубликат." }], outcome: "duplicate", closedAt: nowMs - 1 * DAY, note: "Та же сеть уже ведётся в другой записи (ТЕСТ · Мария Демо)." });
  // the second signed TEST lease (RM 10.12.2026): found by a manager's own search (B · Активный поиск), an office in Dacia 31, priced in MDL
  // with VAT — «Договоры» shows the currencies apart and never adds them up. ТЕСТ, never a real deal.
  const c17 = client("ТЕСТ · Виктор Подпись", "Бюро переводов «Образец»", 17, "desk", "won", "s-m2", "Офис на 8 рабочих мест.", nowMs - 40 * DAY);
  leased(c17, {
    start: "prospect", ownerId: "s-m2", initiatorId: "s-m2", origin: "outbound", source: "manager_search", segment: "Офис", propertyId: "dacia-31", unit: "Офис", area: 120, monthly: 30000,
    done: [
      { at: nowMs - 34 * DAY, action: "Позвонить и предложить просмотр", result: "Согласен посмотреть офис.", to: "viewing" },
      { at: nowMs - 26 * DAY, action: "Провести просмотр", result: "Офис подходит; запросили условия.", to: "negotiation" },
      { at: nowMs - 12 * DAY, action: "Отправить проект договора", result: "Проект договора у клиента.", to: "contract_review" },
      { at: nowMs - 4 * DAY, action: "Подписать договор", result: "Договор подписан (ТЕСТ)." },
    ],
    outcome: "won", closedAt: nowMs - 4 * DAY,
  });
  const signed17 = opportunities.find((item) => item.id === "op-c-17");
  if (signed17?.finance) Object.assign(signed17.finance, { currency: "MDL", vat: "included", termMonths: 36 });
  // «Активный поиск» (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12): TEST tenants found by the employees themselves — the own-search codes of the
  // ONE dictionary, the list a prospect came from in its source detail, who found it (initiator) apart from who leads it (owner)
  const c23 = client("ТЕСТ · Сергей Список", "Аптечная сеть «Образец-Фарм»", 23, "desk", "new", "s-m1", "Аптека у остановки, 80–120 м², первый этаж.", nowMs - 6 * DAY);
  leased(c23, { start: "prospect", ownerId: "s-m1", initiatorId: "s-m1", origin: "outbound", source: "retail_chains", detail: "аптечные сети Кишинёва", segment: "Аптека", propertyId: "moscova-20",
    done: [{ at: nowMs - 5 * DAY, action: "Позвонить в отдел развития сети", result: "Сеть открывает две точки в Рышкановке; ждут планы первого этажа.", to: "initial_contact" }], next: "Отправить планы первого этажа", due: at(d(2), "11:00") });
  const c24 = client("ТЕСТ · Виктор Бренд", "Молочный завод «Образец»", 24, "desk", "new", "s-m2", "Фирменный магазин производителя, 100–150 м².", nowMs - 12 * DAY);
  leased(c24, { start: "prospect", ownerId: "s-m2", initiatorId: "s-m2", origin: "outbound", source: "producers_brands", detail: "производители — фирменная розница", segment: "Фирменный магазин производителя", propertyId: "moscova-20",
    done: [{ at: nowMs - 11 * DAY, action: "Написать директору по продажам", result: "Интересна собственная точка продаж; просили формат и площади.", to: "qualification" },
      { at: nowMs - 4 * DAY, action: "Отправить презентацию Moscova 20", result: "Презентацию получили; согласовали просмотр.", to: "viewing" }], next: "Провести просмотр: оба уровня и витрины", due: at(d(1), "11:00") });
  const c25 = client("ТЕСТ · Ольга Фитнес", "Студия фитнеса", 25, "desk", "new", "s-m1", "Студия на 150–200 м², душевые.", nowMs - 9 * DAY);
  leased(c25, { start: "prospect", ownerId: "s-m1", initiatorId: "s-m1", origin: "outbound", source: "manager_search", detail: "фитнес и спорт", segment: "Фитнес", propertyId: "dacia-31", next: "Позвонить и предложить просмотр", due: nowMs - 2 * DAY });
  const c26 = client("ТЕСТ · Марина Сеть", "Сеть магазинов одежды", 26, "desk", "new", "s-m1", "Магазин одежды, 120 м², витрина.", nowMs - 21 * DAY);
  leased(c26, { start: "prospect", ownerId: "s-m1", initiatorId: "s-admin", origin: "outbound", source: "head_search", detail: "торговые сети", segment: "Розничная торговля", propertyId: "moscova-9",
    done: [{ at: nowMs - 19 * DAY, action: "Встреча с региональным директором", result: "Ищут вторую точку на Рышкановке.", to: "qualification" },
      { at: nowMs - 12 * DAY, action: "Провести просмотр", result: "Подходит первый этаж; просят условия.", to: "viewing" },
      { at: nowMs - 6 * DAY, action: "Подготовить коммерческое предложение", result: "Предложение отправлено.", to: "offer" }], next: "Обсудить коммерческое предложение", due: at(d(3), "15:00") });
  const c27 = client("ТЕСТ · Павел Нецелевой", "Автосервис", 27, "desk", "lost", "s-m2", "Бокс с подъёмником.", nowMs - 15 * DAY);
  leased(c27, { start: "prospect", ownerId: "s-m2", initiatorId: "s-m2", origin: "outbound", source: "manager_search", detail: "услуги у дома", segment: "Автосервис", propertyId: "dacia-31",
    done: [{ at: nowMs - 13 * DAY, action: "Позвонить и уточнить потребность", result: "Нужен бокс с подъёмником и въездом — наши объекты не подходят." }], outcome: "not_target", closedAt: nowMs - 13 * DAY, note: "Нецелевой формат." });
  const c28 = client("ТЕСТ · Елена Подписано", "Салон красоты", 28, "desk", "won", "s-m1", "Салон на 90 м², первый этаж.", nowMs - 40 * DAY);
  leased(c28, { start: "prospect", ownerId: "s-m1", initiatorId: "s-m2", origin: "outbound", source: "manager_search", detail: "салоны красоты", segment: "Салон красоты", propertyId: "moscova-9",
    done: [{ at: nowMs - 38 * DAY, action: "Позвонить владельцу салона", result: "Ищут помещение для второго салона.", to: "qualification" },
      { at: nowMs - 30 * DAY, action: "Провести просмотр", result: "Понравилось; просили условия.", to: "offer" },
      { at: nowMs - 20 * DAY, action: "Согласовать условия", result: "Условия согласованы.", to: "negotiation" },
      { at: nowMs - 8 * DAY, action: "Подписать договор", result: "Договор подписан." }], outcome: "won", closedAt: nowMs - 8 * DAY });
  state.opportunities = opportunities;
  state.leasing = leasing;

  // a manual block: works in the premises on a morning next week
  state.blocks.push({ id: "b-1", propertyId: M, staffId: null, date: d(4), from: "09:00", to: "11:00", reason: "Работы в помещении (демо)" });
  // the negotiations of the two advanced clients are led by a manager; one viewing next week is conducted by the property specialist
  for (const item of state.clients) if (["offer_sent", "negotiation", "won"].includes(item.stage)) item.negotiatorId = item.ownerId;
  const handed = state.visits.find((item) => item.status === "confirmed" && item.staffId === "s-m2");
  if (handed) handed.staffId = "s-ps";
  state.events.sort((a, b) => a.at - b.at);
  return state;
}
