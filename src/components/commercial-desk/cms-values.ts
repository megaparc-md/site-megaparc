import { overlayLeasingExperience, overlayM9Copy, type M9Shape } from "@/content/cms-overlay";
import { m9CopyBase } from "@/components/moscova-9/m9-copy";
import { moscova20ExperienceBase } from "@/data/leasing-experience-moscova-20";
import type { LeasingExperience } from "@/data/leasing-experience-model";
import { CMS_LANGS, cmsSlot, cmsSlots, validateCmsFields, type CmsAccent, type CmsFields, type CmsLang, type CmsObject, type CmsText, type CmsValue } from "@/lib/visits/cms-schema";
import type { Localized } from "@/lib/site-data";
import type { CmsPhotoChoice } from "@/components/commercial-desk/cms-remote";

/**
 * WEBSITE CONTENT · the data side of the page editor (OWNER decisions D1–D4, RM review of CMS v1, stage 1): what an editor starts from and what the
 * preview lays over the page. A draft carries only the slots that differ from the site's own datasets; every other slot shows the
 * dataset's text. The preview uses the very overlay the build uses (src/content/cms-overlay.ts) — what is seen is what will be built.
 */

const plain = (value: Localized): CmsText => ({ ro: value.ro, ru: value.ru, en: value.en });
const split = (value: Localized): Record<CmsLang, CmsAccent> => Object.fromEntries(CMS_LANGS.map((lang) => {
  const [lead, accent = ""] = value[lang].split("**");
  return [lang, { lead: lead.trim(), accent: accent.trim() }];
})) as Record<CmsLang, CmsAccent>;

function valuesOfLeasingExperience(x: LeasingExperience): CmsFields {
  const fields: CmsFields = { "hero.title": plain(x.hero.title), "hero.support": plain(x.hero.support) };
  for (const item of x.reasons.items) fields[`reasons.${item.key}`] = plain(item.text);
  if (x.story.lead) fields["story.lead"] = plain(x.story.lead);
  for (const frame of x.story.frames) { fields[`story.${frame.key}.photo`] = frame.shot.photo; fields[`story.${frame.key}.caption`] = plain(frame.caption); }
  if (x.capex.photo) fields["capex.photo"] = x.capex.photo;
  fields["viewing.title"] = plain(x.viewing.title);
  if (x.viewing.lead) fields["viewing.lead"] = plain(x.viewing.lead);
  fields["layout.story"] = x.layout?.story ?? "location-first";
  return fields;
}

function valuesOfM9Copy(c: M9Shape): CmsFields {
  const fields: CmsFields = { "hero.title": split(c.hero.title), "why.title": split(c.why.title) };
  c.hero.keys.forEach((key, i) => { fields[`hero.keys.${i}`] = plain(key.t); });
  for (const item of c.why.items) { fields[`why.${item.no}.title`] = plain(item.title); fields[`why.${item.no}.text`] = plain(item.text); }
  return fields;
}

/** the site's own text of every slot of the object (its dataset as typed), restricted to the schema */
export function siteSlotValues(object: CmsObject): CmsFields {
  const all = object === "moscova-20" ? valuesOfLeasingExperience(moscova20ExperienceBase) : valuesOfM9Copy(m9CopyBase);
  return Object.fromEntries(cmsSlots(object).filter((slot) => slot.id in all).map((slot) => [slot.id, all[slot.id]]));
}

/** the slots of a draft that may be laid over the page: known, and valid as a draft (an invalid slot shows the site's text instead) */
export function usableFields(object: CmsObject, fields: CmsFields | null): CmsFields {
  if (!fields) return {};
  const bad = new Set(validateCmsFields(object, fields, "draft").map((error) => error.slot));
  return Object.fromEntries(Object.entries(fields).filter(([id]) => cmsSlot(object, id) && !bad.has(id)));
}

const same = (a: CmsValue | undefined, b: CmsValue | undefined) => JSON.stringify(a) === JSON.stringify(b);

/** what a save sends: only the slots whose value differs from the site's own text (an unchanged slot is left to the dataset) */
export function changedFields(object: CmsObject, values: CmsFields): CmsFields {
  const site = siteSlotValues(object);
  return Object.fromEntries(Object.entries(values).filter(([id, value]) => cmsSlot(object, id) && !same(value, site[id])));
}

export const previewExperience = (fields: CmsFields | null): LeasingExperience => overlayLeasingExperience(moscova20ExperienceBase, usableFields("moscova-20", fields));
export const previewM9Copy = (fields: CmsFields | null): typeof m9CopyBase => overlayM9Copy(m9CopyBase, usableFields("moscova-9", fields));

/** the approved frames every photo slot of the object offers, with their human names RU / RO / EN (the accessible name of the choice) */
export function photoChoices(object: CmsObject): Record<string, CmsPhotoChoice[]> {
  if (object !== "moscova-20") return {};
  return Object.fromEntries(cmsSlots(object).filter((slot) => slot.kind === "photo").map((slot) => [slot.id, (slot.options ?? []).flatMap((id) => {
    const photo = moscova20ExperienceBase.photos[id];
    return photo ? [{ id, src: photo.small, caption: plain(photo.alt) }] : [];
  })]));
}
