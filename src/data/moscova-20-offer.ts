import type { Localized } from "@/lib/site-data";

/**
 * MOSCOVA 20 · COMMERCIAL OFFER (BROCHURE R2) — the wording that exists only in the PDF (OWNER mandates R6 / R7, 2026-11-12).
 * Facts are never typed here: the brochure reads the unit record, the passport, the commercial module and the approved dataset;
 * this file holds headings and a few connecting lines only. No price beyond the two approved rates, no promise, no superlative.
 */
const N = " ";
export const offerCopy = {
  kicker: { ro: "Ofertă comercială · închiriere", ru: "Коммерческое предложение · аренда", en: "Commercial offer · lease" },
  coverLevels: { ro: "Două niveluri și terasă · acces direct dinspre bulevard", ru: `Два уровня и${N}терраса · прямой вход с${N}бульвара`, en: "Two levels and a terrace · direct access from the boulevard" },
  coverPlace: { ro: `Chișinău · Rîșcani · bd.${N}Moscova${N}20`, ru: `Кишинэу · Рышкань · бул.${N}Москова,${N}20`, en: `Chișinău · Rîșcani · 20${N}Moscova Blvd` },
  opportunity: {
    kicker: { ro: "Oportunitatea", ru: "Возможность", en: "The opportunity" },
    title: { ro: "O adresă care merită\nluată în considerare.", ru: "Адрес, который\nстоит рассмотреть.", en: "An address\nworth considering." },
  },
  space: {
    kicker: { ro: "Obiectul și spațiul", ru: "Объект и\u00a0пространство", en: "Property & space" },
    statement: { ro: "Două niveluri. Un singur concept.", ru: "Два уровня. Одна концепция.", en: "Two levels. One concept." },
    total: { ro: "Oferit spre închiriere", ru: "Предлагается в\u00a0аренду", en: "Offered for lease" },
  },
  schedule: { ro: "Explicația încăperilor", ru: "Экспликация помещений", en: "Room schedule" },
  // R3 brochure (OWNER «CORRECTIVE PASS R8» §05, 2026-11-13)
  aerialLegend: { ro: "Pe fotografia aeriană", ru: "На\u00a0аэрофото", en: "On the aerial photograph" },
  scenarios: {
    kicker: { ro: "Scenarii de utilizare", ru: "Сценарии использования", en: "Use scenarios" },
    title: { ro: "Un spațiu —\ndiferite formate.", ru: `Одно пространство —\nразные форматы.`, en: "One space —\ndifferent formats." },
  },
  technical: {
    title: { ro: "Baza inginerească\neste deja pregătită.", ru: "Инженерная основа\nуже создана.", en: "The engineering base\nis already in place." },
    consult: { ro: "Consultație tehnică", ru: "Техническая консультация", en: "Technical consultation" },
  },
  location: {
    routes: { ro: " rute de transport public conform datelor actuale OpenStreetMap", ru: `${N}маршрутов общественного транспорта по${N}текущим данным OpenStreetMap`, en: " public-transport routes per current OpenStreetMap data" },
  },
  mailSubject: { ro: "Moscova 20 — Ofertă comercială", ru: "Moscova\u00a020\u00a0— коммерческое предложение", en: "Moscova 20 — Commercial Leasing Proposal" },
  // R4 brochure (OWNER R9 §04, 2026-11-13). The second argument of the opportunity page is the OWNER's «Прямой клиентский вход»; its
  // explanation is the confirmed access card of the passport. The fee line repeats the OWNER's rule «без двойного начисления».
  r4: {
    entranceTitle: { ro: "Intrare directă pentru clienți", ru: "Прямой клиентский вход", en: "A direct customer entrance" },
    feeOnce: {
      ro: "Întreținerea rețelelor inginerești externe este inclusă doar în acești 15 % — fără dublă facturare.",
      ru: `Обслуживание внешних инженерных сетей входит только в${N}эти 15${N}%${N}— без${N}двойного начисления.`,
      en: "External utility-network maintenance is covered by this 15% only — never charged twice.",
    },
  },
} satisfies Record<string, Localized | Record<string, Localized>>;

// page 2 of the proposal (OWNER «MOSCOVA 20 · COMMERCIAL PROPOSAL CORRECTION», 2026-11-24): the clean original aerial frame — a photo key of
// the dataset and its framing; a new aerial shoot replaces the key (and the print derivative offer/brand/img/<id>.jpg) without design work.
// tourQr: the QR of the 360° tour (an SVG under public/, generated like scripts/moscova-20-qr.mjs) — null until the tour is published
export const offerAddress = {
  photo: "context",
  position: "48% 50%",
  // published 2026-11-26: the tour on the site's own page of the language (/leasing/moscova-20/tour/) — one QR per language (scripts/moscova-20-tour-qr.mjs)
  tourQr: {
    svg: { ro: "/assets/leasing/moscova-20/tour/moscova-20-tour-qr.svg", ru: "/assets/leasing/moscova-20/tour/moscova-20-tour-qr-ru.svg", en: "/assets/leasing/moscova-20/tour/moscova-20-tour-qr-en.svg" },
    url: { ro: "https://www.megaparc.md/leasing/moscova-20/tour/", ru: "https://www.megaparc.md/ru/leasing/moscova-20/tour/", en: "https://www.megaparc.md/en/leasing/moscova-20/tour/" },
  } as { svg: Record<"ro" | "ru" | "en", string>; url: Record<"ro" | "ru" | "en", string> } | null,
  tourCaption: { ro: "Tur virtual 360°", ru: "Виртуальный тур\u00a0360°", en: "360° virtual tour" },
};
