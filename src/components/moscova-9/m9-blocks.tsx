import Link from "next/link";
import type { CSSProperties } from "react";
import { Bold, M9VisitLink } from "@/components/moscova-9/m9-interactive";
import type { m9Copy } from "@/components/moscova-9/m9-copy";
import { Icon } from "@/components/ui";
import type { ProjectEntry } from "@/content/source";
import { m9Explication } from "@/data/moscova-9-leasing";
import { isProductionEdition, localePath, numberLocale, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 9 · THE BLOCKS THE DESK PREVIEWS — the first screen and «why Moscova 9», with the photographs and the two small helpers the page
 * shares with them. They live apart from the page so that the Commercial Desk's page editor (CMS stage 1) renders the very blocks the page
 * renders without carrying the whole page into the cabinet. The page imports them from here; nothing in them changed.
 */
const photo = (file: string, width: number, height: number) => ({ src: publicAsset(`/assets/leasing/moscova-9/photos/${file}.webp`), small: publicAsset(`/assets/leasing/moscova-9/photos/${file}-s.webp`), width, height });
export const PHOTOS = {
  // OWNER «FINAL OWNER GO» §3 (03.12.2026): neutralised copies — the current tenants' signs and advertising faces replaced by neutral
  // surfaces of the same size (docs/moscova-9/tools/signage); the documentary derivatives stay in the folder, the originals are untouched
  front: photo("m9-front-neutral", 1600, 899),
  phone: photo("m9-front-phone-neutral", 1080, 1080),
  boulevard: photo("m9-boulevard-neutral", 1600, 600),
  angle: photo("m9-angle-neutral", 1600, 711),
};
export const ALT = {
  front: { ro: "Moscova 9 din aer: clădirea cu un nivel pe prima linie a bulevardului Moscova, parcarea de-a lungul drumului", ru: "Moscova 9 с высоты: одноэтажное здание на первой линии бульвара Москова, парковка вдоль дороги", en: "Moscova 9 from the air: the single-storey building directly on Moscova Boulevard, parking along the road" },
  boulevard: { ro: "Bulevardul Moscova și clădirea Moscova 9 în contextul cartierului rezidențial", ru: "Бульвар Москова и здание Moscova 9 в окружении жилого района", en: "Moscova Boulevard and the Moscova 9 building in its residential setting" },
  angle: { ro: "Moscova 9: fațada spre bulevard, intrările și parcarea", ru: "Moscova 9: фасад на бульвар, входы и парковка", en: "Moscova 9: the boulevard frontage, the entrances and parking" },
} satisfies Record<string, Localized>;

export function Img({ p, alt, locale, sizes, priority = false, className = "" }: { p: { src: string; small: string; width: number; height: number }; alt: Localized; locale: SiteLocale; sizes: string; priority?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={p.src} srcSet={`${p.small} 820w, ${p.src} ${p.width}w`} sizes={sizes} width={p.width} height={p.height} alt={alt[locale]} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
  );
}

export function Head({ kicker, title, lead, id }: { kicker: string; title: string; lead?: string; id: string }) {
  return (
    <header className="lg-head lg-head--stack m9-head" data-reveal>
      <p className="pm-kicker">{kicker}</p>
      <h2 className="lg-head__title" id={id}><Bold text={title} /></h2>
      {lead ? <p className="lg-head__lead">{lead}</p> : null}
    </header>
  );
}

/** 01 · the first screen — its own function so that the Desk preview renders the very block the page renders */
export function M9Hero({ locale, project, c }: { locale: SiteLocale; project: ProjectEntry; c: typeof m9Copy }) {
  const L = (x: Localized) => x[locale];
  const nf = new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [figure, unit] = [nf.format(m9Explication.total), "m²"];
  const preview = !isProductionEdition;
  return (
    <section className="lg-hero m9-hero" aria-labelledby="m9-hero-title">
      <div className="xp-shell lg-hero__grid">
        <div className="lg-hero__text">
          <Link href={localePath(locale, "/leasing")} className="pp2-back lg-hero__back"><Icon name="left" /> {L(c.hero.back)}</Link>
          <p className="lg-hero__place lg-rise" style={{ "--d": 0 } as CSSProperties}>{L(c.hero.place)}</p>
          <h1 className="lg-hero__h1" id="m9-hero-title">
            <span className="lg-hero__name lg-rise" style={{ "--d": 1 } as CSSProperties}>{project.name}</span>
            <span className="lg-hero__title lg-rise" style={{ "--d": 2 } as CSSProperties}><Bold text={L(c.hero.title)} /></span>
          </h1>
          {/* OWNER «MOSCOVA 9 · EVERGREEN» §2 (2026-12-04): the area is the architectural accent with its caption on its own line; the
              property's lasting advantages beneath it; the status a quiet line after the actions — never the vacancy date */}
          <div className="m9-hero__offer lg-rise" style={{ "--d": 3 } as CSSProperties}>
            <p className="m9-hero__area"><strong className="m9-hero__figure">{figure}</strong> <span className="m9-hero__unit">{unit}</span></p>
            <p className="m9-hero__note">{L(c.hero.offered)}</p>
          </div>
          <ul className="m9-hero__keys lg-rise" style={{ "--d": 4 } as CSSProperties}>
            {c.hero.keys.map((k, i) => <li key={i}><b>{L(k.v)}</b><span>{L(k.t)}</span></li>)}
          </ul>
          <div className="lg-hero__actions m9-hero__actions lg-rise" style={{ "--d": 5 } as CSSProperties}>
            <a className="btn" href="#space"><span>{L(c.hero.choose)}</span><Icon /></a>
            <M9VisitLink locale={locale} className="pm-link" fallback={L(c.hero.viewing)}><Icon /></M9VisitLink>
          </div>
          <p className="m9-hero__status lg-rise" style={{ "--d": 6 } as CSSProperties}><i aria-hidden="true" />{L(c.hero.status)}</p>
          {preview ? <p className="m9-preview-flag">{L(c.preview)}</p> : null}
        </div>
        <figure className="lg-hero__media" data-depth="10">
          <span className="lg-photo lg-hero__photo">
            <picture>
              <source media="(max-width: 719px)" srcSet={`${PHOTOS.phone.small} 820w, ${PHOTOS.phone.src} ${PHOTOS.phone.width}w`} sizes="100vw" />
              <Img p={PHOTOS.front} alt={ALT.front} locale={locale} sizes="(min-width: 1024px) 64vw, 100vw" priority />
            </picture>
          </span>
        </figure>
      </div>
    </section>
  );
}

/** 03 · why Moscova 9 — its own function for the same reason */
export function M9Why({ locale, c }: { locale: SiteLocale; c: typeof m9Copy }) {
  const L = (x: Localized) => x[locale];
  return (
    <section className="lg-sec lg-sec--warm m9-sec" aria-labelledby="m9-why">
      <div className="xp-shell">
        <Head kicker={L(c.why.kicker)} title={L(c.why.title)} id="m9-why" />
        <ol className="m9-why">
          {c.why.items.map((it) => (
            <li key={it.no} data-reveal><span className="m9-why__no">{it.no}</span><h3>{L(it.title)}</h3><p>{L(it.text)}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
