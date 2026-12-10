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
};

const TEXT = { ru: RU, ro: RO, en: EN };

export function useKitR2Text(): KitR2Text {
  return TEXT[useDeskLang()];
}
