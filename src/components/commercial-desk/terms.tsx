"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { termsDate, termsFindings, type TermsFinding } from "@/components/commercial-desk/terms-check";
import type { DeskTerms } from "@/data/commercial-register";

/**
 * COMMERCIAL DESK — the approved terms of an object, read only (OWNER directive 09.12.2026 «COMMERCIAL DATA», first slice): one line
 * «Утверждённые условия · версия N от DD.MM.YYYY» from the commercial register (src/data/commercial-register.ts), and a warning in the
 * 999 editor when the free text names a price or an area the register does not hold. Nothing here edits, blocks or sends.
 */

const COPY = {
  ru: {
    line: (n: number, date: string) => `Утверждённые условия · версия ${n} от ${date}`,
    decision: (name: string) => `Решение OWNER: ${name}`,
    stale: "Условия изменены — новая версия не утверждена",
    onRequest: "ставки — по запросу",
    found: (n: number, date: string) => `В тексте есть цифры, которых нет в утверждённых условиях (версия ${n} от ${date}):`,
    foundOnRequest: "Ставки этого объекта не опубликованы — цена в тексте объявления не утверждена:",
    note: "Проверьте текст перед сохранением. Сохранение не блокируется, текст не меняется автоматически.",
    area: "площадь", price: "цена",
    rounded: (approved: string) => `сумма округлена — в объявлении указывается полная сумма ${approved}`,
    vatMissing: "сумма без отметки «без НДС»",
    vatIncl: "указано «с НДС» — утверждённые суммы без НДС",
    vatMissingShort: "без отметки «без НДС»",
    vatInclShort: "указано «с НДС», а утверждённые суммы — без НДС",
    wholeEuros: (exact: string, vat: string) => `999.md принимает только целые евро; точная сумма ${exact} ${vat} — в тексте объявления.`,
    vatExcl: "без НДС", vatInclMark: "с НДС",
  },
  ro: {
    line: (n: number, date: string) => `Condiții aprobate · versiunea ${n} din ${date}`,
    decision: (name: string) => `Decizia OWNER: ${name}`,
    stale: "Condițiile s-au schimbat — versiunea nouă nu este aprobată",
    onRequest: "tarife la cerere",
    found: (n: number, date: string) => `Textul conține cifre care nu există în condițiile aprobate (versiunea ${n} din ${date}):`,
    foundOnRequest: "Tarifele acestei proprietăți nu sunt publicate — prețul din textul anunțului nu este aprobat:",
    note: "Verificați textul înainte de salvare. Salvarea nu este blocată, textul nu se schimbă automat.",
    area: "suprafață", price: "preț",
    rounded: (approved: string) => `suma este rotunjită — anunțul indică suma completă ${approved}`,
    vatMissing: "suma nu are mențiunea «fără TVA»",
    vatIncl: "este indicat «cu TVA» — sumele aprobate sunt fără TVA",
    vatMissingShort: "fără mențiunea «fără TVA»",
    vatInclShort: "este indicat «cu TVA», iar sumele aprobate sunt fără TVA",
    wholeEuros: (exact: string, vat: string) => `999.md acceptă doar euro întregi; suma exactă ${exact} ${vat} — în textul anunțului.`,
    vatExcl: "fără TVA", vatInclMark: "cu TVA",
  },
  en: {
    line: (n: number, date: string) => `Approved terms · version ${n} of ${date}`,
    decision: (name: string) => `OWNER decision: ${name}`,
    stale: "The terms changed — the new version is not approved",
    onRequest: "rates on request",
    found: (n: number, date: string) => `The text names figures the approved terms do not hold (version ${n} of ${date}):`,
    foundOnRequest: "This property's rates are not published — a price in the advert text is not approved:",
    note: "Check the text before saving. Saving is not blocked and the text is never changed automatically.",
    area: "area", price: "price",
    rounded: (approved: string) => `the amount is rounded — an advert names the full amount ${approved}`,
    vatMissing: "the amount has no «excl. VAT» mark",
    vatIncl: "«incl. VAT» is written — the approved amounts exclude VAT",
    vatMissingShort: "no «excl. VAT» mark",
    vatInclShort: "«incl. VAT» is written, while the approved amounts exclude VAT",
    wholeEuros: (exact: string, vat: string) => `999.md takes whole euros only; the exact amount ${exact} ${vat} goes into the advert text.`,
    vatExcl: "excl. VAT", vatInclMark: "incl. VAT",
  },
} as const;

type Lang = keyof typeof COPY;
/**
 * an exact amount in the Desk's own number format (fmt.intl — the pattern of the object card's moneyOf: «7 687,25 €»); the value is the
 * register's (read from the site's rent calculation), never typed — a new rate changes this line with the site
 */
function amount(value: number, fmt: Fmt) {
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(value)} €`;
}
function findingLine(f: TermsFinding, lang: Lang, fmt: Fmt, vat?: Extract<TermsFinding, { kind: "vat" }>) {
  const c = COPY[lang];
  const mark = vat ? (vat.mark === "incl" ? c.vatInclShort : c.vatMissingShort) : null;
  if (f.kind === "rounded") return `«${f.text}» — ${c.rounded(amount(f.approved, fmt))}${mark ? `; ${mark}` : ""}`;
  if (f.kind === "vat") return `«${f.text}» — ${f.mark === "incl" ? c.vatIncl : c.vatMissing}`;
  return `${f.kind === "area" ? c.area : c.price}: «${f.text}»${mark ? ` — ${mark}` : ""}`;
}
/**
 * one line a figure (d5 review of slice 1): an amount the register does not hold AND without the VAT mark is named once —
 * «цена: «8 000 €» — без отметки «без НДС»» — instead of two lines for the same figure; the findings themselves are unchanged
 */
function findingLines(findings: readonly TermsFinding[]) {
  const money = (f: TermsFinding) => f.kind === "price" || f.kind === "rounded";
  const joined = new Map<TermsFinding, Extract<TermsFinding, { kind: "vat" }>>();
  const absorbed = new Set<TermsFinding>();
  for (const f of findings) {
    if (f.kind !== "vat") continue;
    const owner = findings.find((g) => money(g) && g.value === f.value && !joined.has(g));
    if (owner) { joined.set(owner, f); absorbed.add(f); }
  }
  return findings.filter((f) => !absorbed.has(f)).map((f) => ({ f, vat: joined.get(f) }));
}

/** the read-only line of an object's card: the register version, or the warning that the terms changed without a new version */
export function TermsLine({ terms, className }: { terms: DeskTerms | null | undefined; className?: string }) {
  const lang = useDeskLang();
  if (!terms) return null;
  const c = COPY[lang];
  if (!terms.current) return <p className={className} data-terms="stale" role="note"><Icon name="alert" size={14} /> {c.stale}</p>;
  const line = c.line(terms.version, termsDate(terms.date));
  return <p className={className} data-terms={`v${terms.version}`} title={c.decision(terms.decision)}>{terms.ratesOnRequest ? `${line} · ${c.onRequest}` : line}</p>;
}

/**
 * the quiet note under the 999 price field (RM 50, 09.12.2026): the platform's price is an integer (999 partners API —
 * textbox_numeric_measurement), so 7 687 there is the allowed platform rounding (D5) — never a warning; the exact amount with its VAT
 * mark belongs in the advert text, where the free-text check asks for it
 */
export function TermsPriceNote({ terms }: { terms: DeskTerms | null | undefined }) {
  const lang = useDeskLang();
  const fmt = useFmt();
  if (!terms?.current || terms.monthly === null || Number.isInteger(terms.monthly)) return null;
  const c = COPY[lang];
  return <p className="cd-field__help" data-terms-price>{c.wholeEuros(amount(terms.monthly, fmt), terms.vat === "incl" ? c.vatInclMark : c.vatExcl)}</p>;
}

/** the editor's warning: figures of the free text the register does not hold — never blocks, never edits */
export function TermsDrift({ terms, texts }: { terms: DeskTerms | null | undefined; texts: readonly string[] }) {
  const lang = useDeskLang();
  const fmt = useFmt();
  // a few short strings — read on every render (no state, no effect)
  const findings = terms ? termsFindings(texts, terms) : [];
  if (!terms || !findings.length) return null;
  const c = COPY[lang];
  const prices = findings.filter((f) => f.kind === "price");
  const head = terms.ratesOnRequest && prices.length === findings.length ? c.foundOnRequest : c.found(terms.version, termsDate(terms.date));
  return (
    <div className="cd-band cd-band--warn" role="note" data-terms-drift={findings.length}>
      <Icon name="alert" size={17} />
      <div>
        <span>{head}</span>
        <ul>{findingLines(findings).map(({ f, vat }) => <li key={`${f.kind}:${f.value}`}>{findingLine(f, lang, fmt, vat)}</li>)}</ul>
        <span>{c.note}</span>
      </div>
    </div>
  );
}
