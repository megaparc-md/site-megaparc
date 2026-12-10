import { T } from "@/data/leasing-experience-model";
import type { Localized } from "@/lib/site-data";
import type { SpaceKey } from "@/data/moscova-9-leasing";

/**
 * MOSCOVA 9 · WHAT MATTERS FOR YOUR BUSINESS (OWNER «MOSCOVA 9 — PREMIUM EDITORIAL & COMMERCIAL REFINEMENT», 04.12.2026; built on
 * «DIRECTIVE R2» §5) — the fourteen topics a tenant weighs, in four groups, answered for the chosen configuration: a lead thesis (the
 * commercial argument), the feature of the space with its conditions, the honest limit where the property does not fit, and the next
 * action (the rooms on the plan, the calculation, the conversation). Facts only from src/data/moscova-9-leasing.ts and the location
 * research; no promise beyond what is confirmed (technical matters → the Technical Director and the Architect first).
 */
export type ObjectionKey = "expensive" | "storage" | "sales" | "openspace" | "fitout" | "walls" | "timing" | "unloading" | "tax" | "engineering" | "entrance" | "visibility" | "parking" | "viewing";
export type ObjectionGroup = "economy" | "space" | "access" | "launch";
export type ObjectionAnswer = { lead: Localized; text: Localized };
export type Objection = {
  key: ObjectionKey;
  group: ObjectionGroup;
  q: Localized;
  /** answer per space; `all` when it does not depend on the space */
  a: Partial<Record<SpaceKey | "all", ObjectionAnswer>>;
  /** when the property honestly does not fit */
  limit?: Partial<Record<SpaceKey | "all", Localized>>;
  /** rooms to light up on the plan (keys of src/data/moscova-9-plan.ts) */
  rooms?: string[];
  /** the calculator tab that shows it */
  calc?: "cost" | "efficiency" | "turnover" | "forecast";
};
export const objectionGroups: ObjectionGroup[] = ["economy", "space", "access", "launch"];
const A = (lead: Localized, text: Localized): ObjectionAnswer => ({ lead, text });

export const m9Objections: Objection[] = [
  /* ---- economy ---- */
  {
    key: "expensive", group: "economy", q: T("Economia închirierii", "Экономика аренды", "Lease economics"), calc: "efficiency",
    a: {
      a: A(T("Blocul A se plătește ca un spațiu de lucru gata făcut, nu ca o singură sală.", "Блок A оплачивается как готовое рабочее пространство, а не как один зал.", "Block A is paid for as a ready working space, not as a single hall."),
        T("Cei 381 m² de încăperi de lucru — cabinetele clinicii, descărcarea, secția și depozitul supermarketului — înlocuiesc suprafața pe care altfel ar trebui s-o închiriați separat. Chiria se poate diferenția pe categorii de spații; totalul — în oferta individuală.", "381 м² рабочих помещений — кабинеты клиники, разгрузка, цех и склад супермаркета — заменяют площадь, которую иначе пришлось бы арендовать отдельно. Ставку можно дифференцировать по категориям помещений; итог — в индивидуальном предложении.", "The 381 m² of working rooms — a clinic's consulting rooms, a supermarket's unloading, production room and stock — replace space you would otherwise lease separately. The rent can be differentiated by space category; the total is in the individual offer.")),
      b: A(T("În Blocul B aproape fiecare metru plătit lucrează pentru vânzare.", "В блоке B почти каждый оплаченный метр работает на продажу.", "In Block B almost every paid metre works for sales."),
        T("Cca 95 % din suprafață este sală comercială. Calculatorul arată costul metrului de sală comercială la chiria dumneavoastră; chiria — în oferta individuală.", "Около 95 % площади — торговый зал. Калькулятор покажет стоимость метра торгового зала при вашей ставке; ставка — в индивидуальном предложении.", "About 95 % of the area is sales floor. The calculator shows the cost per m² of sales hall at your rent; the rent is in the individual offer.")),
      floor: A(T("Pentru tot etajul chiria se poate construi pe categorii de spații.", "Для всего этажа ставку можно выстроить по категориям помещений.", "For the whole floor the rent can be built by space category."),
        T("Sălile comerciale, depozitele, spațiile operaționale și tehnice pot avea chirii diferite — costul reflectă funcția fiecărei părți a etajului. Totalul — în oferta individuală.", "Торговые залы, складские, операционные и технические помещения могут иметь разные ставки — стоимость отражает функцию каждой части этажа. Итог — в индивидуальном предложении.", "Sales halls, storage, operational and technical rooms can carry different rents — the cost follows the function of each part of the floor. The total is in the individual offer.")),
    },
  },
  {
    key: "tax", group: "economy", q: T("Structura plăților de chirie", "Структура арендных платежей", "Structure of lease payments"), calc: "cost",
    a: {
      all: A(T("Chiria este formată din părți transparente — fără costuri ascunse.", "Арендная плата состоит из прозрачных частей — без скрытых начислений.", "The rent is made of transparent parts — no hidden charges."),
        T("Proprietarul este persoană fizică; chiriașul — persoană juridică reține impozitul la sursă (art. 90¹ alin. (3) din Codul fiscal; în redacția în vigoare — 12 %), de aceea chiria din contract = chiria de bază / (1 − cota impozitului). Utilitățile — după consumul real, deservirea rețelelor — 15 % din costul lor. Calculatorul arată fiecare parte pe un rând separat.", "Собственник — физическое лицо; арендатор-юрлицо удерживает налог у источника (ст. 90¹ ч. (3) Налогового кодекса; в действующей редакции — 12 %), поэтому арендная плата по договору = базовая ставка / (1 − ставка налога). Коммунальные — по фактическому потреблению, обслуживание сетей — 15 % от их стоимости. Калькулятор показывает каждую часть отдельной строкой.", "The owner is an individual; a legal-entity tenant withholds the tax at source (art. 90¹ (3) of the Fiscal Code; 12 % in the current wording), so the contract rent = base rent / (1 − the tax rate). Utilities by actual consumption, network maintenance 15 % of their cost. The calculator shows each part on its own line.")),
    },
  },
  {
    key: "fitout", group: "economy", q: T("Investiții în adaptarea spațiului", "Инвестиции в адаптацию помещения", "Investment in fit-out"),
    a: {
      a: A(T("Pereții deja existenți ai Blocului A reduc volumul adaptării.", "Готовые перегородки блока A сокращают объём адаптации.", "Block A's existing walls reduce the fit-out."),
        T("Cabinetele, depozitele, secția și descărcarea sunt deja separate prin pereți — pentru o clinică sau un supermarket sunt necesare mai puține pereți noi. Volumul adaptării îl stabilim la verificarea tehnică; participarea părților se discută individual.", "Кабинеты, кладовые, цех и разгрузка уже отделены стенами — под клинику или супермаркет нужно меньше новых перегородок. Объём адаптации определяем на технической проверке; участие сторон обсуждается индивидуально.", "Consulting rooms, storerooms, the production room and unloading are already walled — a clinic or a supermarket needs fewer new partitions. The scope is set at the technical check; each party's share is discussed individually.")),
      b: A(T("Sala deschisă a Blocului B cere în primul rând finisaje și echipament.", "Открытый зал блока B требует прежде всего отделки и оборудования.", "Block B's open hall needs mainly finishes and equipment."),
        T("Peretele pe axa 6 face parte din împărțirea etajului, ordinea executării lui se convine. Volumul adaptării îl stabilim la verificarea tehnică.", "Перегородка по оси 6 — часть раздела этажа, порядок её выполнения согласуется. Объём адаптации определяем на технической проверке.", "The partition on axis 6 is part of the floor split; the order of its works is agreed. The scope is set at the technical check.")),
      floor: A(T("Unui singur operator peretele pe axa 6 nu-i este necesar.", "Одному оператору перегородка по оси 6 не нужна.", "A single operator needs no partition on axis 6."),
        T("Adaptarea se stabilește pentru concept; volumul lucrărilor și participarea părților se discută după verificarea tehnică.", "Адаптация определяется под концепцию; объём работ и участие сторон обсуждаются после технической проверки.", "The fit-out follows the concept; the scope and each party's share are discussed after the technical check.")),
    },
  },
  /* ---- space ---- */
  {
    key: "storage", group: "space", q: T("Utilizarea funcțională a suprafeței", "Функциональное использование площади", "Functional use of the area"),
    rooms: ["5", "33", "18", "21", "25", "11", "22", "26", "32", "35", "39"], calc: "efficiency",
    a: {
      a: A(T("381 m² de încăperi de lucru — baza operațională gata a formatului.", "381 м² рабочих помещений — готовая операционная база формата.", "381 m² of working rooms — the format's ready operational base."),
        T("Descărcare 69 m², secție de producție 32 m², depozite 70 m², cabinete și birouri 74 m², circulație 145 m². Pentru o clinică cabinetele aduc venit, pentru un supermarket — logistica și producția. Dacă formatul are nevoie mai ales de sală, se potrivește Blocul B.", "Разгрузка 69 м², производственный цех 32 м², кладовые 70 м², кабинеты и офисы 74 м², коммуникации 145 м². Для клиники кабинеты приносят выручку, для супермаркета — логистику и производство. Если формату нужен преимущественно зал, подходит блок B.", "Unloading 69 m², production room 32 m², storerooms 70 m², consulting rooms and offices 74 m², circulation 145 m². For a clinic the rooms earn revenue, for a supermarket they carry logistics and production. If the format needs mainly a hall, Block B fits.")),
      b: A(T("Blocul B este o sală aproape curată, cu un minim de încăperi de serviciu.", "Блок B — почти чистый торговый зал с минимумом служебных помещений.", "Block B is an almost clean sales floor with a minimum of back-of-house."),
        T("Un depozit de 16 m² și tamburul: stocul și personalul se planifică în sală sau cu livrări în loturi mici. Verificăm împreună cum își organizează formatul dumneavoastră depozitarea.", "Кладовая 16 м² и тамбур: запас и персонал планируются в зале или с поставками небольшими партиями. Проверяем вместе, как ваш формат организует хранение.", "A 16 m² storeroom and the vestibule: stock and staff are planned within the hall or with small consignments. We check together how your format organises its storage.")),
      floor: A(T("Încăperile de serviciu ale etajului sunt concentrate într-o singură zonă.", "Служебные помещения этажа сосредоточены в одной зоне.", "The floor's back-of-house sits in one zone."),
        T("Cei 401 m² de încăperi de serviciu se află în partea stângă a etajului: un operator le folosește ca logistică, producție și birou, iar sala de-a lungul bulevardului rămâne continuă.", "401 м² служебных помещений расположены в левой части этажа: один оператор использует их как логистику, производство и офис, а зал вдоль бульвара остаётся непрерывным.", "The 401 m² of back-of-house lie in the left part of the floor: one operator uses them as logistics, production and office, and the hall along the boulevard stays continuous.")),
    },
  },
  {
    key: "sales", group: "space", q: T("Organizarea spațiului comercial", "Организация торгового пространства", "Organising the sales floor"), rooms: ["1A", "1B", "23", "27", "4"], calc: "efficiency",
    a: {
      a: A(T("Sala Blocului A — 433 m² de-a lungul bulevardului.", "Зал блока A — 433 м² вдоль бульвара.", "Block A's hall — 433 m² along the boulevard."),
        T("Sala comercială ocupă 53 % din bloc, iar încăperile de lucru o susțin cu logistică. Pentru o sală mai mare se potrivesc tot etajul (855 m² de săli comerciale) sau Blocul B (421 m² din 442 m²).", "Торговый зал занимает 53 % площади блока, рабочие помещения поддерживают его логистикой. Если нужен зал больше, подходят весь этаж (855 м² торговых залов) или блок B (421 м² из 442 м²).", "The sales hall takes 53 % of the block, and the working rooms support it with logistics. For a larger hall the whole floor (855 m² of sales halls) or Block B (421 of 442 m²) fit.")),
      b: A(T("421 m² comerciali din 442 m² — 95 % din suprafață.", "421 м² торговых из 442 м² — 95 % площади.", "421 m² of sales floor out of 442 m² — 95 % of the area."),
        T("Sala cu fațadă proprie de cca 19 m se potrivește formatelor care lucrează cu clientul în sală. Pentru un format cu sală de peste 600 m² se potrivește tot etajul.", "Зал с собственным фасадом около 19 м подходит форматам, которые работают с покупателем в зале. Для формата с залом от 600 м² подходит весь этаж.", "The hall with its own frontage of about 19 m suits formats that serve customers on the floor. A format needing over 600 m² of hall fits the whole floor.")),
      floor: A(T("855 m² de săli comerciale de-a lungul unei fațade de cca 50 m.", "855 м² торговых залов вдоль фасада около 50 м.", "855 m² of sales halls along some 50 m of frontage."),
        T("O sală continuă de-a lungul bulevardului — pentru un format mare sau o ancoră cu operatori complementari.", "Непрерывный зал вдоль бульвара — для крупного формата или якоря с дополняющими операторами.", "A continuous hall along the boulevard — for a large format or an anchor with complementary operators.")),
    },
  },
  {
    key: "openspace", group: "space", q: T("Posibilități de amenajare", "Возможности планировки", "Layout possibilities"), rooms: ["1A", "1B"],
    a: {
      all: A(T("Rețeaua de stâlpi de 6,40 m este baza amenajării, nu un obstacol.", "Сетка колонн 6,40 м — основа планировки, а не препятствие.", "The 6.40 m column grid is the base of the layout, not an obstacle."),
        T("Stâlpii și pereții de rigidizare sunt structura clădirii și se păstrează. Rețeaua se integrează în amenajare: gondole între axe, insule în jurul stâlpilor, cabinete pe linia stâlpilor — vedeți test-fit-ul pe plan.", "Колонны и стены-диафрагмы — несущая конструкция и сохраняются. Сетка встраивается в планировку: стеллажи между осями, острова вокруг колонн, кабинеты по линии колонн — смотрите test-fit на плане.", "The columns and shear walls are the building's structure and stay. The grid is built into the layout: gondolas between the axes, islands around the columns, consulting rooms on the column line — see the test-fit on the plan.")),
    },
    limit: { all: T("Dacă formatul are nevoie de o deschidere fără stâlpi mai mare de 6,4 m, spațiul nu se potrivește.", "Если формату нужен пролёт без колонн больше 6,4 м, помещение не подходит.", "If the format needs a column-free span over 6.4 m, the space does not fit.") },
  },
  {
    key: "walls", group: "space", q: T("Particularități arhitecturale", "Архитектурные особенности", "Architectural features"), rooms: ["33", "10", "16", "18", "21", "25", "26", "23", "27", "4"],
    a: {
      all: A(T("Pereții de rigidizare dau limitele naturale ale zonelor funcționale.", "Стены-диафрагмы задают естественные границы функциональных зон.", "The shear walls set the natural borders of the functional zones."),
        T("Pereții trec pe axele Д, 2, 5, 6, 8, 9 și separă sala de zona de serviciu: pe ei se împart comod depozitul, cabinetele și încăperile pentru personal. Goluri noi în pereții de rigidizare nu se fac fără expertiză.", "Диафрагмы проходят по осям Д, 2, 5, 6, 8, 9 и отделяют зал от служебной зоны: по ним удобно разделить склад, кабинеты и помещения персонала. Новые проёмы в диафрагмах без экспертизы не выполняются.", "The shear walls run on axes Д, 2, 5, 6, 8, 9 and separate the hall from the service zone: they make natural borders for stock, consulting rooms and staff rooms. No new openings are made in them without an expert review.")),
    },
  },
  {
    key: "engineering", group: "space", q: T("Infrastructura inginerească", "Инженерная инфраструктура", "Engineering infrastructure"), rooms: ["33", "30", "29"],
    a: {
      a: A(T("Parametrii inginerești se confirmă pentru formatul dumneavoastră înainte de condițiile comerciale.", "Инженерные параметры подтверждаются под ваш формат до коммерческих условий.", "The engineering is confirmed for your format before the commercial terms."),
        T("Puterea, ventilația, contorizarea separată și înălțimea le verifică directorul tehnic și arhitectul MEGAPARC. Blocul A are secția de panificație de 32,47 m²; parametrii ventilației ei se verifică. Până la verificare nu promitem nimic.", "Мощность, вентиляцию, раздельный учёт и высоту проверяют технический директор и архитектор MEGAPARC. В блоке A есть цех выпечки 32,47 м², параметры его вытяжки проверяются. До проверки ничего не обещаем.", "Power, ventilation, separate metering and the height are checked by MEGAPARC's Technical Director and Architect. Block A has the 32.47 m² bakery room; its extraction is being checked. We promise nothing before the check.")),
      b: A(T("Parametrii inginerești se confirmă pentru formatul dumneavoastră înainte de condițiile comerciale.", "Инженерные параметры подтверждаются под ваш формат до коммерческих условий.", "The engineering is confirmed for your format before the commercial terms."),
        T("Puterea, ventilația sălii, contorizarea separată a Blocului B și înălțimea le verifică directorul tehnic și arhitectul MEGAPARC. Până la verificare nu promitem nimic.", "Мощность, вентиляцию зала, раздельный учёт блока B и высоту проверяют технический директор и архитектор MEGAPARC. До проверки ничего не обещаем.", "Power, the hall's ventilation, Block B's separate metering and the height are checked by MEGAPARC's Technical Director and Architect. We promise nothing before the check.")),
      floor: A(T("Parametrii inginerești se confirmă pentru formatul dumneavoastră înainte de condițiile comerciale.", "Инженерные параметры подтверждаются под ваш формат до коммерческих условий.", "The engineering is confirmed for your format before the commercial terms."),
        T("Puterea, ventilația și înălțimea pentru tot etajul le verifică directorul tehnic și arhitectul MEGAPARC. Etajul include secția de panificație de 32,47 m²; parametrii ventilației ei se verifică. Până la verificare nu promitem nimic.", "Мощность, вентиляцию и высоту для всего этажа проверяют технический директор и архитектор MEGAPARC. На этаже есть цех выпечки 32,47 м², параметры его вытяжки проверяются. До проверки ничего не обещаем.", "Power, ventilation and the height for the whole floor are checked by MEGAPARC's Technical Director and Architect. The floor includes the 32.47 m² bakery room; its extraction is being checked. We promise nothing before the check.")),
    },
  },
  /* ---- access & brand ---- */
  {
    key: "unloading", group: "access", q: T("Organizarea logisticii", "Организация логистики", "Logistics"), rooms: ["5", "39.1", "2", "37"],
    a: {
      a: A(T("Blocul A are descărcare proprie cu rampă și intrare de serviciu din curte.", "У блока A своя разгрузка с рампой и служебный вход со двора.", "Block A has its own unloading ramp and a service entrance from the yard."),
        T("Încăperea de descărcare nr. 5, la cota −0,600: marfa vine din curte și nu trece prin sala comercială.", "Разгрузочная № 5 на отметке −0,600: товар поступает со двора и не проходит через торговый зал.", "Unloading room no. 5 at −0.600: goods arrive from the yard and never cross the sales floor.")),
      b: A(T("Livrările în Blocul B — în loturi mici.", "Поставки в блок B — небольшими партиями.", "Deliveries to Block B — in small consignments."),
        T("Blocul B nu are rampă proprie: marfa intră prin tambur în afara orelor de lucru sau pe scara din spate, din curte.", "Собственной рампы у блока B нет: товар поступает через тамбур вне часов работы или по задней лестнице со двора.", "Block B has no ramp of its own: goods come in through the vestibule outside opening hours or by the rear stair from the yard.")),
      floor: A(T("Tot etajul este deservit de descărcarea cu rampă și intrarea de serviciu.", "Весь этаж обслуживается разгрузкой с рампой и служебным входом.", "The whole floor is served by the unloading ramp and the service entrance."),
        T("Descărcarea nr. 5 și intrarea de serviciu din curte lucrează pentru tot etajul; sala de-a lungul bulevardului rămâne liberă de logistică.", "Разгрузочная № 5 и служебный вход со двора работают на весь этаж; торговый зал вдоль бульвара свободен от логистики.", "Unloading room no. 5 and the service entrance from the yard work for the whole floor; the hall along the boulevard stays free of logistics.")),
    },
    limit: { b: T("Pentru livrări mari zilnice Blocul B nu se potrivește — vedeți Blocul A sau tot etajul.", "Для ежедневных крупных поставок блок B не подходит — смотрите блок A или весь этаж.", "Block B does not suit large daily deliveries — see Block A or the whole floor.") },
  },
  {
    key: "entrance", group: "access", q: T("Grupul de intrare", "Входная группа", "Entrances"), rooms: ["2", "39.1", "37"],
    a: {
      a: A(T("Intrarea pentru clienți a Blocului A — dinspre bulevard.", "Вход для покупателей блока A — с бульвара.", "Block A's customer entrance is from the boulevard."),
        T("Intrarea este la capătul stâng al fațadei; intrarea de serviciu — din curte.", "Вход у левого торца фасада; служебный вход — со двора.", "The entrance is at the left end of the frontage; the service entrance is from the yard.")),
      b: A(T("Tamburul propriu dinspre bulevard — conform proiectului din 2020.", "Свой тамбур с бульвара — по проекту 2020 г.", "Its own vestibule from the boulevard — per the 2020 design."),
        T("Conform proiectului, Blocul B are un tambur propriu cu două uși; execuția reală o confirmăm la fața locului înainte de oferta comercială.", "По проекту у блока B собственный тамбур с двумя дверями; фактическое исполнение подтверждаем на месте до коммерческого предложения.", "Per the design Block B has its own vestibule with two doors; the built state is confirmed on site before the commercial offer.")),
      floor: A(T("Tot etajul — intrare pentru clienți dinspre bulevard și intrare de serviciu din curte.", "Весь этаж — вход для покупателей с бульвара и служебный вход со двора.", "The whole floor — a customer entrance from the boulevard and a service entrance from the yard."),
        T("A doua intrare (tamburul nr. 2, proiectul din 2020) o confirmăm la fața locului — de exemplu, pentru două zone ale aceluiași operator.", "Второй вход (тамбур № 2, проект 2020 г.) подтверждаем на месте — например, для двух зон одного оператора.", "The second entrance (vestibule no. 2, 2020 design) is confirmed on site — for example, for two zones of one operator.")),
    },
  },
  {
    key: "visibility", group: "access", q: T("Vizibilitate și prezența brandului", "Видимость и присутствие бренда", "Visibility and brand presence"),
    a: {
      a: A(T("Cca 31 m de fațadă pe prima linie a bulevardului.", "Около 31 м фасада на первой линии бульвара.", "About 31 m of frontage directly on the boulevard."),
        T("Vitrinele și firma se văd din trafic; firma — după proiectul comun de firme și cu autorizațiile necesare.", "Витрины и вывеска видны из потока; вывеска — по общему проекту вывесок и с необходимыми разрешениями.", "Windows and the sign are visible from the traffic; the sign follows the shared signage design, with the required permits.")),
      b: A(T("Cca 19 m de fațadă proprie.", "Около 19 м собственного фасада.", "About 19 m of its own frontage."),
        T("Vitrină proprie și tambur la capătul drept; firma — după proiectul comun de firme și cu autorizațiile necesare.", "Собственная витрина и тамбур у правого торца; вывеска — по общему проекту вывесок и с необходимыми разрешениями.", "Its own window and the vestibule at the right end; the sign follows the shared signage design, with the required permits.")),
      floor: A(T("Cca 50 m de fațadă continuă spre bulevard.", "Около 50 м непрерывного фасада на бульвар.", "About 50 m of continuous frontage on the boulevard."),
        T("O singură firmă și o singură vitrină pe toată lungimea fațadei — după un proiect convenit și cu autorizațiile necesare.", "Одна вывеска и одна витрина на всю длину фасада — по согласованному проекту и с необходимыми разрешениями.", "One sign and one window along the whole frontage — to an agreed design, with the required permits.")),
    },
  },
  {
    key: "parking", group: "access", q: T("Parcare și transport", "Парковка и транспорт", "Parking and transport"),
    a: {
      all: A(T("Parcare de-a lungul bulevardului și stația la 70 m.", "Парковка вдоль бульвара и остановка в 70 м.", "Parking along the boulevard and a stop 70 m away."),
        T("Locuri dedicate nu există. Stația «str. Miron Costin» — la cca 70 m: troleibuzul 10, autobuzele 19, 26, 28, 47, 48.", "Закреплённых мест нет. Остановка «str. Miron Costin» — около 70 м: троллейбус 10, автобусы 19, 26, 28, 47, 48.", "There are no dedicated spaces. The «str. Miron Costin» stop is about 70 m away: trolleybus 10, buses 19, 26, 28, 47, 48.")),
    },
    limit: { all: T("Dacă formatul are nevoie de parcare proprie, spațiul poate să nu se potrivească.", "Если формату нужна собственная парковка, помещение может не подойти.", "If the format needs its own parking, the space may not fit.") },
  },
  /* ---- launch ---- */
  {
    key: "timing", group: "launch", q: T("Termene și lansare", "Сроки и запуск", "Timing and launch"), calc: "forecast",
    a: {
      all: A(T("Termenele de începere a închirierii le convenim pentru proiectul dumneavoastră.", "Сроки начала аренды согласуем под ваш проект.", "The lease start is agreed around your project."),
        T("Planul, verificarea tehnică și un test-fit preliminar le facem din timp, ca amenajarea să înceapă imediat după predarea spațiului. Data predării se fixează în contract.", "План, техническую проверку и предварительный test-fit делаем заранее, чтобы адаптация началась сразу после передачи помещения. Дата передачи фиксируется в договоре.", "The plan, the technical check and a preliminary test-fit are done in advance, so the fit-out starts as soon as the space is handed over. The hand-over date is fixed in the lease.")),
    },
  },
  {
    key: "viewing", group: "launch", q: T("Vizionarea spațiului", "Показ помещения", "Viewing the space"),
    a: {
      all: A(T("Vă arătăm spațiul și pregătim materialele pentru formatul dumneavoastră.", "Покажем помещение и подготовим материалы под ваш формат.", "We show you the space and prepare the materials for your format."),
        T("Vizionarea exterioară — oricând; vizionarea spațiului o convenim cu dumneavoastră din timp. Planul 1:100, verificarea tehnică și test-fit-ul le pregătim înainte de vizionare.", "Внешний осмотр — в любое время; показ помещения согласуем с вами заранее. План 1:100, техническую проверку и test-fit подготовим ещё до показа.", "An exterior viewing at any time; a viewing of the space is arranged with you in advance. The 1:100 plan, the technical check and the test-fit are ready before the viewing.")),
    },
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
