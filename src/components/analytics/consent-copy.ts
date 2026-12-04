import type { Localized } from "@/lib/site-data";

/**
 * The words of the cookie choice (OWNER mandate «COOKIE CONSENT — PREMIUM DESIGN», 2026-12-02): short, plain, the same three
 * actions in RO / RU / EN — accept · decline · settings. No-break spaces keep short words from hanging (docs/RU_MICROCOPY.md §5).
 */
export const consentCopy = {
  region: { ro: "Cookie-uri pentru statistică", ru: "Cookies для статистики", en: "Cookies for statistics" },
  title: { ro: "Cookie-uri pentru statistică", ru: "Cookies для статистики", en: "Cookies for statistics" },
  text: {
    ro: "Dorim să înțelegem ce pagini și proprietăți îi interesează pe vizitatori. Cu acordul dumneavoastră folosim Google Analytics. Site-ul, chatul și programarea la vizionare funcționează și fără acesta.",
    ru: "Мы хотим понимать, какие страницы и объекты интересны посетителям. С вашего согласия используем Google Analytics. Сайт, чат и запись на просмотр работают и без него.",
    en: "We would like to understand which pages and properties interest our visitors. With your consent we use Google Analytics. The site, the chat and viewing bookings work without it.",
  },
  accept: { ro: "Accept", ru: "Принять", en: "Accept" },
  decline: { ro: "Refuz", ru: "Отклонить", en: "Decline" },
  settings: { ro: "Setări", ru: "Настройки", en: "Settings" },
  settingsTitle: { ro: "Setări cookie-uri", ru: "Настройки cookies", en: "Cookie settings" },
  necessary: { ro: "Necesare", ru: "Необходимые", en: "Necessary" },
  necessaryText: {
    ro: "Limba site-ului, funcționarea chatului și a programării la vizionare.",
    ru: "Язык сайта, работа чата и записи на просмотр.",
    en: "Site language, the chat and viewing bookings.",
  },
  always: { ro: "Mereu active", ru: "Всегда включены", en: "Always on" },
  analytics: { ro: "Analitice", ru: "Аналитические", en: "Analytics" },
  analyticsText: {
    ro: "Google Analytics: trafic și interes pentru proprietăți, fără publicitate. Numele, telefoanele și conversațiile nu sunt transmise.",
    ru: "Google Analytics: посещаемость и интерес к объектам, без рекламы. Имена, телефоны и переписка не передаются.",
    en: "Google Analytics: visits and interest in properties, no advertising. Names, telephone numbers and conversations are never sent.",
  },
  on: { ro: "Activat", ru: "Включено", en: "On" },
  off: { ro: "Dezactivat", ru: "Выключено", en: "Off" },
  save: { ro: "Salvează alegerea", ru: "Сохранить выбор", en: "Save my choice" },
  back: { ro: "Înapoi", ru: "Назад", en: "Back" },
  close: { ro: "Închide", ru: "Закрыть", en: "Close" },
  policy: { ro: "Politica de confidențialitate", ru: "Политика конфиденциальности", en: "Privacy Policy" },
  /** the footer's link that opens the settings again at any time */
  footer: { ro: "Setări cookie-uri", ru: "Настройки cookies", en: "Cookie settings" },
} satisfies Record<string, Localized>;
