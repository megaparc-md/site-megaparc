import type { DeskTerms } from "@/data/commercial-register";

/**
 * THE FREE TEXT OF AN ADVERT AGAINST THE APPROVED TERMS (OWNER directive 09.12.2026 «COMMERCIAL DATA», first slice; OWNER decisions D5 /
 * D6): the structured price and area of a 999 advert are reconciled already (ads.tsx → syncOf); this reads the title and the description
 * for figures with a unit — m² and € — and names what the commercial register does not hold:
 *   · area    — an m² figure that is none of the object's external areas (rounding as copy rounds is accepted: 625,7 → 626);
 *   · price   — a € figure that is none of the approved amounts (or any € figure where the rates are on request);
 *   · rounded — an approved amount written rounded (D5: an advert carries the full amount; only a platform field that takes whole numbers
 *               is rounded, and that is the structured price, not the text);
 *   · vat     — a field that names amounts without the «excl. VAT» mark, or with an «incl. VAT» mark (D5: never mix the two).
 * A WARNING ONLY: it never blocks a save, never changes the text and never sends anything. Pure (no DOM) —
 * scripts/qa-commercial-register.mjs runs the same function.
 */

export type TermsFinding =
  | { kind: "area" | "price"; text: string; value: number }
  | { kind: "rounded"; text: string; value: number; approved: number }
  | { kind: "vat"; text: string; value: number; mark: "missing" | "incl" };

// a number as written in RO / RU / EN copy: «7 687,25» · «7.687» · «7,687.25» · «625,7» · «626» (groups of three after a space, a dot or a comma)
const NUM = String.raw`(\d{1,3}(?:[    .,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)`;
// Safari before 16.4 has no lookbehind: a pattern with one fails to compile and — built at module load — takes the Desk with it (d5,
// 09.12). «Not right after a digit / a letter» is checked on the character before the match instead (`after`): the same leftmost
// match, a start that fails is tried again one character later.
const NUMBER_BEFORE = /[\d.,]/u;
const AREA_UNIT = String.raw`(?:m²|m2|mp\b|m\.p\.|м²|м2|кв\.?\s?м(?!\p{L})\.?|sq\.?\s?m\b|metri\s+p[ăa]tra[țţt]i)`;
const AREA = new RegExp(`${NUM}\\s?${AREA_UNIT}`, "giu");
const EUR_AFTER = new RegExp(`${NUM}\\s?(?:€|eur(?:o)?\\b|евро)`, "giu");
const EUR_BEFORE = new RegExp(`(?:€|\\beur(?:o)?\\b)\\s?${NUM}(?![\\d])`, "giu");
// the VAT marks of RO / RU / EN copy (a letter never stands right before a mark: «без НДС» is not «с НДС»)
const LETTER_BEFORE = /\p{L}/u;
const VAT_EXCL = new RegExp(`(?:f[ăa]r[ăa]\\s+TVA|\\+\\s?TVA|TVA\\s+nu\\s+este\\s+inclus[ăa]?|без\\s+(?:уч[её]та\\s+)?НДС|НДС\\s+не\\s+включ[её]н|excl(?:\\.|uding)?\\s+VAT|net\\s+of\\s+VAT|\\+\\s?VAT|VAT\\s+not\\s+included)`, "iu");
const VAT_INCL = new RegExp(`(?:cu\\s+TVA|inclusiv\\s+TVA|TVA\\s+inclus[ăa]?|с\\s+(?:уч[её]том\\s+)?НДС|включая\\s+НДС|НДС\\s+включ[её]н|incl(?:\\.|uding)?\\s+VAT|VAT\\s+included)`, "iu");

/** the code point right before `index` (a surrogate pair counts as one, as a `u` lookbehind reads it) */
function pointBefore(text: string, index: number): string {
  if (index <= 0) return "";
  const two = text.slice(Math.max(0, index - 2), index);
  return /^[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(two) ? two : text.slice(index - 1, index);
}

/** every match of `pattern` whose first character does not follow a character of `notBefore` — what a negative lookbehind in front of it would give */
function* after(pattern: RegExp, text: string, notBefore: RegExp): Generator<RegExpExecArray> {
  const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
  let from = 0;
  while (from <= text.length) {
    re.lastIndex = from;
    const match = re.exec(text);
    if (!match) return;
    if (notBefore.test(pointBefore(text, match.index))) { from = match.index + 1; continue; }
    yield match;
    from = match.index + Math.max(match[0].length, 1);
  }
}

/** «7 687,25» → 7687.25 · «7,687.25» → 7687.25 · «1.256,85» → 1256.85 · «625,7» → 625.7 · «7.687» → 7687 */
export function parseFigure(raw: string): number {
  const decimal = /[.,](\d{1,2})$/.exec(raw);
  const whole = (decimal ? raw.slice(0, decimal.index) : raw).replace(/\D/g, "");
  return Number(decimal ? `${whole}.${decimal[1]}` : whole);
}

/** the figure is the value itself, to the cent (16,67 names 16,666…) */
const exact = (written: number, approved: number) => Math.abs(written - approved) < 0.005 + 1e-9;
/** the figure is the value rounded as copy rounds it (one decimal, whole) */
const roundedOf = (written: number, approved: number) => written === Math.round(approved * 10) / 10 || written === Math.round(approved);

export function termsFindings(texts: readonly string[], terms: DeskTerms): TermsFinding[] {
  const found: TermsFinding[] = [];
  const seen = new Set<string>();
  const add = (finding: TermsFinding) => {
    const key = `${finding.kind}:${finding.value}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ ...finding, text: finding.text.trim().replace(/\s+/g, " ") });
  };
  for (const text of texts) {
    if (!text) continue;
    for (const match of after(AREA, text, NUMBER_BEFORE)) {
      const value = parseFigure(match[1]);
      if (Number.isFinite(value) && value > 0 && !terms.areas.some((area) => exact(value, area) || roundedOf(value, area))) add({ kind: "area", text: match[0], value });
    }
    let amounts: { text: string; value: number } | null = null;
    for (const matches of [after(EUR_AFTER, text, NUMBER_BEFORE), text.matchAll(EUR_BEFORE)]) {
      for (const match of matches) {
        const value = parseFigure(match[1]);
        if (!Number.isFinite(value) || value <= 0) continue;
        amounts ??= { text: match[0], value };
        // where the rates are on request no price is approved at all — every € figure is named
        if (terms.ratesOnRequest) { add({ kind: "price", text: match[0], value }); continue; }
        if (terms.prices.some((price) => exact(value, price))) continue;
        const approved = terms.prices.find((price) => roundedOf(value, price));
        add(approved === undefined ? { kind: "price", text: match[0], value } : { kind: "rounded", text: match[0], value, approved });
      }
    }
    // D5 — a field that names amounts carries the object's VAT mark (on request: no amount is approved, the price finding says it all)
    if (amounts && !terms.ratesOnRequest && terms.vat === "excl") {
      if (!after(VAT_INCL, text, LETTER_BEFORE).next().done) add({ kind: "vat", text: amounts.text, value: amounts.value, mark: "incl" });
      else if (after(VAT_EXCL, text, LETTER_BEFORE).next().done) add({ kind: "vat", text: amounts.text, value: amounts.value, mark: "missing" });
    }
  }
  return found;
}

/** «04.12.2026» from «2026-12-04» */
export const termsDate = (iso: string) => iso.split("-").reverse().join(".");
