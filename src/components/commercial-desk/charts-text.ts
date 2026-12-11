"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the chart library's analytical forms (charts.tsx §5–§8: plan and actual over time, deviations, structure,
 * two periods side by side; OWNER «FINAL PREMIUM DESIGN — PRODUCT EXCELLENCE», 11.12.2026, session 6f). RO and RU are the Desk's languages;
 * EN keeps the shared shape and is never offered in the Desk.
 */

const RU = {
  fact: "Факт",
  plan: "План",
  forecast: "Прогноз",
  deviation: "Отклонение",
  ofPlan: (pct: string) => `${pct} плана`,
  total: "Итого",
  totalLine: (fact: string, plan: string, pct: string) => `Итого: ${fact} из ${plan} по плану · ${pct}`,
  totalNoPlan: (fact: string) => `Итого: ${fact} · план не задан`,
  above: "Выше",
  below: "Ниже",
  aboveBase: "Выше базы",
  belowBase: "Ниже базы",
  base: "База",
  share: "Доля",
  other: "Прочее",
  partial: "Часть значений без данных — доли считаются от известных",
  none: "Нет данных",
  now: "Сейчас",
  before: "Раньше",
  change: "Изменение",
  open: "Открыть подробности",
  scaleNote: (top: string) => `Шкала от 0 до ${top}`,
  symNote: (top: string) => `Шкала от −${top} до +${top}`,
  rangeFrom: "От", rangeTo: "До",
  logNote: "Шкала логарифмическая — иначе малые этапы не видны; цифры — фактические",
} as const;

export type ChartsText = { [K in keyof typeof RU]: (typeof RU)[K] extends (...args: infer A) => string ? (...args: A) => string : string };

const RO: ChartsText = {
  fact: "Realizat",
  plan: "Plan",
  forecast: "Prognoză",
  deviation: "Abatere",
  ofPlan: (pct) => `${pct} din plan`,
  total: "Total",
  totalLine: (fact, plan, pct) => `Total: ${fact} din ${plan} planificat · ${pct}`,
  totalNoPlan: (fact) => `Total: ${fact} · planul nu este stabilit`,
  above: "Peste",
  below: "Sub",
  aboveBase: "Peste bază",
  belowBase: "Sub bază",
  base: "Bază",
  share: "Pondere",
  other: "Altele",
  partial: "Unele valori lipsesc — ponderile se calculează din cele cunoscute",
  none: "Nu există date",
  now: "Acum",
  before: "Înainte",
  change: "Variație",
  open: "Deschideți detaliile",
  scaleNote: (top) => `Scala de la 0 la ${top}`,
  symNote: (top) => `Scala de la −${top} la +${top}`,
  rangeFrom: "De la", rangeTo: "Până la",
  logNote: "Scală logaritmică — altfel etapele mici nu se văd; cifrele sunt reale",
};

const EN: ChartsText = {
  fact: "Actual",
  plan: "Plan",
  forecast: "Forecast",
  deviation: "Deviation",
  ofPlan: (pct) => `${pct} of plan`,
  total: "Total",
  totalLine: (fact, plan, pct) => `Total: ${fact} of ${plan} planned · ${pct}`,
  totalNoPlan: (fact) => `Total: ${fact} · no plan set`,
  above: "Above",
  below: "Below",
  aboveBase: "Above the base",
  belowBase: "Below the base",
  base: "Base",
  share: "Share",
  other: "Other",
  partial: "Some values are missing — shares are of the known ones",
  none: "No data",
  now: "Now",
  before: "Before",
  change: "Change",
  open: "Open the details",
  scaleNote: (top) => `Scale 0 to ${top}`,
  symNote: (top) => `Scale −${top} to +${top}`,
  rangeFrom: "From", rangeTo: "To",
  logNote: "Logarithmic scale — otherwise the small stages vanish; the figures are the real counts",
};

const TEXT = { ru: RU as ChartsText, ro: RO, en: EN };

export function useChartsText(): ChartsText {
  return TEXT[useDeskLang()];
}
