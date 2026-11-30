import { publicAsset, type Localized } from "@/lib/site-data";

/**
 * MOSCOVA 20 · TECHNICAL SHEET (OWNER «AUTONOMOUS WEEKEND MANDATE · COMMERCIAL BRAND PACK 2026» §8 + §10, 2026-11-20) — the branded
 * technical document of the Leasing Pack, RO / RU / EN: the unified title sheet of the technical materials, the tenant technical passport
 * of the site (src/data/leasing-experience-moscova-20.ts → passport) and the two official plans on titled sheets. The official annex PDFs
 * stay in the kit byte for byte — never redrawn or altered. This file holds the document's name and headings only; every fact is read
 * from the passport, the unit record, the plans and the commercial module, exactly as the site shows them.
 */
const N = "\u00a0";
export const technicalSheet = {
  name: { ro: "Moscova 20 — Fișă tehnică", ru: `Moscova${N}20${N}— Технический паспорт`, en: "Moscova 20 — Technical Sheet" },
  // OWNER «DOCUMENT STANDARD & B3 RELEASE» (2026-11-24): edition B2 — no technical number on the visible pages; the code and edition stay
  // here, in the kit manifest and in the PDF metadata. `dataAsOf` — the date of the LAST CONFIRMED update of the technical data (ISO);
  // changed by hand only when the technical characteristics are re-confirmed — a reprint never moves it (20.11.2026 = the technical sheet B1
  // approved by the OWNER with the Commercial Brand Pack; later changes were formatting only)
  // edition B3 (2026-11-26): the lower level named «Нижний уровень» / «Nivel inferior» / «Lower ground floor» — wording only, the technical data and `dataAsOf` unchanged
  version: "M20-TS-2026-11 B3",
  dataAsOf: "2026-11-20",
  pages: 6,
  file: {
    ro: publicAsset("/assets/leasing/moscova-20/pack/MEGAPARC-Moscova-20-Technical-RO.pdf"),
    ru: publicAsset("/assets/leasing/moscova-20/pack/MEGAPARC-Moscova-20-Technical-RU.pdf"),
    en: publicAsset("/assets/leasing/moscova-20/pack/MEGAPARC-Moscova-20-Technical-EN.pdf"),
  } satisfies Localized,
  kicker: { ro: "Materiale tehnice", ru: "Технические материалы", en: "Technical materials" },
  title: { ro: "Fișă tehnică\na spațiului", ru: "Технический паспорт\nпомещения", en: "Technical sheet\nof the premises" },
  identity: { ro: "Identificarea obiectului", ru: "Идентификация объекта", en: "Property identification" },
  address: { ro: "Adresa", ru: "Адрес", en: "Address" },
  premises: { ro: "Spațiul", ru: "Помещение", en: "Premises" },
  levels: { ro: "Niveluri", ru: "Уровни", en: "Levels" },
  cadastre: { ro: "Număr cadastral", ru: "Кадастровый номер", en: "Cadastral number" },
  premisesCadastre: { ro: "Numere cadastrale ale încăperilor", ru: "Кадастровые номера помещений", en: "Premises cadastral numbers" },
  offered: { ro: "Oferit spre închiriere", ru: "Предлагается в\u00a0аренду", en: "Offered for lease" },
  register: { ro: "Componența setului", ru: "Состав комплекта", en: "Contents of the kit" },
  documents: {
    proposal: { ro: "Oferta comercială", ru: "Коммерческое предложение", en: "Commercial leasing proposal" },
    proposalNote: { ro: "Spațiul, condițiile comerciale, planurile, ingineria, locația · PDF · {pages} pagini", ru: `Пространство, коммерческие условия, планы, инженерия, локация · PDF · {pages}${N}страниц`, en: "The space, commercial terms, plans, engineering, location · PDF · {pages} pages" },
    ground: { ro: "Plan oficial · parter", ru: "Официальный план · первый этаж", en: "Official plan · ground floor" },
    groundNote: { ro: "Cota +0,000 · sc. 1:100 · anexa nr. 2 la contractul de locațiune", ru: `Отметка +0,000 · М${N}1:100 · приложение №${N}2 к${N}договору аренды`, en: "Level +0.000 · scale 1:100 · lease agreement annex no. 2" },
    lower: { ro: "Plan oficial · nivel inferior", ru: "Официальный план · нижний уровень", en: "Official plan · lower ground floor" },
    lowerNote: { ro: "Cotele −2,950 / −3,300 · sc. 1:100 · anexa nr. 1 la contractul de locațiune", ru: `Отметки −2,950 / −3,300 · М${N}1:100 · приложение №${N}1 к${N}договору аренды`, en: "Levels −2.950 / −3.300 · scale 1:100 · lease agreement annex no. 1" },
    sheet: { ro: "Fișă tehnică", ru: "Технический паспорт", en: "Technical sheet" },
    sheetNote: { ro: "Acest document · {pages} pagini", ru: `Этот документ · {pages}${N}страниц`, en: "This document · {pages} pages" },
  },
  questions: { ro: "Întrebări tehnice", ru: "Технические вопросы", en: "Technical questions" },
  questionsText: { ro: "Directorul tehnic și arhitectul MEGAPARC — prin recepție:", ru: `Технический директор и${N}архитектор MEGAPARC${N}— через приёмную:`, en: "MEGAPARC’s Technical Director and Architect — through reception:" },
  passport: { ro: "Pașaport tehnic", ru: "Технический паспорт", en: "Technical passport" },
  passportTitle: { ro: "Ce există deja\nîn spațiu.", ru: "Что уже есть\nв помещении.", en: "What the premises\nalready have." },
  specTitle: { ro: "Specificație", ru: "Спецификация", en: "Specification" },
  plans: { ro: "Plan oficial", ru: "Официальный план", en: "Official plan" },
  titleBlock: {
    project: { ro: "Obiect", ru: "Объект", en: "Project" },
    sheet: { ro: "Foaie", ru: "Лист", en: "Sheet" },
    source: { ro: "Sursa", ru: "Источник", en: "Source" },
    scale: { ro: "Scara", ru: "Масштаб", en: "Scale" },
    areas: { ro: "Suprafețe", ru: "Площади", en: "Areas" },
    sourceGround: { ro: "Desen oficial — anexa nr. 2 la contractul de locațiune", ru: `Официальный чертёж${N}— приложение №${N}2 к${N}договору аренды`, en: "Official drawing — lease agreement annex no. 2" },
    sourceLower: { ro: "Desen oficial — anexa nr. 1 la contractul de locațiune", ru: `Официальный чертёж${N}— приложение №${N}1 к${N}договору аренды`, en: "Official drawing — lease agreement annex no. 1" },
    scaleNote: { ro: "1:100 pe desenul original; aici — micșorat", ru: `1:100 на${N}оригинале; здесь${N}— уменьшено`, en: "1:100 on the original; reduced here" },
  },
} as const;
