"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of «Активный поиск» (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026), RO and RU only (OWNER «LANGUAGE
 * POLICY»: the Desk is Romanian by default and Russian). A client's own words (a company, a segment, a list) are never translated.
 */
const ru = {
  agenda: {
    views: "Вид", agenda: "Повестка", table: "Таблица", title: "Следующие касания",
    lead: "Компании в работе по сроку следующего шага — сначала просроченные. Нажмите на компанию, чтобы открыть возможность.",
    buckets: { late: "Просрочено", today: "Сегодня", week: "Ближайшие 7 дней", later: "Позже", none: "Без следующего шага" } as Record<string, string>,
    closed: (count: string) => `Закрытые: ${count} — в таблице`, finder: "Нашёл", none: "Компаний в работе нет.",
  },
  title: "Активный поиск",
  lead: "Компании, которые сотрудники нашли сами: кого ищем, по каким спискам, для каких объектов, кто нашёл и что дальше. Это вид над воронкой — те же возможности, без отдельной базы.",
  add: "Добавить найденную компанию",
  kpi: {
    label: "Сводка поиска",
    found: "Найдено сотрудниками", foundNote: "все найденные компании",
    live: "В работе", liveNote: "открытые и отложенные",
    overdue: "Просрочено в\u00a0поиске", overdueNote: "следующее действие не выполнено в\u00a0срок",
    reached: "Просмотр и дальше", reachedNote: "просмотр, предложение, переговоры",
    won: "Договоры из\u00a0поиска", wonNote: "подписаны · за\u00a0всё время",
  },
  filters: {
    label: "Фильтры активного поиска", initiator: "Кто нашёл", owner: "Ответственный", segment: "Сегмент", object: "Объект", list: "Список",
    all: "Все", reset: "Сбросить", shown: (n: number, of: number) => `Показано ${n} из ${of}`,
  },
  panels: {
    noSegment: "Без сегмента", noList: "Без списка",
    line: (found: number, live: number, won: number) => `найдено ${found} · в работе ${live} · договоры ${won}`,
    pick: "Показать только эти компании", picked: "Фильтр включён — нажмите ещё раз, чтобы снять",
  },
  slices: {
    title: "Где поиск даёт результат", label: "Разрез", segment: "Сегменты", list: "Списки", object: "Объекты", initiator: "Кто нашёл",
    lead: {
      segment: "Сегменты бизнеса найденных компаний. Строка включает фильтр.",
      list: "Список, указанный при регистрации компании. Строка включает фильтр.",
      object: "Для каких объектов ищем арендаторов. Строка включает фильтр.",
      initiator: "Сотрудники, которые сами нашли компании. Строка включает фильтр.",
    },
    legend: { won: "договор подписан", live: "в\u00a0работе", closed: "закрыто без\u00a0договора" },
    nums: (live: string, won: string) => `в\u00a0работе ${live} · договоры ${won}`,
  },
  table: {
    caption: "Найденные компании", company: "Компания", object: "Объект", finder: "Кто нашёл", owner: "Ответственный", stage: "Этап",
    last: "Последний результат", next: "Следующее действие", empty: "По выбранным фильтрам компаний нет.", noResult: "результата пока нет",
    overdue: "просрочено",
  },
  empty: "Сотрудники ещё не регистрировали найденных компаний.",
  emptyLead: "Компания попадает сюда после кнопки «Добавить найденную компанию»: ответственный, первое действие и срок обязательны.",
};
export type SearchText = typeof ru;

const ro: SearchText = {
  agenda: {
    views: "Vizualizare", agenda: "Agenda", table: "Tabel", title: "Următoarele contacte",
    lead: "Companiile în lucru după termenul următorului pas — întâi cele întârziate. Apăsați pe o companie pentru a deschide oportunitatea.",
    buckets: { late: "Întârziate", today: "Azi", week: "Următoarele 7 zile", later: "Mai târziu", none: "Fără pasul următor" } as Record<string, string>,
    closed: (count: string) => `Închise: ${count} — în tabel`, finder: "A găsit", none: "Nicio companie în lucru.",
  },
  title: "Căutare activă",
  lead: "Companiile găsite chiar de angajați: pe cine căutăm, din ce liste, pentru ce proprietăți, cine le-a găsit și ce urmează. Este o vizualizare peste pâlnie — aceleași oportunități, fără o bază separată.",
  add: "Adăugați o companie găsită",
  kpi: {
    label: "Rezumatul căutării",
    found: "Găsite de angajați", foundNote: "toate companiile găsite",
    live: "În lucru", liveNote: "deschise și amânate",
    overdue: "Întârziate în\u00a0căutare", overdueNote: "următoarea acțiune nu a fost făcută la\u00a0termen",
    reached: "Vizionare și mai departe", reachedNote: "vizionare, ofertă, negocieri",
    won: "Contracte din\u00a0căutare", wonNote: "semnate · în\u00a0total",
  },
  filters: {
    label: "Filtrele căutării active", initiator: "Cine a găsit", owner: "Responsabil", segment: "Segment", object: "Proprietate", list: "Listă",
    all: "Toate", reset: "Resetați", shown: (n, of) => `Afișate ${n} din ${of}`,
  },
  panels: {
    noSegment: "Fără segment", noList: "Fără listă",
    line: (found, live, won) => `găsite ${found} · în lucru ${live} · contracte ${won}`,
    pick: "Afișați doar aceste companii", picked: "Filtrul este activ — apăsați din nou pentru a-l elimina",
  },
  slices: {
    title: "Unde dă rezultate căutarea", label: "Secțiune", segment: "Segmente", list: "Liste", object: "Proprietăți", initiator: "Cine a găsit",
    lead: {
      segment: "Segmentele de afaceri ale companiilor găsite. Rândul activează filtrul.",
      list: "Lista indicată la înregistrarea companiei. Rândul activează filtrul.",
      object: "Pentru ce proprietăți căutăm chiriași. Rândul activează filtrul.",
      initiator: "Angajații care au găsit singuri companii. Rândul activează filtrul.",
    },
    legend: { won: "contract semnat", live: "în\u00a0lucru", closed: "închis fără\u00a0contract" },
    nums: (live, won) => `în\u00a0lucru ${live} · contracte ${won}`,
  },
  table: {
    caption: "Companii găsite", company: "Companie", object: "Proprietate", finder: "Cine a găsit", owner: "Responsabil", stage: "Etapa",
    last: "Ultimul rezultat", next: "Următoarea acțiune", empty: "Nu există companii pentru filtrele alese.", noResult: "încă fără rezultat",
    overdue: "întârziat",
  },
  empty: "Angajații nu au înregistrat încă nicio companie găsită.",
  emptyLead: "Compania ajunge aici după butonul «Adăugați o companie găsită»: responsabilul, prima acțiune și termenul sunt obligatorii.",
};

export const useSearchText = (): SearchText => (useDeskLang() === "ru" ? ru : ro);
