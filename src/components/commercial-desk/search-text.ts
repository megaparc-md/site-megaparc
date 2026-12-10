"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of «Активный поиск» (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026), RO and RU only (OWNER «LANGUAGE
 * POLICY»: the Desk is Romanian by default and Russian). A client's own words (a company, a segment, a list) are never translated.
 */
const ru = {
  title: "Активный поиск",
  lead: "Компании, которые сотрудники нашли сами: кого ищем, по каким спискам, для каких объектов, кто нашёл и что дальше. Это вид над воронкой — те же возможности, без отдельной базы.",
  add: "Новый потенциальный арендатор",
  kpi: {
    found: "Найдено сотрудниками", foundNote: "все найденные компании",
    live: "В работе", liveNote: "переговоры идут сейчас",
    overdue: "Просрочено", overdueNote: "следующее действие просрочено",
    reached: "Просмотр и дальше", reachedNote: "просмотр, предложение, переговоры",
    won: "Договоры", wonNote: "подписаны",
  },
  filters: {
    label: "Фильтры активного поиска", initiator: "Кто нашёл", owner: "Ответственный", segment: "Сегмент", object: "Объект", list: "Список",
    all: "Все", reset: "Сбросить", shown: (n: number, of: number) => `Показано ${n} из ${of}`,
  },
  panels: {
    segments: "Целевые сегменты", segmentsLead: "Кого ищем: сегменты бизнеса найденных компаний.",
    lists: "Списки компаний", listsLead: "Откуда кандидат: список, указанный при регистрации. Отдельная метка-список на карточке появится на сервере.",
    objects: "Приоритетные объекты", objectsLead: "Для каких объектов ищем арендаторов.",
    finders: "Кто нашёл", findersLead: "Сотрудники, которые сами нашли кандидатов.",
    noSegment: "Без сегмента", noList: "Без списка",
    line: (found: number, live: number, won: number) => `найдено ${found} · в работе ${live} · договоры ${won}`,
    pick: "Показать только эти компании", picked: "Фильтр включён — нажмите ещё раз, чтобы снять",
  },
  table: {
    caption: "Найденные компании", company: "Компания", object: "Объект", finder: "Кто нашёл", owner: "Ответственный", stage: "Этап",
    last: "Последний результат", next: "Следующее действие", empty: "По выбранным фильтрам компаний нет.", noResult: "результата пока нет",
    overdue: "просрочено",
  },
  empty: "Сотрудники ещё не регистрировали найденных компаний.",
  emptyLead: "Найденная компания попадает сюда после кнопки «Новый потенциальный арендатор»: ответственный, первое действие и срок обязательны.",
};
export type SearchText = typeof ru;

const ro: SearchText = {
  title: "Căutare activă",
  lead: "Companiile găsite chiar de angajați: pe cine căutăm, din ce liste, pentru ce proprietăți, cine le-a găsit și ce urmează. Este o vizualizare peste pâlnie — aceleași oportunități, fără o bază separată.",
  add: "Potențial chiriaș nou",
  kpi: {
    found: "Găsite de angajați", foundNote: "toate companiile găsite",
    live: "În lucru", liveNote: "negocieri în desfășurare",
    overdue: "Întârziate", overdueNote: "următoarea acțiune a întârziat",
    reached: "Vizionare și mai departe", reachedNote: "vizionare, ofertă, negocieri",
    won: "Contracte", wonNote: "semnate",
  },
  filters: {
    label: "Filtrele căutării active", initiator: "Cine a găsit", owner: "Responsabil", segment: "Segment", object: "Proprietate", list: "Listă",
    all: "Toate", reset: "Resetați", shown: (n, of) => `Afișate ${n} din ${of}`,
  },
  panels: {
    segments: "Segmente țintă", segmentsLead: "Pe cine căutăm: segmentele de afaceri ale companiilor găsite.",
    lists: "Liste de companii", listsLead: "De unde vine candidatul: lista indicată la înregistrare. O etichetă-listă separată pe fișă va apărea pe server.",
    objects: "Proprietăți prioritare", objectsLead: "Pentru ce proprietăți căutăm chiriași.",
    finders: "Cine a găsit", findersLead: "Angajații care au găsit singuri candidați.",
    noSegment: "Fără segment", noList: "Fără listă",
    line: (found, live, won) => `găsite ${found} · în lucru ${live} · contracte ${won}`,
    pick: "Afișați doar aceste companii", picked: "Filtrul este activ — apăsați din nou pentru a-l elimina",
  },
  table: {
    caption: "Companii găsite", company: "Companie", object: "Proprietate", finder: "Cine a găsit", owner: "Responsabil", stage: "Etapa",
    last: "Ultimul rezultat", next: "Următoarea acțiune", empty: "Nu există companii pentru filtrele alese.", noResult: "încă fără rezultat",
    overdue: "întârziat",
  },
  empty: "Angajații nu au înregistrat încă nicio companie găsită.",
  emptyLead: "O companie găsită ajunge aici după butonul «Potențial chiriaș nou»: responsabilul, prima acțiune și termenul sunt obligatorii.",
};

export const useSearchText = (): SearchText => (useDeskLang() === "ru" ? ru : ro);
