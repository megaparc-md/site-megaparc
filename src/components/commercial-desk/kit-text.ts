import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the shared card kit (Desk v2, 10.12.2026), RO / RU / EN: the ONE dictionary of the data status that
 * travels with every figure from the server (`dataStatus { status, reason, asOf }`, server/assistant/src/data-status.ts) and the words of
 * the financial cards. A module never words a status of its own: it passes the server's value and the kit says it. A reason the kit does
 * not know is shown by its status word alone — never as the raw code.
 */
const RU = {
  status: {
    confirmed: "Подтверждено",
    zero: "0 — подтверждено",
    no_data: "Нет данных",
    off: "Не подключено",
    stale: "Данные устарели",
  },
  /** the reason codes of the server modules (snake_case); a qualifier marks a real but incomplete value */
  reason: {
    not_connected: "Источник не подключён",
    not_available: "Платформа не даёт этот показатель",
    no_data: "Нечего считать за период",
    never_read: "Источник ещё ни разу не прочитан",
    stale: "Последнее чтение старше окна свежести",
    older_than_30_min: "Последнее чтение старше 30 минут",
    no_spend: "Расходы не записаны",
    no_balance: "Баланс не записан",
    no_views: "Просмотров объявления нет",
    other_currency: "Сумма в другой валюте — нужен курс НБМ",
    insufficient_data: "Данных недостаточно",
    terms_off: "Сверка условий выключена",
    incomplete: "Неполные данные",
    thresholded: "Малые значения скрыты платформой",
    sampled: "Данные по выборке платформы",
    partial: "Период прочитан не полностью",
    no_partner_clients: "Партнёр ещё не привёл клиентов",
    pending_review: "Атрибуция на согласовании",
    requires_owner_go: "Требует решения OWNER",
  } as Record<string, string>,
  asOf: (when: string) => `на ${when}`,
  readAt: (when: string) => `прочитано ${when}`,
  open: "Открыть",
  how: "Как считается",
  finance: {
    plan: "План",
    fact: "Факт",
    committed: "Обязательства",
    executed: "Исполнено",
    remainder: "Остаток",
    forecast: "Прогноз",
    deviation: "Отклонение",
    execution: "Исполнение бюджета",
    executionOf: (executed: string, plan: string) => `${executed} из ${plan}`,
    over: "выше плана",
    under: "ниже плана",
    onPlan: "по плану",
    noPlan: "Бюджет не утверждён — план-факта нет",
    factLegend: "факт",
    committedLegend: "обязательства",
  },
  campaign: {
    period: "Период",
    spend: "Расход",
    open: "Открыть кампанию",
  },
};

export type KitText = Omit<typeof RU, "reason"> & { reason: Record<string, string> };

const RO: KitText = {
  status: {
    confirmed: "Confirmat",
    zero: "0 — confirmat",
    no_data: "Fără date",
    off: "Neconectat",
    stale: "Date depășite",
  },
  reason: {
    not_connected: "Sursa nu este conectată",
    not_available: "Platforma nu oferă acest indicator",
    no_data: "Nimic de calculat pentru perioadă",
    never_read: "Sursa nu a fost citită încă",
    stale: "Ultima citire este mai veche decât fereastra de actualitate",
    older_than_30_min: "Ultima citire este mai veche de 30 de minute",
    no_spend: "Cheltuielile nu sunt înregistrate",
    no_balance: "Soldul nu este înregistrat",
    no_views: "Anunțul nu are vizualizări",
    other_currency: "Sumă în altă valută — e nevoie de cursul BNM",
    insufficient_data: "Date insuficiente",
    terms_off: "Verificarea condițiilor este dezactivată",
    incomplete: "Date incomplete",
    thresholded: "Valorile mici sunt ascunse de platformă",
    sampled: "Date eșantionate de platformă",
    partial: "Perioada nu a fost citită complet",
    no_partner_clients: "Partenerul nu a adus încă clienți",
    pending_review: "Atribuirea este în curs de aprobare",
    requires_owner_go: "Necesită decizia OWNER",
  },
  asOf: (when) => `la ${when}`,
  readAt: (when) => `citit ${when}`,
  open: "Deschide",
  how: "Cum se calculează",
  finance: {
    plan: "Plan",
    fact: "Realizat",
    committed: "Angajamente",
    executed: "Executat",
    remainder: "Rest",
    forecast: "Prognoză",
    deviation: "Abatere",
    execution: "Execuția bugetului",
    executionOf: (executed, plan) => `${executed} din ${plan}`,
    over: "peste plan",
    under: "sub plan",
    onPlan: "conform planului",
    noPlan: "Bugetul nu este aprobat — nu există plan-realizat",
    factLegend: "realizat",
    committedLegend: "angajamente",
  },
  campaign: {
    period: "Perioadă",
    spend: "Cheltuieli",
    open: "Deschide campania",
  },
};

const EN: KitText = {
  status: {
    confirmed: "Confirmed",
    zero: "0 — confirmed",
    no_data: "No data",
    off: "Not connected",
    stale: "Out of date",
  },
  reason: {
    not_connected: "The source is not connected",
    not_available: "The platform does not provide this figure",
    no_data: "Nothing to count for the period",
    never_read: "The source has not been read yet",
    stale: "The last reading is older than its freshness window",
    older_than_30_min: "The last reading is older than 30 minutes",
    no_spend: "No spend recorded",
    no_balance: "No balance recorded",
    no_views: "The listing has no views",
    other_currency: "An amount in another currency — the NBM rate is needed",
    insufficient_data: "Not enough data",
    terms_off: "The terms check is switched off",
    incomplete: "Incomplete data",
    thresholded: "Small values hidden by the platform",
    sampled: "Sampled by the platform",
    partial: "The period was not read in full",
    no_partner_clients: "The partner has not brought clients yet",
    pending_review: "Attribution under review",
    requires_owner_go: "Needs the OWNER's decision",
  },
  asOf: (when) => `as of ${when}`,
  readAt: (when) => `read ${when}`,
  open: "Open",
  how: "How it is counted",
  finance: {
    plan: "Plan",
    fact: "Actual",
    committed: "Commitments",
    executed: "Executed",
    remainder: "Remaining",
    forecast: "Forecast",
    deviation: "Deviation",
    execution: "Budget execution",
    executionOf: (executed, plan) => `${executed} of ${plan}`,
    over: "over plan",
    under: "under plan",
    onPlan: "on plan",
    noPlan: "The budget is not approved — no plan-to-actual yet",
    factLegend: "actual",
    committedLegend: "commitments",
  },
  campaign: {
    period: "Period",
    spend: "Spend",
    open: "Open the campaign",
  },
};

const TEXT = { ru: RU as KitText, ro: RO, en: EN };

export function useKitText(): KitText {
  return TEXT[useDeskLang()];
}
