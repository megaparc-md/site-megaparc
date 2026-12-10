"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the kit's R2 parts (OWNER «R2 · interactive dashboard & drill-down», 10.12.2026): the charts, the
 * drill-down panel, the return link, the object card. RO and RU are the Desk's languages (LANGUAGE POLICY 10.12.2026); EN is kept for
 * the shared type and is never offered in the Desk.
 */

/** RU plural: 1 запись · 2 записи · 5 записей */
function ruPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

/** RO plural: 1 înregistrare · 2 înregistrări · 20 de înregistrări */
function roCount(n: number, one: string, many: string): string {
  if (Math.abs(n) === 1) return `1 ${one}`;
  const a = Math.abs(n) % 100;
  return a === 0 || a >= 20 ? `${n} de ${many}` : `${n} ${many}`;
}

const RU = {
  chart: {
    table: "Таблица",
    chart: "График",
    showTable: "Показать таблицей",
    showChart: "Показать графиком",
    period: "Период",
    compare: "Прошлый период",
    current: "Текущий период",
    was: (value: string) => `было ${value}`,
    change: "Изменение",
    value: "Значение",
    noValue: "нет данных",
    scale: (top: string) => `Шкала от 0 до ${top}`,
    week: (date: string) => `неделя с ${date}`,
    stage: "Этап",
    count: "Количество",
    step: (pct: string) => `→ ${pct}`,
    stepLabel: "переход с предыдущего этапа",
    ofFirst: (pct: string) => `${pct} от первого этапа`,
    ofFirstShort: "от первого этапа",
    plan: "План",
    fact: "Факт",
    committed: "Обязательства",
    used: "Факт и обязательства",
    over: "выше плана",
    factOfPlan: (fact: string, plan: string) => `${fact} из ${plan}`,
    noPlan: "плана нет",
    open: "Открыть подробности",
    total: "Итого",
  },
  drill: {
    records: (n: number) => `${n} ${ruPlural(n, "запись", "записи", "записей")}`,
    openSection: (name: string) => `Открыть в разделе «${name}»`,
    back: (name: string) => `Назад: ${name}`,
    close: "Закрыть",
    refreshing: "Обновляем по данным сервера…",
    partial: (shown: number, total: number) => `Показано ${shown} из ${total}: остальные записи недоступны по вашим правам.`,
    empty: "Записей нет.",
    owner: "Ответственный",
    due: "Срок",
    reason: "Причина",
    duration: "Длительность",
    late: "просрочено",
  },
  object: {
    occupancy: "Заполняемость",
    occupancyOf: (pct: string) => `${pct} занято`,
    open: "Открыть объект",
    pick: "Выбор объекта",
  },
  stepper: {
    of: (current: number, total: number) => `Этап ${current} из ${total}`,
  },
  nav: {
    parts: { dialogues: "Диалоги", requests: "Заявки и звонки", week: "Неделя", list: "Список просмотров", people: "Сотрудники", schedule: "Расписание", all: "Все каналы", ads: "Объявления 999 · LinkedIn", google: "Сайт · Google" },
    shell: {
      badge: "Прототип · раздел в работе",
      empty: "Данных здесь пока нет: раздел подключат после утверждения структуры OWNER. Ничего не сохраняется.",
      plan: "Что будет в разделе",
      related: "Уже работает",
      search: { lead: "Собственный поиск арендаторов: сегменты, списки компаний, приоритетные объекты и следующий шаг по каждому контакту.", points: ["Сегменты и списки компаний под каждый объект", "Найденные командой клиенты — в той же базе, что входящие обращения", "У каждого контакта — ответственный, следующее действие и срок", "Результат поиска — в воронке и в аналитике по способу привлечения"] },
      contracts: { lead: "Договоры аренды от проекта до подписания: объект, площадь, срок, условия, ответственный.", points: ["Договор открывается из переговоров на этапе «Договор»", "Сумма договора — отдельно от прогноза и от фактической аренды", "Начало, окончание, индексация и продление — со сроками в «Задачах»", "Документы — из медиатеки объекта"] },
      channels: { lead: "Каждый канал привлечения — одна карточка: статус, ответственный, объекты, кампании, бюджет, факт, обязательства, сроки, обращения и результаты.", points: ["Объявления 999 и LinkedIn, сайт и Google, ручные каналы — в одном списке", "Бюджет, факт и обязательства — из «Бюджетов и расходов»", "Обращения и результаты канала — из той же базы, что «Аналитика»"] },
      contentPlan: { lead: "План публикаций по объектам и каналам: что, где, когда и кто готовит.", points: ["Публикации по объектам и каналам — на календаре", "Статус: черновик → согласование → опубликовано", "Сроки публикаций — в «Задачах» и на «Главной»", "Затраты — в «Бюджетах и расходах»"] },
    },
  },
};

export type KitR2Text = typeof RU;

const RO: KitR2Text = {
  chart: {
    table: "Tabel",
    chart: "Grafic",
    showTable: "Afișați ca tabel",
    showChart: "Afișați ca grafic",
    period: "Perioada",
    compare: "Perioada anterioară",
    current: "Perioada curentă",
    was: (value: string) => `anterior ${value}`,
    change: "Variație",
    value: "Valoare",
    noValue: "fără date",
    scale: (top) => `Scară de la 0 la ${top}`,
    week: (date) => `săptămâna din ${date}`,
    stage: "Etapă",
    count: "Număr",
    step: (pct) => `→ ${pct}`,
    stepLabel: "trecere de la etapa anterioară",
    ofFirst: (pct) => `${pct} din prima etapă`,
    ofFirstShort: "din prima etapă",
    plan: "Plan",
    fact: "Realizat",
    committed: "Angajamente",
    used: "Realizat și angajamente",
    over: "peste plan",
    factOfPlan: (fact, plan) => `${fact} din ${plan}`,
    noPlan: "fără plan",
    open: "Deschideți detaliile",
    total: "Total",
  },
  drill: {
    records: (n) => roCount(n, "înregistrare", "înregistrări"),
    openSection: (name) => `Deschideți în secțiunea «${name}»`,
    back: (name) => `Înapoi: ${name}`,
    close: "Închideți",
    refreshing: "Actualizăm după datele serverului…",
    partial: (shown, total) => `Se afișează ${shown} din ${total}: celelalte înregistrări nu sunt disponibile conform drepturilor dumneavoastră.`,
    empty: "Nu există înregistrări.",
    owner: "Responsabil",
    due: "Termen",
    reason: "Motiv",
    duration: "Durată",
    late: "depășit",
  },
  object: {
    occupancy: "Grad de ocupare",
    occupancyOf: (pct) => `${pct} ocupat`,
    open: "Deschideți proprietatea",
    pick: "Alegerea proprietății",
  },
  stepper: {
    of: (current, total) => `Etapa ${current} din ${total}`,
  },
  nav: {
    parts: { dialogues: "Dialoguri", requests: "Cereri și apeluri", week: "Săptămâna", list: "Lista vizionărilor", people: "Angajați", schedule: "Program", all: "Toate canalele", ads: "Anunțuri 999 · LinkedIn", google: "Site · Google" },
    shell: {
      badge: "Prototip · secțiune în lucru",
      empty: "Încă nu sunt date aici: secțiunea va fi conectată după aprobarea structurii de către OWNER. Nimic nu se salvează.",
      plan: "Ce va conține secțiunea",
      related: "Funcționează deja",
      search: { lead: "Căutarea proprie a chiriașilor: segmente, liste de companii, proprietăți prioritare și pasul următor pentru fiecare contact.", points: ["Segmente și liste de companii pentru fiecare proprietate", "Clienții găsiți de echipă — în aceeași bază cu solicitările primite", "Fiecare contact are un responsabil, o acțiune următoare și un termen", "Rezultatul căutării — în pâlnie și în analiză după modul de atragere"] },
      contracts: { lead: "Contractele de închiriere de la proiect la semnare: proprietate, suprafață, termen, condiții, responsabil.", points: ["Contractul se deschide din negocieri la etapa „Contract”", "Suma contractului — separat de prognoză și de chiria efectivă", "Început, sfârșit, indexare și prelungire — cu termene în „Sarcini”", "Documentele — din mediateca proprietății"] },
      channels: { lead: "Fiecare canal de atragere — o singură fișă: stare, responsabil, proprietăți, campanii, buget, cheltuieli efective, angajamente, termene, solicitări și rezultate.", points: ["Anunțurile 999 și LinkedIn, site-ul și Google, canalele manuale — într-o singură listă", "Bugetul, cheltuielile efective și angajamentele — din „Bugete și cheltuieli”", "Solicitările și rezultatele canalului — din aceeași bază ca „Analiză”"] },
      contentPlan: { lead: "Planul publicațiilor pe proprietăți și canale: ce, unde, când și cine pregătește.", points: ["Publicațiile pe proprietăți și canale — în calendar", "Stare: ciornă → aprobare → publicat", "Termenele publicațiilor — în „Sarcini” și pe „Acasă”", "Costurile — în „Bugete și cheltuieli”"] },
    },
  },
};

const EN: KitR2Text = {
  chart: {
    table: "Table",
    chart: "Chart",
    showTable: "Show as a table",
    showChart: "Show as a chart",
    period: "Period",
    compare: "Previous period",
    current: "Current period",
    was: (value: string) => `before ${value}`,
    change: "Change",
    value: "Value",
    noValue: "no data",
    scale: (top) => `Scale from 0 to ${top}`,
    week: (date) => `week of ${date}`,
    stage: "Stage",
    count: "Count",
    step: (pct) => `→ ${pct}`,
    stepLabel: "from the previous stage",
    ofFirst: (pct) => `${pct} of the first stage`,
    ofFirstShort: "of the first stage",
    plan: "Plan",
    fact: "Actual",
    committed: "Commitments",
    used: "Actual and commitments",
    over: "above plan",
    factOfPlan: (fact, plan) => `${fact} of ${plan}`,
    noPlan: "no plan",
    open: "Open the details",
    total: "Total",
  },
  drill: {
    records: (n) => `${n} ${n === 1 ? "record" : "records"}`,
    openSection: (name) => `Open in «${name}»`,
    back: (name) => `Back: ${name}`,
    close: "Close",
    refreshing: "Updating from the server…",
    partial: (shown, total) => `Showing ${shown} of ${total}: the other records are not available with your rights.`,
    empty: "No records.",
    owner: "Owner",
    due: "Due",
    reason: "Reason",
    duration: "Duration",
    late: "overdue",
  },
  object: {
    occupancy: "Occupancy",
    occupancyOf: (pct) => `${pct} let`,
    open: "Open the property",
    pick: "Choose a property",
  },
  stepper: {
    of: (current, total) => `Stage ${current} of ${total}`,
  },
  nav: {
    parts: { dialogues: "Dialogues", requests: "Requests & calls", week: "Week", list: "List of viewings", people: "Employees", schedule: "Schedule", all: "All channels", ads: "Adverts 999 · LinkedIn", google: "Website · Google" },
    shell: {
      badge: "Prototype · section in progress",
      empty: "No data here yet: the section is connected once the OWNER approves the structure. Nothing is saved.",
      plan: "What the section will hold",
      related: "Already working",
      search: { lead: "The team's own tenant search: segments, company lists, priority properties and the next step for every contact.", points: ["Segments and company lists for each property", "Clients found by the team — in the same base as incoming enquiries", "Every contact has an owner, a next action and a due date", "The result of the search — in the funnel and in the analytics by acquisition route"] },
      contracts: { lead: "Lease contracts from draft to signature: property, area, term, conditions, owner.", points: ["A contract opens from the negotiations at the «Contract» stage", "The contract amount — apart from the forecast and the actual rent", "Start, end, indexation and renewal — with due dates in «Tasks»", "Documents — from the property's media library"] },
      channels: { lead: "Every acquisition channel — one card: status, owner, properties, campaigns, budget, actual, commitments, deadlines, enquiries and results.", points: ["Adverts on 999 and LinkedIn, the website and Google, manual channels — in one list", "Budget, actual and commitments — from «Budgets & spend»", "The channel's enquiries and results — from the same base as «Analytics»"] },
      contentPlan: { lead: "The publication plan by property and channel: what, where, when and who prepares it.", points: ["Publications by property and channel — on a calendar", "Status: draft → approval → published", "Publication deadlines — in «Tasks» and on «Home»", "Costs — in «Budgets & spend»"] },
    },
  },
};

const TEXT = { ru: RU, ro: RO, en: EN };

export function useKitR2Text(): KitR2Text {
  return TEXT[useDeskLang()];
}
