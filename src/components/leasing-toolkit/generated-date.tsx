"use client";

import { useSyncExternalStore } from "react";
import { chisinauToday, nbmDisplayDate } from "@/lib/nbm";
import type { SiteLocale } from "@/lib/site-data";

/**
 * THE DATE OF A PRINTED DOCUMENT (OWNER «PDF DATE», 2026-11-16) — the commercial proposal PDF is a static file: it cannot change at each
 * download, and it never pretends to. Its footer carries the date the file was generated, inserted automatically when the print source
 * is opened for printing (the calendar date in Chișinău, read in the browser) — never typed by hand. On the site, the Leasing Pack shows
 * the date of the download beside the button and the saved file carries it in its name (src/components/leasing-toolkit/dated-downloads.tsx).
 */
export const generatedCopy: Record<SiteLocale, string> = { ro: "Generat", ru: "Сформировано", en: "Generated" };

const noSubscription = () => () => {};

/**
 * The prepared line of the proposal cover (OWNER «MOSCOVA 20 · COMMERCIAL PROPOSAL CORRECTION», 2026-11-24): «Предложение подготовлено
 * DD.MM.YYYY.» — the same automatic date (the calendar day in Chișinău when the print source is opened for printing), never a fixed date,
 * never the date of a later view or download.
 */
export const preparedCopy: Record<SiteLocale, string> = { ro: "Ofertă întocmită la", ru: "Предложение подготовлено", en: "Proposal prepared on" };

export function PreparedDate({ locale }: { locale: SiteLocale }) {
  const today = useSyncExternalStore(noSubscription, chisinauToday, () => null);
  return <span className="ob-prepared" suppressHydrationWarning>{today ? `${preparedCopy[locale]} ${nbmDisplayDate(today)}.` : null}</span>;
}

/**
 * The data-currency line of a technical document (OWNER «DOCUMENT STANDARD & B3 RELEASE», 2026-11-24): «Данные актуальны на DD.MM.YYYY.» —
 * the date of the last CONFIRMED update of the technical data, read from the document's registry (never today's date: a reprint does not
 * confirm the data). `short` drops the final full stop for a footer.
 */
export const dataAsOfCopy: Record<SiteLocale, string> = { ro: "Date actualizate la", ru: "Данные актуальны на", en: "Data current as of" };

export function DataAsOf({ locale, date, short = false }: { locale: SiteLocale; date: string; short?: boolean }) {
  return <span className="ts-data-as-of">{`${dataAsOfCopy[locale]} ${nbmDisplayDate(date)}${short ? "" : "."}`}</span>;
}

export function GeneratedDate({ locale }: { locale: SiteLocale }) {
  // the server render has no date (the print source is a static page): the browser that prints it writes today's
  const today = useSyncExternalStore(noSubscription, chisinauToday, () => null);
  return <span className="r41-generated" suppressHydrationWarning>{today ? `${generatedCopy[locale]} ${nbmDisplayDate(today)}` : null}</span>;
}
