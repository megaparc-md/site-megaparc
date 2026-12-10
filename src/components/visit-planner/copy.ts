import type { Locale } from "@/components/visit-planner/store";

/**
 * VISIT PLANNER — the visitor's wording, RO / RU / EN (OWNER «VISIT PLANNER & COMMERCIAL DESK V1», 2026-11-27).
 * Rules: a request is «a request» until an employee confirms it — «confirmed» is said only for a confirmed visit; no price, term or
 * availability promise; the property's facts come from the property record, never from this file. RU / RO typography (no hanging
 * short words, a dash never starts a line) is applied by `tidy` to every string.
 */
const NB = String.fromCharCode(160);
const short = { ru: "в|во|на|и|с|со|к|о|об|у|по|за|из|от|до|не|ни|а|но|для|или|же|бы|ли|это|вы|мы|я|он|при|без|под|над", ro: "și|la|de|în|cu|pe|o|un|a|e|să|ce|nu|vă|se|ne|le|al|ai|din|sau|ca|mai|prin|până|este" };

function tidy(text: string, locale: Locale): string {
  if (locale === "en") return text;
  const words = new RegExp(`(^|[\\s(«„])(${short[locale]})\\s`, "giu");
  // twice: two short words in a row
  return text.replace(words, `$1$2${NB}`).replace(words, `$1$2${NB}`).replace(/\s—/g, `${NB}—`);
}

const raw = {
  ru: {
    kicker: "Персональный просмотр",
    lead: "Выберите день и время — менеджер MEGAPARC подтвердит запрос и встретит вас у входа.",
    facts: { duration: "Около {n} минут", durationLabel: "Длительность", with: "С менеджером MEGAPARC", withLabel: "Формат", levels: "Весь объект, все уровни", levelsLabel: "Что покажем" },
    offered: "предлагается в аренду",
    tour: "Виртуальный тур 360°", map: "Открыть на карте", route: "Построить маршрут", property: "Страница объекта",
    demo: { mark: "OWNER PREVIEW · тестовые данные", text: "Расписание демонстрационное, запрос сохраняется только в этом браузере и никуда не отправляется.", desk: "Открыть Commercial Desk" },
    steps: { date: "Дата", time: "Время", contact: "Контакты" },
    calendar: { prev: "Предыдущий месяц", next: "Следующий месяц", open: "есть свободное время", none: "нет свободного времени", today: "сегодня", legend: "Доступны только дни со свободным временем. Время указано по Кишинэу.", empty: "В ближайшие {n} дней свободного времени нет. Напишите или позвоните — подберём время лично." },
    slots: { pick: "Сначала выберите день", morning: "Утро", afternoon: "День", none: "На этот день свободного времени не осталось — выберите другой.", selected: "Вы выбрали", zone: "по времени Кишинэу", summary: "Ваш запрос" },
    form: {
      config: "Что вас интересует", configs: { floor: "Весь этаж", a: "Блок A", b: "Блок B", consult: "Нужна консультация" },
      name: "Имя и фамилия", company: "Компания / бренд", phone: "Телефон", email: "E-mail", note: "Комментарии и пожелания", notePh: "Например: формат бизнеса, сколько человек приедет, что важно увидеть",
      language: "Язык общения", optional: "необязательно", notice: "Для записи на просмотр «MEGAPARC» S.R.L. обрабатывает ваше имя, телефон и e-mail, по вашему желанию — компанию и комментарий, а также выбранный объект, дату и время визита. Телефон и e-mail нужны, чтобы подтвердить, перенести или отменить визит; без них онлайн-запись невозможна — вы можете записаться по телефону. Заявку получают секретарь и ответственный сотрудник отдела продаж MEGAPARC; данные хранятся у Cloudflare, а в рабочую группу Telegram приходит уведомление без ваших контактных данных. Мы не используем ваши данные для рекламы. Данные хранятся до 180 дней после последнего действия по заявке; отменить или удалить заявку можно по личной ссылке, которую вы получите после отправки.",
      known: "Ответим по контактам, которые вы указали в чате:", knownEdit: "Изменить контакты",
      submit: "Отправить запрос на просмотр", after: "Это запрос, а не подтверждение: время закрепляется за вами и подтверждается менеджером.",
      noticeMore: "Подробнее — Политика конфиденциальности",
      errors: { slot: "Выберите день и время.", name: "Укажите имя и фамилию.", phone: "Укажите телефон, по которому можно подтвердить просмотр.", email: "Укажите e-mail, по которому можно ответить.", taken: "Это время только что заняли. Выберите другое — календарь обновлён.", summary: "Проверьте отмеченные поля" },
    },
    languages: { ro: "Română", ru: "Русский", en: "English" },
    status: {
      requested: { mark: "Ожидает подтверждения", title: "Запрос получен.", text: "Время закреплено за вами. Менеджер MEGAPARC подтвердит просмотр — до подтверждения визит не считается назначенным." },
      confirmed: { mark: "Подтверждён", title: "Просмотр подтверждён.", text: "Менеджер MEGAPARC встретит вас у входа в назначенное время." },
      moved: "Менеджер изменил время просмотра. Новое время — ниже.",
      cancelledClient: { mark: "Отменён", title: "Запрос отменён.", text: "Вы отменили запрос. Выбрать другое время можно в любой момент." },
      cancelledStaff: { mark: "Отменён", title: "Просмотр отменён.", text: "Менеджер отменил просмотр. Выберите другое время или свяжитесь с нами." },
      declined: { mark: "Не подтверждён", title: "Это время подтвердить не удалось.", text: "Выберите другое время — или свяжитесь с нами, подберём лично." },
      completed: { mark: "Состоялся", title: "Просмотр состоялся.", text: "Спасибо, что приехали. Следующий шаг — коммерческое предложение и техническая проверка вашего формата." },
      no_show: { mark: "Не состоялся", title: "Просмотр не состоялся.", text: "Выберите другое время — будем рады показать объект." },
      ref: "Номер запроса", when: "Дата и время", where: "Адрес", who: "Вас встретит", manager: "менеджер MEGAPARC", message: "Сообщение менеджера",
      line: { received: "Запрос получен", confirm: "Подтверждение менеджером", visit: "Просмотр" },
      ics: "Добавить в календарь", icsWait: "Календарная встреча появится после подтверждения.", move: "Выбрать другое время", cancel: "Отменить запрос", cancelAsk: "Отменить этот запрос на просмотр?", yes: "Да, отменить", no: "Оставить", again: "Запланировать новый просмотр",
      moving: "Выберите новое время. До подтверждения менеджером действует прежний запрос.", keep: "Оставить прежнее время", moveSubmit: "Попросить это время",
      notFound: "Запрос не найден в этом браузере. Запланируйте просмотр заново.", icsTitle: "Просмотр: {name} · MEGAPARC", icsText: "Персональный просмотр {name}. Номер запроса: {ref}.",
    },
    closed: { title: "Запись на просмотр пока недоступна.", text: "Свяжитесь с нами напрямую — предложим день и время лично." },
    remote: {
      keep: "Сохраните ссылку на эту страницу: по ней можно проверить статус, перенести или отменить запрос.",
      notFound: "Запрос не найден или удалён. Запланируйте просмотр заново.",
      offline: "Сервис записи сейчас не отвечает. Попробуйте чуть позже или свяжитесь с нами напрямую — подберём время лично.",
      rate: "Слишком много запросов подряд. Попробуйте позже или свяжитесь с нами напрямую.",
      challenge: "Не удалось пройти автоматическую проверку. Обновите страницу и попробуйте ещё раз.",
      state: "Статус запроса уже изменился — показываем актуальный.",
      sending: "Отправляем запрос…",
      erase: "Удалить запрос и мои данные",
      eraseAsk: "Удалить запрос и ваши контактные данные? Время освободится, восстановить запрос будет нельзя.",
      eraseYes: "Да, удалить",
      erased: "Запрос и ваши данные удалены. Время освобождено — запланировать новый просмотр можно в любой момент.",
      contactNeeded: "Укажите контакты: данные из чата больше недоступны.",
    },
    entry: { title: "Выберите день и время просмотра", text: "Свободные интервалы — в календаре. Запрос подтверждает менеджер MEGAPARC.", cta: "Запланировать просмотр", meta: "Около {n} минут · с менеджером MEGAPARC", demo: "Preview · тестовые данные" },
  },
  ro: {
    kicker: "Vizionare personală",
    lead: "Alegeți ziua și ora — managerul MEGAPARC confirmă cererea și vă întâmpină la intrare.",
    facts: { duration: "Circa {n} minute", durationLabel: "Durata", with: "Cu managerul MEGAPARC", withLabel: "Formatul", levels: "Întreaga proprietate, toate nivelurile", levelsLabel: "Ce vă arătăm" },
    offered: "propuși spre închiriere",
    tour: "Tur virtual 360°", map: "Deschideți pe hartă", route: "Planificați traseul", property: "Pagina proprietății",
    demo: { mark: "OWNER PREVIEW · date de test", text: "Programul este demonstrativ, cererea se păstrează doar în acest browser și nu se trimite nicăieri.", desk: "Deschideți Commercial Desk" },
    steps: { date: "Data", time: "Ora", contact: "Contacte" },
    calendar: { prev: "Luna precedentă", next: "Luna următoare", open: "există ore libere", none: "nu există ore libere", today: "astăzi", legend: "Sunt disponibile doar zilele cu ore libere. Ora este cea a Chișinăului.", empty: "În următoarele {n} zile nu există ore libere. Scrieți-ne sau sunați — stabilim ora personal." },
    slots: { pick: "Alegeți mai întâi ziua", morning: "Dimineața", afternoon: "După-amiaza", none: "Pentru această zi nu au mai rămas ore libere — alegeți alta.", selected: "Ați ales", zone: "ora Chișinăului", summary: "Cererea dumneavoastră" },
    form: {
      config: "Ce vă interesează", configs: { floor: "Întregul etaj", a: "Blocul A", b: "Blocul B", consult: "Am nevoie de consultanță" },
      name: "Nume și prenume", company: "Companie / brand", phone: "Telefon", email: "E-mail", note: "Comentarii și preferințe", notePh: "De exemplu: formatul afacerii, câte persoane veniți, ce doriți să vedeți",
      language: "Limba de comunicare", optional: "opțional", notice: "Pentru programarea vizionării, „MEGAPARC” S.R.L. prelucrează numele, telefonul și e-mailul dumneavoastră, la alegere — compania și un comentariu, precum și proprietatea, data și ora alese. Telefonul și e-mailul sunt necesare pentru a confirma, reprograma sau anula vizita; fără ele programarea online nu este posibilă — vă puteți programa telefonic. Solicitarea este primită de secretară și de angajatul responsabil din departamentul de vânzări MEGAPARC; datele sunt păstrate la Cloudflare, iar în grupul de lucru Telegram ajunge o notificare fără datele dumneavoastră de contact. Nu folosim datele dumneavoastră în scopuri publicitare. Datele se păstrează până la 180 de zile după ultima acțiune privind solicitarea; o puteți anula sau șterge prin linkul personal primit după trimitere.",
      known: "Vă răspundem la datele de contact indicate în chat:", knownEdit: "Modificați datele de contact",
      submit: "Trimiteți cererea de vizionare", after: "Aceasta este o cerere, nu o confirmare: ora vă este rezervată și este confirmată de manager.",
      noticeMore: "Detalii — Politica de confidențialitate",
      errors: { slot: "Alegeți ziua și ora.", name: "Indicați numele și prenumele.", phone: "Indicați telefonul la care putem confirma vizionarea.", email: "Indicați un e-mail la care vă putem răspunde.", taken: "Această oră tocmai a fost ocupată. Alegeți alta — calendarul este actualizat.", summary: "Verificați câmpurile marcate" },
    },
    languages: { ro: "Română", ru: "Русский", en: "English" },
    status: {
      requested: { mark: "Așteaptă confirmarea", title: "Cererea a fost primită.", text: "Ora vă este rezervată. Managerul MEGAPARC confirmă vizionarea — până la confirmare vizita nu este considerată stabilită." },
      confirmed: { mark: "Confirmată", title: "Vizionarea este confirmată.", text: "Managerul MEGAPARC vă întâmpină la intrare la ora stabilită." },
      moved: "Managerul a modificat ora vizionării. Noua oră este mai jos.",
      cancelledClient: { mark: "Anulată", title: "Cererea a fost anulată.", text: "Ați anulat cererea. Puteți alege oricând altă oră." },
      cancelledStaff: { mark: "Anulată", title: "Vizionarea a fost anulată.", text: "Managerul a anulat vizionarea. Alegeți altă oră sau contactați-ne." },
      declined: { mark: "Neconfirmată", title: "Această oră nu a putut fi confirmată.", text: "Alegeți altă oră — sau contactați-ne și o stabilim personal." },
      completed: { mark: "A avut loc", title: "Vizionarea a avut loc.", text: "Vă mulțumim că ați venit. Pasul următor — oferta comercială și verificarea tehnică a formatului dumneavoastră." },
      no_show: { mark: "Nu a avut loc", title: "Vizionarea nu a avut loc.", text: "Alegeți altă oră — vă arătăm cu plăcere proprietatea." },
      ref: "Numărul cererii", when: "Data și ora", where: "Adresa", who: "Vă întâmpină", manager: "managerul MEGAPARC", message: "Mesajul managerului",
      line: { received: "Cerere primită", confirm: "Confirmarea managerului", visit: "Vizionarea" },
      ics: "Adăugați în calendar", icsWait: "Evenimentul de calendar apare după confirmare.", move: "Alegeți altă oră", cancel: "Anulați cererea", cancelAsk: "Anulați această cerere de vizionare?", yes: "Da, anulați", no: "Păstrați", again: "Programați o nouă vizită",
      moving: "Alegeți noua oră. Până la confirmarea managerului rămâne valabilă cererea anterioară.", keep: "Păstrați ora anterioară", moveSubmit: "Solicitați această oră",
      notFound: "Cererea nu a fost găsită în acest browser. Planificați din nou vizionarea.", icsTitle: "Vizionare: {name} · MEGAPARC", icsText: "Vizionare personală {name}. Numărul cererii: {ref}.",
    },
    closed: { title: "Programarea vizionărilor nu este disponibilă deocamdată.", text: "Contactați-ne direct — vă propunem ziua și ora personal." },
    remote: {
      keep: "Păstrați linkul acestei pagini: cu el puteți verifica starea cererii, o puteți muta sau anula.",
      notFound: "Cererea nu a fost găsită sau a fost ștearsă. Planificați din nou vizionarea.",
      offline: "Serviciul de programare nu răspunde momentan. Încercați puțin mai târziu sau contactați-ne direct — vă propunem ora personal.",
      rate: "Prea multe cereri la rând. Încercați mai târziu sau contactați-ne direct.",
      challenge: "Verificarea automată nu a reușit. Reîncărcați pagina și încercați din nou.",
      state: "Starea cererii s-a schimbat deja — vă arătăm situația actuală.",
      sending: "Trimitem cererea…",
      erase: "Ștergeți cererea și datele mele",
      eraseAsk: "Ștergeți cererea și datele dumneavoastră de contact? Intervalul se eliberează, iar cererea nu mai poate fi restabilită.",
      eraseYes: "Da, ștergeți",
      erased: "Cererea și datele dumneavoastră au fost șterse. Intervalul a fost eliberat — puteți planifica oricând o nouă vizionare.",
      contactNeeded: "Indicați datele de contact: datele din chat nu mai sunt disponibile.",
    },
    entry: { title: "Alegeți ziua și ora vizionării", text: "Intervalele libere sunt în calendar. Cererea este confirmată de managerul MEGAPARC.", cta: "Programați o vizită", meta: "Circa {n} minute · cu managerul MEGAPARC", demo: "Preview · date de test" },
  },
  en: {
    kicker: "Private viewing",
    lead: "Choose a day and a time — a MEGAPARC manager confirms your request and meets you at the entrance.",
    facts: { duration: "About {n} minutes", durationLabel: "Duration", with: "With a MEGAPARC manager", withLabel: "Format", levels: "The whole property, every level", levelsLabel: "What you see" },
    offered: "offered for lease",
    tour: "360° virtual tour", map: "Open on the map", route: "Get directions", property: "Property page",
    demo: { mark: "OWNER PREVIEW · test data", text: "The schedule is a demonstration; your request is kept in this browser only and is not sent anywhere.", desk: "Open the Commercial Desk" },
    steps: { date: "Date", time: "Time", contact: "Contact" },
    calendar: { prev: "Previous month", next: "Next month", open: "times available", none: "no times available", today: "today", legend: "Only days with free times can be chosen. Times are Chișinău time.", empty: "There are no free times in the next {n} days. Write or call us and we will arrange a time personally." },
    slots: { pick: "Choose a day first", morning: "Morning", afternoon: "Afternoon", none: "No free times are left for this day — please choose another.", selected: "You chose", zone: "Chișinău time", summary: "Your request" },
    form: {
      config: "What interests you", configs: { floor: "The whole floor", a: "Block A", b: "Block B", consult: "I need a consultation" },
      name: "First and last name", company: "Company / brand", phone: "Phone", email: "E-mail", note: "Comments and wishes", notePh: "For example: your business format, how many of you are coming, what matters to see",
      language: "Preferred language", optional: "optional", notice: "To book a viewing, „MEGAPARC” S.R.L. processes your name, phone number and e-mail address, optionally your company and a comment, as well as the chosen property, date and time of the visit. Your phone and e-mail are needed to confirm, reschedule or cancel the visit; without them online booking is not possible — you can book by phone. The request is received by the secretary and the responsible MEGAPARC sales employee; the data are stored with Cloudflare, and the Telegram working group receives a notice without your contact details. We do not use your data for marketing. The data are kept for up to 180 days after the last action on the request; you can cancel or delete it through the personal link you receive after sending.",
      known: "We will reply using the contact details you gave in the chat:", knownEdit: "Change the contact details",
      submit: "Send the viewing request", after: "This is a request, not a confirmation: the time is held for you and confirmed by a manager.",
      noticeMore: "Details — Privacy Policy",
      errors: { slot: "Choose a day and a time.", name: "Enter your first and last name.", phone: "Enter a phone number we can confirm the viewing on.", email: "Enter an e-mail address we can reply to.", taken: "This time has just been taken. Please choose another — the calendar is updated.", summary: "Please check the marked fields" },
    },
    languages: { ro: "Română", ru: "Русский", en: "English" },
    status: {
      requested: { mark: "Awaiting confirmation", title: "Request received.", text: "The time is held for you. A MEGAPARC manager will confirm the viewing — until then the visit is not yet arranged." },
      confirmed: { mark: "Confirmed", title: "Your viewing is confirmed.", text: "A MEGAPARC manager will meet you at the entrance at the agreed time." },
      moved: "The manager changed the time of the viewing. The new time is below.",
      cancelledClient: { mark: "Cancelled", title: "Request cancelled.", text: "You cancelled the request. You can choose another time whenever you like." },
      cancelledStaff: { mark: "Cancelled", title: "Viewing cancelled.", text: "The manager cancelled the viewing. Choose another time or contact us." },
      declined: { mark: "Not confirmed", title: "This time could not be confirmed.", text: "Choose another time — or contact us and we will arrange it personally." },
      completed: { mark: "Held", title: "The viewing took place.", text: "Thank you for coming. The next step is the commercial proposal and the technical check of your format." },
      no_show: { mark: "Not held", title: "The viewing did not take place.", text: "Choose another time — we will be glad to show you the property." },
      ref: "Request number", when: "Date and time", where: "Address", who: "You will be met by", manager: "a MEGAPARC manager", message: "Message from the manager",
      line: { received: "Request received", confirm: "Confirmation by a manager", visit: "Viewing" },
      ics: "Add to calendar", icsWait: "The calendar event appears once the viewing is confirmed.", move: "Choose another time", cancel: "Cancel the request", cancelAsk: "Cancel this viewing request?", yes: "Yes, cancel", no: "Keep it", again: "Schedule a new viewing",
      moving: "Choose the new time. Until a manager confirms it, the earlier request stays in force.", keep: "Keep the earlier time", moveSubmit: "Ask for this time",
      notFound: "The request was not found in this browser. Please plan the viewing again.", icsTitle: "Viewing: {name} · MEGAPARC", icsText: "Private viewing of {name}. Request number: {ref}.",
    },
    closed: { title: "Viewings cannot be booked online yet.", text: "Contact us directly and we will suggest a day and a time personally." },
    remote: {
      keep: "Keep the link to this page: it lets you check the status, move or cancel the request.",
      notFound: "The request was not found or has been deleted. Please plan the viewing again.",
      offline: "The booking service is not responding right now. Try again shortly or contact us directly and we will find a time personally.",
      rate: "Too many requests in a row. Try again later or contact us directly.",
      challenge: "The automatic check did not pass. Reload the page and try again.",
      state: "The request has already changed — showing its current status.",
      sending: "Sending the request…",
      erase: "Delete the request and my details",
      eraseAsk: "Delete the request and your contact details? The time is released and the request cannot be restored.",
      eraseYes: "Yes, delete",
      erased: "The request and your details have been deleted. The time has been released — you can plan a new viewing at any time.",
      contactNeeded: "Please enter your contact details: the details from the chat are no longer available.",
    },
    entry: { title: "Choose the day and time of your viewing", text: "Free times are in the calendar. A MEGAPARC manager confirms the request.", cta: "Schedule a viewing", meta: "About {n} minutes · with a MEGAPARC manager", demo: "Preview · test data" },
  },
};

export type VisitCopy = (typeof raw)["ru"];

function tidyAll<T>(value: T, locale: Locale): T {
  if (typeof value === "string") return tidy(value, locale) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, tidyAll(item, locale)])) as T;
  return value;
}

export const visitCopy: Record<Locale, VisitCopy> = { ru: tidyAll(raw.ru, "ru"), ro: tidyAll(raw.ro, "ro"), en: raw.en };

/** the Intl locale of dates */
export const dateLocale = (locale: Locale) => (locale === "ru" ? "ru-RU" : locale === "ro" ? "ro-RO" : "en-GB");
