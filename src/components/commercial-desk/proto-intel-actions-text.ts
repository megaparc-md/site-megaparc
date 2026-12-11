import { useDeskLang } from "@/components/commercial-desk/i18n";
import type { Trust } from "@/components/commercial-desk/proto-intel-common";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the words and the demonstration data of «Контент и возможности» and «Рекомендации и
 * действия» (OWNER 11.12.2026, UI prototype for the 12:00 presentation). Interface RO / RU; search queries and public content RO / RU / EN.
 * Every figure is conditional demo data with its kind (TrustTag); chains are «Сеть A / B / C (демо)», never a real brand; a restaurant or a
 * pizzeria is never «suitable» — only after the technical check of the extraction. Owner: session d5.
 */

export type QueryLang = "ro" | "ru" | "en";
export type Gap = { id: string; query: string; lang: QueryLang; volume: number; trust: Trust; page: string };
export type Item = { id: string; title: string; why: string; trust: Trust; property?: string };
export type Step = { id: string; title: string; value: string; note?: string; trust: Trust };
export type Segment = { id: string; name: string; change: string; note: string; trust: Trust };

const RU = {
  content: {
    gaps: { title: "Запросы, которые сайт не покрывает", lead: "Поисковые запросы с интересом, на которые у сайта нет подходящей страницы. Объём — оценка внешнего сервиса в месяц.", query: "Запрос", volume: "≈ в месяц", page: "Чего не хватает", lang: "Язык" },
    gapRows: [
      { id: "g1", query: "chirie spațiu comercial Rîșcani", lang: "ro", volume: 320, trust: "estimate", page: "Страница района: коммерческие помещения на Рышкане" },
      { id: "g2", query: "аренда помещения под ресторан Кишинёв", lang: "ru", volume: 210, trust: "estimate", page: "Помещения для общепита: что проверить до аренды" },
      { id: "g3", query: "spațiu pentru pizzerie Chișinău", lang: "ro", volume: 140, trust: "estimate", page: "Тот же материал на RO — с технической проверкой вытяжки" },
      { id: "g4", query: "commercial space for rent Chisinau", lang: "en", volume: 90, trust: "estimate", page: "Английская страница «Аренда в Кишинёве»" },
      { id: "g5", query: "аренда первого этажа бульвар Москова", lang: "ru", volume: 70, trust: "estimate", page: "Moscova 9 · первый этаж с 15.01.2027" },
    ] satisfies Gap[],
    pages: { title: "Недостающие страницы", lead: "Что стоит добавить на сайт, чтобы закрыть эти запросы." },
    pageRows: [
      { id: "p1", title: "Moscova 9 · первый этаж с 15.01.2027", why: "1 256,85 м² (предварительно) — ранний интерес можно собирать уже сейчас.", trust: "fact", property: "Moscova 9" },
      { id: "p2", title: "Помещения для общепита: техническая проверка", why: "Объясняет, что ресторан или пиццерия возможны только после проверки вытяжки — без обещания «подходит».", trust: "hypothesis" },
      { id: "p3", title: "Leasing in Chișinău (EN)", why: "Английских страниц об аренде нет — запросы на EN уходят к агрегаторам.", trust: "hypothesis" },
    ] satisfies Item[],
    materials: { title: "Перспективные материалы", lead: "Темы, которые отвечают на растущий интерес." },
    materialRows: [
      { id: "m1", title: "7 технических вопросов к помещению под пиццерию", why: "Растёт интерес к общепиту; материал отвечает до звонка.", trust: "hypothesis" },
      { id: "m2", title: "Рышкань: окружение и подъезд к Moscova 20", why: "Запросы по району без ответа на сайте.", trust: "hypothesis", property: "Moscova 20" },
      { id: "m3", title: "Как проходит просмотр помещения MEGAPARC", why: "Снимает вопросы перед записью на просмотр.", trust: "ai" },
    ] satisfies Item[],
    improve: { title: "Предложения по улучшению", lead: "Что поправить на существующих страницах." },
    improveRows: [
      { id: "i1", title: "Moscova 20: блок «Вытяжка и общепит»", why: "Одна строка о технической проверке под формат — без обещаний.", trust: "ai", property: "Moscova 20" },
      { id: "i2", title: "Заголовки страниц объектов на RO и RU", why: "В заголовках нет района — поиск по «Rîșcani» их не находит.", trust: "ai" },
      { id: "i3", title: "Кнопка «Запросить просмотр» выше на телефоне", why: "Гипотеза: больше заявок с мобильных; проверяется по аналитике сайта.", trust: "hypothesis" },
    ] satisfies Item[],
    assistant: {
      title: "AI Content Assistant", lead: "Черновик по выбранной теме. Только для редакционного согласования — ничего не публикуется.",
      pick: "Тема", make: "Подготовить черновик", again: "Подготовить заново", send: "Отправить на согласование", sent: "На редакционном согласовании",
      sentNote: "Черновик ждёт редактора. Публикация — только после согласования, через «Сайт».",
      draft: "Черновик", outline: "Структура", empty: "Выберите тему и подготовьте черновик.",
      drafts: {
        m1: { title: "Помещение под пиццерию: 7 технических вопросов до аренды", lead: "Прежде чем обсуждать условия, MEGAPARC проверяет, выдержит ли помещение ваш формат.", outline: ["Вытяжка и её трасса — проверка техническим директором", "Электрическая мощность под печи", "Вода и канализация", "Вход для гостей и для поставок", "Пожарные требования", "Шум и соседи", "Что делаем после проверки"] },
        m2: { title: "Рышкань: что рядом с Moscova 20", lead: "Бульвар Москова, первая линия, 625,7 м² — свободно сейчас.", outline: ["Остановки и подъезд", "Кто живёт и работает рядом", "Парковка", "Как записаться на просмотр"] },
        m3: { title: "Как проходит просмотр помещения", lead: "От заявки до решения — по шагам.", outline: ["Заявка и звонок", "Что взять с собой", "Техническая проверка формата", "Коммерческое предложение"] },
      } as Record<string, { title: string; lead: string; outline: string[] }>,
    },
    links: { plan: "Открыть «Контент-план»", site: "Открыть «Сайт»" },
  },
  actions: {
    chain: {
      title: "От поискового спроса до договора", lead: "Демо-кейс: условный рост интереса к помещениям под рестораны и пиццерии. Одна цепочка — от сигнала рынка до результата.",
      done: "Пройдено", now: "Сейчас", next: "Дальше",
    },
    steps: [
      { id: "demand", title: "Поисковый спрос", value: "+38 % запросов «аренда под ресторан / пиццерию» за 90 дней", trust: "estimate" },
      { id: "segment", title: "Сегмент", value: "Общепит: пиццерии и рестораны быстрого обслуживания", trust: "hypothesis" },
      { id: "object", title: "Объект", value: "Moscova 20 · 625,7 м² сейчас; Moscova 9 · 1-й этаж с 15.01.2027, 1 256,85 м² (предварительно)", note: "Общепит — только после технической проверки вытяжки", trust: "fact" },
      { id: "strategy", title: "Стратегия или активный поиск", value: "Активный поиск сетей, которые расширяются", trust: "ai" },
      { id: "assignment", title: "Поручение", value: "Найти сети, изучить планы, выйти на ответственных", trust: "fact" },
      { id: "tenants", title: "Потенциальные арендаторы", value: "Сеть A · Сеть B · Сеть C (демо)", trust: "hypothesis" },
      { id: "leasing", title: "Active Leasing", value: "Первичный контакт → показ → коммерческое предложение", trust: "forecast" },
      { id: "talks", title: "Переговоры", value: "Условия — после технической проверки формата", trust: "forecast" },
      { id: "contract", title: "Договор", value: "Подписание — решение руководства", trust: "forecast" },
      { id: "result", title: "Финансовый результат", value: "Считается после договора: договорная аренда — ещё не полученный доход", trust: "forecast" },
    ] satisfies Step[],
    segments: { title: "Перспективные сегменты", lead: "Где интерес растёт. Интерес в поиске — ещё не спрос на аренду." },
    segmentRows: [
      { id: "s1", name: "Общепит: пиццерии и рестораны", change: "+38 %", note: "Только после проверки вытяжки", trust: "estimate" },
      { id: "s2", name: "Медицинские и косметологические кабинеты", change: "+12 %", note: "Нужна проверка санитарных требований", trust: "estimate" },
      { id: "s3", name: "Шоурумы на первой линии", change: "+8 %", note: "Moscova 20: витрины на бульвар", trust: "estimate" },
    ] satisfies Segment[],
    promo: { title: "Продвижение объектов", lead: "Что сделать, чтобы объекты увидели те, кто ищет." },
    promoRows: [
      { id: "r1", title: "Moscova 20 — кампания по запросам общепита", why: "Объявление с оговоркой о технической проверке; без слова «подходит».", trust: "ai", property: "Moscova 20" },
      { id: "r2", title: "Moscova 9 — список раннего интереса", why: "Первый этаж с 15.01.2027: собираем заявки заранее.", trust: "ai", property: "Moscova 9" },
    ] satisfies Item[],
    sales: { title: "Коммерческому отделу", lead: "Предложения, которые превращаются в поручение." },
    salesRows: [
      { id: "c1", title: "Активный поиск сетей общепита", why: "Сети расширяются чаще одиночных заведений — один контакт даёт несколько точек.", trust: "ai" },
      { id: "c2", title: "Чек-лист технической проверки для общепита", why: "Вытяжка, мощность, вода — до разговора об условиях.", trust: "hypothesis" },
    ] satisfies Item[],
    assignment: {
      title: "Поручение", create: "Создать поручение",
      text: "Найти сети пиццерий, изучить планы расширения, определить ответственных за развитие и установить первичный контакт",
      property: "Объект", propertyValue: "Moscova 20 · Moscova 9 (с 15.01.2027)", who: "Ответственный", whoValue: "Коммерческий отдел", due: "Срок",
      criteria: "Критерии выполнения", criteriaRows: ["3 сети в списке с планами расширения", "2 контакта с ответственными за развитие", "1 показ запланирован"],
      created: "Поручение создано (демо — нигде не сохраняется)", notCreated: "Поручения ещё нет — создайте его из этой рекомендации.",
      control: "Контроль выполнения", advance: "Следующий шаг (демо)",
      statuses: ["Поставлено", "Принято", "В работе", "На проверке", "Принято руководителем"],
      result: "Оценка результата", resultText: "Найдено 3 сети (демо), 2 контакта с ответственными, 1 показ запланирован. Финансовый результат — только после договора.",
      openTasks: "Открыть в «Задачах» → «Поручения»", openSearch: "Открыть «Активный поиск»", openHome: "На «Главную»",
    },
  },
  lang: { ro: "RO", ru: "RU", en: "EN" } satisfies Record<QueryLang, string>,
};

const RO: typeof RU = {
  content: {
    gaps: { title: "Căutări pe care site-ul nu le acoperă", lead: "Interogări cu interes pentru care site-ul nu are o pagină potrivită. Volumul este estimarea lunară a unui serviciu extern.", query: "Interogare", volume: "≈ pe lună", page: "Ce lipsește", lang: "Limba" },
    gapRows: [
      { id: "g1", query: "chirie spațiu comercial Rîșcani", lang: "ro", volume: 320, trust: "estimate", page: "Pagina sectorului: spații comerciale în Rîșcani" },
      { id: "g2", query: "аренда помещения под ресторан Кишинёв", lang: "ru", volume: 210, trust: "estimate", page: "Spații pentru alimentație publică: ce verificăm înainte de închiriere" },
      { id: "g3", query: "spațiu pentru pizzerie Chișinău", lang: "ro", volume: 140, trust: "estimate", page: "Același material în RO — cu verificarea tehnică a hotei" },
      { id: "g4", query: "commercial space for rent Chisinau", lang: "en", volume: 90, trust: "estimate", page: "Pagina în engleză «Închiriere în Chișinău»" },
      { id: "g5", query: "аренда первого этажа бульвар Москова", lang: "ru", volume: 70, trust: "estimate", page: "Moscova 9 · parterul din 15.01.2027" },
    ],
    pages: { title: "Pagini care lipsesc", lead: "Ce merită adăugat pe site pentru a acoperi aceste căutări." },
    pageRows: [
      { id: "p1", title: "Moscova 9 · parterul din 15.01.2027", why: "1 256,85 m² (preliminar) — interesul timpuriu poate fi colectat de acum.", trust: "fact", property: "Moscova 9" },
      { id: "p2", title: "Spații pentru alimentație publică: verificarea tehnică", why: "Explică faptul că un restaurant sau o pizzerie sunt posibile doar după verificarea hotei — fără promisiunea «se potrivește».", trust: "hypothesis" },
      { id: "p3", title: "Leasing in Chișinău (EN)", why: "Nu există pagini în engleză despre închiriere — căutările EN merg la agregatoare.", trust: "hypothesis" },
    ],
    materials: { title: "Materiale de perspectivă", lead: "Teme care răspund interesului în creștere." },
    materialRows: [
      { id: "m1", title: "7 întrebări tehnice despre un spațiu pentru pizzerie", why: "Interesul pentru alimentație publică crește; materialul răspunde înainte de apel.", trust: "hypothesis" },
      { id: "m2", title: "Rîșcani: împrejurimile și accesul la Moscova 20", why: "Căutări despre sector fără răspuns pe site.", trust: "hypothesis", property: "Moscova 20" },
      { id: "m3", title: "Cum are loc vizionarea unui spațiu MEGAPARC", why: "Răspunde la întrebări înainte de programare.", trust: "ai" },
    ],
    improve: { title: "Propuneri de îmbunătățire", lead: "Ce de corectat pe paginile existente." },
    improveRows: [
      { id: "i1", title: "Moscova 20: blocul «Hotă și alimentație publică»", why: "Un rând despre verificarea tehnică pentru format — fără promisiuni.", trust: "ai", property: "Moscova 20" },
      { id: "i2", title: "Titlurile paginilor proprietăților în RO și RU", why: "Titlurile nu conțin sectorul — căutarea «Rîșcani» nu le găsește.", trust: "ai" },
      { id: "i3", title: "Butonul «Solicitați o vizionare» mai sus pe telefon", why: "Ipoteză: mai multe cereri de pe mobil; se verifică în analiza site-ului.", trust: "hypothesis" },
    ],
    assistant: {
      title: "AI Content Assistant", lead: "Ciornă pe tema aleasă. Doar pentru aprobarea editorială — nu se publică nimic.",
      pick: "Tema", make: "Pregătiți ciorna", again: "Pregătiți din nou", send: "Trimiteți la aprobare", sent: "La aprobarea editorială",
      sentNote: "Ciorna așteaptă editorul. Publicarea — doar după aprobare, prin «Site».",
      draft: "Ciornă", outline: "Structura", empty: "Alegeți tema și pregătiți ciorna.",
      drafts: {
        m1: { title: "Spațiu pentru pizzerie: 7 întrebări tehnice înainte de închiriere", lead: "Înainte de a discuta condițiile, MEGAPARC verifică dacă spațiul poate susține formatul dumneavoastră.", outline: ["Hota și traseul ei — verificare de directorul tehnic", "Puterea electrică pentru cuptoare", "Apa și canalizarea", "Intrarea pentru clienți și pentru livrări", "Cerințele de securitate la incendiu", "Zgomotul și vecinii", "Ce facem după verificare"] },
        m2: { title: "Rîșcani: ce se află lângă Moscova 20", lead: "Bulevardul Moscova, prima linie, 625,7 m² — liber acum.", outline: ["Stațiile și accesul", "Cine locuiește și lucrează în apropiere", "Parcarea", "Cum vă programați la vizionare"] },
        m3: { title: "Cum are loc vizionarea unui spațiu", lead: "De la cerere până la decizie — pas cu pas.", outline: ["Cererea și apelul", "Ce să luați cu dumneavoastră", "Verificarea tehnică a formatului", "Oferta comercială"] },
      },
    },
    links: { plan: "Deschideți «Planul de conținut»", site: "Deschideți «Site»" },
  },
  actions: {
    chain: {
      title: "De la cererea din căutări până la contract", lead: "Caz demonstrativ: creșterea convențională a interesului pentru spații de restaurante și pizzerii. Un singur lanț — de la semnalul pieței până la rezultat.",
      done: "Parcurs", now: "Acum", next: "Urmează",
    },
    steps: [
      { id: "demand", title: "Cererea din căutări", value: "+38 % căutări «închiriere pentru restaurant / pizzerie» în 90 de zile", trust: "estimate" },
      { id: "segment", title: "Segment", value: "Alimentație publică: pizzerii și restaurante cu servire rapidă", trust: "hypothesis" },
      { id: "object", title: "Proprietate", value: "Moscova 20 · 625,7 m² acum; Moscova 9 · parterul din 15.01.2027, 1 256,85 m² (preliminar)", note: "Alimentație publică — doar după verificarea tehnică a hotei", trust: "fact" },
      { id: "strategy", title: "Strategie sau căutare activă", value: "Căutarea activă a rețelelor care se extind", trust: "ai" },
      { id: "assignment", title: "Însărcinare", value: "Găsirea rețelelor, studierea planurilor, contactul cu responsabilii", trust: "fact" },
      { id: "tenants", title: "Chiriași potențiali", value: "Rețeaua A · Rețeaua B · Rețeaua C (demo)", trust: "hypothesis" },
      { id: "leasing", title: "Active Leasing", value: "Primul contact → vizionare → ofertă comercială", trust: "forecast" },
      { id: "talks", title: "Negocieri", value: "Condițiile — după verificarea tehnică a formatului", trust: "forecast" },
      { id: "contract", title: "Contract", value: "Semnarea — decizia conducerii", trust: "forecast" },
      { id: "result", title: "Rezultat financiar", value: "Se calculează după contract: chiria contractată nu este încă venit încasat", trust: "forecast" },
    ],
    segments: { title: "Segmente de perspectivă", lead: "Unde crește interesul. Interesul din căutări nu este încă cerere de închiriere." },
    segmentRows: [
      { id: "s1", name: "Alimentație publică: pizzerii și restaurante", change: "+38 %", note: "Doar după verificarea hotei", trust: "estimate" },
      { id: "s2", name: "Cabinete medicale și de cosmetologie", change: "+12 %", note: "Necesită verificarea cerințelor sanitare", trust: "estimate" },
      { id: "s3", name: "Showroom-uri la prima linie", change: "+8 %", note: "Moscova 20: vitrine spre bulevard", trust: "estimate" },
    ],
    promo: { title: "Promovarea proprietăților", lead: "Ce de făcut ca proprietățile să fie văzute de cei care caută." },
    promoRows: [
      { id: "r1", title: "Moscova 20 — campanie pe căutările de alimentație publică", why: "Anunț cu mențiunea verificării tehnice; fără cuvântul «se potrivește».", trust: "ai", property: "Moscova 20" },
      { id: "r2", title: "Moscova 9 — lista interesului timpuriu", why: "Parterul din 15.01.2027: colectăm cererile din timp.", trust: "ai", property: "Moscova 9" },
    ],
    sales: { title: "Pentru departamentul comercial", lead: "Propuneri care devin o însărcinare." },
    salesRows: [
      { id: "c1", title: "Căutarea activă a rețelelor de alimentație publică", why: "Rețelele se extind mai des decât localurile unice — un contact aduce mai multe puncte.", trust: "ai" },
      { id: "c2", title: "Lista de verificare tehnică pentru alimentație publică", why: "Hota, puterea, apa — înainte de discuția despre condiții.", trust: "hypothesis" },
    ],
    assignment: {
      title: "Însărcinare", create: "Creați însărcinarea",
      text: "Identificați rețelele de pizzerii, studiați planurile lor de extindere, stabiliți persoanele responsabile de dezvoltare și inițiați primul contact.",
      property: "Proprietate", propertyValue: "Moscova 20 · Moscova 9 (din 15.01.2027)", who: "Responsabil", whoValue: "Departamentul comercial", due: "Termen",
      criteria: "Criterii de îndeplinire", criteriaRows: ["3 rețele în listă cu planuri de extindere", "2 contacte cu responsabilii de dezvoltare", "1 vizionare programată"],
      created: "Însărcinarea a fost creată (demo — nu se salvează nicăieri)", notCreated: "Nu există încă o însărcinare — creați-o din această recomandare.",
      control: "Controlul îndeplinirii", advance: "Pasul următor (demo)",
      statuses: ["Stabilită", "Acceptată", "În lucru", "La verificare", "Acceptată de conducere"],
      result: "Evaluarea rezultatului", resultText: "Găsite 3 rețele (demo), 2 contacte cu responsabilii, 1 vizionare programată. Rezultatul financiar — doar după contract.",
      openTasks: "Deschideți în «Sarcini» → «Însărcinări»", openSearch: "Deschideți «Căutare activă»", openHome: "La «Acasă»",
    },
  },
  lang: { ro: "RO", ru: "RU", en: "EN" },
};

/** the assignment in both interface languages — one record of «Задачи → Поручения» (RM 11.12.2026) */
export function intelAssignmentWords(): { title: { ro: string; ru: string }; text: { ro: string; ru: string }; criteria: { ro: string; ru: string }[] } {
  return {
    title: { ru: "ТЕСТ · Из Search Intelligence: сети пиццерий", ro: "TEST · Din Search Intelligence: lanțuri de pizzerii" },
    text: { ru: RU.actions.assignment.text, ro: RO.actions.assignment.text },
    criteria: RU.actions.assignment.criteriaRows.map((ru, i) => ({ ru, ro: RO.actions.assignment.criteriaRows[i] ?? ru })),
  };
}

export function useIntelActionsText(): typeof RU {
  return useDeskLang() === "ro" ? RO : RU;
}
