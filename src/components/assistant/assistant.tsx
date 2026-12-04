import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import "@/components/assistant/assistant.css";
import type { AssistantData } from "@/components/assistant/types";
import { visitCopy } from "@/components/visit-planner/copy";
import { plannerFor } from "@/components/visit-planner/href";
import { projectState } from "@/components/r3";
import { availabilityCopy, spacesFor } from "@/content/source";
import { company, contactLinks } from "@/data/demo-content";
import { landAssetFor, moduleVisible } from "@/data/land/registry";
import { m20Commercial } from "@/data/moscova-20-commercial";
import { m9CampaignVisible } from "@/data/moscova-9-campaign";
import { itemHref, landPortfolio, leasingProjects, portfolioCategories } from "@/lib/portfolio";
import { isProductionEdition, localePath, type SiteLocale } from "@/lib/site-data";
import { showSitePrivacy, sitePrivacyPath } from "@/lib/site-privacy";

/**
 * MEGAPARC COMMERCIAL ASSISTANT — the server half (OWNER «INTELLIGENT COMMERCIAL ASSISTANT», 2026-11-24).
 *
 * Everything the assistant may state about the portfolio is computed HERE, on the server, from the same content source the
 * pages read (src/content/source.ts — the leasing register and the portfolio structure; WordPress later): which buildings
 * have an active offer, their status line, the published area, which buildings are fully let, the land plots, the three
 * OWNER-confirmed contacts. Nothing is typed a second time, so:
 *   — a unit that becomes LEASED leaves the assistant's offers in the same build;
 *   — a fully let building (Moscova 9, Creangă 78 today) is never offered for lease (and NEVER_OFFERED guards the two by name);
 *   — no rate, yield, term or availability exists in the assistant that the site does not already publish.
 *
 * Both editions render it since the OWNER «COMMERCIAL ASSISTANT · PRODUCTION UI RELEASE» (2026-11-25): the interface in an
 * explicitly marked test mode — nothing is sent to a server; a real enquiry is a letter the visitor sends from their own mail
 * app (mailto:) or a telephone call. The live chat (live.ts) stays off until its server is connected.
 */
/**
 * OWNER «INTELLIGENT COMMERCIAL ASSISTANT» (2026-11-24): «Не предлагать аренду полностью сданных Moscova 9 и Creangă 78.»
 * The register already says so — both are fully let since the OWNER correction of 2026-11-23 — and the assistant derives its
 * offers from the register. This list is a guard on top of it, not a second register: it can only REMOVE a building from the
 * offers. On a build whose register is older than the correction (an OWNER-preview merge of an earlier branch) the assistant
 * still never offers them. When the OWNER decides to lease space in one of them again, its slug leaves this list.
 */
// OWNER «MOSCOVA 9 · DEVELOPMENT DIRECTIVE R1» (2026-12-02): the ground floor is vacated on 15.01.2027 — Moscova 9 leaves the guard where its
// campaign is visible (the OWNER preview until the OWNER GO); the public edition keeps it fully let
const NEVER_OFFERED: ReadonlySet<string> = new Set(m9CampaignVisible ? ["creanga-78"] : ["moscova-9", "creanga-78"]);

/** the project calculator of a land page is published only where the page itself shows it (the same rule: registry.moduleVisible) */
function landModel(page: string | null): boolean {
  const asset = page ? landAssetFor(page) : null;
  return asset ? moduleVisible(asset, "model", !isProductionEdition) : false;
}

export function assistantData(locale: SiteLocale): AssistantData {
  const leasing = leasingProjects().map((project) => {
    const state = projectState(project, locale);
    // a building of the guard reads «leased» whatever the register of this build says
    return { project, state: NEVER_OFFERED.has(project.slug) && state.tone !== "full" ? { text: availabilityCopy.leased[locale], tone: "full" as const } : state };
  });
  // the Visit Planner — only for properties offered now (the same list as `offers`) that the planner's registry carries
  const plannerSlugs = leasing.filter(({ state }) => state.tone === "now" || state.tone === "soon").map(({ project }) => project.slug).filter((slug) => plannerFor(slug));
  const landAnchor = portfolioCategories.find((category) => category.key === "land")?.anchor ?? "land";
  return {
    locale,
    offers: leasing
      .filter(({ state }) => state.tone === "now" || state.tone === "soon")
      .map(({ project, state }) => {
        const units = spacesFor(project.slug);
        return {
          slug: project.slug,
          name: project.name,
          href: localePath(locale, `/projects/${project.slug}`),
          status: state.text,
          tone: state.tone as "now" | "soon",
          unitArea: units.length ? units[0].area : null,
          unitIds: units.map((unit) => unit.id),
        };
      }),
    fullyLet: leasing
      .filter(({ state }) => state.tone === "full")
      .map(({ project, state }) => ({ slug: project.slug, name: project.name, href: localePath(locale, `/projects/${project.slug}`), status: state.text, unitIds: spacesFor(project.slug).map((unit) => unit.id) })),
    land: landPortfolio.map((plot) => ({ slug: plot.slug, name: plot.name[locale], area: plot.area?.[locale] ?? null, href: itemHref(locale, plot.page, landAnchor), hasPage: Boolean(plot.page), model: landModel(plot.page) })),
    contacts: {
      email: company.email.value[locale],
      emailHref: contactLinks.email,
      mobile: company.mobile.value[locale],
      mobileHref: contactLinks.mobile,
      landline: company.landline.value[locale],
      landlineHref: contactLinks.landline,
    },
    m20Offer: m20Commercial.offer.published && m20Commercial.offer.current ? m20Commercial.offer.file[locale] : null,
    planner: plannerSlugs.length ? { slugs: plannerSlugs, label: visitCopy[locale].entry.cta } : null,
    // the same rule as the planner's link and the package step: never a link to a page the edition does not ship (computed here, on
    // the server — the policy's text never reaches the window's bundle)
    privacyPage: showSitePrivacy ? sitePrivacyPath(locale) : null,
  };
}

/**
 * The button is in the page's HTML before the page's scripts are ready, and a tap in that moment would be lost (a slow phone,
 * a busy network). This one-line script stands before the button and remembers such a tap; the launcher opens the window as
 * soon as it is ready and switches the listener off. Plain ES5, no dependency, runs once.
 */
const EARLY_TAP =
  "(function(){var w=window;if(w.__mcaEarly!==undefined)return;w.__mcaEarly=0;function h(e){var t=e.target;if(t&&t.closest&&t.closest('.mca-launch'))w.__mcaEarly=1}document.addEventListener('click',h,true);w.__mcaEarlyOff=function(){document.removeEventListener('click',h,true)}})()";

export function Assistant({ locale }: { locale: SiteLocale }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: EARLY_TAP }} />
      <AssistantLauncher data={assistantData(locale)} />
    </>
  );
}
