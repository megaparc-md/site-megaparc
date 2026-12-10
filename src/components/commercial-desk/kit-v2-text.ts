import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the kit's second slice (Desk v2-2, 10.12.2026): the table, the form fields, the media and page frames,
 * the prototype mark, the empty state and the funnel board. RO / RU are the interface (OWNER «LANGUAGE POLICY», 10.12.2026); the EN
 * entries only keep the type complete — no switch offers English.
 */
const RU = {
  table: {
    sortAsc: "по возрастанию",
    sortDesc: "по убыванию",
    sortBy: (label: string) => `Сортировать: ${label}`,
    open: "Открыть",
    rows: (shown: number, total: number) => (shown === total ? `${total} записей` : `${shown} из ${total}`),
    more: "Показать ещё",
  },
  field: {
    required: "обязательно",
    optional: "необязательно",
    errorPrefix: "Ошибка:",
    currency: "Валюта",
    amount: "Сумма",
    date: "Дата",
    time: "Время",
    choose: "Выбрать файл",
    chooseMany: "Выбрать файлы",
    noFile: "Файл не выбран",
    chosen: (count: number) => `Выбрано файлов: ${count}`,
    clear: "Очистить",
  },
  form: {
    save: "Сохранить",
    saving: "Сохраняем…",
    cancel: "Отменить",
    unsaved: "Есть несохранённые изменения",
    leave: "Изменения не сохранены. Закрыть без сохранения?",
    saved: "Сохранено",
  },
  media: {
    missing: "Фотографии ещё нет",
    processing: "Файл обрабатывается",
    failed: "Файл не открылся",
    zoom: "Открыть крупно",
  },
  page: {
    of: (page: number, total: number) => `Страница ${page} из ${total}`,
    sheet: "Лист A4",
  },
  prototype: {
    mark: "Прототип · демо-данные",
    band: "Это прототип на тестовых данных: ничего не сохраняется и не отправляется. В рабочем Desk раздела пока нет.",
  },
  board: {
    empty: "Пусто",
    overdue: "Просрочено",
    dueToday: "Сегодня",
    due: "Срок",
    next: "Следующее действие",
    owner: "Ответственный",
    postponed: "Отложено до",
    clarify: "Нужно уточнение",
    potential: "Потенциальная аренда",
    perMonth: "в мес.",
    source: "Источник",
    stage: "Этап",
    lastResult: "Последний результат",
    origin: { outbound: "Собственный поиск", inbound: "Входящее обращение", broker: "От риелтора" } as Record<string, string>,
    scrollHint: "Прокрутите доску вбок, чтобы увидеть все этапы",
    stages: "Этапы воронки",
    prevStage: "Предыдущий этап",
    nextStage: "Следующий этап",
  },
};

export type KitV2Text = typeof RU;

const RO: KitV2Text = {
  table: {
    sortAsc: "crescător",
    sortDesc: "descrescător",
    sortBy: (label: string) => `Sortare: ${label}`,
    open: "Deschideți",
    rows: (shown: number, total: number) => (shown === total ? `${total} înregistrări` : `${shown} din ${total}`),
    more: "Arată mai multe",
  },
  field: {
    required: "obligatoriu",
    optional: "opțional",
    errorPrefix: "Eroare:",
    currency: "Valuta",
    amount: "Suma",
    date: "Data",
    time: "Ora",
    choose: "Alegeți fișierul",
    chooseMany: "Alegeți fișierele",
    noFile: "Niciun fișier ales",
    chosen: (count: number) => `Fișiere alese: ${count}`,
    clear: "Șterge",
  },
  form: {
    save: "Salvează",
    saving: "Se salvează…",
    cancel: "Anulează",
    unsaved: "Există modificări nesalvate",
    leave: "Modificările nu sunt salvate. Închideți fără a salva?",
    saved: "Salvat",
  },
  media: {
    missing: "Încă nu există fotografie",
    processing: "Fișierul se procesează",
    failed: "Fișierul nu s-a deschis",
    zoom: "Deschideți mărit",
  },
  page: {
    of: (page: number, total: number) => `Pagina ${page} din ${total}`,
    sheet: "Foaie A4",
  },
  prototype: {
    mark: "Prototip · date demo",
    band: "Acesta este un prototip pe date de test: nimic nu se salvează și nu se trimite. Secțiunea nu există încă în Desk-ul de lucru.",
  },
  board: {
    empty: "Gol",
    overdue: "Întârziat",
    dueToday: "Astăzi",
    due: "Termen",
    next: "Următoarea acțiune",
    owner: "Responsabil",
    postponed: "Amânat până la",
    clarify: "Necesită clarificare",
    potential: "Chirie potențială",
    perMonth: "pe lună",
    source: "Sursa",
    stage: "Etapa",
    lastResult: "Ultimul rezultat",
    origin: { outbound: "Căutare proprie", inbound: "Solicitare primită", broker: "De la agent imobiliar" },
    scrollHint: "Derulați tabla lateral pentru a vedea toate etapele",
    stages: "Etapele pâlniei",
    prevStage: "Etapa anterioară",
    nextStage: "Etapa următoare",
  },
};

const EN: KitV2Text = {
  table: {
    sortAsc: "ascending",
    sortDesc: "descending",
    sortBy: (label: string) => `Sort: ${label}`,
    open: "Open",
    rows: (shown: number, total: number) => (shown === total ? `${total} records` : `${shown} of ${total}`),
    more: "Show more",
  },
  field: {
    required: "required",
    optional: "optional",
    errorPrefix: "Error:",
    currency: "Currency",
    amount: "Amount",
    date: "Date",
    time: "Time",
    choose: "Choose a file",
    chooseMany: "Choose files",
    noFile: "No file chosen",
    chosen: (count: number) => `Files chosen: ${count}`,
    clear: "Clear",
  },
  form: {
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    unsaved: "There are unsaved changes",
    leave: "The changes are not saved. Close without saving?",
    saved: "Saved",
  },
  media: {
    missing: "No photograph yet",
    processing: "The file is being processed",
    failed: "The file did not open",
    zoom: "Open large",
  },
  page: {
    of: (page: number, total: number) => `Page ${page} of ${total}`,
    sheet: "A4 sheet",
  },
  prototype: {
    mark: "Prototype · demo data",
    band: "A prototype on test data: nothing is saved or sent. The working Desk has no such section yet.",
  },
  board: {
    empty: "Empty",
    overdue: "Overdue",
    dueToday: "Today",
    due: "Due",
    next: "Next action",
    owner: "Owner",
    postponed: "Postponed until",
    clarify: "Needs clarification",
    potential: "Potential rent",
    perMonth: "per month",
    source: "Source",
    stage: "Stage",
    lastResult: "Last result",
    origin: { outbound: "Own search", inbound: "Incoming enquiry", broker: "From a realtor" },
    scrollHint: "Scroll the board sideways to see every stage",
    stages: "Funnel stages",
    prevStage: "Previous stage",
    nextStage: "Next stage",
  },
};

const TEXT = { ru: RU, ro: RO, en: EN };

export function useKitV2Text(): KitV2Text {
  return TEXT[useDeskLang()];
}
