import type { CmsEditorData } from "@/components/commercial-desk/cms-remote";
import { photoChoices, siteSlotValues } from "@/components/commercial-desk/cms-values";
import { templateOffer, type TemplateOffer } from "@/components/leasing-experience/offer";
import { getProject, leasingExperienceFor, type ProjectEntry } from "@/content/source";
import { projectSeoCopy } from "@/lib/seo";
import { locales, type SiteLocale } from "@/lib/site-data";
import { CMS_OBJECTS, cmsSlot, type CmsFields, type CmsObject } from "@/lib/visits/cms-schema";

/**
 * WEBSITE CONTENT · the server side of the page editor (computed on the SERVER pages, like properties-data.ts — the site's data layer
 * never enters the cabinet's bundle):
 *  - cmsEditorData() for the Desk (/desk/): the site's own text of every slot (the search title and description from src/lib/seo.ts —
 *    computed here, so the metadata module never enters the cabinet's bundle) and the approved frames of the photo slots, plain data;
 *  - cmsPreviewTargets() for the preview page (/desk/preview/): the project record and, for Moscova 20, the offer of every language
 *    (status, figure, actions — derived from the unit record, never an editable slot).
 */
/** the site's own search title and description of the object's page, as the seo slots carry them (plain text, RO / RU / EN) */
function seoValues(object: CmsObject): CmsFields {
  const copy = projectSeoCopy(object);
  if (!copy) return {};
  const fields: CmsFields = { "seo.title": { ro: copy.title.ro, ru: copy.title.ru, en: copy.title.en }, "seo.description": { ro: copy.description.ro, ru: copy.description.ru, en: copy.description.en } };
  return Object.fromEntries(Object.entries(fields).filter(([id]) => cmsSlot(object, id)));
}

export function cmsEditorData(): CmsEditorData {
  return Object.fromEntries(CMS_OBJECTS.map((object) => [object, { values: { ...siteSlotValues(object), ...seoValues(object) }, photos: photoChoices(object) }]));
}

export type CmsPreviewTarget = { project: ProjectEntry; offer: Record<SiteLocale, TemplateOffer> | null };
export type CmsPreviewTargets = Partial<Record<CmsObject, CmsPreviewTarget>>;

export function cmsPreviewTargets(): CmsPreviewTargets {
  const targets: CmsPreviewTargets = {};
  const m20 = getProject("moscova-20");
  const template = leasingExperienceFor("moscova-20");
  if (m20 && template) {
    const offer = Object.fromEntries(locales.map((locale) => [locale, templateOffer(template.experience, template.unit, m20.name, locale)])) as Record<SiteLocale, TemplateOffer>;
    targets["moscova-20"] = { project: m20, offer };
  }
  const m9 = getProject("moscova-9");
  if (m9) targets["moscova-9"] = { project: m9, offer: null };
  return targets;
}
