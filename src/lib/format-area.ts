import { numberLocale, type SiteLocale } from "@/lib/site-data";

/* the area formats of the site — a module of their own so client code (the page editor's preview frame) never pulls content/source.ts
   and, through it, the content register; content/source.ts re-exports both */

export function formatArea(m2: number, locale: SiteLocale) {
  const n = m2.toLocaleString(numberLocale(locale), { maximumFractionDigits: 2 }).replace(/\s/g, " ");
  return `${n} ${locale === "ru" ? "м²" : "m²"}`;
}

/** Documented level areas keep both decimals as measured (293,70 m², not 293,7) — OWNER Moscova 20 mandate §4. */
export function formatAreaExact(m2: number, locale: SiteLocale) {
  if (Number.isInteger(m2)) return formatArea(m2, locale);
  const nb = " ";
  const n = m2.toLocaleString(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\s/g, nb);
  return `${n}${nb}${locale === "ru" ? "м²" : "m²"}`;
}
