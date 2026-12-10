import { commercialCopy, ratesLine } from "@/data/moscova-20-commercial";
import { T, type Evidence, type LeasingExperience, type Photo, type PlanZone, type Pt } from "@/data/leasing-experience-model";
import { consultCopy, producerFormat } from "@/data/producer-retail";
import { liveCmsFields, overlayLeasingExperience } from "@/content/cms-overlay";
import { publicAsset } from "@/lib/site-data";

/**
 * MOSCOVA 20 · M20-01 — content of the leasing page (OWNER "GOLD STANDARD",
 * 2026-11-06, recomposed by "COMPACT PREMIUM LEASING EXPERIENCE · CONVERSION TO
 * VIEWING", 2026-11-06). Status, dates, marketed / useful area and the level
 * breakdown are NOT here: they live in the unit record
 * (src/data/leasing-inventory.ts → moscova-20-corner), the single source; a
 * "{area}" token in a text is replaced by the marketed area of that record.
 *
 * Sources (internal, never shown):
 *   OWNER — the mandates of 2026-11-06 (confirmed data, public location wording,
 *           confirmed / to-confirm split; the compact brief's capital-base lists)
 *   DOC   — Moscova_20_Commercial_Offer_RU.pdf (access, logistics, finish);
 *           Certificat contabil rețele exterioare (30.09.2026); the architectural
 *           plans Plan_0.000 (Anexa 2) and Plan_-2.950 / -3.300 (Anexa 1),
 *           project 15/19 SA, Variant 1, arch. A. Novicov, 06.21 — room schedule
 *           and geometry of the plan scheme
 *   PHOTO — the twelve OWNER photographs of 16.10.2026 + the portfolio aerial
 *   HIST  — the historical Rîșcani market study (background only)
 * The commercial offer's rate and its 50 kVA figure are NOT used.
 */

const OWNER = "OWNER mandate 2026-11-06";
const COMPACT = "OWNER compact brief 2026-11-06";
const PHOTO = "OWNER photographs 16.10.2026 — current condition";
// OWNER «MOSCOVA 20 — OWNER PHOTOGRAPHY REPLACEMENT» (2026-11-11): eight final processed interior frames supplied by the OWNER
// (OWNER_APPROVED_PROCESSED · FINAL), used exactly as supplied — no grading, retouching, crop or generative step
// (scripts/moscova-20-owner-interiors.mjs). They replace the 16.10.2026 interior frames in every public placement.
const PHOTO_FINAL = "OWNER-approved processed interior set 2026-11-11 — OWNER_APPROVED_PROCESSED · FINAL, used as supplied";
const NET = "Certificat contabil — rețele tehnico-edilitare exterioare, 30.09.2026";
const PLANS = "Plan_0.000 (Anexa 2) and Plan_-2.950 / -3.300 (Anexa 1), Moscova 20 Variant 1, project 15/19 SA, arch. A. Novicov, 06.21 — OWNER files";
// OWNER «MOSCOVA 20 — OWNER TECHNICAL DATA UPDATE» (2026-11-10): heating, HVAC per level, sanitary rooms, 4 exits, 15 parking spaces (OWNER FACT OVERRIDE 2026-11-11: 11),
// loading from both sides, lighting connection points, illuminated signage by a separate design
const TECH = "OWNER technical data update 2026-11-10";
// OWNER «FINAL TECHNICAL CORRECTIONS» (2026-11-10): heating = Termoelectrica · security = Justar · sanitary = 3 toilets + a separate cleaning-inventory room
const TECH_FINAL = "OWNER final technical corrections 2026-11-10";
const READINESS = "OWNER readiness block correction 2026-11-10 — concept-dependent fit-out items";
const SCENARIO = "Possible organisation — generic zones on a real photograph (OWNER final viewing pass 2026-11-06); never a tenant layout";
const fact = (text: ReturnType<typeof T>, evidence: Evidence, source: string) => ({ text, evidence, source });

const dir = "/assets/leasing/moscova-20";
const photo = (id: string, width: number, height: number, alt: ReturnType<typeof T>, extra: Partial<Photo> = {}): Photo => ({
  id,
  src: publicAsset(`${dir}/${id}.webp`),
  small: publicAsset(`${dir}/${id}-sm.webp`),
  width,
  height,
  alt,
  evidence: "OWNER_CONFIRMED",
  source: PHOTO,
  ...extra,
});

const photos: Record<string, Photo> = {
  // the hero crops of the facade frame: crop only — the neighbouring building's lettering is outside both boxes
  facadeWide: photo("m20-facade-wide", 1278, 709, T("Moscova 20: vitrina continuă, terasa cu scări și rampă, trotuarul bulevardului", "Moscova 20: сплошное остекление, терраса с лестницей и пандусом, тротуар бульвара", "Moscova 20: continuous glazing, the terrace with steps and a ramp, the boulevard pavement"), { position: "50% 42%" }),
  facadePhone: photo("m20-facade-phone", 945, 709, T("Moscova 20: intrarea cu scări și rampă și vitrina", "Moscova 20: вход с лестницей и пандусом, витрина", "Moscova 20: the entrance with steps and a ramp, the shop window"), { position: "50% 55%" }),
  frontage: photo("m20-frontage", 1278, 959, T("Moscova 20 de sus: fațada vitrată, intrarea cu scări și rampă, trotuarul și bulevardul", "Moscova 20 сверху: остеклённый фасад, вход с лестницей и пандусом, тротуар и бульвар", "Moscova 20 from above: the glazed frontage, the entrance with steps and ramp, the pavement and the boulevard")),
  context: photo("m20-context", 1278, 959, T("Bulevardul Moscova, blocurile de locuit și clădirea de pe prima linie", "Бульвар Москова, жилой массив и объект на первой линии", "Moscova Boulevard, the housing blocks and the property directly on the boulevard")),
  entrance: photo("m20-entrance", 1600, 1066, T("Intrarea: scări, rampă și ușa de sticlă", "Вход: лестница, пандус и стеклянная дверь", "The entrance: steps, ramp and the glass door")),
  // OWNER «MOSCOVA 20 — MAIN LEASING IMAGE» (2026-11-10): the OWNER-approved processed photograph of the same entrance («Chirie» sign removed) — the primary exterior frame
  entranceProcessed: photo("m20-entrance-processed", 1600, 900, T("Intrarea Moscova 20: vitrina, ușa de sticlă, scările și rampa de acces", "Вход Moscova 20: витрина, стеклянная дверь, лестница и пандус", "The Moscova 20 entrance: the shop window, the glass door, the steps and the access ramp"), { position: "18% 62%", source: "OWNER-approved processed photograph 2026-11-10 (the m20-entrance frame retouched: «Chirie» sign removed)" }),
  groundHall: photo("m20-ground-hall", 1600, 1066, T("Parterul astăzi: gresie, pereți vopsiți, calorifere, climatizare tip casetă, trasee de ventilație", "Первый этаж сегодня: плитка, окрашенные стены, радиаторы, кассетный кондиционер, трассы вентиляции", "The ground floor today: tiles, painted walls, radiators, cassette air-conditioning, ventilation ducts")),
  groundGlazing: photo("m20-ground-glazing", 1600, 1066, T("Parterul de-a lungul vitrinei: calorifere sub geam și golul scării spre nivelul inferior", "Первый этаж вдоль витрины: радиаторы под остеклением и проём лестницы на нижний уровень", "The ground floor along the glazing: radiators under the windows and the stair opening to the lower ground floor")),
  stairs: photo("m20-stairs", 1600, 1066, T("Scara interioară dintre parter și nivelul inferior", "Внутренняя лестница между 1-м этажом и нижним уровнем", "The internal staircase between the ground floor and the lower ground floor")),
  lowerHall: photo("m20-lower-hall", 1600, 1066, T("Nivelul inferior: o sală lungă cu pardoseală finisată și climatizare", "Нижний уровень: длинный зал с готовым полом и кондиционированием", "The lower ground floor: a long hall with a finished floor and air conditioning")),
  lowerFinish: photo("m20-lower-finish", 1600, 1066, T("Nivelul inferior: pardoseala finisată, scara, calorifere, indicatoare de ieșire", "Нижний уровень: готовый пол, лестница, радиаторы, указатели выходов", "The lower ground floor: finished floor, staircase, radiators, exit signs")),
  lowerService: photo("m20-lower-service", 1600, 1066, T("Nivelul inferior: sala cu stâlpi și zonele de serviciu", "Нижний уровень: зал с колоннами и служебные зоны", "The lower ground floor: the hall with columns and the service areas")),
  engineering: photo("m20-engineering", 1600, 1066, T("Trasee de ventilație, indicator de ieșire și scara la nivelul inferior", "Трассы вентиляции, указатель выхода и лестница на нижнем уровне", "Ventilation ducts, an exit sign and the staircase on the lower ground floor")),
  lowerStairs: photo("m20-lower-stairs", 1600, 1066, T("Nivelul inferior gol, pregătit pentru conceptul chiriașului", "Свободный нижний уровень, готовый к концепции арендатора", "The empty lower ground floor, ready for the tenant's concept")),
  approach: photo("m20-approach", 1278, 959, T("Cum se ajunge: trotuarul, scările și rampa spre intrare", "Как подойти: тротуар, лестница и пандус к входу", "How you arrive: the pavement, the steps and the ramp to the entrance")),
  // OWNER photography replacement 2026-11-11 — the eight OWNER-approved processed interior frames (1536 × 1024, as supplied)
  intLowerWide: photo("m20-int-lower-wide", 1536, 1024, T("Nivelul inferior Moscova 20: sala deschisă, scara spre parter și ieșirea marcată", "Нижний уровень Moscova 20: открытый зал, лестница на первый этаж и обозначенный выход", "Moscova 20 lower ground floor: the open hall, the stair to the ground floor and the marked exit"), { source: PHOTO_FINAL }),
  intLowerDepth: photo("m20-int-lower-depth", 1536, 1024, T("Nivelul inferior Moscova 20: perspectivă lungă, trasee de ventilație, unitate split și calorifere", "Нижний уровень Moscova 20: длинная перспектива, воздуховоды, сплит-система и радиаторы", "Moscova 20 lower ground floor: the long perspective, ducts, a split unit and radiators"), { source: PHOTO_FINAL }),
  intLowerStairHall: photo("m20-int-lower-stair-hall", 1536, 1024, T("Nivelul inferior Moscova 20: scara pe peretele placat și sala deschisă", "Нижний уровень Moscova 20: лестница у облицованной стены и открытый зал", "Moscova 20 lower ground floor: the staircase on the tiled wall and the open hall"), { source: PHOTO_FINAL }),
  intLowerColumns: photo("m20-int-lower-columns", 1536, 1024, T("Nivelul inferior Moscova 20: sala lungă cu stâlpi, scara în fundal", "Нижний уровень Moscova 20: длинный зал с колоннами, лестница в глубине", "Moscova 20 lower ground floor: the long hall with columns, the stair at the back"), { source: PHOTO_FINAL }),
  intLowerExit: photo("m20-int-lower-exit", 1536, 1024, T("Nivelul inferior Moscova 20: trasee de ventilație, calorifere, scara și indicatorul de ieșire", "Нижний уровень Moscova 20: воздуховоды, радиаторы, лестница и указатель выхода", "Moscova 20 lower ground floor: ducts, radiators, the stair and the exit sign"), { source: PHOTO_FINAL }),
  intStairDetail: photo("m20-int-stair-detail", 1536, 1024, T("Scara dintre nivelurile spațiului comercial Moscova 20", "Лестница между уровнями коммерческого помещения Moscova 20", "The staircase between the levels of the Moscova 20 commercial premises"), { source: PHOTO_FINAL }),
  intGroundHall: photo("m20-int-ground-hall", 1536, 1024, T("Parterul Moscova 20: sala deschisă, unitate de climatizare tip casetă și trasee de ventilație, vitrina în capăt", "Первый этаж Moscova 20: открытый зал, кассетный кондиционер и воздуховоды, остекление в торце", "Moscova 20 ground floor: the open hall, a cassette air-conditioning unit and ducts, the glazing at the end"), { source: PHOTO_FINAL }),
  intGroundGlazing: photo("m20-int-ground-glazing", 1536, 1024, T("Parterul Moscova 20: vitrina spre bulevard, golul scării cu balustradă, trasee de ventilație", "Первый этаж Moscova 20: витрина к бульвару, проём лестницы с ограждением, воздуховоды", "Moscova 20 ground floor: the glazing to the boulevard, the stair opening with its railing, ducts"), { source: PHOTO_FINAL }),
  // OWNER plan replacement pass 2026-11-09: crops of the OWNER PDFs (rotated to reading orientation, 2.4 px / pt;
  // geometry unchanged) — Plan_0.000_Moscova_20_Variant_1 (1).pdf and Plan_-2.950_-3.300_Moscova_20_Variant_1.pdf
  planGround: photo("m20-plan-ground", 3199, 3005, T("Planul parterului, cota +0,000, scara 1:100 — anexa nr. 2 la contractul de locațiune", "План 1-го этажа, отметка +0,000, М 1:100 — приложение № 2 к договору аренды", "Ground floor plan, level +0.000, scale 1:100 — annex no. 2 to the lease agreement"), { smallWidth: 1400, evidence: "DOCUMENT_CONFIRMED", source: PLANS }),
  planLower: photo("m20-plan-lower", 2647, 1735, T("Planul nivelului inferior, cotele −2,950 / −3,300, scara 1:100 — anexa nr. 1 la contractul de locațiune", "План нижнего уровня, отметки −2,950 / −3,300, М 1:100 — приложение № 1 к договору аренды", "Lower ground floor plan, levels −2.950 / −3.300, scale 1:100 — annex no. 1 to the lease agreement"), { smallWidth: 1400, evidence: "DOCUMENT_CONFIRMED", source: PLANS }),
};

/* ------------------------------------------------------------------ */
/* Plan scheme — traced from the architectural plans (mm, axis 1 / A/1)  */
/* ------------------------------------------------------------------ */

const rect = (x1: number, y1: number, x2: number, y2: number): Pt[] => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const zone = (key: string, no: string | null, kind: PlanZone["kind"], label: ReturnType<typeof T>, area: number | null, shape: Pt[], at?: Pt): PlanZone => ({ key, no, kind, label, area, shape, evidence: "DOCUMENT_CONFIRMED", ...(at ? { at } : {}) });
// the two stair cores sit in the same place on both levels
const stairWest: Pt[] = [[12650, 6000], [14600, 6000], [14600, 8700], [17900, 8700], [17900, 10600], [12650, 10600]];
const stairEast = rect(29900, 5900, 31300, 10500);
const stairLabel = T("Scară între niveluri", "Лестница между уровнями", "Stair between the levels");
const grid = (rows: number[], cols: number[]) => rows.flatMap((y) => cols.map((x) => [x, y] as Pt));

/** the dataset as typed here — the Desk editor starts from it; the site reads `moscova20Experience` below */
export const moscova20ExperienceBase: LeasingExperience = {
  unitId: "moscova-20-corner",
  project: "moscova-20",
  address: T("Bd. Moscova 20", "бул. Москова, 20", "20 Moscova Blvd"),
  photos,
  // the master configuration of the leasing template (OWNER «LEASING TEMPLATE LOCK», 2026-11-10): the decision zone is the full calculator
  decision: {
    kind: "economics",
    teaser: {
      title: T("De câți clienți pe zi are nevoie afacerea dumneavoastră?", "Сколько клиентов в день нужно вашему бизнесу?", "How many customers a day does your business need?"),
      text: T("Verificați-vă modelul înainte de a decide asupra locației.", "Проверьте свою модель, прежде чем принимать решение о локации.", "Check your model before you decide on the location."),
    },
  },

  hero: {
    // OWNER «MOSCOVA 20 — REPLACE PRIMARY HERO PHOTO» (2026-11-10): the OWNER-approved processed exterior (entrance, glazing, stairs,
    // ramp, no «Chirie» sign) is the primary hero image — the same image as the Leasing cover; focal 18 % 62 % keeps the door and the ramp
    // (the interior hall stays in the gallery). The R3.1 rejection concerned the elevated facade frames, not this ground-level entrance.
    photo: "entranceProcessed",
    phonePhoto: "entranceProcessed",
    title: T("Spațiu pentru următorul pas al afacerii dumneavoastră.", "Пространство для следующего шага вашего бизнеса.", "Space for your business's next step."),
    place: T("Chișinău · Rîșcani", "Кишинэу · Рышкань", "Chișinău · Rîșcani"),
    offer: T("propuși spre închiriere", "предлагается в аренду", "offered for lease"),
    // OWNER copy correction 2026-11-10 (capex / tenant investment): replaces «Капитальная база уже готова.» — the core capital works are done,
    // the tenant invests primarily in adapting the space to its format (never zero investment, never fit-out included)
    // OWNER «PREMIUM CONTENT AND INTERACTION PASS» §5 (2026-11-11): an editorial message block — the key thought on the first line, the explanation
    // on the second (the hero renders the two lines with two weights); the approved meaning is unchanged, never zero investment or a complete fit-out
    support: T("Baza pentru afacerea dumneavoastră este deja pregătită.\nInvestiția chiriașului este necesară în primul rând pentru adaptarea spațiului la propriul format.", "Основа для вашего бизнеса уже создана.\nИнвестиции арендатора нужны прежде всего для адаптации помещения под собственный формат.", "The foundation for your business is already in\u00a0place.\nThe tenant’s investment goes primarily into adapting the premises to its own format."),
  },

  reasons: {
    label: T("Trei motive pentru o vizionare", "Три причины для просмотра", "Three reasons for a viewing"),
    items: [
      { key: "location", no: "01", label: T("Locație", "Локация", "Location"), text: T("Context urban activ.", "Активный городской контекст.", "An active city setting.") },
      { key: "base", no: "02", label: T("Lucrări de bază", "Базовые работы", "Core works"), text: T("Lucrările capitale de bază sunt în mare parte realizate.", "Базовые капитальные работы в основном выполнены.", "The core capital works are largely complete.") },
      { key: "flex", no: "03", label: T("Flexibilitate", "Гибкость", "Flexibility"), text: T("Spațiul se adaptează cerințelor formatului dumneavoastră — după verificarea tehnică.", "Помещение адаптируется под требования вашего формата — после технической проверки.", "The premises are adapted to the requirements of your format — after a technical check.") },
    ],
  },

  motion: {
    kicker: T("Locația în mișcare", "Локация в движении", "Location in motion"),
    // OWNER art direction 2026-11-09 §12: the statement of the location scene; the earlier title stays as its line
    title: T("Adresa —\nparte din modelul de afaceri.", "Адрес —\nчасть бизнес‑модели.", "The address —\npart of the business model."),
    lead: T("Adresa nu este doar un punct pe hartă.\nEste mișcarea de zi cu zi din jurul afacerii dumneavoastră.", "Адрес — это не просто точка на карте.\nЭто повседневное движение вокруг вашего бизнеса.", "An address is not just a point on a map.\nIt is the everyday movement around your business."),
    ecosystemTitle: T("Ce creează activitate regulată în jurul locației", "Что создаёт регулярную активность вокруг локации", "What creates regular activity around the location"),
    ecosystem: [
      { key: "residential", category: "residential", title: T("Cartier rezidențial", "Жилой район", "Residential district"), text: T("Un public local constant pe parcursul zilei.", "Постоянная местная аудитория в течение дня.", "A steady local audience throughout the day.") },
      { key: "education", category: "education", title: T("Educație", "Образование", "Education"), text: T("Școlile și grădinițele formează trasee zilnice regulate.", "Школы и детские учреждения задают ежедневные маршруты.", "Schools and kindergartens create regular daily routes.") },
      { key: "transport", category: "transport", title: T("Transport", "Транспорт", "Transport"), text: T("Rutele urbane asigură accesul angajaților și al clienților.", "Городской транспорт удобен и сотрудникам, и клиентам.", "City transport routes serve both staff and customers.") },
      { key: "services", category: "services", title: T("Servicii zilnice", "Повседневные услуги", "Everyday services"), text: T("Magazinele, farmaciile și serviciile din apropiere aduc deja zilnic oameni în cartier.", "Магазины, аптеки и услуги рядом — сюда уже ходят каждый день.", "Shops, pharmacies and services nearby already bring people to the area every day.") },
    ],
    modelTitle: T("Analiză preliminară a locației · scenariu modelat", "Предварительный анализ локации · моделируемый сценарий", "Preliminary location analysis · modelled scenario"),
    modelCaption: T("Indicatori estimativi ai locației. Nu reprezintă rezultatele unor măsurători efective ale traficului auto și pietonal.", "Оценочные показатели локации. Не являются результатами фактического подсчёта транспортного и пешеходного потока.", "Estimated location indicators. Not based on direct vehicle or pedestrian traffic counts."),
    rhythmTitle: T("Cum trăiește locația", "Как живёт локация", "How the location lives"),
    rhythmNote: T("Ritmul zilei după model: dimineața — constant, ziua — mediu, seara — vârf. Fără valori exacte până la numărare.", "Ритм дня по модели: утром — устойчивая активность, днём — средняя, вечером — пик. Без точных значений до замера.", "The day's rhythm in the model: steady in the morning, moderate during the day, peaking in the evening. No exact values until a field count is made."),
    mapTab: T("Împrejurimi", "Окружение", "Surroundings"),
    // OWNER micro-fix 2026-11-09: straight-line radii, not pedestrian isochrones — no «пешая доступность», no minutes until real walking routes are calculated
    mapCaption: T("Raze orientative ale împrejurimilor: ≈ 400 / 800 / 1\u00a0200 m în linie dreaptă. Datele împrejurimilor © OpenStreetMap.", "Ориентировочные радиусы окружения: ≈ 400 / 800 / 1 200 м по прямой. Данные окружения © OpenStreetMap.", "Indicative straight-line radii: ≈ 400 / 800 / 1,200 m. Surroundings data © OpenStreetMap."),
    visibilityTab: T("Vizibilitatea imobilului", "Как виден объект", "Visibility"),
    visibility: {
      photo: "context",
      caption: T("Fotografie aeriană reală. Conturul indică vizual spațiul în cadru — nu este o limită cadastrală.", "Реальное аэрофото. Контур показывает помещение в кадре и не является кадастровой границей.", "A real aerial photograph. The outline shows the premises in the frame — it is not a cadastral boundary."),
      // OWNER «CORRECTIVE PASS R8» §01 (2026-11-13), over R4: the volume traced along the real edges of the building in the photograph's
      // pixel space (back roof edge · right corner · plinth line · left end) — a visual indication, never a cadastral boundary; `edge` — the
      // roof's front edge; `pin` — the point on the feature, `at` — the numbered badge. OWNER R8 GO correction (2026-11-13): badge 1 and the
      // name sit on the open boulevard asphalt, outside any architecture, tied to the premises' roof by a thin leader — never on a neighbour.
      marks: [
        { key: "object", kind: "object", label: T("Moscova 20", "Moscova 20", "Moscova 20"), shape: [[455, 352.3], [805, 415], [801, 473.3], [793.3, 545], [431.7, 456.7], [432.3, 388.3]], edge: [[432.3, 410], [801, 473.3]], pin: [522, 424], at: [190, 662], evidence: "OWNER_CONFIRMED", source: PHOTO },
        { key: "glazing", kind: "glazing", label: T("Vitrine spre bulevard", "Витрины на бульвар", "Shopfronts facing the boulevard"), shape: [[606, 512], [786, 556]], pin: [696, 534], at: [670, 596], evidence: "OWNER_CONFIRMED", source: PHOTO },
        { key: "entrance", kind: "entrance", label: T("Intrarea clienților: scări și rampă", "Клиентский вход: лестница и пандус", "Customer entrance: steps and a ramp"), shape: [], pin: [780, 563], at: [852, 604], evidence: "OWNER_CONFIRMED", source: `${OWNER} §4, §7 · ${PHOTO}` },
        { key: "pavement", kind: "pavement", label: T("Acces pietonal dinspre trotuar", "Пешеходный подход со стороны тротуара", "Pedestrian approach from the pavement"), shape: [], at: [962, 668], evidence: "OWNER_CONFIRMED", source: PHOTO },
        { key: "road", kind: "road", label: T("Bulevardul Moscova — circulație în ambele sensuri", "Бульвар Москова — движение в двух направлениях", "Moscova Boulevard — traffic in both directions"), shape: [], at: [300, 790], evidence: "DOCUMENT_CONFIRMED", source: `${PHOTO} · OSM: Bulevardul Moscova, primary, 6 lanes (docs/research)` },
      ],
    },
    // OWNER «LOCATION VISUAL INTELLIGENCE R4» §02–§03 (2026-11-12): the transport map and «От остановки — к вашему бизнесу.».
    // Distances and times are read from the generated research layer by stop key (never typed here). Routes: only those confirmed by
    // at least two independent sources — trolleybus 10 (OSM · the RTEC feed · Map.md), buses 19 · 26 · 28 · 47 · 48 (OSM · the operator's
    // stop lists · Map.md) and 37 · 52 (the operator's stop lists · Map.md). Not listed: trolleybus 11 and bus 112 (OSM only — absent from
    // the operators' current lists), minibuses 162 · 186 (one source). Record: docs/research/MOSCOVA_20_TRANSPORT_R4.md.
    transit: {
      title: T("De la stație — la afacerea dumneavoastră.", "От остановки — к вашему бизнесу.", "From the stop — to your business."),
      stops: {
        "matei-basarab-near": T("str. Matei Basarab", "ул. Матей Басараб", "Matei Basarab St"),
        "matei-basarab-far": T("str. Matei Basarab", "ул. Матей Басараб", "Matei Basarab St"),
        "studentilor-near": T("str. Studenților", "ул. Студенцилор", "Studenților St"),
        "studentilor-far": T("str. Studenților", "ул. Студенцилор", "Studenților St"),
      },
      labels: {
        nearest: T("Cea mai apropiată stație", "Ближайшая остановка", "Nearest stop"),
        nearestNote: T("Pe aceeași parte a bulevardului — fără traversarea carosabilului. Direcția: spre str. Studenților.", "На той же стороне бульвара — без перехода проезжей части. Направление — к ул. Студенцилор.", "On the same side of the boulevard — no carriageway to cross. Direction: towards Studenților St."),
        routes: T("Rute", "Маршруты", "Routes"),
        access: T("Acces", "Вход", "Access"),
        accessValue: T("Direct de pe bulevard: scări și rampă.", "Прямо с бульвара: лестница и пандус.", "Straight from the boulevard: steps and a ramp."),
      },
// OWNER DECISION 2026-11-12: the main argument of the block; the distance is an estimate (entrance point ± 15 m, OSM pedestrian network) — never a GPS measurement
      walkValue: T("≈ {m} m|până la cea mai apropiată stație · circa {min} minute pe jos", "≈ {m} м|до ближайшей остановки · около {min} минут пешком", "≈ {m} m|to the nearest stop · about a {min}‑minute walk"),
      estimate: T("Distanță estimată pe harta OpenStreetMap, de la intrarea clienților; precizie ≈ ± 15 m. Nu este o măsurătoare GPS.", "Расстояние оценочное: по карте OpenStreetMap, от клиентского входа; точность ≈ ± 15 м. Это не GPS‑замер.", "Estimated distance, measured on OpenStreetMap from the customer entrance; accuracy ≈ ± 15 m. Not a GPS measurement."),
      walkShort: T("≈ {m} m · {min} min", "≈ {m} м · {min} мин", "≈ {m} m · {min} min"),
      routes: [
        { mode: "trolleybus", label: T("Troleibuz", "Троллейбус", "Trolleybus"), refs: ["10"] },
        { mode: "bus", label: T("Autobuze", "Автобусы", "Buses"), refs: ["19", "26", "28", "37", "47", "48", "52"] },
      ],
      opposite: T("Direcția opusă — stația de peste bulevard: ≈ {m} m, prin trecerea semaforizată.", "Обратное направление — остановка через бульвар: ≈ {m} м по регулируемому переходу.", "The opposite direction — the stop across the boulevard: ≈ {m} m via the signalled crossing."),
      streets: [
        { key: "moscova", label: T("bd. Moscova", "бул. Москова", "Moscova Blvd"), x: 4, y: -106, angle: -75 },
        { key: "matei-basarab", label: T("str. Matei Basarab", "ул. Матей Басараб", "Matei Basarab St"), x: 150, y: 211, angle: 15, tall: { x: 86, y: 193.5 } },
      ],
      legend: {
        premises: T("Moscova 20 · intrarea clienților", "Moscova 20 · клиентский вход", "Moscova 20 · customer entrance"),
        nearest: T("Cea mai apropiată stație", "Ближайшая остановка", "Nearest stop"),
        other: T("Alte stații", "Другие остановки", "Other stops"),
        walk: T("Traseu pietonal de la intrare", "Пешеходный маршрут от входа", "Walking route from the entrance"),
        crossing: T("Trecere de pietoni", "Пешеходный переход", "Pedestrian crossing"),
        ring: T("≈ 250 m în linie dreaptă de la intrare", "≈ 250 м по прямой от входа", "≈ 250 m in a straight line from the entrance"),
      },
      layers: { stops: T("Stații", "Остановки", "Stops"), walk: T("Trasee pietonale", "Пешеходные маршруты", "Walking routes"), crossings: T("Treceri", "Переходы", "Crossings") },
      note: T(
        "Timpul — la circa 80 m pe minut. Rutele — conform datelor operatorilor și ale hărților publice la 12.11.2026; orarul și traseele se pot modifica.",
        "Время — при скорости около 80 м в минуту. Маршруты — по данным перевозчиков и открытых карт на 12.11.2026; расписание и трассы могут меняться.",
        "Walking time at about 80 m per minute. Routes — per the operators' data and public maps as of 12\u00a0Nov 2026; timetables and itineraries may change.",
      ),
      aria: T("Harta transportului public lângă Moscova 20: stațiile de pe bulevard și traseul pietonal de la intrare.", "Карта общественного транспорта у Moscova 20: остановки на бульваре и пешеходный маршрут от входа.", "Public transport map at Moscova 20: the stops on the boulevard and the walking route from the entrance."),
      evidence: "DOCUMENT_CONFIRMED",
      source: "docs/research/MOSCOVA_20_TRANSPORT_R4.md — OSM (Overpass, 2026-11-12) · OSRM foot · autourban.md stop lists · RTEC feed (Transit) · Map.md route pages",
    },
    // OWNER addendum «RÎȘCANI DEVELOPMENT RESEARCH» (2026-11-12): the district-growth layer. Facts as verified in
    // docs/research/RISCANI_DEVELOPMENT_2026.md — the draft zonal plan (PUZ, object 3676) for the block Matei Basarab – Florilor –
    // Studenților – bd. Moscova: consultation version of 12.01.2024 (the Rîșcani district office), state register entry nr. 332 with
    // the general endorsement nr. 313 of 15.07.2025. NO Municipal Council decision was found — never worded as «approved».
    // Only projects verified in the research record are shown; a project the research could not confirm is never drawn or named.
    growth: {
      tab: T("Dezvoltare", "Развитие", "Growth"),
      kicker: T("Dezvoltarea cartierului", "Развитие района", "District growth"),
      title: T("Zona se dezvoltă. Oportunitățile cresc.", "Район развивается. Возможности растут.", "The district is growing. So are the opportunities."),
      lead: T(
        "Vizavi de Moscova 20, peste bulevard, se află teritoriul fostei uzine „Mezon”. Pentru acest teritoriu a fost elaborat un proiect de plan urbanistic zonal: locuințe, comerț și birouri, o școală\u2011grădiniță.",
        "Напротив Moscova 20, через бульвар, — территория бывшего завода «Мезон». Для этой территории разработан проект зонального градостроительного плана: жильё, торговля и офисы, школа — детский сад.",
        "Across the boulevard from Moscova 20 lies the site of the former Mezon plant. A draft zonal urban plan has been drawn up for the area: housing, retail and offices, a school and kindergarten.",
      ),
      facts: [
        { key: "plot", value: T("≈ 12,6 ha", "≈ 12,6 га", "≈ 12.6 ha"), label: T("terenul uzinei, bd. Moscova 21", "участок завода, бул. Москова, 21", "the plant's plot, 21 Moscova Blvd") },
        { key: "homes", value: T("≈ 2\u00a0670", "≈ 2 670", "≈ 2,670"), label: T("apartamente în proiectul planului", "квартир в проекте плана", "apartments in the draft plan") },
        { key: "people", value: T("≈ 8\u00a0000", "≈ 8 000", "≈ 8,000"), label: T("locuitori în proiectul planului", "жителей в проекте плана", "residents in the draft plan") },
      ],
      zone: {
        path: "M344.3 481.8L353.9 445.7L355.7 438.9L352.9 437.9L351.7 438.8L348.9 439.5L343.5 437.9L343.2 438.7L331.9 435.3L333.1 431.3L327.2 429.3L334.1 407.2L337.9 408.1L341.7 405.1L346.3 398.5L348.5 391.4L366.6 397.4L373.9 369L417.7 380.5L417.9 379.6L421 380.4L420.8 381.5L462.5 392L462.4 392.6L479.8 397L472.1 427L470.9 427L470 427.4L469.7 427.9L458.7 470.9L456.9 478.3L445.6 522.5L450.7 523.8L450.4 524.6L450.3 525.4L450.3 526.2L452.6 527L450.5 535.6L437.5 532.2L436.9 534.7L435.6 534.4L434.5 535L427.8 533.8L426.5 530.9L427.5 526.6L422.1 525.1L421.8 526.4L416.5 525.2L410.6 547.7L410.4 548.3L332.2 527.8L332.6 526.6Z",
        source: "OSM relation 13909134 (landuse, bd. Moscova 21) — an outline of the plot, ≈ 13,4 ha as mapped; the PUZ states 12,604 ha (cad. 0100413226)",
      },
      projects: [
        { key: "mezon", status: "planned", name: T("Teritoriul uzinei „Mezon”", "Территория завода «Мезон»", "The Mezon plant site"), text: T("Proiect de plan urbanistic zonal: locuințe, comerț, birouri, școală\u2011grădiniță. La ≈\u00a0130\u00a0m de Moscova 20, peste bulevard.", "Проект зонального плана: жильё, торговля, офисы, школа — детский сад. ≈ 130 м от Moscova 20, через бульвар.", "Draft zonal plan: housing, retail, offices, a school and kindergarten. ≈\u00a0130\u00a0m from Moscova 20, across the boulevard."), lat: 47.0577, lon: 28.8633, at: [403, 464], evidence: "DOCUMENT_CONFIRMED", source: "PUZ obj. 3676, Vol. I / III (rascani.md, 12.01.2024) · register oatucl.md nr. 332, aviz general nr. 313 of 15.07.2025" },
        { key: "florilor-residence", status: "built", name: T("Florilor Residence", "Florilor Residence", "Florilor Residence"), text: T("Complex locativ: 5 blocuri, 484 de apartamente, 2018. ≈ 450 m spre vest.", "Жилой комплекс: 5 домов, 484 квартиры, 2018 год. ≈ 450 м к западу.", "Residential complex: 5 buildings, 484 apartments, 2018. ≈ 450 m to the west."), lat: 47.058, lon: 28.8611, evidence: "APPROXIMATE", source: "accesimobil.md (Horus · Florilor Residence, id81) — reported by a listing portal" },
        { key: "basarab-residence", status: "built", name: T("Basarab Residence", "Basarab Residence", "Basarab Residence"), text: T("Complex locativ: 195 de apartamente, blocuri date în exploatare în 2021–2022, spații comerciale la parter. ≈\u00a0470\u00a0m spre vest.", "Жилой комплекс: 195 квартир, корпуса сданы в 2021–2022 гг., коммерческие помещения на первых этажах. ≈ 470 м к западу.", "Residential complex: 195 apartments, blocks completed in 2021–2022, ground-floor commercial units. ≈ 470 m to the west."), lat: 47.0568, lon: 28.8606, evidence: "APPROXIMATE", source: "korter.md (Basarab Residence: 16 floors, 195 apartments, completed 2021–2022) · horus.md/proiecte («Dat în exploatare») · OSM relation 13909133" },
        { key: "utm-campus", status: "announced", name: T("Campusul Universității Tehnice", "Кампус Технического университета", "Technical University campus"), text: T("Renovarea energetică a căminelor studențești, anunțată la 26.11.2025. ≈ 420 m spre nord.", "Энергоэффективная модернизация студенческих общежитий, объявлена 26.11.2025. ≈ 420 м к северу.", "Energy renovation of the student dormitories, announced on 26 Nov 2025. ≈ 420 m to the north."), lat: 47.0604, lon: 28.8649, evidence: "APPROXIMATE", source: "utm.md/?p=192741 (INSPIREE, 26.11.2025)" },
      ],
      status: {
        planned: T("în planificare", "в планах", "planned"),
        built: T("construit", "построено", "built"),
        announced: T("anunțat", "объявлено", "announced"),
      },
      stateLabel: T("Stadiul planului.", "Статус плана.", "Status of the plan."),
      // OWNER DECISION 2026-11-12 §4 — checked on the state register (oatucl.md, row 5/2025) and the State Register of Local Acts: a favourable
      // general endorsement is NOT the approval of the plan. No Municipal Council decision was found; the city's architecture directorate
      // lists the plan as «în elaborare». Never «approved», never «under construction» (no permit, no start of works).
      state: T(
        "Proiectul a fost supus consultărilor publice (05.02.2024) și a primit avizul general favorabil al autorității de stat (nr.\u00a0313 din 15.07.2025; în registrul de stat — „Aprobat”). Aprobarea planului de către Consiliul Municipal Chișinău nu a fost publicată. Autorizații de construire și începerea lucrărilor nu sunt confirmate; dezvoltatorul și termenele nu sunt anunțate.",
        "Проект прошёл общественные обсуждения (05.02.2024) и получил общее положительное заключение государственного органа (№\u00a0313 от 15.07.2025; в государственном реестре — «Aprobat»). Решение Муниципального совета Кишинэу об утверждении плана не опубликовано. Разрешения на строительство и начало работ не подтверждены; застройщик и сроки не объявлены.",
        "The draft passed public consultation (5 Feb 2024) and received the state authority's favourable general endorsement (No. 313 of 15 Jul 2025; “Aprobat” in the state register). Approval of the plan by the Chișinău Municipal Council has not been published. Building permits and a start of works are not confirmed; no developer or timetable has been announced.",
      ),
      balanceLabel: T("Ce înseamnă pentru chiriaș.", "Что это значит для арендатора.", "What it means for a tenant."),
      balance: T(
        "Mai mulți locuitori în apropiere — mai multă cerere zilnică. Spații comerciale noi — mai multă concurență. Luăm în calcul ambii factori când discutăm formatul dumneavoastră.",
        "Больше жителей рядом — больше повседневного спроса. Новые торговые площади — больше конкуренции. Оба фактора учитываем при обсуждении вашего формата.",
        "More residents nearby mean more everyday demand. New retail space means more competition. We weigh both when we discuss your format.",
      ),
      note: T(
        "Indicatorii provin din proiectul planului (versiunea din ianuarie 2024) și se pot modifica. Surse: proiectul planului pe site-ul Preturii Rîșcani, registrul de stat al documentației de urbanism, site-urile dezvoltatorilor și al universității. Harta — © OpenStreetMap.",
        "Показатели — из проекта плана (редакция января 2024 г.) и могут измениться. Источники: проект плана на сайте претуры Рышкань, государственный реестр градостроительной документации, сайты застройщиков и университета. Карта — © OpenStreetMap.",
        "Figures come from the draft plan (January 2024 version) and may change. Sources: the draft plan on the Rîșcani district office's site, the state register of urban-planning documentation, the developers' and the university's sites. Map — © OpenStreetMap.",
      ),
      aria: T("Harta proiectelor de dezvoltare din jurul Moscova 20.", "Карта проектов развития вокруг Moscova 20.", "Map of the development projects around Moscova 20."),
    },
    verdict: {
      title: T("Această locație merită verificată pentru afacerea dumneavoastră.", "Эту локацию стоит проверить для вашего бизнеса.", "This location is worth checking for your business."),
      text: T("Mișcarea din jurul clădirii creează potențial comercial. Cât de potrivit este pentru modelul dumneavoastră — verificăm împreună.", "Движение вокруг объекта создаёт коммерческий потенциал. Насколько он подходит именно вашей модели — проверим вместе.", "The movement around the property creates commercial potential. How well it suits your model is something we'll check together."),
    },
    cta: {
      title: T("Se potrivește acest flux afacerii dumneavoastră?", "Подходит ли этот поток именно вашему бизнесу?", "Does this traffic suit your business?"),
      text: T("Spuneți-ne cum funcționează formatul dumneavoastră. La vizionare ne concentrăm pe caracteristicile obiectului și ale locației care contează pentru modelul dumneavoastră.", "Расскажите, как работает ваш формат. На просмотре мы сосредоточимся на тех характеристиках объекта и локации, которые имеют значение именно для вашей модели.", "Tell us how your format works. At the viewing we focus on the features of the property and the location that matter for your model."),
    },
  },

  drawers: {
    // OWNER «TECHNICAL READINESS — OWNER REDESIGN» (2026-11-10): the drawer is the tenant technical passport
    tech: { title: T("Pregătirea tehnică", "Техническая готовность", "Technical readiness"), lead: T("Infrastructura de bază a clădirii este deja realizată. Înainte de adaptarea spațiului verificăm cerințele afacerii dumneavoastră.", "Базовая инфраструктура объекта уже создана. Перед адаптацией помещения проверяем требования конкретного бизнеса.", "The building’s core infrastructure is already in place. Before the space is adapted, we check the requirements of the specific business.") },
    readiness: { title: T("Pregătire pentru lansare", "Готовность к запуску", "Launch readiness"), lead: T("Ce mai clarificăm pentru afacerea dumneavoastră și din ce se compune lansarea.", "Что ещё уточняем под ваш бизнес и из чего складывается запуск.", "What we still need to confirm for your business — and what opening involves.") },
  },

  // TENANT TECHNICAL PASSPORT — every value repeats a confirmed record (this file, the OWNER technical data update
  // 2026-11-10, the unit's level breakdown); nothing new is stated. Open points live in docs/OWNER_INPUTS_R3.md §F, never here:
  //  · heating = Termoelectrica · security = Justar · sanitary = 3 toilets + a separate cleaning-inventory room (OWNER final, resolved)
  //  · 4 exits total; 3 specifically described by OWNER — 4th exit role/location TO_CONFIRM
  //  · parking: 11 spaces only (OWNER FACT OVERRIDE 2026-11-11, supersedes 15) — not exclusive, reserved, free, dedicated or 24/7 unless confirmed
  //  · «Alco Market» — OWNER CONFIRMED 2026-11-11 as an operator of Moscova 20 (src/data/operators.ts); never linked to the marketed unit M20-01
  passport: {
    facts: [
      // OWNER «TECHNICAL READINESS — CARDS + SANITARY WORDING» (2026-11-11): four specification cards — small label · large value · short explanation
      { key: "power", name: T("Putere", "Мощность", "Power"), figure: T("38", "38", "38"), unit: T("kW", "кВт", "kW"), label: T("alimentare trifazată, conform documentelor", "3‑фазное электроснабжение по документам", "three-phase supply, documented"), evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
      { key: "heights", name: T("Înălțime", "Высота", "Ceiling height"), figure: "heights", unit: T("m", "м", "m"), label: { ro: "înălțimea încăperilor · parter / nivel inferior", ru: "высота помещений · первый этаж / нижний уровень", en: "ceiling height · ground floor / lower ground floor" }, evidence: "APPROXIMATE", source: "Unit record M20-01 · plans Anexa 1 / 2" },
      { key: "exits", name: T("Acces", "Доступ", "Access"), figure: T("4", "4", "4"), unit: T("ieșiri", "выхода", "exits"), label: { ro: "dintre care 2 spre bulevard și 1 spre curte", ru: "в\u00a0том числе 2\u00a0к\u00a0бульвару и\u00a01\u00a0во\u00a0двор", en: "including 2 to the boulevard and 1 to the courtyard" }, evidence: "OWNER_CONFIRMED", source: TECH },
      // OWNER sanitary wording 2026-11-11: the room is the amenity — «+ хозяйственное помещение», never «уборочный инвентарь» as a label
      { key: "sanitary", name: T("Spații sanitare", "Санузлы", "Sanitary facilities"), figure: T("3", "3", "3"), unit: T("grupuri sanitare", "санузла", "toilets"), label: T("+ spațiu gospodăresc separat", "+ хозяйственное помещение", "+ dedicated utility room"), evidence: "OWNER_CONFIRMED", source: TECH },
    ],
    sides: {
      title: T("Două laturi: bulevardul și curtea", "Две стороны: бульвар и двор", "Two sides: the boulevard and the courtyard"),
      core: T("Moscova 20 · parter + nivel inferior", "Moscova 20 · первый этаж + нижний уровень", "Moscova 20 · ground + lower ground floor"),
      sides: [
        { key: "boulevard", name: T("Bulevardul Moscova", "Бульвар Москова", "Moscova Boulevard"), items: [T("intrare directă pentru clienți — scări și rampă", "прямой вход для клиентов — лестница и пандус", "direct customer entrance — steps and a ramp"), T("2 ieșiri", "2 выхода", "2 exits"), T("primirea mărfii", "приём товара", "goods delivery")], evidence: "OWNER_CONFIRMED", source: `${TECH} · ${OWNER} §4, §7 · ${PHOTO}` },
        { key: "courtyard", name: T("Curtea", "Двор", "Courtyard"), items: [T("1 ieșire", "1 выход", "1 exit"), T("rampă de descărcare", "разгрузочная рампа", "a loading ramp"), T("primirea mărfii", "приём товара", "goods delivery")], evidence: "OWNER_CONFIRMED", source: `${TECH} · ${PLANS}` },
      ],
      caption: T("Schemă orientativă, fără scară.", "Схема направлений, не в масштабе.", "A diagram of directions, not to scale."),
    },
    groups: [
      {
        key: "engineering",
        title: T("Instalații", "Инженерные системы", "Engineering"),
        items: [
          { key: "power", title: T("Alimentare electrică", "Электроснабжение", "Power supply"), value: T("3 faze · 38 kW conform documentelor", "3 фазы · 38 кВт по документам", "3 phases · 38 kW, documented"), note: T("Verificăm dacă puterea este suficientă pentru cerințele formatului dumneavoastră.", "Хватит ли мощности — проверяем под требования конкретного формата.", "Whether the capacity is enough is checked against the needs of the specific format."), evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
          { key: "heating", title: T("Încălzire", "Отопление", "Heating"), value: T("Termoelectrica", "Termoelectrica", "Termoelectrica"), note: T("Încălzire centralizată, calorifere pe ambele niveluri.", "Централизованное отопление, радиаторы на обоих уровнях.", "District heating; radiators on both levels."), evidence: "OWNER_CONFIRMED", source: `${TECH_FINAL} · ${OWNER} §4 · ${PHOTO} · ${NET}` },
          { key: "ac-ground", title: T("Climatizare · parter", "Кондиционирование · первый этаж", "Air conditioning · ground floor"), value: T("Sisteme split", "Сплит-системы", "Split systems"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "ac-lower", title: T("Climatizare · nivel inferior", "Кондиционирование · нижний уровень", "Air conditioning · lower ground floor"), value: T("Sistem de climatizare canalizabil", "Канальная система кондиционирования", "A ducted air-conditioning system"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "ventilation", title: T("Ventilație", "Вентиляция", "Ventilation"), value: T("Prevăzută în infrastructura tehnică", "Предусмотрена", "Provided"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "extraction", title: T("Evacuarea aerului", "Вытяжка", "Extraction"), value: T("După conceptul chiriașului", "Под концепцию арендатора", "Per the tenant's concept"), note: T("Cerințele pentru evacuarea aerului se evaluează în funcție de conceptul comercial al chiriașului — împreună cu directorul tehnic și arhitectul. Restaurant, bucătărie sau producție — doar după verificarea tehnică.", "Требования к вытяжке оцениваются под конкретную коммерческую концепцию — вместе с техническим директором и архитектором. Ресторан, кухня или производство — только после технической проверки.", "Extraction requirements are assessed for the specific commercial concept — with the Technical Director and the Architect. Restaurant, kitchen or production uses only after a technical review."), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "water", title: T("Apă și canalizare", "Вода и канализация", "Water and drainage"), value: T("Racordate", "Подключены", "Connected"), evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
          { key: "internet", title: T("Internet și curenți slabi", "Интернет и слаботочные сети", "Internet and data networks"), value: T("Traseele există", "Трассы предусмотрены", "Cable routes in place"), note: T("Furnizorul și configurația le alege chiriașul.", "Провайдера и конфигурацию арендатор определяет сам.", "The tenant chooses the provider and the configuration."), evidence: "OWNER_CONFIRMED", source: `${OWNER} §4, §18` },
        ],
      },
      {
        key: "logistics",
        title: T("Logistică", "Логистика", "Logistics"),
        items: [
          { key: "loading", title: T("Primirea mărfii", "Приём товара", "Goods delivery"), value: T("Dinspre bulevard și dinspre curte", "Со стороны бульвара и со стороны двора", "From the boulevard and from the courtyard"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "ramp", title: T("Rampă", "Рампа", "Ramp"), value: T("Rampă de descărcare în curte", "Разгрузочная рампа во дворе", "A loading ramp in the courtyard"), evidence: "OWNER_CONFIRMED", source: `${TECH} · ${PLANS}` },
          { key: "buffer", title: T("Zona intermediară", "Промежуточная зона", "Intermediate area"), value: T("Zonă intermediară de descărcare", "Промежуточная зона разгрузки", "An intermediate unloading area"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "storage", title: T("Depozitarea mărfii", "Хранение товара", "Goods storage"), value: T("În zona comercială și în zona intermediară de descărcare", "В торговой зоне и в промежуточной зоне разгрузки", "In the sales area and in the intermediate unloading area"), evidence: "OWNER_CONFIRMED", source: TECH },
        ],
        note: T("Primirea și depozitarea mărfii sunt integrate în funcționarea spațiului comercial.", "Приём и хранение товара организуются в самом коммерческом помещении.", "Goods handling and storage are part of how the commercial space itself works."),
      },
      {
        key: "access",
        title: T("Acces", "Доступ", "Access"),
        items: [
          { key: "exits", title: T("Ieșiri", "Выходы", "Exits"), value: T("4 ieșiri", "4 выхода", "4 exits"), note: T("Dintre care 2 spre bulevard și 1 spre curte.", "В том числе 2 к бульвару и 1 во двор.", "Including 2 to the boulevard and 1 to the courtyard."), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "customer", title: T("Clienții", "Клиенты", "Customers"), value: T("Intrare directă dinspre bulevard", "Прямой вход с бульвара", "A direct entrance from the boulevard"), note: T("De pe trotuar, prin terasă: scări și rampă.", "С тротуара через террасу: лестница и пандус.", "From the pavement through the terrace: steps and a ramp."), evidence: "OWNER_CONFIRMED", source: `${TECH} · ${OWNER} §4, §7 · ${PHOTO} · ${PLANS}` },
          { key: "parking", title: T("Parcare", "Парковка", "Parking"), value: T("11 locuri de parcare", "11 парковочных мест", "11 parking spaces"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "fire", title: T("Securitate la incendiu", "Пожарная безопасность", "Fire safety"), value: T("Ieșiri în mai multe direcții", "Выходы в нескольких направлениях", "Exits in several directions"), note: T("Cerințele finale de securitate la incendiu se evaluează după conceptul chiriașului și cerințele tehnice aplicabile.", "Итоговые требования пожарной безопасности определяются под концепцию арендатора с учётом действующих норм.", "Final fire-safety requirements are assessed against the tenant’s concept and the applicable technical requirements."), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "security", title: T("Pază", "Охрана", "Security"), value: T("Justar", "Justar", "Justar"), evidence: "OWNER_CONFIRMED", source: TECH_FINAL },
        ],
      },
      {
        key: "sanitary",
        title: T("Spații sanitare", "Санитарные помещения", "Toilets and utility room"),
        items: [
          { key: "toilets", title: T("Grupuri sanitare", "Санузлы", "Toilets"), value: T("3 grupuri sanitare", "3 санузла", "3 toilets"), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "cleaning", title: T("Spațiu gospodăresc", "Хозяйственное помещение", "Utility room"), value: T("Spațiu gospodăresc separat pentru serviciul de curățenie și inventarul aferent.", "Отдельное хозяйственное помещение для клининга и уборочного инвентаря.", "A dedicated utility room for cleaning services and equipment."), evidence: "OWNER_CONFIRMED", source: TECH },
        ],
      },
      {
        key: "fitout",
        title: T("Pregătire pentru amenajare", "Подготовка к отделке", "Fit-out preparation"),
        items: [
          { key: "lighting", title: T("Iluminat", "Освещение", "Lighting"), value: T("Puncte de racord pentru corpuri de iluminat", "Выводы под светильники", "Connection points for luminaires"), note: T("Pregătite pentru montarea corpurilor de iluminat după nivelul de iluminare cerut de viitorul concept comercial.", "Подготовлены для установки светильников с учётом требуемого уровня освещённости будущей коммерческой концепции.", "Ready for light fittings to achieve the lighting level your concept requires."), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "signage", title: T("Firmă", "Вывеска", "Signage"), value: T("Firmă luminoasă sau panou luminos pe fațadă", "Световая вывеска или световое панно на фасаде", "An illuminated sign or light panel on the facade"), note: T("Posibilă după un proiect separat aprobat și cu autorizațiile necesare — împreună cu arhitectul și directorul tehnic.", "Возможна по отдельному согласованному проекту и с необходимыми разрешениями — вместе с архитектором и техническим директором.", "Possible under a separate approved design and with the required permits — with the Architect and the Technical Director."), evidence: "OWNER_CONFIRMED", source: TECH },
          { key: "support", title: T("Suport tehnic", "Техническая поддержка", "Technical support"), value: T("Directorul tehnic și arhitectul MEGAPARC", "Технический директор и архитектор MEGAPARC", "MEGAPARC’s Technical Director and Architect"), note: T("Verificăm fezabilitatea tehnică a conceptului înainte de stabilirea condițiilor comerciale.", "Проверяем техническую реализуемость концепции до согласования коммерческих условий.", "We check the technical feasibility of the concept before commercial terms are agreed."), evidence: "OWNER_CONFIRMED", source: `${OWNER} · R3 trust system` },
        ],
      },
    ],
    levelsTitle: T("Niveluri și înălțimi", "Уровни и высоты", "Levels and heights"),
    // OWNER «TECHNICAL READINESS — CARDS» (2026-11-11): «Инфраструктура объекта» as eight infrastructure cards (climate and ventilation
    // combined), each with a small label, a large value and one explanation — the same confirmed facts, no repetition of the four key cards'
    // sentences; nothing added (no tariff, capacity, guarantee, exclusive / reserved / free parking, no location for the fourth exit)
    ready: {
      title: T("Infrastructura imobilului", "Инфраструктура объекта", "Property infrastructure"),
      cards: [
        { key: "electricity", title: T("Electricitate", "Электричество", "Electricity"), value: T("38 kW · trifazat", "38 кВт · три фазы", "38 kW · three-phase"), text: T("Racord conform documentației tehnice.", "Подключение по технической документации.", "Connection according to the technical documentation."), evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
        { key: "heating", title: T("Încălzire", "Отопление", "Heating"), value: T("Termoelectrica", "Termoelectrica", "Termoelectrica"), text: T("Încălzire centralizată, calorifere pe ambele niveluri.", "Централизованное отопление, радиаторы на обоих уровнях.", "District heating; radiators on both levels."), evidence: "OWNER_CONFIRMED", source: TECH_FINAL },
        // OWNER R9 §02 (2026-11-13): the climate card in the OWNER's words — the main fact under the title, the ventilation / extraction
        // condition as the quieter note under the rule (same confirmed facts: split systems · ducted system · ventilation provided)
        { key: "climate", title: T("Climatizare și ventilație", "Климат и вентиляция", "Climate control and ventilation"), value: T("Climatizare pe două niveluri", "Кондиционирование на двух уровнях", "Air conditioning on two levels"), lead: T("Parter — sisteme split. Nivel inferior — sistem canalizabil.", "Первый этаж — сплит-системы. Нижний уровень — канальная система.", "Ground floor — split systems. Lower ground floor — a ducted system."), text: T("Ventilația este prevăzută. Cerințele pentru evacuarea aerului se stabilesc la verificarea tehnică a conceptului chiriașului.", "Вентиляция предусмотрена. Требования к вытяжке определяются при технической проверке концепции арендатора.", "Ventilation is provided for. Extraction requirements are defined during the technical review of the tenant's concept."), evidence: "OWNER_CONFIRMED", source: TECH },
        { key: "access", title: T("Acces", "Доступ", "Access"), value: T("Bulevard și curte", "Бульвар и двор", "Boulevard and courtyard"), text: T("Intrare directă pentru clienți dinspre bulevard — scări și rampă; ieșire separată spre curte.", "Прямой вход для клиентов с бульвара — лестница и пандус; отдельный выход во двор.", "A direct customer entrance from the boulevard — steps and a ramp; a separate exit to the courtyard."), evidence: "OWNER_CONFIRMED", source: `${TECH} · ${PLANS}` },
        { key: "logistics", title: T("Logistică", "Логистика", "Logistics"), value: T("Descărcare din două laturi", "Разгрузка с двух сторон", "Loading from two sides"), text: T("Bulevard și curte; rampă de descărcare dinspre curte.", "Бульвар и двор; разгрузочная рампа со стороны двора.", "Boulevard and courtyard; a loading ramp on the courtyard side."), evidence: "OWNER_CONFIRMED", source: `${TECH} · ${PLANS}` },
        { key: "sanitary", title: T("Spații sanitare și gospodărești", "Санузлы и хозпомещение", "Toilets and utility room"), value: T("3 grupuri sanitare", "3 санузла", "3 toilets"), text: T("Spațiu gospodăresc separat pentru serviciul de curățenie și inventarul aferent.", "Отдельное хозяйственное помещение для клининга и уборочного инвентаря.", "A dedicated utility room for cleaning services and equipment."), evidence: "OWNER_CONFIRMED", source: `${TECH} · ${TECH_FINAL}` },
        { key: "parking", title: T("Parcare", "Парковка", "Parking"), value: T("11 locuri", "11 мест", "11 spaces"), text: T("Parcare lângă clădire; condițiile de folosire se discută la vizionare.", "Парковка при объекте; порядок пользования обсуждается на просмотре.", "Parking at the property; the terms of use are discussed at the viewing."), evidence: "OWNER_CONFIRMED", source: TECH },
        { key: "fitout", title: T("Pregătire pentru amenajare", "Подготовка к отделке", "Fit-out preparation"), value: T("Puncte de racord pentru iluminat", "Выводы под светильники", "Lighting connection points"), text: T("Pregătite pentru montarea corpurilor de iluminat după conceptul de iluminare cerut; trasee pentru curenți slabi și internet.", "Подготовлены под монтаж светильников по требуемой концепции освещения; трассы для слаботочных сетей и интернета.", "Prepared for light fittings to suit the lighting concept; data and internet cable routes in place."), evidence: "OWNER_CONFIRMED", source: TECH },
      ],
    },
    capex: T("Lucrările capitale de bază sunt în mare parte realizate — investiția chiriașului va fi necesară în primul rând pentru adaptarea spațiului la propriul format.", "Базовые капитальные работы в основном выполнены — инвестиции арендатора потребуются прежде всего для адаптации пространства под собственный формат.", "The core capital works are largely complete — the tenant’s investment will be needed primarily to adapt the space to its own format."),
    check: {
      title: T("Ce verificăm pentru formatul dumneavoastră", "Что проверим под ваш формат", "What we check for your format"),
      lead: T("Directorul tehnic și arhitectul MEGAPARC verifică în ce măsură infrastructura existentă corespunde cerințelor afacerii dumneavoastră și ce adaptări vor fi necesare — înainte de stabilirea condițiilor comerciale.", "Технический директор и архитектор MEGAPARC проверят, насколько существующая инфраструктура соответствует требованиям вашего бизнеса и какие адаптации потребуются, — до согласования коммерческих условий.", "MEGAPARC’s Technical Director and Architect check how well the existing infrastructure meets the needs of your business and which adaptations will be required — before commercial terms are agreed."),
      items: [
        T("puterea electrică necesară", "необходимая электрическая мощность", "the electrical capacity you need"),
        T("ventilația, climatizarea și evacuarea aerului", "вентиляция, кондиционирование и вытяжка", "ventilation, air conditioning and extraction"),
        T("amplasarea echipamentelor", "размещение оборудования", "equipment placement"),
        T("configurația intrărilor", "конфигурация входов", "the entrance configuration"),
        T("traseele clienților și ale mărfii", "маршруты клиентов и товара", "customer and goods routes"),
        T("zonarea", "зонирование", "zoning"),
        T("firma luminoasă și fațada", "световая вывеска и фасад", "the illuminated sign and the facade"),
        T("internetul și curenții slabi", "интернет и слаботочная инфраструктура", "internet and data-cabling infrastructure"),
        T("cerințele pentru spațiile sanitare", "требования к санитарным помещениям", "toilet requirements"),
        T("cerințele specifice ale activității", "специальные требования конкретного вида деятельности", "the special requirements of your specific activity"),
      ],
    },
    principle: T("Mai întâi verificăm fezabilitatea tehnică — apoi discutăm condițiile comerciale.", "Сначала проверяем техническую реализуемость — затем обсуждаем коммерческие условия.", "First we check technical feasibility — then we discuss commercial terms."),
  },

  specs: [
    { key: "power", label: T("Alimentare electrică", "Электроснабжение", "Power"), value: T("3 faze · 38 kW conform documentelor", "3 фазы · 38 кВт по документам", "3 phases · 38 kW documented"), state: "ready", evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
    { key: "ventilation", label: T("Ventilație și climatizare", "Вентиляция и кондиционирование", "Ventilation and air conditioning"), value: T("Parter — sisteme split · nivel inferior — climatizare pe canale · ventilație prevăzută", "Первый этаж — сплит-системы · нижний уровень — канальное кондиционирование · вентиляция предусмотрена", "Ground floor — split systems · lower ground floor — ducted air-conditioning · ventilation provided for"), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
    { key: "extraction", label: T("Evacuarea aerului", "Вытяжка", "Extraction"), value: T("Se evaluează în funcție de conceptul comercial al chiriașului", "Оценивается под конкретную коммерческую концепцию", "Assessed for the specific commercial concept"), state: "confirm", evidence: "OWNER_CONFIRMED", source: TECH },
  ],

  location: {
    lead: T("Intersecția bulevardului Moscova cu strada Matei Basarab, sectorul Rîșcani.", "Пересечение бульвара Москова и улицы Матей Басараб, сектор Рышкань.", "The intersection of Moscova Boulevard and Matei Basarab Street, Rîșcani district."),
    points: [
      fact(T("Cartier rezidențial dens", "Плотный жилой район", "A dense residential district"), "OWNER_CONFIRMED", `${OWNER} §12 — public wording; background: historical Rîșcani study`),
      fact(T("Artera principală de transport a sectorului", "Основная транспортная артерия района", "The district's main traffic artery"), "OWNER_CONFIRMED", `${OWNER} §12`),
      fact(T("Mediu comercial format", "Сформировавшаяся коммерческая среда", "An established commercial environment"), "OWNER_CONFIRMED", `${OWNER} §12`),
      fact(T("Transport public în apropiere", "Общественный транспорт рядом", "Public transport close by"), "OWNER_CONFIRMED", `${OWNER} §12`),
      fact(T("Vizibilitate ridicată a fațadei", "Высокая визуальная заметность фасада", "A highly visible frontage"), "OWNER_CONFIRMED", `${OWNER} §12`),
    ],
    // CMS-ready (§13): filled only with new, dated measurements — null values never render
    metrics: [
      { key: "vehicles", label: T("Trafic auto", "Автомобильный поток", "Vehicle traffic"), value: null, evidence: "TO_CONFIRM", source: "New count required", asOf: null },
      { key: "pedestrians", label: T("Trafic pietonal", "Пешеходный поток", "Pedestrian traffic"), value: null, evidence: "TO_CONFIRM", source: "New count required", asOf: null },
      { key: "catchment", label: T("Populație în zona de influență", "Население зоны охвата", "Population catchment"), value: null, evidence: "TO_CONFIRM", source: "New demographic data required", asOf: null },
      { key: "stops", label: T("Stații de transport public", "Остановки общественного транспорта", "Public transport stops"), value: null, evidence: "TO_CONFIRM", source: "Verified stop list required", asOf: null },
      { key: "parking", label: T("Parcare", "Парковка", "Parking"), value: null, evidence: "TO_CONFIRM", source: "OWNER — site plan / number of spaces", asOf: null },
      { key: "drive", label: T("Zonă la distanță auto", "Зона доступности на автомобиле", "Drive-time catchment"), value: null, evidence: "TO_CONFIRM", source: "Isochrone study required", asOf: null },
      { key: "walk", label: T("Zonă pietonală", "Пешеходная зона охвата", "Walking catchment"), value: null, evidence: "TO_CONFIRM", source: "Isochrone study required", asOf: null },
      { key: "anchors", label: T("Ancore din apropiere", "Якоря поблизости", "Nearby anchors"), value: null, evidence: "TO_CONFIRM", source: "Verified list required", asOf: null },
    ],
    // §12–14: background evidence only — never rendered as a current metric
    internal: [
      { key: "artery", text: "Bd. Moscova considered the main traffic artery of the district.", evidence: "HISTORICAL_ANALYSIS", source: "Historical Rîșcani market study", publish: false },
      { key: "stop", text: "A public transport stop and an intersection located close by.", evidence: "HISTORICAL_ANALYSIS", source: "Historical Rîșcani market study", publish: false },
      { key: "population", text: "Dense residential population estimated within the surrounding area.", evidence: "HISTORICAL_ANALYSIS", source: "Historical Rîșcani market study", publish: false },
      { key: "vehicles", text: "≈ 45,000 vehicles / day (historical traffic estimate).", evidence: "HISTORICAL_ANALYSIS", source: "Historical Rîșcani market study", publish: false },
      { key: "pedestrians", text: "≈ 5,000 pedestrians / day (estimate in the commercial offer) — removed from public pages 2026-11-06.", evidence: "HISTORICAL_ANALYSIS", source: "Commercial offer Moscova 20", publish: false },
    ],
    internalNote: "CURRENT TRAFFIC / DEMOGRAPHY requires new validation before any figure is published.",
  },

  area: {
    propertyLine: T("Întregul imobil — 704 m²; 78 m² sunt deja ocupați.", "Объект целиком — 704 м²; 78 м² уже заняты.", "The whole property is 704 m²; 78 m² are already occupied."),
    // never marketed as confirmed — the page adds «уточняется» from the evidence class
    groundOnly: fact(T("Închirierea doar a parterului", "Аренда только 1-го этажа", "Leasing the ground floor only"), "TO_CONFIRM", `${OWNER} §17`),
  },

  access: [
    { key: "customer", label: T("Intrarea clienților", "Вход для клиентов", "Customer entrance"), value: T("Intrare separată din stradă, prin terasă: scări și rampă.", "Отдельный вход с улицы через террасу: лестница и пандус.", "A separate street entrance through the terrace: steps and a ramp."), state: "ready", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4, §7 · ${PHOTO} · ${PLANS}` },
    { key: "service", label: T("Intrarea de serviciu", "Служебный вход", "Service entrance"), value: T("Din curte: rampă de descărcare.", "Со стороны двора: разгрузочная рампа.", "From the courtyard: a loading ramp."), state: "ready", evidence: "OWNER_CONFIRMED", source: `${TECH} · ${PLANS}` },
    { key: "delivery", label: T("Primirea și depozitarea mărfii", "Приём и хранение товара", "Goods delivery and storage"), value: T("Primirea mărfii dinspre bulevard și dinspre curte; depozitarea — în zona comercială și în zona intermediară de descărcare.", "Приём товара со стороны бульвара и двора; хранение — в торговой зоне и в промежуточной зоне разгрузки.", "Goods arrive from the boulevard and from the courtyard; storage is in the trading zone and the intermediate unloading area."), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
    { key: "parking", label: T("Parcare", "Парковка", "Parking"), value: T("11 locuri de parcare.", "11 парковочных мест.", "11 parking spaces."), state: "ready", evidence: "OWNER_CONFIRMED", source: `${TECH} — not exclusive / reserved / free / 24-7 unless confirmed` },
    { key: "signage", label: T("Firmă", "Вывеска", "Signage"), value: T("Firmă luminoasă sau panou luminos — după un proiect separat aprobat și cu autorizațiile necesare.", "Световая вывеска или световая панель — по отдельному согласованному проекту и с необходимыми разрешениями.", "An illuminated sign or light panel — under a separate approved design and with the required permits."), state: "confirm", evidence: "OWNER_CONFIRMED", source: TECH },
    { key: "exits", label: T("Ieșiri", "Выходы", "Exits"), value: T("4 ieșiri, dintre care 2 spre bulevard și 1 spre curte.", "4 выхода, в том числе 2 к бульвару и 1 во двор.", "4 exits, including 2 to the boulevard and 1 to the courtyard."), state: "ready", evidence: "OWNER_CONFIRMED", source: `${TECH} — 4 exits total; 3 specifically described by OWNER — 4th exit role/location TO_CONFIRM` },
  ],

  engineering: {
    rows: [
      { key: "power", label: T("Alimentare electrică", "Электроснабжение", "Power"), value: T("3 faze · 38 kW conform documentelor", "3 фазы · 38 кВт по документам", "3 phases · 38 kW documented"), state: "ready", evidence: "DOCUMENT_CONFIRMED", source: `${OWNER} §4 · ${NET}` },
      { key: "reserve", label: T("Rezervă de putere", "Резерв мощности", "Spare power capacity"), value: T("Se clarifică pentru formatul dumneavoastră", "Уточняется под ваш формат", "To be confirmed for your format"), state: "confirm", evidence: "TO_CONFIRM", source: `${OWNER} §19` },
      { key: "heating", label: T("Încălzire", "Отопление", "Heating"), value: T("Termoelectrica; calorifere pe ambele niveluri", "Termoelectrica; радиаторы на обоих уровнях", "Termoelectrica; radiators on both levels"), state: "ready", evidence: "OWNER_CONFIRMED", source: `${TECH_FINAL} · ${OWNER} §4 · ${PHOTO} · ${NET}` },
      { key: "ventilation", label: T("Ventilație și climatizare", "Вентиляция и кондиционирование", "Ventilation and air conditioning"), value: T("Parter — sisteme split; nivel inferior — climatizare pe canale; ventilație prevăzută", "Первый этаж — сплит-системы; нижний уровень — канальное кондиционирование; вентиляция предусмотрена", "Ground floor — split systems; lower ground floor — ducted air-conditioning; ventilation provided for"), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
      { key: "extraction", label: T("Evacuarea aerului", "Вытяжка", "Extraction"), value: T("Se evaluează în funcție de conceptul comercial al chiriașului", "Оценивается под конкретную коммерческую концепцию", "Assessed for the specific commercial concept"), state: "confirm", evidence: "OWNER_CONFIRMED", source: TECH },
      { key: "water", label: T("Apă și canalizare", "Водоснабжение и канализация", "Water and drainage"), value: T("Conectate: 3 grupuri sanitare", "Подключены: 3 санузла", "Connected: 3 toilets"), state: "ready", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${NET} · ${TECH} · ${TECH_FINAL}` },
      { key: "cleaning", label: T("Spațiu gospodăresc", "Хозяйственное помещение", "Utility room"), value: T("Spațiu gospodăresc separat pentru serviciul de curățenie și inventarul aferent.", "Отдельное хозяйственное помещение для клининга и уборочного инвентаря.", "A dedicated utility room for cleaning services and equipment."), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
      { key: "internet", label: T("Curenți slabi și internet", "Слаботочные сети и интернет", "Data networks and internet"), value: T("Traseele există; internetul îl conectează chiriașul", "Трассы есть; интернет арендатор подключает сам", "Routes in place; the tenant connects the internet"), state: "tenant", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4, §18` },
      { key: "fire", label: T("Securitate la incendiu", "Пожарная безопасность", "Fire safety"), value: T("Ieșiri în mai multe direcții: 2 spre bulevard, 1 spre curte", "Выходы в нескольких направлениях: 2 к бульвару, 1 во двор", "Exits in several directions: 2 to the boulevard, 1 to the courtyard"), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
      { key: "security", label: T("Pază", "Охрана", "Security"), value: T("Justar", "Justar", "Justar"), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH_FINAL },
      { key: "lighting", label: T("Iluminat", "Освещение", "Lighting"), value: T("Puncte de racord pregătite pentru nivelul de iluminare cerut de concept", "Выводы под светильники подготовлены под требуемый уровень освещённости концепции", "Connection points prepared for the illumination level the concept requires"), state: "ready", evidence: "OWNER_CONFIRMED", source: TECH },
    ],
    note: T("Pentru cafenea sau restaurant, hota și puterea se confirmă pentru conceptul concret.", "Для кафе или ресторана вытяжку и мощность подтверждаем под конкретную концепцию.", "For a café or restaurant, extraction and power are confirmed for the specific concept."),
  },

  readiness: {
    confirmTitle: T("Clarificăm pentru afacerea dumneavoastră", "Уточняем под ваш бизнес", "To be confirmed for your business"),
    confirm: [
      fact(T("Evacuarea aerului", "Вытяжка", "Extraction"), "TO_CONFIRM", OWNER),
      fact(T("Rezerva de putere", "Резерв мощности", "Spare power capacity"), "TO_CONFIRM", OWNER),
      fact(T("Formatul firmei luminoase", "Формат вывески", "Signage format"), "TO_CONFIRM", OWNER),
      fact(T("Închirierea doar a parterului", "Аренда только 1-го этажа", "Leasing the ground floor only"), "TO_CONFIRM", OWNER),
      fact(T("Compatibilitatea tehnică cu formatul dumneavoastră", "Техническая совместимость с вашим форматом", "Technical fit with your format"), "TO_CONFIRM", OWNER),
      fact(T("Programul de lucru", "Режим работы", "Opening hours"), "TO_CONFIRM", OWNER),
      fact(T("Regulile terasei", "Правила использования террасы", "Terrace rules"), "TO_CONFIRM", OWNER),
      fact(T("Autorizații pentru activitatea dumneavoastră", "Разрешения под ваш вид деятельности", "Permits for your activity"), "TO_CONFIRM", OWNER),
      fact(T("Dotarea cu corpuri de iluminat", "Комплектация освещения", "Light fittings"), "TO_CONFIRM", PHOTO),
    ],
    costTitle: T("Ce presupune lansarea", "Из чего складывается запуск", "What opening involves"),
    cost: [
      { key: "capital", label: T("Lucrări capitale de construcție", "Капитальные строительные работы", "Capital building works"), state: "done", note: T("În mare parte executate", "В основном выполнены", "Largely complete") },
      { key: "fitout", label: T("Amenajare pentru concept", "Отделка под концепцию", "Fit-out for the concept"), state: "concept", note: T("În funcție de concept", "По концепции", "Depends on the concept") },
      { key: "equipment", label: T("Echipamente", "Оборудование", "Equipment"), state: "tenant", note: T("Chiriașul", "Арендатор", "Tenant") },
      { key: "branding", label: T("Branding și firmă", "Брендинг и вывеска", "Branding and signage"), state: "tenant", note: T("Chiriașul", "Арендатор", "Tenant") },
      { key: "engineering", label: T("Instalații speciale", "Специальные инженерные системы", "Specialist building services"), state: "if-needed", note: T("Dacă formatul o cere", "Если требует формат", "If the format needs it") },
      { key: "it", label: T("IT și comunicații", "IT и связь", "IT and communications"), state: "tenant", note: T("Chiriașul", "Арендатор", "Tenant") },
    ],
  },

  terms: {
    title: T("Condiții de închiriere", "Условия аренды", "Lease terms"),
    // OWNER R6 (2026-11-12): the two rates are published; every other term still follows the first check of the business format
    pending: T("Tarifele, garanția, regimul utilităților și indexarea sunt publicate. Celelalte condiții — după o primă verificare a formatului afacerii.", "Ставки, депозит, порядок коммунальных платежей и индексация опубликованы. Остальные условия — после первичной проверки формата бизнеса.", "The rates, deposit, utility terms and indexation are published. The other terms are discussed after a first check of the business format."),
    // what the proposal answers — topics only, never values (AGENTS.md: no public rent or payment terms)
    // OWNER «CORRECTIVE PASS R8» §02 (2026-11-13): the deposit and the utilities / operating-expense regime are published terms now — not topics
    covers: [T("perioada de amenajare", "период на отделку", "fit-out period"), T("durata contractului", "срок договора", "lease term"), T("firma luminoasă", "вывеска", "signage"), T("starea la predare", "состояние при передаче", "handover condition")],
    // structured, rendered only when the OWNER confirms a value AND approves it for publication
    rows: [
      // OWNER DECISION R6 / R7 (2026-11-12): the rates are confirmed and published — values from src/data/moscova-20-commercial.ts, never typed here
      { key: "rent", label: T("Tariful de închiriere", "Ставка аренды", "Rent"), value: { ro: ratesLine("ro"), ru: ratesLine("ru"), en: ratesLine("en") }, evidence: "OWNER_CONFIRMED", source: "OWNER mandates R6 / R7, 2026-11-12 — src/data/moscova-20-commercial.ts", publish: true },
      { key: "vat", label: T("TVA", "НДС", "VAT"), value: T("Tarifele nu includ TVA.", "Ставки указаны без НДС.", "Rates exclude VAT."), evidence: "OWNER_CONFIRMED", source: "OWNER mandates R6 / R7, 2026-11-12", publish: true },
      // OWNER «CORRECTIVE PASS R8» §02 + GO correction (2026-11-13): utilities at actual charges + 15 % of the utility cost for administration and engineering-network maintenance; other operating expenses by the lease
      { key: "utilities", label: commercialCopy.utilitiesRowLabel, value: commercialCopy.utilitiesTerm, evidence: "OWNER_CONFIRMED", source: "OWNER «CORRECTIVE PASS R8» §02, 2026-11-13 — src/data/moscova-20-commercial.ts", publish: true },
      { key: "security", label: T("Pază și întreținere", "Охрана и обслуживание", "Security and maintenance"), value: null, evidence: "TO_CONFIRM", source: OWNER, publish: false },
      { key: "fitout", label: T("Perioada de amenajare · vacanța de chirie", "Период на отделку · арендные каникулы", "Fit-out period · rent-free"), value: null, evidence: "TO_CONFIRM", source: "Mentioned in the offer — not confirmed", publish: false },
      { key: "deposit", label: commercialCopy.depositLabel, value: commercialCopy.depositTerm, evidence: "OWNER_CONFIRMED", source: "OWNER «CORRECTIVE PASS R8» §02, 2026-11-13 — src/data/moscova-20-commercial.ts", publish: true },
      { key: "indexation", label: T("Indexare", "Индексация", "Indexation"), value: commercialCopy.indexation, evidence: "OWNER_CONFIRMED", source: "OWNER addendum «Ежегодная индексация арендной платы», 2026-11-12 — wording as supplied; no percentage", publish: true },
      { key: "term", label: T("Durata minimă", "Минимальный срок", "Minimum term"), value: null, evidence: "TO_CONFIRM", source: "The 2026 offer states a minimum term — not confirmed as current", publish: false },
      { key: "handover", label: T("Starea la predare", "Состояние при передаче", "Handover condition"), value: null, evidence: "TO_CONFIRM", source: OWNER, publish: false },
      { key: "signage", label: T("Firma luminoasă", "Вывеска", "Signage"), value: null, evidence: "TO_CONFIRM", source: `${OWNER} §19`, publish: false },
    ],
  },

  plans: {
    kicker: T("Planuri și suprafețe", "Планы и площади", "Plans and areas"),
    title: T("Cum sunt organizați {area}.", "Как устроены {area}.", "How the {area} is laid out."),
    levels: [
      {
        key: "ground",
        tab: T("Parter", "Первый этаж", "Ground floor"),
        label: T("Parter", "Первый этаж", "Ground floor"),
        // level mark as on the drawing «Plan parter, cota +0.000» (OWNER plan replacement pass 2026-11-09)
        mark: "+0,000",
        drawing: { photo: "planGround", pdf: publicAsset(`${dir}/plans/moscova-20-plan-parter-0000.pdf`) },
        zones: [
          zone("hall-ground", "1", "sales", T("Sală comercială", "Торговый зал", "Sales area"), 195.46, rect(12650, 0, 29800, 10600), [22200, 3600]),
          zone("corridor", "2", "corridor", T("Coridor · intrare de serviciu", "Коридор · служебный вход", "Corridor · service entrance"), 30.5, rect(24400, -12800, 27700, 0), [25300, -9600]),
          zone("wc-ground", "3", "wc", T("Grupuri sanitare și încăperi auxiliare", "Санузлы и подсобные помещения", "Toilets and utility rooms"), 6.5, rect(26100, -6600, 27700, -2800), [26900, -4700]),
          zone("ramp", "4", "ramp", T("Rampa intrării de serviciu", "Пандус служебного входа", "Service entrance ramp"), 8.5, rect(24400, -15100, 27700, -12800), [26050, -13950]),
          zone("terrace", "5", "terrace", T("Terasă", "Терраса", "Terrace"), 91.03, rect(12650, 10800, 31400, 16000), [16200, 13500]),
          zone("stair-west-g", null, "stair", stairLabel, null, stairWest),
          zone("stair-east-g", null, "stair", stairLabel, null, stairEast),
        ],
        marks: [
          { key: "customer", kind: "customer", label: T("Intrarea clienților", "Вход для клиентов", "Customer entrance"), at: [21700, 10700], dir: "up" },
          { key: "street", kind: "street", label: T("De pe trotuar: scări și rampă", "С тротуара: лестница и пандус", "From the pavement: steps and a ramp"), at: [21700, 16300], dir: "up" },
          { key: "service", kind: "service", label: T("Intrarea de serviciu", "Служебный вход", "Service entrance"), at: [26050, -15400], dir: "down" },
        ],
        columns: grid([0, 5600, 10600], [12650, 17900, 23700, 29800]),
      },
      {
        key: "lower",
        tab: T("Nivel inferior", "Нижний уровень", "Lower ground floor"),
        label: T("Nivel inferior", "Нижний уровень", "Lower ground floor"),
        // level marks as on the drawing «Plan cota −2.950, −3.300» (the auxiliary rooms sit at −3,300)
        mark: "−2,950 / −3,300",
        drawing: { photo: "planLower", pdf: publicAsset(`${dir}/plans/moscova-20-plan-demisol-2950-3300.pdf`) },
        zones: [
          zone("hall-lower", "1", "sales", T("Sală comercială", "Торговый зал", "Sales area"), 263.4, [[0, 0], [29800, 0], [29800, 10600], [12650, 10600], [12650, 5600], [0, 5600]], [8000, 2800]),
          zone("aux-lower", "2", "aux", T("Încăpere auxiliară", "Вспомогательное помещение", "Auxiliary room"), 20.97, rect(24800, -4600, 29100, -500), [26950, -2550]),
          zone("tech-lower", "3", "tech", T("Încăpere tehnică", "Техническое помещение", "Technical room"), 6.59, rect(22800, -4600, 24800, -500), [23800, -2550]),
          zone("wc-lower", "4", "wc", T("Grup sanitar", "Санузел", "Toilet"), 2.74, rect(29100, -4600, 30600, -2800), [29850, -3700]),
          zone("stair-west-l", null, "stair", stairLabel, null, stairWest),
          zone("stair-east-l", null, "stair", stairLabel, null, stairEast),
        ],
        marks: [],
        columns: [...grid([0, 5600], [0, 5950, 11900, 17900, 23700, 29800]), ...grid([10600], [12650, 17900, 23700, 29800])],
      },
    ],
    schemeTab: T("Schema generală", "Общая схема", "Overview"),
    // OWNER plan replacement pass 2026-11-09: the drawings themselves are shown — never «схема»
    note: T("Planurile — anexele nr. 1 și nr. 2 la contractul de locațiune, scara 1:100; suprafețele — conform explicației încăperilor de pe planuri.", "Планы — приложения № 1 и № 2 к договору аренды, масштаб 1:100; площади — по экспликации на чертежах.", "The plans are annexes no. 1 and no. 2 to the lease agreement, scale 1:100; the areas follow the room schedules on the drawings."),
    source: PLANS,
    marks: { ground: "+0,000", lower: "−2,950 / −3,300", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
  },

  // OWNER «MOSCOVA 20 — REWRITE THE BASIC WORKS / READINESS BLOCK» (2026-11-10): one idea — the premises already have the
  // base infrastructure; the tenant invests in its own format, not in starting the property from zero. PROPERTY BASE (what
  // the premises provide) and TENANT FIT-OUT (what depends on the concept) never mix; never turnkey, never «no further cost».
  capex: {
    kicker: T("Pregătirea spațiului", "Готовность помещения", "Readiness of the premises"),
    title: T("Investiți în afacerea dumneavoastră,\nnu în pregătirea spațiului.", "Вкладывайте в свой бизнес,\nа не в подготовку помещения.", "Invest in your business,\nnot in preparing the premises."),
    lead: T("Sistemele inginerești principale și infrastructura de bază sunt deja prevăzute. Vă rămâne să adaptați spațiul la formatul afacerii, să instalați echipamentele și mobilierul și să amenajați interiorul.", "Основные инженерные системы и базовая инфраструктура уже предусмотрены. Вам остаётся адаптировать пространство под формат бизнеса, установить оборудование, мебель и оформить интерьер.", "The main building systems and the base infrastructure are already in place. What remains is to adapt the space to your business format, install equipment and furniture, and fit out the interior."),
    photo: "intLowerDepth",
    readyTitle: T("Deja prevăzut", "Уже предусмотрено", "Already provided"),
    ready: [
      fact(T("Suprafețe de finisaj de bază", "Базовые отделочные поверхности", "Basic finishes"), "OWNER_CONFIRMED", `${COMPACT} §1 · ${PHOTO}`),
      fact(T("Infrastructura inginerească", "Инженерная инфраструктура", "Engineering infrastructure"), "OWNER_CONFIRMED", `${COMPACT} §1 · ${OWNER} §4 · ${TECH}`),
      fact(T("Încălzire", "Отопление", "Heating"), "OWNER_CONFIRMED", `${OWNER} §4 · ${TECH_FINAL}`),
      fact(T("Ventilație și climatizare", "Вентиляция и кондиционирование", "Ventilation and air conditioning"), "OWNER_CONFIRMED", TECH),
      fact(T("3 grupuri sanitare", "3 санузла", "3 toilets"), "OWNER_CONFIRMED", `${TECH} · ${TECH_FINAL}`),
      fact(T("Spațiu gospodăresc separat", "Хозяйственное помещение", "A dedicated utility room"), "OWNER_CONFIRMED", `${TECH} · ${TECH_FINAL}`),
      fact(T("Scări și intrări", "Лестницы и входные группы", "Stairs and entrances"), "OWNER_CONFIRMED", `${COMPACT} §1 · ${PHOTO} · ${PLANS}`),
      fact(T("Puncte de racord pentru iluminat", "Точки подключения освещения", "Lighting connection points"), "OWNER_CONFIRMED", TECH),
      fact(T("Zonă de descărcare", "Зона разгрузки", "A loading area"), "OWNER_CONFIRMED", TECH),
      fact(T("Rampă dinspre curte", "Рампа со стороны двора", "A courtyard-side ramp"), "OWNER_CONFIRMED", `${TECH} · ${PLANS}`),
    ],
    tenantTitle: T("Se adaptează formatului dumneavoastră", "Адаптируется под ваш формат", "To be adapted to your format"),
    // concept-dependent items — never a statement of who pays for or performs the fit-out
    tenant: [
      fact(T("Planificarea și zonarea", "Планировка и зонирование", "Layout and zoning"), "OWNER_CONFIRMED", READINESS),
      fact(T("Echipamente comerciale sau de servicii", "Торговое или сервисное оборудование", "Retail or service equipment"), "OWNER_CONFIRMED", READINESS),
      fact(T("Mobilier și interior", "Мебель и интерьер", "Furniture and interior"), "OWNER_CONFIRMED", READINESS),
      fact(T("Iluminat și corpuri de iluminat", "Освещение и светильники", "Lighting and fixtures"), "OWNER_CONFIRMED", READINESS),
      fact(T("Evacuarea aerului pentru conceptul concret", "Вытяжка под конкретную концепцию", "Extraction for the specific concept"), "OWNER_CONFIRMED", READINESS),
      fact(T("Amplasarea echipamentelor", "Размещение оборудования", "Equipment placement"), "OWNER_CONFIRMED", READINESS),
      fact(T("Firmă și panou luminos — după un proiect de design separat aprobat și cu autorizațiile necesare", "Вывеска и световое панно — по отдельному согласованному дизайн-проекту и с необходимыми разрешениями", "Signage and a light panel — under a separate approved design and with the required permits"), "OWNER_CONFIRMED", READINESS),
    ],
    principle: {
      text: T("Mai întâi verificăm fezabilitatea tehnică a conceptului dumneavoastră — apoi discutăm condițiile comerciale.", "Сначала проверяем техническую реализуемость вашей концепции — затем обсуждаем коммерческие условия.", "First we check the technical feasibility of your concept — then we discuss commercial terms."),
      by: T("Directorul tehnic și arhitectul MEGAPARC vă evaluează conceptul înainte de semnarea contractului.", "Технический директор и архитектор MEGAPARC оценивают вашу концепцию до подписания договора.", "MEGAPARC’s Technical Director and Architect review your concept before the lease is signed."),
    },
  },

  story: {
    kicker: T("Fotografii", "Фотографии", "Photographs"),
    title: T("Spațiul așa cum este astăzi.", "Пространство таким, какое оно есть сегодня.", "The space as it is today."),
    // OWNER «PHOTO SECTION» copy fix (2026-11-10): authenticity of the premises as the base for the tenant concept — no word on processing
    lead: T("Spațiu real. Stare reală. Baza pentru conceptul dumneavoastră.", "Реальное пространство. Реальное состояние. Основа для вашей концепции.", "Real space. Real condition. The base for your concept."),
    // OWNER art direction 2026-11-09 §11 + card & air pass §15: the four best first — ADDRESS · LIGHT · SPACE · CONNECTION — then ARRIVAL · READY BASE in «Смотреть все фотографии» (crops only)
    frames: [
      // R3.2 §17 (OWNER 2026-11-10): the elevated frontage frame belongs to the rejected aerial set (roof plane cut, the
      // facade running off the frame, neighbour lettering) — never a large tile; the address is shown at street level
      { key: "address", no: "01", shot: { photo: "entranceProcessed", position: "24% 60%" }, label: T("Adresa", "Адрес", "Address"), caption: T("Prima linie a bulevardului Moscova: intrarea de pe trotuar — scări, rampă, ușă de sticlă.", "Первая линия бульвара Москова: вход с тротуара — лестница, пандус, стеклянная дверь.", "Directly on Moscova Boulevard: the entrance from the pavement — steps, a ramp, a glass door.") },
      { key: "light", no: "02", shot: { photo: "intGroundGlazing", position: "50% 50%" }, label: T("Lumina", "Свет", "Light"), caption: T("Vitrina continuă spre bulevard: sala se vede de pe trotuar.", "Сплошное остекление к бульвару: зал виден с тротуара.", "Continuous glazing to the boulevard: the hall is visible from the pavement.") },
      { key: "space", no: "03", shot: { photo: "intGroundHall", position: "50% 50%" }, label: T("Spațiul", "Пространство", "Space"), caption: T("Săli deschise cu stâlpi pe o rețea regulată.", "Открытые залы с колоннами по регулярной сетке.", "Open halls with columns on a regular grid.") },
      { key: "connection", no: "04", shot: { photo: "intStairDetail", position: "60% 50%" }, label: T("Legătura dintre niveluri", "Связь уровней", "Between the levels"), caption: T("Scara interioară leagă parterul de nivelul inferior.", "Внутренняя лестница соединяет первый этаж и нижний уровень.", "The internal staircase joins the ground floor and the lower ground floor.") },
      { key: "lower", no: "05", shot: { photo: "intLowerColumns", position: "50% 50%" }, label: T("Nivelul inferior", "Нижний уровень", "Lower ground floor"), caption: T("Nivelul inferior: o sală lungă cu pardoseală finisată și climatizare.", "Нижний уровень: длинный зал с готовым полом и кондиционированием.", "The lower ground floor: a long hall with a finished floor and air conditioning.") },
      { key: "base", no: "06", shot: { photo: "intLowerExit", position: "50% 45%" }, label: T("Instalații", "Инженерные системы", "Engineering"), caption: T("Trasee de ventilație, încălzire, ieșiri marcate — deja existente.", "Воздуховоды, отопление, указатели выходов — уже есть.", "Ducts, heating, marked exits — already in place.") },
    ],
  },

  lens: {
    kicker: T("Formatul dumneavoastră", "Ваш формат", "Your format"),
    title: T("Ce afacere luați în considerare?", "Какой бизнес вы рассматриваете?", "What kind of business are you considering?"),
    lead: T("Același spațiu poate fi privit diferit — în funcție de formatul dumneavoastră, de traseul clienților și de cerințele operaționale. Alegeți varianta ca să vedeți la ce merită să fiți atenți tocmai în cazul dumneavoastră.", "Одно и то же помещение можно рассматривать по-разному — в зависимости от вашего формата, клиентского сценария и операционных требований. Выберите вариант, чтобы увидеть, на что стоит обратить внимание именно в вашем случае.", "The same space can be read in different ways — depending on your format, your client journey and your operating requirements. Choose an option to see what to look out for in your case."),
    evidenceTitle: T("De ce se poate potrivi formatul", "Почему формат может подойти", "Why the format may fit"),
    checksTitle: T("Ce este important de verificat înainte de decizie", "Что важно проверить до принятия решения", "What to check before you decide"),
    scenarioNote: T("Scenariu posibil de organizare", "Возможный сценарий организации", "A possible way to organise it"),
    honesty: T("Dacă imobilul se potrivește ca locație și format, următorul pas este verificarea fezabilității tehnice a scenariului dumneavoastră.", "Если объект подходит по локации и формату, следующим шагом проверим техническую реализуемость вашего сценария.", "If the property suits you in location and format, the next step is to check the technical feasibility of your scenario."),
    regulated: T("Pentru formatele reglementate — clinici, servicii medicale, alimentație publică și alte activități — se verifică suplimentar cerințele tehnice speciale și cele de autorizare.", "Для регулируемых форматов — клиники, медицинских услуг, общепита и других видов деятельности — дополнительно проверяются специальные технические и разрешительные требования.", "For regulated formats — clinics, medical services, food service and other activities — special technical and permit requirements are checked as well."),
    formats: [
      {
        key: "retail",
        label: T("Retail", "Ритейл", "Retail"),
        question: T("Mă vor observa?", "Увидят ли меня?", "Will they notice me?"),
        evidence: [
          { title: T("Vitrina se vede din stradă", "Витрина просматривается с улицы", "The shop window is visible from the street"), text: T("Vitrina continuă face punctul de vânzare vizibil dinspre bulevard.", "Сплошное остекление помогает сделать торговую точку заметной со стороны бульвара.", "Continuous glazing makes the shop visible from the boulevard."), ref: "photos", evidence: "OWNER_CONFIRMED", source: PHOTO },
          { title: T("Intrarea este clară pentru client", "Вход понятен клиенту", "The entrance is clear to customers"), text: T("Traseul de pe trotuar până în spațiu este ușor de urmat, fără un parcurs complicat prin clădire.", "Маршрут от тротуара к помещению понятен: проходить через здание не нужно.", "The route from the pavement into the space reads at a glance, with no complicated path through the building."), ref: "tech", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${PHOTO}` },
          { title: T("Cartier rezidențial consacrat", "Сложившийся жилой район", "An established residential district"), text: T("Împrejurimile creează un public local constant pentru cumpărături și servicii zilnice.", "Окружение создаёт постоянную местную аудиторию для повседневных покупок и услуг.", "The surroundings create a steady local audience for everyday shopping and services."), ref: "location", evidence: "OWNER_CONFIRMED", source: `${OWNER} §12` },
          { title: T("Transport public în apropiere", "Общественный транспорт рядом", "Public transport close by"), text: T("Stațiile și rutele simplifică accesul pentru cumpărători și personal.", "Остановки и маршруты упрощают доступ покупателям и персоналу.", "Stops and routes make access easy for shoppers and staff."), ref: "location", evidence: "OWNER_CONFIRMED", source: `${OWNER} §12 · 8 routes at stops within 350 m — current OSM research` },
        ],
        checks: [
          T("formatul și dimensiunile firmei luminoase", "формат и размеры вывески", "the signage format and size"),
          T("vizibilitatea vitrinei și a intrării", "заметность витрины и входа", "how visible the window and entrance are"),
          T("traseul clientului de pe trotuar", "маршрут клиента с тротуара", "the customer's route from the pavement"),
          T("accesul transportului de marfă", "подъезд грузового транспорта", "delivery vehicle access"),
          T("orele de descărcare", "часы разгрузки", "unloading hours"),
          T("programul de lucru", "режим работы", "opening hours"),
          T("conformitatea spațiului cu cerințele formatului", "соответствие помещения требованиям формата", "how the space meets the format's requirements"),
        ],
        closing: T("Dacă locația și formatul se potrivesc, următorul pas este verificarea tehnică și comercială a scenariului de funcționare.", "Если локация подходит вашему формату, следующий шаг — техническая и коммерческая проверка сценария.", "If the location and the format match, the next step is a technical and commercial check of how the business will run."),
        overlay: {
          photo: "intGroundGlazing",
          evidence: "DEMO",
          source: SCENARIO,
          zones: [
            { label: T("Vitrina", "Витрина", "Shop window"), shape: [[262, 168], [838, 330], [838, 712], [262, 800]], at: [520, 470] },
            { label: T("Sala principală", "Основной зал", "Main hall"), shape: [[0, 905], [600, 868], [1000, 790], [1600, 812], [1600, 1066], [0, 1066]], at: [1040, 940] },
            { label: T("Zona de serviciu · nivel inferior", "Подсобная зона · нижний уровень", "Back of house · lower ground floor"), shape: [[338, 808], [770, 772], [850, 792], [604, 862]], at: [600, 822] },
          ],
        },
      },
      {
        key: "showroom",
        label: T("Showroom", "Шоурум", "Showroom"),
        question: T("Se poate prezenta bine produsul aici?", "Можно ли здесь хорошо показать продукт?", "Can the product be shown well here?"),
        evidence: [
          { title: T("Spațiu deschis", "Открытое пространство", "The space reads as open"), text: T("Planul deschis permite o prezentare clară a produsului.", "Такая планировка позволяет выстроить понятную презентацию продукта.", "The open layout allows a clear presentation of the product."), ref: "photos", evidence: "OWNER_CONFIRMED", source: PHOTO },
          { title: T("Există potențial de zonare", "Есть потенциал для зонирования", "There is room for zoning"), text: T("Expoziția, consultanța și partea auxiliară se pot separa.", "Можно разделить экспозицию, консультационную и вспомогательную части.", "Display, consultation and support areas can be kept apart."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
          { title: T("Traseu comod pentru client", "Удобный клиентский маршрут", "A comfortable client route"), text: T("Intrarea și logica interioară permit un scenariu de vizită coerent.", "Вход и планировка позволяют выстроить понятный маршрут посетителя.", "The entrance and the layout allow a clear, logical route through the space."), ref: "tech", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${PLANS}` },
          { title: T("Locația se potrivește vizitelor planificate", "Локация подходит для целевых визитов", "The location suits planned visits"), text: T("Spațiul poate primi atât vizite programate, cât și fluxul natural de clienți.", "Объект можно использовать и для посещений по записи, и для естественного клиентского потока.", "The property can serve both appointments and passing trade."), ref: "location", evidence: "OWNER_CONFIRMED", source: `${OWNER} §12` },
        ],
        checks: [
          T("traseul clientului", "клиентский маршрут", "the client route"),
          T("calitatea luminii naturale", "качество естественного света", "the quality of daylight"),
          T("posibilitatea de a organiza expoziția", "возможность организации экспозиции", "how the display can be organised"),
          T("zonarea spațiului", "зонирование помещения", "the zoning of the space"),
          T("locul pentru zona de discuții / consultanță", "место для переговорной / консультационной зоны", "room for a meeting / consultation area"),
          T("comoditatea accesului auto", "удобство подъезда", "car access"),
          T("cerințele tehnice ale formatului", "технические требования формата", "the format's technical requirements"),
        ],
        closing: T("Pentru un showroom contează nu doar spațiul, ci și felul în care clientul intră, se mișcă prin el și percepe produsul.", "Для шоурума важно не только само помещение, но и то, как клиент входит, двигается по нему и воспринимает продукт.", "For a showroom, what matters is not only the space but how the client enters, moves through it and experiences the product."),
        overlay: {
          photo: "intLowerColumns",
          evidence: "DEMO",
          source: SCENARIO,
          zones: [
            { label: T("Expoziție", "Экспозиция", "Display"), shape: [[300, 1010], [1340, 1010], [1120, 712], [530, 712]], at: [830, 880] },
            { label: T("Zona clienților", "Клиентская зона", "Client area"), shape: [[540, 700], [1110, 700], [1035, 620], [640, 620]], at: [835, 655] },
            { label: T("Zona de serviciu", "Подсобная зона", "Back of house"), shape: [[655, 606], [1020, 606], [985, 568], [705, 568]], at: [840, 585] },
          ],
        },
      },
      {
        key: "service",
        label: T("Servicii pentru clienți", "Клиентский сервис", "Client service"),
        question: T("Ajung ușor clienții aici?", "Удобно ли клиентам добираться сюда?", "Is it easy for clients to get here?"),
        evidence: [
          { title: T("Transport public în apropiere", "Общественный транспорт рядом", "Public transport close by"), text: T("8 rute de transport public pe o rază de până la 350 m.", "8 маршрутов общественного транспорта в радиусе до 350 м.", "8 public transport routes within a 350 m radius."), ref: "location", evidence: "OWNER_CONFIRMED", source: `${OWNER} §12 · 8 routes at stops within 350 m — current OSM research (OWNER micro-fix 2026-11-09)` },
          { title: T("Cartier rezidențial consacrat", "Сложившийся жилой район", "An established residential district"), text: T("Un public local constant susține serviciile de zi cu zi.", "Постоянная местная аудитория поддерживает повседневные услуги.", "A steady local audience supports everyday service formats."), ref: "location", evidence: "OWNER_CONFIRMED", source: `${OWNER} §12` },
          { title: T("O intrare clară", "Понятный вход", "A clear entrance"), text: T("Traseul din stradă până în spațiu poate fi simplu și evident pentru client.", "Маршрут от улицы до помещения можно сделать простым и очевидным для клиента.", "The route from the street into the space can be simple and obvious for clients."), ref: "tech", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${PHOTO}` },
          { title: T("Partea clienților și cea de serviciu se pot separa", "Можно разделить клиентскую и служебную части", "Client and service areas can be separated"), text: T("Parterul se potrivește pentru primirea vizitatorilor, nivelul inferior — pentru funcțiile auxiliare.", "Первый этаж подходит для приёма посетителей, нижний уровень — для вспомогательных функций.", "The ground floor suits visitor reception, the lower ground floor the support functions."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
        ],
        checks: [
          T("accesul cu automobilul și cu transportul public", "доступность на автомобиле и общественном транспорте", "access by car and by public transport"),
          T("comoditatea intrării și a traseului clientului", "удобство входа и клиентского маршрута", "the entrance and the client route"),
          T("posibilitatea de a amplasa firma și semnalizarea", "возможность размещения вывески и навигации", "room for signage and wayfinding"),
          T("programul de lucru și accesul", "режим работы и доступ", "opening hours and access"),
          T("internetul și infrastructura de curenți slabi", "интернет и слаботочная инфраструктура", "internet and data-cabling infrastructure"),
          T("conformitatea cu cerințele activității concrete", "соответствие требованиям конкретного вида деятельности", "how the space meets the requirements of your specific activity"),
        ],
        closing: T("Dacă imobilul corespunde modelului dumneavoastră, următorul pas este verificarea fezabilității tehnice a scenariului înainte de semnarea contractului.", "Если объект соответствует вашей модели, следующим шагом нужно проверить техническую реализуемость сценария до подписания договора.", "If the property fits your model, the next step is to check the technical feasibility of your scenario before signing."),
        overlay: {
          photo: "intLowerWide",
          evidence: "DEMO",
          source: SCENARIO,
          zones: [
            { label: T("Recepție", "Ресепшен", "Reception"), shape: [[860, 650], [1150, 650], [1205, 805], [880, 822]], at: [1020, 735] },
            { label: T("Zona clienților", "Клиентская зона", "Client area"), shape: [[0, 808], [830, 790], [985, 1066], [0, 1066]], at: [420, 925] },
            { label: T("Zona de serviciu", "Служебная зона", "Service area"), shape: [[330, 566], [646, 562], [664, 604], [318, 610]], at: [490, 586] },
          ],
        },
      },
      {
        key: "office",
        label: T("Birou · centru pentru clienți", "Офис · клиентский центр", "Office · customer centre"),
        // set by hand: the automatic typesetting glued «и для команды,» into one unbreakable run that broke mid-word in the narrow question column
        question: { ro: "Se potrivește spațiul și pentru echipă, și pentru clienți?", ru: "Подходит ли пространство и\u00a0для\u00a0команды, и\u00a0для\u00a0клиентов?", en: "Does the space work for the team and for clients alike?" },
        evidence: [
          { title: T("Spațiul se poate împărți pe funcții", "Пространство можно разделить по функциям", "The space can be divided by function"), text: T("Există potențial pentru zone de lucru, pentru clienți și auxiliare.", "Есть потенциал для организации рабочих, клиентских и вспомогательных зон.", "There is room to organise work, client and support areas."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
          { title: T("Partea pentru clienți poate funcționa separat", "Клиентская часть может работать отдельно", "The client area can work on its own"), text: T("Primirea vizitatorilor se poate separa de munca internă a echipei.", "Это позволяет отделить приём посетителей от внутренней работы команды.", "Visitor reception can be kept apart from the team's internal work."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
          { title: T("Potrivit pentru formatul de consultanță", "Подходит для консультационного формата", "Suited to a consultation format"), text: T("Spațiul poate găzdui întâlniri, consultații și munca zilnică a angajaților.", "Помещение можно использовать для встреч, консультаций и постоянной работы сотрудников.", "The space can host meetings, consultations and the daily work of staff."), ref: "tech", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${PLANS}` },
          { title: T("Lucrările capitale de bază sunt în mare parte realizate", "Базовые капитальные работы в основном выполнены", "The core capital works are largely complete"), text: T("Investiția chiriașului va fi necesară în primul rând pentru adaptarea spațiului la propriul format.", "Инвестиции арендатора потребуются прежде всего для адаптации пространства под собственный формат.", "The tenant's investment will be needed primarily to adapt the space to its own format."), ref: "capex", evidence: "OWNER_CONFIRMED", source: "OWNER copy correction 2026-11-10 (capex / tenant investment)" },
        ],
        checks: [
          T("separarea zonei pentru clienți de zona de lucru", "разделение клиентской и рабочей зон", "separating the client and work areas"),
          T("numărul și formatul locurilor de muncă", "количество и формат рабочих мест", "the number and type of workplaces"),
          T("zona de discuții / consultanță", "переговорная / консультационная зона", "a meeting / consultation area"),
          T("internetul și infrastructura de curenți slabi", "интернет и слаботочная инфраструктура", "internet and data-cabling infrastructure"),
          T("regimul de acces pentru angajați și clienți", "режим доступа сотрудников и клиентов", "access rules for staff and clients"),
          T("cerințele inginerești ale scenariului de birou", "инженерные требования офисного сценария", "the engineering requirements of an office scenario"),
        ],
        closing: T("Înainte de lansarea biroului verificăm planul, cerințele inginerești și traseele angajaților și ale clienților.", "Перед запуском офиса проверяем планировку, инженерные требования и сценарий движения сотрудников и клиентов.", "Before the office opens, we check the layout, the engineering requirements and how staff and clients will move through the space."),
        overlay: {
          photo: "intLowerStairHall",
          evidence: "DEMO",
          source: SCENARIO,
          zones: [
            { label: T("Zona clienților", "Клиентская зона", "Client area"), shape: [[620, 562], [1000, 552], [1078, 650], [612, 662]], at: [640, 640] },
            { label: T("Zona de lucru", "Рабочая зона", "Work area"), shape: [[0, 700], [1380, 690], [1450, 1066], [0, 1066]], at: [640, 880] },
            { label: T("Zona de serviciu", "Служебная зона", "Service area"), shape: [[1040, 540], [1342, 506], [1372, 622], [1082, 600]], at: [1330, 530] },
          ],
        },
      },
      // OWNER addendum «NEW BUSINESS FORMAT: DIRECT-TO-CONSUMER / PRODUCER STORE» (2026-11-12): the fifth scenario. The idea — a producer's
      // own outlet: direct sales, control of the range, the brand and the relationship with the buyer. Only what the property confirms
      // (glazing to the boulevard · the direct customer entrance · two levels linked by the inner stair · sales and support rooms of the
      // official plan · the service entrance from the courtyard). Never a promise of profit, of higher sales or of savings without a
      // calculation; never a statement about retail chains. A food producer is a regulated format — checked like the others.
      {
        key: "producer",
        label: T("Magazin de firmă al producătorului", "Фирменный магазин производителя", "Manufacturer's own store"),
        question: T("De la producător — direct la consumator.", "От производства — напрямую к покупателю.", "From producer to customer. Directly."),
        evidenceTitle: T("Ce oferă Moscova 20 unui magazin propriu", "Что Moscova 20 даёт собственному магазину", "What Moscova 20 offers your own store"),
        evidence: [
          { title: T("Vitrine spre bulevard", "Витрины на бульвар", "Glazing to the boulevard"), text: T("Vitrajul parterului arată produsele și brandul dinspre bulevardul Moscova.", "Остекление первого этажа показывает продукцию и бренд со стороны бульвара Москова.", "The ground-floor glazing puts the products and the brand on view from Moscova Boulevard."), ref: "photos", evidence: "OWNER_CONFIRMED", source: PHOTO },
          { title: T("Intrare directă dinspre bulevard", "Прямой вход с бульвара", "A direct entrance from the boulevard"), text: T("Cumpărătorul intră de pe trotuar — scări și rampă, fără un parcurs prin clădire.", "Покупатель входит с тротуара — лестница и пандус, без прохода через здание.", "Customers walk in from the pavement — steps and a ramp, with no path through the building."), ref: "tech", evidence: "OWNER_CONFIRMED", source: `${OWNER} §4 · ${PHOTO}` },
          { title: T("Două niveluri", "Два уровня", "Two levels"), text: T("Sala de vânzare la parter și nivelul inferior, legate prin scara interioară.", "Торговый зал на первом этаже и нижний уровень, связанные внутренней лестницей.", "A sales floor on the ground floor and the lower ground floor, linked by the internal stair."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: PLANS },
          { title: T("Suprafețe de vânzare și auxiliare", "Торговые и вспомогательные площади", "Sales and support space"), text: T("Săli de vânzare, încăperi auxiliare și intrarea de serviciu din curte pentru livrarea propriei producții.", "Торговые залы, вспомогательные помещения и служебный вход со двора для поставок собственной продукции.", "Sales areas, support rooms and the service entrance from the courtyard for deliveries of your own products."), ref: "plans", evidence: "DOCUMENT_CONFIRMED", source: `${PLANS} · ${OWNER} §7` },
        ],
        checks: [
          T("sortimentul și condițiile de păstrare a producției", "ассортимент и условия хранения продукции", "the product range and its storage conditions"),
          T("cerințele de temperatură și ventilație", "требования к температурному режиму и вентиляции", "temperature and ventilation requirements"),
          T("cerințele de autorizare pentru produsele alimentare, dacă este cazul", "разрешительные требования для продуктов питания, если применимо", "permit requirements for food products, where applicable"),
          T("graficul și volumul livrărilor", "график и объём поставок", "the delivery schedule and volumes"),
          T("formatul și dimensiunile firmei luminoase", "формат и размеры вывески", "the signage format and size"),
          T("programul de lucru", "режим работы", "opening hours"),
          T("conformitatea spațiului cu cerințele formatului", "соответствие помещения требованиям формата", "how the space meets the format's requirements"),
        ],
        // OWNER «UI CORRECTION · PRODUCER FORMAT» (2026-11-13): the closing as a titled block — heading, main line, quieter note
        closingTitle: producerFormat.closingTitle,
        closing: producerFormat.closingMain,
        closingNote: producerFormat.closingNote,
        // OWNER «PRODUCER DIRECT RETAIL STRATEGY R10» §03 / §05 (2026-11-13): the same scenario, strengthened — three advantages, the
        // use of the two levels within the technical constraints, the link to the R8 terms, the consultation action (src/data/producer-retail.ts)
        advantagesTitle: producerFormat.advantagesTitle,
        advantages: producerFormat.advantages,
        levels: { title: producerFormat.levelsTitle, caption: producerFormat.levelsCaption, note: producerFormat.levelsNote, items: producerFormat.levels },
        consult: { label: consultCopy.cta, note: consultCopy.note },
        overlay: {
          photo: "intGroundHall",
          evidence: "DEMO",
          source: SCENARIO,
          zones: [
            { label: T("Vitrina · brandul producătorului", "Витрина · бренд производителя", "Shop window · the producer's brand"), shape: [[100, 392], [400, 400], [400, 540], [100, 540]], at: [250, 468] },
            { label: T("Sala de vânzare", "Торговый зал", "Sales floor"), shape: [[0, 870], [640, 700], [940, 720], [1536, 800], [1536, 1024], [0, 1024]], at: [700, 900] },
            { label: T("Zonă auxiliară", "Вспомогательная зона", "Support area"), shape: [[980, 640], [1536, 700], [1536, 785], [950, 712]], at: [1260, 712] },
          ],
        },
      },
    ],
  },

  viewing: {
    kicker: T("Vizionare", "Просмотр", "Viewing"),
    // OWNER art direction 2026-11-09 §21: the statement, then «Посмотрите пространство лично.» on its own line, then the supporting line
    // card & air pass 2026-11-09 §17: «Посмотрите Moscova 20 лично.»
    title: T("Nu decideți după fotografii.\nVedeți Moscova 20 pe viu.", "Не решайте по фотографиям.\nПосмотрите Moscova 20 лично.", "Don't judge by photographs alone.\nSee Moscova 20 in person."),
    lead: T("Clarificăm din timp formatul afacerii dumneavoastră și pregătim pentru vizionare datele care contează tocmai pentru decizia dumneavoastră.", "Мы заранее уточним формат вашего бизнеса и подготовим к просмотру данные, которые имеют значение именно для вашего решения.", "We'll find out about your business format in advance and prepare the information that matters for your decision."),
    steps: [
      { title: T("Înainte", "До просмотра", "Before"), text: T("formatul, cerințele tehnice, suprafața, data deschiderii", "формат, технические требования, площадь, срок открытия", "format, technical requirements, area, opening date") },
      { title: T("La vizionare", "На просмотре", "At the viewing"), text: T("spațiul, intrările, punctele de racord, planurile, accesul", "пространство, входы, точки подключения, планы, доступ", "the space, entrances, service connection points, plans, access") },
      { title: T("După", "После", "After"), text: T("verificarea cerințelor tehnice, apoi condițiile comerciale", "проверка технических требований, затем коммерческие условия", "a check of the technical requirements, then the commercial terms") },
    ],
    // OWNER R3.1 §5: the approach crop belongs to the rejected facade shot — the ground-level entrance photograph instead
    photo: "entrance",
    contactsLine: T("Sau direct:", "Или напрямую:", "Or directly:"),
    // the film «Ваш следующий шаг» plugs in here when it exists — poster first, plays on request, never autoplay
    film: null,
  },
};

/** the page as published: the dataset with the approved website content of the Commercial Desk laid over it (the dataset itself while none is approved) */
export const moscova20Experience: LeasingExperience = overlayLeasingExperience(moscova20ExperienceBase, liveCmsFields("moscova-20"));
