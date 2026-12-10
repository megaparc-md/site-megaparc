import { T } from "@/data/leasing-experience-model";
import { type Localized } from "@/lib/site-data";

/**
 * MOSCOVA 9 · COMMERCIAL LEASING R1 — the single source of the ground-floor campaign (OWNER «MOSCOVA 9 · OWNER DEVELOPMENT
 * DIRECTIVE R1» + addendum R1.1 + corrections R1.2 «split on axis 6» and R1.3 «commercial terms», 2026-12-02).
 *
 * Every figure the page, the calculators, the Space Selector and the Business Fit module show is read from this file; areas of
 * the blocks are COMPUTED from the room explication below, never typed twice. Sources (docs/moscova-9/MOSCOVA9_SOURCE_OF_TRUTH.md):
 *   — the architectural drawing «Plan cota ±0.000. Propunere de proiect. Sc. 1:100», project 019/20c-SA, sheet 11 (the room
 *     explication: 30 numbered rooms, total 1 289,93 m²; sales halls 1, 4, 23, 27 = 855,36 m²);
 *   — the split of hall 1 on axis 6 measured on the drawing's own geometry (flood fill of the walls, calibrated to the
 *     explication: factor 737,07 / 712,44; docs/moscova-9/MOSCOVA9_ARCHITECTURAL_SPLIT_R1.md) — PROVISIONAL until the architect
 *     confirms the partition;
 *   — OWNER facts of the directive (release 15.01.2027; terms of R1.3).
 *
 * CONFIDENTIAL BY DESIGN: no rental rate, no owner target, no minimum rate, no concession limit and no internal coefficient exists
 * in this file or anywhere under src/ or public/ (both are mirrored to the public OWNER preview). Rates enter `m9Terms.rates`
 * only after the OWNER approves them for publication; until then the page says «по запросу» and the calculators take the
 * visitor's own figure.
 */

/** The campaign switch lives in its own module (the assistant and the project page read it without this file's data). */
export { m9Campaign, m9CampaignVisible } from "@/data/moscova-9-campaign";

/* ------------------------------------------------------------------ */
/* Rooms — the explication of the ground floor                          */
/* ------------------------------------------------------------------ */

export type RoomKind = "hall" | "entrance" | "unloading" | "production" | "storage" | "office" | "corridor" | "stair" | "security" | "server";
export type BlockKey = "A" | "B";
export type RoomBlock = BlockKey | "verify" | "split";
export type M9Room = {
  /** explication number (39.1 — the second «39» of the explication, the rear vestibule labelled 39.1 on the drawing) */
  no: string;
  kind: RoomKind;
  name: Localized;
  /** m² from the explication; null where the explication gives «-» */
  area: number | null;
  /** classified as «торговый зал» in the explication */
  trading: boolean;
  block: RoomBlock;
  level?: string;
  /** structural or access note shown in the room matrix */
  note?: Localized;
  status: "DOCUMENT" | "TO_VERIFY";
};

const n = {
  hall: T("Sală comercială", "Торговый зал", "Sales hall"),
  tambour: T("Tambur", "Тамбур", "Vestibule"),
  corridor: T("Coridor", "Коридор", "Corridor"),
  store: T("Depozitare", "Кладовая", "Storeroom"),
  office: T("Birou", "Офис", "Office"),
};

export const m9Rooms: M9Room[] = [
  { no: "1", kind: "hall", name: n.hall, area: 737.07, trading: true, block: "split", note: T("Rețea de stâlpi 6,40 m; se împarte pe axa 6 — stâlpii și pereții de rigidizare rămân.", "Сетка колонн 6,40 м; делится по оси 6 — колонны и диафрагмы сохраняются.", "6.40 m column grid; divided on axis 6 — columns and shear walls stay."), status: "DOCUMENT" },
  { no: "2", kind: "entrance", name: n.tambour, area: null, trading: false, block: "B", level: "−0,020", note: T("Conform proiectului din 2020 — intrare proprie dinspre bulevard, două uși; execuția reală se verifică la fața locului; suprafața nu figurează în explicație.", "По проекту 2020\u00a0г.\u00a0— собственный вход с\u00a0бульвара, две двери; фактическое исполнение проверяется на\u00a0месте; площадь в\u00a0экспликации не\u00a0указана.", "Per the 2020 design — own entrance from the boulevard, two doors; the built state is verified on site; no area in the explication."), status: "DOCUMENT" },
  { no: "4", kind: "hall", name: n.hall, area: 37.74, trading: true, block: "B", note: T("Deschis spre sala principală.", "Открыт в основной зал.", "Open to the main hall."), status: "DOCUMENT" },
  { no: "5", kind: "unloading", name: T("Zonă de descărcare cu rampă", "Разгрузочная с рампой", "Unloading room with ramp"), area: 69.46, trading: false, block: "A", level: "−0,600", note: T("Rampa (nr. 6) este inclusă în suprafață; acces din curte.", "Рампа (№ 6) входит в площадь; доступ со двора.", "The ramp (no. 6) is included; access from the yard."), status: "DOCUMENT" },
  { no: "7", kind: "corridor", name: n.corridor, area: 32.62, trading: false, block: "A", status: "DOCUMENT" },
  { no: "10", kind: "corridor", name: n.corridor, area: 32.83, trading: false, block: "A", note: T("Include puțul liftului.", "С шахтой подъёмника.", "Includes the lift shaft."), status: "DOCUMENT" },
  { no: "11", kind: "office", name: T("Birou (casă)", "Офис (касса)", "Office (cash desk)"), area: 5.15, trading: false, block: "A", status: "DOCUMENT" },
  { no: "12", kind: "corridor", name: n.corridor, area: 6.35, trading: false, block: "A", note: T("Fără număr pe desen — poziția se verifică.", "На чертеже без номера — положение проверяется.", "No number on the drawing — position to be verified."), status: "TO_VERIFY" },
  { no: "14", kind: "corridor", name: n.corridor, area: 8.63, trading: false, block: "A", status: "DOCUMENT" },
  { no: "16", kind: "corridor", name: n.corridor, area: 27.13, trading: false, block: "A", status: "DOCUMENT" },
  { no: "18", kind: "storage", name: n.store, area: 18.5, trading: false, block: "A", status: "DOCUMENT" },
  { no: "19", kind: "corridor", name: n.corridor, area: 7.99, trading: false, block: "A", status: "DOCUMENT" },
  { no: "21", kind: "storage", name: n.store, area: 40.02, trading: false, block: "A", status: "DOCUMENT" },
  { no: "22", kind: "office", name: T("Biroul șefului de producție", "Комната заведующего производством", "Production manager's room"), area: 5.31, trading: false, block: "A", status: "DOCUMENT" },
  { no: "23", kind: "hall", name: n.hall, area: 40.37, trading: true, block: "B", note: T("Deschis spre sala principală prin golul de pe axa Д.", "Открыт в зал через проём по оси Д.", "Open to the hall through the opening on axis Д."), status: "DOCUMENT" },
  { no: "25", kind: "storage", name: n.store, area: 11.02, trading: false, block: "A", status: "DOCUMENT" },
  { no: "26", kind: "office", name: T("Cabinet", "Кабинет", "Office room"), area: 11.01, trading: false, block: "A", status: "DOCUMENT" },
  { no: "27", kind: "hall", name: n.hall, area: 40.18, trading: true, block: "B", note: T("Cu scara spre tamburul din spate nr. 37 (+1,520 / +1,820).", "Лестница к заднему тамбуру № 37 (+1,520 / +1,820).", "Stair to the rear vestibule no. 37 (+1.520 / +1.820)."), status: "DOCUMENT" },
  { no: "28", kind: "storage", name: n.store, area: 16.43, trading: false, block: "B", note: T("În spatele peretelui de pe axa 9, ușă din sala nr. 4 — apartenența se confirmă.", "За стеной по оси 9, дверь из зала № 4 — принадлежность подтверждается.", "Behind the wall on axis 9, door from hall no. 4 — ownership to be confirmed."), status: "TO_VERIFY" },
  { no: "29", kind: "security", name: T("Post de pază", "Пост охраны", "Security post"), area: 7.26, trading: false, block: "verify", note: T("Poate deservi întreaga clădire — se verifică.", "Может обслуживать всё здание — проверяется.", "May serve the whole building — to be verified."), status: "TO_VERIFY" },
  { no: "30", kind: "server", name: T("Cameră server", "Серверная", "Server room"), area: 1.96, trading: false, block: "verify", note: T("Sistemele clădirii — accesul se păstrează.", "Системы здания — доступ сохраняется.", "Building systems — access is kept."), status: "TO_VERIFY" },
  { no: "31", kind: "corridor", name: n.corridor, area: 6.02, trading: false, block: "verify", note: T("Scara spre nivelul −2,750 — comunicație verticală.", "Лестница на отметку −2,750 — вертикальная коммуникация.", "Stair to level −2.750 — vertical circulation."), status: "TO_VERIFY" },
  { no: "32", kind: "office", name: T("Contabilitate", "Бухгалтерия", "Accounts office"), area: 10.12, trading: false, block: "A", status: "DOCUMENT" },
  { no: "33", kind: "production", name: T("Secție de panificație caldă", "Цех горячей выпечки", "Hot-bakery room"), area: 32.47, trading: false, block: "A", note: T("Pereți de rigidizare; vitrină spre sală. Parametrii de ventilație se verifică.", "Стены-диафрагмы; окно в зал. Параметры вытяжки проверяются.", "Shear walls; window to the hall. Extraction parameters to be verified."), status: "DOCUMENT" },
  { no: "34", kind: "stair", name: T("Hol cu scară", "Лестничный холл", "Stair hall"), area: 14.66, trading: false, block: "A", note: T("Comunicație verticală — se verifică dacă deservește alte niveluri.", "Вертикальная коммуникация — проверяется, обслуживает ли другие уровни.", "Vertical circulation — to be verified whether it serves other levels."), status: "TO_VERIFY" },
  { no: "35", kind: "office", name: n.office, area: 10.62, trading: false, block: "A", status: "DOCUMENT" },
  { no: "36", kind: "office", name: n.office, area: 6.84, trading: false, block: "verify", level: "−2,750", note: T("La cota −2,750, accesibil prin scara din coridorul nr. 31.", "На отметке −2,750, доступ по лестнице из коридора № 31.", "At level −2.750, reached by the stair from corridor no. 31."), status: "TO_VERIFY" },
  { no: "37", kind: "entrance", name: n.tambour, area: 4.32, trading: false, block: "B", level: "+1,820", note: T("Ieșire în spate prin scara din sala nr. 27.", "Задний выход через лестницу в зале № 27.", "Rear exit via the stair in hall no. 27."), status: "DOCUMENT" },
  { no: "38", kind: "entrance", name: n.tambour, area: 11.0, trading: false, block: "verify", note: T("La capătul din dreapta, lângă scara spre +1,520 — posibil acces comun.", "У правого торца, у лестницы на +1,520 — возможно, общий доступ.", "At the right end, by the stair to +1.520 — possibly a shared access."), status: "TO_VERIFY" },
  { no: "39", kind: "office", name: T("Încăpere auxiliară", "Вспомогательное помещение", "Auxiliary room"), area: 32.05, trading: false, block: "A", status: "DOCUMENT" },
  { no: "39.1", kind: "entrance", name: n.tambour, area: 4.8, trading: false, block: "A", note: T("Intrare de serviciu din curte, lângă descărcare.", "Служебный вход со двора, у разгрузки.", "Service entrance from the yard, by the unloading."), status: "DOCUMENT" },
];

/** Hall 1 divided on axis 6 (OWNER correction R1.2). m², calibrated to the explication; the partition (≈ 120 mm × 10,4 m) is set apart. */
export const m9Split = {
  axis: "6",
  hall: { total: 737.07, A: 432.73, B: 303.09, partition: 1.25 },
  geometry: { hallMeasured: 712.44, aMeasured: 418.49, bMeasured: 293.11, factor: 737.07 / 712.44 },
  status: "PROVISIONAL" as const,
};

/** The explication's own totals — the reconciliation checks every computed figure against them. */
export const m9Explication = { total: 1289.93, trading: 855.36 };

/* ------------------------------------------------------------------ */
/* Spaces — Block A · Block B · the whole floor                         */
/* ------------------------------------------------------------------ */

export type SpaceKey = "a" | "b" | "floor";
export const spaceHash: Record<SpaceKey, string> = { a: "space-a", b: "space-b", floor: "entire-floor" };
export const spaceFromHash = (hash: string): SpaceKey | null => (Object.entries(spaceHash).find(([, h]) => `#${h}` === hash)?.[0] as SpaceKey | undefined) ?? null;

const round2 = (v: number) => Math.round(v * 100) / 100;
/** the rooms of a space and the share of hall 1 it holds */
export function spaceRooms(space: SpaceKey): { rooms: M9Room[]; hall1: number } {
  // OWNER R2 §1: unconfirmed rooms (block «verify») never enter an offer — the whole floor is offered without them
  if (space === "floor") return { rooms: m9Rooms.filter((r) => r.no !== "1" && r.block !== "verify"), hall1: m9Split.hall.total };
  const block = space === "a" ? "A" : "B";
  return { rooms: m9Rooms.filter((r) => r.block === block), hall1: m9Split.hall[block] };
}
export type KindTotals = Record<RoomKind, number>;
export function spaceTotals(space: SpaceKey) {
  const { rooms, hall1 } = spaceRooms(space);
  const byKind = { hall: hall1, entrance: 0, unloading: 0, production: 0, storage: 0, office: 0, corridor: 0, stair: 0, security: 0, server: 0 } as KindTotals;
  let trading = hall1;
  for (const room of rooms) {
    if (room.area == null) continue;
    byKind[room.kind] = round2(byKind[room.kind] + room.area);
    if (room.trading) trading = round2(trading + room.area);
  }
  const total = round2(Object.values(byKind).reduce((s, v) => s + v, 0));
  return { total, trading, support: round2(total - trading), byKind, verify: space === "floor" ? round2(m9Rooms.filter((r) => r.block === "verify").reduce((s, r) => s + (r.area ?? 0), 0)) : 0 };
}

/** Per-space facts (geometry of the drawing: frontage from the left wall to axis 6 and from axis 6 to the bank's wall). */
export const m9Spaces: Record<SpaceKey, {
  key: SpaceKey;
  label: Localized;
  /** the commercial product (OWNER R2 §2) */
  product: Localized;
  short: Localized;
  lead: Localized;
  frontage: number;
  entrances: Localized[];
  delivery: Localized;
  exits: Localized;
  formats: SegmentKey[];
}> = {
  a: {
    key: "a",
    label: T("Blocul A", "Блок A", "Block A"),
    product: T("Spațiu de afaceri integrat", "Интегрированное бизнес-пространство", "Integrated Business Space"),
    short: T("Partea stângă, până la axa 6", "Левая часть, до оси 6", "Left part, up to axis 6"),
    lead: T("Sală de 433 m² plus 381 m² de încăperi care lucrează: descărcare cu rampă, secție de producție, depozitare, cabinete. Pentru un format în care aceste încăperi sunt necesare sau aduc venit — clinică, supermarket cu producție proprie, showroom cu spațiu de depozitare, producător.", "Зал 433 м² и 381 м² рабочих помещений: разгрузка с рампой, производственный цех, кладовые, кабинеты. Для формата, которому эти помещения нужны или приносят выручку, — клиника, супермаркет с собственным производством, шоурум со складом, производитель.", "A 433 m² hall plus 381 m² of working rooms: unloading with a ramp, a production room, storage, offices. For a format that needs these rooms or earns from them — a clinic, a supermarket with its own production, a showroom with stock, a manufacturer."),
    frontage: 30.9,
    entrances: [T("Intrare pentru clienți dinspre bulevard (stânga)", "Вход для покупателей с бульвара (слева)", "Customer entrance from the boulevard (left)"), T("Intrare de serviciu din curte (nr. 39.1)", "Служебный вход со двора (№ 39.1)", "Service entrance from the yard (no. 39.1)")],
    delivery: T("Descărcare proprie cu rampă (nr. 5), din curte.", "Собственная разгрузка с рампой (№ 5), со двора.", "Own unloading room with ramp (no. 5), from the yard."),
    exits: T("Intrarea principală, intrarea de serviciu și descărcarea — evacuarea se confirmă de expert.", "Главный вход, служебный вход и разгрузка — эвакуацию подтверждает эксперт.", "Main entrance, service entrance and unloading — evacuation to be confirmed by an expert."),
    formats: ["medical", "supermarket", "food", "showroom", "brand", "service"],
  },
  b: {
    key: "b",
    label: T("Blocul B", "Блок B", "Block B"),
    product: T("Spațiu comercial de înaltă eficiență", "Высокоэффективное торговое пространство", "High-Efficiency Retail Space"),
    short: T("Partea dreaptă, de la axa 6", "Правая часть, от оси 6", "Right part, from axis 6"),
    lead: T("Cca 95 % din suprafață este sală comercială, cu fațadă proprie de cca 19 m spre bulevard. Pentru un format care lucrează cu clientul în sală și primește marfa în loturi mici: fashion, non-food, casă, electronică, sport, magazine de brand.", "Около 95 % площади — торговый зал со своим фасадом около 19 м на бульвар. Для формата, который работает с клиентом в зале и получает товар небольшими партиями: fashion, non-food, дом, электроника, спорт, фирменные магазины.", "About 95 % of the area is sales floor, with its own frontage of about 19 m on the boulevard. For a format that serves customers on the floor and takes goods in small consignments: fashion, non-food, home, electronics, sport, brand stores."),
    frontage: 19.0,
    entrances: [T("Tambur propriu dinspre bulevard (nr. 2), două uși — conform proiectului din 2020, se verifică la fața locului", "Собственный тамбур с бульвара (№ 2), две двери — по проекту 2020 г., проверяется на месте", "Own vestibule from the boulevard (no. 2), two doors — per the 2020 design, verified on site"), T("Ieșire în spate prin scară (nr. 27 → 37)", "Задний выход по лестнице (№ 27 → 37)", "Rear exit by the stair (no. 27 → 37)")],
    delivery: T("Fără rampă proprie: livrări prin tambur sau prin scara din spate — pentru loturi mici.", "Без собственной рампы: поставки через тамбур или заднюю лестницу — для небольших партий.", "No own ramp: deliveries via the vestibule or the rear stair — for small consignments."),
    exits: T("Tamburul de pe bulevard și ieșirea din spate — evacuarea se confirmă de expert.", "Тамбур на бульвар и задний выход — эвакуацию подтверждает эксперт.", "The boulevard vestibule and the rear exit — evacuation to be confirmed by an expert."),
    formats: ["nonfood", "electronics", "showroom", "brand", "beauty"],
  },
  floor: {
    key: "floor",
    label: T("Tot parterul", "Весь первый этаж", "Entire ground floor"),
    product: T("Un singur concept pe tot etajul", "Единая концепция на весь этаж", "One concept for the whole floor"),
    short: T("Un singur operator", "Один оператор", "A single operator"),
    lead: T("Întregul etaj pentru un concept unic: sală continuă de-a lungul bulevardului, intrare dinspre bulevard, logistică proprie.", "Весь этаж под единую концепцию: непрерывный зал вдоль бульвара, вход с\u00a0бульвара, собственная логистика.", "The whole floor for one concept: a continuous hall along the boulevard, an entrance from the boulevard, own logistics."),
    frontage: 49.9,
    entrances: [T("Intrare pentru clienți dinspre bulevard (Blocul A); a doua — tamburul nr. 2 conform proiectului din 2020, se verifică la fața locului", "Вход для покупателей с\u00a0бульвара (блок A); второй\u00a0— тамбур №\u00a02 по\u00a0проекту 2020\u00a0г., проверяется на\u00a0месте", "Customer entrance from the boulevard (Block A); a second one — vestibule no. 2 per the 2020 design, verified on site"), T("Intrare de serviciu și descărcare din curte", "Служебный вход и разгрузка со двора", "Service entrance and unloading from the yard")],
    delivery: T("Descărcare proprie cu rampă (nr. 5).", "Собственная разгрузка с рампой (№ 5).", "Own unloading room with ramp (no. 5)."),
    exits: T("Patru ieșiri conform planului — evacuarea se confirmă de expert.", "Четыре выхода по плану — эвакуацию подтверждает эксперт.", "Four exits on the plan — evacuation to be confirmed by an expert."),
    formats: ["supermarket", "medical", "showroom", "mixed"],
  },
};

/* ------------------------------------------------------------------ */
/* Functional roles — the Business Fit classification                    */
/* ------------------------------------------------------------------ */

/** How a format uses a room: revenue (sales floor, cabinets, production for sale), client (waiting, fitting, consultation),
 *  operational (logistics, staff, preparation), storage, office, circulation, technical. */
export type Role = "revenue" | "client" | "operational" | "storage" | "office" | "circulation" | "technical";
export const roleOrder: Role[] = ["revenue", "client", "operational", "storage", "office", "circulation", "technical"];

export type SegmentKey = "supermarket" | "nonfood" | "medical" | "beauty" | "pharmacy" | "showroom" | "electronics" | "brand" | "food" | "horeca" | "service" | "mixed";
export type Fit = "best" | "good" | "possible" | "limited";

export type Segment = {
  key: SegmentKey;
  name: Localized;
  line: Localized;
  fit: Record<SpaceKey, Fit>;
  /** share of the halls a format uses as revenue / client space (the rest = circulation inside the hall) */
  hall: { revenue: number; client: number };
  /** role of each non-hall room kind for this format */
  roles: Partial<Record<RoomKind, Role>>;
  /** rooms that change role for this format (by explication number) */
  rooms?: Record<string, Role>;
  /** the share of back-of-house the format genuinely needs (its own operating norm, never one figure for all) */
  backNorm: number;
  /** 2D test-fit drawn on the plan */
  testFit?: "grocery" | "clinic" | "retail" | "showroom" | "health";
  argue: Localized[];
  objections: { q: Localized; a: Localized }[];
  needs: Localized[];
};

const RETAIL_ROLES: Segment["roles"] = { unloading: "operational", production: "storage", storage: "storage", office: "office", corridor: "circulation", entrance: "circulation", stair: "circulation", security: "technical", server: "technical" };
const CLINIC_ROLES: Segment["roles"] = { unloading: "storage", production: "revenue", storage: "revenue", office: "revenue", corridor: "circulation", entrance: "circulation", stair: "circulation", security: "technical", server: "technical" };

export const m9Segments: Segment[] = [
  {
    key: "supermarket", name: T("Supermarket", "Супермаркет", "Supermarket"), line: T("Alimentar de proximitate pentru un cartier dens", "Продукты у дома для плотного района", "Neighbourhood grocery for a dense district"),
    fit: { a: "best", b: "limited", floor: "good" }, hall: { revenue: 0.86, client: 0.08 }, roles: { ...RETAIL_ROLES, production: "operational" }, backNorm: 0.38, testFit: "grocery",
    argue: [
      T("Blocul A are tot ce cere un supermarket în spatele sălii: descărcare cu rampă, depozite, secție de panificație și încăperi pentru personal.", "В блоке A есть всё, что супермаркету нужно за залом: разгрузка с рампой, кладовые, цех выпечки и помещения для персонала.", "Block A has everything a supermarket needs behind the floor: unloading with a ramp, storerooms, a bakery room and staff rooms."),
      T("Încăperile de serviciu nu sunt «metri pierduți» pentru acest format: ele preiau logistica care altfel ar ocupa sala.", "Служебные помещения для этого формата — не потерянные метры: они забирают логистику, которая иначе заняла бы зал.", "For this format the back-of-house rooms are not lost metres: they take the logistics that would otherwise occupy the floor."),
    ],
    objections: [
      { q: T("Cum se integrează gondolele în rețeaua de stâlpi?", "Как стеллажи встраиваются в сетку колонн?", "How do the gondolas fit the column grid?"), a: T("Rețeaua de 6,40 m permite două rânduri de gondole între stâlpi, cu culoare de cca 2 m — vedeți test-fit-ul pe plan.", "Сетка 6,40 м позволяет поставить два ряда стеллажей между колоннами с проходами около 2 м — смотрите test-fit на плане.", "The 6.40 m grid takes two gondola runs between columns with aisles of about 2 m — see the test-fit on the plan.") },
      { q: T("Cum se plătesc încăperile de serviciu?", "Как оплачиваются служебные помещения?", "How are the back-of-house rooms charged?"), a: T("Oferta poate fi construită pe categorii de spații — sala și încăperile de serviciu nu trebuie evaluate la fel. Detaliile — în oferta individuală.", "Предложение можно построить по категориям помещений — зал и служебные помещения не обязаны стоить одинаково. Детали — в индивидуальном предложении.", "The offer can be built by space category — the floor and the back-of-house need not be valued the same. Details are in the individual offer.") },
    ],
    needs: [T("Putere electrică pentru frig — se confirmă", "Мощность под холодильное оборудование — подтверждается", "Power for refrigeration — to be confirmed"), T("Program de livrări prin curte", "График поставок через двор", "Delivery schedule via the yard"), T("Ventilația secției de panificație", "Вытяжка цеха выпечки", "Extraction of the bakery room")],
  },
  {
    key: "nonfood", name: T("Retail non-food", "Non-food ритейл", "Non-food retail"), line: T("Îmbrăcăminte, casă, discounter, articole zilnice", "Одежда, дом, дискаунтер, товары на каждый день", "Fashion, home, discount, everyday goods"),
    fit: { a: "good", b: "best", floor: "possible" }, hall: { revenue: 0.84, client: 0.1 }, roles: RETAIL_ROLES, backNorm: 0.15, testFit: "retail",
    argue: [
      T("Blocul B e aproape în întregime sală: peste 95 % din suprafață e spațiu comercial, cu fațadă spre bulevard.", "Блок B почти целиком зал: более 95 % площади — коммерческое пространство с\u00a0фасадом на\u00a0бульвар.", "Block B is almost all floor: over 95 % of its area is commercial space with a boulevard frontage."),
      T("Fațadă de cca 19 m pe prima linie — vitrină și firmă proprie.", "Фасад около 19 м на первой линии — собственная витрина и вывеска.", "About 19 m of frontage directly on the boulevard — own shop window and signage."),
    ],
    objections: [
      { q: T("Cum se organizează livrările în Blocul B?", "Как организовать поставки в блок B?", "How are deliveries to Block B organised?"), a: T("Livrările de loturi mici trec prin tambur în afara programului sau prin scara din spate; pentru loturi mari — Blocul A cu rampă.", "Небольшие партии — через тамбур вне часов работы или по задней лестнице; для крупных поставок подходит блок A с рампой.", "Small consignments go through the vestibule out of hours or by the rear stair; for large deliveries Block A has the ramp.") },
      { q: T("Cum se integrează rafturile în rețeaua de stâlpi?", "Как стеллажи встраиваются в сетку колонн?", "How does shelving fit the column grid?"), a: T("Stâlpii pot fi integrați în insule de expunere; rafturile perimetrale rămân continue.", "Колонны встраиваются в выкладочные острова; пристенные стеллажи остаются непрерывными.", "Columns are built into display islands; the wall shelving stays continuous.") },
    ],
    needs: [T("Contor electric separat", "Отдельный учёт электроэнергии", "Separate electricity metering"), T("Proiect de firmă de comun acord", "Вывеска по согласованному проекту", "Signage to an agreed design"), T("Program de livrări", "График поставок", "Delivery schedule")],
  },
  {
    key: "medical", name: T("Medicină și diagnostic", "Медицина и диагностика", "Medical & diagnostics"), line: T("Clinică, centru de diagnostic, specialități", "Клиника, диагностический центр, специализированная медицина", "Clinic, diagnostic centre, specialist medicine"),
    fit: { a: "best", b: "possible", floor: "good" }, hall: { revenue: 0.55, client: 0.3 }, roles: CLINIC_ROLES, rooms: { "5": "storage", "11": "office", "22": "office" }, backNorm: 0.2, testFit: "clinic",
    argue: [
      T("Încăperile izolate ale Blocului A devin cabinete: pentru o clinică ele generează venit, nu sunt spații auxiliare.", "Изолированные помещения блока A становятся кабинетами: для клиники они приносят выручку, а не являются вспомогательными.", "Block A's separate rooms become consulting rooms: for a clinic they earn revenue rather than sitting idle."),
      T("Sala de 433 m² se împarte în cabinete de-a lungul fațadei, cu recepție lângă intrare — vedeți test-fit-ul.", "Зал 433 м² делится на кабинеты вдоль фасада с ресепшен у входа — смотрите test-fit.", "The 433 m² hall divides into rooms along the facade with reception by the entrance — see the test-fit."),
    ],
    objections: [
      { q: T("Câte cabinete se pot amenaja?", "Сколько кабинетов можно разместить?", "How many consulting rooms can be laid out?"), a: T("Indicativ 20–24 de cabinete: cca 10 încăperi existente și 12–14 noi în sală. Numărul exact — după proiectul arhitectului.", "Ориентировочно 20–24 кабинета: около 10 существующих помещений и 12–14 новых в зале. Точное число — после проекта архитектора.", "Indicatively 20–24 rooms: about 10 existing and 12–14 new in the hall. The exact number follows the architect's design.") },
      { q: T("Cum se iau în calcul normele sanitare și licențierea?", "Как учитываются санитарные нормы и лицензирование?", "How are sanitary rules and licensing covered?"), a: T("Cerințele se verifică pentru concept împreună cu directorul tehnic și arhitectul MEGAPARC înainte de condițiile comerciale.", "Требования проверяем под концепцию вместе с техническим директором и архитектором MEGAPARC до коммерческих условий.", "The requirements are checked for the concept with MEGAPARC's Technical Director and Architect before the commercial terms.") },
    ],
    needs: [T("Ventilație și apă în cabinete", "Вентиляция и вода в кабинетах", "Ventilation and water in the rooms"), T("Putere pentru echipamente de diagnostic", "Мощность под диагностическое оборудование", "Power for diagnostic equipment"), T("Acces fără bariere — se verifică", "Безбарьерный доступ — проверяется", "Step-free access — to be verified")],
  },
  {
    key: "beauty", name: T("Health & Beauty", "Health & Beauty", "Health & Beauty"), line: T("Salon, cosmetologie, wellness", "Салон, косметология, велнес", "Salon, cosmetology, wellness"),
    fit: { a: "possible", b: "good", floor: "limited" }, hall: { revenue: 0.65, client: 0.2 }, roles: { ...CLINIC_ROLES, unloading: "storage", production: "storage" }, backNorm: 0.15, testFit: "health",
    argue: [
      T("Blocul B permite o zonă deschisă de servicii la vitrină și cabinete închise în adâncime.", "Блок B позволяет открытую сервисную зону у витрины и закрытые кабинеты в глубине.", "Block B allows an open service zone by the window and closed treatment rooms deeper inside."),
      T("Sălile nr. 23, 27 și 4 sunt deja separate de sală prin pereți — gata pentru cabinete.", "Залы № 23, 27 и 4 уже отделены стенами — готовы под кабинеты.", "Halls no. 23, 27 and 4 are already walled off — ready for treatment rooms."),
    ],
    objections: [
      { q: T("Cum se folosesc 442 m² pentru Health & Beauty?", "Как использовать 442 м² для формата Health & Beauty?", "How are 442 m² used for Health & Beauty?"), a: T("Pentru un singur salon — da; ca centru de frumusețe și sănătate cu mai multe servicii — e o dimensiune de lucru.", "Для одного салона — да; для центра красоты и здоровья с несколькими услугами — рабочий размер.", "For a single salon — yes; for a beauty and health centre with several services it is a working size.") },
      { q: T("Cum se aduc apa și canalizarea la cabinete?", "Как подводятся вода и канализация к кабинетам?", "How do water and drainage reach the treatment rooms?"), a: T("Se verifică punctele existente; amplasarea cabinetelor urmează rețelele.", "Проверяем существующие точки; кабинеты размещаем по сетям.", "Existing points are checked; rooms are placed along the services.") },
    ],
    needs: [T("Puncte de apă și canalizare", "Точки воды и канализации", "Water and drainage points"), T("Ventilație", "Вентиляция", "Ventilation"), T("Iluminat de vitrină", "Освещение витрины", "Shop-window lighting")],
  },
  {
    key: "pharmacy", name: T("Farmacie", "Аптека", "Pharmacy"), line: T("Farmacie cu produse pentru sănătate și optică", "Аптека с товарами для здоровья и оптикой", "Pharmacy with health goods and optics"),
    fit: { a: "possible", b: "possible", floor: "limited" }, hall: { revenue: 0.75, client: 0.15 }, roles: RETAIL_ROLES, backNorm: 0.12, testFit: "health",
    argue: [
      T("Blocul B se potrivește unui centru de sănătate: farmacie, optică și ortopedie sub o singură firmă.", "Блок B раскрывается как центр здоровья: аптека, оптика и ортопедия под одной вывеской.", "Block B works as a health centre: pharmacy, optics and orthopaedics under one sign."),
      T("Lângă un centru medical din Blocul A, cele două formate își trimit clienți unul altuia.", "Рядом с медицинским центром в блоке A два формата передают друг другу клиентов.", "Next to a medical centre in Block A the two formats send customers to each other."),
    ],
    objections: [
      { q: T("Spațiul este gândit pentru o singură farmacie?", "Пространство рассчитано на одну аптеку?", "Is the space sized for a single pharmacy?"), a: T("Pentru o farmacie separată este mare — valoarea lui o pune în valoare un centru de sănătate: farmacie, optică și ortopedie în Blocul B sau farmacia în cadrul unui centru medical în Blocul A.", "Для отдельной аптеки оно велико — его ценность раскрывает центр здоровья: аптека, оптика и ортопедия в блоке B или аптека в составе медицинского центра в блоке A.", "For a stand-alone pharmacy it is large — its value comes out as a health centre: pharmacy, optics and orthopaedics in Block B, or a pharmacy within a medical centre in Block A.") },
      { q: T("Cum se iau în calcul cerințele licenței farmaceutice?", "Как учитываются требования фармацевтической лицензии?", "How are the pharmacy licence requirements covered?"), a: T("Cerințele spațiului se verifică pentru concept înainte de condițiile comerciale.", "Требования к помещению проверяем под концепцию до коммерческих условий.", "The premises requirements are checked for the concept before the commercial terms.") },
    ],
    needs: [T("Depozitare cu temperatură controlată", "Хранение с контролем температуры", "Temperature-controlled storage"), T("Acces fără bariere — se verifică", "Безбарьерный доступ — проверяется", "Step-free access — to be verified"), T("Firmă luminoasă", "Световая вывеска", "Illuminated sign")],
  },
  {
    key: "showroom", name: T("Showroom mobilă și casă", "Шоурум мебели и товаров для дома", "Furniture & home showroom"), line: T("Expunere mare de-a lungul bulevardului", "Большая экспозиция вдоль бульвара", "A large display along the boulevard"),
    fit: { a: "good", b: "best", floor: "good" }, hall: { revenue: 0.9, client: 0.06 }, roles: RETAIL_ROLES, backNorm: 0.12, testFit: "showroom",
    argue: [
      T("Sala Blocului B și sălile adiacente permit scenarii de expunere pe camere — exact cum se vinde mobila.", "Зал блока B и смежные залы позволяют экспозицию по комнатам — так, как продаётся мебель.", "Block B's hall and the adjoining halls allow room-set displays — the way furniture sells."),
      T("Vitrine pe prima linie: produsul se vede de pe bulevard.", "Витрины на первой линии: товар виден с бульвара.", "Windows directly on the boulevard: the product is seen from the road."),
    ],
    objections: [
      { q: T("Cum aduc mobila voluminoasă?", "Как завозить габаритную мебель?", "How do I bring in bulky furniture?"), a: T("Prin tamburul de pe bulevard în afara programului; pentru stoc mare — Blocul A sau tot etajul, cu rampă.", "Через тамбур с бульвара вне часов работы; для большого склада — блок A или весь этаж с рампой.", "Through the boulevard vestibule out of hours; for large stock — Block A or the whole floor with the ramp.") },
      { q: T("Cum lucrează rețeaua de stâlpi pentru expoziție?", "Как сетка колонн работает на экспозицию?", "How does the column grid work for the display?"), a: T("Rețeaua de 6,40 m e un ritm natural pentru scenarii de 30–40 m².", "Сетка 6,40 м — естественный ритм для сцен по 30–40 м².", "The 6.40 m grid is a natural rhythm for 30–40 m² room sets.") },
    ],
    needs: [T("Iluminat de expunere", "Экспозиционное освещение", "Display lighting"), T("Program de livrări", "График поставок", "Delivery schedule"), T("Firmă pe fațadă", "Вывеска на фасаде", "Facade signage")],
  },
  {
    key: "electronics", name: T("Electronică și electrocasnice", "Электроника и бытовая техника", "Electronics & appliances"), line: T("Magazin de rețea cu stoc în apropiere", "Сетевой магазин с ближним складом", "Chain store with nearby stock"),
    fit: { a: "good", b: "good", floor: "possible" }, hall: { revenue: 0.85, client: 0.08 }, roles: RETAIL_ROLES, backNorm: 0.18, testFit: "retail",
    argue: [
      T("Blocul B are dimensiunea unui magazin de cartier al unei rețele de electronice.", "Блок B — размер районного магазина сети электроники.", "Block B is the size of a chain's neighbourhood electronics store."),
      T("Blocul A are depozite și rampă pentru electrocasnicele mari.", "В блоке A есть кладовые и рампа для крупной техники.", "Block A has storerooms and a ramp for large appliances."),
    ],
    objections: [
      { q: T("Unde țin stocul de electrocasnice mari?", "Где хранить крупную технику?", "Where do I keep large appliances?"), a: T("În Blocul A — depozite și descărcare; în Blocul B — doar stoc de sală și livrare de la depozitul central.", "В блоке A — кладовые и разгрузка; в блоке B — только торговый запас и доставка с центрального склада.", "In Block A — storerooms and unloading; in Block B — floor stock only with delivery from a central warehouse.") },
      { q: T("Cum se confirmă puterea pentru demonstrarea tehnicii?", "Как подтверждается мощность для демонстрации техники?", "How is the power for product demonstrations confirmed?"), a: T("Se confirmă pentru formatul dumneavoastră împreună cu directorul tehnic.", "Подтверждаем под ваш формат вместе с техническим директором.", "Confirmed for your format together with the Technical Director.") },
    ],
    needs: [T("Putere electrică", "Электрическая мощность", "Electrical power"), T("Securitate și pază", "Охрана и сигнализация", "Security and alarms"), T("Program de livrări", "График поставок", "Delivery schedule")],
  },
  {
    key: "brand", name: T("Branduri și producători (D2C)", "Бренды и производители (D2C)", "Brands & manufacturers (D2C)"), line: T("Magazin propriu: preț, raft și client proprii", "Собственный магазин: своя цена, полка и покупатель", "Own store: own price, shelf and customer"),
    fit: { a: "good", b: "good", floor: "possible" }, hall: { revenue: 0.82, client: 0.1 }, roles: { ...RETAIL_ROLES, production: "revenue" }, backNorm: 0.2, testFit: "retail",
    argue: [
      T("Controlul marjei, expunere fără aprobarea rețelelor și test rapid de SKU-uri noi.", "Контроль маржи, выкладка без согласований сетей и быстрый тест новых SKU.", "Margin control, display without chain approvals and quick testing of new SKUs."),
      T("Secția nr. 33 din Blocul A permite producție la vedere — pentru brandurile alimentare.", "Цех № 33 в блоке A позволяет производство на виду — для пищевых брендов.", "Room no. 33 in Block A allows production in view — for food brands."),
    ],
    objections: [
      { q: T("Ce adaugă un magazin propriu vânzărilor prin rețele?", "Чем свой магазин дополняет продажи через сети?", "What does an own store add to sales through the chains?"), a: T("Un magazin propriu nu înlocuiește rețelele, ci adaugă un canal; avantajul îl comparăm pe cifrele dumneavoastră.", "Свой магазин не заменяет сети, а добавляет канал; выгоду сравниваем на ваших цифрах.", "An own store does not replace the chains, it adds a channel; the gain is compared on your own figures.") },
      { q: T("Ce configurație se potrivește unui brand?", "Какая конфигурация подходит бренду?", "Which configuration suits a brand?"), a: T("Blocul B pentru un magazin de brand; Blocul A dacă aveți nevoie de producție și spațiu de depozitare.", "Блок B — для фирменного магазина; блок A — если нужны производство и склад.", "Block B for a brand store; Block A if you need production and storage.") },
    ],
    needs: [T("Firmă de brand", "Фирменная вывеска", "Brand signage"), T("Depozitare lângă sală", "Склад рядом с залом", "Storage next to the floor"), T("Contor separat", "Отдельный учёт", "Separate metering")],
  },
  {
    key: "food", name: T("Food retail și panificație", "Food retail и пекарня", "Food retail & bakery"), line: T("Brutărie, cofetărie, produse proaspete", "Пекарня, кондитерская, свежие продукты", "Bakery, patisserie, fresh food"),
    fit: { a: "best", b: "possible", floor: "good" }, hall: { revenue: 0.8, client: 0.12 }, roles: { ...RETAIL_ROLES, production: "revenue", unloading: "operational" }, backNorm: 0.35, testFit: "grocery",
    argue: [
      T("Secția de panificație caldă nr. 33 există în plan — cu fereastră spre sală.", "Цех горячей выпечки № 33 есть в плане — с окном в зал.", "The hot-bakery room no. 33 is on the plan — with a window to the hall."),
      T("Rampă și depozite pentru materie primă.", "Рампа и кладовые для сырья.", "A ramp and storerooms for ingredients."),
    ],
    objections: [
      { q: T("Cum se verifică ventilația secției?", "Как проверяется вытяжка цеха?", "How is the production room's extraction checked?"), a: T("Parametrii se verifică la inspecția tehnică — nu promitem nimic înainte de verificare.", "Параметры проверяем при технической инспекции — до проверки ничего не обещаем.", "The parameters are checked at the technical inspection — nothing is promised before it.") },
      { q: T("Pot vedea secția?", "Можно увидеть цех?", "Can I see the production room?"), a: T("Da — la o vizionare convenită din timp; planul și verificarea tehnică le pregătim înainte.", "Да — на показе, который согласуем заранее; план и техническую проверку подготовим до показа.", "Yes — at a viewing arranged in advance; the plan and the technical check are ready before it.") },
    ],
    needs: [T("Ventilație și hotă", "Вытяжка и вентиляция", "Extraction and ventilation"), T("Putere pentru cuptoare", "Мощность под печи", "Power for ovens"), T("Avize sanitare", "Санитарные согласования", "Sanitary approvals")],
  },
  {
    key: "horeca", name: T("Fast casual / HoReCa", "Fast casual / HoReCa", "Fast casual / HoReCa"), line: T("Doar după verificarea tehnică a ventilației", "Только после технической проверки вытяжки", "Only after a technical check of extraction"),
    fit: { a: "possible", b: "possible", floor: "limited" }, hall: { revenue: 0.7, client: 0.18 }, roles: { ...RETAIL_ROLES, production: "revenue", unloading: "operational" }, backNorm: 0.32,
    argue: [
      T("Flux de pietoni pe prima linie a bulevardului și un cartier rezidențial dens.", "Пешеходный поток на первой линии бульвара и плотный жилой район.", "Pedestrian flow directly on the boulevard and a dense residential district."),
      T("Blocul A are o secție de producție existentă și descărcare.", "В блоке A есть существующий производственный цех и разгрузка.", "Block A has an existing production room and unloading."),
    ],
    objections: [
      { q: T("Se poate face bucătărie cu hotă?", "Можно ли сделать кухню с вытяжкой?", "Can a kitchen with extraction be built?"), a: T("Doar după verificarea tehnică a traseului de evacuare a aerului — înainte de orice angajament.", "Только после технической проверки трассы вытяжки — до любых обязательств.", "Only after a technical check of the extraction route — before any commitment.") },
      { q: T("Intră terasa în spațiu?", "Входит ли терраса в помещение?", "Is the terrace part of the premises?"), a: T("Spațiul nu include terasă; terasa de lângă clădire aparține băncii.", "Терраса не входит в помещение; терраса рядом со зданием принадлежит банку.", "No terrace is included; the terrace next to the building belongs to the bank.") },
    ],
    needs: [T("Traseu de hotă — se verifică", "Трасса вытяжки — проверяется", "Extraction route — to be verified"), T("Separator de grăsimi", "Жироуловитель", "Grease separator"), T("Avize", "Согласования", "Approvals")],
  },
  {
    key: "service", name: T("Servicii și puncte de ridicare", "Сервис и пункты выдачи", "Service & pickup"), line: T("Ridicare comenzi, service, retur", "Выдача заказов, сервис, возвраты", "Order pickup, repairs, returns"),
    fit: { a: "good", b: "possible", floor: "limited" }, hall: { revenue: 0.6, client: 0.25 }, roles: { ...RETAIL_ROLES, unloading: "operational", storage: "operational", production: "operational" }, backNorm: 0.45,
    argue: [
      T("Pentru ridicarea comenzilor depozitele și rampa sunt spațiu de lucru, nu metri auxiliari.", "Для выдачи заказов кладовые и рампа — рабочее пространство, а не вспомогательные метры.", "For order pickup the storerooms and ramp are working space, not auxiliary metres."),
      T("Parcare de-a lungul bulevardului pentru o oprire scurtă.", "Парковка вдоль бульвара для короткой остановки.", "Parking along the boulevard for a short stop."),
    ],
    objections: [
      { q: T("Cum se folosește sala de 433 m²?", "Как использовать зал 433 м²?", "How is the 433 m² hall used?"), a: T("Punctul de ridicare pune sala în valoare împreună cu un showroom sau o zonă de service, iar depozitele și rampa lucrează pentru logistică.", "Пункт выдачи раскрывает зал в сочетании с шоурумом или сервисной зоной, а кладовые и рампа работают на логистику.", "A pickup point uses the hall together with a showroom or a service zone, while the storerooms and the ramp work for logistics.") },
      { q: T("Cum este organizat accesul curierilor?", "Как организован доступ курьеров?", "How is courier access organised?"), a: T("Prin curte și rampă, conform programului convenit.", "Через двор и рампу по согласованному графику.", "Through the yard and ramp to an agreed schedule.") },
    ],
    needs: [T("Program de acces în curte", "График доступа во двор", "Yard access schedule"), T("Rafturi de stocare", "Стеллажи хранения", "Storage racking"), T("Securitate", "Охрана", "Security")],
  },
  {
    key: "mixed", name: T("Operatori mixți", "Смешанные операторы", "Mixed-use operators"), line: T("Ancoră + operatori complementari", "Якорь + дополняющие операторы", "Anchor + complementary operators"),
    fit: { a: "possible", b: "possible", floor: "good" }, hall: { revenue: 0.78, client: 0.12 }, roles: RETAIL_ROLES, backNorm: 0.25,
    argue: [
      T("Tot etajul permite o ancoră în Blocul A și operatori complementari în Blocul B sub un singur contract.", "Весь этаж позволяет якорь в блоке A и дополняющих операторов в блоке B по одному договору.", "The whole floor allows an anchor in Block A and complementary operators in Block B under one lease."),
      T("Blocul A are intrare dinspre bulevard; tamburul Blocului B (proiectul din 2020) se verifică la fața locului.", "У блока A есть вход с\u00a0бульвара; тамбур блока B (проект 2020\u00a0г.) проверяется на\u00a0месте.", "Block A has an entrance from the boulevard; Block B's vestibule (2020 design) is verified on site."),
    ],
    objections: [
      { q: T("Cum se împarte administrarea operatorilor?", "Как распределяется управление операторами?", "How is the management of the operators shared?"), a: T("Se convine în contractul de închiriere.", "Определяется договором аренды.", "Agreed in the lease.") },
      { q: T("Este posibilă contorizarea separată?", "Возможен ли раздельный учёт?", "Is separate metering possible?"), a: T("Se verifică posibilitatea contorizării separate pe blocuri.", "Проверяем возможность раздельного учёта по блокам.", "Separate metering per block is being checked.") },
    ],
    needs: [T("Contorizare separată", "Раздельный учёт", "Separate metering"), T("Reguli de utilizare comună", "Правила совместного использования", "Shared-use rules"), T("Firme coordonate", "Согласованные вывески", "Coordinated signage")],
  },
];

/** The role of a room for a format (hall rooms are split by the format's hall shares in the totals). */
export function roleOf(segment: Segment, room: M9Room): Role | "hall" {
  if (room.kind === "hall") return "hall";
  return segment.rooms?.[room.no] ?? segment.roles[room.kind] ?? "circulation";
}

/** Area by role for a format in a space, plus the format's own efficiency (customer + revenue space + the back-of-house it
 *  genuinely needs up to its norm, over the whole area). Not a valuation — a planning measure. */
export function fitTotals(segment: Segment, space: SpaceKey) {
  const { rooms, hall1 } = spaceRooms(space);
  const out: Record<Role, number> = { revenue: 0, client: 0, operational: 0, storage: 0, office: 0, circulation: 0, technical: 0 };
  let halls = hall1;
  let production = 0; // revenue earned in a room without customers (bakery, kitchen, workshop)
  for (const room of rooms) {
    if (room.area == null) continue;
    const role = roleOf(segment, room);
    if (role === "hall") halls += room.area;
    else out[role] += room.area;
    if (role === "revenue" && room.kind === "production") production += room.area;
  }
  out.revenue += halls * segment.hall.revenue;
  out.client += halls * segment.hall.client;
  out.circulation += halls * (1 - segment.hall.revenue - segment.hall.client);
  const total = Object.values(out).reduce((s, v) => s + v, 0);
  const back = out.operational + out.storage + out.office;
  const productive = out.revenue + out.client + Math.min(back, segment.backNorm * total);
  const surplus = Math.max(0, back - segment.backNorm * total);
  const rounded = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, round2(v)])) as Record<Role, number>;
  const operationalUseful = Math.min(back, segment.backNorm * total);
  const customerArea = out.revenue + out.client - production;
  return {
    byRole: rounded,
    total: round2(total),
    customer: round2(out.revenue + out.client),
    efficiency: total ? productive / total : 0,
    surplus: round2(surplus),
    /** where the customer is served (sales floor, waiting, consulting rooms) */
    customerArea: round2(customerArea),
    /** revenue earned without customers present (production for sale) */
    production: round2(production),
    /** back-of-house the format genuinely needs (up to its own norm) */
    operationalUseful: round2(operationalUseful),
    /** corridors, stairs, vestibules, technical rooms and back-of-house beyond the need */
    auxiliary: round2(out.circulation + out.technical + surplus),
    /** the area used directly for the business: customer + production + needed back-of-house */
    commercialUse: round2(customerArea + production + operationalUseful),
  };
}

export const segmentByKey = (key: string | null | undefined) => m9Segments.find((s) => s.key === key) ?? null;

/* ------------------------------------------------------------------ */
/* Business Fit per configuration (OWNER «MOSCOVA 9 · EVERGREEN» §4–§5) */
/* ------------------------------------------------------------------ */

/**
 * BUSINESS FORMAT × LEASING CONFIGURATION — each combination shows only its own rooms, advantages, limits and requirements: an item
 * that names Block A's rooms (the ramp, the bakery room no. 33, the storerooms) is never shown for Block B, and the reverse. The scope
 * lists, per segment and in the order of its arrays, the configurations an item belongs to (null = all three); `add` holds the items
 * written for one configuration only; `limit` is the honest limit of a configuration that suits the format less, always with the
 * configuration that suits it. Checked at load: a scope that no longer matches its segment's arrays stops the build.
 * The planning estimates of fitTotals (customer area, efficiency, back-of-house beyond the need) stay in the data for the internal
 * commercial analysis and the Commercial Desk — the public page never shows them.
 */
type Scope = SpaceKey[] | null;
type Pair = { q: Localized; a: Localized };
const A_F: SpaceKey[] = ["a", "floor"];
const m9FitScope: Record<SegmentKey, {
  argue: Scope[];
  objections: Scope[];
  needs: Scope[];
  add?: Partial<Record<SpaceKey, { argue?: Localized[]; objections?: Pair[] }>>;
  limit?: Partial<Record<SpaceKey, Localized>>;
}> = {
  supermarket: {
    argue: [A_F, A_F], objections: [null, A_F], needs: [null, A_F, A_F],
    add: { floor: { argue: [T("Tot etajul: cca 855 m² de săli comerciale de-a lungul unei fațade de cca 50 m și toată logistica Blocului A — formatul unui supermarket mare.", "Весь этаж: около 855 м² торговых залов вдоль фасада около 50 м и вся логистика блока A — формат большого супермаркета.", "The whole floor: about 855 m² of sales halls along some 50 m of frontage and all of Block A's logistics — the format of a large supermarket.")] } },
    limit: { b: T("Unui supermarket în Blocul B îi lipsește logistica: nu are rampă, iar depozitul are 16 m². Pentru supermarket se potrivesc Blocul A sau tot etajul.", "Супермаркету в блоке B не хватит логистики: нет рампы, а кладовая — 16 м². Для супермаркета подходят блок A или весь этаж.", "In Block B a supermarket lacks logistics: there is no ramp and the storeroom is 16 m². Block A or the whole floor suits a supermarket.") },
  },
  nonfood: {
    argue: [["b"], ["b"]], objections: [["b"], null], needs: [["a", "b"], null, null],
    add: {
      a: { argue: [T("Blocul A: o sală de 433 m² cu o fațadă de cca 31 m, iar descărcarea cu rampă și depozitele primesc marfa în loturi mari.", "Блок A: зал 433 м² с фасадом около 31 м, а разгрузка с рампой и кладовые принимают товар крупными партиями.", "Block A: a 433 m² hall with about 31 m of frontage, while the unloading ramp and the storerooms take goods in large consignments.")] },
      floor: { argue: [T("Tot etajul: o sală continuă de cca 855 m² de-a lungul bulevardului și rampă pentru livrări — pentru un format non-food mare.", "Весь этаж: непрерывный зал около 855 м² вдоль бульвара и рампа для поставок — для крупного non-food формата.", "The whole floor: a continuous hall of about 855 m² along the boulevard and a ramp for deliveries — for a large non-food format.")] },
    },
    limit: { floor: T("Tot etajul este pentru un format mare; unui magazin de mărime medie i se potrivește mai bine Blocul B.", "Весь этаж рассчитан на крупный формат; магазину среднего размера лучше подходит блок B.", "The whole floor is for a large format; a mid-size store is better served by Block B.") },
  },
  medical: {
    argue: [A_F, ["a"]], objections: [["a"], null], needs: [null, null, null],
    add: {
      b: { argue: [T("Sălile nr. 23, 27 și 4 din Blocul B sunt deja separate prin pereți — potrivite pentru cabinete; sala deschisă de lângă vitrină — pentru recepție și așteptare.", "Залы № 23, 27 и 4 в блоке B уже отделены стенами — подходят под кабинеты; открытый зал у витрины — под ресепшен и ожидание.", "Halls no. 23, 27 and 4 in Block B are already walled — suitable as consulting rooms; the open hall by the window takes reception and waiting.")] },
      floor: { argue: [T("Pe tot etajul cabinetele ocupă încăperile separate ale Blocului A, iar sala de-a lungul bulevardului — recepția, așteptarea și zonele de diagnostic.", "На всём этаже кабинеты занимают изолированные помещения блока A, а зал вдоль бульвара — ресепшен, ожидание и диагностические зоны.", "On the whole floor the consulting rooms take Block A's separate rooms, while the hall along the boulevard takes reception, waiting and diagnostic zones.")] },
    },
    limit: { b: T("Blocul B aproape nu are încăperi separate — majoritatea cabinetelor ar trebui construite în sală. Pentru o clinică se potrivește mai bine Blocul A.", "В блоке B почти нет изолированных помещений — большую часть кабинетов придётся строить в зале. Для клиники лучше подходит блок A.", "Block B has almost no separate rooms — most consulting rooms would have to be built in the hall. Block A suits a clinic better.") },
  },
  beauty: {
    argue: [["b"], ["b"]], objections: [["b"], null], needs: [null, null, null],
    add: { a: { argue: [T("Încăperile separate ale Blocului A se potrivesc pentru cabinete de proceduri, iar sala — pentru zona deschisă de servicii a unui centru de frumusețe și sănătate.", "Изолированные помещения блока A подходят под кабинеты процедур, а зал — под открытую сервисную зону центра красоты и здоровья.", "Block A's separate rooms suit treatment rooms, and the hall an open service zone of a beauty and health centre.")] } },
    limit: {
      a: T("Blocul A este gândit pentru un format cu logistică; pentru Health & Beauty el se potrivește unui centru cu mai multe servicii. Pentru un salon se potrivește mai bine Blocul B.", "Блок A рассчитан на формат с логистикой; для Health & Beauty он раскрывается как центр с несколькими услугами. Для салона лучше подходит блок B.", "Block A is built for a format with logistics; for Health & Beauty it works as a centre with several services. Block B suits a salon better."),
      floor: T("Tot etajul nu este un format Health & Beauty; vedeți Blocul B.", "Весь этаж — не формат Health & Beauty; смотрите блок B.", "The whole floor is not a Health & Beauty format; see Block B."),
    },
  },
  pharmacy: {
    argue: [["b"], ["b"]], objections: [["a", "b"], null], needs: [null, null, null],
    add: { a: { argue: [T("În Blocul A farmacia funcționează în cadrul unui centru medical: cabinetele în încăperile separate, farmacia — la intrarea dinspre bulevard.", "В блоке A аптека работает в составе медицинского центра: кабинеты — в изолированных помещениях, аптека — у входа с бульвара.", "In Block A the pharmacy works within a medical centre: consulting rooms in the separate rooms, the pharmacy by the boulevard entrance.")] } },
    limit: { floor: T("Tot etajul nu este un format de farmacie; vedeți Blocul B ca centru de sănătate.", "Весь этаж — не формат аптеки; смотрите блок B как центр здоровья.", "The whole floor is not a pharmacy format; see Block B as a health centre.") },
  },
  showroom: {
    argue: [["b"], null], objections: [["b"], null], needs: [null, null, null],
    add: {
      a: {
        argue: [T("Blocul A: o sală de 433 m² pentru expoziție și depozit cu rampă pentru mobila voluminoasă — fără a trece prin sală.", "Блок A: зал 433 м² под экспозицию и склад с рампой для габаритной мебели — без прохода через зал.", "Block A: a 433 m² hall for the display and a stock room with a ramp for bulky furniture — without crossing the floor.")],
        objections: [{ q: T("Cum se aduce mobila voluminoasă?", "Как завозить габаритную мебель?", "How is bulky furniture brought in?"), a: T("Prin descărcarea cu rampa nr. 5 din curte — marfa nu trece prin sală.", "Через разгрузку с рампой № 5 со двора — товар не идёт через зал.", "Through the unloading room with ramp no. 5 from the yard — goods never cross the floor.") }],
      },
      floor: {
        argue: [T("Tot etajul: o expoziție de cca 855 m² de-a lungul fațadei și depozit cu rampă în același spațiu.", "Весь этаж: экспозиция около 855 м² вдоль фасада и склад с рампой в одном пространстве.", "The whole floor: a display of about 855 m² along the frontage and a stock room with a ramp in one space.")],
        objections: [{ q: T("Cum se aduce mobila voluminoasă?", "Как завозить габаритную мебель?", "How is bulky furniture brought in?"), a: T("Prin descărcarea cu rampa nr. 5 din curte — marfa nu trece prin sală.", "Через разгрузку с рампой № 5 со двора — товар не идёт через зал.", "Through the unloading room with ramp no. 5 from the yard — goods never cross the floor.") }],
      },
    },
  },
  electronics: {
    argue: [["b"], A_F], objections: [null, null], needs: [null, null, null],
    limit: { floor: T("Tot etajul este pentru un format mare de electronice; unui magazin de cartier i se potrivește Blocul B, iar unui magazin cu depozit — Blocul A.", "Весь этаж — для большого формата электроники; районному магазину подходит блок B, а магазину со складом — блок A.", "The whole floor is for a large electronics format; a neighbourhood store suits Block B, a store with its own stock suits Block A.") },
  },
  brand: {
    argue: [null, A_F], objections: [null, null], needs: [null, null, ["a", "b"]],
    add: { b: { argue: [T("Blocul B: cca 95 % din suprafață este sală, cu fațadă proprie de cca 19 m pentru un magazin de brand.", "Блок B: около 95 % площади — зал с собственным фасадом около 19 м для фирменного магазина.", "Block B: about 95 % of the area is sales floor, with its own frontage of about 19 m for a brand store.")] } },
    limit: { floor: T("Tot etajul este pentru un producător cu producție, depozit și o sală mare; unui magazin de brand i se potrivește Blocul B.", "Весь этаж — для производителя с производством, складом и большим залом; фирменному магазину подходит блок B.", "The whole floor is for a manufacturer with production, stock and a large hall; a brand store suits Block B.") },
  },
  food: {
    argue: [A_F, A_F], objections: [A_F, A_F], needs: [null, null, null],
    add: {
      b: {
        argue: [T("Fațadă proprie de cca 19 m și aproape tot blocul — sală: pentru vânzarea produselor gata.", "Собственный фасад около 19 м и почти весь блок — зал: для продажи готовой продукции.", "Its own frontage of about 19 m and almost the whole block as a hall: for selling finished products.")],
        objections: [{ q: T("Se poate coace pe loc?", "Можно ли печь на месте?", "Can we bake on site?"), a: T("Doar după verificarea tehnică a traseului de ventilație — până atunci nu promitem nimic. Pentru producție pe loc se potrivește Blocul A cu secția nr. 33.", "Только после технической проверки трассы вытяжки — до проверки ничего не обещаем. Для производства на месте подходит блок A с цехом № 33.", "Only after a technical check of the extraction route — we promise nothing before it. Block A with production room no. 33 suits on-site production.") }],
      },
    },
    limit: { b: T("Blocul B nu are secție, rampă și depozite pentru materii prime: se potrivește vânzarea produselor gata. Pentru o brutărie cu producție — Blocul A.", "В блоке B нет цеха, рампы и кладовых для сырья: подходит продажа готовой продукции. Для пекарни с производством — блок A.", "Block B has no production room, ramp or storerooms for raw materials: it suits selling finished products. For a bakery with production — Block A.") },
  },
  horeca: {
    argue: [null, A_F], objections: [null, null], needs: [null, null, null],
    limit: {
      a: T("Bucătăria pe baza secției nr. 33 o analizăm doar după verificarea tehnică a ventilației.", "Кухню на базе цеха № 33 рассматриваем только после технической проверки вытяжки.", "A kitchen based on room no. 33 is considered only after a technical check of the extraction."),
      b: T("Blocul B nu are secție de producție: bucătăria o analizăm doar după verificarea traseului de ventilație.", "В блоке B нет производственного цеха: кухню рассматриваем только после проверки трассы вытяжки.", "Block B has no production room: a kitchen is considered only after the extraction route is checked."),
      floor: T("Tot etajul nu este formatul unui singur local de alimentație; vedeți Blocul A sau Blocul B.", "Весь этаж — не формат одного заведения общепита; смотрите блок A или блок B.", "The whole floor is not a single food-service outlet; see Block A or Block B."),
    },
  },
  service: {
    argue: [A_F, null], objections: [["a"], A_F], needs: [A_F, null, null],
    limit: {
      b: T("Blocul B nu are rampă și depozite: se potrivește un punct de ridicare compact cu livrări în loturi mici. Pentru logistica comenzilor — Blocul A.", "В блоке B нет рампы и кладовых: подходит компактный пункт выдачи с поставками небольшими партиями. Для логистики заказов — блок A.", "Block B has no ramp or storerooms: it suits a compact pickup point with small consignments. For order logistics — Block A."),
      floor: T("Tot etajul nu este un format de service și punct de ridicare; vedeți Blocul A.", "Весь этаж — не формат сервиса и пункта выдачи; смотрите блок A.", "The whole floor is not a service and pickup format; see Block A."),
    },
  },
  mixed: {
    argue: [["floor"], ["floor"]], objections: [["floor"], ["floor"]], needs: [null, null, null],
    limit: {
      a: T("Formatul mixt se pune în valoare pe tot etajul: ancora în Blocul A și operatori complementari în Blocul B, cu un singur contract.", "Смешанный формат раскрывается на всём этаже: якорь в блоке A и дополняющие операторы в блоке B по одному договору.", "The mixed format works on the whole floor: an anchor in Block A and complementary operators in Block B under one lease."),
      b: T("Formatul mixt se pune în valoare pe tot etajul: ancora în Blocul A și operatori complementari în Blocul B, cu un singur contract.", "Смешанный формат раскрывается на всём этаже: якорь в блоке A и дополняющие операторы в блоке B по одному договору.", "The mixed format works on the whole floor: an anchor in Block A and complementary operators in Block B under one lease."),
    },
  },
};
for (const seg of m9Segments) {
  const sc = m9FitScope[seg.key];
  if (sc.argue.length !== seg.argue.length || sc.objections.length !== seg.objections.length || sc.needs.length !== seg.needs.length) {
    throw new Error(`Moscova 9 · m9FitScope «${seg.key}» no longer matches the segment's arguments, questions or requirements`);
  }
}

export const fitRank = (f: Fit) => ({ best: 3, good: 2, possible: 1, limited: 0 })[f];
/** the configuration that suits the format best (the first of A · B · floor on a tie) */
export const bestSpace = (seg: Segment): SpaceKey => (["a", "b", "floor"] as const).reduce((best, k) => (fitRank(seg.fit[k]) > fitRank(seg.fit[best]) ? k : best), "a" as SpaceKey);
/** true when the configuration suits the format less than its best one — the page then shows the limit and the better configuration */
export const fitLimited = (seg: Segment, space: SpaceKey) => fitRank(seg.fit[space]) < 2;

/** what the page shows for one format in one configuration — only that configuration's own items */
export function fitView(seg: Segment, space: SpaceKey) {
  const sc = m9FitScope[seg.key];
  const mine = (scope: Scope) => scope === null || scope.includes(space);
  return {
    argue: [...seg.argue.filter((_, i) => mine(sc.argue[i])), ...(sc.add?.[space]?.argue ?? [])],
    objections: [...seg.objections.filter((_, i) => mine(sc.objections[i])), ...(sc.add?.[space]?.objections ?? [])],
    needs: seg.needs.filter((_, i) => mine(sc.needs[i])),
    limit: fitLimited(seg, space) ? sc.limit?.[space] ?? null : null,
    /** every configuration with the format's best fit (A and B both, when they suit it equally) */
    recommended: ((["a", "b", "floor"] as const).filter((k) => fitRank(seg.fit[k]) === Math.max(fitRank(seg.fit.a), fitRank(seg.fit.b), fitRank(seg.fit.floor))) as SpaceKey[]),
  };
}

/** Functional zoning: the configuration's rooms grouped by the use the format gives them, with the explication areas. */
export type ZoneKey = "hall" | "revenue" | "client" | "operational" | "storage" | "office" | "auxiliary";
const zoneOrder: ZoneKey[] = ["hall", "revenue", "client", "operational", "storage", "office", "auxiliary"];
export function fitZones(seg: Segment, space: SpaceKey): { zone: ZoneKey; rooms: string[]; area: number }[] {
  const { rooms, hall1 } = spaceRooms(space);
  const acc = new Map<ZoneKey, { rooms: string[]; area: number }>();
  const add = (zone: ZoneKey, no: string, area: number) => {
    const v = acc.get(zone) ?? { rooms: [], area: 0 };
    v.rooms.push(no);
    v.area += area;
    acc.set(zone, v);
  };
  if (hall1 > 0) add("hall", "1", hall1);
  for (const room of rooms) {
    if (room.area == null) continue;
    const role = roleOf(seg, room);
    add(role === "hall" ? "hall" : role === "circulation" || role === "technical" ? "auxiliary" : role, room.no, room.area);
  }
  return zoneOrder.filter((z) => acc.has(z)).map((z) => ({ zone: z, rooms: acc.get(z)!.rooms, area: round2(acc.get(z)!.area) }));
}


/* ------------------------------------------------------------------ */
/* Commercial terms (OWNER correction R1.3) — rates are NOT approved     */
/* ------------------------------------------------------------------ */

export const m9Terms = {
  /** EUR / m² / month, excluding the individual's income tax. null = not approved for publication → «по запросу». */
  rates: { a: null as number | null, b: null as number | null, floor: null as number | null, byCategory: { trading: null as number | null, storage: null as number | null, operational: null as number | null, technical: null as number | null } },
  /**
   * The owner is an individual: the base rent excludes the individual's income tax, which the tenant pays in addition.
   * OWNER R2 §4 (2026-12-03): the target tenants are legal entities, which withhold 12 % under art. 90¹ (3) of the Fiscal Code (the SFS
   * explanation the OWNER cited). 7 % is the regime of an individual tenant and is never the default. The rule for 2027 is re-checked
   * before the first offer (`review2027`; docs/moscova-9/MOSCOVA9_TAX_VERIFICATION.md).
   * Gross-up: the base rent is the owner's net amount; tax = base × t / (1 − t); the contract value = base / (1 − t).
   */
  incomeTax: { rate: 0.12, method: "gross-up" as const, verified: true, basis: "Fiscal Code art. 90¹ (3) — withholding by the legal-entity tenant (SFS: https://sfs.md/ro/ordinele-de-baze-de-date-de-generalizare/1336)", review2027: true },
  utilities: "actual" as const,
  /** engineering networks maintenance: % of the utilities, never charged twice (OWNER R1.3) */
  engineeringFee: 15,
  term: { min: 3, max: 5, long: 10 },
  indexation: "annual" as const,
};

/** Taxes and fees — one formula for every calculator (no double counting). */
export function monthlyCost({ base, utilities, taxRate }: { base: number; utilities: number; taxRate: number | null }) {
  const t = taxRate != null && taxRate > 0 && taxRate < 0.5 ? taxRate : 0;
  const tax = t ? (base * t) / (1 - t) : 0;
  const engineering = (utilities * m9Terms.engineeringFee) / 100;
  return { base, tax, gross: base + tax, utilities, engineering, total: base + tax + utilities + engineering };
}

/** Gross rent from the owner's net rent: gross = net / (1 − t); the tax withheld = gross − net (OWNER R2 §4 control: 20 → 22,7272727). */
export const grossRent = (net: number, t: number) => (t > 0 && t < 1 ? net / (1 - t) : net);

/** Price categories of a space (OWNER R2 §6): sales halls · storage · operational (unloading, production, offices) · technical and
 *  circulation (corridors, stairs, vestibules, security, server). The four always add up to the space's total. */
export type PriceCategory = "trading" | "storage" | "operational" | "technical";
export const priceCategories: PriceCategory[] = ["trading", "storage", "operational", "technical"];
export function categoryAreas(space: SpaceKey): Record<PriceCategory, number> {
  const k = spaceTotals(space).byKind;
  return {
    trading: round2(k.hall),
    storage: round2(k.storage),
    operational: round2(k.unloading + k.production + k.office),
    technical: round2(k.corridor + k.stair + k.entrance + k.security + k.server),
  };
}

/** Leasing Pack R1 (OWNER R2 §10): the property and each block, RO / RU / EN — public/assets/leasing/moscova-9/pack/. */
export const m9Pack = {
  code: "M9-LP-2026-12 R1",
  editions: [
    { key: "floor" as SpaceKey, suffix: "" },
    { key: "a" as SpaceKey, suffix: "-A" },
    { key: "b" as SpaceKey, suffix: "-B" },
  ],
  file: (suffix: string, lang: "ro" | "ru" | "en") => `/assets/leasing/moscova-9/pack/MEGAPARC-Moscova-9${suffix}-${lang.toUpperCase()}.pdf`,
};
