import snapshot from "@/data/cms/snapshot.json";
import { T, type LeasingExperience } from "@/data/leasing-experience-model";
import type { CmsAccent, CmsFields, CmsLang, CmsObject, CmsSnapshot, CmsText } from "@/lib/visits/cms-schema";
import type { Localized } from "@/lib/site-data";

/**
 * WEBSITE CONTENT FROM THE COMMERCIAL DESK — the overlay (OWNER decisions D1–D4, 09.12.2026; RM review of CMS v1, stage 1).
 *
 * ONE function per page lays a set of slot values (src/lib/visits/cms-schema.ts) over the page's own dataset: the build lays the
 * APPROVED snapshot (src/data/cms/snapshot.json — the last known good state, in the repository), the Desk preview lays the employee's
 * draft — so what the preview shows is what the build will publish. A slot not in the set keeps the dataset's text; a language left
 * empty in a draft keeps the dataset's text of that language (a snapshot is always complete — src/content/cms-guard.ts checks it before
 * any page is built). Figures, statuses and dates are not slots and never pass through here.
 *
 * With an empty snapshot every function returns the dataset itself (the same object) — the site is exactly as before.
 * Texts go through `T`, the site's own typesetting (no-break spaces, the dash, the short words), like every text typed in the datasets.
 */

const approved = (snapshot as CmsSnapshot).objects;

/** the approved fields of an object, or null when the snapshot carries none */
export const liveCmsFields = (object: CmsObject): CmsFields | null => approved[object]?.fields ?? null;

const has = (fields: CmsFields | null): fields is CmsFields => fields !== null && Object.keys(fields).length > 0;

/** a text slot over the dataset's text: each language from the set, or the dataset's own when the set leaves it empty */
function text(fields: CmsFields, id: string, base: Localized): Localized {
  const value = fields[id];
  if (!value || typeof value !== "object") return base;
  const pick = (lang: CmsLang) => (typeof (value as CmsText)[lang] === "string" && (value as CmsText)[lang].trim() ? (value as CmsText)[lang].trim() : base[lang]);
  return T(pick("ro"), pick("ru"), pick("en"));
}

/** a heading with its accented ending — written back in the site's own form «lead **accent**» */
function accented(fields: CmsFields, id: string, base: Localized): Localized {
  const value = fields[id] as Record<CmsLang, CmsAccent> | undefined;
  if (!value || typeof value !== "object") return base;
  const pick = (lang: CmsLang) => {
    const part = value[lang];
    const lead = part?.lead?.trim() ?? "";
    const accent = part?.accent?.trim() ?? "";
    return accent ? `${lead ? `${lead} ` : ""}**${accent}**` : base[lang];
  };
  return T(pick("ro"), pick("ru"), pick("en"));
}

const photo = (fields: CmsFields, id: string): string | null => (typeof fields[id] === "string" ? (fields[id] as string) : null);

/* ------------------------------------------------------------------ */
/* Moscova 20 — the leasing template's dataset                          */
/* ------------------------------------------------------------------ */

export function overlayLeasingExperience(x: LeasingExperience, fields: CmsFields | null): LeasingExperience {
  if (!has(fields)) return x;
  return {
    ...x,
    hero: { ...x.hero, title: text(fields, "hero.title", x.hero.title), support: text(fields, "hero.support", x.hero.support) },
    reasons: { ...x.reasons, items: x.reasons.items.map((item) => ({ ...item, text: text(fields, `reasons.${item.key}`, item.text) })) },
    story: {
      ...x.story,
      lead: x.story.lead ? text(fields, "story.lead", x.story.lead) : x.story.lead,
      frames: x.story.frames.map((frame) => {
        const chosen = photo(fields, `story.${frame.key}.photo`);
        // another frame keeps the photograph's own default crop; the same frame keeps its art-directed crop
        const shot = chosen && chosen !== frame.shot.photo && x.photos[chosen] ? { photo: chosen } : frame.shot;
        return { ...frame, shot, caption: text(fields, `story.${frame.key}.caption`, frame.caption) };
      }),
    },
    capex: (() => { const chosen = photo(fields, "capex.photo"); return { ...x.capex, photo: chosen && x.photos[chosen] ? chosen : x.capex.photo }; })(),
    viewing: { ...x.viewing, title: text(fields, "viewing.title", x.viewing.title), lead: x.viewing.lead ? text(fields, "viewing.lead", x.viewing.lead) : x.viewing.lead },
    ...(fields["layout.story"] === "photos-first" ? { layout: { ...x.layout, story: "photos-first" as const } } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* The search texts of a property page (title · description)            */
/* ------------------------------------------------------------------ */

/**
 * the page's search title and description over the site's own (src/lib/seo.ts → projectSeoCopy): only these two texts, never the
 * canonical address, the language versions, the link image or the indexing rules. Plain text (no typesetting spaces: a search snippet).
 */
export function overlaySeoCopy(base: { title: Localized; description: Localized }, fields: CmsFields | null): { title: Localized; description: Localized } {
  if (!has(fields) || (!fields["seo.title"] && !fields["seo.description"])) return base;
  const plain = (id: string, own: Localized): Localized => {
    const value = fields[id];
    if (!value || typeof value !== "object") return own;
    const pick = (lang: CmsLang) => (typeof (value as CmsText)[lang] === "string" && (value as CmsText)[lang].trim() ? (value as CmsText)[lang].trim() : own[lang]);
    return { ro: pick("ro"), ru: pick("ru"), en: pick("en") };
  };
  return { title: plain("seo.title", base.title), description: plain("seo.description", base.description) };
}

/* ------------------------------------------------------------------ */
/* Moscova 9 — the page's interface copy                                */
/* ------------------------------------------------------------------ */

type M9Shape = {
  hero: { title: Localized; keys: { v: Localized; t: Localized }[] };
  why: { title: Localized; items: { no: string; title: Localized; text: Localized }[] };
};

export type { M9Shape };

export function overlayM9Copy<C extends M9Shape>(c: C, fields: CmsFields | null): C {
  if (!has(fields)) return c;
  return {
    ...c,
    hero: { ...c.hero, title: accented(fields, "hero.title", c.hero.title), keys: c.hero.keys.map((key, i) => ({ ...key, t: text(fields, `hero.keys.${i}`, key.t) })) },
    why: { ...c.why, title: accented(fields, "why.title", c.why.title), items: c.why.items.map((item) => ({ ...item, title: text(fields, `why.${item.no}.title`, item.title), text: text(fields, `why.${item.no}.text`, item.text) })) },
  };
}
