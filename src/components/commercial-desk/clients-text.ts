import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of «Клиенты» R2 (the table, its filters and the client's interaction history; RM brief 10.12.2026).
 * OWNER «LANGUAGE POLICY» (10.12.2026): the Desk's interface is RO / RU only — RO by default. The column, stage, source and filter words
 * the funnel already has (funnel-text.ts, i18n.ts) are read from there — one word a meaning; only what «Клиенты» adds is here.
 */
const RU = {
  lead: "Одна карточка на\u00a0клиента — где бы он ни\u00a0обратился. Строка открывает карточку: история, просмотры, предложения и\u00a0возможности.",
  cols: { segment: "Сегмент", object: "Объект", potential: "Потенциал / мес", next: "Следующее действие" },
  filters: {
    label: "Фильтры клиентов", segment: "Сегмент бизнеса", overdue: "Только с\u00a0просрочкой",
    shown: (n: number, of: number) => `Показано ${n} из\u00a0${of}`,
  },
  overdue: "просрочено",
  opportunities: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "возможность" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "возможности" : "возможностей"}`,
  noStage: "Без возможности",
  empty: "По этим фильтрам клиентов нет.",
  emptyAction: "Сбросить фильтры",
  focus: {
    title: "Требуют внимания сегодня", lead: "Просроченные и сегодняшние следующие шаги — сначала самые ранние",
    more: (count: string) => `Все просроченные · ${count}`, late: "просрочено", today: "сегодня", none: "На сегодня всё в срок: просроченных и сегодняшних шагов нет.",
  },
  stages: { label: "Клиенты по этапам", all: "Все клиенты" },
  quick: { kicker: "Клиент", list: "Возможности клиента", openCard: "Открыть карточку клиента", openRow: "Быстрый просмотр" },
  kpi: {
    label: "Сводка по\u00a0клиентам", total: "Клиенты", totalNote: "Все карточки, без\u00a0фильтров",
  },
  history: {
    title: "История взаимодействия",
    lead: "Диалоги, просмотры, предложения и\u00a0действия по\u00a0возможностям — в\u00a0одной ленте, новые сверху.",
    kinds: { all: "Всё", dialogue: "Диалоги", viewing: "Просмотры", offer: "Предложения", action: "Действия", note: "Заметки" },
    dialogue: (code: string, page: string) => `Диалог ${code} · ${page}`,
    messages: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "сообщение" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "сообщения" : "сообщений"}`,
    viewing: (ref: string) => `Просмотр ${ref}`,
    offer: (title: string) => `Предложение: ${title}`,
    planned: "Запланировано",
    done: "Выполнено",
    rescheduled: "Перенесено",
    transferred: "Передано",
    cancelled: "Отменено",
    stage: (from: string, to: string) => `Этап: ${from} → ${to}`,
    stageFirst: (to: string) => `Этап: ${to}`,
    note: "Заметка",
    empty: "Записей этого вида пока нет.",
    actionsError: "Действия по\u00a0возможностям не\u00a0загрузились.",
    retry: "Повторить",
    more: (n: number) => `Показать ещё ${n}`,
  },
};

export type ClientsText = typeof RU;

const RO: ClientsText = {
  lead: "O singură fișă pentru fiecare client — oriunde ar fi scris. Rândul deschide fișa: istoricul, vizionările, ofertele și oportunitățile.",
  cols: { segment: "Segment", object: "Proprietate", potential: "Potențial / lună", next: "Următoarea acțiune" },
  filters: {
    label: "Filtrele clienților", segment: "Segmentul de afaceri", overdue: "Doar cu termen depășit",
    shown: (n, of) => `Afișați ${n} din ${of}`,
  },
  overdue: "termen depășit",
  opportunities: (n) => `${n} ${n === 1 ? "oportunitate" : n % 100 >= 1 && n % 100 <= 19 ? "oportunități" : "de oportunități"}`,
  noStage: "Fără oportunitate",
  empty: "Nu există clienți pentru aceste filtre.",
  emptyAction: "Resetați filtrele",
  focus: {
    title: "Necesită atenție azi", lead: "Pașii următori întârziați și cei de azi — întâi cei mai vechi",
    more: (count: string) => `Toate întârziate · ${count}`, late: "întârziat", today: "azi", none: "Azi totul este la termen: nu sunt pași întârziați sau programați pentru azi.",
  },
  stages: { label: "Clienții pe etape", all: "Toți clienții" },
  quick: { kicker: "Client", list: "Oportunitățile clientului", openCard: "Deschideți fișa clientului", openRow: "Vizualizare rapidă" },
  kpi: {
    label: "Rezumatul clienților", total: "Clienți", totalNote: "Toate fișele, fără filtre",
  },
  history: {
    title: "Istoricul interacțiunii",
    lead: "Dialogurile, vizionările, ofertele și acțiunile pe oportunități — într-un singur flux, cele noi primele.",
    kinds: { all: "Toate", dialogue: "Dialoguri", viewing: "Vizionări", offer: "Oferte", action: "Acțiuni", note: "Note" },
    dialogue: (code, page) => `Dialogul ${code} · ${page}`,
    messages: (n) => `${n} ${n === 1 ? "mesaj" : n % 100 >= 1 && n % 100 <= 19 ? "mesaje" : "de mesaje"}`,
    viewing: (ref) => `Vizionarea ${ref}`,
    offer: (title) => `Ofertă: ${title}`,
    planned: "Planificată",
    done: "Realizată",
    rescheduled: "Amânată",
    transferred: "Transferată",
    cancelled: "Anulată",
    stage: (from, to) => `Etapa: ${from} → ${to}`,
    stageFirst: (to) => `Etapa: ${to}`,
    note: "Notă",
    empty: "Încă nu există înregistrări de acest tip.",
    actionsError: "Acțiunile pe oportunități nu s-au încărcat.",
    retry: "Reîncercați",
    more: (n) => `Afișați încă ${n}`,
  },
};

export const useClientsText = (): ClientsText => (useDeskLang() === "ru" ? RU : RO);
