import type { CSSProperties, ReactNode } from "react";
import { publicAsset, type SiteLocale } from "@/lib/site-data";
import "@/app/doc-brand.css";

/**
 * MEGAPARC · DOCUMENT SYSTEM 2026 — the shared parts of the internal print sources of the commercial documents (OWNER «AUTONOMOUS
 * WEEKEND MANDATE · COMMERCIAL BRAND PACK 2026», 2026-11-20). One source of the approved identity for every PDF:
 *   · the logo = the approved vector masters of MEGAPARC_BRAND_FINAL_2026/01_LOGO/VECTOR (sha256 = logo-masters.sha256), never typed,
 *     redrawn or recoloured (Brand Guidelines 2026 v1.0.1, p. 4–7); on a photograph only the version for a dark ground on a calm, shaded
 *     area (the restored R4.1 cover of the Moscova 20 proposal — OWNER CORRECTION 2026-11-23; p. 12 «not over photographs» is a proposal);
 *   · the slogan exists only inside the logo — never typed as text (p. 6);
 *   · NEVER the business-card art (the textured card stock with the red and silver arcs): it belongs to the business card (p. 9 — «pe
 *     cărțile de vizită se păstrează fundalul texturat original»), not to commercial documents (OWNER CORRECTION 2026-11-23); dark
 *     surfaces are flat Dark #222222; the light-ground arcs are not used (low-resolution source, print «nu», p. 24);
 *   · NO technical code, build number or edition on a visible page (OWNER «DOCUMENT STANDARD & B3 RELEASE», 2026-11-24): commercial
 *     proposals show the automatic prepared date (PreparedDate), technical documents the date of the confirmed data (DataAsOf, from the
 *     registry — never moved by a reprint); the code and edition live in the registry and the PDF metadata (Subject / Keywords);
 *   · Manrope for text, League Spartan for the titles of the brand materials (offer, presentation — p. 10–11);
 *   · Megaparc Red #CB0102 · Dark #222222 · Graphite #545454 · Silver #C2C7C5 · Light Grey #D9D9D9 · White (p. 8–9).
 * The assets live in public/assets/documents/print — print sources only, removed from the production artifact by package-production.
 */
export const DOC_ASSETS = "/assets/documents/print";
export type LogoVariant = "primary_on-light" | "on-dark" | "compact-wordmark_dark" | "compact-wordmark_white" | "mono-white" | "mono-black";
/** viewBox proportions of the approved masters (width / height) */
const RATIO: Record<LogoVariant, number> = {
  "primary_on-light": 1121.247 / 318.86,
  "on-dark": 1121.247 / 318.86,
  "mono-white": 1121.247 / 318.86,
  "mono-black": 1121.247 / 318.86,
  "compact-wordmark_dark": 999.356 / 179,
  "compact-wordmark_white": 999.356 / 179,
};

export function DocLogo({ variant, width, className = "", style }: { variant: LogoVariant; width: string; className?: string; style?: CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`db-logo ${className}`.trim()} src={publicAsset(`${DOC_ASSETS}/logo/megaparc-logo-${variant}.svg`)} alt="Megaparc" style={{ width, ...style }} data-ratio={RATIO[variant].toFixed(3)} />
  );
}

/** The fonts of the documents: Manrope (the site's self-hosted 4.505 files) and League Spartan (the approved brand font, OFL). */
export function DocFonts() {
  const manrope = (w: number) => `@font-face{font-family:"Manrope";font-style:normal;font-weight:${w};font-display:block;src:url(${publicAsset(`/fonts/manrope-4.505/Manrope-${w}.woff2`)}) format("woff2");}`;
  const css = [300, 400, 500, 600, 700].map(manrope).join("") +
    `@font-face{font-family:"League Spartan";font-style:normal;font-weight:100 900;font-display:block;src:url(${publicAsset(`${DOC_ASSETS}/fonts/LeagueSpartan-VF.ttf`)}) format("truetype");}`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

export const docIntl: Record<SiteLocale, string> = { ro: "ro-RO", ru: "ru-RU", en: "en-GB" };

/** A small uppercase legend with a red index: «04 — АРЕНДА» */
export function DocKicker({ n, children, tone = "light" }: { n?: number; children: ReactNode; tone?: "light" | "dark" }) {
  return <p className={`db-kicker is-${tone}`}>{n !== undefined ? <b>{String(n).padStart(2, "0")}</b> : null}<span>{children}</span></p>;
}
