"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/** COMMERCIAL DESK — the words of the «Договоры» prototype (RM 10.12.2026, group КОММЕРЧЕСКОЕ РАЗВИТИЕ). The interface RO / RU only. */

const RU = {
  eyebrow: "Коммерческое развитие",
  title: "Договоры",
  lead: "Подписанные договоры аренды — возможности с результатом «Договор подписан»: объект, помещение, ставка, срок, ответственный и источник. Суммы — в валюте договора; разные валюты не складываются.",
  demo: "Тестовые сделки демонстрации. Дата начала и окончания аренды и номер договора не ведутся — решение OWNER.",
  kpi: { label: "Сводка договоров", count: "Подписано договоров", monthly: "Аренда по\u00a0договорам / мес" },
  kpiNote: {
    count: "За выбранный период",
    monthly: (n: string) => `договоров: ${n}`,
    year: (sum: string) => `за\u00a012 месяцев: ${sum}`,
    vatMixed: "разная база НДС — см.\u00a0строки", vatNone: "НДС не\u00a0указан",
  },
  filters: { label: "Фильтры договоров", object: "Объект", staff: "Ответственный", source: "Источник", period: "Период", any: "Все", reset: "Сбросить" },
  periods: { all: "Всё время", "7": "7 дней", "30": "30 дней", "90": "90 дней", "365": "12 месяцев" } as Record<string, string>,
  shown: (n: number, of: number) => `Показано ${n} из ${of}`,
  panel: "Подписанные договоры",
  cols: { client: "Арендатор", place: "Объект · помещение", signed: "Подписан", signedTerm: "Подписан · срок", term: "Срок", monthly: "Аренда в месяц", year: "За 12 месяцев", owner: "Ответственный", ownerSource: "Ответственный · источник", source: "Источник", acquisition: "Способ привлечения" },
  months: (n: string) => `${n} мес.`,
  vat: { excluded: "без НДС", included: "с НДС" } as Record<string, string>,
  notSet: "не указано",
  notRecorded: "не записано",
  empty: "Нет договоров по этим условиям",
  none: "Подписанных договоров пока нет",
  drill: {
    kicker: "Договор аренды",
    allTitle: "Подписанные договоры",
    currencyTitle: (currency: string) => `Договоры в ${currency}`,
    list: "Договоры",
    facts: "Условия договора",
    history: "История возможности",
    openDeal: "Открыть карточку возможности",
    openClient: "Карточка клиента",
    area: "Площадь",
    signedBy: "Закрыл",
    start: "Начало аренды",
    end: "Окончание аренды",
    number: "Номер договора",
    notKept: "Поле не ведётся — решение OWNER",
    loading: "Загрузка истории…",
    noHistory: "В истории возможности пока нет записей.",
    historyError: "Историю не удалось прочитать.",
  },
};

export type ContractsText = typeof RU;

const RO: ContractsText = {
  eyebrow: "Dezvoltare comercială",
  title: "Contracte",
  lead: "Contractele de închiriere semnate — oportunitățile cu rezultatul «Contract semnat»: proprietatea, spațiul, chiria, termenul, responsabilul și sursa. Sumele — în moneda contractului; monedele diferite nu se adună.",
  demo: "Tranzacții de test ale demonstrației. Data de început și de sfârșit a închirierii și numărul contractului nu se țin — decizia OWNER.",
  kpi: { label: "Rezumatul contractelor", count: "Contracte semnate", monthly: "Chirie din\u00a0contracte / lună" },
  kpiNote: {
    count: "În perioada aleasă",
    monthly: (n: string) => `contracte: ${n}`,
    year: (sum: string) => `pentru 12\u00a0luni: ${sum}`,
    vatMixed: "bază TVA diferită — vedeți rândurile", vatNone: "TVA nespecificat",
  },
  filters: { label: "Filtrele contractelor", object: "Proprietate", staff: "Responsabil", source: "Sursă", period: "Perioadă", any: "Toate", reset: "Resetați" },
  periods: { all: "Toată perioada", "7": "7 zile", "30": "30 de zile", "90": "90 de zile", "365": "12 luni" },
  shown: (n: number, of: number) => `Afișate ${n} din ${of}`,
  panel: "Contracte semnate",
  cols: { client: "Chiriaș", place: "Proprietate · spațiu", signed: "Semnat", signedTerm: "Semnat · termen", term: "Termen", monthly: "Chirie lunară", year: "Pentru 12 luni", owner: "Responsabil", ownerSource: "Responsabil · sursă", source: "Sursă", acquisition: "Modul de atragere" },
  months: (n: string) => `${n} luni`,
  vat: { excluded: "fără TVA", included: "cu TVA" },
  notSet: "nespecificat",
  notRecorded: "neînregistrat",
  empty: "Nu există contracte cu aceste condiții",
  none: "Încă nu există contracte semnate",
  drill: {
    kicker: "Contract de închiriere",
    allTitle: "Contracte semnate",
    currencyTitle: (currency: string) => `Contracte în ${currency}`,
    list: "Contracte",
    facts: "Condițiile contractului",
    history: "Istoricul oportunității",
    openDeal: "Deschideți fișa oportunității",
    openClient: "Fișa clientului",
    area: "Suprafață",
    signedBy: "A închis",
    start: "Începutul închirierii",
    end: "Sfârșitul închirierii",
    number: "Numărul contractului",
    notKept: "Câmpul nu se ține — decizia OWNER",
    loading: "Se încarcă istoricul…",
    noHistory: "Istoricul oportunității nu are încă înregistrări.",
    historyError: "Istoricul nu a putut fi citit.",
  },
};

export const useContractsText = (): ContractsText => (useDeskLang() === "ru" ? RU : RO);
