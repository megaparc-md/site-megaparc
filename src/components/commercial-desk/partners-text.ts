import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of «Риелторы и партнёры» (RO / RU). The data statuses of the figures are worded by the kit
 * (kit-text.ts); this file words the section itself. A commission is never a figure here: only the link to «Маркетинг и финансы» and
 * the mark «требует OWNER GO».
 */
const RU = {
  eyebrow: "Маркетинг и финансы",
  title: "Риелторы и партнёры",
  lead: "Риелторские компании, клиенты, которых они привели, и результат сотрудничества. Комиссия здесь не начисляется: это связанное обязательство в «Маркетинг и финансы», и оно требует OWNER GO.",
  prototype: "Прототип до подключения сервера: демонстрационные записи, изменения сохраняются только в этой вкладке браузера.",
  newPartner: "Новый партнёр",
  loading: "Загружаем реестр партнёров…",
  noRead: "Нет права читать реестр партнёров.",
  off: "Реестр партнёров на сервере пока не включён.",
  retry: "Повторить",
  tabs: { partners: "Партнёры", referrals: "Приведённые клиенты", sources: "Источники" },
  kpi: {
    active: "Активные партнёры", activeNote: (total: string) => `из ${total} в реестре`,
    brought: "Приведено клиентов", broughtNote: "все регистрации от партнёров",
    review: "На согласовании", reviewNote: "ждут решения по атрибуции",
    contracts: "Договоры", contractsNote: "по подтверждённой атрибуции",
  },
  coop: { prospect: "Переговоры о сотрудничестве", active: "Активный партнёр", paused: "Приостановлено", closed: "Завершено" } as Record<string, string>,
  attribution: { pending: "На согласовании", disputed: "Спорная · на согласовании", accepted: "Подтверждена", rejected: "Отклонена" } as Record<string, string>,
  attributionReason: { existing_client_match: "Совпадение с существующим клиентом" } as Record<string, string>,
  origin: { inbound: "Входящие обращения", outbound: "Собственный поиск MEGAPARC", broker: "Риелторы и партнёры", legacy: "Прежние записи" } as Record<string, string>,
  source: {
    site: "Сайт · запись на просмотр", assistant: "Чат на сайте", telegram: "Telegram", "999": "999.md · чат", "999-call": "999.md · звонок", phone: "Звонок",
    outbound: "Собственный поиск", broker: "Партнёр", broker_listing: "Объявление партнёра", broker_base: "База клиентов партнёра", broker_recommendation: "Рекомендация партнёра", legacy: "Прежняя запись",
  } as Record<string, string>,
  sourceUnknown: "Источник не указан",
  stage: {
    prospect: "Потенциальный арендатор", initial_contact: "Первый контакт", qualification: "Квалификация", presentation: "Презентация", viewing: "Показ", offer: "Предложение",
    negotiation: "Переговоры", contract_review: "Проверка договора", contract_signed: "Договор подписан",
  } as Record<string, string>,
  outcome: { won: "Договор подписан", postponed: "Отложено" } as Record<string, string>,
  outcomeClosed: "Закрыто без договора",
  stageNone: "Этап не передан",
  stageNoOpportunity: "Без возможности · ждёт решения",
  kinds: { call: "Звонок", meeting: "Встреча", email: "Письмо", message: "Сообщение", viewing: "Показ", other: "Другое" } as Record<string, string>,
  match: { phone: "телефон", email: "e-mail", company: "компания" } as Record<string, string>,
  filters: { status: "Статус сотрудничества", owner: "Ответственный", all: "Все", search: "Поиск по компании", attribution: "Атрибуция", review: "На согласовании", source: "Источник", partner: "Партнёр" },
  cols: {
    company: "Компания", status: "Статус", owner: "Ответственный MEGAPARC", properties: "Объекты", brought: "Приведено", review: "На согласовании", contracts: "Договоры",
    lastContact: "Последний контакт", client: "Клиент", partner: "Партнёр", property: "Объект", source: "Источник", attribution: "Атрибуция", stage: "Этап",
    date: "Зарегистрирован", actions: "Действия", code: "Код", group: "Группа", count: "Приведено клиентов",
  },
  never: "не было",
  noProperties: "не указаны",
  empty: { partners: "Партнёров по этим условиям нет.", referrals: "Приведённых клиентов по этим условиям нет.", history: "Взаимодействий пока нет.", register: "В реестре пока нет партнёров." },
  card: {
    kicker: "Партнёр", facts: "Карточка партнёра", representative: "Представитель", phone: "Телефон", email: "E-mail", owner: "Ответственный MEGAPARC",
    status: "Статус сотрудничества", properties: "Объекты интереса", terms: "Условия сотрудничества", termsMissing: "Сервер пока не хранит условия сотрудничества.",
    result: "Заметка и итог", created: "В реестре с", updated: "Обновлено", notSet: "не указано", edit: "Изменить карточку",
    analytics: "Аналитика партнёра", analyticsNote: "Воронка считается по клиентам с подтверждённой атрибуцией.",
    referrals: "Приведённые клиенты", register: "Зарегистрировать клиента", history: "История сотрудничества",
  },
  figures: {
    brought: "Приведено", qualified: "Квалифицировано", viewings: "Показы", offers: "Предложения", negotiations: "Переговоры", contracts: "Договоры",
    result: "Финансовый результат", resultNote: "месячная аренда по подписанным договорам · не выручка за период",
  },
  commission: {
    title: "Комиссия партнёра", chip: "Требует OWNER GO",
    text: "Комиссия — связанное обязательство в «Маркетинг и финансы». Пока OWNER не принял решение, ничего не начисляется и обязательство не создаётся.",
    status: { not_created: "Обязательство не создано" } as Record<string, string>,
    linked: (count: string) => `Связь с «Маркетинг и финансы» указана у приведённых клиентов: ${count}`,
    open: "Открыть «Маркетинг и финансы»",
  },
  form: {
    titleNew: "Новый партнёр", titleEdit: "Карточка партнёра", company: "Название компании", representative: "Представитель", phone: "Телефон", email: "E-mail",
    owner: "Ответственный MEGAPARC", ownerHint: "Активный администратор или коммерческий менеджер", status: "Статус сотрудничества", properties: "Объекты интереса",
    terms: "Условия сотрудничества", termsHint: "Без сумм комиссии — её решает OWNER отдельно", result: "Заметка", save: "Сохранить", create: "Добавить партнёра", cancel: "Отмена",
    companyLocked: "Название компании не меняется после создания.", choose: "Выберите…",
  },
  refer: {
    title: "Клиент от партнёра", kicker: "Регистрация",
    lead: "Сервер проверит совпадения по телефону, e-mail и компании. При совпадении клиент не создаётся и никому не присваивается — заявка уходит на согласование.",
    company: "Компания клиента", segment: "Сфера бизнеса", contact: "Контактное лицо", phone: "Телефон", email: "E-mail", contactHint: "Нужен телефон или e-mail",
    property: "Объект", needs: "Что нужно клиенту", source: "Источник", sourceDetail: "Уточнение источника", owner: "Ответственный за клиента",
    action: "Первое действие", due: "Срок первого действия", submit: "Зарегистрировать", done: "Готово", openClient: "Открыть карточку клиента",
    created: "Клиент зарегистрирован. Атрибуция партнёру — на согласовании; комиссия не возникает.",
    createdDemo: "В демонстрации карточка клиента в базе не создаётся.",
    disputed: (kinds: string) => `Найдено совпадение с существующим клиентом (${kinds}). Клиент не создан и никому не присвоен — заявка на согласовании.`,
    another: "Зарегистрировать ещё",
  },
  resolve: {
    title: "Решение по атрибуции", kicker: "Атрибуция",
    lead: "Решение записывается в историю атрибуции. Подтверждение не создаёт комиссию — она решается отдельно, с OWNER GO.",
    match: "Совпадение с карточкой", openMatch: "Открыть карточку", matchHidden: "Карточка вне вашей области видимости",
    accept: "Подтвердить атрибуцию партнёру", acceptMatch: "Подтвердить и связать с найденной карточкой", keep: "Оставить спорной", reject: "Отклонить атрибуцию",
    reason: "Основание решения", reasonHint: "Кто и когда первым привёл клиента", submit: "Записать решение", action: "Решить", noClient: "Подтвердить нельзя: нет карточки клиента.",
    done: (status: string) => `Решение записано: ${status}.`,
  },
  interaction: { title: "Записать взаимодействие", kind: "Тип", result: "Итог", next: "Следующее действие", due: "Срок", save: "Записать", saved: "Взаимодействие записано." },
  saved: "Карточка сохранена.",
  created: "Партнёр добавлен в реестр.",
  history: {
    referral: (contact: string) => `Зарегистрирован клиент: ${contact}`,
    resolved: (status: string) => `Атрибуция: ${status}`,
    next: (text: string, when: string) => `Следующее: ${text} · до ${when}`,
  },
  sources: {
    title: "Справочник источников",
    lead: "Один справочник для выбора и фильтра во всём кабинете. Коды с пометкой «предложено» согласуются с сервером.",
    proposed: "предложено",
    noSource: "Сервер пока не передаёт источник приведённого клиента — счётчики появятся после подключения.",
  },
  reason: {
    forbidden: "Нет права на это действие.", scope: "Партнёр вне вашей области видимости.", not_found: "Запись не найдена — обновите список.",
    company: "Укажите название компании (не короче 2 символов).", business_segment: "Укажите сферу бизнеса.", contact: "Укажите контактное лицо и телефон или e-mail.",
    email: "Проверьте e-mail.", property: "Выберите объект.", needs: "Опишите, что нужно клиенту.", source: "Выберите источник.",
    responsible: "Ответственным может быть только активный администратор или коммерческий менеджер.", next_action_required: "Укажите первое действие.",
    next_due: "Срок — не в прошлом и не дальше двух лет.", reason_required: "Укажите основание решения.", client: "Нет карточки клиента для подтверждения.",
    result_required: "Опишите итог взаимодействия.", kind: "Выберите тип взаимодействия.", status: "Недопустимый статус.", state: "Запись изменилась — обновите список.",
    body: "Сервер не принял данные формы.", session: "Сеанс завершён — войдите снова.", off: "Реестр партнёров недоступен.", server: "Сервер не ответил.",
    other: (code: string) => `Сервер отказал: ${code}.`,
  },
};

export type PartnersText = typeof RU;

const RO: PartnersText = {
  eyebrow: "Marketing și finanțe",
  title: "Agenții și parteneri",
  lead: "Agențiile imobiliare, clienții aduși de ele și rezultatul colaborării. Comisionul nu se calculează aici: este o obligație legată în «Marketing și finanțe» și necesită OWNER GO.",
  prototype: "Prototip până la conectarea serverului: înregistrări demonstrative, modificările se păstrează doar în această filă a browserului.",
  newPartner: "Partener nou",
  loading: "Se încarcă registrul partenerilor…",
  noRead: "Nu aveți dreptul să citiți registrul partenerilor.",
  off: "Registrul partenerilor nu este încă activat pe server.",
  retry: "Reîncercați",
  tabs: { partners: "Parteneri", referrals: "Clienți aduși", sources: "Surse" },
  kpi: {
    active: "Parteneri activi", activeNote: (total) => `din ${total} în registru`,
    brought: "Clienți aduși", broughtNote: "toate înregistrările partenerilor",
    review: "În aprobare", reviewNote: "așteaptă decizia de atribuire",
    contracts: "Contracte", contractsNote: "după atribuirea confirmată",
  },
  coop: { prospect: "Negocieri de colaborare", active: "Partener activ", paused: "Suspendat", closed: "Încheiat" },
  attribution: { pending: "În aprobare", disputed: "Disputată · în aprobare", accepted: "Confirmată", rejected: "Respinsă" },
  attributionReason: { existing_client_match: "Coincidență cu un client existent" },
  origin: { inbound: "Solicitări primite", outbound: "Căutare proprie MEGAPARC", broker: "Agenții și parteneri", legacy: "Înregistrări anterioare" },
  source: {
    site: "Site · programare vizionare", assistant: "Chat pe site", telegram: "Telegram", "999": "999.md · chat", "999-call": "999.md · apel", phone: "Apel",
    outbound: "Căutare proprie", broker: "Partener", broker_listing: "Anunțul partenerului", broker_base: "Baza de clienți a partenerului", broker_recommendation: "Recomandarea partenerului", legacy: "Înregistrare anterioară",
  },
  sourceUnknown: "Sursa nu este indicată",
  stage: {
    prospect: "Chiriaș potențial", initial_contact: "Primul contact", qualification: "Calificare", presentation: "Prezentare", viewing: "Vizionare", offer: "Ofertă",
    negotiation: "Negocieri", contract_review: "Verificarea contractului", contract_signed: "Contract semnat",
  },
  outcome: { won: "Contract semnat", postponed: "Amânat" },
  outcomeClosed: "Închis fără contract",
  stageNone: "Etapa nu este transmisă",
  stageNoOpportunity: "Fără oportunitate · așteaptă decizia",
  kinds: { call: "Apel", meeting: "Întâlnire", email: "E-mail", message: "Mesaj", viewing: "Vizionare", other: "Altceva" },
  match: { phone: "telefon", email: "e-mail", company: "companie" },
  filters: { status: "Statutul colaborării", owner: "Responsabil", all: "Toate", search: "Căutare după companie", attribution: "Atribuire", review: "În aprobare", source: "Sursă", partner: "Partener" },
  cols: {
    company: "Companie", status: "Statut", owner: "Responsabil MEGAPARC", properties: "Obiecte", brought: "Aduși", review: "În aprobare", contracts: "Contracte",
    lastContact: "Ultimul contact", client: "Client", partner: "Partener", property: "Obiect", source: "Sursă", attribution: "Atribuire", stage: "Etapă",
    date: "Înregistrat", actions: "Acțiuni", code: "Cod", group: "Grup", count: "Clienți aduși",
  },
  never: "nu a existat",
  noProperties: "nu sunt indicate",
  empty: { partners: "Nu există parteneri pentru aceste condiții.", referrals: "Nu există clienți aduși pentru aceste condiții.", history: "Încă nu există interacțiuni.", register: "Registrul nu are încă parteneri." },
  card: {
    kicker: "Partener", facts: "Fișa partenerului", representative: "Reprezentant", phone: "Telefon", email: "E-mail", owner: "Responsabil MEGAPARC",
    status: "Statutul colaborării", properties: "Obiecte de interes", terms: "Condițiile colaborării", termsMissing: "Serverul nu păstrează încă condițiile colaborării.",
    result: "Notă și rezultat", created: "În registru din", updated: "Actualizat", notSet: "nu este indicat", edit: "Modificați fișa",
    analytics: "Analiza partenerului", analyticsNote: "Pâlnia se calculează după clienții cu atribuire confirmată.",
    referrals: "Clienți aduși", register: "Înregistrați un client", history: "Istoricul colaborării",
  },
  figures: {
    brought: "Aduși", qualified: "Calificați", viewings: "Vizionări", offers: "Oferte", negotiations: "Negocieri", contracts: "Contracte",
    result: "Rezultat financiar", resultNote: "chiria lunară din contractele semnate · nu venitul perioadei",
  },
  commission: {
    title: "Comisionul partenerului", chip: "Necesită OWNER GO",
    text: "Comisionul este o obligație legată în «Marketing și finanțe». Până la decizia OWNER nu se calculează nimic și obligația nu se creează.",
    status: { not_created: "Obligația nu este creată" },
    linked: (count) => `Legătura cu «Marketing și finanțe» este indicată la clienții aduși: ${count}`,
    open: "Deschideți «Marketing și finanțe»",
  },
  form: {
    titleNew: "Partener nou", titleEdit: "Fișa partenerului", company: "Denumirea companiei", representative: "Reprezentant", phone: "Telefon", email: "E-mail",
    owner: "Responsabil MEGAPARC", ownerHint: "Administrator sau manager comercial activ", status: "Statutul colaborării", properties: "Obiecte de interes",
    terms: "Condițiile colaborării", termsHint: "Fără sume de comision — le decide OWNER separat", result: "Notă", save: "Salvați", create: "Adăugați partenerul", cancel: "Anulați",
    companyLocked: "Denumirea companiei nu se schimbă după creare.", choose: "Alegeți…",
  },
  refer: {
    title: "Client de la partener", kicker: "Înregistrare",
    lead: "Serverul verifică coincidențele după telefon, e-mail și companie. La o coincidență clientul nu se creează și nu se atribuie nimănui — cererea merge în aprobare.",
    company: "Compania clientului", segment: "Domeniul de activitate", contact: "Persoana de contact", phone: "Telefon", email: "E-mail", contactHint: "Este nevoie de telefon sau e-mail",
    property: "Obiect", needs: "Ce îi trebuie clientului", source: "Sursă", sourceDetail: "Precizarea sursei", owner: "Responsabil de client",
    action: "Prima acțiune", due: "Termenul primei acțiuni", submit: "Înregistrați", done: "Gata", openClient: "Deschideți fișa clientului",
    created: "Clientul este înregistrat. Atribuirea partenerului este în aprobare; comisionul nu apare.",
    createdDemo: "În demonstrație fișa clientului nu se creează în bază.",
    disputed: (kinds) => `S-a găsit o coincidență cu un client existent (${kinds}). Clientul nu este creat și nu este atribuit nimănui — cererea este în aprobare.`,
    another: "Înregistrați încă unul",
  },
  resolve: {
    title: "Decizia de atribuire", kicker: "Atribuire",
    lead: "Decizia se înscrie în istoricul atribuirii. Confirmarea nu creează un comision — acesta se decide separat, cu OWNER GO.",
    match: "Coincidență cu fișa", openMatch: "Deschideți fișa", matchHidden: "Fișa este în afara zonei dumneavoastră de vizibilitate",
    accept: "Confirmați atribuirea partenerului", acceptMatch: "Confirmați și legați de fișa găsită", keep: "Lăsați disputată", reject: "Respingeți atribuirea",
    reason: "Temeiul deciziei", reasonHint: "Cine și când a adus primul clientul", submit: "Înscrieți decizia", action: "Decideți", noClient: "Nu se poate confirma: nu există fișa clientului.",
    done: (status) => `Decizia este înscrisă: ${status}.`,
  },
  interaction: { title: "Înscrieți o interacțiune", kind: "Tip", result: "Rezultat", next: "Următoarea acțiune", due: "Termen", save: "Înscrieți", saved: "Interacțiunea este înscrisă." },
  saved: "Fișa este salvată.",
  created: "Partenerul este adăugat în registru.",
  history: {
    referral: (contact) => `Client înregistrat: ${contact}`,
    resolved: (status) => `Atribuire: ${status}`,
    next: (text, when) => `Următoarea: ${text} · până la ${when}`,
  },
  sources: {
    title: "Nomenclatorul surselor",
    lead: "Un singur nomenclator pentru alegere și filtrare în tot cabinetul. Codurile marcate «propus» se convin cu serverul.",
    proposed: "propus",
    noSource: "Serverul nu transmite încă sursa clientului adus — contoarele apar după conectare.",
  },
  reason: {
    forbidden: "Nu aveți dreptul la această acțiune.", scope: "Partenerul este în afara zonei dumneavoastră de vizibilitate.", not_found: "Înregistrarea nu a fost găsită — actualizați lista.",
    company: "Indicați denumirea companiei (cel puțin 2 caractere).", business_segment: "Indicați domeniul de activitate.", contact: "Indicați persoana de contact și telefonul sau e-mailul.",
    email: "Verificați e-mailul.", property: "Alegeți obiectul.", needs: "Descrieți ce îi trebuie clientului.", source: "Alegeți sursa.",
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
