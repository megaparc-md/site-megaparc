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
      { q: T("Sala nu e un open space — stâlpii încurcă amenajarea?", "Зал не open space — колонны мешают планировке?", "The hall is not open plan — do the columns get in the way?"), a: T("Rețeaua de 6,40 m permite două rânduri de gondole între stâlpi, cu culoare de cca 2 m — vedeți test-fit-ul pe plan.", "Сетка 6,40 м позволяет поставить два ряда стеллажей между колоннами с проходами около 2 м — смотрите test-fit на плане.", "The 6.40 m grid takes two gondola runs between columns with aisles of about 2 m — see the test-fit on the plan.") },
      { q: T("Plătesc pentru coridoare și birouri?", "Плачу за коридоры и кабинеты?", "Do I pay for corridors and offices?"), a: T("Oferta poate fi construită pe categorii de spații — sala și încăperile de serviciu nu trebuie evaluate la fel. Detaliile — în oferta individuală.", "Предложение можно построить по категориям помещений — зал и служебные помещения не обязаны стоить одинаково. Детали — в индивидуальном предложении.", "The offer can be built by space category — the floor and the back-of-house need not be valued the same. Details are in the individual offer.") },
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
      { q: T("Unde primesc marfa fără rampă?", "Как принимать товар без рампы?", "How do I take deliveries without a ramp?"), a: T("Livrările de loturi mici trec prin tambur în afara programului sau prin scara din spate; pentru loturi mari — Blocul A cu rampă.", "Небольшие партии — через тамбур вне часов работы или по задней лестнице; для крупных поставок подходит блок A с рампой.", "Small consignments go through the vestibule out of hours or by the rear stair; for large deliveries Block A has the ramp.") },
      { q: T("Stâlpii afectează rafturile?", "Колонны мешают стеллажам?", "Do the columns affect shelving?"), a: T("Stâlpii pot fi integrați în insule de expunere; rafturile perimetrale rămân continue.", "Колонны встраиваются в выкладочные острова; пристенные стеллажи остаются непрерывными.", "Columns are built into display islands; the wall shelving stays continuous.") },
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
      { q: T("Câte cabinete încap?", "Сколько кабинетов поместится?", "How many rooms fit?"), a: T("Indicativ 20–24 de cabinete: cca 10 încăperi existente și 12–14 noi în sală. Numărul exact — după proiectul arhitectului.", "Ориентировочно 20–24 кабинета: около 10 существующих помещений и 12–14 новых в зале. Точное число — после проекта архитектора.", "Indicatively 20–24 rooms: about 10 existing and 12–14 new in the hall. The exact number follows the architect's design.") },
      { q: T("Normele sanitare și autorizarea?", "Санитарные нормы и лицензирование?", "Sanitary rules and licensing?"), a: T("Cerințele se verifică pentru concept împreună cu directorul tehnic și arhitectul MEGAPARC înainte de condițiile comerciale.", "Требования проверяем под концепцию вместе с техническим директором и архитектором MEGAPARC до коммерческих условий.", "The requirements are checked for the concept with MEGAPARC's Technical Director and Architect before the commercial terms.") },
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
      { q: T("442 m² nu sunt prea mult pentru un salon?", "442 м² — не слишком много для салона?", "Isn't 442 m² too much for a salon?"), a: T("Pentru un singur salon — da; ca centru de frumusețe și sănătate cu mai multe servicii — e o dimensiune de lucru.", "Для одного салона — да; для центра красоты и здоровья с несколькими услугами — рабочий размер.", "For a single salon — yes; for a beauty and health centre with several services it is a working size.") },
      { q: T("Apa și canalizarea în cabinete?", "Вода и канализация в кабинетах?", "Water and drainage in the rooms?"), a: T("Se verifică punctele existente; amplasarea cabinetelor urmează rețelele.", "Проверяем существующие точки; кабинеты размещаем по сетям.", "Existing points are checked; rooms are placed along the services.") },
    ],
    needs: [T("Puncte de apă și canalizare", "Точки воды и канализации", "Water and drainage points"), T("Ventilație", "Вентиляция", "Ventilation"), T("Iluminat de vitrină", "Освещение витрины", "Shop-window lighting")],
  },
  {
    key: "pharmacy", name: T("Farmacie", "Аптека", "Pharmacy"), line: T("Farmacie cu produse pentru sănătate și optică", "Аптека с товарами для здоровья и оптикой", "Pharmacy with health goods and optics"),
    fit: { a: "possible", b: "possible", floor: "limited" }, hall: { revenue: 0.75, client: 0.15 }, roles: RETAIL_ROLES, backNorm: 0.12, testFit: "health",
    argue: [
      T("O farmacie obișnuită ocupă mai puțin decât Blocul B — aici are sens ca hub de sănătate: farmacie, optică, ortopedie.", "Обычная аптека занимает меньше блока B — здесь она имеет смысл как центр здоровья: аптека, оптика, ортопедия.", "A typical pharmacy needs less than Block B — here it makes sense as a health hub: pharmacy, optics, orthopaedics."),
      T("Lângă un centru medical din Blocul A, cele două formate își trimit clienți unul altuia.", "Рядом с медицинским центром в блоке A два формата передают друг другу клиентов.", "Next to a medical centre in Block A the two formats send customers to each other."),
    ],
    objections: [
      { q: T("Spațiul e prea mare pentru o farmacie?", "Помещение слишком большое для аптеки?", "Is the space too big for a pharmacy?"), a: T("Da, pentru farmacie singură — iar în apropiere farmaciile există deja. Recomandăm Blocul B ca hub de sănătate (farmacie, optică, ortopedie) sau farmacia în cadrul centrului medical din Blocul A.", "Да, для одной аптеки — и аптеки рядом уже работают. Рекомендуем блок B как центр здоровья (аптека, оптика, ортопедия) или аптеку в составе медицинского центра в блоке A.", "Yes, for a pharmacy alone — and pharmacies already operate nearby. We recommend Block B as a health hub (pharmacy, optics, orthopaedics) or the pharmacy within a medical centre in Block A.") },
      { q: T("Licențierea farmaceutică?", "Фармацевтическая лицензия?", "Pharmacy licensing?"), a: T("Cerințele spațiului se verifică pentru concept înainte de condițiile comerciale.", "Требования к помещению проверяем под концепцию до коммерческих условий.", "The premises requirements are checked for the concept before the commercial terms.") },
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
      { q: T("Stâlpii rup expoziția?", "Колонны разрывают экспозицию?", "Do the columns break up the display?"), a: T("Rețeaua de 6,40 m e un ritm natural pentru scenarii de 30–40 m².", "Сетка 6,40 м — естественный ритм для сцен по 30–40 м².", "The 6.40 m grid is a natural rhythm for 30–40 m² room sets.") },
    ],
    needs: [T("Iluminat de expunere", "Экспозиционное освещение", "Display lighting"), T("Program de livrări", "График поставок", "Delivery schedule"), T("Firmă pe fațadă", "Вывеска на фасаде", "Facade signage")],
  },
  {
    key: "electronics", name: T("Electronică și electrocasnice", "Электроника и бытовая техника", "Electronics & appliances"), line: T("Magazin de rețea cu stoc în apropiere", "Сетевой магазин с ближним складом", "Chain store with nearby stock"),
    fit: { a: "good", b: "good", floor: "possible" }, hall: { revenue: 0.85, client: 0.08 }, roles: RETAIL_ROLES, backNorm: 0.18, testFit: "retail",
    argue: [
      T("Blocul B are dimensiunea unui magazin de cartier al unei rețele de electronice.", "Блок B — размер районного магазина сети электроники.", "Block B is the size of a chain's neighbourhood electronics store."),
      T("Blocul A adaugă spații de depozitare și rampă pentru electrocasnice mari.", "Блок A добавляет склад и рампу для крупной техники.", "Block A adds storage and a ramp for large appliances."),
    ],
    objections: [
      { q: T("Unde țin stocul de electrocasnice mari?", "Где хранить крупную технику?", "Where do I keep large appliances?"), a: T("În Blocul A — depozite și descărcare; în Blocul B — doar stoc de sală și livrare de la depozitul central.", "В блоке A — кладовые и разгрузка; в блоке B — только торговый запас и доставка с центрального склада.", "In Block A — storerooms and unloading; in Block B — floor stock only with delivery from a central warehouse.") },
      { q: T("Puterea electrică pentru demonstrații?", "Мощность для демонстрации техники?", "Power for live demos?"), a: T("Se confirmă pentru formatul dumneavoastră împreună cu directorul tehnic.", "Подтверждаем под ваш формат вместе с техническим директором.", "Confirmed for your format together with the Technical Director.") },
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
      { q: T("Un magazin propriu e mai profitabil decât rețelele?", "Свой магазин выгоднее сетей?", "Is an own store more profitable than the chains?"), a: T("Nu întotdeauna — se compară pe cifrele dumneavoastră. Magazinul propriu nu înlocuiește rețelele, ci adaugă un canal.", "Не всегда — сравнивается на ваших цифрах. Свой магазин не заменяет сети, а добавляет канал.", "Not always — it is compared on your own figures. An own store does not replace the chains, it adds a channel.") },
      { q: T("Ce suprafață îmi trebuie?", "Какая площадь мне нужна?", "What area do I need?"), a: T("Blocul B pentru un magazin de brand; Blocul A dacă aveți nevoie de producție și spațiu de depozitare.", "Блок B — для фирменного магазина; блок A — если нужны производство и склад.", "Block B for a brand store; Block A if you need production and storage.") },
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
      { q: T("Ventilația secției e funcțională?", "Вытяжка цеха рабочая?", "Is the bakery extraction working?"), a: T("Parametrii se verifică la inspecția tehnică — nu promitem nimic înainte de verificare.", "Параметры проверяем при технической инспекции — до проверки ничего не обещаем.", "The parameters are checked at the technical inspection — nothing is promised before it.") },
      { q: T("Pot vedea secția înainte de eliberare?", "Можно увидеть цех до освобождения?", "Can I see the room before it is vacated?"), a: T("Vizionarea interioară se coordonează cu chiriașul actual; planul și verificarea tehnică — acum.", "Внутренний осмотр согласуем с текущим арендатором; план и техническую проверку — уже сейчас.", "An interior viewing is coordinated with the current tenant; the plan and the technical check are available now.") },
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
      { q: T("Terasă?", "Терраса?", "A terrace?"), a: T("Spațiul nu include terasă; terasa de lângă clădire aparține băncii.", "Терраса не входит в помещение; терраса рядом со зданием принадлежит банку.", "No terrace is included; the terrace next to the building belongs to the bank.") },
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
      { q: T("Sala de 433 m² nu e prea mare?", "Зал 433 м² не слишком большой?", "Isn't the 433 m² hall too big?"), a: T("Pentru un punct de ridicare — da; în combinație cu un showroom sau service — devine utilă.", "Для пункта выдачи — да; в сочетании с шоурумом или сервисом становится полезным.", "For a pickup point — yes; combined with a showroom or service it becomes useful.") },
      { q: T("Accesul curierilor?", "Доступ курьеров?", "Courier access?"), a: T("Prin curte și rampă, conform programului convenit.", "Через двор и рампу по согласованному графику.", "Through the yard and ramp to an agreed schedule.") },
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
      { q: T("Cine administrează subchiriașii?", "Кто управляет субарендаторами?", "Who manages the sub-tenants?"), a: T("Se convine în contractul de închiriere.", "Определяется договором аренды.", "Agreed in the lease.") },
      { q: T("Contoare separate?", "Раздельный учёт?", "Separate meters?"), a: T("Se verifică posibilitatea contorizării separate pe blocuri.", "Проверяем возможность раздельного учёта по блокам.", "Separate metering per block is being checked.") },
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
