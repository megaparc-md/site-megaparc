"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";

/**
 * the band of the demonstration cabinet (OWNER preview); the production edition aliases this module to an empty stub (next.config.ts), so its
 * words — and the demonstration marker the production gate refuses — live here and never in a shipped chunk
 */
const BAND = {
  ro: ["OWNER DEMO · DATE DE TEST", "Demonstrația cabinetului: clienții, vizitele și comentariile sunt fictive; nimic nu se trimite."],
  ru: ["OWNER DEMO · ТЕСТОВЫЕ ДАННЫЕ", "Демонстрация кабинета: клиенты, визиты и комментарии вымышлены; ничего не отправляется."],
  en: ["OWNER DEMO · TEST DATA", "A demonstration of the Desk: clients, visits and comments are invented; nothing is sent."],
} as const;

export function DemoBand() {
  const [mark, text] = BAND[useDeskLang()];
  return <p className="cd-demo-band" role="note"><strong>{mark}</strong><span>{text}</span></p>;
}

/** the status of the Active Leasing funnel in the demonstration (RO / RU only — OWNER «LANGUAGE POLICY», 10.12.2026) */
const FUNNEL = {
  ro: ["PROTOTIP · DATE DE TEST", "Pâlnia Active Leasing pe date demonstrative: operațiunile se comportă ca serverul — aceleași verificări și aceleași refuzuri — dar modifică doar înregistrarea de test din această filă."],
  ru: ["ПРОТОТИП · ТЕСТОВЫЕ ДАННЫЕ", "Воронка Active Leasing на демонстрационных данных: операции ведут себя как сервер — те же проверки и те же отказы, — но меняют только тестовую запись этой вкладки."],
} as const;
export function FunnelDemoMark() {
  const [mark, text] = FUNNEL[useDeskLang() === "ru" ? "ru" : "ro"];
  return <p className="cd-demo-band" role="note"><strong>{mark}</strong><span>{text}</span></p>;
}
