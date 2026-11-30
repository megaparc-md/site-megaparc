import type { Localized } from "@/lib/site-data";

/**
 * MOSCOVA 20 · COMMERCIAL LEASING PROPOSAL — BRAND EDITION B2 (OWNER «AUTONOMOUS WEEKEND MANDATE · COMMERCIAL BRAND PACK 2026»,
 * 2026-11-20): the wording that exists only in this edition of the PDF. Everything else is read exactly as in R4.1 — the unit record,
 * the passport, the commercial module (rates, deposit, the 15 % fee, indexation), the transport layer and the approved dataset — so the
 * PDF, the site and the Leasing Pack never disagree. No fact is typed here.
 */
const N = "\u00a0"; // an escape on purpose: a literal no-break space is invisible in review and is lost when a file is rewritten
export const offerBrand = {
  /** the cover legend (capitals by the CSS) — the approved document name (OWNER «BRAND FINAL ACCEPTANCE · DECISION», 2026-11-16) */
  kicker: { ro: "Ofertă comercială · închiriere", ru: "Коммерческое предложение · аренда", en: "Commercial leasing proposal" },
  year: "2026",
  /** the footer of the interior pages: the document's name, never a version or a file name */
  footer: { ro: "Moscova 20 — Ofertă comercială", ru: `Moscova${N}20${N}— Коммерческое предложение`, en: "Moscova 20 — Commercial Leasing Proposal" },
  /** the closing page */
  contacts: { ro: "Contacte", ru: "Контакты", en: "Contacts" },
  cadastre: { ro: "Verificare în e-Cadastru", ru: "Проверка в\u00a0e‑Cadastru", en: "Check in e-Cadastru" },
} satisfies Record<string, Localized | string>;
