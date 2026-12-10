/** the canonical origin of the site (no trailing slash) — a module of its own so client code (the page editor's preview frame) never pulls
 *  seo.ts and, through it, the content register; seo.ts re-exports it */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.megaparc.md").replace(/\/$/, "");
