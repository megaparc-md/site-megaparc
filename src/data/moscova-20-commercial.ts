import type { AreaLevel } from "@/data/leasing-inventory";
import { contactLinks } from "@/data/public-contacts";
import { publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 20 · COMMERCIAL TERMS — the single source of the published rental rates (OWNER DECISION, mandate R6 «COMMERCIAL
 * PRICING & PREMIUM LEASING OFFER» and R7 «PREMIUM LEASING EXPERIENCE», 2026-11-12, with the addendum «Ежегодная индексация
 * арендной платы»). This supersedes, for Moscova 20 only, the earlier rule «no rent, price or payment term anywhere».
 *
 * APPROVED (OWNER_CONFIRMED): the two unit rates — ground floor € 16,67 / m² / month, lower ground € 12,50 / m² / month, VAT excluded —
 * and the indexation wording below. Nothing else:
 *   · the areas are never typed here — they are read from the unit record M20-01 (src/data/leasing-inventory.ts → breakdown);
 *   · the monthly figure is a PRELIMINARY CALCULATION on the full area of the two levels without the terrace; the charging basis
 *     is provisional until the OWNER confirms it — it is always shown with that wording, never as a contractual price;
 *   · the terrace has NO approved commercial regime: it is shown apart, never with a zero rate and never as free;
 *   · OWNER «CORRECTIVE PASS R8» §02 + the R8 GO correction (2026-11-13) add, OWNER_CONFIRMED: a security deposit equal to 3 months
 *     of base rent; utilities paid at actual charges; an additional 15 % of the utility cost for the administration and maintenance of
 *     the external engineering networks (that maintenance is covered by this fee only — never charged twice); other operating expenses defined
 *     by the lease. The deposit is stated in months only — no amount is calculated or published;
 *   · rent-free period, fixed service-charge or utility figures, a percentage of annual increase — not approved, not (the lease term
 *     is approved since 2026-11-26: `leaseTerm`)
 *     invented, not shown (the lease-terms rows of the dataset keep them TO_CONFIRM / unpublished).
 * The existing economics calculator is untouched: its rent is still the visitor's own assumption, never pre-filled from here.
 */
export type RateLevel = "ground" | "lower";

export const m20Commercial = {
  project: "moscova-20",
  decision: "OWNER R6 / R7 · 2026-11-12",
  currency: "EUR",
  /** € per m² per month, VAT excluded — OWNER_CONFIRMED. OWNER «MOSCOVA 20 PRICING UPDATE» (2026-12-04): the ground floor is computed
   *  with the exact 20 / 1,20 (€ 20 with VAT), never with the rounded 16,67 shown; the lower ground € 12,50 (€ 15 with VAT); before: € 25 / € 15 */
  rates: { ground: 20 / 1.2, lower: 12.5 } satisfies Record<RateLevel, number>,
  /** PROVISIONAL until the OWNER confirms the charging area: the full area of each level (the unit record), the terrace not charged in the calculation */
  basis: "FULL_FLOOR_AREA_PROVISIONAL" as const,
  /** the terrace: commercial regime not approved */
  terrace: "TO_CONFIRM" as const,
  /** OWNER «CORRECTIVE PASS R8» §02 (2026-11-13) — OWNER_CONFIRMED */
  deposit: { months: 3 },
  /** OWNER «MOSCOVA 20 LEASE TERM» (2026-11-26): the lease term — 3–5 years, the tenant's preferential right to renew; up to 10 years
   *  against agreed guarantees of contractual performance. The OWNER's wording, never rephrased as a promise of a 10-year lease. */
  leaseTerm: { years: [3, 5] as const, extendedYears: 10 },
  /** % of the utility cost charged for the administration and maintenance of the external engineering networks — OWNER_CONFIRMED (R8 GO correction) */
  fee: { percentOfUtilities: 15 },
  /**
   * THE COMMERCIAL OFFER (the commercial brochure R2). `published: true` since the «FINAL OWNER GO · FULL PRODUCTION RELEASE
   * AUTHORIZED» (2026-11-12): both editions link to the PDFs and scripts/package-production.mjs keeps the files. While it was
   * `false` the production edition showed no link (the action fell back to the direct contact) and the files were stripped.
   */
  offer: {
    published: true, // FINAL OWNER GO · FULL PRODUCTION RELEASE AUTHORIZED (2026-11-12)
    // OWNER «MOSCOVA 20 PRICING UPDATE» (2026-12-04): `current` says the printed documents carry the published rates. While it is false
    // no page offers a commercial-document download (the proposal PDF, the technical sheet, the ZIP kit, the Corporate Profile): every
    // such action falls back to the individual-offer e-mail; no file is removed — the earlier files stay at their URLs as the archive
    // (qa-static / qa-crawl fail on a document link while false). True again since the B5 reprint (04.12.2026): every linked document
    // prints € 16,67 / € 12,50 — scripts/qa-m20-pdf-rates.mjs reads their text. A future rate change sets it to false until the reprint.
    current: true,
    // OWNER «2-DAY FINISH TO IDEAL STANDARD» + «FINAL 2-DAY DELIVERY MANDATE» (2026-11-14): the commercial presentation R4.1 — the one
    // public commercial PDF of each language (a design rework of R4, ten pages, src/components/leasing-toolkit/offer-print-r41.tsx).
    // The print reads this version, date and page count — one source with every button of the site and the Pack. The R4, R3 and R2
    // files stay in place as static files for rollback and for links already sent; no page links them.
    // version and date are internal (the print, the document kit, the CMS check) — never shown on a public card or caption
    // (OWNER «PREMIUM DOCUMENT NAMES», 2026-11-16)
    // OWNER «AUTONOMOUS WEEKEND MANDATE · COMMERCIAL BRAND PACK 2026» (2026-11-20): the brand edition B1 replaces R4.1 in place — the same
    // content and structure (eleven pages) set in the approved Brand Guidelines 2026 v1.0.1 (src/components/leasing-toolkit/offer-print-brand.tsx);
    // the R4.1 files stay at offer/r4-1/ for rollback and for links already sent
    // OWNER CORRECTION «Commercial Documents & Corporate Colour Integration» (2026-11-23): edition B2 — the R4.1 cover restored with the
    // approved logo, the invitation without the business-card art; data, areas, rates and the external-networks wording unchanged
    // OWNER «MOSCOVA 20 · COMMERCIAL PROPOSAL CORRECTION» (2026-11-24): edition B3 — page 2 with the clean aerial frame (no contour, markers,
    // veil or legend), no technical number on the visible document (the cover reads «Предложение подготовлено DD.MM.YYYY.»); the code and
    // edition stay here, in the document kit and in the PDF metadata (Subject / Keywords); data, areas, rates and calculations unchanged
    // OWNER «MOSCOVA 20 COMMERCIAL DOCUMENTS UPDATE» (2026-11-26): edition B4 — the lease term on page 5, the QR and the link of the 360° tour
    // on page 2, the lower level named «Нижний уровень» / «Nivel inferior» / «Lower ground floor»; rates, areas, deposit, indexation, calculations unchanged
    // OWNER «MOSCOVA 20 PRICING UPDATE» (2026-12-04): edition B5 — the new rates (€ 16,67 / € 12,50 excl. VAT) and the recalculated rent;
    // layout, wording and every other term unchanged
    version: "M20-CO-2026-12 B5",
    updated: "04.12.2026",
    pages: 11,
    // OWNER «PREMIUM DOCUMENT NAMES» (2026-11-16): the file the visitor downloads carries a clear name — MEGAPARC-Moscova-20-<LANG>.pdf,
    // byte-identical to the approved R4.1 of the language (offer/r4-1/…); the earlier URLs stay published for links, QR codes and
    // documents already sent. A reissue replaces these files in place (same URL, same name) and keeps its own versioned copy.
    file: {
      ro: publicAsset("/assets/leasing/moscova-20/offer/MEGAPARC-Moscova-20-RO.pdf"),
      ru: publicAsset("/assets/leasing/moscova-20/offer/MEGAPARC-Moscova-20-RU.pdf"),
      en: publicAsset("/assets/leasing/moscova-20/offer/MEGAPARC-Moscova-20-EN.pdf"),
    } satisfies Localized,
  },
} as const;

const N = " ";


/** «€4 016» · «€3 671,25» (RU) — «4 016 €» · «3 671,25 €» (RO) — «€4,016» · «€3,671.25» (EN); two decimals only where the amount has cents */
export function euro(amount: number, locale: SiteLocale): string {
  // grouped by hand, not by Intl: the site sets thousands with a no-break space in RU and RO («10 939 м²», «1 200 m») and Intl's ro-RO
  // would print «7.687,25»; EN keeps the comma group and the decimal point
  const cents = Math.round(amount * 100) % 100 !== 0;
  const [whole, decimals] = (cents ? amount.toFixed(2) : String(Math.round(amount))).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, locale === "en" ? "," : N);
  const figure = decimals ? `${grouped}${locale === "en" ? "." : ","}${decimals}` : grouped;
  return locale === "ro" ? `${figure}${N}€` : `€${figure}`;
}
/** the displayed figure of a rate: a whole rate as it is, otherwise two decimals in the language's notation (20 / 1,20 → «16,67», 12,5 → «12,50»; EN «16.67») */
function rateFigure(rate: number, locale: SiteLocale): string {
  const text = Number.isInteger(rate) ? String(rate) : rate.toFixed(2);
  return locale === "en" ? text : text.replace(".", ",");
}
/** the rate in the OWNER wording: «€16,67/м²/мес.» · «16,67 €/m²/lună» · «€16.67/m²/month» */
export function rateText(rate: number, locale: SiteLocale): string {
  const r = rateFigure(rate, locale);
  return locale === "ru" ? `€${r}/м²/мес.` : locale === "ro" ? `${r}${N}€/m²/lună` : `€${r}/m²/month`;
}
/** the same rate in two parts for display: the figure and its unit */
export function rateParts(rate: number, locale: SiteLocale): { figure: string; unit: string } {
  const r = rateFigure(rate, locale);
  return locale === "ru" ? { figure: `€${r}`, unit: "/м²/мес." } : locale === "ro" ? { figure: `${r}${N}€`, unit: "/m²/lună" } : { figure: `€${r}`, unit: "/m²/month" };
}
export const perMonth: Localized = { ro: "/lună", ru: "/мес.", en: "/month" };

export type RentLine = { key: RateLevel; label: string; area: number; rate: number; monthly: number };
/** the preliminary calculation: full area of each charged level × its rate (areas from the unit record, never typed twice) */
export function rentCalculation(breakdown: AreaLevel[], locale: SiteLocale) {
  const lines: RentLine[] = (Object.keys(m20Commercial.rates) as RateLevel[]).flatMap((key) => {
    const level = breakdown.find((item) => item.key === key);
    if (!level) return [];
    const rate = m20Commercial.rates[key];
    return [{ key, label: commercialCopy.level[key][locale], area: level.area, rate, monthly: Math.round(level.area * rate * 100) / 100 }];
  });
  const monthly = Math.round(lines.reduce((sum, line) => sum + line.monthly, 0) * 100) / 100;
  const terrace = breakdown.find((item) => item.key === "terrace") ?? null;
  return { lines, monthly, annual: Math.round(monthly * 12 * 100) / 100, terrace: terrace ? { label: commercialCopy.level.terrace[locale], area: terrace.area } : null };
}

/** Public wording — the rates, the labels and the indexation paragraph are the OWNER's; the caveats say only what is not yet confirmed. */
export const commercialCopy = {
  title: { ro: "Condiții comerciale", ru: "Коммерческие условия", en: "Commercial terms" },
  kicker: { ro: "Chirie", ru: "Аренда", en: "Rent" },
  level: {
    ground: { ro: "Parter", ru: "Первый этаж", en: "Ground Floor" },
    lower: { ro: "Nivel inferior", ru: "Нижний уровень", en: "Lower Ground Floor" },
    terrace: { ro: "Terasă", ru: "Терраса", en: "Terrace" },
  } satisfies Record<RateLevel | "terrace", Localized>,
  vat: { ro: "Fără TVA", ru: "Без\u00a0НДС", en: "Excl. VAT" },
  vatInline: { ro: "fără TVA", ru: "без\u00a0НДС", en: "excl. VAT" },
  ratesLabel: { ro: "Tarife de închiriere", ru: "Ставки аренды", en: "Rental rates" },
  area: { ro: "Suprafață", ru: "Площадь", en: "Area" },
  rate: { ro: "Tarif", ru: "Ставка", en: "Rate" },
  monthly: { ro: "Pe lună", ru: "В\u00a0месяц", en: "Per month" },
  calcTitle: { ro: "Calcul preliminar al chiriei", ru: "Предварительный расчёт аренды", en: "Preliminary rent calculation" },
  total: { ro: "Total pe lună, preliminar", ru: "Итого в\u00a0месяц, предварительно", en: "Monthly total, preliminary" },
  annual: { ro: "Chirie de bază pentru 12 luni, preliminar", ru: "Базовая аренда за\u00a012 месяцев, предварительно", en: "Base rent for 12 months, preliminary" },
  terraceNote: {
    ro: "Condițiile comerciale pentru terasă urmează a fi confirmate; terasa nu este inclusă în calcul.",
    ru: `Коммерческие условия по${N}террасе уточняются; в${N}расчёт терраса не${N}включена.`,
    en: "Commercial terms for the terrace are to be confirmed; the terrace is not included in the calculation.",
  },
  terraceShort: { ro: "condițiile urmează a fi confirmate", ru: "условия уточняются", en: "terms to be confirmed" },
  basisNote: {
    ro: "Calcul preliminar: suprafața integrală a celor două niveluri, fără terasă. Baza de calcul se confirmă în oferta comercială și în contractul de locațiune.",
    ru: `Расчёт предварительный: полная площадь двух этажей, без${N}террасы. База начисления подтверждается в${N}коммерческом предложении и${N}договоре аренды.`,
    en: "A preliminary calculation: the full area of the two levels, without the terrace. The charging basis is to be confirmed in the commercial leasing proposal and the lease agreement.",
  },
  // the site's wording of the same basis with its areas (OWNER R2 decision F, 2026-11-17): {levels} = the full area of the two charged
  // levels, {halls} = their commercial (sales) area — both summed from the unit record by CommercialTerms, never typed; the PDF keeps
  // basisNote until its next OWNER-approved reprint
  basisNoteAreas: {
    ro: "Calcul preliminar: include suprafețele totale ale celor două niveluri — {levels}, din care suprafața comercială a sălilor de vânzare — {halls}. Baza de calcul se confirmă în oferta comercială și în contractul de locațiune.",
    ru: `Расчёт предварительный: в${N}него входят полные площади двух уровней${N}— {levels}, из${N}них коммерческая площадь торговых залов${N}— {halls}. База начисления подтверждается в${N}коммерческом предложении и${N}договоре аренды.`,
    en: "A preliminary calculation: it includes the full area of the two levels — {levels}, of which {halls} is commercial sales area. The charging basis is to be confirmed in the commercial leasing proposal and the lease agreement.",
  },
  vatNote: {
    ro: "Tarifele nu includ TVA. Utilitățile și celelalte cheltuieli de exploatare nu sunt incluse în calcul.",
    ru: `Ставки указаны без${N}НДС. Коммунальные услуги и${N}иные эксплуатационные расходы в${N}расчёт не${N}включены.`,
    en: "Rates exclude VAT. Utilities and other operating expenses are not included in the calculation.",
  },
  // OWNER «CORRECTIVE PASS R8» §02 + the R8 GO correction (2026-11-13): utilities at actual charges; a fee of 15 % of the utility cost
  // for the administration and maintenance of the external engineering networks — that maintenance is covered by the fee only, never charged a
  // second time; other operating expenses defined by the lease. RU = the OWNER's paragraph; RO / EN adapted with the same meaning.
  // OWNER «MOSCOVA 20 LEASE TERM» (2026-11-26) — the OWNER's wording in the three languages
  leaseLabel: { ro: "Durata locațiunii", ru: "Срок аренды", en: "Lease term" },
  leaseFigure: { ro: `${m20Commercial.leaseTerm.years[0]}–${m20Commercial.leaseTerm.years[1]}`, ru: `${m20Commercial.leaseTerm.years[0]}–${m20Commercial.leaseTerm.years[1]}`, en: `${m20Commercial.leaseTerm.years[0]}–${m20Commercial.leaseTerm.years[1]}` },
  leaseUnit: { ro: "ani", ru: "лет", en: "years" },
  leaseRenewal: { ro: "Cu drept prioritar al locatarului la prelungirea contractului.", ru: `С${N}преимущественным правом арендатора на${N}продление договора.`, en: "With the tenant’s preferential right to renew the lease." },
  leaseLongFigure: { ro: `până la ${m20Commercial.leaseTerm.extendedYears}${N}ani`, ru: `до${N}${m20Commercial.leaseTerm.extendedYears}${N}лет`, en: `up to ${m20Commercial.leaseTerm.extendedYears}${N}years` },
  leaseLong: {
    ro: `În cazul constituirii unor garanții convenite de executare a obligațiilor contractuale, contractul de locațiune poate fi încheiat pentru o perioadă de până la ${m20Commercial.leaseTerm.extendedYears}${N}ani.`,
    ru: `При${N}предоставлении согласованных гарантий исполнения договорных обязательств возможно заключение договора аренды на${N}срок до${N}${m20Commercial.leaseTerm.extendedYears}${N}лет.`,
    en: `Subject to agreed guarantees of contractual performance, a lease term of up to ${m20Commercial.leaseTerm.extendedYears}${N}years may be considered.`,
  },
  termsTitle: { ro: "Garanție și cheltuieli", ru: "Депозит и\u00a0расходы", en: "Deposit and charges" },
  depositLabel: { ro: "Depozit de garanție", ru: "Гарантийный депозит", en: "Security deposit" },
  depositFigure: { ro: `${m20Commercial.deposit.months}${N}luni`, ru: `${m20Commercial.deposit.months}${N}месяца`, en: `${m20Commercial.deposit.months}${N}months` },
  depositUnit: { ro: "de chirie de bază", ru: "базовой аренды", en: "of base rent" },
  depositTerm: {
    ro: `Echivalent cu ${m20Commercial.deposit.months} luni de chirie de bază.`,
    ru: `${m20Commercial.deposit.months}${N}месяца базовой аренды.`,
    en: `Equal to ${m20Commercial.deposit.months}${N}months’ base rent.`,
  },
  utilitiesLabel: { ro: "Utilități", ru: "Коммунальные услуги", en: "Utilities" },
  utilitiesShort: { ro: "Conform facturării efective", ru: "По\u00a0фактическим начислениям", en: "As actually billed" },
  otherExpenses: {
    ro: "Alte cheltuieli de exploatare se stabilesc prin contractul de locațiune.",
    ru: `Иные эксплуатационные расходы определяются договором аренды.`,
    en: "Other operating expenses are defined in the lease agreement.",
  },
  // OWNER «COMMERCIAL BRAND PACK 2026» §6 (2026-11-20): the 15 % fee is for the administration and maintenance of the EXTERNAL engineering
  // networks — never described as the maintenance of the tenant's internal building systems (the EN «building-network» read exactly so)
  feeLabel: { ro: "Administrarea și întreținerea rețelelor inginerești externe", ru: "Администрирование и\u00a0обслуживание внешних инженерных сетей", en: "Administration and maintenance of external utility networks" },
  feeFigure: { ro: `${m20Commercial.fee.percentOfUtilities}${N}%`, ru: `${m20Commercial.fee.percentOfUtilities}${N}%`, en: `${m20Commercial.fee.percentOfUtilities}%` },
  feeUnit: { ro: "din costul utilităților", ru: "от\u00a0стоимости коммунальных услуг", en: "of the utility costs" },
  /** the lease-terms row — the OWNER's paragraph */
  utilitiesRowLabel: { ro: "Utilități și cheltuieli de exploatare", ru: "Коммунальные и\u00a0эксплуатационные расходы", en: "Utilities and operating expenses" },
  utilitiesTerm: {
    ro: `Utilitățile se achită conform facturării efective. Suplimentar se percepe ${m20Commercial.fee.percentOfUtilities}${N}% din costul utilităților pentru administrarea și întreținerea rețelelor inginerești externe. Alte cheltuieli de exploatare se stabilesc prin contractul de locațiune.`,
    ru: `Коммунальные услуги оплачиваются по${N}фактическим начислениям. Дополнительно взимается ${m20Commercial.fee.percentOfUtilities}${N}% от${N}стоимости коммунальных услуг за${N}администрирование и${N}обслуживание внешних инженерных сетей. Иные эксплуатационные расходы определяются договором аренды.`,
    en: `Utilities are paid as actually billed. An additional ${m20Commercial.fee.percentOfUtilities}% of the utility cost is charged for the administration and maintenance of the external utility networks. Other operating expenses are defined in the lease agreement.`,
  },
  indexationTitle: { ro: "Indexare anuală", ru: "Ежегодная индексация", en: "Annual indexation" },
  // OWNER addendum «Ежегодная индексация арендной платы» (2026-11-12) — verbatim; no percentage of annual increase is ever added
  indexation: {
    ro: "Chiria se indexează anual în baza indicelui oficial al prețurilor de consum (IPC), publicat de Biroul Național de Statistică al Republicii Moldova (BNS). Modalitatea de indexare este stabilită în contractul de locațiune.",
    ru: `Ежегодная индексация арендной платы на${N}основании официального индекса потребительских цен (ИПЦ), публикуемого Национальным бюро статистики Республики Молдова (НБС). Порядок индексации определяется договором аренды.`,
    en: "Rent is indexed annually based on the official Consumer Price Index (CPI) published by the National Bureau of Statistics of the Republic of Moldova (NBS). The indexation mechanism is defined in the lease agreement.",
  },
  // OWNER «PREMIUM DOCUMENT NAMES» (2026-11-16) — supersedes «Коммерческая презентация»: one premium name for the document, one action
  // on every button that downloads it, a caption with the page count and the language; never a version, an internal code or a file name
  offerTitle: { ro: "Moscova 20 — Ofertă comercială", ru: "Moscova\u00a020\u00a0— Коммерческое предложение", en: "Moscova 20 — Commercial Leasing Proposal" },
  offerCta: { ro: "Descărcați oferta comercială", ru: "Скачать коммерческое предложение", en: "Download the commercial leasing proposal" },
  offerMeta: { ro: "PDF · {pages} pagini · română", ru: "PDF · {pages} страниц · русский", en: "PDF · {pages} pages · English" },
  /** where no accepted PDF exists (the production edition before the OWNER GO): the action leads to the direct contact — never a dead link */
  offerContactMeta: { ro: "prin contact direct cu MEGAPARC", ru: `через прямой контакт с${N}MEGAPARC`, en: "through direct contact with MEGAPARC" },
  candidate: { ro: "Proiect pentru aprobarea OWNER", ru: "Проект на\u00a0согласование OWNER", en: "Draft for OWNER approval" },
  // OWNER «PDF R5 ADDENDUM» §5 (2026-11-13): the individual offer goes to the working contact channel, not to the universal PDF
  individualCta: { ro: "Solicitați o ofertă individuală", ru: "Запросить индивидуальное предложение", en: "Request an individual offer" },
  individualSubject: { ro: "Moscova 20 · Solicitare de ofertă individuală", ru: "Moscova\u00a020 · Запрос индивидуального предложения", en: "Moscova 20 · Individual offer request" },
  individualBody: {
    ro: ["Bună ziua! Vă rog să pregătiți o ofertă individuală pentru Moscova 20.", "", "Compania și domeniul de activitate:", "Suprafața necesară (parter, nivel inferior sau ambele niveluri):", "Termenul dorit de deschidere:", "Telefon de contact:"],
    ru: ["Здравствуйте! Прошу подготовить индивидуальное предложение по\u00a0Moscova\u00a020.", "", "Компания и\u00a0вид деятельности:", "Нужная площадь (Первый этаж, нижний уровень или оба уровня):", "Желаемый срок открытия:", "Телефон для\u00a0связи:"],
    en: ["Hello, please prepare an individual offer for Moscova 20.", "", "Company and line of business:", "Space needed (ground floor, lower ground floor or both levels):", "Target opening date:", "Contact telephone:"],
  },
  why: {
    title: { ro: "De ce Moscova 20", ru: "Почему Moscova\u00a020", en: "Why Moscova 20" },
    items: [
      { key: "glazing", title: { ro: "Vitrine spre bulevard", ru: "Витрины на\u00a0бульвар", en: "Boulevard-facing glazing" }, text: { ro: "Vitrajul parterului este orientat spre bulevardul Moscova — brandul se vede din stradă.", ru: `Остекление первого этажа обращено к${N}бульвару Москова${N}— бренд виден с${N}улицы.`, en: "The ground-floor glazing faces Moscova Boulevard — the brand is visible from the street." } },
      { key: "district", title: { ro: "Cartier rezidențial consacrat", ru: "Сложившийся жилой район", en: "Established residential surroundings" }, text: { ro: "În jur — blocuri de locuit, școli și servicii de zi cu zi ale sectorului Rîșcani.", ru: `Вокруг${N}— жилые дома, школы и${N}повседневные услуги сектора Рышкань.`, en: "Around it — residential blocks, schools and everyday services in the Rîșcani district." } },
      { key: "levels", title: { ro: "Două niveluri pentru formatul dumneavoastră", ru: "Два уровня под\u00a0ваш формат", en: "Two levels adaptable to your format" }, text: { ro: "Parter și nivelul inferior: zona pentru clienți și suprafețele auxiliare într-un singur concept.", ru: `Первый этаж и${N}нижний уровень: клиентская зона и${N}вспомогательные площади в${N}одной концепции.`, en: "Ground floor and lower ground floor: the customer area and the support space in one concept." } },
    ],
  },
} as const;

/** the individual-offer request: the OWNER-confirmed e-mail with its subject and a short template (qa-static allows subject / body only) */
export function individualOfferHref(locale: SiteLocale): string {
  const enc = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${contactLinks.email}?subject=${enc(commercialCopy.individualSubject[locale])}&body=${enc(commercialCopy.individualBody[locale].join("\r\n"))}`;
}

/** «Первый этаж — €16,67/м²/мес. · Нижний уровень — €12,50/м²/мес.» — one line for the lease-terms sheet and metadata */
export function ratesLine(locale: SiteLocale): string {
  return (Object.keys(m20Commercial.rates) as RateLevel[]).map((key) => `${commercialCopy.level[key][locale]}${N}— ${rateText(m20Commercial.rates[key], locale)}`).join(" · ");
}
