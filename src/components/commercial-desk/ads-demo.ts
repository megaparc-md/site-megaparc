import type { AdsAdvert, AdsAnswer, AdsEditor, AdsField, AdsVersion } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — «Объявления и продвижение» in the demonstration cabinet only (no server endpoint: the OWNER preview of the interface).
 * Every number and title here is a test value marked DEMO; the working cabinet (serverMode) never reads this module's record — it shows
 * only what the server answers. The set shows each case of the section: a property with a live advert, one awaiting payment and linked only
 * by configuration, a property without adverts, an unlinked advert, a vacancy whose publication ended years ago although 999 still says
 * «public», an advert absent from 999's «active» tab, an archived one and one that is not MEGAPARC's. No photograph: a demonstration never
 * borrows a real advert's image.
 */
const DAY = 86_400_000;
const REALTY = { id: "270", title: "Imobiliare", url: "real-estate" };
export function demoAds(now: number): AdsAnswer {
  const counts = (dialogues: number, clients: number, viewings: number, ago: number | null) => ({ dialogues, clients, viewings, lastAt: ago === null ? null : now - ago });
  const mapping = (object: string, name: string, campaign: string) => ({ object, name, unit: null, campaign, lang: "ro", path: `/projects/${object}/` });
  const at = (days: number) => now + days * DAY;
  const advert = (id: string, fields: Partial<AdsAdvert>): AdsAdvert => ({
    key: `999-${id}`, channel: "999", id, url: `https://999.md/ro/${id}`, inAccount: true, state: "public", group: "active", title: null, posted: null, expire: null, views: null,
    ownership: "unconfirmed", ownershipBy: null, ownershipAt: null, mapping: null, intake: false, receiving: false, enquiries: null,
    postedAt: null, expireAt: null, republishedAt: null, category: null, subcategory: null, kind: null, kindSource: null, price: null, image: null, area: null, blocked: [],
    activity: null, activityReason: null, relevance: null, classBy: null, classAt: null, archived: false, ...fields,
  });
  const adverts: AdsAdvert[] = [
    advert("100000001", { title: "DEMO · Spațiu comercial 625,7 m², bd. Moscova", postedAt: at(-20), expireAt: at(10), views: 412, ownership: "ours", ownershipBy: "s-admin", ownershipAt: at(-21), mapping: mapping("moscova-20", "Moscova 20", "demo_moscova20"), intake: true, receiving: true, enquiries: counts(6, 5, 2, 2 * DAY), category: REALTY, kind: "realty", kindSource: "platform", price: { value: 7687, unit: "eur" }, area: { value: 625.7, unit: "m²" }, activity: "active" }),
    advert("100000002", { state: "need_pay", group: "awaiting_payment", title: "DEMO · Birouri, str. Moscova", postedAt: at(-3), views: 0, ownership: "config", mapping: mapping("moscova-9", "Moscova 9", "demo_moscova9"), intake: true, receiving: false, enquiries: counts(0, 0, 0, null), category: REALTY, kind: "realty", kindSource: "platform", activity: "awaiting_payment" }),
    advert("100000003", { title: "DEMO · Spațiu de birou, fără legătură", postedAt: at(-12), expireAt: at(18), views: 95, ownership: "ours", ownershipBy: "s-admin", ownershipAt: at(-11), category: REALTY, kind: "realty", kindSource: "platform", price: { value: 1200, unit: "eur" }, area: { value: 86, unit: "m²" }, activity: "active" }),
    advert("100000004", { title: "DEMO · Vacanță: administrator clădire", postedAt: at(-1050), expireAt: at(-1020), views: 1840, category: { id: "103", title: "Locuri de muncă", url: "work" }, kind: "jobs", kindSource: "platform", activity: "ended", activityReason: "expired_by_date", archived: true }),
    advert("100000005", { title: "DEMO · Echipament de birou", postedAt: at(-60), expireAt: at(5), views: 37, category: { id: "9", title: "Electronice", url: "electronics" }, kind: "other", kindSource: "platform", price: { value: 3500, unit: "mdl" }, activity: "unverified", activityReason: "not_in_public_tab" }),
    advert("100000006", { title: "DEMO · Vacanță: manager comercial", postedAt: at(-8), expireAt: at(22), views: 210, category: { id: "103", title: "Locuri de muncă", url: "work" }, kind: "jobs", kindSource: "platform", activity: "active" }),
    advert("100000007", { state: "expired", group: "inactive", title: "DEMO · Spațiu comercial 2022", postedAt: at(-1400), expireAt: at(-1370), views: 2960, ownership: "ours", ownershipBy: "s-admin", ownershipAt: at(-30), category: REALTY, kind: "realty", kindSource: "platform", enquiries: counts(4, 4, 1, 35 * DAY), activity: "ended", archived: true }),
    advert("100000008", { state: "hidden", group: "inactive", title: "DEMO · Anunț al altei companii", postedAt: at(-200), views: 12, ownership: "not_ours", ownershipBy: "s-admin", ownershipAt: at(-5), category: REALTY, kind: "realty", kindSource: "platform", activity: "hidden", archived: true }),
  ];
  return {
    channels: [{
      id: "999", name: "999.md", enabled: true, connected: true, apiOk: true, balance: 1250, currency: "MDL", fetchedAt: now - 5 * 60_000, webhook: "here", advertsTotal: adverts.length, mapped: 2, intakeOn: 1, unconfirmed: 3, calls: 3,
      reconcile: { total: 8, listed: 8, byState: { public: 5, need_pay: 1, expired: 1, hidden: 1 }, publicTab: 4, publicDateAhead: 4, publicDatePassed: 1, publicNoDate: 0, active: 3 },
    }],
    adverts,
    objects: [
      { object: "moscova-20", name: "Moscova 20", adverts: 1, enquiries: counts(6, 5, 2, 2 * DAY) },
      { object: "moscova-9", name: "Moscova 9", adverts: 1, enquiries: counts(0, 0, 0, null) },
    ],
    history: [
      { at: now - 3 * DAY, staffId: "s-admin", staffName: null, action: "ads.mapping", detail: "999.md · объявление 100000002: привязано к объекту moscova-9." },
      { at: now - 5 * DAY, staffId: "s-admin", staffName: null, action: "ads.bulk", detail: "999.md · объявления (1) 100000008: отмечены как не принадлежащие MEGAPARC." },
      { at: now - 21 * DAY, staffId: "s-admin", staffName: null, action: "ads.ownership", detail: "999.md · объявление 100000001: подтверждено как объявление MEGAPARC." },
    ],
    canManage: true,
    at: now,
  };
}

/**
 * The editor of the demonstration's advert 100000001 (NEXT RELEASE 09.12.2026): the shape the server's GET /editor answers — the documented
 * characteristics of «Imobiliare comerciale» with their forms, the account's verified numbers and two kept versions. Every value is a test
 * value; no photograph and no real telephone number (the demonstration never borrows a real advert's image or contact).
 */
export function demoEditor(id: string, now: number): AdsEditor | null {
  if (id !== "100000001") return null;
  const t = (ro: string, ru: string) => ({ ro, ru });
  const opt = (oid: string, ro: string, ru: string) => ({ id: oid, title: t(ro, ru) });
  const field = (fid: string, title: { ro: string; ru: string }, kind: AdsField["kind"], value: unknown, more: Partial<AdsField> = {}): AdsField =>
    ({ id: fid, title, kind, options: null, units: [], unit: null, value, required: false, reason: null, ...more });
  const check = (fid: string, ro: string, ru: string, on: boolean) => field(fid, t(ro, ru), "check", on ? "true" : "false");
  return {
    id, state: "public", fetchedAt: now - 60_000,
    title: t("DEMO · 535 m², spațiu comercial", "DEMO · 535 м², торговое помещение"),
    description: t("DEMO · Spațiu comercial pe prima linie a bulevardului. Textul este o valoare de test.\n\n— parter\n— nivel inferior", "DEMO · Коммерческое помещение на первой линии бульвара. Текст — тестовое значение.\n\n— первый этаж\n— нижний уровень"),
    price: { value: 7687, unit: "eur" }, area: { value: 535, unit: "m²" },
    images: Array.from({ length: 6 }, (_, i) => ({ id: `demo${i + 1}`.padEnd(32, "0") + ".jpg", url: null })),
    promotion: { readable: false, state: null, clickPrice: null, dailyLimit: null, period: null, dateEnd: null, daysLeft: null, totalClicks: null, budget: null },
    paidOperations: false,
    fields: [
      field("1", t("Tipul ofertei", "Тип предложения"), "select", "912", { options: [opt("912", "Ofer în chirie", "Сдаю в аренду")], reason: "structure", required: true }),
      field("7", t("Regiunea", "Регион"), "select", "12900", { options: [opt("12900", "Chișinău mun.", "Кишинёв мун.")], reason: "structure", required: true }),
      field("8", t("Localitatea", "Населённый пункт"), "select", "12869", { options: [opt("12869", "Chișinău", "Кишинёв")], reason: "structure", required: true }),
      field("9", t("Sectorul", "Сектор"), "select", "13860", { options: [opt("13860", "Rîșcani", "Рышкановка")], reason: "structure" }),
      field("10", t("Strada", "Улица"), "text", "DEMO bd. Moscova", { reason: "structure" }),
      field("248", t("Nivel", "Этаж"), "select", "918", { options: [opt("917", "Demisol", "Цоколь"), opt("918", "1", "1"), opt("919", "2", "2")] }),
      field("252", t("Grup sanitar", "Санузел"), "select", "967", { options: [opt("965", "1", "1"), opt("966", "2", "2"), opt("967", "3", "3")] }),
      field("257", t("Tip spațiu", "Тип помещения"), "select", "1030", { options: [opt("1029", "Oficiu", "Офис"), opt("1030", "Spațiu comercial", "Торговое помещение")] }),
      field("255", t("Starea încăperii", "Состояние помещения"), "select", "1034", { options: [opt("1033", "Euroreparație", "Евроремонт"), opt("1034", "Variantă albă", "Белый вариант")] }),
      field("245", t("Suprafață utilă", "Рабочая площадь"), "number", 459, { units: ["m2"], unit: "m2" }),
      check("171", "Gata de intrare", "Готово к въезду", false), check("167", "Ieșire la drum", "Выход на дорогу", true), check("164", "Apeduct", "Водопровод", true),
      check("199", "Locuri de parcare", "Парковочные места", true), check("183", "Aparate de aer condiționat", "Кондиционеры", true), check("223", "Geamuri termopan", "Стеклопакеты", true),
      check("179", "Internet", "Интернет", false), check("185", "Bucătărie", "Кухня", false), check("162", "Supraveghere video", "Видеонаблюдение", false), check("226", "Rampă", "Пандус", true),
      field("16", t("Contacte", "Контакты"), "contacts", null),
      field("900", t("Dotări (mai multe valori)", "Оснащение (несколько значений)"), "readonly", ["1", "2"], { reason: "type", options: [opt("1", "DEMO A", "DEMO A"), opt("2", "DEMO B", "DEMO B")] }),
    ],
    contacts: { current: ["37300000001"], verified: ["37300000001", "37300000002"] },
  };
}
export function demoVersions(id: string, now: number): AdsVersion[] | null {
  if (id !== "100000001") return null;
  return [
    { at: now - 2 * DAY, by: null, ops: true, changed: ["2", "14", "1339", "1338", "248"], title: { ro: "DEMO · 626 m², spațiu comercial", ru: "DEMO · 626 м², торговое помещение" }, description: { ro: "DEMO · versiunea anterioară a textului.", ru: "DEMO · предыдущая версия текста." }, price: { value: 20, unit: null }, area: { value: 626, unit: "m²" }, images: [], features: [{ id: "248", value: "918", unit: null }, { id: "171", value: "true", unit: null }] },
    { at: now - 9 * DAY, by: "s-admin", ops: false, changed: ["2"], title: { ro: "DEMO · 626 m², spațiu comercial", ru: "DEMO · 626 м², торговое помещение" }, description: { ro: "DEMO · versiunea inițială.", ru: "DEMO · первоначальная версия." }, price: { value: 25, unit: null }, area: { value: 626, unit: "m²" }, images: [], features: [] },
  ];
}
