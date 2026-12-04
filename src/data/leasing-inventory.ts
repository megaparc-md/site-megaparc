import type { Localized } from "@/lib/site-data";

/**
 * LEASING INVENTORY — available space records (OWNER correction 2026-10-08,
 * "LEASING MUST BECOME A MAJOR PRODUCT" · "AVAILABLE NOW").
 *
 * One record = one space a tenant can lease. The shape IS the content model of
 * the future WordPress content type "Available space" (docs/CMS_ARCHITECTURE.md):
 * every field below maps to one field an employee edits in WordPress.
 *
 * AVAILABILITY RULE (src/content/source.ts; OWNER "HEADLESS CMS ARCHITECTURE"
 * 2026-11-06 — the status is the ONE source of truth for every public
 * reference): AVAILABLE_NOW and AVAILABLE_FROM_DATE are published with a viewing
 * action; RESERVED stays visible, labelled, with a waitlist action instead of a
 * viewing; LEASED, HIDDEN and TO_CONFIRM are never published — no card, no unit
 * page, no count, no Home block. Changing the status in the CMS therefore
 * updates Home, Leasing, Projects and the property page on the next publish,
 * without anyone touching code. AVAILABLE_FROM_DATE turns into "available now"
 * by itself once its date has passed.
 *
 * DATA GOVERNANCE: the prototype has no approved space schedule from the
 * leasing team. Records are built on confirmed property facts where they exist
 * (areas, floors, dates, access — src/lib/assets.ts) and DEMO values elsewhere.
 * `dataStatus` + `confirmed` say which fields are real; every unconfirmed field
 * carries the DEMO ring on the page. Creangă 78 is DEMO throughout.
 * No rent, price or payment term is stored here — ever.
 *
 * No runtime imports: scripts/demo-register.mjs loads this file with Node's
 * type stripping to write docs/DEMO_DATA_REGISTER.md.
 */

/**
 * Unit availability status (OWNER enum, 2026-11-06):
 *   AVAILABLE_NOW       → leasing listing + viewing action
 *   AVAILABLE_FROM_DATE → listing + the exact future date (becomes "now" after it)
 *   RESERVED            → visible, labelled «Забронировано», waitlist action
 *   LEASED              → removed from every public view
 *   HIDDEN              → no public output (kept in the CMS)
 *   TO_CONFIRM          → never marketed as available (offer not confirmed)
 */
export type SpaceStatus = "AVAILABLE_NOW" | "AVAILABLE_FROM_DATE" | "RESERVED" | "LEASED" | "HIDDEN" | "TO_CONFIRM";
/** Evidence class of a fact (OWNER Moscova 20 mandate §37 — internal; never rendered as a tag). */
export type Evidence = "OWNER_CONFIRMED" | "DOCUMENT_CONFIRMED" | "APPROXIMATE" | "TO_CONFIRM" | "HISTORICAL_ANALYSIS" | "DEMO";
/** One level of a multi-level unit: gross area, useful (sales) area, clear height. */
export type AreaLevel = { key: "ground" | "lower" | "terrace" | "upper"; label: Localized; area: number; useful?: number; height?: number; heightEvidence?: Evidence };
export type SpaceUse = "retail" | "office" | "showroom" | "services" | "clinic" | "fnb";
export type SpaceNeed = "visibility" | "flow" | "parking" | "ground" | "entrance" | "power" | "ventilation" | "delivery" | "flexible" | "fast";
export type NeedFit = "strong" | "possible" | "limited";
export type FloorKey = "lower" | "ground" | "upper" | "multi" | "whole";
export type SpaceDataStatus = "CONFIRMED" | "PROVISIONAL" | "DEMO";
export type SpaceField = "area" | "floor" | "availableFrom" | "uses" | "parking" | "entrance" | "visibility" | "power" | "ventilation" | "height" | "condition" | "plan" | "highlights";
export type SpaceProject = "dacia-31" | "moscova-9" | "moscova-20" | "creanga-78";

/** Schematic plan — never a measured drawing (the page says so). */
export type PlanUnit = { id: string; x: number; y: number; w: number; h: number; self?: boolean; core?: boolean };
export type PlanSpec =
  | { kind: "stack"; levels: { label: Localized; m2: number; included: boolean }[]; note?: Localized }
  | { kind: "zones"; zones: { label: Localized; m2: number; x: number; y: number; w: number; h: number; tone: "main" | "service" | "support" }[]; street: Localized; entrances: { x: number; y: number }[] }
  | { kind: "floor"; level: Localized; units: PlanUnit[]; street?: Localized; entrances: { x: number; y: number }[] };

/** Photo reference: a real MEGAPARC photograph (portfolio slug) or a registered concept placement (src/data/demo-content.ts). */
export type SpacePhoto = { kind: "asset"; slug: string } | { kind: "use"; id: string };

export type AvailableSpace = {
  /** Slug of the unit page /leasing/<id>. */
  id: string;
  /** Short reference the leasing team uses on the phone. */
  code: string;
  project: SpaceProject;
  unit: Localized;
  floor: FloorKey;
  floorLabel: Localized;
  /** m² offered (marketed area); areaMin when a smaller part can be agreed. */
  area: number;
  areaMin?: number;
  /** Useful / sales area inside the marketed area, when documented. */
  usefulArea?: number;
  /** Level-by-level breakdown of the marketed area (CMS: "Разбивка площадей"). */
  breakdown?: AreaLevel[];
  uses: SpaceUse[];
  status: SpaceStatus;
  /** The date is the vacating date of an occupied space (worded «Планируемое освобождение — …», never «Свободно с …»). */
  scheduledVacancy?: boolean;
  /** ISO date the space can be occupied (used by AVAILABLE_FROM_DATE); null = now. */
  availableFrom: string | null;
  /** CMS switch: false hides the viewing action even while the unit is published. Default true. */
  ctaEnabled?: boolean;
  /** The reason to care, in one line. */
  headline: Localized;
  /** Key features (three or four). */
  highlights: Localized[];
  parking: Localized;
  entrance: Localized;
  visibility: Localized;
  technical: { power: Localized; ventilation: Localized; height: Localized; condition: Localized };
  /** How the space answers each tenant need (drives the tenant advisor). */
  fit: Record<SpaceNeed, NeedFit>;
  plan: PlanSpec;
  photos: SpacePhoto[];
  dataStatus: SpaceDataStatus;
  confirmed: SpaceField[];
  /** Last edit (CMS "modified"). */
  updated: string;
  /** Where the real value comes from. */
  futureSource: string;
};

const L = (ro: string, ru: string, en: string): Localized => ({ ro, ru, en });

/* Creangă 78 — one DEMO floor plate reused for its units (schematic). */
const creangaPlate = (self: string, level: Localized, ids: [string, string, string, string]): PlanSpec => ({
  kind: "floor",
  level,
  street: L("Stradă", "Улица", "Street"),
  entrances: [{ x: 50, y: 60 }],
  units: [
    { id: ids[0], x: 0, y: 0, w: 38, h: 34, self: self === ids[0] },
    { id: ids[1], x: 38, y: 0, w: 30, h: 34, self: self === ids[1] },
    { id: ids[2], x: 68, y: 0, w: 32, h: 60, self: self === ids[2] },
    { id: ids[3], x: 0, y: 34, w: 40, h: 26, self: self === ids[3] },
    { id: "core", x: 40, y: 34, w: 28, h: 26, core: true },
  ],
});

/** Site edition, read directly (this module also loads in Node for the production gate). */
const productionEdition = (process.env.NEXT_PUBLIC_SITE_EDITION ?? "production") === "production";

const allSpaces: AvailableSpace[] = [
  {
    id: "moscova-20-corner",
    code: "M20-01",
    project: "moscova-20",
    unit: L("Spațiu comercial · parter + nivel inferior", "Коммерческое помещение · первый этаж + нижний уровень", "Commercial space · ground + lower ground floor"),
    floor: "multi",
    floorLabel: L("Parter + nivel inferior", "Первый этаж + нижний уровень", "Ground + lower ground floor"),
    // OWNER Moscova 20 mandate 2026-11-06 §3–4: marketed area ≠ total property area (704 m², src/data/demo-content.ts → assetOccupancy)
    area: 625.7,
    usefulArea: 458.86,
    breakdown: [
      { key: "ground", label: L("Parter", "Первый этаж", "Ground floor"), area: 240.96, useful: 195.46, height: 3.0, heightEvidence: "APPROXIMATE" },
      { key: "lower", label: L("Nivel inferior", "Нижний уровень", "Lower ground floor"), area: 293.7, useful: 263.4, height: 2.8, heightEvidence: "APPROXIMATE" },
      { key: "terrace", label: L("Terasă", "Терраса", "Terrace"), area: 91.03 },
    ],
    // café / restaurant and clinic need a technical check first (extraction, power, permitted use) — not marketed as a fit
    uses: ["retail", "showroom", "services"],
    status: "AVAILABLE_NOW",
    availableFrom: null,
    ctaEnabled: true,
    headline: L(
      "Spațiu comercial pe prima linie: parter, nivel inferior și terasă.",
      "Коммерческое помещение на\u00a0первой линии: первый этаж, нижний уровень и\u00a0терраса.",
      "A boulevard-front commercial space: ground floor, lower ground floor and terrace.",
    ),
    // the four hero micro-facts (OWNER mandate §7) — the same record feeds Leasing, Home and the property page
    highlights: [
      L("Vitrină panoramică", "Панорамное остекление", "Panoramic glazing"),
      L("Intrare separată", "Отдельный вход", "Separate entrance"),
      L("Terasă", "Терраса", "Terrace"),
      L("Acces de serviciu", "Служебный доступ", "Service access"),
    ],
    // OWNER FACT OVERRIDE 2026-11-11: 11 spaces (supersedes 15); never reserved / exclusive / free / dedicated / 24-7 unless confirmed
    parking: L("11 locuri de parcare", "11 парковочных мест", "11 parking spaces"),
    entrance: L("Intrare separată din stradă, cu scări și rampă · acces de serviciu separat", "Отдельный вход с улицы, лестница и пандус · отдельный служебный доступ", "Separate street entrance with steps and a ramp · separate service access"),
    visibility: L("Prima linie, vitrină panoramică spre bulevard", "Первая линия, панорамное остекление на бульвар", "Boulevard frontage, panoramic glazing"),
    technical: {
      power: L("3 faze · 38 kW (conform documentelor)", "3 фазы · 38 кВт (по документам)", "3 phases · 38 kW (documented)"),
      ventilation: L("Parter — sisteme split · nivel inferior — climatizare pe canale · ventilație prevăzută", "Первый этаж\u00a0— сплит-системы · нижний уровень\u00a0— канальное кондиционирование · вентиляция предусмотрена", "Ground floor — split systems · lower ground floor — ducted air-conditioning · ventilation provided for"),
      // OWNER FACT OVERRIDE 2026-11-11: public commercial heights ≈ 3,0 м (ground) · ≈ 2,8 м (lower ground) — approximate, never a survey figure; the official drawings stay documentary
      height: L("Parter ≈ 3,0 m · nivel inferior ≈ 2,8 m", "Первый этаж ≈ 3,0\u00a0м · нижний уровень ≈ 2,8\u00a0м", "Ground floor ≈ 3.0 m · lower ground floor ≈ 2.8 m"),
      condition: L("Renovat: pardoseli, pereți, încălzire, grupuri sanitare", "Отремонтировано: полы, стены, отопление, санузлы", "Renovated: floors, walls, heating, washrooms"),
    },
    fit: { visibility: "strong", flow: "strong", parking: "possible", ground: "strong", entrance: "strong", power: "possible", ventilation: "possible", delivery: "strong", flexible: "possible", fast: "strong" },
    plan: {
      kind: "stack",
      levels: [
        { label: L("Terasă", "Терраса", "Terrace"), m2: 91.03, included: true },
        { label: L("Parter · util 195,46 m²", "1‑й этаж · полезная 195,46 м²", "Ground · useful 195.46 m²"), m2: 240.96, included: true },
        { label: L("Nivel inferior · util 263,40 m²", "Нижний уровень · полезная 263,40 м²", "Lower ground floor · useful 263.40 m²"), m2: 293.7, included: true },
      ],
      note: L("Închirierea doar a parterului — se clarifică.", "Аренда только 1‑го этажа — уточняется.", "Leasing the ground floor only — to be confirmed."),
    },
    // real photographs only: the concept placements (asset.moscova-20.gallery.*) are retired; the photo story lives in src/data/leasing-experience-moscova-20.ts
    photos: [{ kind: "asset", slug: "moscova-20" }],
    dataStatus: "PROVISIONAL",
    confirmed: ["area", "floor", "availableFrom", "uses", "parking", "entrance", "visibility", "power", "ventilation", "height", "condition", "plan", "highlights"],
    updated: "2026-11-10",
    futureSource: "CMS — Available space record M20-01 (leasing team); OWNER Moscova 20 mandate 2026-11-06; OWNER technical data update 2026-11-10 (parking, HVAC)",
  },
  {
    id: "moscova-9-building",
    code: "M9-01",
    project: "moscova-9",
    // OWNER «MOSCOVA 9 · R1 / R2 / FINAL OWNER GO» (2026-12-02 / 03): the ground floor is offered from the scheduled vacancy on 15.01.2027.
    unit: L("Parterul clădirii comerciale", "1\u2011й этаж торгового здания", "Ground floor, retail building"),
    floor: "ground",
    floorLabel: L("Parter · sală la nivelul străzii", "1\u2011й этаж · торговый зал на\u00a0уровне улицы", "Ground floor · street-level sales floor"),
    // the marketed area = the whole-floor offer without the rooms whose ownership is being verified (1 289,93 by the explication − 33,08,
    // OWNER R2: «не включать неподтверждённые площади в окончательные коммерческие предложения»)
    area: 1256.85,
    // OWNER «MOSCOVA 9 · R1.2» (2026-12-02): the smaller of the two blocks split on axis 6 (Block B 442,13 m², provisional)
    areaMin: 442.13,
    uses: ["retail", "showroom"],
    // OWNER «MOSCOVA 9 · DEVELOPMENT DIRECTIVE R1» (2026-12-02): the ground floor is vacated on 15.01.2027 — published on the OWNER preview
    // (AVAILABLE_FROM_DATE); OWNER «FINAL OWNER GO» (2026-12-03): the same status in both editions — «Планируемое освобождение — 15 января 2027»
    status: "AVAILABLE_FROM_DATE",
    availableFrom: "2027-01-15",
    // OWNER R2 §11: the current tenant occupies the floor until 15.01.2027 — a scheduled vacancy, not a hand-over date
    scheduledVacancy: true,
    headline: L(
      "Prima linie a bulevardului: fațadă lungă, intrare dinspre bulevard, rampă de descărcare.",
      "Первая линия бульвара: длинный фасад, вход с\u00a0бульвара, рампа для\u00a0разгрузки.",
      "Directly on the boulevard: a long frontage, street entry, an unloading ramp.",
    ),
    highlights: [
      L("Sală de vânzare de 737,07 m²", "Торговый зал 737,07 м²", "A 737.07 m² sales floor"),
      L("Intrare pentru clienți dinspre bulevard", "Вход для покупателей с\u00a0бульвара", "Customer entry from the boulevard"),
      L("Descărcare 69,46 m² cu rampă", "Разгрузка 69,46 м² с рампой", "69.46 m² unloading with ramp"),
      // OWNER «MOSCOVA 9 · EVERGREEN» §3 (2026-12-04): three configurations only — the whole floor, Block A, Block B
      L("Tot etajul, Blocul A sau Blocul B", "Весь этаж, блок A или блок B", "The whole floor, Block A or Block B"),
    ],
    parking: L("Parcare de-a lungul bulevardului", "Парковка вдоль бульвара", "Parking along the boulevard"),
    entrance: L("Clădire independentă · intrare proprie dinspre bulevard", "Отдельное здание · собственный вход с\u00a0бульвара", "Stand-alone building · own entry from the boulevard"),
    visibility: L("Fațadă lungă pe prima linie a bulevardului", "Длинный фасад на первой линии бульвара", "A long frontage directly on the boulevard"),
    technical: {
      power: L("Se confirmă pentru formatul ales", "Уточняется под формат", "To be confirmed for the chosen format"),
      ventilation: L("Ventilație de retail · adaptare la format", "Торговая вентиляция · адаптация под формат", "Retail ventilation · adapted to the format"),
      height: L("cca 4,0 m în sala de vânzare", "около 4,0 м в торговом зале", "approx. 4.0 m in the sales floor"),
      condition: L("Sală liberă, gata pentru amenajare", "Свободный зал, готов к отделке", "Empty floor, ready for fit-out"),
    },
    fit: { visibility: "strong", flow: "strong", parking: "possible", ground: "strong", entrance: "strong", power: "possible", ventilation: "possible", delivery: "strong", flexible: "strong", fast: "possible" },
    plan: {
      kind: "zones",
      street: L("Bd. Moscova", "Бул. Москова", "Moscova Blvd"),
      entrances: [{ x: 22, y: 60 }, { x: 52, y: 60 }],
      zones: [
        { label: L("Sală de vânzare", "Торговый зал", "Sales floor"), m2: 737.07, x: 0, y: 18, w: 70, h: 42, tone: "main" },
        { label: L("Spații auxiliare", "Вспомогательные помещения", "Support rooms"), m2: 483.4, x: 0, y: 0, w: 100, h: 18, tone: "support" },
        { label: L("Descărcare · rampă", "Разгрузка · рампа", "Unloading · ramp"), m2: 69.46, x: 70, y: 18, w: 30, h: 42, tone: "service" },
      ],
    },
    photos: [{ kind: "asset", slug: "moscova-9" }],
    dataStatus: "PROVISIONAL",
    // R3.3 data gate (2026-11-10): the 1st-floor area (1 289,93 m², the sum of the record zones) and the zone scheme are NOT
    // OWNER-confirmed (OWNER data 2026-10-09: «Moscova 9 shows no 1 289,93 m²») — only the floor and the date are (overnight brief)
    // OWNER directive R1 (2026-12-02): the explication of the drawing 019/20c-SA is the source of the area (1 289,93 m²)
    confirmed: ["area", "floor", "availableFrom", "uses", "parking", "entrance", "visibility", "highlights"],
    updated: "2026-12-02",
    futureSource: "CMS — Available space record (leasing team); minimum part, date, height and technical values are DEMO; support-room area is derived (total − sales − unloading)",
  },
  {
    id: "dacia-31-building",
    code: "D31-01",
    project: "dacia-31",
    unit: L("Clădire de birouri întreagă", "Офисное здание целиком", "Whole office building"),
    floor: "whole",
    floorLabel: L("Demisol + parter + 2 etaje + etaj tehnic", "Цоколь + 3 этажа + технический", "Lower ground + ground + 2 upper floors + technical"),
    area: 5223,
    uses: ["office"],
    status: "TO_CONFIRM", // R3.3 data gate (2026-11-10): «5 223 m² from 1 January 2027» is a draft record (OWNER data 2026-10-09: unpublished until confirmed; R3.3 §7: do not assume 01.01.2027) — not published; Dacia 31 shows «for lease · area and timing on request» (src/lib/portfolio.ts) until the OWNER confirms
    availableFrom: "2027-01-01",
    headline: L(
      "O clădire separată pentru sediul unei singure companii — cu numele ei pe fațadă.",
      "Отдельное здание под штаб-квартиру одной компании — с её именем на фасаде.",
      "A separate building for one company's headquarters — with its name on the facade.",
    ),
    highlights: [
      L("Etaje mari, de 1.014–1.770 m²", "Просторные этажи 1 014–1 770\u00a0м²", "Large floors of 1,014–1,770 m²"),
      L("4+ variante de intrare și circulație", "4+ варианта входов и коммуникаций", "4+ entrance and circulation options"),
      L("Instalații existente ale clădirii", "Существующие инженерные системы здания", "Existing building services"),
      L("Fațadă vizibilă pe Dacia, Traian, Decebal", "Заметный фасад у Дачия, Траян, Дечебал", "A visible facade by Dacia, Traian, Decebal"),
    ],
    parking: L("Cca. 60 de locuri pe teren", "Около 60 мест на участке", "About 60 spaces on the plot"),
    entrance: L("Intrare proprie · 4+ variante de acces", "Собственный вход · 4+ варианта доступа", "Dedicated entrance · 4+ access options"),
    visibility: L("Fațadă vizibilă la intrarea în oraș dinspre aeroport", "Заметный фасад на въезде в город со стороны аэропорта", "A visible facade on the main approach from the airport"),
    technical: {
      power: L("Rețele existente · capacitatea se confirmă prin audit", "Сети есть · мощность подтверждается аудитом", "Services in place · capacity confirmed by audit"),
      ventilation: L("Tubulatură existentă · adaptare la utilizator", "Воздуховоды есть · адаптация под пользователя", "Ductwork in place · adapted to the occupier"),
      height: L("cca 3,2 m pe etajele de birouri", "около 3,2 м на офисных этажах", "approx. 3.2 m on office floors"),
      condition: L("Pregătire pentru un singur utilizator din 2027", "Подготовка под одного пользователя с 2027", "Prepared for a single occupier from 2027"),
    },
    fit: { visibility: "strong", flow: "possible", parking: "strong", ground: "strong", entrance: "strong", power: "possible", ventilation: "possible", delivery: "possible", flexible: "strong", fast: "limited" },
    plan: {
      kind: "stack",
      levels: [
        { label: L("Etaj tehnic", "Технический этаж", "Technical floor"), m2: 260, included: true },
        { label: L("Etajul 2", "3‑й этаж", "Second floor"), m2: 1014, included: true },
        { label: L("Etajul 1", "2‑й этаж", "First floor"), m2: 1770, included: true },
        { label: L("Parter", "1‑й этаж", "Ground floor"), m2: 1138, included: true },
        { label: L("Demisol", "Цоколь", "Lower ground"), m2: 1041, included: true },
      ],
      note: L("Se închiriază ca întreg.", "Сдаётся целиком.", "Leased as a whole."),
    },
    photos: [{ kind: "asset", slug: "dacia-31" }],
    dataStatus: "PROVISIONAL",
    confirmed: ["area", "floor", "availableFrom", "uses", "entrance", "visibility", "power", "ventilation", "plan", "highlights"],
    updated: "2026-10-01",
    futureSource: "CMS — Available space record (leasing team); parking count, height and condition are DEMO",
  },
  {
    id: "creanga-78-101",
    code: "C78-101",
    project: "creanga-78",
    unit: L("Spațiul 101 · parter, intrare din stradă", "Помещение 101 · 1‑й этаж, вход с улицы", "Unit 101 · ground floor, street entrance"),
    floor: "ground",
    floorLabel: L("Parter", "1‑й этаж", "Ground floor"),
    area: 120,
    uses: ["services", "clinic", "retail"],
    status: "LEASED", // OWNER 2026-10-09: property 100 % occupied — no public availability
    availableFrom: null,
    headline: L(
      "Un spațiu la stradă pentru servicii de cartier sau un cabinet medical.",
      "Помещение с входом с улицы — для сервиса или медицинского кабинета.",
      "A street-front space for a neighbourhood service or a medical practice.",
    ),
    highlights: [
      L("Intrare separată din stradă", "Отдельный вход с улицы", "Separate street entrance"),
      L("Vitrină la stradă", "Витрина на улицу", "Shop window to the street"),
      L("Parcare pe teren", "Парковка на участке", "Parking on the plot"),
      L("Gata de folosit", "Готово к работе", "Ready to use"),
    ],
    parking: L("Parcare pe teren · cca 40 de locuri comune", "Парковка на участке · около 40 общих мест", "On-plot parking · about 40 shared spaces"),
    entrance: L("Intrare separată din stradă", "Отдельный вход с улицы", "Separate street entrance"),
    visibility: L("Vitrină la nivelul străzii", "Витрина на уровне улицы", "Street-level window"),
    technical: {
      power: L("15 kW · extindere la cerere", "15 кВт · увеличение по запросу", "15 kW · upgrade on request"),
      ventilation: L("Ventilare și climatizare proprii", "Собственная вентиляция и кондиционирование", "Own ventilation and cooling"),
      height: L("cca 3,0 m", "около 3,0 м", "approx. 3.0 m"),
      condition: L("Renovat · gata de folosit", "После ремонта · готово к работе", "Renovated · ready to use"),
    },
    fit: { visibility: "possible", flow: "possible", parking: "strong", ground: "strong", entrance: "strong", power: "possible", ventilation: "possible", delivery: "limited", flexible: "possible", fast: "strong" },
    plan: creangaPlate("101", L("Parter", "1‑й этаж", "Ground floor"), ["102", "103", "104", "101"]),
    photos: [{ kind: "asset", slug: "creanga-78" }],
    dataStatus: "DEMO",
    confirmed: [],
    updated: "2026-10-05",
    futureSource: "OWNER / leasing team — Creangă 78 vacancy schedule (no approved data yet)",
  },
  {
    id: "creanga-78-204",
    code: "C78-204",
    project: "creanga-78",
    unit: L("Biroul 204 · etajul 2", "Офис 204 · 2‑й этаж", "Office 204 · 2nd floor"),
    floor: "upper",
    floorLabel: L("Etajul 2", "2‑й этаж", "2nd floor"),
    area: 210,
    uses: ["office"],
    status: "LEASED", // OWNER 2026-10-09: property 100 % occupied — no public availability
    availableFrom: null,
    headline: L(
      "Un birou pentru o echipă de 15–25 de oameni, cu lumină pe două laturi.",
      "Офис для команды из 15–25 человек, со светом с двух сторон.",
      "An office for a team of 15–25, with daylight on two sides.",
    ),
    highlights: [
      L("Lumină naturală pe două laturi", "Естественный свет с двух сторон", "Daylight on two sides"),
      L("Spațiu deschis + două săli", "Открытое пространство + две комнаты", "Open plan + two rooms"),
      L("Hol comun și lift", "Общий холл и лифт", "Shared lobby and lift"),
      L("4 locuri de parcare dedicate", "4 выделенных парковочных места", "4 dedicated parking spaces"),
    ],
    parking: L("4 locuri dedicate pe teren", "4 выделенных места на участке", "4 dedicated spaces on the plot"),
    entrance: L("Hol comun cu lift și control acces", "Общий холл с лифтом и контролем доступа", "Shared lobby with lift and access control"),
    visibility: L("Firmă în hol și pe panoul de la intrare", "Вывеска в холле и на табло у входа", "Signage in the lobby and on the entrance board"),
    technical: {
      power: L("Standard de birou · 20 kW", "Офисный стандарт · 20 кВт", "Office standard · 20 kW"),
      ventilation: L("Climatizare VRF, ventilare mecanică", "VRF-кондиционирование, механическая вентиляция", "VRF cooling, mechanical ventilation"),
      height: L("cca 2,9 m", "около 2,9 м", "approx. 2.9 m"),
      condition: L("Gata de folosit · amenajare minimă", "Готово к работе · минимальная доводка", "Ready to use · minimal fit-out"),
    },
    fit: { visibility: "limited", flow: "limited", parking: "strong", ground: "limited", entrance: "possible", power: "possible", ventilation: "strong", delivery: "limited", flexible: "strong", fast: "strong" },
    plan: creangaPlate("204", L("Etajul 2", "2‑й этаж", "2nd floor"), ["204", "205", "206", "207"]),
    photos: [{ kind: "asset", slug: "creanga-78" }],
    dataStatus: "DEMO",
    confirmed: [],
    updated: "2026-10-05",
    futureSource: "OWNER / leasing team — Creangă 78 vacancy schedule (no approved data yet)",
  },
  {
    id: "creanga-78-305",
    code: "C78-305",
    project: "creanga-78",
    unit: L("Biroul 305 · etajul 3", "Офис 305 · 3‑й этаж", "Office 305 · 3rd floor"),
    floor: "upper",
    floorLabel: L("Etajul 3", "3‑й этаж", "3rd floor"),
    area: 85,
    uses: ["office", "services"],
    status: "LEASED", // OWNER 2026-10-09: property 100 % occupied — no public availability
    availableFrom: "2026-12-01",
    headline: L(
      "Un birou compact pentru o echipă mică — liber din decembrie.",
      "Компактный офис для небольшой команды — освобождается в декабре.",
      "A compact office for a small team — free from December.",
    ),
    highlights: [
      L("Pentru 6–10 oameni", "На 6–10 человек", "For 6–10 people"),
      L("Ferestre spre curte, liniște", "Окна во двор, тишина", "Windows to the courtyard, quiet"),
      L("Hol comun și lift", "Общий холл и лифт", "Shared lobby and lift"),
    ],
    parking: L("Parcare pe teren · locuri comune", "Парковка на участке · общие места", "On-plot parking · shared spaces"),
    entrance: L("Hol comun cu lift", "Общий холл с лифтом", "Shared lobby with lift"),
    visibility: L("Firmă pe panoul de la intrare", "Вывеска на табло у входа", "Signage on the entrance board"),
    technical: {
      power: L("Standard de birou · 10 kW", "Офисный стандарт · 10 кВт", "Office standard · 10 kW"),
      ventilation: L("Climatizare split", "Сплит-кондиционирование", "Split cooling"),
      height: L("cca 2,9 m", "около 2,9 м", "approx. 2.9 m"),
      condition: L("Se renovează după plecarea chiriașului", "Ремонт после выезда арендатора", "Refreshed after the current tenant leaves"),
    },
    fit: { visibility: "limited", flow: "limited", parking: "possible", ground: "limited", entrance: "possible", power: "possible", ventilation: "possible", delivery: "limited", flexible: "possible", fast: "possible" },
    plan: creangaPlate("305", L("Etajul 3", "3‑й этаж", "3rd floor"), ["303", "304", "306", "305"]),
    photos: [{ kind: "asset", slug: "creanga-78" }],
    dataStatus: "DEMO",
    confirmed: [],
    updated: "2026-10-02",
    futureSource: "OWNER / leasing team — Creangă 78 vacancy schedule (no approved data yet)",
  },
  {
    id: "creanga-78-110",
    code: "C78-110",
    project: "creanga-78",
    unit: L("Spațiul 110 · parter, colț cu terasă", "Помещение 110 · 1‑й этаж, угол с террасой", "Unit 110 · ground floor, corner with terrace"),
    floor: "ground",
    floorLabel: L("Parter", "1‑й этаж", "Ground floor"),
    area: 95,
    uses: ["fnb", "services"],
    status: "LEASED", // OWNER 2026-10-09: property 100 % occupied — no public availability
    availableFrom: null,
    headline: L(
      "Spațiu pentru o cafenea de cartier, cu terasă la stradă.",
      "Помещение для районной кофейни с террасой на улицу.",
      "A space for a neighbourhood café, with a street terrace.",
    ),
    highlights: [
      L("Colț cu terasă", "Угол с террасой", "Corner with terrace"),
      L("Hotă și evacuare prevăzute", "Предусмотрены вытяжка и выброс", "Kitchen extract provided for"),
      L("Intrare din stradă", "Вход с улицы", "Street entrance"),
    ],
    parking: L("Parcare pe teren · locuri comune", "Парковка на участке · общие места", "On-plot parking · shared spaces"),
    entrance: L("Intrare separată din stradă", "Отдельный вход с улицы", "Separate street entrance"),
    visibility: L("Colț vizibil din două direcții", "Угол, виден с двух сторон", "A corner seen from two directions"),
    technical: {
      power: L("25 kW", "25 кВт", "25 kW"),
      ventilation: L("Canal de evacuare până pe acoperiș", "Канал вытяжки до кровли", "Extract duct to the roof"),
      height: L("cca 3,0 m", "около 3,0 м", "approx. 3.0 m"),
      condition: L("La gri · amenajare de către chiriaș", "Под чистовую отделку арендатора", "Shell · tenant fit-out"),
    },
    fit: { visibility: "strong", flow: "possible", parking: "possible", ground: "strong", entrance: "strong", power: "strong", ventilation: "strong", delivery: "possible", flexible: "limited", fast: "possible" },
    plan: creangaPlate("110", L("Parter", "1‑й этаж", "Ground floor"), ["110", "102", "104", "101"]),
    photos: [{ kind: "asset", slug: "creanga-78" }],
    dataStatus: "DEMO",
    confirmed: [],
    updated: "2026-10-07",
    futureSource: "OWNER / leasing team — Creangă 78 vacancy schedule (no approved data yet)",
  },
  {
    // Status LEASED: kept in the CMS, never published (shown only inside the CMS workflow prototype).
    id: "creanga-78-402",
    code: "C78-402",
    project: "creanga-78",
    unit: L("Biroul 402 · etajul 4", "Офис 402 · 4‑й этаж", "Office 402 · 4th floor"),
    floor: "upper",
    floorLabel: L("Etajul 4", "4‑й этаж", "4th floor"),
    area: 240,
    uses: ["office"],
    status: "LEASED",
    availableFrom: null,
    headline: L("Birou de 240 m² cu vedere spre oraș.", "Офис 240 м² с видом на город.", "A 240 m² office with a city view."),
    highlights: [L("Vedere spre oraș", "Вид на город", "City view")],
    parking: L("Parcare pe teren", "Парковка на участке", "On-plot parking"),
    entrance: L("Hol comun cu lift", "Общий холл с лифтом", "Shared lobby with lift"),
    visibility: L("Firmă pe panoul de la intrare", "Вывеска на табло у входа", "Signage on the entrance board"),
    technical: {
      power: L("Standard de birou", "Офисный стандарт", "Office standard"),
      ventilation: L("Climatizare VRF", "VRF-кондиционирование", "VRF cooling"),
      height: L("cca 2,9 m", "около 2,9 м", "approx. 2.9 m"),
      condition: L("Ocupat", "Занято", "Occupied"),
    },
    fit: { visibility: "limited", flow: "limited", parking: "possible", ground: "limited", entrance: "possible", power: "possible", ventilation: "strong", delivery: "limited", flexible: "possible", fast: "limited" },
    plan: creangaPlate("402", L("Etajul 4", "4‑й этаж", "4th floor"), ["402", "403", "404", "405"]),
    photos: [{ kind: "asset", slug: "creanga-78" }],
    dataStatus: "DEMO",
    confirmed: [],
    updated: "2026-09-30",
    futureSource: "OWNER / leasing team — Creangă 78 vacancy schedule (no approved data yet)",
  },
];

const OMITTED = "__DEMO_OMITTED__";
const omitted: Localized = { ro: OMITTED, ru: OMITTED, en: OMITTED };
/** Production edition: the unconfirmed fields of a record are not part of the dataset (never a guessed value on the live site). */
function confirmedOnly(space: AvailableSpace): AvailableSpace {
  if (space.dataStatus === "CONFIRMED") return space;
  const keep = (field: SpaceField, value: Localized) => (space.confirmed.includes(field) ? value : omitted);
  return {
    ...space,
    // a smaller agreed part (areaMin) is published only when the record is fully confirmed (Moscova 9: DEMO minimum part)
    areaMin: undefined,
    parking: keep("parking", space.parking),
    entrance: keep("entrance", space.entrance),
    visibility: keep("visibility", space.visibility),
    technical: { power: keep("power", space.technical.power), ventilation: keep("ventilation", space.technical.ventilation), height: keep("height", space.technical.height), condition: keep("condition", space.technical.condition) },
  };
}

/** Production edition: DEMO records are not part of the dataset (LEASED, never published); unconfirmed fields carry the sentinel. */
export const spaces: AvailableSpace[] = productionEdition ? allSpaces.filter((space) => space.dataStatus !== "DEMO").map(confirmedOnly) : allSpaces;

/** Rows for docs/DEMO_DATA_REGISTER.md (scripts/demo-register.mjs). */
export const spaceRegister = spaces.map((space) => ({
  key: `space.${space.id}`,
  group: "LEASING",
  page: `Leasing · ${space.project}`,
  field: `Available space ${space.code} (${space.status})`,
  value: {
    ro: `${space.unit.ro} · ${space.area} m²`,
    ru: `${space.unit.ru} · ${space.area} м²`,
    en: `${space.unit.en} · ${space.area} m²`,
  },
  status: space.dataStatus,
  futureSource: space.futureSource,
}));
