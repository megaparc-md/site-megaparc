import type { Interaction, Partner, PartnersData, Referral } from "@/components/commercial-desk/partners-adapter";

/**
 * COMMERCIAL DESK — «Риелторы и партнёры» in the demonstration cabinet only (no server endpoint: the OWNER preview of the interface, an
 * interactive prototype until Codex's handoff). Every company, person and figure here is invented and marked DEMO — telephones in the
 * reserved +373 00 000 2xx range, e-mails on .invalid; the clients linked are the demonstration's own ТЕСТ cards (seed.ts). The working
 * cabinet never reads this record, and the production edition aliases this module to an empty stub (next.config.ts). The set shows each
 * case of the section: active, prospective, paused and closed partners; a referral per attribution state, a match with an existing card
 * that waits for a decision, a rejected one, a signed contract with its monthly rent (a DEMO figure), interactions with a next action.
 */
const DAY = 86_400_000;

export function demoPartners(now: number): PartnersData {
  const at = (days: number) => now - days * DAY;
  const partner = (id: string, company: string, n: number, ownerId: string, status: Partner["status"], properties: string[], terms: string | null, result: string | null, created: number): Partner => ({
    id, company, representative: `Представитель · демо ${n}`, phone: `+373 00 000 2${String(n).padStart(2, "0")}`, email: `partner${n}@demo.invalid`,
    ownerId, status, properties, terms, result, createdAt: at(created), updatedAt: at(Math.max(0, created - 10)), clients: null,
  });
  const partners: Partner[] = [
    partner("br-demo-a", "DEMO · Agenția parteneră A", 1, "s-m1", "active", ["moscova-20", "moscova-9"], "DEMO · Работа по договору о сотрудничестве. Комиссия — отдельным решением OWNER.", "Регулярно приводит клиентов на Moscova 20.", 60),
    partner("br-demo-b", "DEMO · Agenția parteneră B", 2, "s-m2", "active", ["moscova-20"], "DEMO · Условия обсуждаются; договор о сотрудничестве не подписан.", null, 34),
    partner("br-demo-c", "DEMO · Agenția parteneră C", 3, "s-m1", "prospect", ["dacia-31"], null, "Первая встреча проведена, ждём список клиентов.", 9),
    partner("br-demo-d", "DEMO · Agenția parteneră D", 4, "s-admin", "paused", ["moscova-9"], "DEMO · Сотрудничество приостановлено до уточнения условий.", "Спорная атрибуция по одному клиенту.", 120),
    partner("br-demo-e", "DEMO · Agenția parteneră E", 5, "s-m2", "closed", [], null, "Сотрудничество завершено.", 300),
  ];
  const referral = (id: string, partnerId: string, fields: Partial<Referral>, created: number): Referral => ({
    id, partnerId, clientId: null, matchedClientId: null, opportunityId: null, propertyId: "moscova-20", company: null, contactName: "ТЕСТ · Клиент партнёра",
    phone: null, email: null, needs: null, attribution: "pending", attributionReason: null, result: null, source: "brokers", stage: null, outcome: null,
    contractMonthly: null, financeLink: null, createdBy: "s-m1", createdAt: at(created), resolvedBy: null, resolvedAt: null, ...fields,
  });
  const referrals: Referral[] = [
    referral("ref-demo-1", "br-demo-a", { clientId: "c-7", opportunityId: "op-c-7", company: "Ритейл одежды", contactName: "ТЕСТ · Пётр Условный", needs: "Магазин одежды.", attribution: "accepted", attributionReason: "Партнёр зарегистрировал клиента первым (DEMO).", source: "brokers", stage: "contract_signed", outcome: "won", contractMonthly: { minor: 312_000, currency: "EUR" }, financeLink: "marketing", resolvedBy: "s-admin", resolvedAt: at(40) }, 45),
    referral("ref-demo-2", "br-demo-a", { clientId: "c-6", opportunityId: "op-c-6", company: "Клиентский сервис", contactName: "ТЕСТ · Елена Тестовая", needs: "Клиентский центр.", attribution: "accepted", attributionReason: "Совпадений нет (DEMO).", source: "brokers", stage: "negotiation", resolvedBy: "s-m1", resolvedAt: at(18) }, 21),
    referral("ref-demo-3", "br-demo-a", { clientId: "c-8", opportunityId: "op-c-8", company: "Салон", contactName: "ТЕСТ · Ольга Модель", needs: "Салон красоты.", attribution: "accepted", attributionReason: "Совпадений нет (DEMO).", source: "999", stage: "qualification", resolvedBy: "s-m1", resolvedAt: at(6) }, 8),
    referral("ref-demo-4", "br-demo-a", { clientId: "c-2", opportunityId: "op-c-2", company: "Шоурум мебели", contactName: "ТЕСТ · Виктор Образец", needs: "Шоурум, важны витрины.", source: "recommendations", stage: "viewing" }, 2),
    referral("ref-demo-5", "br-demo-b", { matchedClientId: "c-5", company: "Производитель · фирменный магазин", contactName: "ТЕСТ · Игорь Пробный", phone: "+373 00 000 005", needs: "Фирменный магазин.", attribution: "disputed", attributionReason: "existing_client_match", source: "brokers" }, 1),
    referral("ref-demo-6", "br-demo-b", { clientId: "c-1", opportunityId: "op-c-1", company: "Кофейня «Пример»", contactName: "ТЕСТ · Анна Пример", needs: "Кофейня с посадкой.", attribution: "accepted", attributionReason: "Совпадений нет (DEMO).", source: "brokers", stage: "viewing", createdBy: "s-m2", resolvedBy: "s-m2", resolvedAt: at(2) }, 3),
    referral("ref-demo-7", "br-demo-c", { clientId: "demo-new-c", opportunityId: "op-demo-new-c", propertyId: "dacia-31", company: "ТЕСТ · Офис компании", needs: "Офис на 20 рабочих мест.", source: "brokers", stage: "prospect" }, 1),
    referral("ref-demo-8", "br-demo-d", { clientId: "c-9", opportunityId: "op-c-9", propertyId: "moscova-9", company: "Офис продаж", contactName: "ТЕСТ · Сергей Вариант", needs: "Офис продаж.", attribution: "rejected", attributionReason: "Клиент обратился напрямую раньше партнёра (DEMO).", source: "brokers", stage: "viewing", outcome: "lost", createdBy: "s-admin", resolvedBy: "s-admin", resolvedAt: at(30) }, 33),
  ];
  const interaction = (id: string, partnerId: string, staffId: string, kind: string, result: string, days: number, next: [string, number] | null = null): Interaction => ({
    id, partnerId, staffId, kind, result, at: at(days), nextAction: next ? next[0] : null, nextDue: next ? now + next[1] * DAY : null,
  });
  const interactions: Interaction[] = [
    interaction("bi-demo-1", "br-demo-a", "s-m1", "meeting", "DEMO · Встреча в офисе: обсудили новых клиентов на Moscova 20.", 3, ["Отправить партнёру план Moscova 9", 2]),
    interaction("bi-demo-2", "br-demo-a", "s-m1", "call", "DEMO · Партнёр подтвердил показ для клиента «Шоурум мебели».", 2),
    interaction("bi-demo-3", "br-demo-b", "s-m2", "email", "DEMO · Отправлена презентация Moscova 20.", 5),
    interaction("bi-demo-4", "br-demo-c", "s-m1", "meeting", "DEMO · Знакомство с агентством, интерес к Dacia 31.", 9, ["Получить список клиентов", 4]),
    interaction("bi-demo-5", "br-demo-d", "s-admin", "call", "DEMO · Обсуждение спорной атрибуции.", 30),
  ];
  return {
    partners, interactions, referrals,
    commission: { status: "not_created", financialObligation: false },
    // `clients` is counted by the adapter's demonstration view in the server's form (partners-adapter.ts → demoClients)
    supplied: { terms: true, source: true, stage: true, money: true, clients: true },
    asOf: now,
  };
}
