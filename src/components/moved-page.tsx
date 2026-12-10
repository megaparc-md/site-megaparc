import Link from "next/link";
import { MovedRedirect } from "@/components/moved-redirect";
import { PageShell } from "@/components/page-shell";
import { R3Label } from "@/components/r3";
import { localePath, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * A PAGE THAT MOVED — OWNER «LEASING NAVIGATION FIX» §1 (07.12.2026). The static site (GitHub Pages) has no server redirects, so an old
 * address keeps a page that sends the visitor on at once and keeps its external links and search value: the canonical of the route already
 * names the new page (src/lib/seo.ts), an inline script replaces the address before anything else runs (the query and the fragment carried
 * over — QR codes, campaigns, anchors), a meta refresh covers a browser without JavaScript, a client effect covers an in-site navigation, and
 * the visible link covers everything else. Nothing is deleted: the data behind the old page stays in the one data source.
 */
const copy = {
  label: { ro: "Pagina s-a mutat", ru: "Страница переехала", en: "This page has moved" },
  go: { ro: "Deschideți pagina actuală", ru: "Открыть актуальную страницу", en: "Open the current page" },
} satisfies Record<string, Localized>;

export function MovedPage({ locale, path, name }: { locale: SiteLocale; /** locale-neutral route of the new page, e.g. «/projects/moscova-9» */ path: string; name: string }) {
  const href = localePath(locale, path);
  const url = `${publicAsset(href)}/`;
  return (
    <PageShell locale={locale} mainClassName="r3-page moved-page">
      <meta httpEquiv="refresh" content={`0; url=${url}`} />
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(url)}+location.search+location.hash)` }} />
      <MovedRedirect url={url} />
      <section className="r3-sec r3-sec--ivory">
        <div className="r3-shell">
          <R3Label>{copy.label[locale]}</R3Label>
          <p className="r3-statement"><Link href={href}>{name}</Link></p>
          <p className="r3-lead"><Link href={href}>{copy.go[locale]}</Link></p>
        </div>
      </section>
    </PageShell>
  );
}
