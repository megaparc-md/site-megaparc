/**
 * WEBSITE CONTENT IN THE COMMERCIAL DESK — the schema (OWNER decisions D1–D4, 09.12.2026; RM review of CMS v1, stage 1).
 *
 * Content is data, never code: an employee edits only the SLOTS declared here — a whitelist of fields of the Moscova 20 and Moscova 9
 * pages. A slot is plain text in RO / RU / EN (one line, a short text, or a heading with its accented ending) or the choice of one
 * photograph from the property's approved set. Never a slot: a figure (areas, rates, totals — the commercial register owns them), a
 * status or a date of availability, a link, markup, a style or a script. Unknown keys are refused.
 *
 * ONE pure module with no imports: the Desk validates with it as the employee types, the server (server/assistant) validates every write
 * with it, and the site build validates the approved snapshot with it before applying it (src/content/cms-overlay.ts) — the server branch
 * carries this file byte for byte, like engine.ts.
 */

export const CMS_SCHEMA = "megaparc-cms/1";
export const CMS_OBJECTS = ["moscova-20", "moscova-9"] as const;
export type CmsObject = (typeof CMS_OBJECTS)[number];
export const isCmsObject = (value: unknown): value is CmsObject => typeof value === "string" && (CMS_OBJECTS as readonly string[]).includes(value);

export const CMS_LANGS = ["ro", "ru", "en"] as const;
export type CmsLang = (typeof CMS_LANGS)[number];
export type CmsText = Record<CmsLang, string>;

/** the whole draft of one object, as JSON, never above this (the server refuses a larger body) */
export const CMS_MAX_BYTES = 64 * 1024;
/** revisions kept per draft — the history and the restore without a developer */
export const CMS_MAX_REVISIONS = 50;

/**
 * line — one line · text — a short text of `lines` lines · accent — a heading and its accented (bold) ending · photo — one approved frame ·
 * order — one of the allowed arrangements of a group of scenes (never a free order: anchors and required scenes stay where they are)
 */
export type CmsSlotKind = "line" | "text" | "accent" | "photo" | "order";
export type CmsAccent = { lead: string; accent: string };
export type CmsValue = CmsText | Record<CmsLang, CmsAccent> | string;
export type CmsFields = Record<string, CmsValue>;

/**
 * The risk of a change (OWNER «approval by the significance of the change», 09.12.2026) — FIXED per slot, never chosen by the employee;
 * the server takes the strictest category among the slots that really changed:
 *   A · editorial — ordinary text without commercial facts, an approved photograph, SEO title / description, the arrangement of scenes:
 *       an administrator may approve their own draft (the journal says «approved by the author»);
 *   B · significant — anything that describes the property or the offer (headline, readiness, reasons, technical captions, arguments,
 *       contacts, availability, areas): the approver is NOT the author; with no second approver the draft goes to the OWNER;
 *   C · OWNER only — rates, taxes, deposit, indexation, lease term, engineering maintenance, other approved obligations, budgets, rights:
 *       only the OWNER approves; an administrator registers and carries out the OWNER's decision.
 */
export type CmsRisk = "A" | "B" | "C";
export const CMS_RISK_RANK: Record<CmsRisk, number> = { A: 1, B: 2, C: 3 };

type Words = CmsText;
export type CmsSlot = {
  id: string;
  /** the editor card the slot belongs to */
  section: string;
  kind: CmsSlotKind;
  risk: CmsRisk;
  label: Words;
  hint?: Words;
  /** text slots: the longest text a language may hold (characters, after trimming) */
  max?: number;
  /** text slots: how many lines (separated by a line break) — `[1, 1]` for one paragraph */
  lines?: [number, number];
  /** photo slots: the keys of the property's approved frames · order slots: the ids of the allowed arrangements */
  options?: string[];
  /** order slots: what each arrangement shows, in words */
  optionLabels?: Record<string, Words>;
  /**
   * the site's own text of this slot may carry a figure of the register (the Moscova 20 search description names its 625,7 m²): kept as it
   * is while untouched; an edited text follows every rule — the figures stay with the register
   */
  siteFacts?: true;
};
export type CmsSection = { id: string; title: Words; hint?: Words };

const w = (ru: string, ro: string, en: string): Words => ({ ru, ro, en });

/** the eight OWNER-approved processed interiors of Moscova 20 (OWNER photography replacement 2026-11-11, used as supplied) */
const M20_INTERIORS = ["intGroundHall", "intGroundGlazing", "intStairDetail", "intLowerWide", "intLowerDepth", "intLowerStairHall", "intLowerColumns", "intLowerExit"];
/** the photo-story frames an employee may re-pick (frame 01 «Адрес» stays the street-level entrance) */
const M20_STORY = [
  { key: "light", label: w("Кадр 02 · Свет", "Cadrul 02 · Lumina", "Frame 02 · Light") },
  { key: "space", label: w("Кадр 03 · Пространство", "Cadrul 03 · Spațiul", "Frame 03 · Space") },
  { key: "connection", label: w("Кадр 04 · Связь уровней", "Cadrul 04 · Legătura dintre niveluri", "Frame 04 · Between the levels") },
  { key: "lower", label: w("Кадр 05 · Нижний уровень", "Cadrul 05 · Nivelul inferior", "Frame 05 · Lower ground floor") },
  { key: "base", label: w("Кадр 06 · Инженерные системы", "Cadrul 06 · Instalații", "Frame 06 · Engineering") },
];

const SEO_SECTION: CmsSection = { id: "seo", title: w("Поиск и ссылки", "Căutare și linkuri", "Search and shared links"), hint: w("Как страница выглядит в поиске и в карточке ссылки. Адрес страницы, языковые версии, картинка ссылки и правила индексации не меняются.", "Cum arată pagina în căutare și în cardul linkului. Adresa paginii, versiunile lingvistice, imaginea linkului și regulile de indexare nu se schimbă.", "How the page looks in search results and in a shared link's card. The page address, the language versions, the link image and the indexing rules never change.") };
const seoSlots = (): CmsSlot[] => [
  { id: "seo.title", section: "seo", kind: "line", risk: "A", max: 70, label: w("Заголовок в поиске", "Titlul în căutare", "Title in search results"), hint: w("До 70 знаков; лучше до 60 — длиннее поиск обрезает.", "Până la 70 de caractere; mai bine sub 60 — căutarea taie restul.", "Up to 70 characters; better under 60 — search engines cut the rest.") },
  { id: "seo.description", section: "seo", kind: "line", risk: "A", max: 180, siteFacts: true, label: w("Описание в поиске", "Descrierea în căutare", "Description in search results"), hint: w("До 180 знаков. Площади и другие цифры берутся из данных объекта — в описании их не пишут.", "Până la 180 de caractere. Suprafețele și alte cifre se iau din datele imobilului — nu se scriu în descriere.", "Up to 180 characters. Areas and other figures come from the property's data — they are not written into the description.") },
];

const SECTIONS: Record<CmsObject, CmsSection[]> = {
  "moscova-20": [
    { id: "hero", title: w("Первый экран", "Primul ecran", "First screen"), hint: w("Площадь, статус и кнопки берутся из данных объекта.", "Suprafața, statutul și butoanele se iau din datele imobilului.", "The area, the status and the buttons come from the property's data.") },
    { id: "reasons", title: w("Три причины для просмотра", "Trei motive pentru o vizionare", "Three reasons for a viewing") },
    { id: "story", title: w("Фотографии", "Fotografii", "Photographs"), hint: w("Только утверждённые фото объекта.", "Doar fotografiile aprobate ale imobilului.", "The property's approved photographs only.") },
    { id: "capex", title: w("Готовность помещения", "Pregătirea spațiului", "Readiness of the premises") },
    { id: "viewing", title: w("Просмотр", "Vizionare", "Viewing") },
    { id: "layout", title: w("Порядок разделов", "Ordinea secțiunilor", "Order of the sections"), hint: w("Только разрешённые варианты. Фильм, тур, форматы, планы, расчёт и запись на просмотр остаются на своих местах.", "Doar variantele permise. Filmul, turul, formatele, planurile, calculul și programarea vizionării rămân la locul lor.", "Allowed arrangements only. The film, the tour, the formats, the plans, the calculation and the viewing request stay where they are.") },
    SEO_SECTION,
  ],
  "moscova-9": [
    { id: "hero", title: w("Первый экран", "Primul ecran", "First screen"), hint: w("Площадь, конфигурации и цифры под заголовком берутся из данных объекта.", "Suprafața, configurațiile și cifrele de sub titlu se iau din datele imobilului.", "The area, the configurations and the figures under the headline come from the property's data.") },
    { id: "why", title: w("Почему Moscova 9", "De ce Moscova 9", "Why Moscova 9") },
    SEO_SECTION,
  ],
};

/**
 * the slots, each with its fixed risk (the table sent to the RM on 09.12.2026): what describes the property or the offer is B; photographs
 * from the approved set, section subtitles, the viewing invitation, the arrangement of scenes and the search texts are A; nothing here is C
 * (rates, terms and obligations are figures of the commercial register, never page text — the schema refuses money, areas, percentages and dates)
 */
const SLOTS: Record<CmsObject, CmsSlot[]> = {
  "moscova-20": [
    { id: "hero.title", section: "hero", kind: "line", risk: "B", max: 80, label: w("Заголовок", "Titlul", "Headline") },
    { id: "hero.support", section: "hero", kind: "text", risk: "B", max: 240, lines: [2, 2], label: w("Текст под заголовком", "Textul de sub titlu", "Text under the headline"), hint: w("Две строки: главная мысль, затем пояснение.", "Două rânduri: ideea principală, apoi explicația.", "Two lines: the key thought, then the explanation.") },
    { id: "reasons.location", section: "reasons", kind: "line", risk: "B", max: 60, label: w("01 · Локация", "01 · Locație", "01 · Location") },
    { id: "reasons.base", section: "reasons", kind: "line", risk: "B", max: 90, label: w("02 · Базовые работы", "02 · Lucrări de bază", "02 · Core works") },
    { id: "reasons.flex", section: "reasons", kind: "line", risk: "B", max: 130, label: w("03 · Гибкость", "03 · Flexibilitate", "03 · Flexibility") },
    { id: "story.lead", section: "story", kind: "line", risk: "A", max: 110, label: w("Подзаголовок раздела", "Subtitlul secțiunii", "Section subtitle") },
    ...M20_STORY.flatMap((frame) => [
      { id: `story.${frame.key}.photo`, section: "story", kind: "photo" as const, risk: "A" as const, options: M20_INTERIORS, label: frame.label },
      { id: `story.${frame.key}.caption`, section: "story", kind: "line" as const, risk: "B" as const, max: 160, label: w(`${frame.label.ru} · подпись`, `${frame.label.ro} · legenda`, `${frame.label.en} · caption`) },
    ]),
    { id: "capex.photo", section: "capex", kind: "photo", risk: "A", options: M20_INTERIORS, label: w("Фото блока", "Fotografia blocului", "The block's photograph") },
    { id: "viewing.title", section: "viewing", kind: "text", risk: "A", max: 90, lines: [1, 2], label: w("Заголовок", "Titlul", "Headline"), hint: w("Одна или две строки.", "Unul sau două rânduri.", "One or two lines.") },
    { id: "viewing.lead", section: "viewing", kind: "line", risk: "A", max: 220, label: w("Текст", "Textul", "Text") },
    {
      id: "layout.story", section: "layout", kind: "order", risk: "A", options: ["location-first", "photos-first"],
      label: w("Локация и фотографии", "Locația și fotografiile", "Location and photographs"),
      optionLabels: {
        "location-first": w("Сначала локация, затем фотографии", "Mai întâi locația, apoi fotografiile", "The location first, then the photographs"),
        "photos-first": w("Сначала фотографии, затем локация", "Mai întâi fotografiile, apoi locația", "The photographs first, then the location"),
      },
    },
    ...seoSlots(),
  ],
  "moscova-9": [
    { id: "hero.title", section: "hero", kind: "accent", risk: "B", max: 110, label: w("Заголовок", "Titlul", "Headline"), hint: w("Окончание заголовка выделяется на сайте жирным.", "Finalul titlului apare îngroșat pe site.", "The ending of the headline is shown in bold on the site.") },
    { id: "hero.keys.0", section: "hero", kind: "line", risk: "B", max: 60, label: w("Подпись к цифре 1", "Legenda cifrei 1", "Caption of figure 1") },
    { id: "hero.keys.1", section: "hero", kind: "line", risk: "B", max: 60, label: w("Подпись к цифре 2", "Legenda cifrei 2", "Caption of figure 2") },
    { id: "hero.keys.2", section: "hero", kind: "line", risk: "B", max: 60, label: w("Подпись к цифре 3", "Legenda cifrei 3", "Caption of figure 3") },
    { id: "why.title", section: "why", kind: "accent", risk: "A", max: 70, label: w("Заголовок раздела", "Titlul secțiunii", "Section headline"), hint: w("Окончание заголовка выделяется на сайте жирным.", "Finalul titlului apare îngroșat pe site.", "The ending of the headline is shown in bold on the site.") },
    ...["01", "02", "03", "04"].flatMap((no) => [
      { id: `why.${no}.title`, section: "why", kind: "line" as const, risk: "B" as const, max: 40, label: w(`Аргумент ${no} · заголовок`, `Argumentul ${no} · titlu`, `Argument ${no} · title`) },
      { id: `why.${no}.text`, section: "why", kind: "line" as const, risk: "B" as const, max: 260, label: w(`Аргумент ${no} · текст`, `Argumentul ${no} · text`, `Argument ${no} · text`) },
    ]),
    ...seoSlots(),
  ],
};

export const cmsSections = (object: CmsObject): CmsSection[] => SECTIONS[object];
export const cmsSlots = (object: CmsObject): CmsSlot[] => SLOTS[object];
export const cmsSlot = (object: CmsObject, id: string): CmsSlot | undefined => SLOTS[object].find((slot) => slot.id === id);

/* ------------------------------------------------------------------ */
/* Validation                                                           */
/* ------------------------------------------------------------------ */

/**
 * Plain text only. Refused: markup and template characters, the bold marker (an accent is its own field), control and invisible
 * characters (a line break only where a slot has several lines), links. Refused as well, because they belong to the commercial register
 * or to the unit record and never to free text: a sum of money, an area, a percentage, a calendar date.
 */
// a text of several lines keeps its line breaks, nothing else (the escapes are written out on purpose: a literal invisible character is lost in review)
const FORBIDDEN_MULTILINE = /[<>{}`*\\\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/u;
// the same, with the line break refused too
const FORBIDDEN_LINE = /[<>{}`*\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/u;
const LINK = /(?:https?:|www\.|mailto:|tel:|:\/\/)/iu;
const AREA = /\d\s*(?:m²|m2|м²|м2|mp(?!\p{L})|m\.p\.|кв\.?\s?м(?!\p{L})|sq\.?\s?m(?!\p{L})|ha(?!\p{L})|га(?!\p{L}))/iu;
const PERCENT = /\d\s*%/u;
// NO LOOKBEHIND in this file: it ships in the Desk and the public pages (target ES2017 / Safari ≥ 15 — Safari before 16.4 cannot even parse
// a lookbehind literal, and the whole chunk would fail). «Not after a letter / a digit» is checked by hand on the code point before the
// match; a start that fails is retried one character later — the same answers as the negative lookbehinds «not after \p{L}» (/iu) and
// «not after \d» (/u) gave (scripts/qa-cms.mjs compares them with Node's lookbehind as the oracle).
const MONEY_SIGN = /[€$£]/u;
const MONEY_WORD = /(?:eur|euro|евро|mdl|lei|лей|леев|usd)(?!\p{L})/giu;
const MONEY_NOT_AFTER = /\p{L}/iu;
const DATE_AT = /\d{1,2}[./]\d{1,2}[./]\d{2,4}(?!\d)/gu;
const DATE_NOT_AFTER = /\d/u;
function matchesAfter(pattern: RegExp, text: string, notAfter: RegExp): boolean {
  for (let from = 0; from <= text.length;) {
    pattern.lastIndex = from;
    const match = pattern.exec(text);
    if (!match) return false;
    const before = Array.from(text.slice(Math.max(0, match.index - 2), match.index)).pop();
    if (before === undefined || !notAfter.test(before)) return true;
    from = match.index + 1;
  }
  return false;
}
/** a sum of money: a currency sign, or a currency word that is not part of a longer word */
export const cmsHasMoney = (text: string): boolean => MONEY_SIGN.test(text) || matchesAfter(MONEY_WORD, text, MONEY_NOT_AFTER);
/** a calendar date d.m.y / d/m/y that is not part of a longer number */
export const cmsHasDate = (text: string): boolean => matchesAfter(DATE_AT, text, DATE_NOT_AFTER);

export type CmsProblem =
  | "unknown" | "shape" | "empty" | "too-long" | "lines" | "chars" | "link" | "money" | "area" | "percent" | "date" | "photo" | "order";
export type CmsError = { slot: string; lang?: CmsLang; part?: "lead" | "accent"; problem: CmsProblem };

function checkText(text: unknown, slot: CmsSlot, ready: boolean, multiline: boolean): CmsProblem | null {
  if (typeof text !== "string") return "shape";
  const value = text.trim();
  if (!value) return ready ? "empty" : null;
  if (slot.max !== undefined && value.length > slot.max) return "too-long";
  if ((multiline ? FORBIDDEN_MULTILINE : FORBIDDEN_LINE).test(value)) return "chars";
  if (LINK.test(value)) return "link";
  if (cmsHasMoney(value)) return "money";
  if (AREA.test(value)) return "area";
  if (PERCENT.test(value)) return "percent";
  if (cmsHasDate(value)) return "date";
  if (multiline && slot.lines) {
    const lines = value.split("\n");
    // never an empty line, never more lines than the slot holds; fewer only while it is a draft
    if (lines.some((line) => !line.trim()) || lines.length > slot.lines[1] || (ready && lines.length < slot.lines[0])) return "lines";
  }
  return null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * mode "draft" — what may be saved: every rule but completeness (a language may still be empty);
 * mode "ready" — what may be submitted, approved and published: every language of every slot present filled in.
 * A slot left out of `fields` keeps the site's current text — only the slots an employee changed are carried.
 */
export function validateCmsFields(object: CmsObject, fields: unknown, mode: "draft" | "ready"): CmsError[] {
  if (!isRecord(fields)) return [{ slot: "", problem: "shape" }];
  const errors: CmsError[] = [];
  const ready = mode === "ready";
  for (const [id, value] of Object.entries(fields)) {
    const slot = cmsSlot(object, id);
    if (!slot) { errors.push({ slot: id, problem: "unknown" }); continue; }
    // a photograph only from the approved set, an arrangement only from the allowed ones — never a path, a URL or a free order
    if (slot.kind === "photo" || slot.kind === "order") {
      if (typeof value !== "string" || !slot.options?.includes(value)) errors.push({ slot: id, problem: slot.kind });
      continue;
    }
    if (!isRecord(value) || Object.keys(value).some((key) => !(CMS_LANGS as readonly string[]).includes(key))) { errors.push({ slot: id, problem: "shape" }); continue; }
    for (const lang of CMS_LANGS) {
      // a language left out counts as empty: allowed in a draft, refused when ready
      const text = value[lang] ?? (slot.kind === "accent" ? { lead: "", accent: "" } : "");
      if (slot.kind === "accent") {
        if (!isRecord(text) || Object.keys(text).some((key) => key !== "lead" && key !== "accent")) { errors.push({ slot: id, lang, problem: "shape" }); continue; }
        for (const part of ["lead", "accent"] as const) {
          const problem = checkText(text[part] ?? "", { ...slot, lines: undefined }, ready, false);
          if (problem) errors.push({ slot: id, lang, part, problem });
        }
        const total = `${String(text.lead ?? "").trim()} ${String(text.accent ?? "").trim()}`.trim().length;
        if (slot.max !== undefined && total > slot.max) errors.push({ slot: id, lang, problem: "too-long" });
        continue;
      }
      const problem = checkText(text, slot, ready, slot.kind === "text");
      if (problem) errors.push({ slot: id, lang, problem });
    }
  }
  if (new TextEncoder().encode(JSON.stringify(fields)).length > CMS_MAX_BYTES) errors.push({ slot: "", problem: "too-long" });
  return errors;
}

/** the canonical text of a set of fields (keys sorted, values trimmed) — what the fingerprint and the comparison read */
export function canonicalCmsFields(fields: CmsFields): string {
  // total over any input (a draft may be incomplete, an invalid value is still fingerprinted): a missing part counts as empty
  const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const tidy = (value: unknown): unknown => {
    if (typeof value === "string") return value.trim();
    if (!isRecord(value)) return null;
    return Object.fromEntries(CMS_LANGS.map((lang) => {
      const text = value[lang];
      return [lang, isRecord(text) ? { lead: str(text.lead), accent: str(text.accent) } : str(text)];
    }));
  };
  return JSON.stringify(Object.keys(fields).sort().map((key) => [key, tidy(fields[key])]));
}

/*
 * SHA-256 (FIPS 180-4) of the UTF-8 canonical text — the identity of an approved snapshot (RM review: «only the exact approved version»,
 * §14): 64 hex digits, stored in full by the server and the snapshot file, compared in full by the build and the release tool; the first 8
 * are only a short label for a journal line or a report. Written out here (synchronous, no import) so that the Desk, the Worker, the build
 * and node compute it with the very same code; scripts/qa-cms.mjs checks it against the standard vectors and node:crypto.
 */
const frac32 = (x: number) => ((x - Math.floor(x)) * 0x100000000) >>> 0;
const PRIMES = (() => {
  const found: number[] = [];
  for (let candidate = 2; found.length < 64; candidate++) if (found.every((p) => candidate % p !== 0)) found.push(candidate);
  return found;
})();
const SHA_K = PRIMES.map((p) => frac32(Math.cbrt(p)));
const SHA_H = PRIMES.slice(0, 8).map((p) => frac32(Math.sqrt(p)));
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const size = Math.ceil((bytes.length + 9) / 64) * 64;
  const data = new Uint8Array(size);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  const bits = bytes.length * 8;
  view.setUint32(size - 8, Math.floor(bits / 0x100000000));
  view.setUint32(size - 4, bits >>> 0);
  const h = SHA_H.slice();
  const w = new Array<number>(64);
  for (let offset = 0; offset < size; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      k = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, k].forEach((value, i) => { h[i] = (h[i] + value) >>> 0; });
  }
  return h.map((value) => value.toString(16).padStart(8, "0")).join("");
}

/** the identity of a set of fields: SHA-256 of its canonical text (64 hex digits) — the same in the Desk, the server, the build and the release tool */
export const cmsFingerprint = (fields: CmsFields): string => sha256Hex(canonicalCmsFields(fields));
/** the short label of a fingerprint for a journal line or a report — never used to compare */
export const cmsShortId = (fingerprint: string): string => fingerprint.slice(0, 8);
export const CMS_FINGERPRINT = /^[0-9a-f]{64}$/;

/* ------------------------------------------------------------------ */
/* The category of a change and who may approve it                      */
/* ------------------------------------------------------------------ */

/**
 * the slots that really changed between two sets of fields (the approved content and the draft): a slot carried by one side only, or
 * carried by both with a different canonical value — a slot left out of a set means «the site's own text», so leaving it out IS a change
 * when the other side carries it
 */
export function cmsChangedSlots(before: CmsFields, after: CmsFields): string[] {
  const ids = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return ids.filter((id) => (id in before) !== (id in after) || canonicalCmsFields({ [id]: before[id] }) !== canonicalCmsFields({ [id]: after[id] }));
}

/** the category of a change: the strictest risk among the changed slots (an unknown slot counts as C) · null — nothing changed */
export function cmsCategory(object: CmsObject, changed: readonly string[]): CmsRisk | null {
  let worst: CmsRisk | null = null;
  for (const id of changed) {
    const risk = cmsSlot(object, id)?.risk ?? "C";
    if (!worst || CMS_RISK_RANK[risk] > CMS_RISK_RANK[worst]) worst = risk;
  }
  return worst;
}

/**
 * the objects a person's CMS rights reach — cms.read for reading (the page, the drafts, the history of approvals), cms.edit for editing:
 * an administrator and the OWNER every object; the commercial manager and management only the objects they answer for — `objects` =
 * the server's assignedObjects(staff, 'responsible'), read from object_assignments (migration 0014; never the viewing list
 * staff_properties) — OWNER «CMS GOVERNANCE» and the RM's notes of 09.12.2026. The right decides WHAT, this scope decides WHERE; the server
 * decides with this function, the Desk only follows it.
 */
export function cmsInScope(person: { roles: readonly string[]; objects: readonly string[]; owner?: boolean }, object: CmsObject): boolean {
  return Boolean(person.owner) || person.roles.includes("administrator") || person.objects.includes(object);
}

/** an approver as the server knows them: a staff id, the OWNER flag (DESK_OWNER_IDS — data of the environment, never a role in the Desk), the right */
export type CmsApprover = { id: string; owner: boolean; canApprove: boolean };
/** approver · any approver (A) · second — an approver who is not the author (B) · owner — the OWNER's decision (C, or B with no second approver) */
export type CmsRoute = "approver" | "second" | "owner";

/**
 * where a submitted draft goes: computed by the server from the category and the people who hold the right — never chosen by the author.
 * `authors` = every employee who saved or restored the draft since the last approval (a draft has no single hand to hide behind).
 */
export function cmsRoute(category: CmsRisk, authors: readonly string[], approvers: readonly CmsApprover[]): CmsRoute {
  if (category === "A") return "approver";
  if (category === "C") return "owner";
  // B: someone other than the author; an administrator first, else the OWNER — and when the OWNER is the author and nobody else holds the
  // right, the draft waits for a second authorised person (never approved by its own author)
  const others = approvers.filter((person) => !authors.includes(person.id) && (person.canApprove || person.owner));
  if (others.some((person) => !person.owner)) return "second";
  return others.some((person) => person.owner) ? "owner" : "second";
}

/**
 * may this person approve this draft? null — yes; otherwise the reason. The same rule decides on the server at the approval, and again in
 * the release tool (scripts/cms-snapshot.mjs) over the stored journal before a snapshot reaches the site.
 *   A — anyone holding the right, an author included (the journal then says «утверждено автором черновика»);
 *   B — anyone holding the right who is not an author of the draft (the OWNER included);
 *   C — the OWNER only (the administrator registers and carries out the OWNER's decision; the OWNER's own draft included).
 */
export function cmsApprovalProblem(category: CmsRisk, authors: readonly string[], approver: CmsApprover): "forbidden" | "author" | "owner-only" | null {
  if (category === "C") return approver.owner ? null : "owner-only";
  if (!approver.canApprove && !approver.owner) return "forbidden";
  if (category === "B" && authors.includes(approver.id)) return "author";
  return null;
}

/** an approval by an author of the draft (possible for category A only) — shown and journaled as «утверждено автором черновика» */
export const cmsSelfApproved = (authors: readonly string[], approverId: string): boolean => authors.includes(approverId);

/** the basis of a change (required at submission, kept with the snapshot and the journal): plain text, 1–500 characters */
export const CMS_BASIS_MAX = 500;
export function cmsBasisProblem(basis: unknown): "empty" | "too-long" | "chars" | null {
  if (typeof basis !== "string" || !basis.trim()) return "empty";
  if (basis.trim().length > CMS_BASIS_MAX) return "too-long";
  return FORBIDDEN_MULTILINE.test(basis.trim()) ? "chars" : null;
}

/* ------------------------------------------------------------------ */
/* The approved snapshot the site is built from                         */
/* ------------------------------------------------------------------ */

/**
 * how an approval was given, as the journal records it: author — an administrator approved their own editorial draft (A only, «утверждено
 * автором черновика») · approver — another holder of the right (A) · second — a second approver who is not an author (B) · owner — the
 * OWNER (any category; the only one for C)
 */
export type CmsApproverRole = "author" | "approver" | "second" | "owner";
export const CMS_APPROVER_ROLES: readonly CmsApproverRole[] = ["author", "approver", "second", "owner"];
/** the role an approval takes — from the category, the authors and the approver; the server stores it, the release tool recomputes it */
export const cmsApproverRole = (category: CmsRisk, authors: readonly string[], approver: CmsApprover): CmsApproverRole =>
  approver.owner ? "owner" : category === "A" ? (authors.includes(approver.id) ? "author" : "approver") : "second";

/**
 * one object of the snapshot the site is built from (scripts/cms-snapshot.mjs writes it from the server's journal, after checking it): the
 * approved version n, its full SHA-256, when, its category and how it was approved. Never a name, a staff id or the basis — the file is read
 * by the pages and the Desk's preview and may reach a bundle; the people and the basis stay in the Desk's journal.
 */
export type CmsSnapshotEntry = { n: number; fingerprint: string; approvedAt: string; category: CmsRisk; approverRole: CmsApproverRole; fields: CmsFields };
export type CmsSnapshot = { schema: typeof CMS_SCHEMA; objects: Partial<Record<CmsObject, CmsSnapshotEntry>> };

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

/**
 * the snapshot file is checked as a whole: its schema, its objects, every entry complete and valid, its fingerprint true, and its approval
 * consistent with the category (C only by the OWNER; an author's own approval only for A)
 */
export function snapshotProblems(snapshot: unknown): string[] {
  if (!isRecord(snapshot) || snapshot.schema !== CMS_SCHEMA || !isRecord(snapshot.objects)) return ["schema"];
  const problems: string[] = [];
  for (const [object, entry] of Object.entries(snapshot.objects)) {
    if (!isCmsObject(object)) { problems.push(`${object}: unknown object`); continue; }
    if (!isRecord(entry) || !Number.isSafeInteger(entry.n) || (entry.n as number) < 1 || typeof entry.fingerprint !== "string" || !CMS_FINGERPRINT.test(entry.fingerprint) || typeof entry.approvedAt !== "string" || !ISO_INSTANT.test(entry.approvedAt) || !isRecord(entry.fields)) { problems.push(`${object}: shape`); continue; }
    const extra = Object.keys(entry).filter((key) => !["n", "fingerprint", "approvedAt", "category", "approverRole", "fields"].includes(key));
    if (extra.length) problems.push(`${object}: unknown keys ${extra.join(", ")}`);
    const category = entry.category as CmsRisk;
    const role = entry.approverRole as CmsApproverRole;
    if (!(category in CMS_RISK_RANK) || !CMS_APPROVER_ROLES.includes(role)) problems.push(`${object}: approval`);
    else if ((category === "C" && role !== "owner") || (category === "B" && !["second", "owner"].includes(role)) || (category !== "A" && role === "author")) problems.push(`${object}: ${category} approved as ${role}`);
    for (const error of validateCmsFields(object, entry.fields, "ready")) problems.push(`${object}: ${error.slot}${error.lang ? `.${error.lang}` : ""}${error.part ? `.${error.part}` : ""} ${error.problem}`);
    if (cmsFingerprint(entry.fields as CmsFields) !== entry.fingerprint) problems.push(`${object}: fingerprint`);
  }
  return problems;
}
