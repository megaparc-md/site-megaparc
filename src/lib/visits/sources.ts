/**
 * COMMERCIAL DESK — THE ONE SOURCE DICTIONARY (OWNER «ACTIVE LEASING, SALES PIPELINE & PERFORMANCE MANAGEMENT»; RM 10.12.2026 — owner of
 * this file: «Маркетинг и финансы»). ONE file for the server and the cabinet, like publication.ts: the server imports it as
 * "../../../../src/lib/visits/sources", the cabinet as "@/lib/visits/sources" — never a copy of these lists in a module.
 *
 *  · SOURCES — the codes an opportunity's initial source takes (opportunities.initial_source), in the OWNER's order, with their RO / RU
 *    words (OWNER «LANGUAGE POLICY» 10.12.2026: the Desk speaks RO / RU), their group and their marketing channel;
 *  · the channel is the link to the marketing ledger (mkt_ledger.channel): the spend by source reads THIS link — a code without a channel
 *    has no marketing spend of its own («не связано», never 0), and a channel without a code (e-mail, outdoor, other) is spend that no
 *    source carries;
 *  · codes are data: a code is added here, never renamed or reused (stored rows keep their code);
 *  · the values stored before the dictionary (the planner's VisitSource, migration 0019's outbound / broker / legacy) are READ through
 *    LEGACY_SOURCES — the base is never rewritten; a value that means a code maps to it, a value the OWNER's list has no place for keeps a
 *    label of its own (never folded into «Другое» in silence);
 *  · the origin (inbound · outbound · broker) belongs to the route that creates the opportunity (Active Leasing core), not to the code:
 *    `origin` here is only the cabinet's default for a form;
 *  · the acquisition group A–D (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026: A marketing · B active search · C partners · D
 *    recommendations) is a property of the code, never a separate field of a record: every inbound code without a partner or a recommender
 *    is A (the website, the platforms, calls, personal visits, repeat enquiries — the demand the brand and the adverts bring); «Другое» and a
 *    value not given have none (null — «не определено», never folded into a group). SOURCE_GROUPS stays as it is.
 */

/** the marketing ledger's channels (mkt_ledger.channel) — the one list; marketing.ts reads it from here */
export const MKT_CHANNELS = ["999", "linkedin", "google_ads", "facebook", "instagram", "site", "organic", "email", "outdoor", "other"] as const;
export type MktChannel = (typeof MKT_CHANNELS)[number];

export const SOURCE_GROUPS = ["digital", "direct", "own_search", "partners", "other"] as const;
export type SourceGroup = (typeof SOURCE_GROUPS)[number];
export type SourceOrigin = "inbound" | "outbound" | "broker";
export type SourceLang = "ro" | "ru";
type Words = Readonly<Record<SourceLang, string>>;
/** the acquisition group A–D of the OWNER's business architecture (10.12.2026), in its order */
export const ACQUISITIONS = ["marketing", "active_search", "partners", "recommendations"] as const;
export type SourceAcquisition = (typeof ACQUISITIONS)[number];
export type SourceEntry = {
  readonly code: string; readonly group: SourceGroup; readonly origin: SourceOrigin; readonly channel: MktChannel | null;
  readonly acquisition: SourceAcquisition | null; readonly label: Words;
};

export const SOURCE_GROUP_LABEL: Readonly<Record<SourceGroup, Words>> = {
  digital: { ru: "Онлайн-каналы", ro: "Canale online" },
  direct: { ru: "Прямые обращения", ro: "Solicitări directe" },
  own_search: { ru: "Собственный поиск", ro: "Căutare proprie" },
  partners: { ru: "Партнёры и рекомендации", ro: "Parteneri și recomandări" },
  other: { ru: "Другое", ro: "Altele" },
};

/** A–D: the letter and the words of each acquisition group */
export const ACQUISITION_LETTER: Readonly<Record<SourceAcquisition, "A" | "B" | "C" | "D">> = { marketing: "A", active_search: "B", partners: "C", recommendations: "D" };
export const ACQUISITION_LABEL: Readonly<Record<SourceAcquisition, Words>> = {
  marketing: { ru: "Маркетинг", ro: "Marketing" },
  active_search: { ru: "Активный поиск", ro: "Căutare activă" },
  partners: { ru: "Партнёры", ro: "Parteneri" },
  recommendations: { ru: "Рекомендации", ro: "Recomandări" },
};

/** the OWNER's list, in its order */
export const SOURCES = [
  { code: "site", group: "digital", origin: "inbound", channel: "site", acquisition: "marketing", label: { ru: "Сайт", ro: "Site" } },
  { code: "999", group: "digital", origin: "inbound", channel: "999", acquisition: "marketing", label: { ru: "999.md", ro: "999.md" } },
  { code: "google_organic", group: "digital", origin: "inbound", channel: "organic", acquisition: "marketing", label: { ru: "Google · органический поиск", ro: "Google · căutare organică" } },
  { code: "google_ads", group: "digital", origin: "inbound", channel: "google_ads", acquisition: "marketing", label: { ru: "Google Ads", ro: "Google Ads" } },
  { code: "linkedin", group: "digital", origin: "inbound", channel: "linkedin", acquisition: "marketing", label: { ru: "LinkedIn", ro: "LinkedIn" } },
  { code: "facebook", group: "digital", origin: "inbound", channel: "facebook", acquisition: "marketing", label: { ru: "Facebook", ro: "Facebook" } },
  { code: "instagram", group: "digital", origin: "inbound", channel: "instagram", acquisition: "marketing", label: { ru: "Instagram", ro: "Instagram" } },
  { code: "manager_search", group: "own_search", origin: "outbound", channel: null, acquisition: "active_search", label: { ru: "Самостоятельный поиск менеджером", ro: "Căutare proprie a managerului" } },
  { code: "head_search", group: "own_search", origin: "outbound", channel: null, acquisition: "active_search", label: { ru: "Самостоятельный поиск управляющим", ro: "Căutare proprie a directorului" } },
  { code: "retail_chains", group: "own_search", origin: "outbound", channel: null, acquisition: "active_search", label: { ru: "Торговые сети", ro: "Rețele comerciale" } },
  { code: "producers_brands", group: "own_search", origin: "outbound", channel: null, acquisition: "active_search", label: { ru: "Производители и бренды", ro: "Producători și branduri" } },
  { code: "brokers", group: "partners", origin: "broker", channel: null, acquisition: "partners", label: { ru: "Риелторы", ro: "Agenți imobiliari" } },
  { code: "recommendations", group: "partners", origin: "inbound", channel: null, acquisition: "recommendations", label: { ru: "Рекомендации", ro: "Recomandări" } },
  { code: "calls", group: "direct", origin: "inbound", channel: null, acquisition: "marketing", label: { ru: "Звонки", ro: "Apeluri" } },
  { code: "visits", group: "direct", origin: "inbound", channel: null, acquisition: "marketing", label: { ru: "Личные визиты", ro: "Vizite personale" } },
  { code: "repeat", group: "direct", origin: "inbound", channel: null, acquisition: "marketing", label: { ru: "Повторные обращения", ro: "Solicitări repetate" } },
  { code: "other", group: "other", origin: "inbound", channel: null, acquisition: null, label: { ru: "Другое", ro: "Altceva" } },
] as const satisfies readonly SourceEntry[];
export type SourceCode = (typeof SOURCES)[number]["code"];

/**
 * The values stored before the dictionary: `code` = the dictionary code they mean, or null when the OWNER's list has no place for them —
 * then `label` / `group` say what they are. Never written by the dictionary; a writer that adopts the codes stops producing them.
 */
export type LegacySource = { readonly code: SourceCode | null; readonly group: SourceGroup; readonly label?: Words; readonly acquisition?: SourceAcquisition | null };
export const LEGACY_SOURCES: Readonly<Record<string, LegacySource>> = {
  assistant: { code: "site", group: "digital" }, // the chat on the website
  tour: { code: "site", group: "digital" }, // the 360° tour on the website
  terms: { code: "site", group: "digital" }, // the commercial terms block on the website
  "999-call": { code: "999", group: "digital" }, // a call from a 999.md advert
  phone: { code: "calls", group: "direct" },
  broker: { code: "brokers", group: "partners" },
  legacy: { code: "other", group: "other" },
  outbound: { code: null, group: "own_search", acquisition: "active_search", label: { ru: "Собственный поиск · кто искал, не записано", ro: "Căutare proprie · autorul nu este înregistrat" } },
  telegram: { code: null, group: "direct", acquisition: "marketing", label: { ru: "Telegram", ro: "Telegram" } },
  desk: { code: null, group: "other", label: { ru: "Источник не указан", ro: "Sursa nu este indicată" } },
};

const BY_CODE: ReadonlyMap<string, SourceEntry> = new Map(SOURCES.map((entry) => [entry.code, entry]));
const NOT_GIVEN: Words = { ru: "Источник не указан", ro: "Sursa nu este indicată" };

export const isSourceCode = (value: unknown): value is SourceCode => typeof value === "string" && BY_CODE.has(value);
export const sourceEntry = (code: string): SourceEntry | null => BY_CODE.get(code) ?? null;

/** a stored value → its dictionary code (null: not given, or a stored value the OWNER's list has no place for) */
export function normalizeSource(raw: string | null | undefined): SourceCode | null {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return null;
  if (isSourceCode(value)) return value;
  return LEGACY_SOURCES[value]?.code ?? null;
}

/** the group of a stored value (null only when nothing was given or the value is unknown to the dictionary) */
export function sourceGroup(raw: string | null | undefined): SourceGroup | null {
  const value = (raw ?? "").trim().toLowerCase();
  const code = normalizeSource(value);
  return code ? BY_CODE.get(code)!.group : LEGACY_SOURCES[value]?.group ?? null;
}

/** the acquisition group A–D of a stored value (null: not given, «Другое», or unknown to the dictionary — «не определено») */
export function sourceAcquisition(raw: string | null | undefined): SourceAcquisition | null {
  const value = (raw ?? "").trim().toLowerCase();
  const code = normalizeSource(value);
  return code ? BY_CODE.get(code)!.acquisition : LEGACY_SOURCES[value]?.acquisition ?? null;
}

/** the words of a stored value: the dictionary's, a legacy value's own, or the value itself (an unknown code is shown, never hidden) */
export function sourceLabel(raw: string | null | undefined, lang: string): string {
  const l: SourceLang = lang === "ru" ? "ru" : "ro"; // RO by default (LANGUAGE POLICY)
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return NOT_GIVEN[l];
  const code = normalizeSource(value);
  if (code) return BY_CODE.get(code)!.label[l];
  return LEGACY_SOURCES[value]?.label?.[l] ?? value;
}

/**
 * The entry points of an enquiry (visit_requests / clients `source` as the cabinet's own writers store it): the finer words of the place
 * on the website or the platform where the enquiry started. The dictionary code of each stays the one LEGACY_SOURCES gives (marketing
 * and the A–D groups count by the code); these words only name the entry point in the Desk's lists, cards and analytics filter. A value
 * that is not an entry point is worded by the dictionary (`entryPointLabel`).
 */
export const ENTRY_POINT_WORDS: Readonly<Record<SourceLang, Readonly<Record<string, string>>>> = {
  ru: { site: "Сайт · запись на просмотр", tour: "Тур 360°", assistant: "Чат на сайте", telegram: "Telegram", phone: "Звонок", terms: "Сайт · коммерческие условия", desk: "Создано сотрудником", "999": "999.md · чат", "999-call": "999.md · звонок" },
  ro: { site: "Site · programare vizionare", tour: "Tur 360°", assistant: "Chat pe site", telegram: "Telegram", phone: "Apel", terms: "Site · condiții comerciale", desk: "Creat de angajat", "999": "999.md · chat", "999-call": "999.md · apel" },
};
/** the words of a stored value in the Desk: its entry point's own, otherwise the dictionary's (sourceLabel) */
export function entryPointLabel(raw: string | null | undefined, lang: string): string {
  const l: SourceLang = lang === "ru" ? "ru" : "ro"; // RO by default (LANGUAGE POLICY)
  const value = (raw ?? "").trim().toLowerCase();
  return ENTRY_POINT_WORDS[l][value] ?? sourceLabel(value, l);
}

/** a stored value → the marketing channel whose spend it carries (null: no marketing spend of its own) */
export const channelOfSource = (raw: string | null | undefined): MktChannel | null => {
  const code = normalizeSource(raw);
  return code ? BY_CODE.get(code)!.channel : null;
};

/** a marketing channel → the dictionary codes that carry its spend ([] — spend no source carries: e-mail, outdoor, other) */
export const sourcesOfChannel = (channel: string): SourceCode[] => SOURCES.filter((entry) => entry.channel === channel).map((entry) => entry.code);

/** every stored value that means a code — for a filter on stored rows: `initial_source IN (…)` */
export const storedValuesOf = (code: SourceCode): string[] => [code, ...Object.entries(LEGACY_SOURCES).filter(([, legacy]) => legacy.code === code).map(([value]) => value)];

/**
 * SQL: a stored value → its dictionary code (the stored value itself when the dictionary has no code for it) — for GROUP BY / filters in a
 * statement. The values are this file's constants; `expr` is the caller's column expression, e.g. sourceSql("COALESCE(o.initial_source, c.source)").
 */
export function sourceSql(expr: string): string {
  const pairs = Object.entries(LEGACY_SOURCES).filter(([, legacy]) => legacy.code !== null).map(([value, legacy]) => `WHEN '${value}' THEN '${legacy.code}'`);
  return `(CASE LOWER(TRIM(${expr})) ${pairs.join(" ")} ELSE LOWER(TRIM(${expr})) END)`;
}

/**
 * SQL: a stored value → its acquisition group A–D (NULL when it has none) — for GROUP BY / filters in a statement, the same rule as
 * sourceAcquisition(). The values are this file's constants; `expr` is the caller's column expression.
 */
export function acquisitionSql(expr: string): string {
  const pairs: string[] = [];
  for (const entry of SOURCES) if (entry.acquisition) pairs.push(`WHEN '${entry.code}' THEN '${entry.acquisition}'`);
  for (const [value, legacy] of Object.entries(LEGACY_SOURCES)) {
    const acquisition = legacy.code ? BY_CODE.get(legacy.code)!.acquisition : legacy.acquisition ?? null;
    if (acquisition) pairs.push(`WHEN '${value}' THEN '${acquisition}'`);
  }
  return `(CASE LOWER(TRIM(${expr})) ${pairs.join(" ")} ELSE NULL END)`;
}
