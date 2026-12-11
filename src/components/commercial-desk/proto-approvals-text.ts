"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the «Согласования / Aprobări» prototype (OWNER 11.12.2026: the cross-functional approvals of a commercial
 * opportunity — architect, technical director, financial director, lawyer; the handover after the signed contract). The interface is RO / RU
 * only (OWNER «LANGUAGE POLICY», 10.12.2026). Imported only through prototypes.tsx → the production edition never carries these words.
 */

export type Spec = "architect" | "technical" | "finance" | "legal" | "property";
export type ApprovalStatus = "handed" | "accepted" | "in_work" | "clarify" | "review" | "rework" | "done" | "rejected" | "queued";
export type Reason = "tenant_data" | "owner_go" | "overdue" | "requirements" | "previous" | "not_accepted" | "review" | "workload";

const RU = {
  eyebrow: "Задачи · согласования",
  title: "Согласования",
  lead: "Архитектор, технический директор, финансовый директор и юрист — в переговорах по конкретной возможности. Клиента ведёт коммерческий менеджер; девять этапов воронки не меняются, согласование идёт рядом с ними.",
  tab: { card: "Карточка", approvals: "Согласования" },
  roles: { label: "Рабочее место", architect: "Архитектор", technical: "Технический директор", finance: "Финансовый директор", legal: "Юрист", management: "Руководство" } as Record<string, string>,
  spec: { architect: "Архитектор", technical: "Технический директор", finance: "Финансовый директор", legal: "Юрист", property: "Управляющий объектом" } as Record<Spec, string>,
  person: (role: string) => `${role} · демо`,
  status: {
    handed: "Передано", accepted: "Принято", in_work: "В работе", clarify: "Требуется уточнение", review: "На согласовании",
    rework: "На доработке", done: "Выполнено", rejected: "Отклонено", queued: "Ждёт своего этапа",
  } as Record<ApprovalStatus, string>,
  reason: {
    tenant_data: "Ждём данные арендатора", owner_go: "Ждёт решения OWNER GO", overdue: "Просрочен срок специалиста", requirements: "Повторный круг: требования изменились",
    previous: "Ждёт завершения предыдущего этапа", not_accepted: "Не принято в работу", review: "Результат ждёт решения инициатора", workload: "В работе у специалиста",
  } as Record<Reason, string>,
  kpi: { fresh: "Новые", work: "В работе", soon: "Срок в ближайшие 2 дня", overdue: "Просрочено", review: "На согласовании" },
  kpiNote: { fresh: "Переданы и ждут, кто примет", work: "Принято · в работе · доработка · уточнение", soon: "Открытые, срок ещё не наступил", overdue: "Срок прошёл, результата нет", review: "Результат у инициатора" },
  list: {
    title: "Мои задачи", all: "Все открытые", done: "История согласований", filter: "Показать", reset: "Все открытые",
    cols: { deal: "Возможность · задача", place: "Объект", status: "Статус", due: "Срок", handed: "Передано", initiator: "Инициатор", round: "Круг" },
    empty: "Задач в этом списке нет", emptyText: "Новые задачи появятся здесь и в «Задачах» — с уведомлением.",
  },
  mgmt: {
    kpi: { deals: "Сделки ждут согласований", open: "Открытые задачи", overdue: "Просрочено", wait: "Среднее ожидание", ownerGo: "Ждут OWNER GO" },
    kpiNote: { deals: "Есть хотя бы одна открытая задача", open: "У всех специалистов", overdue: "Срок специалиста прошёл", wait: "С момента передачи, по открытым", ownerGo: "Инвестиции или изменение условий" },
    bySpec: "Узкие места по специалистам",
    byReason: "Почему сделки задерживаются",
    deals: "Сделки, которые ждут",
    cols: { spec: "Специалист", open: "Открыто", overdue: "Просрочено", review: "На согласовании", wait: "Ожидание, дн." },
    dealCols: { deal: "Возможность", stage: "Этап воронки", waiting: "Ждём", since: "Ждём с", reason: "Причина" },
    drill: { spec: (spec: string) => `Задачи · ${spec}`, reason: (reason: string) => reason, kpi: (label: string) => label, tasks: "Задачи" },
    none: "Сейчас ни одна сделка не ждёт согласований.",
    days: (value: string) => `${value} дн.`,
  },
  card: {
    kicker: "Задача согласования",
    client: "Клиент и возможность", place: "Объект и помещение", requirements: "Требования арендатора", task: "Задача", initiator: "Инициатор", specialist: "Ответственный специалист",
    handed: "Передано", due: "Срок", status: "Статус", result: "Результат", docs: "Документы", next: "Следующее действие",
    none: "—", noResult: "Ещё нет", notHanded: "Будет передано после предыдущего этапа", round: (n: number) => `Круг ${n}`,
    linked: "Задача видна в «Задачах» специалиста, срок — в календаре; уведомление приходит при передаче и при каждой смене статуса.",
    openDeal: "Открыть карточку возможности", openTab: "Все согласования сделки",
    section: { architect: "Решение архитектора", technical: "Техническое заключение", finance: "Финансовая оценка", legal: "Юридическое заключение", property: "Подготовка помещения" } as Record<Spec, string>,
    edit: "Изменить", save: "Сохранить раздел", cancel: "Отменить", saved: "Раздел сохранён",
    empty: "Не заполнено",
    history: "История задачи",
  },
  fields: {
    architect: { layout: "Планировочное решение", zoning: "Зонирование", division: "Разделение помещения", equipment: "Размещение оборудования", adaptation: "Варианты адаптации", constraints: "Ограничения и выводы" },
    technical: { power: "Электроснабжение", ventilation: "Вентиляция", water: "Водоснабжение и канализация", capacity: "Инженерные мощности", constraints: "Технические ограничения", safety: "Требования безопасности", works: "Перечень необходимых работ", estimate: "Предварительная смета", timing: "Сроки", conclusion: "Техническое заключение" },
    legal: { clauses: "Условия договора", obligations: "Обязательства сторон", risks: "Риски", conclusion: "Заключение" },
    property: { works: "Работы по подготовке", obligations: "Договорные обязательства", acceptance: "Передача помещения арендатору" },
  } as Record<Exclude<Spec, "finance">, Record<string, string>>,
  finance: {
    title: "Финансовая оценка адаптации",
    demo: "DEMO-цифры прототипа — не расчёт MEGAPARC.",
    separate: "Капитальные затраты на адаптацию не смешиваются с маркетинговыми расходами — отдельная статья.",
    ownerCapex: "CAPEX собственника", tenantCapex: "CAPEX арендатора", opex: "Доп. эксплуатационные расходы · в месяц", rentFree: "Арендные каникулы", prep: "Срок подготовки",
    rent: "Арендная плата по договору · в месяц", alternative: "Альтернативный финансовый результат", payback: "Окупаемость вложений собственника",
    months: (n: string) => `${n} мес.`, weeks: (n: string) => `${n} нед.`,
    hidden: "Финансовые показатели видят администратор и руководство (право fin.read).",
    ownerGo: { required: "Требуется OWNER GO", granted: "OWNER GO получен", why: "Инвестиционное обязательство или изменение коммерческих условий — только после решения OWNER.", record: "Записать решение OWNER GO", recordNote: "В рабочем Desk решение записывает администратор (право fin.approve) с основанием OWNER.", noRight: "Решение записывает администратор (право fin.approve)." },
  },
  docs: {
    title: "Документы и версии", version: (n: number) => `v${n}`, prev: (n: number) => `Предыдущие версии (${n})`, upload: "Добавить документ или новую версию", uploadButton: "Выбрать файл",
    uploaded: (name: string) => `Добавлено: ${name} — в прототипе файл не загружается`, none: "Документов пока нет",
    kind: { plan: "План", drawing: "Чертёж", visual: "Визуализация", estimate: "Смета", note: "Записка", contract: "Договор", photo: "Фото" } as Record<string, string>,
  },
  actions: {
    title: "Действие по задаче", comment: "Комментарий", commentRequired: "Для этого действия нужен комментарий — что именно и почему.", commentFor: (actions: string) => `Обязателен для: ${actions} — что именно и почему.`, resultLabel: "Результат / заключение", resultRequired: "Опишите результат — без него задача не уходит на согласование.",
    accept: "Принять в работу", start: "Начать работу", clarify: "Требуется уточнение", reject: "Отклонить", submit: "Отправить на согласование", resume: "Продолжить работу",
    approve: "Утвердить результат", rework: "Вернуть на доработку",
    waitingReview: "Результат у инициатора — он утверждает или возвращает на доработку.", final: "Задача закрыта. История сохраняется.", queued: "Задача станет активной, когда завершится предыдущий этап.",
    notYours: "Действия по задаче — у ответственного специалиста. Выберите его рабочее место вверху.",
    applied: (status: string) => `Статус изменён: ${status}`,
  },
  history: {
    created: (who: string) => `Передано специалисту: ${who}`, queued: "Создано в очереди — ждёт предыдущего этапа", released: "Предыдущий этап завершён — задача передана",
    status: (status: string) => `Статус: ${status}`, doc: (name: string, v: number) => `Документ ${name} · v${v}`, fields: "Обновлён раздел заключения",
    requirements: (round: number) => `Круг ${round}: требования арендатора изменились — задача снова на согласовании`, ownerGo: "Записано решение OWNER GO",
  },
  deal: {
    title: "Согласования по возможности",
    lead: "Кросс-функциональная проверка рядом с воронкой: этап сделки не меняется, клиента ведёт коммерческий менеджер.",
    request: "Запросить согласование",
    changed: "Требования арендатора изменились",
    parallel: "Параллельно", sequential: "Последовательно", step: (n: number) => `Этап ${n}`,
    requirements: "Требования арендатора", round: (n: number) => `версия ${n}`, initiator: "Инициатор", created: "Запрошено",
    lock: {
      title: "Подтверждение обязательств арендатору",
      locked: "Закрыто, пока согласования не завершены: арендатору нельзя подтверждать технические или финансовые обязательства, которые не утверждены.",
      open: (n: number) => `Открытых задач: ${n}`, ownerGo: "Ждём решения OWNER GO",
      action: "Отправить предложение · подтвердить арендатору",
      ready: "Все согласования завершены — условия можно подтверждать арендатору.",
      done: "Прототип: в рабочем Desk здесь откроется отправка коммерческого предложения.",
    },
    reapproval: (round: number, when: string) => `Круг ${round} · ${when}: требования изменились — затронутые согласования снова на проверке. История прежних кругов сохранена.`,
    empty: "Согласования не требуются",
    emptyText: "Сделка без адаптации помещения идёт по воронке без задержек: согласование запрашивается, только когда нужна проверка архитектора, технического директора, финансов или юриста.",
    straight: "Без согласований — сразу по воронке",
    handover: {
      title: "После подписания договора",
      lead: "Сделка передаётся управляющему объектом и техническому директору: подготовка помещения и исполнение договорных обязательств.",
      start: "Передать в подготовку помещения",
      started: "Передано в подготовку",
      task: { property: "Подготовить помещение к передаче арендатору и исполнить договорные обязательства собственника", technical: "Выполнить согласованные инженерные работы и подписать техническую готовность" },
    },
    noRight: "Запросить согласование может коммерческий менеджер или администратор (право offer.send).",
  },
  dialog: {
    title: "Запросить согласование", kicker: "Кросс-функциональная проверка",
    who: "Кому передать", whoHint: "Можно выбрать нескольких специалистов.", whoError: "Выберите хотя бы одного специалиста.",
    mode: "Порядок", parallelHint: "Все получают задачу сразу", sequentialHint: "Следующий получает задачу после предыдущего",
    order: "Порядок этапов",
    task: "Задача", taskHint: "Что именно нужно проверить или подготовить.", taskError: "Опишите задачу.",
    requirements: "Требования арендатора", requirementsError: "Опишите требования арендатора.",
    due: "Срок", dueError: "Укажите срок.",
    docs: "Документы", docsHint: "Планы, ТЗ арендатора, фото — в прототипе файлы не загружаются.",
    submit: "Передать задачи", sent: "Задачи переданы: они появились в «Задачах» специалистов, срок — в календаре. В прототипе ничего не отправляется.",
  },
  change: {
    title: "Требования арендатора изменились", kicker: "Повторное согласование",
    text: "Новые требования", textError: "Опишите, что изменилось.",
    affected: "Какие согласования пройдут повторно", affectedHint: "Отмечены те, кого изменение затрагивает; история прежнего круга сохраняется.", affectedError: "Отметьте хотя бы одно согласование.",
    submit: "Отправить на повторное согласование",
  },
  demoNote: "Тестовые запросы демонстрации, привязанные к ТЕСТ-возможностям воронки. Ничего не сохраняется: после перезагрузки страницы — исходное состояние.",
  dueLate: "просрочено", today: "сегодня",
};

export type ApprovalsText = typeof RU;

const RO: ApprovalsText = {
  eyebrow: "Sarcini · aprobări",
  title: "Aprobări",
  lead: "Arhitectul, directorul tehnic, directorul financiar și juristul — în negocierile pentru o oportunitate concretă. Clientul rămâne la managerul comercial; cele nouă etape ale pâlniei nu se schimbă, aprobarea merge alături de ele.",
  tab: { card: "Fișa", approvals: "Aprobări" },
  roles: { label: "Spațiul de lucru", architect: "Arhitect", technical: "Director tehnic", finance: "Director financiar", legal: "Jurist", management: "Conducere" },
  spec: { architect: "Arhitect", technical: "Director tehnic", finance: "Director financiar", legal: "Jurist", property: "Administrator de proprietate" },
  person: (role) => `${role} · demo`,
  status: {
    handed: "Transmis", accepted: "Acceptat", in_work: "În lucru", clarify: "Necesită clarificări", review: "Spre aprobare",
    rework: "Spre revizuire", done: "Finalizat", rejected: "Respins", queued: "Își așteaptă etapa",
  },
  reason: {
    tenant_data: "Așteptăm datele chiriașului", owner_go: "Așteaptă decizia OWNER GO", overdue: "Termenul specialistului a expirat", requirements: "Al doilea circuit: cerințele s-au schimbat",
    previous: "Așteaptă finalizarea etapei anterioare", not_accepted: "Nepreluat în lucru", review: "Rezultatul așteaptă decizia inițiatorului", workload: "În lucru la specialist",
  },
  kpi: { fresh: "Noi", work: "În lucru", soon: "Termen în următoarele 2 zile", overdue: "Întârziate", review: "Spre aprobare" },
  kpiNote: { fresh: "Transmise, așteaptă să fie preluate", work: "Acceptat · în lucru · revizuire · clarificări", soon: "Deschise, termenul nu a expirat", overdue: "Termen depășit, fără rezultat", review: "Rezultatul e la inițiator" },
  list: {
    title: "Sarcinile mele", all: "Toate deschise", done: "Istoricul aprobărilor", filter: "Afișați", reset: "Toate deschise",
    cols: { deal: "Oportunitate · sarcină", place: "Proprietate", status: "Status", due: "Termen", handed: "Transmis", initiator: "Inițiator", round: "Circuit" },
    empty: "Nu există sarcini în această listă", emptyText: "Sarcinile noi apar aici și în «Sarcini» — cu notificare.",
  },
  mgmt: {
    kpi: { deals: "Tranzacții care așteaptă aprobări", open: "Sarcini deschise", overdue: "Întârziate", wait: "Așteptare medie", ownerGo: "Așteaptă OWNER GO" },
    kpiNote: { deals: "Cel puțin o sarcină deschisă", open: "La toți specialiștii", overdue: "Termenul specialistului a expirat", wait: "De la transmitere, pentru cele deschise", ownerGo: "Investiții sau schimbarea condițiilor" },
    bySpec: "Blocaje pe specialiști",
    byReason: "De ce întârzie tranzacțiile",
    deals: "Tranzacții care așteaptă",
    cols: { spec: "Specialist", open: "Deschise", overdue: "Întârziate", review: "Spre aprobare", wait: "Așteptare, zile" },
    dealCols: { deal: "Oportunitate", stage: "Etapa pâlniei", waiting: "Așteptăm", since: "Din", reason: "Motiv" },
    drill: { spec: (spec) => `Sarcini · ${spec}`, reason: (reason) => reason, kpi: (label) => label, tasks: "Sarcini" },
    none: "În acest moment nicio tranzacție nu așteaptă aprobări.",
    days: (value) => `${value} zile`,
  },
  card: {
    kicker: "Sarcină de aprobare",
    client: "Clientul și oportunitatea", place: "Proprietatea și spațiul", requirements: "Cerințele chiriașului", task: "Sarcina", initiator: "Inițiator", specialist: "Specialist responsabil",
    handed: "Transmis", due: "Termen", status: "Status", result: "Rezultat", docs: "Documente", next: "Următoarea acțiune",
    none: "—", noResult: "Încă nu", notHanded: "Se transmite după etapa anterioară", round: (n) => `Circuitul ${n}`,
    linked: "Sarcina apare în «Sarcini» la specialist, termenul — în calendar; notificarea vine la transmitere și la fiecare schimbare de status.",
    openDeal: "Deschideți fișa oportunității", openTab: "Toate aprobările tranzacției",
    section: { architect: "Soluția arhitectului", technical: "Concluzia tehnică", finance: "Evaluarea financiară", legal: "Concluzia juridică", property: "Pregătirea spațiului" },
    edit: "Modificați", save: "Salvați secțiunea", cancel: "Anulați", saved: "Secțiunea a fost salvată",
    empty: "Necompletat",
    history: "Istoricul sarcinii",
  },
  fields: {
    architect: { layout: "Soluția de planificare", zoning: "Zonarea", division: "Compartimentarea spațiului", equipment: "Amplasarea echipamentelor", adaptation: "Variante de adaptare", constraints: "Restricții și concluzii" },
    technical: { power: "Alimentarea cu energie electrică", ventilation: "Ventilația", water: "Apă și canalizare", capacity: "Capacități inginerești", constraints: "Restricții tehnice", safety: "Cerințe de securitate", works: "Lista lucrărilor necesare", estimate: "Deviz preliminar", timing: "Termene", conclusion: "Concluzia tehnică" },
    legal: { clauses: "Clauzele contractului", obligations: "Obligațiile părților", risks: "Riscuri", conclusion: "Concluzie" },
    property: { works: "Lucrări de pregătire", obligations: "Obligații contractuale", acceptance: "Predarea spațiului către chiriaș" },
  },
  finance: {
    title: "Evaluarea financiară a adaptării",
    demo: "Cifre DEMO ale prototipului — nu un calcul MEGAPARC.",
    separate: "Investițiile de capital în adaptare nu se amestecă cu cheltuielile de marketing — articol separat.",
    ownerCapex: "CAPEX proprietar", tenantCapex: "CAPEX chiriaș", opex: "Cheltuieli de exploatare suplimentare · pe lună", rentFree: "Perioadă fără chirie", prep: "Termen de pregătire",
    rent: "Chiria contractuală · pe lună", alternative: "Rezultat financiar alternativ", payback: "Recuperarea investiției proprietarului",
    months: (n) => `${n} luni`, weeks: (n) => `${n} săpt.`,
    hidden: "Indicatorii financiari îi văd administratorul și conducerea (dreptul fin.read).",
    ownerGo: { required: "Necesită OWNER GO", granted: "OWNER GO obținut", why: "Un angajament de investiție sau schimbarea condițiilor comerciale — doar după decizia OWNER.", record: "Înregistrați decizia OWNER GO", recordNote: "În Desk-ul de lucru decizia o înregistrează administratorul (dreptul fin.approve), cu temeiul OWNER.", noRight: "Decizia o înregistrează administratorul (dreptul fin.approve)." },
  },
  docs: {
    title: "Documente și versiuni", version: (n) => `v${n}`, prev: (n) => `Versiuni anterioare (${n})`, upload: "Adăugați un document sau o versiune nouă", uploadButton: "Alegeți fișierul",
    uploaded: (name) => `Adăugat: ${name} — în prototip fișierul nu se încarcă`, none: "Încă nu există documente",
    kind: { plan: "Plan", drawing: "Desen tehnic", visual: "Vizualizare", estimate: "Deviz", note: "Notă", contract: "Contract", photo: "Foto" },
  },
  actions: {
    title: "Acțiune pe sarcină", comment: "Comentariu", commentRequired: "Această acțiune cere un comentariu — ce anume și de ce.", commentFor: (actions) => `Obligatoriu pentru: ${actions} — ce anume și de ce.`, resultLabel: "Rezultat / concluzie", resultRequired: "Descrieți rezultatul — fără el sarcina nu merge spre aprobare.",
    accept: "Preluați în lucru", start: "Începeți lucrul", clarify: "Necesită clarificări", reject: "Respingeți", submit: "Trimiteți spre aprobare", resume: "Continuați lucrul",
    approve: "Aprobați rezultatul", rework: "Returnați spre revizuire",
    waitingReview: "Rezultatul e la inițiator — el îl aprobă sau îl returnează spre revizuire.", final: "Sarcina este închisă. Istoricul se păstrează.", queued: "Sarcina devine activă după finalizarea etapei anterioare.",
    notYours: "Acțiunile pe sarcină aparțin specialistului responsabil. Alegeți spațiul lui de lucru mai sus.",
    applied: (status) => `Status schimbat: ${status}`,
  },
  history: {
    created: (who) => `Transmis specialistului: ${who}`, queued: "Creat în așteptare — după etapa anterioară", released: "Etapa anterioară s-a încheiat — sarcina a fost transmisă",
    status: (status) => `Status: ${status}`, doc: (name, v) => `Document ${name} · v${v}`, fields: "Secțiunea concluziei a fost actualizată",
    requirements: (round) => `Circuitul ${round}: cerințele chiriașului s-au schimbat — sarcina din nou spre aprobare`, ownerGo: "Decizia OWNER GO a fost înregistrată",
  },
  deal: {
    title: "Aprobări pentru oportunitate",
    lead: "Verificare interdepartamentală alături de pâlnie: etapa tranzacției nu se schimbă, clientul rămâne la managerul comercial.",
    request: "Solicitați aprobare",
    changed: "Cerințele chiriașului s-au schimbat",
    parallel: "În paralel", sequential: "Succesiv", step: (n) => `Etapa ${n}`,
    requirements: "Cerințele chiriașului", round: (n) => `versiunea ${n}`, initiator: "Inițiator", created: "Solicitat",
    lock: {
      title: "Confirmarea obligațiilor față de chiriaș",
      locked: "Blocat până la finalizarea aprobărilor: chiriașului nu i se pot confirma obligații tehnice sau financiare neaprobate.",
      open: (n) => `Sarcini deschise: ${n}`, ownerGo: "Așteptăm decizia OWNER GO",
      action: "Trimiteți oferta · confirmați chiriașului",
      ready: "Toate aprobările sunt finalizate — condițiile pot fi confirmate chiriașului.",
      done: "Prototip: în Desk-ul de lucru aici se deschide trimiterea ofertei comerciale.",
    },
    reapproval: (round, when) => `Circuitul ${round} · ${when}: cerințele s-au schimbat — aprobările afectate sunt din nou în verificare. Istoricul circuitelor anterioare se păstrează.`,
    empty: "Nu sunt necesare aprobări",
    emptyText: "O tranzacție fără adaptarea spațiului merge prin pâlnie fără întârzieri: aprobarea se solicită doar când e nevoie de verificarea arhitectului, a directorului tehnic, a finanțelor sau a juristului.",
    straight: "Fără aprobări — direct prin pâlnie",
    handover: {
      title: "După semnarea contractului",
      lead: "Tranzacția trece la administratorul de proprietate și la directorul tehnic: pregătirea spațiului și îndeplinirea obligațiilor contractuale.",
      start: "Transmiteți spre pregătirea spațiului",
      started: "Transmis spre pregătire",
      task: { property: "Pregătiți spațiul pentru predarea către chiriaș și îndepliniți obligațiile contractuale ale proprietarului", technical: "Executați lucrările inginerești convenite și semnați disponibilitatea tehnică" },
    },
    noRight: "Aprobarea o poate solicita managerul comercial sau administratorul (dreptul offer.send).",
  },
  dialog: {
    title: "Solicitați aprobare", kicker: "Verificare interdepartamentală",
    who: "Cui se transmite", whoHint: "Puteți alege mai mulți specialiști.", whoError: "Alegeți cel puțin un specialist.",
    mode: "Ordinea", parallelHint: "Toți primesc sarcina imediat", sequentialHint: "Următorul o primește după cel anterior",
    order: "Ordinea etapelor",
    task: "Sarcina", taskHint: "Ce anume trebuie verificat sau pregătit.", taskError: "Descrieți sarcina.",
    requirements: "Cerințele chiriașului", requirementsError: "Descrieți cerințele chiriașului.",
    due: "Termen", dueError: "Indicați termenul.",
    docs: "Documente", docsHint: "Planuri, caietul de sarcini al chiriașului, fotografii — în prototip fișierele nu se încarcă.",
    submit: "Transmiteți sarcinile", sent: "Sarcinile au fost transmise: apar în «Sarcini» la specialiști, termenul — în calendar. În prototip nu se trimite nimic.",
  },
  change: {
    title: "Cerințele chiriașului s-au schimbat", kicker: "Aprobare repetată",
    text: "Cerințele noi", textError: "Descrieți ce s-a schimbat.",
    affected: "Ce aprobări trec din nou", affectedHint: "Sunt bifate cele afectate de schimbare; istoricul circuitului anterior se păstrează.", affectedError: "Bifați cel puțin o aprobare.",
    submit: "Trimiteți spre aprobare repetată",
  },
  demoNote: "Solicitări de test ale demonstrației, legate de oportunitățile TEST din pâlnie. Nu se salvează nimic: după reîncărcarea paginii — starea inițială.",
  dueLate: "întârziat", today: "azi",
};

export const useApprovalsText = (): ApprovalsText => (useDeskLang() === "ru" ? RU : RO);

/** the two tab names of the opportunity card («Карточка» · «Согласования») — exported through prototypes.tsx (production: empty words, no tab) */
export function useApprovalsTabLabels(): { card: string; approvals: string } {
  return useApprovalsText().tab;
}
