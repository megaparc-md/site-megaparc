"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the Active Leasing funnel (OWNER 10.12.2026) in RO and RU only (OWNER «LANGUAGE POLICY», 10.12.2026:
 * the Desk is Romanian by default and Russian; no English). The board, the table, the opportunity card and its history, the dialogue
 * «result + A / B / C / D», the deadline move, the transfer, the clarification queue, the registration of a prospective tenant and the words
 * of the server's refusal codes. A client's own message is never translated.
 */
const ru = {
  title: "Воронка аренды",
  lead: "Каждая коммерческая возможность — один клиент и один объект: ответственный, этап, следующее действие и срок.",
  stage: {
    prospect: "Потенциальный арендатор", initial_contact: "Первичный контакт", qualification: "Квалификация", presentation: "Презентация", viewing: "Просмотр",
    offer: "Коммерческое предложение", negotiation: "Переговоры", contract_review: "Согласование договора", contract_signed: "Договор подписан",
    postponed: "Отложено", lost: "Закрыто без договора", disqualified: "Дисквалифицировано",
  } as Record<string, string>,
  origin: { inbound: "Входящее обращение", outbound: "Найден сотрудником", broker: "Внешний партнёр", legacy: "Исторические данные" } as Record<string, string>,
  views: { label: "Вид воронки", board: "Канбан", table: "Таблица" },
  filters: { label: "Фильтры воронки", object: "Объект", owner: "Сотрудник", source: "Источник", stage: "Этап", all: "Все", reset: "Сбросить", shown: (n: number, of: number) => `Показано ${n} из ${of}` },
  add: "Новый потенциальный арендатор",
  addShort: "Добавить",
  /** the client card's opportunities: the contract's add and edit; the result, the close and the reopening live in the opportunity card */
  client: {
    add: "Новая возможность по объекту", addLead: "Ответственный, первое действие и срок обязательны — без них возможность не создаётся.",
    stage: "Начальный этап", open: "Открыть возможность", edit: "Изменить данные", editLead: "Этап меняется только через результат действия — в карточке возможности.",
    submit: "Добавить возможность", save: "Сохранить",
    nextLead: "Задаётся результатом действия в коммерческой возможности.",
  },
  queue: {
    title: "Требуют уточнения",
    lead: "Записи без ответственного, следующего действия или срока. Их нельзя вести дальше, пока обязательные поля не заполнены.",
    reason: { responsible_required: "нет ответственного", next_action_required: "нет следующего действия", next_due_required: "нет срока" } as Record<string, string>,
    open: "Уточнить",
  },
  card: {
    client: "Клиент", contact: "Контакт", source: "Источник", origin: "Как появился", initiator: "Нашёл / зарегистрировал", owner: "Ответственный", object: "Объект", unit: "Блок",
    area: "Площадь", segment: "Сегмент бизнеса", potential: "Финансовый потенциал", potentialNote: "предложенная аренда в месяц — прогноз, не доход", stage: "Этап",
    next: "Что дальше", due: "Срок", done: "Что сделано", history: "История", noHistory: "Записей пока нет.", historyError: "Историю не удалось загрузить.", loading: "Загружается…",
    overdue: "просрочено", today: "сегодня", none: "не указано", hidden: "скрыто — вне вашей ответственности", openClient: "Открыть карточку клиента",
    closed: (day: string) => `Закрыто ${day}`, returnOn: (day: string) => `Возврат к переговорам: ${day}`, perMonth: "в месяц",
    clarifyLead: "Запись требует уточнения — завершить действие, отложить или закрыть её можно только после заполнения обязательных полей.",
  },
  table: {
    cols: { client: "Клиент", object: "Объект", source: "Источник", stage: "Этап", next: "Следующее действие", due: "Срок", owner: "Ответственный", potential: "Потенциал / мес" },
    sortBy: (column: string) => `Сортировать: ${column}`,
    total: (n: number) => `Итого возможностей: ${n}`,
    potential: "Потенциал (прогноз)",
    empty: "Под эти фильтры ничего не подходит.",
  },
  more: (n: number) => `ещё ${n}`,
  actions: { result: "Записать результат", reschedule: "Перенести срок", assign: "Передать", clarify: "Уточнить запись", reopen: "Возобновить", cancel: "Отмена" },
  result: {
    title: "Результат действия", current: "Текущее действие", label: "Что сделано — результат", help: "Факт, а не намерение: что выяснили, о чём договорились.",
    next: "Что дальше",
    choice: {
      next: ["A · Следующее действие", "Этап не меняется."], stage: ["B · Другой этап", "Результат подтверждает переход."],
      postpone: ["C · Отложить", "Клиент вернётся позже — с датой возврата."], close: ["D · Закрыть", "Договор подписан или сделки не будет."],
    } as Record<string, [string, string]>,
    nextAction: "Следующее действие", date: "Дата", time: "Время", nextStage: "Новый этап", stageReason: "Почему этот этап", optional: "необязательно",
    postponeReason: "Причина отсрочки", returnAt: "Дата возврата", returnAction: "Действие при возврате",
    outcome: "Итог", groups: { success: "Успех", lost: "Без договора", excluded: "Дисквалификация" } as Record<string, string>,
    closeReason: "Причина и комментарий", closeReasonHelp: "Обязательно, если договор не подписан.", submit: "Сохранить результат",
  },
  reschedule: { title: "Перенос срока", current: (day: string) => `Сейчас: ${day}`, newDue: "Новый срок", reason: "Причина переноса", submit: "Перенести" },
  assign: { title: "Передача ответственности", to: "Новый ответственный", reason: "Причина передачи", submit: "Передать" },
  clarify: { title: "Уточнение записи", lead: "Укажите всё сразу: ответственного, этап, следующее действие и срок.", reason: "Комментарий", submit: "Сохранить" },
  reopen: { title: "Возобновление переговоров", reason: "Почему возобновляем", submit: "Возобновить" },
  prospect: {
    title: "Новый потенциальный арендатор", lead: "Клиент, найденный сотрудником. Источник, кто нашёл и кто ведёт переговоры хранятся раздельно.",
    company: "Компания", segment: "Сегмент бизнеса", contactName: "Контактное лицо", phone: "Телефон", email: "E-mail", contactHelp: "Телефон или e-mail — хотя бы одно.",
    object: "Объект", needs: "Потребность", needsHelp: "Формат, площадь, сроки — со слов клиента.", source: "Источник", sourceDetail: "Уточнение источника",
    initiator: "Кто нашёл", owner: "Ответственный за переговоры", firstAction: "Первое действие", firstDue: "Срок первого действия", pick: "Выберите",
    submit: "Зарегистрировать", done: "Потенциальный арендатор зарегистрирован.", openClient: "Открыть карточку",
    matches: "Похожие записи в вашей базе", matchKinds: { phone: "телефон", email: "e-mail", company: "компания" } as Record<string, string>,
    matchLine: (kinds: string[]) => (kinds.length > 1 ? `Совпадают ${kinds.slice(0, -1).join(", ")} и ${kinds[kinds.length - 1]}` : `Совпадает ${kinds[0] ?? ""}`),
    review: "Найдена компания с таким же названием. Если это другой клиент — объясните почему и зарегистрируйте отдельно.",
    apartReason: "Почему это другой клиент", apartSubmit: "Это другая компания — зарегистрировать",
  },
  history: {
    status: { planned: "запланировано", completed: "выполнено", rescheduled: "срок перенесён", transferred: "передано", cancelled: "отменено" } as Record<string, string>,
    code: { next: "следующее действие", stage: "смена этапа", postpone: "отложено", close: "закрыто", rescheduled: "перенос срока", transferred: "передача", reopen_reset: "сброшено при возобновлении" } as Record<string, string>,
    reason: { created: "запись создана", migration_0019: "перенесено из прежней воронки", outbound_prospect: "найден сотрудником" } as Record<string, string>,
    stage: (from: string, to: string) => `Этап: ${from} → ${to}`, opened: (to: string) => `Этап: ${to}`,
    due: (day: string) => `срок ${day}`, moved: (from: string, to: string) => `Срок: ${from} → ${to}`, handed: (from: string, to: string) => `Передано: ${from} → ${to}`,
    result: "Результат", reasonLabel: "Причина", by: (name: string) => `— ${name}`,
  },
  errors: {
    result_required: "Опишите результат действия — хотя бы два символа.", next_action_required: "Укажите следующее действие.", next_due: "Укажите срок: не раньше текущего момента и не позже чем через два года.",
    return_at: "Укажите дату возврата: не раньше сегодняшнего дня и не позже чем через два года.", reason_required: "Укажите причину.", stage: "Выберите этап из воронки.",
    disposition: "Выберите, что дальше: A, B, C или D.", clarification_required: "Сначала уточните запись: ответственный, этап, следующее действие и срок.",
    invalid_active_opportunity: "У возможности нет ответственного, текущего действия или срока — уточните запись.", state: "Состояние записи уже изменилось — обновите карточку.",
    exists: "У клиента уже есть активная возможность по этому объекту и блоку.", same_due: "Новый срок совпадает с текущим.", same_responsible: "Этот сотрудник уже отвечает за возможность.",
    responsible: "Ответственным может быть только активный администратор или менеджер.", use_postpone: "Чтобы отложить переговоры, выберите вариант C.",
    use_action_completion: "Этап меняется только через результат действия.", use_opportunity_action: "Это действие выполняется в карточке коммерческой возможности.",
    closed_at: "Дата итога не может быть раньше появления возможности.", outcome: "Выберите итог.", reason: "Причина не из списка.",
    basis_required: "Укажите, кто назвал причину.", note_required: "Поясните причину «Другое».", finance: "Проверьте финансовые поля: только неотрицательные числа.",
    company: "Укажите компанию.", business_segment: "Укажите сегмент бизнеса.", contact: "Укажите контактное лицо и телефон или e-mail.", email: "Проверьте e-mail.",
    property: "Выберите объект.", category: "Выберите категорию из списка.", area: "Площадь — положительное число, не больше 1 000 000 м².", origin: "Происхождение не из списка.", nothing: "Изменений для сохранения нет.", erased: "Карточка клиента удалена.", needs: "Опишите потребность клиента.", source: "Выберите источник.", initiator: "Укажите, кто нашёл клиента.",
    duplicate_client: "Клиент с таким телефоном или e-mail уже есть — откройте существующую карточку.", duplicate_review: "Найдена компания с таким же названием — проверьте, не тот ли это клиент.",
    duplicate_reason: "Объясните, почему это другой клиент.", forbidden: "Для этого действия нет прав.", scope: "Запись вне вашей ответственности.", not_found: "Запись не найдена — возможно, её уже изменили.",
    body: "Запрос не прочитан — повторите.", session: "Сессия завершена — войдите снова.", step_up: "Подтвердите действие кодом из Telegram.", server: "Сервер не ответил — повторите позже.",
  } as Record<string, string>,
  unknownError: (code: string) => `Не выполнено (${code}).`,
  /** the sentences the server writes in Russian (journal lines, the return action) — Russian reads them as written */
  phrases: {} as Record<string, string>,
};
export type FunnelText = typeof ru;

const ro: FunnelText = {
  title: "Pâlnia de închiriere",
  lead: "Fiecare oportunitate comercială înseamnă un client și un obiect: responsabil, etapă, următoarea acțiune și termen.",
  stage: {
    prospect: "Potențial chiriaș", initial_contact: "Contact inițial", qualification: "Calificare", presentation: "Prezentare", viewing: "Vizionare",
    offer: "Ofertă comercială", negotiation: "Negocieri", contract_review: "Agrearea contractului", contract_signed: "Contract semnat",
    postponed: "Amânat", lost: "Închis fără contract", disqualified: "Descalificat",
  },
  origin: { inbound: "Solicitare primită", outbound: "Găsit de un angajat", broker: "Partener extern", legacy: "Date istorice" },
  views: { label: "Vizualizarea pâlniei", board: "Kanban", table: "Tabel" },
  filters: { label: "Filtrele pâlniei", object: "Obiect", owner: "Angajat", source: "Sursa", stage: "Etapa", all: "Toate", reset: "Resetați", shown: (n, of) => `Afișate ${n} din ${of}` },
  add: "Potențial chiriaș nou",
  addShort: "Adăugați",
  client: {
    add: "Oportunitate nouă pentru un obiect", addLead: "Responsabilul, prima acțiune și termenul sunt obligatorii — fără ele oportunitatea nu se creează.",
    stage: "Etapa inițială", open: "Deschideți oportunitatea", edit: "Modificați datele", editLead: "Etapa se schimbă doar prin rezultatul acțiunii — în fișa oportunității.",
    submit: "Adăugați oportunitatea", save: "Salvați",
    nextLead: "Se stabilește prin rezultatul acțiunii în oportunitatea comercială.",
  },
  queue: {
    title: "Necesită clarificare",
    lead: "Înregistrări fără responsabil, următoarea acțiune sau termen. Nu pot fi continuate până nu se completează câmpurile obligatorii.",
    reason: { responsible_required: "fără responsabil", next_action_required: "fără următoarea acțiune", next_due_required: "fără termen" },
    open: "Clarificați",
  },
  card: {
    client: "Client", contact: "Contact", source: "Sursa", origin: "Cum a apărut", initiator: "A găsit / a înregistrat", owner: "Responsabil", object: "Obiect", unit: "Bloc",
    area: "Suprafața", segment: "Segmentul de afaceri", potential: "Potențial financiar", potentialNote: "chiria propusă pe lună — prognoză, nu venit", stage: "Etapa",
    next: "Ce urmează", due: "Termen", done: "Ce s-a făcut", history: "Istoric", noHistory: "Încă nu există înregistrări.", historyError: "Istoricul nu a putut fi încărcat.", loading: "Se încarcă…",
    overdue: "întârziat", today: "astăzi", none: "neindicat", hidden: "ascuns — în afara responsabilității dumneavoastră", openClient: "Deschideți fișa clientului",
    closed: (day) => `Închis ${day}`, returnOn: (day) => `Revenire la negocieri: ${day}`, perMonth: "pe lună",
    clarifyLead: "Înregistrarea necesită clarificare — acțiunea poate fi finalizată, amânată sau închisă doar după completarea câmpurilor obligatorii.",
  },
  table: {
    cols: { client: "Client", object: "Obiect", source: "Sursa", stage: "Etapa", next: "Următoarea acțiune", due: "Termen", owner: "Responsabil", potential: "Potențial / lună" },
    sortBy: (column) => `Sortați: ${column}`,
    total: (n) => `Total oportunități: ${n}`,
    potential: "Potențial (prognoză)",
    empty: "Nicio înregistrare nu corespunde acestor filtre.",
  },
  more: (n) => `încă ${n}`,
  actions: { result: "Înregistrați rezultatul", reschedule: "Mutați termenul", assign: "Transmiteți", clarify: "Clarificați înregistrarea", reopen: "Reluați", cancel: "Anulare" },
  result: {
    title: "Rezultatul acțiunii", current: "Acțiunea curentă", label: "Ce s-a făcut — rezultatul", help: "Un fapt, nu o intenție: ce s-a aflat, ce s-a convenit.",
    next: "Ce urmează",
    choice: {
      next: ["A · Următoarea acțiune", "Etapa nu se schimbă."], stage: ["B · Altă etapă", "Rezultatul confirmă trecerea."],
      postpone: ["C · Amânare", "Clientul revine mai târziu — cu data revenirii."], close: ["D · Închidere", "Contractul este semnat sau tranzacția nu va avea loc."],
    },
    nextAction: "Următoarea acțiune", date: "Data", time: "Ora", nextStage: "Etapa nouă", stageReason: "De ce această etapă", optional: "opțional",
    postponeReason: "Motivul amânării", returnAt: "Data revenirii", returnAction: "Acțiunea la revenire",
    outcome: "Rezultat", groups: { success: "Succes", lost: "Fără contract", excluded: "Descalificare" },
    closeReason: "Motiv și comentariu", closeReasonHelp: "Obligatoriu dacă contractul nu este semnat.", submit: "Salvați rezultatul",
  },
  reschedule: { title: "Mutarea termenului", current: (day) => `Acum: ${day}`, newDue: "Termen nou", reason: "Motivul mutării", submit: "Mutați" },
  assign: { title: "Transmiterea responsabilității", to: "Responsabil nou", reason: "Motivul transmiterii", submit: "Transmiteți" },
  clarify: { title: "Clarificarea înregistrării", lead: "Indicați totul deodată: responsabilul, etapa, următoarea acțiune și termenul.", reason: "Comentariu", submit: "Salvați" },
  reopen: { title: "Reluarea negocierilor", reason: "De ce reluăm", submit: "Reluați" },
  prospect: {
    title: "Potențial chiriaș nou", lead: "Un client găsit de un angajat. Sursa, cine l-a găsit și cine conduce negocierile se păstrează separat.",
    company: "Compania", segment: "Segmentul de afaceri", contactName: "Persoana de contact", phone: "Telefon", email: "E-mail", contactHelp: "Telefon sau e-mail — cel puțin unul.",
    object: "Obiect", needs: "Necesitatea", needsHelp: "Formatul, suprafața, termenele — după spusele clientului.", source: "Sursa", sourceDetail: "Precizarea sursei",
    initiator: "Cine l-a găsit", owner: "Responsabil de negocieri", firstAction: "Prima acțiune", firstDue: "Termenul primei acțiuni", pick: "Alegeți",
    submit: "Înregistrați", done: "Potențialul chiriaș a fost înregistrat.", openClient: "Deschideți fișa",
    matches: "Înregistrări asemănătoare în baza dumneavoastră", matchKinds: { phone: "telefonul", email: "e-mailul", company: "compania" },
    matchLine: (kinds: string[]) => (kinds.length > 1 ? `Coincid ${kinds.slice(0, -1).join(", ")} și ${kinds[kinds.length - 1]}` : `Coincide ${kinds[0] ?? ""}`),
    review: "A fost găsită o companie cu aceeași denumire. Dacă este alt client — explicați de ce și înregistrați-l separat.",
    apartReason: "De ce este alt client", apartSubmit: "Este altă companie — înregistrați",
  },
  history: {
    status: { planned: "planificat", completed: "realizat", rescheduled: "termen mutat", transferred: "transmis", cancelled: "anulat" },
    code: { next: "următoarea acțiune", stage: "schimbarea etapei", postpone: "amânat", close: "închis", rescheduled: "mutarea termenului", transferred: "transmitere", reopen_reset: "anulat la reluare" },
    reason: { created: "înregistrare creată", migration_0019: "preluat din pâlnia anterioară", outbound_prospect: "găsit de un angajat" },
    stage: (from, to) => `Etapa: ${from} → ${to}`, opened: (to) => `Etapa: ${to}`,
    due: (day) => `termen ${day}`, moved: (from, to) => `Termen: ${from} → ${to}`, handed: (from, to) => `Transmis: ${from} → ${to}`,
    result: "Rezultat", reasonLabel: "Motiv", by: (name) => `— ${name}`,
  },
  errors: {
    result_required: "Descrieți rezultatul acțiunii — cel puțin două caractere.", next_action_required: "Indicați următoarea acțiune.", next_due: "Indicați termenul: nu mai devreme de momentul actual și nu mai târziu de doi ani.",
    return_at: "Indicați data revenirii: nu mai devreme de astăzi și nu mai târziu de doi ani.", reason_required: "Indicați motivul.", stage: "Alegeți o etapă din pâlnie.",
    disposition: "Alegeți ce urmează: A, B, C sau D.", clarification_required: "Clarificați mai întâi înregistrarea: responsabil, etapă, următoarea acțiune și termen.",
    invalid_active_opportunity: "Oportunitatea nu are responsabil, acțiune curentă sau termen — clarificați înregistrarea.", state: "Starea înregistrării s-a schimbat deja — actualizați fișa.",
    exists: "Clientul are deja o oportunitate activă pentru acest obiect și bloc.", same_due: "Termenul nou coincide cu cel actual.", same_responsible: "Acest angajat răspunde deja de oportunitate.",
    responsible: "Responsabil poate fi doar un administrator sau un manager activ.", use_postpone: "Pentru a amâna negocierile, alegeți varianta C.",
    use_action_completion: "Etapa se schimbă doar prin rezultatul acțiunii.", use_opportunity_action: "Această acțiune se face în fișa oportunității comerciale.",
    closed_at: "Data rezultatului nu poate fi anterioară apariției oportunității.", outcome: "Alegeți rezultatul.", reason: "Motivul nu este din listă.",
    basis_required: "Indicați cine a numit motivul.", note_required: "Explicați motivul „Altele”.", finance: "Verificați câmpurile financiare: doar numere nenegative.",
    company: "Indicați compania.", business_segment: "Indicați segmentul de afaceri.", contact: "Indicați persoana de contact și telefonul sau e-mailul.", email: "Verificați e-mailul.",
    property: "Alegeți obiectul.", category: "Alegeți o categorie din listă.", area: "Suprafața — un număr pozitiv, cel mult 1 000 000 m².", origin: "Proveniența nu este din listă.", nothing: "Nu există modificări de salvat.", erased: "Fișa clientului a fost ștearsă.", needs: "Descrieți necesitatea clientului.", source: "Alegeți sursa.", initiator: "Indicați cine a găsit clientul.",
    duplicate_client: "Există deja un client cu acest telefon sau e-mail — deschideți fișa existentă.", duplicate_review: "A fost găsită o companie cu aceeași denumire — verificați dacă nu este același client.",
    duplicate_reason: "Explicați de ce este alt client.", forbidden: "Nu aveți drepturi pentru această acțiune.", scope: "Înregistrarea este în afara responsabilității dumneavoastră.", not_found: "Înregistrarea nu a fost găsită — poate a fost deja modificată.",
    body: "Cererea nu a fost citită — repetați.", session: "Sesiunea s-a încheiat — autentificați-vă din nou.", step_up: "Confirmați acțiunea cu codul din Telegram.", server: "Serverul nu a răspuns — repetați mai târziu.",
  },
  unknownError: (code) => `Nu s-a executat (${code}).`,
  phrases: {
    "Вернуться к отложенным переговорам.": "Reveniți la negocierile amânate.",
    "Действие завершено; переговоры отложены с датой возврата.": "Acțiune finalizată; negocierile au fost amânate cu dată de revenire.",
    "Действие завершено; следующее действие назначено.": "Acțiune finalizată; următoarea acțiune a fost stabilită.",
    "Срок следующего действия перенесён; предыдущий срок сохранён.": "Termenul următoarei acțiuni a fost mutat; termenul anterior a fost păstrat.",
    "Ответственный за коммерческую возможность изменён.": "Responsabilul oportunității comerciale a fost schimbat.",
    "Коммерческая возможность повторно открыта; следующее действие назначено.": "Oportunitatea comercială a fost redeschisă; următoarea acțiune a fost stabilită.",
    "Неполная историческая запись уточнена; обязательные поля заполнены.": "Înregistrarea istorică incompletă a fost clarificată; câmpurile obligatorii au fost completate.",
    "Потенциальный арендатор найден сотрудником; первое действие назначено.": "Potențial chiriaș găsit de un angajat; prima acțiune a fost stabilită.",
    "Новая коммерческая возможность; ответственное лицо и первое действие назначены.": "Oportunitate comercială nouă; responsabilul și prima acțiune au fost stabilite.",
    "Потенциальный арендатор зарегистрирован от внешнего партнёра; атрибуция ожидает решения.": "Potențial chiriaș înregistrat de la un partener extern; atribuirea așteaptă decizia.",
  },
};

/** RO / RU only (OWNER «LANGUAGE POLICY»); while the Desk still offers another language, it reads Romanian — the default */
const TEXT: Record<"ro" | "ru", FunnelText> = { ro, ru };
export const funnelText = (lang: string): FunnelText => (lang === "ru" ? TEXT.ru : TEXT.ro);
export const useFunnelText = () => funnelText(useDeskLang());
/** the words of a refusal code — never the raw code alone */
export const errorWords = (F: FunnelText, code: string) => F.errors[code] ?? F.unknownError(code);
/** a sentence the server wrote: its Romanian wording when the funnel knows it, otherwise the Desk's own translation (a person's own words unchanged) */
export const saidWords = (F: FunnelText, text: string, fallback: (text: string) => string) => F.phrases[text] ?? fallback(text);
