import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of «Риелторы и партнёры» (RO / RU). The data statuses of the figures are worded by the kit
 * (kit-text.ts); this file words the section itself. A commission is never a figure here: only the link to «Маркетинг и финансы» and
 * the mark «требует решения OWNER».
 * Terms (RM 10.12.2026): RU «закрепление клиента» on this screen (marketing keeps «атрибуция» of channels), RO «atribuire» everywhere;
 * «решение OWNER» / «decizia OWNER», never «OWNER GO»; a viewing of the premises is «просмотр» / «vizionare»; RO «proprietate» for a
 * property; the stage words are the Desk funnel's (funnel-text.ts); the register form uses the words of 0b's prospect form.
 */
/** a status inside a sentence: «Закрепление: подтверждено» */
const lower = (text: string) => text.charAt(0).toLocaleLowerCase() + text.slice(1);

const RU = {
  eyebrow: "Коммерческое развитие",
  title: "Партнёры",
  lead: "Агентства, брокеры, консультанты и другие компании, с которыми MEGAPARC развивает дело: отношения, приведённые клиенты и результат. Комиссия здесь не начисляется: её оформляют отдельным обязательством в разделе «Бюджеты и расходы» и только после решения OWNER.",
  prototype: "Прототип до подключения сервера: демонстрационные записи, изменения сохраняются только в этой вкладке браузера.",
  newPartner: "Новый партнёр",
  loading: "Загружаем реестр партнёров…",
  noRead: "Нет права читать реестр партнёров.",
  off: "Реестр партнёров на сервере пока не включён.",
  retry: "Повторить",
  tabs: { partners: "Партнёры", referrals: "Приведённые клиенты", sources: "Источники" },
  reviewBadge: (count: string) => `на проверке: ${count}`,
  kpi: {
    label: "Сводка партнёров",
    active: "Активные партнёры", activeNote: (total: string) => `из ${total} в реестре`,
    brought: "Приведено клиентов", broughtNote: "все регистрации от партнёров",
    review: "На проверке", reviewNote: "ждут решения о закреплении",
    contracts: "Договоры от\u00a0партнёров", contractsNote: "с подтверждённым закреплением",
  },
  coop: { prospect: "Переговоры", active: "Активный партнёр", paused: "Приостановлено", closed: "Завершено" } as Record<string, string>,
  attribution: { pending: "На проверке", disputed: "Спорное · на проверке", accepted: "Подтверждено", rejected: "Отклонено" } as Record<string, string>,
  attributionReason: { existing_client_match: "Совпадение с существующим клиентом" } as Record<string, string>,
  sourceUnknown: "Источник не указан",
  stage: {
    prospect: "Потенциальный арендатор", initial_contact: "Первичный контакт", qualification: "Квалификация", presentation: "Презентация", viewing: "Просмотр", offer: "Коммерческое предложение",
    negotiation: "Переговоры", contract_review: "Согласование договора", contract_signed: "Договор подписан",
  } as Record<string, string>,
  outcome: { won: "Договор подписан", postponed: "Отложено" } as Record<string, string>,
  outcomeClosed: "Закрыто без договора",
  stageNone: "Этап не передан",
  countNone: "Нет данных",
  stageNoOpportunity: "Без возможности · ждёт решения",
  kinds: { call: "Звонок", meeting: "Встреча", email: "Письмо", message: "Сообщение", viewing: "Просмотр", other: "Другое" } as Record<string, string>,
  match: { phone: "телефон", email: "e-mail", company: "компания" } as Record<string, string>,
  filters: { status: "Статус сотрудничества", owner: "Ответственный", all: "Все", search: "Поиск по компании", attribution: "Закрепление", review: "На проверке", source: "Источник", partner: "Партнёр", contracts: "Договоры" },
  cols: {
    company: "Компания", status: "Статус", owner: "Ответственный", properties: "Объекты", brought: "Приведено", review: "На проверке", contracts: "Договоры",
    lastContact: "Последний контакт", client: "Клиент", partner: "Партнёр", property: "Объект", source: "Источник", attribution: "Закрепление", stage: "Этап",
    date: "Зарегистрирован", actions: "Действия", code: "Код", group: "Группа", channel: "Канал маркетинга", count: "Приведено клиентов",
  },
  never: "ещё не было",
  noProperties: "не указаны",
  empty: { partners: "Партнёров по этим условиям нет.", referrals: "Приведённых клиентов по этим условиям нет.", history: "Взаимодействий пока нет.", register: "В реестре пока нет партнёров." },
  card: {
    kicker: "Партнёр", facts: "Карточка партнёра", representative: "Представитель", phone: "Телефон", email: "E-mail", owner: "Ответственный MEGAPARC",
    status: "Статус сотрудничества", properties: "Объекты интереса", terms: "Условия сотрудничества", termsMissing: "Условия ещё не записаны.",
    result: "Заметка и итог", created: "В реестре с", updated: "Обновлено", notSet: "не указано", edit: "Изменить карточку",
    analytics: "Аналитика партнёра", analyticsNote: "Приведено — все регистрации; дальше воронка — только по клиентам с подтверждённым закреплением.",
    referrals: "Приведённые клиенты", register: "Зарегистрировать клиента", history: "История сотрудничества",
  },
  figures: {
    brought: "Приведено", qualified: "Квалифицировано", viewings: "Просмотры", offers: "Предложения", negotiations: "Переговоры", contracts: "Договоры",
    result: "Аренда по договорам в месяц", resultNote: "по подписанным договорам · не выручка за период",
  },
  commission: {
    title: "Комиссия партнёра", chip: "Требует решения OWNER",
    text: "Комиссию оформляют отдельным обязательством в разделе «Бюджеты и расходы». Пока нет решения OWNER, ничего не начисляется и обязательство не создаётся.",
    status: { not_created: "Обязательство не создано" } as Record<string, string>,
    linked: (count: string) => `Приведённых клиентов с привязкой к разделу «Бюджеты и расходы»: ${count}`,
    open: "Открыть «Бюджеты и расходы»",
  },
  r2: {
    funnelTitle: "Воронка клиентов от партнёров",
    funnelSub: "Приведено — все регистрации; дальше — только клиенты с подтверждённым закреплением",
    byPartner: "Приведено клиентов по партнёрам",
    byPartnerSub: "за всё время · нажмите на партнёра, чтобы открыть быстрый просмотр",
    quick: "Партнёр · быстрый просмотр",
    openCard: "Открыть карточку",
    recent: "Последние приведённые клиенты",
    shown: (shown: string, total: string) => `Показаны ${shown} из ${total}`,
    lastContact: "Последний контакт",
    nextAction: "Следующее действие",
    noNext: "не назначено",
    commissionLine: "Комиссия — только отдельным обязательством в разделе «Бюджеты и расходы» и только после решения OWNER.",
    partnerFilter: (name: string) => `Партнёр: ${name}`,
    reset: "Сбросить отбор",
  },
  board: {
    views: "Вид списка", cards: "Карточки", table: "Таблица",
    groups: { active: "Активные партнёры", prospect: "Потенциальные партнёры", rest: "На паузе и завершённые" } as Record<string, string>,
    groupNote: { active: "сначала те, у кого ближайшее действие", prospect: "переговоры о сотрудничестве", rest: "" } as Record<string, string>,
    showAll: (count: string) => `Все в таблице · ${count}`,
    brought: "Привёл", opportunities: "Возможности", contracts: "Договоры",
    effect: "Результативность", effectOf: (won: string, all: string) => `${won} из ${all} — в договор`, effectNone: "нет данных об этапах",
    last: "Последнее", next: "Дальше", noContact: "взаимодействий ещё не было", noNext: "следующее действие не назначено",
    overdue: "просрочено", today: "сегодня",
    results: "Результат сотрудничества", resultsNote: "по всем партнёрам · нажмите на шаг, чтобы открыть клиентов",
    open: "Открыть",
  },
  form: {
    titleNew: "Новый партнёр", titleEdit: "Карточка партнёра", company: "Название компании", representative: "Представитель", phone: "Телефон", email: "E-mail",
    owner: "Ответственный MEGAPARC", ownerHint: "Активный администратор или коммерческий менеджер", status: "Статус сотрудничества", properties: "Объекты интереса",
    terms: "Условия сотрудничества", termsHint: "Без сумм комиссии — это отдельное решение OWNER", result: "Заметка", save: "Сохранить", create: "Добавить партнёра", cancel: "Отменить",
    companyLocked: "Название компании не меняется после создания.", choose: "Выберите…",
  },
  refer: {
    title: "Клиент от партнёра", kicker: "Регистрация",
    lead: "Кабинет проверит совпадения по телефону, e-mail и компании. Если совпадение найдено, клиент не создаётся и ни за кем не закрепляется — заявка уходит на проверку.",
    company: "Компания", segment: "Сегмент бизнеса", contact: "Контактное лицо", phone: "Телефон", email: "E-mail", contactHint: "Телефон или e-mail — хотя бы одно.",
    property: "Объект", needs: "Потребность", needsHint: "Формат, площадь, сроки — со слов клиента.", source: "Источник", sourceDetail: "Уточнение источника", owner: "Ответственный за переговоры",
    action: "Первое действие", due: "Срок первого действия", submit: "Зарегистрировать", done: "Готово", openClient: "Открыть карточку клиента",
    created: "Клиент зарегистрирован. Закрепление за партнёром — на проверке; комиссия не возникает.",
    createdDemo: "В демонстрации карточка клиента в базе не создаётся.",
    disputed: (kinds: string) => `Найдено совпадение с существующим клиентом (${kinds}). Клиент не создан и ни за кем не закреплён — заявка на проверке.`,
    another: "Зарегистрировать ещё",
  },
  resolve: {
    title: "Решение о закреплении", kicker: "Закрепление",
    lead: "Решение записывается в историю закрепления. Подтверждение не создаёт комиссию — это отдельное решение OWNER.",
    match: "Совпадение с карточкой", openMatch: "Открыть карточку", matchHidden: "Карточка вне вашей области видимости",
    accept: "Подтвердить закрепление за партнёром", acceptMatch: "Подтвердить и связать с найденной карточкой", keep: "Оставить спорным", reject: "Отклонить закрепление",
    reason: "Основание решения", reasonHint: "Кто и когда первым привёл клиента", submit: "Записать решение", action: "Рассмотреть", noClient: "Подтвердить нельзя: нет карточки клиента.",
    done: (status: string) => `Решение записано: ${lower(status)}.`,
  },
  interaction: { title: "Записать взаимодействие", kind: "Тип", result: "Итог", next: "Следующее действие", due: "Срок", save: "Записать", saved: "Взаимодействие записано." },
  saved: "Карточка сохранена.",
  created: "Партнёр добавлен в реестр.",
  history: {
    referral: (contact: string) => `Зарегистрирован клиент: ${contact}`,
    resolved: (status: string) => `Закрепление: ${lower(status)}`,
    next: (text: string, when: string) => `Следующее действие: ${text} · до ${when}`,
  },
  sources: {
    title: "Справочник источников",
    lead: "Один справочник источников для всего кабинета: регистрация клиента, фильтры, маркетинг и аналитика. Прежние значения из базы показаны под кодом справочника, база не переписывается.",
    noChannel: "Нет прямого расхода маркетинга",
    earlier: "прежнее значение",
    noSource: "Сервер пока не передаёт источник приведённого клиента — цифры появятся после подключения.",
  },
  reason: {
    forbidden: "Нет права на это действие.", scope: "Партнёр вне вашей области видимости.", not_found: "Запись не найдена — обновите список.",
    company: "Укажите название компании (не короче 2 символов).", business_segment: "Укажите сегмент бизнеса.", contact: "Укажите контактное лицо и телефон или e-mail.",
    email: "Проверьте e-mail.", property: "Выберите объект.", needs: "Опишите потребность клиента.", source: "Выберите источник.",
    responsible: "Ответственным может быть только активный администратор или коммерческий менеджер.", next_action_required: "Укажите первое действие.",
    next_due: "Срок — не в прошлом и не дальше двух лет.", reason_required: "Укажите основание решения.", client: "Нет карточки клиента для подтверждения.",
    result_required: "Опишите итог взаимодействия.", kind: "Выберите тип взаимодействия.", status: "Недопустимый статус.", state: "Запись изменилась — обновите список.",
    body: "Сервер не принял данные формы.", session: "Сеанс завершён — войдите снова.", off: "Реестр партнёров недоступен.", server: "Сервер не ответил.",
    other: (code: string) => `Сервер отказал: ${code}.`,
  },
};

export type PartnersText = typeof RU;

const RO: PartnersText = {
  eyebrow: "Dezvoltare comercială",
  title: "Parteneri",
  lead: "Agenții, brokeri, consultanți și alte companii cu care MEGAPARC dezvoltă afaceri: relația, clienții aduși și rezultatul. Comisionul nu se calculează aici: se înregistrează ca obligație separată în secțiunea «Bugete și cheltuieli», numai după decizia OWNER.",
  prototype: "Prototip până la conectarea serverului: înregistrări demonstrative, modificările se păstrează doar în această filă a browserului.",
  newPartner: "Partener nou",
  loading: "Se încarcă registrul partenerilor…",
  noRead: "Nu aveți dreptul să citiți registrul partenerilor.",
  off: "Registrul partenerilor nu este încă activat pe server.",
  retry: "Reîncercați",
  tabs: { partners: "Parteneri", referrals: "Clienți aduși", sources: "Surse" },
  reviewBadge: (count) => `în verificare: ${count}`,
  kpi: {
    label: "Rezumatul partenerilor",
    active: "Parteneri activi", activeNote: (total) => `din ${total} în registru`,
    brought: "Clienți aduși", broughtNote: "toate înregistrările partenerilor",
    review: "În verificare", reviewNote: "așteaptă decizia de atribuire",
    contracts: "Contracte de\u00a0la parteneri", contractsNote: "cu atribuire confirmată",
  },
  coop: { prospect: "În negociere", active: "Partener activ", paused: "Suspendat", closed: "Încheiat" },
  attribution: { pending: "În verificare", disputed: "Disputată · în verificare", accepted: "Confirmată", rejected: "Respinsă" },
  attributionReason: { existing_client_match: "Potrivire cu un client existent" },
  sourceUnknown: "Sursa nu este indicată",
  stage: {
    prospect: "Potențial chiriaș", initial_contact: "Contact inițial", qualification: "Calificare", presentation: "Prezentare", viewing: "Vizionare", offer: "Ofertă comercială",
    negotiation: "Negocieri", contract_review: "Agrearea contractului", contract_signed: "Contract semnat",
  },
  outcome: { won: "Contract semnat", postponed: "Amânat" },
  outcomeClosed: "Închis fără contract",
  stageNone: "Etapa nu este transmisă",
  countNone: "Fără date",
  stageNoOpportunity: "Fără oportunitate · așteaptă decizia",
  kinds: { call: "Apel", meeting: "Întâlnire", email: "E-mail", message: "Mesaj", viewing: "Vizionare", other: "Altceva" },
  match: { phone: "telefon", email: "e-mail", company: "companie" },
  filters: { status: "Statutul colaborării", owner: "Responsabil", all: "Toate", search: "Căutare după companie", attribution: "Atribuire", review: "În verificare", source: "Sursă", partner: "Partener", contracts: "Contracte" },
  cols: {
    company: "Companie", status: "Statut", owner: "Responsabil", properties: "Proprietăți", brought: "Aduși", review: "În verificare", contracts: "Contracte",
    lastContact: "Ultimul contact", client: "Client", partner: "Partener", property: "Proprietate", source: "Sursă", attribution: "Atribuire", stage: "Etapă",
    date: "Înregistrat", actions: "Acțiuni", code: "Cod", group: "Grup", channel: "Canal de marketing", count: "Clienți aduși",
  },
  never: "niciodată",
  noProperties: "nespecificate",
  empty: { partners: "Nu există parteneri pentru aceste condiții.", referrals: "Nu există clienți aduși pentru aceste condiții.", history: "Încă nu există interacțiuni.", register: "Registrul nu are încă parteneri." },
  card: {
    kicker: "Partener", facts: "Fișa partenerului", representative: "Reprezentant", phone: "Telefon", email: "E-mail", owner: "Responsabil MEGAPARC",
    status: "Statutul colaborării", properties: "Proprietăți de interes", terms: "Condițiile colaborării", termsMissing: "Condițiile nu sunt încă înregistrate.",
    result: "Notă și rezultat", created: "În registru din", updated: "Actualizat", notSet: "nu este indicat", edit: "Modificați fișa",
    analytics: "Analiza partenerului", analyticsNote: "Aduși — toate înregistrările; restul pâlniei — doar clienții cu atribuire confirmată.",
    referrals: "Clienți aduși", register: "Înregistrați un client", history: "Istoricul colaborării",
  },
  figures: {
    brought: "Aduși", qualified: "Calificați", viewings: "Vizionări", offers: "Oferte", negotiations: "Negocieri", contracts: "Contracte",
    result: "Chirie lunară contractată", resultNote: "din contractele semnate · nu venitul perioadei",
  },
  commission: {
    title: "Comisionul partenerului", chip: "Necesită decizia OWNER",
    text: "Comisionul se înregistrează ca obligație separată în secțiunea «Bugete și cheltuieli». Până la decizia OWNER nu se calculează nimic și obligația nu se creează.",
    status: { not_created: "Obligația nu este creată" },
    linked: (count) => `Clienți aduși legați de secțiunea «Bugete și cheltuieli»: ${count}`,
    open: "Deschideți «Bugete și cheltuieli»",
  },
  r2: {
    funnelTitle: "Pâlnia clienților aduși de parteneri",
    funnelSub: "Aduși — toate înregistrările; mai departe — doar clienții cu atribuire confirmată",
    byPartner: "Clienți aduși, pe parteneri",
    byPartnerSub: "de la început · apăsați pe partener pentru vizualizarea rapidă",
    quick: "Partener · vizualizare rapidă",
    openCard: "Deschideți fișa",
    recent: "Ultimii clienți aduși",
    shown: (shown, total) => `Afișate ${shown} din ${total}`,
    lastContact: "Ultimul contact",
    nextAction: "Următoarea acțiune",
    noNext: "nestabilită",
    commissionLine: "Comisionul — doar ca obligație separată în secțiunea «Bugete și cheltuieli» și doar după decizia OWNER.",
    partnerFilter: (name) => `Partener: ${name}`,
    reset: "Resetați filtrul",
  },
  board: {
    views: "Vizualizare", cards: "Carduri", table: "Tabel",
    groups: { active: "Parteneri activi", prospect: "Parteneri potențiali", rest: "Suspendați și încheiați" },
    groupNote: { active: "întâi cei cu cea mai apropiată acțiune", prospect: "negocieri privind colaborarea", rest: "" },
    showAll: (count: string) => `Toți în tabel · ${count}`,
    brought: "A adus", opportunities: "Oportunități", contracts: "Contracte",
    effect: "Eficiență", effectOf: (won: string, all: string) => `${won} din ${all} — în contract`, effectNone: "fără date despre etape",
    last: "Ultima", next: "Urmează", noContact: "încă nu au fost interacțiuni", noNext: "următoarea acțiune nu este stabilită",
    overdue: "întârziat", today: "azi",
    results: "Rezultatul colaborării", resultsNote: "pentru toți partenerii · apăsați pe un pas pentru a deschide clienții",
    open: "Deschideți",
  },
  form: {
    titleNew: "Partener nou", titleEdit: "Fișa partenerului", company: "Denumirea companiei", representative: "Reprezentant", phone: "Telefon", email: "E-mail",
    owner: "Responsabil MEGAPARC", ownerHint: "Administrator sau manager comercial activ", status: "Statutul colaborării", properties: "Proprietăți de interes",
    terms: "Condițiile colaborării", termsHint: "Fără sume de comision — comisionul ține de decizia OWNER", result: "Notă", save: "Salvați", create: "Adăugați partenerul", cancel: "Anulați",
    companyLocked: "Denumirea companiei nu se schimbă după creare.", choose: "Alegeți…",
  },
  refer: {
    title: "Client de la partener", kicker: "Înregistrare",
    lead: "Cabinetul verifică potrivirile după telefon, e-mail și companie. Dacă există o potrivire, clientul nu se creează și nu se atribuie nimănui — cererea trece la verificare.",
    company: "Compania", segment: "Segmentul de afaceri", contact: "Persoana de contact", phone: "Telefon", email: "E-mail", contactHint: "Telefon sau e-mail — cel puțin unul.",
    property: "Proprietate", needs: "Necesitatea", needsHint: "Formatul, suprafața, termenele — după spusele clientului.", source: "Sursă", sourceDetail: "Precizarea sursei", owner: "Responsabil de negocieri",
    action: "Prima acțiune", due: "Termenul primei acțiuni", submit: "Înregistrați", done: "Gata", openClient: "Deschideți fișa clientului",
    created: "Clientul este înregistrat. Atribuirea către partener este în verificare; nu se creează niciun comision.",
    createdDemo: "În demonstrație fișa clientului nu se creează în bază.",
    disputed: (kinds) => `S-a găsit o potrivire cu un client existent (${kinds}). Clientul nu este creat și nu este atribuit nimănui — cererea este în verificare.`,
    another: "Înregistrați încă unul",
  },
  resolve: {
    title: "Decizia de atribuire", kicker: "Atribuire",
    lead: "Decizia se salvează în istoricul atribuirii. Confirmarea nu creează un comision — acesta rămâne la decizia OWNER.",
    match: "Potrivire cu fișa", openMatch: "Deschideți fișa", matchHidden: "Fișa este în afara zonei dumneavoastră de vizibilitate",
    accept: "Confirmați atribuirea partenerului", acceptMatch: "Confirmați și legați de fișa găsită", keep: "Lăsați disputată", reject: "Respingeți atribuirea",
    reason: "Temeiul deciziei", reasonHint: "Cine și când a adus primul clientul", submit: "Salvați decizia", action: "Examinați", noClient: "Nu se poate confirma: nu există fișa clientului.",
    done: (status) => `Decizia a fost salvată: ${lower(status)}.`,
  },
  interaction: { title: "Adăugați o interacțiune", kind: "Tip", result: "Rezultat", next: "Următoarea acțiune", due: "Termen", save: "Salvați", saved: "Interacțiunea a fost salvată." },
  saved: "Fișa este salvată.",
  created: "Partenerul este adăugat în registru.",
  history: {
    referral: (contact) => `Client înregistrat: ${contact}`,
    resolved: (status) => `Atribuire: ${lower(status)}`,
    next: (text, when) => `Următoarea acțiune: ${text} · până la ${when}`,
  },
  sources: {
    title: "Nomenclatorul surselor",
    lead: "Un singur nomenclator al surselor pentru tot cabinetul: înregistrarea clientului, filtre, marketing și analiză. Valorile anterioare din bază sunt afișate sub codul nomenclatorului, baza nu se rescrie.",
    noChannel: "Fără cheltuieli de marketing directe",
    earlier: "valoare anterioară",
    noSource: "Serverul nu transmite încă sursa clientului adus — cifrele apar după conectare.",
  },
  reason: {
    forbidden: "Nu aveți dreptul la această acțiune.", scope: "Partenerul este în afara zonei dumneavoastră de vizibilitate.", not_found: "Înregistrarea nu a fost găsită — actualizați lista.",
    company: "Indicați denumirea companiei (cel puțin 2 caractere).", business_segment: "Indicați segmentul de afaceri.", contact: "Indicați persoana de contact și telefonul sau e-mailul.",
    email: "Verificați e-mailul.", property: "Alegeți proprietatea.", needs: "Descrieți necesitatea clientului.", source: "Alegeți sursa.",
    responsible: "Responsabil poate fi doar un administrator sau un manager comercial activ.", next_action_required: "Indicați prima acțiune.",
    next_due: "Termenul nu poate fi în trecut și nici peste doi ani.", reason_required: "Indicați temeiul deciziei.", client: "Nu există fișa clientului pentru confirmare.",
    result_required: "Descrieți rezultatul interacțiunii.", kind: "Alegeți tipul interacțiunii.", status: "Statut nepermis.", state: "Înregistrarea s-a schimbat — actualizați lista.",
    body: "Serverul nu a acceptat datele formularului.", session: "Sesiunea s-a încheiat — autentificați-vă din nou.", off: "Registrul partenerilor nu este disponibil.", server: "Serverul nu a răspuns.",
    other: (code) => `Serverul a refuzat: ${code}.`,
  },
};

/** OWNER «LANGUAGE POLICY» 10.12.2026: the Commercial Desk speaks RO / RU only, RO by default — any other language reads RO */
const TEXT: Record<string, PartnersText> = { ru: RU, ro: RO };

export function usePartnersText(): PartnersText {
  return TEXT[useDeskLang()] ?? RO;
}

/** the words of a refusal: a known code, or the code itself in a quiet sentence */
export function reasonWords(p: PartnersText, code: string): string {
  const words = (p.reason as Record<string, string | ((code: string) => string)>)[code];
  return typeof words === "string" ? words : p.reason.other(code);
}
