import { CMS_LANGS, isCmsObject, type CmsFields, type CmsLang, type CmsObject } from "@/lib/visits/cms-schema";

/**
 * WEBSITE CONTENT · the conversation between the page editor (the Desk) and its preview frame (/desk/preview/). The preview page holds
 * no data and asks the server for nothing: it renders only what the Desk tab that frames it posts — same origin, the parent window only,
 * a draft that passes the schema. Opened by itself (not framed by the Desk's own origin) it shows nothing.
 */
export const PREVIEW_READY = "megaparc-cms-preview:ready";
export const PREVIEW_DRAFT = "megaparc-cms-preview:draft";

export type PreviewDraft = { type: typeof PREVIEW_DRAFT; object: CmsObject; lang: CmsLang; fields: CmsFields; focus: string | null };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** the message as the frame accepts it, or null — anything else is ignored */
export function readPreviewDraft(data: unknown): PreviewDraft | null {
  if (!isRecord(data) || data.type !== PREVIEW_DRAFT || !isCmsObject(data.object)) return null;
  if (typeof data.lang !== "string" || !(CMS_LANGS as readonly string[]).includes(data.lang)) return null;
  return {
    type: PREVIEW_DRAFT,
    object: data.object,
    lang: data.lang as CmsLang,
    fields: isRecord(data.fields) ? (data.fields as CmsFields) : {},
    focus: typeof data.focus === "string" && /^[a-z]{2,12}$/.test(data.focus) ? data.focus : null,
  };
}
