import { T } from "@/data/leasing-experience-model";
import type { Localized } from "@/lib/site-data";
import type { SpaceKey } from "@/data/moscova-9-leasing";

/**
 * MOSCOVA 9 · OBJECTION INTELLIGENCE (OWNER «DIRECTIVE R2» §5, 2026-12-03) — the fourteen questions tenants raise, answered for the
 * chosen space: a concrete solution where one exists, an honest limit where the property does not fit. Each answer can light up the
 * rooms it talks about on the plan and open the calculator that proves it. Facts only from src/data/moscova-9-leasing.ts and the
 * location research; no promise beyond what is confirmed (technical matters → the Technical Director and the Architect first).
 */
export type ObjectionKey = "expensive" | "storage" | "sales" | "openspace" | "fitout" | "walls" | "timing" | "unloading" | "tax" | "engineering" | "entrance" | "visibility" | "parking" | "viewing";
export type Objection = {
  key: ObjectionKey;
  q: Localized;
  /** answer per space; `all` when it does not depend on the space */
  a: Partial<Record<SpaceKey | "all", Localized>>;
  /** when the property honestly does not fit */
  limit?: Partial<Record<SpaceKey | "all", Localized>>;
  /** rooms to light up on the plan (keys of src/data/moscova-9-plan.ts) */
  rooms?: string[];
  /** the calculator tab that shows it */
  calc?: "cost" | "efficiency" | "turnover" | "forecast";
};

export const m9Objections: Objection[] = [
  {
    key: "expensive", q: T("E scump", "Дорого", "It is expensive"), calc: "efficiency",
    a: {
      a: T("Comparați nu chiria pe m², ci costul întregului spațiu care lucrează pentru formatul dumneavoastră. Cei 381 m² de încăperi de lucru ai Blocului A — cabinetele clinicii; descărcarea, secția și depozitul supermarketului — înlocuiesc suprafața pe care altfel ar trebui s-o închiriați separat. Chiria se poate diferenția pe categorii de spații.", "Сравнивайте не ставку за м², а стоимость всего пространства, которое работает на ваш формат. 381 м² рабочих помещений блока A — кабинеты клиники; разгрузка, цех и склад супермаркета — заменяют площадь, которую иначе пришлось бы арендовать отдельно. Ставку можно дифференцировать по категориям помещений.", "Compare not the rent per m² but the cost of the whole space working for your format. Block A's 381 m² of working rooms — a clinic's consulting rooms; a supermarket's unloading, production room and stock — replace space you would otherwise lease separately. The rent can be differentiated by space category."),
      b: T("Blocul B este 95 % sală comercială: aproape fiecare metru plătit lucrează pentru vânzare. Calculatorul arată costul metrului de sală comercială la chiria dumneavoastră.", "Блок B на 95 % — торговый зал: почти каждый оплаченный метр работает на продажу. Калькулятор покажет стоимость метра торгового зала при вашей ставке.", "Block B is 95 % sales floor: almost every paid metre works for sales. The calculator shows the cost per m² of sales hall at your rent."),
      floor: T("Pentru tot etajul chiria se poate stabili diferențiat: săli comerciale, depozitare, încăperi operaționale și tehnice — la chirii diferite.", "Для всего этажа ставку можно дифференцировать: торговые залы, склады, операционные и технические помещения — по разным ставкам.", "For the whole floor the rent can be differentiated: sales halls, storage, operational and technical rooms at different rates."),
    },
  },
  {
    key: "storage", q: T("Prea multe încăperi auxiliare", "Слишком много складских помещений", "Too much back-of-house"), calc: "efficiency", rooms: ["5", "33", "18", "21", "25", "11", "22", "26", "32", "35", "39"],
    a: {
      a: T("Cei 381 m² nu sunt doar depozite: descărcare 69 m², secție de producție 32 m², depozitare 70 m², cabinete și birouri 74 m², circulație 145 m². Pentru o clinică cabinetele aduc venit, pentru un supermarket — logistica și producția. Dacă formatului îi trebuie doar sală, uitați-vă la Blocul B.", "381 м² — не только склады: разгрузка 69 м², производственный цех 32 м², кладовые 70 м², кабинеты и офисы 74 м², коммуникации 145 м². Для клиники кабинеты приносят выручку, для супермаркета — логистика и производство. Если формату нужен только зал — смотрите блок B.", "The 381 m² are not just storage: unloading 69 m², a production room 32 m², storerooms 70 m², offices 74 m², circulation 145 m². For a clinic the rooms earn revenue, for a supermarket they carry logistics and production. If your format needs only a sales floor, look at Block B."),
      b: T("Blocul B aproape nu are încăperi auxiliare: o încăpere de depozitare de 16 m² și un tambur. Merită verificat dacă ajunge spațiu pentru stoc și personal.", "В блоке B служебных помещений почти нет: кладовая 16 м² и тамбур. Скорее стоит проверить, хватит ли места под склад и персонал.", "Block B has almost no back-of-house: a 16 m² storeroom and a vestibule. Check rather whether there is room for stock and staff."),
      floor: T("Pe tot etajul încăperile auxiliare sunt 401 m², aproape toate în partea stângă — un singur operator le folosește ca logistică și producție.", "На всём этаже служебных помещений 401 м², почти все — в левой части: один оператор использует их как логистику и производство.", "Across the whole floor there are 401 m² of back-of-house, almost all on the left — one operator uses them for logistics and production."),
    },
  },
  {
    key: "sales", q: T("Nu e destulă suprafață comercială", "Недостаточно торговой площади", "Not enough sales area"), calc: "efficiency", rooms: ["1A", "1B", "23", "27", "4"],
    a: {
      a: T("Sala comercială a Blocului A are 433 m² (53 %). Dacă aveți nevoie de o sală mai mare: tot etajul — 855 m² de săli comerciale, sau Blocul B — 421 m² comerciali din 442 m².", "Торговый зал блока A — 433 м² (53 %). Если нужен зал больше: весь этаж — 855 м² торговых залов, или блок B — 421 м² торговых из 442 м².", "Block A's sales hall is 433 m² (53 %). For a larger floor: the whole floor has 855 m² of sales halls, or Block B 421 m² of sales space out of 442 m²."),
      b: T("421 m² comerciali din 442 m² — 95 %. Pentru formate cu sală de peste 600 m² se potrivește tot etajul.", "421 м² торговых из 442 м² — 95 %. Для форматов с залом от 600 м² подойдёт весь этаж.", "421 m² of sales space out of 442 m² — 95 %. Formats needing over 600 m² of sales floor suit the whole floor."),
      floor: T("Tot etajul: 855 m² de săli comerciale de-a lungul unei fațade de cca 50 m.", "Весь этаж: 855 м² торговых залов вдоль фасада около 50 м.", "The whole floor: 855 m² of sales halls along about 50 m of frontage."),
    },
  },
  {
    key: "openspace", q: T("Nu se poate face open space", "Невозможно создать Open Space", "No open-plan space"), rooms: ["1A", "1B"],
    a: { all: T("Stâlpii rețelei de 6,40 m și pereții de rigidizare sunt structura clădirii — rămân. Rețeaua se integrează în amenajare: gondole între axe, insule în jurul stâlpilor, cabinete pe linia stâlpilor — vedeți test-fit-ul pe plan.", "Колонны сетки 6,40 м и стены-диафрагмы — несущая конструкция, они остаются. Сетка встраивается в планировку: гондолы между осями, острова вокруг колонн, кабинеты по линии колонн — смотрите test-fit на плане.", "The 6.40 m grid columns and the shear walls are the structure — they stay. The grid is built into the layout: gondolas between the axes, islands around the columns, rooms along the column lines — see the test-fit on the plan.") },
    limit: { all: T("Dacă formatul are nevoie de o deschidere fără stâlpi mai mare de 6,4 m, spațiul nu se potrivește.", "Если формату нужен пролёт без колонн больше 6,4 м — помещение не подходит.", "If the format needs a column-free span over 6.4 m, the space does not fit.") },
  },
  {
    key: "fitout", q: T("Amenajarea e scumpă", "Дорогой ремонт", "Fit-out is expensive"),
    a: {
      a: T("Încăperile existente pot fi folosite așa cum sunt: cabinetele, depozitele, secția și descărcarea sunt deja separate prin pereți — mai puține pereți noi pentru o clinică sau un supermarket. Volumul adaptării îl stabilim la verificarea tehnică; participarea părților se discută individual.", "Существующие помещения можно использовать как есть: кабинеты, кладовые, цех и разгрузка уже отделены стенами — меньше новых перегородок под клинику или супермаркет. Объём адаптации определяем на технической проверке; участие сторон обсуждается индивидуально.", "The existing rooms can be used as they are: offices, storerooms, the production room and the unloading are already walled — fewer new partitions for a clinic or a supermarket. The scope is set at the technical check; each side's contribution is agreed individually."),
      b: T("Sala deschisă cere mai ales finisaje și echipament; peretele pe axa 6 face parte din împărțirea etajului — modul de execuție se convine.", "Открытый зал требует в основном отделки и оборудования; перегородка по оси 6 — часть раздела этажа, порядок выполнения согласуется.", "The open floor needs mainly finishes and equipment; the partition on axis 6 is part of splitting the floor — how it is built is agreed."),
      floor: T("Un singur operator nu are nevoie de peretele pe axa 6; adaptarea se stabilește pe concept.", "Одному оператору перегородка по оси 6 не нужна; адаптация определяется под концепцию.", "A single operator needs no partition on axis 6; the fit-out is set by the concept."),
    },
  },
  {
    key: "walls", q: T("Pereți portanți", "Несущие стены", "Load-bearing walls"), rooms: ["33", "10", "16", "18", "21", "25", "26", "23", "27", "4"],
    a: { all: T("Pereții de rigidizare trec pe axele Д, 2, 5, 6, 8, 9 și despart sala de zona de serviciu. Folosiți-i ca limite firești ale zonelor: depozitare, cabinete, personal. Goluri noi în acești pereți nu se fac fără expertiză.", "Диафрагмы проходят по осям Д, 2, 5, 6, 8, 9 и отделяют зал от служебной зоны. Используйте их как естественные границы зон: склад, кабинеты, персонал. Новые проёмы в диафрагмах без экспертизы не делаются.", "The shear walls run on axes Д, 2, 5, 6, 8, 9 and separate the floor from the service zone. Use them as natural zone boundaries: storage, consulting rooms, staff. No new openings in them without an expert assessment.") },
  },
  {
    key: "timing", q: T("Termenul de deschidere", "Сроки открытия", "Opening timeline"), calc: "forecast",
    a: { all: T("Termenele de începere a închirierii le convenim pentru proiectul dumneavoastră. Planul, verificarea tehnică și un test-fit preliminar le facem din timp, ca amenajarea să înceapă imediat după predarea spațiului. Data predării se fixează în contract.", "Сроки начала аренды согласуем под ваш проект. План, техническую проверку и предварительный test-fit делаем заранее, чтобы адаптация началась сразу после передачи помещения. Дата передачи фиксируется в договоре.", "The lease start is agreed around your project. The plan, the technical check and a preliminary test-fit are done in advance, so the fit-out starts as soon as the space is handed over. The hand-over date is fixed in the lease.") },
  },
  {
    key: "unloading", q: T("Nu există descărcare proprie", "Нет собственной разгрузки", "No own unloading"), rooms: ["5", "39.1", "2", "37"],
    a: {
      a: T("Blocul A are descărcare proprie cu rampă (nr. 5, cota −0,600) și intrare de serviciu din curte.", "У блока A своя разгрузка с рампой (№ 5, отметка −0,600) и служебный вход со двора.", "Block A has its own unloading room with a ramp (no. 5, level −0.600) and a service entrance from the yard."),
      b: T("Blocul B nu are rampă. Livrările în loturi mici — prin tambur în afara programului sau pe scara din spate spre curte.", "У блока B нет рампы. Поставки небольшими партиями — через тамбур вне часов работы или по задней лестнице во двор.", "Block B has no ramp. Small consignments go through the vestibule out of hours or up the rear stair to the yard."),
      floor: T("Tot etajul are descărcarea cu rampă nr. 5 și intrarea de serviciu.", "У всего этажа — разгрузка с рампой № 5 и служебный вход.", "The whole floor has the unloading room with ramp no. 5 and the service entrance."),
    },
    limit: { b: T("Pentru livrări mari zilnice Blocul B nu se potrivește — vedeți Blocul A sau tot etajul.", "Для ежедневных крупных поставок блок B не подходит — смотрите блок A или весь этаж.", "For large daily deliveries Block B does not fit — see Block A or the whole floor.") },
  },
  {
    key: "tax", q: T("Impozite peste chiria de bază", "Налоги сверх базовой ставки", "Taxes on top of the base rent"), calc: "cost",
    a: { all: T("Proprietarul este persoană fizică. Chiriașul — persoană juridică reține impozitul la sursă (art. 90¹ alin. (3) din Codul fiscal; în redacția în vigoare — 12 %), de aceea chiria din contract = chiria de bază / (1 − cota impozitului). Calculatorul arată baza, impozitul, utilitățile și deservirea pe rânduri separate — fără costuri ascunse.", "Собственник — физическое лицо. Арендатор-юрлицо удерживает налог у источника (ст. 90¹ ч. (3) Налогового кодекса; в действующей редакции — 12 %), поэтому арендная плата по договору = базовая ставка / (1 − ставка налога). Калькулятор показывает базу, налог, коммунальные и обслуживание отдельными строками — без скрытых начислений.", "The owner is an individual. A legal-entity tenant withholds the tax at source (art. 90¹ (3) of the Fiscal Code; 12 % in the current wording), so the contract rent = base rent / (1 − the tax rate). The calculator shows the base, the tax, utilities and maintenance on separate lines — no hidden charges.") },
  },
  {
    key: "engineering", q: T("Cerințe inginerești", "Требования к инженерии", "Engineering requirements"), rooms: ["33", "30", "29"],
    a: { all: T("Puterea, ventilația, contorizarea pe blocuri și înălțimea se verifică pentru formatul dumneavoastră de directorul tehnic și arhitect — înainte de condițiile comerciale. Blocul A are o secție de panificație (parametrii ventilației se verifică). Nu promitem nimic înainte de verificare.", "Мощность, вентиляция, учёт по блокам и высота проверяются под ваш формат техническим директором и архитектором — до коммерческих условий. В блоке A есть цех выпечки (параметры вытяжки проверяются). До проверки ничего не обещаем.", "Power, ventilation, per-block metering and ceiling height are checked for your format by the Technical Director and the Architect — before the commercial terms. Block A has a bakery room (extraction parameters to be verified). Nothing is promised before the check.") },
  },
  {
    key: "entrance", q: T("Am nevoie de intrare separată", "Нужен отдельный вход", "I need a separate entrance"), rooms: ["2", "39.1", "37"],
    a: {
      a: T("Intrarea pentru clienți a Blocului A — dinspre bulevard, la capătul din stânga; cea de serviciu — din curte.", "Вход для покупателей блока A — с бульвара у левого торца; служебный — со двора.", "Block A's customer entrance is from the boulevard at the left end; the service entrance is from the yard."),
      b: T("Conform proiectului din 2020, Blocul B are tamburul lui spre bulevard, cu două uși; execuția reală o confirmăm la fața locului.", "По проекту 2020 г. у блока B свой тамбур с бульвара с двумя дверями; фактическое исполнение подтверждаем на месте.", "Per the 2020 design Block B has its own vestibule onto the boulevard with two doors; the built state is confirmed on site."),
      floor: T("Tot etajul are intrarea pentru clienți a Blocului A; a doua intrare (tamburul nr. 2, proiectul din 2020) o confirmăm la fața locului — de exemplu pentru două zone ale aceluiași operator.", "У всего этажа есть вход для покупателей блока A; второй вход (тамбур №\u00a02, проект 2020\u00a0г.) подтверждаем на\u00a0месте\u00a0— например, для двух зон одного оператора.", "The whole floor has Block A's customer entrance; the second one (vestibule no. 2, 2020 design) is confirmed on site — for example for two zones of one operator."),
    },
  },
  {
    key: "visibility", q: T("Vizibilitate insuficientă", "Недостаточная видимость", "Not visible enough"),
    a: {
      a: T("Cca 31 m de fațadă pe prima linie a bulevardului; firma — după un proiect comun de firme și cu autorizațiile necesare.", "Около 31 м фасада на первой линии бульвара; вывеска — по общему проекту вывесок и с необходимыми разрешениями.", "About 31 m of frontage directly on the boulevard; signage to a shared design and with the required permits."),
      b: T("Cca 19 m de fațadă proprie, cu tamburul la capătul din dreapta; firma — după proiectul comun.", "Около 19 м собственного фасада с тамбуром у правого торца; вывеска — по общему проекту.", "About 19 m of its own frontage with the vestibule at the right end; signage to the shared design."),
      floor: T("Cca 50 m de fațadă continuă pe prima linie a bulevardului.", "Около 50 м непрерывного фасада на первой линии бульвара.", "About 50 m of continuous frontage directly on the boulevard."),
    },
  },
  {
    key: "parking", q: T("Cerințe de parcare", "Требования к парковке", "Parking requirements"),
    a: { all: T("Parcare de-a lungul bulevardului, fără locuri rezervate. Stația «str. Miron Costin» e la cca 70 m: troleibuzul 10, autobuzele 19, 26, 28, 47, 48.", "Парковка вдоль бульвара, закреплённых мест нет. Остановка «str. Miron Costin» — около 70 м: троллейбус 10, автобусы 19, 26, 28, 47, 48.", "Parking along the boulevard, no reserved spaces. The «str. Miron Costin» stop is about 70 m away: trolleybus 10, buses 19, 26, 28, 47, 48.") },
    limit: { all: T("Dacă formatul are nevoie de parcare proprie, spațiul poate să nu se potrivească.", "Если формату нужна собственная парковка, помещение может не подойти.", "If the format needs its own parking, the space may not fit.") },
  },
  {
    key: "viewing", q: T("Vreau să văd spațiul înainte de decizie", "Хочу увидеть помещение до решения", "I want to see the space before deciding"),
    a: { all: T("Vizionarea exterioară — oricând; vizionarea spațiului o convenim cu dumneavoastră din timp. Planul 1:100, verificarea tehnică și test-fit-ul le pregătim înainte de vizionare.", "Внешний осмотр — в любое время; показ помещения согласуем с вами заранее. План 1:100, техническую проверку и test-fit подготовим ещё до показа.", "An exterior viewing — at any time; a viewing of the space is arranged with you in advance. The 1:100 plan, the technical check and the test-fit are ready before the viewing.") },
  },
];

export const objectionAnswer = (o: Objection, space: SpaceKey) => o.a[space] ?? o.a.all ?? null;
export const objectionLimit = (o: Objection, space: SpaceKey) => o.limit?.[space] ?? o.limit?.all ?? null;

/** Block A's working rooms read by five formats (OWNER R2 §2 — «show real scenarios of the other rooms»). Possible uses, checked for
 *  the concrete concept; areas from the explication. */
export const m9BohFormats = ["medical", "supermarket", "showroom", "brand", "service"] as const;
export const m9BohFormatLabel: Record<(typeof m9BohFormats)[number], Localized> = {
  medical: T("Clinică", "Клиника", "Clinic"),
  supermarket: T("Supermarket cu producție", "Супермаркет с производством", "Supermarket with production"),
  showroom: T("Showroom de mobilă", "Мебельный шоурум", "Furniture showroom"),
  brand: T("Producător cu magazin", "Производитель с магазином", "Manufacturer's store"),
  service: T("Centru de servicii", "Сервисный центр", "Service centre"),
};
export const m9BackOfHouse: { rooms: string; area: number; name: Localized; use: Record<(typeof m9BohFormats)[number], Localized> }[] = [
  {
    rooms: "5", area: 69.46, name: T("Descărcare cu rampă", "Разгрузка с рампой", "Unloading with ramp"),
    use: {
      medical: T("Depozitare consumabile, intrare tehnică", "Склад расходных материалов, техническая зона", "Consumables store, technical access"),
      supermarket: T("Recepția mărfii din curte", "Приёмка товара со двора", "Goods receiving from the yard"),
      showroom: T("Recepția și pregătirea mobilei", "Приёмка и подготовка мебели", "Receiving and preparing furniture"),
      brand: T("Recepția materiei prime, expediere", "Приёмка сырья, отгрузка", "Raw materials in, dispatch out"),
      service: T("Recepția și eliberarea coletelor", "Приём и выдача посылок", "Parcel intake and release"),
    },
  },
  {
    rooms: "33", area: 32.47, name: T("Secție de producție (panificație)", "Производственный цех (выпечка)", "Production room (bakery)"),
    use: {
      medical: T("Sală de proceduri sau recoltare probe", "Процедурный кабинет или забор анализов", "Procedure or sample-collection room"),
      supermarket: T("Panificație și culinărie proprie, la vedere", "Собственная выпечка и кулинария на виду", "Own bakery and deli, in view"),
      showroom: T("Atelier, mostre de materiale", "Мастерская, образцы материалов", "Workshop, material samples"),
      brand: T("Producție la vedere, degustare", "Производство на виду, дегустация", "Production in view, tasting"),
      service: T("Atelier de reparații", "Ремонтная мастерская", "Repair workshop"),
    },
  },
  {
    rooms: "18 · 21 · 25", area: 69.54, name: T("Depozitare", "Кладовые", "Storerooms"),
    use: {
      medical: T("Cabinete de diagnostic (nr. 21 — 40 m²)", "Диагностические кабинеты (№ 21 — 40 м²)", "Diagnostic rooms (no. 21 — 40 m²)"),
      supermarket: T("Frig, depozitare uscată", "Холод, сухой склад", "Chilled and dry storage"),
      showroom: T("Depozitare mostre și comenzi", "Склад образцов и заказов", "Samples and order stock"),
      brand: T("Depozitare produse finite", "Склад готовой продукции", "Finished-goods store"),
      service: T("Rafturi pentru colete", "Стеллажи посылок", "Parcel racking"),
    },
  },
  {
    rooms: "11 · 22 · 26 · 32 · 35 · 39", area: 74.26, name: T("Birouri și încăperi pentru personal", "Офисы и помещения персонала", "Offices and staff rooms"),
    use: {
      medical: T("Cabinete medicale", "Кабинеты врачей", "Consulting rooms"),
      supermarket: T("Personal, casă, administrație", "Персонал, касса, администрация", "Staff, cash office, management"),
      showroom: T("Sală de negocieri, studio de design", "Переговорная, дизайн-студия", "Meeting room, design studio"),
      brand: T("Birou, sală de degustare", "Офис, дегустационный зал", "Office, tasting room"),
      service: T("Consultanță, recepție", "Консультации, приём", "Consultations, front desk"),
    },
  },
];
