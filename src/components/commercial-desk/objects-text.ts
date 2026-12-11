"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — «Объекты»: the words of the portfolio structure (objects-structure.tsx; OWNER «FINAL PREMIUM DESIGN — PRODUCT
 * EXCELLENCE», 11.12.2026, session 6f). RO and RU are the Desk's languages; EN keeps the shape only.
 */
const RU = {
  title: "Площадь портфеля по состоянию",
  lead: (pct: string, offered: string) => `Занято ${pct} площади · свободно сейчас ${offered}`,
  leadNone: "Площади — по реестру объектов сайта",
  source: (date: string) => `Реестр объектов сайта на ${date}. Незанятая площадь без опубликованного предложения сама предложением не становится.`,
  occupied: "Занято",
  offered: "Предлагается сейчас",
  vacant: "Не занято, без предложения",
  portfolio: "Портфель",
  m2: "м²",
  objects: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "объект" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "объекта" : "объектов"}`,
} as const;

export type ObjectsText = { [K in keyof typeof RU]: (typeof RU)[K] extends (...args: infer A) => string ? (...args: A) => string : string };

const RO: ObjectsText = {
  title: "Suprafața portofoliului după stare",
  lead: (pct, offered) => `Ocupat ${pct} din suprafață · liber acum ${offered}`,
  leadNone: "Suprafețele — din registrul proprietăților de pe site",
  source: (date) => `Registrul proprietăților de pe site la ${date}. Suprafața neocupată fără ofertă publicată nu devine ofertă de la sine.`,
  occupied: "Ocupat",
  offered: "Oferit acum",
  vacant: "Neocupat, fără ofertă",
  portfolio: "Portofoliu",
  m2: "m²",
  objects: (n) => `${n} ${n === 1 ? "proprietate" : "proprietăți"}`,
};

const EN: ObjectsText = {
  title: "Portfolio area by state",
  lead: (pct, offered) => `Occupied ${pct} of the area · free now ${offered}`,
  leadNone: "Areas — from the website's property register",
  source: (date) => `The website's property register as of ${date}. Vacant area without a published offer never becomes an offer by itself.`,
  occupied: "Occupied",
  offered: "Offered now",
  vacant: "Vacant, not offered",
  portfolio: "Portfolio",
  m2: "m²",
  objects: (n) => `${n} ${n === 1 ? "property" : "properties"}`,
};

const TEXT = { ru: RU as ObjectsText, ro: RO, en: EN };

export function useObjectsText(): ObjectsText {
  return TEXT[useDeskLang()];
}
