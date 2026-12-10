import { LgPhoto } from "@/components/leasing-experience/parts";
import { ImmersiveTour } from "@/components/tour/immersive-tour";
import { viewingCta, visitUrl } from "@/components/visit-planner/href";
import { Icon } from "@/components/ui";
import type { LeasingExperience } from "@/data/leasing-experience-model";
import { m20TourLayer, m20TourLive, type VendorSceneLevel } from "@/data/moscova-20-media";
import { googleDirectionsUrl, googleMapsUrl, type MapLocation } from "@/lib/assets";
import { siteUrl } from "@/lib/site-url";
import { localePath, publicAsset, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 20 — THE IMMERSIVE 360° VISIT ON THE PROPERTY PAGE (OWNER «MOSCOVA 20 IMMERSIVE EXPERIENCE R1», 2026-11-26).
 *
 * The photographer's interactive tour, served from this origin as an immutable vendor module (src/data/moscova-20-media.ts → m20TourVendor),
 * presented as a visit of the property: the section #tour after the main presentation (hero · film · navigation · summary cards) and before
 * the detail (dossier, commercial terms, formats, location, plans) — the OWNER statement RO / RU / EN, the facts of the package, the stage
 * (src/components/tour/immersive-tour.tsx: the automatic start, the language hand-over, the scene navigation with the package's own
 * thumbnails, full screen, and the action panel — open · share · the next step), then the address with the two Google Maps routes of the
 * property record (OWNER «PREMIUM 360° NAVIGATION R3», 2026-11-26). One compact entry leads here: a quiet line on the first screen. The
 * explorer of «Адрес — часть бизнес-модели» no longer repeats the visit (OWNER «MOSCOVA 20 R2», 2026-11-26: its card «Адрес / Как виден
 * объект», the list of the nine viewpoints and the second launch are gone). Everything renders only while the package is delivered.
 */

/** the Google Maps mark — the original icon (2020), unchanged; used only to name the service the link opens */
function GoogleMapsMark() {
  return (
    <svg className="tour-loc__brand" viewBox="0 0 92.3 132.3" aria-hidden="true" focusable="false">
      <path fill="#1a73e8" d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z" />
      <path fill="#ea4335" d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z" />
      <path fill="#4285f4" d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3" />
      <path fill="#fbbc04" d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3" />
      <path fill="#34a853" d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2" />
    </svg>
  );
}
/** the place: a pin in the line family of the page's utility icons (24 px box, stroke 1.6), in Megaparc Red */
function PinGlyph() {
  return (
    <svg className="tour-loc__pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 21.25s6.75-6.05 6.75-11.2a6.75 6.75 0 1 0-13.5 0c0 5.15 6.75 11.2 6.75 11.2Z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  );
}
/** the route: the line family of the page's utility icons (24 px box, stroke 1.6) */
function RouteGlyph() {
  return (
    <svg className="tour-loc__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="6" cy="18.5" r="2" />
      <path d="M8 18.5h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H17" />
      <path d="m14.5 2 2.5 2.5L14.5 7" />
    </svg>
  );
}

export function M20ImmersiveTour({ locale, x, map }: { locale: SiteLocale; x: LeasingExperience; /** the confirmed address of the property record (src/lib/assets.ts) */ map: MapLocation | null }) {
  const live = m20TourLive();
  const cover = live ? x.photos[live.cover.photo] : undefined;
  if (!live || !cover) return null;
  const c = live.copy;
  const t = (key: Exclude<keyof typeof c, "facts">) => c[key][locale];
  const src = publicAsset(live.path);
  return (
    <section id="tour" className="lg-sec lg-sec--paper tour-sec" aria-labelledby="tour-title">
      <div className="xp-shell">
        <header className="tour-sec__head">
          <div>
            <p className="lg-label">{t("kicker")}</p>
            <h2 className="tour-sec__title" id="tour-title">{t("title")}</h2>
          </div>
          <p className="tour-sec__lead">{t("lead")}</p>
          <ul className="tour-sec__facts" aria-label={t("kicker")}>{c.facts.map((fact, i) => <li key={i}>{fact[locale]}</li>)}</ul>
        </header>
        <ImmersiveTour
          src={src}
          // «open on its own page» and the shared link: the tour on the site's page of the language, with the same MEGAPARC layer
          directUrl={`${siteUrl}${localePath(locale, live.page)}/`}
          lang={locale}
          name="Moscova 20"
          startScene={live.startScene}
          scenes={live.scenes.map((scene) => ({ id: scene.id, title: scene.title[locale], level: scene.level, thumb: `${src}${live.thumb.dir}${scene.id}${live.thumb.ext}` }))}
          levels={(Object.keys(live.levels) as VendorSceneLevel[]).map((key) => ({ key, label: live.levels[key][locale] }))}
          thumb={{ width: live.thumb.width, height: live.thumb.height }}
          layer={m20TourLayer()}
          cover={<LgPhoto photo={cover} shot={{ photo: live.cover.photo, position: live.cover.position }} locale={locale} sizes="(min-width: 1280px) 1200px, 100vw" />}
          copy={{
            start: t("start"), fullscreen: t("fullscreen"), exitFullscreen: t("exitFullscreen"), after: viewingCta(locale, x.project, t("after")), loading: t("loading"), openPage: t("openPage"),
            scenes: t("scenes"), share: t("share"), shareText: t("shareText"), copy: t("copy"), copied: t("copied"), email: t("email"),
            next: t("next"), plans: t("plans"), terms: t("terms"), region: t("region"), frame: t("frame"), sceneOf: t("sceneOf"),
          }}
          // the existing scenes of the page — the plans, the commercial terms, the viewing
          ctas={{ viewing: visitUrl(locale, x.project, "tour") ?? "#viewing", plans: "#plans", terms: "#commercial" }}
        />
        {/* the place under the tour (R3 · R3.1, 2026-11-26): one label, the address with its pin — never the property's name again — and the two
            Google Maps links of the property record, the route and the place itself */}
        {map ? (
          <div className="tour-loc" data-assistant-avoid="">
            <div className="tour-loc__address">
              <p className="lg-label">{t("addressLabel")}</p>
              <p className="tour-loc__line"><PinGlyph /><span>{t("address")}</span></p>
            </div>
            <a className="tour-loc__card" href={googleDirectionsUrl(map)} target="_blank" rel="noopener noreferrer">
              <span className="tour-loc__icon is-route"><RouteGlyph /></span>
              <span className="tour-loc__text"><b>{t("route")}</b><span>{t("routeText")}</span></span>
              <Icon name="up-right" />
            </a>
            <a className="tour-loc__card" href={googleMapsUrl(map)} target="_blank" rel="noopener noreferrer">
              <span className="tour-loc__icon"><GoogleMapsMark /></span>
              <span className="tour-loc__text"><b>{t("maps")}</b><span>{t("mapsText")}</span></span>
              <Icon name="up-right" />
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** the compact entry of the first screen — null while the package is not delivered */
export const m20TourHeroLink = (project: string, locale: SiteLocale) => {
  const live = project === "moscova-20" ? m20TourLive() : null;
  return live ? { href: "#tour", label: live.copy.heroLink[locale] } : null;
};
