import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the premium UI pass (OWNER directive 09.12.2026, «PREMIUM UI/UX»), RO / RU / EN. Kept apart from i18n.ts so
 * the sections other sessions add there never collide with this pass. Presentation only: honest «no data» words and the property cards'
 * status and next step — nothing here decides a right or changes a record.
 */
const RU = {
  /** a figure the Desk cannot know yet — never shown as 0 */
  noData: "нет данных",
  noDataPeriod: "нет обращений за период",
  /** an empty column of a board (negotiations, opportunities) — a word, never a lone dash */
  boardEmpty: "Пока пусто",
  property: {
    status: "Статус объекта",
    noOffer: "Свободных помещений нет",
    next: "Следующий шаг",
    waiting: (n: number) => (n === 1 ? "1 заявка ждёт подтверждения" : n < 5 ? `${n} заявки ждут подтверждения` : `${n} заявок ждут подтверждения`),
    openRequests: "Открыть заявки",
    nextVisit: (when: string) => `Ближайший показ — ${when}`,
    inWork: (n: number) => `Клиентов в работе: ${n}`,
    openClients: "Клиенты",
    quiet: "Новых заявок и показов нет",
    offline: "Онлайн-запись для объекта не подключена",
    area: "Площадь объекта",
  },
  /** the editor kit (editor-kit.tsx): one pattern for every Desk editor — CMS pages, adverts, LinkedIn, marketing */
  editor: {
    langs: { ru: "Русский", ro: "Română", en: "English" } as Record<"ru" | "ro" | "en", string>,
    langGroup: "Язык текста",
    missing: "не заполнено",
    preview: { draft: "Предпросмотр · черновик", review: "Предпросмотр · на проверке", published: "Предпросмотр · опубликовано" } as Record<"draft" | "review" | "published", string>,
    publish: { draft: "Черновик", review: "На проверке", published: "Опубликовано" } as Record<"draft" | "review" | "published", string>,
    /** the preview's caption when the record has no draft · review · published state of the kit (e.g. a LinkedIn post: its status chip sits beside) */
    previewPlain: "Предпросмотр",
    /** the LinkedIn editor's media card (the limits are the server's: linkedin-rules.ts) */
    li: {
      images: "Изображения",
      mediaHint: "Одно изображение — обычная публикация, от двух до девяти — подборка. Без изображения публикация со ссылкой покажет карточку сайта.",
      video: "Видео",
      videoNote: "Видео публикуется одно, без изображений, и только вручную. Чтобы выбрать изображения, уберите видео.",
      more: (n: number) => `ещё ${n}`,
    },
    photos: {
      main: "Главное фото", add: "Добавить", remove: "Убрать", earlier: "Раньше", later: "Позже",
      chosen: (n: number, total: number) => `Выбрано ${n} из ${total}`, available: "Можно добавить", none: "Фото не выбраны",
    },
    /** the CMS kit (approval, version, compare, preview frame): the seven approval states are computed by the server — the kit only names them */
    approval: {
      none: "Исходные тексты",
      draft: "Черновик", review: "На согласовании", second_review: "Нужен второй согласующий", owner_decision: "Ждёт решения OWNER",
      approved: "Утверждено", published: "Опубликовано", returned: "Возвращено с причиной",
    } as Record<"none" | "draft" | "review" | "second_review" | "owner_decision" | "approved" | "published" | "returned", string>,
    /** the category of a change (the server decides it: A editorial · B significant · C the OWNER only) — on screen in words only */
    category: { A: "Редакционное изменение", B: "Существенное изменение", C: "Решение OWNER" } as Record<"A" | "B" | "C", string>,
    trail: {
      label: "Путь согласования",
      submitted: "Отправлено на согласование", notSubmitted: "Ещё не отправлено",
      approved: { first: "Согласовано", second: "Согласовано вторым согласующим", owner: "Утверждено OWNER" } as Record<"first" | "second" | "owner", string>,
      waiting: { first: "Ждёт согласования", second: "Ждёт второго согласующего", owner: "Ждёт решения OWNER" } as Record<"first" | "second" | "owner", string>,
      notApproved: "Ещё не согласовано",
      self: "утверждено автором черновика",
      returned: "Возвращено автору",
      release: "Выпуск на сайт", released: "На сайте", nextRelease: "Выйдет со следующим выпуском сайта",
    },
    version: {
      title: (n: number) => `Версия ${n}`, draft: "Открытый черновик", current: "Текущая",
      author: "Автор", authors: "Авторы", approvedBy: "Согласовал(а)", submitted: "Отправлено",
      basis: "Основание изменения", noBasis: "не указано",
      returned: "Причина возврата",
      changed: "Изменено", unchanged: "Без изменений относительно предыдущей версии",
      code: "Код версии",
    },
    compare: {
      title: "Сравнение версий", before: "Было", after: "Стало", onlyChanged: "Только изменённые",
      count: (n: number, total: number) => `Изменено полей: ${n} из ${total}`,
      same: "без изменений", empty: "Изменений нет.", noPhoto: "Фото не выбрано", emptyText: "пусто",
      removed: "удалено", added: "добавлено",
    },
    frame: {
      devices: { desktop: "Компьютер", tablet: "Планшет", phone: "Телефон" } as Record<"desktop" | "tablet" | "phone", string>,
      deviceGroup: "Ширина экрана",
      full: "Во весь экран", exitFull: "Свернуть",
      block: (name: string) => `Раздел: ${name}`,
      loading: "Загружаем предпросмотр…",
    },
    /** beside the label of a field that differs from the approved version (the bronze bar of .cd-field.is-changed) */
    changedTag: "изменено",
  },
};
type PremiumText = typeof RU;

const RO: PremiumText = {
  noData: "nu există date",
  noDataPeriod: "nicio solicitare în perioadă",
  boardEmpty: "Nimic deocamdată",
  property: {
    status: "Statutul proprietății",
    noOffer: "Nu există spații libere",
    next: "Pasul următor",
    waiting: (n: number) => (n === 1 ? "1 cerere așteaptă confirmarea" : `${n} cereri așteaptă confirmarea`),
    openRequests: "Deschideți cererile",
    nextVisit: (when: string) => `Următoarea vizionare — ${when}`,
    inWork: (n: number) => `Clienți în lucru: ${n}`,
    openClients: "Clienți",
    quiet: "Nicio cerere sau vizionare nouă",
    offline: "Programarea online nu este conectată pentru această proprietate",
    area: "Suprafața imobilului",
  },
  editor: {
    langs: { ru: "Русский", ro: "Română", en: "English" },
    langGroup: "Limba textului",
    missing: "necompletat",
    preview: { draft: "Previzualizare · ciornă", review: "Previzualizare · în verificare", published: "Previzualizare · publicat" },
    publish: { draft: "Ciornă", review: "În verificare", published: "Publicat" },
    previewPlain: "Previzualizare",
    li: {
      images: "Imagini",
      mediaHint: "O imagine — o publicare obișnuită, de la două la nouă — o selecție. Fără imagine, o publicare cu link afișează cardul site-ului.",
      video: "Video",
      videoNote: "Videoclipul se publică singur, fără imagini, și doar manual. Pentru a alege imagini, eliminați videoclipul.",
      more: (n: number) => `încă ${n}`,
    },
    photos: {
      main: "Fotografia principală", add: "Adăugați", remove: "Eliminați", earlier: "Mai devreme", later: "Mai târziu",
      chosen: (n: number, total: number) => `Selectate ${n} din ${total}`, available: "Pot fi adăugate", none: "Nicio fotografie selectată",
    },
    approval: {
      none: "Textele inițiale",
      draft: "Ciornă", review: "În aprobare", second_review: "E nevoie de al doilea aprobator", owner_decision: "Așteaptă decizia OWNER",
      approved: "Aprobat", published: "Publicat", returned: "Returnat cu motiv",
    },
    category: { A: "Modificare editorială", B: "Modificare semnificativă", C: "Decizia OWNER" },
    trail: {
      label: "Traseul aprobării",
      submitted: "Trimis spre aprobare", notSubmitted: "Încă netrimis",
      approved: { first: "Aprobat", second: "Aprobat de al doilea aprobator", owner: "Aprobat de OWNER" },
      waiting: { first: "Așteaptă aprobarea", second: "Așteaptă al doilea aprobator", owner: "Așteaptă decizia OWNER" },
      notApproved: "Încă neaprobat",
      self: "aprobat de autorul ciornei",
      returned: "Returnat autorului",
      release: "Publicare pe site", released: "Pe site", nextRelease: "Apare la următoarea publicare a site-ului",
    },
    version: {
      title: (n: number) => `Versiunea ${n}`, draft: "Ciornă deschisă", current: "Actuală",
      author: "Autor", authors: "Autori", approvedBy: "Aprobat de", submitted: "Trimis",
      basis: "Motivul modificării", noBasis: "nespecificat",
      returned: "Motivul returnării",
      changed: "Modificat", unchanged: "Fără modificări față de versiunea anterioară",
      code: "Codul versiunii",
    },
    compare: {
      title: "Compararea versiunilor", before: "A fost", after: "Acum", onlyChanged: "Doar cele modificate",
      count: (n: number, total: number) => `Câmpuri modificate: ${n} din ${total}`,
      same: "fără modificări", empty: "Nu există modificări.", noPhoto: "Nicio fotografie", emptyText: "gol",
      removed: "șters", added: "adăugat",
    },
    frame: {
      devices: { desktop: "Computer", tablet: "Tabletă", phone: "Telefon" },
      deviceGroup: "Lățimea ecranului",
      full: "Pe tot ecranul", exitFull: "Restrângeți",
      block: (name: string) => `Secțiunea: ${name}`,
      loading: "Se încarcă previzualizarea…",
    },
    changedTag: "modificat",
  },
};

const EN: PremiumText = {
  noData: "no data",
  noDataPeriod: "no enquiries in the period",
  boardEmpty: "Nothing here yet",
  property: {
    status: "Property status",
    noOffer: "No vacant space",
    next: "Next step",
    waiting: (n: number) => (n === 1 ? "1 request awaits confirmation" : `${n} requests await confirmation`),
    openRequests: "Open requests",
    nextVisit: (when: string) => `Next viewing — ${when}`,
    inWork: (n: number) => `Clients in progress: ${n}`,
    openClients: "Clients",
    quiet: "No new requests or viewings",
    offline: "Online booking is not connected for this property",
    area: "Property area",
  },
  editor: {
    langs: { ru: "Русский", ro: "Română", en: "English" },
    langGroup: "Text language",
    missing: "not filled in",
    preview: { draft: "Preview · draft", review: "Preview · in review", published: "Preview · published" },
    publish: { draft: "Draft", review: "In review", published: "Published" },
    previewPlain: "Preview",
    li: {
      images: "Images",
      mediaHint: "One image makes a single-image post, two to nine a multi-image post. Without an image, a post with a link shows the site card.",
      video: "Video",
      videoNote: "A video is posted alone, without images, and by hand only. Remove the video to choose images.",
      more: (n: number) => `${n} more`,
    },
    photos: {
      main: "Main photo", add: "Add", remove: "Remove", earlier: "Earlier", later: "Later",
      chosen: (n: number, total: number) => `${n} of ${total} selected`, available: "Available to add", none: "No photos selected",
    },
    approval: {
      none: "Original texts",
      draft: "Draft", review: "In approval", second_review: "Second approver needed", owner_decision: "Awaiting OWNER decision",
      approved: "Approved", published: "Published", returned: "Returned with a reason",
    },
    category: { A: "Editorial change", B: "Significant change", C: "OWNER decision" },
    trail: {
      label: "Approval path",
      submitted: "Sent for approval", notSubmitted: "Not sent yet",
      approved: { first: "Approved", second: "Approved by a second approver", owner: "Approved by the OWNER" },
      waiting: { first: "Awaiting approval", second: "Awaiting a second approver", owner: "Awaiting OWNER decision" },
      notApproved: "Not approved yet",
      self: "approved by the draft's author",
      returned: "Returned to the author",
      release: "Release to the site", released: "On the site", nextRelease: "Goes out with the next site release",
    },
    version: {
      title: (n: number) => `Version ${n}`, draft: "Open draft", current: "Current",
      author: "Author", authors: "Authors", approvedBy: "Approved by", submitted: "Sent",
      basis: "Reason for the change", noBasis: "not given",
      returned: "Reason for return",
      changed: "Changed", unchanged: "No changes from the previous version",
      code: "Version code",
    },
    compare: {
      title: "Version comparison", before: "Before", after: "After", onlyChanged: "Changed only",
      count: (n: number, total: number) => `Fields changed: ${n} of ${total}`,
      same: "unchanged", empty: "No changes.", noPhoto: "No photo", emptyText: "empty",
      removed: "removed", added: "added",
    },
    frame: {
      devices: { desktop: "Computer", tablet: "Tablet", phone: "Phone" },
      deviceGroup: "Screen width",
      full: "Full screen", exitFull: "Exit full screen",
      block: (name: string) => `Section: ${name}`,
      loading: "Loading the preview…",
    },
    changedTag: "changed",
  },
};

const TEXT = { ru: RU, ro: RO, en: EN } as const;

export function usePremiumText(): PremiumText {
  return TEXT[useDeskLang()];
}
