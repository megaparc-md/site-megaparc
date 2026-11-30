import data from "@/data/site-privacy.json";
import { isProductionEdition, localePath, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * THE SITE'S PRIVACY POLICY — /privacy/ in RO / RU / EN (RM, 30.11: section 3 of the final privacy texts; Law No. 195/2024). The text
 * lives in src/data/site-privacy.json as written by the RM / the lawyer — headings, lists, the table and the bracketed placeholders
 * («[…]») to be filled; nothing is invented here. The chat window and the visit planner both link it («Подробнее»).
 * Production ships the page — and any link to it — only when the lawyer approved it and no placeholder remains (`sitePrivacyReady`;
 * package-production removes the route otherwise and qa-production fails on a placeholder); the OWNER preview shows the draft.
 */
const policy = data as unknown as { approved: boolean; approvedAt: string | null; version: string | null; body: Localized };

/** a bracketed placeholder the OWNER / lawyer still fills: «[полное юридическое наименование]», «[…]» */
export const PLACEHOLDER = /\[[^\]\n]{1,120}\]/;
export const sitePrivacyBody = policy.body;
export const sitePrivacyVersion = policy.version;
export const sitePrivacyReady = policy.approved && Boolean(policy.approvedAt) && Boolean(policy.version) && !Object.values(policy.body).some((text) => PLACEHOLDER.test(text));
/** where the page and the links to it render: production only when ready; the OWNER preview always */
export const showSitePrivacy = sitePrivacyReady || !isProductionEdition;
export const sitePrivacyPath = (locale: SiteLocale) => localePath(locale, "/privacy");

export const sitePrivacyCopy = {
  /** the page's H1 and title — exactly the name the chat window and the planner link */
  title: { ro: "Politica de confidențialitate", ru: "Политика конфиденциальности", en: "Privacy Policy" },
  label: { ro: "www.megaparc.md · date personale", ru: "www.megaparc.md · персональные данные", en: "www.megaparc.md · personal data" },
  description: {
    ro: "Cum prelucrează MEGAPARC datele personale din chatul site-ului și din programarea la vizionare.",
    ru: "Как MEGAPARC обрабатывает персональные данные из чата сайта и записи на просмотр.",
    en: "How MEGAPARC handles personal data from the site's chat and viewing bookings.",
  },
  draft: {
    ro: "PROIECT pentru verificarea juridică — nu este publicat. Pasajele între paranteze pătrate le completează proprietarul și juristul.",
    ru: "ПРОЕКТ для юридической проверки — не опубликован. Места в квадратных скобках заполняют собственник и юрист.",
    en: "DRAFT for legal review — not published. The passages in square brackets are completed by the owner and the lawyer.",
  },
  version: { ro: "Versiunea", ru: "Версия", en: "Version" },
} satisfies Record<string, Localized>;
