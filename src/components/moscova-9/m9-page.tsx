import Link from "next/link";
import type { CSSProperties } from "react";
import { M9CalcSection, M9CompareButton, M9ConceptButton, M9FinalActions, M9FitSection, M9Provider, M9SpaceSection, Bold } from "@/components/moscova-9/m9-interactive";
import { M9Map } from "@/components/moscova-9/m9-map";
import { m9BackOfHouse, m9BohFormatLabel, m9BohFormats } from "@/data/moscova-9-objections";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { StickyCta } from "@/components/leasing-experience/sticky-cta";
import { PageShell } from "@/components/page-shell";
import { R3Trust } from "@/components/r3";
import { Icon } from "@/components/ui";
import type { ProjectEntry } from "@/content/source";
import { company, contactLinks } from "@/data/demo-content";
import { m9Campaign, m9Explication, m9Pack, m9Spaces, spaceTotals } from "@/data/moscova-9-leasing";
import { m9Renders } from "@/data/moscova-9-renders";
import { m9Location as loc } from "@/data/moscova-9-location";
import { isProductionEdition, localePath, numberLocale, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 9 · COMMERCIAL LEASING PAGE R1 (OWNER directive R1 + R1.1 + R1.2 axis 6 + R1.3 terms, 2026-12-02) — preview edition until
 * the OWNER GO. Built on the Moscova 20 system (Manrope, the lg-/pm- design tokens, the hero and section rhythm, the Technical Director
 * + Architect trust block, the sticky action) with its own commercial concept: the configurable ground floor (Block A · Block B ·
 * the whole floor), the interactive architectural plan, Business Fit by format, the public calculators. Order:
 * 01 hero · portals · 02 overview · 03 why · 04/05 choose the space + plan · two products · Block A's working rooms · 06 concepts ·
 * 07 Business Fit + objection answers · 08–11 location + area map · 12 architecture ·
 * 13 engineering · 14 for manufacturers · 17 terms · 18 calculators · trust · 20 FAQ · 21 final invitation. The three real
 * aerial photographs appear once each (hero, location, architecture) — no gallery that repeats the hero; the interior is shot once vacated.
 * Not shown until it exists: the 360° tour (16 — no package; never a fake one) and the Leasing Pack PDFs (19 — next step).
 */

const photo = (file: string, width: number, height: number) => ({ src: publicAsset(`/assets/leasing/moscova-9/photos/${file}.webp`), small: publicAsset(`/assets/leasing/moscova-9/photos/${file}-s.webp`), width, height });
const PHOTOS = {
  // OWNER «FINAL OWNER GO» §3 (03.12.2026): neutralised copies — the current tenants' signs and advertising faces replaced by neutral
  // surfaces of the same size (docs/moscova-9/tools/signage); the documentary derivatives stay in the folder, the originals are untouched
  front: photo("m9-front-neutral", 1600, 899),
  phone: photo("m9-front-phone-neutral", 1080, 1080),
  boulevard: photo("m9-boulevard-neutral", 1600, 600),
  angle: photo("m9-angle-neutral", 1600, 711),
};
const ALT = {
  front: { ro: "Moscova 9 din aer: clădirea cu un nivel pe prima linie a bulevardului Moscova, parcarea de-a lungul drumului", ru: "Moscova 9 с высоты: одноэтажное здание на первой линии бульвара Москова, парковка вдоль дороги", en: "Moscova 9 from the air: the single-storey building directly on Moscova Boulevard, parking along the road" },
  boulevard: { ro: "Bulevardul Moscova și clădirea Moscova 9 în contextul cartierului rezidențial", ru: "Бульвар Москова и здание Moscova 9 в окружении жилого района", en: "Moscova Boulevard and the Moscova 9 building in its residential setting" },
  angle: { ro: "Moscova 9: fațada spre bulevard, intrările și parcarea", ru: "Moscova 9: фасад на бульвар, входы и парковка", en: "Moscova 9: the boulevard frontage, the entrances and parking" },
} satisfies Record<string, Localized>;

function Img({ p, alt, locale, sizes, priority = false, className = "" }: { p: { src: string; small: string; width: number; height: number }; alt: Localized; locale: SiteLocale; sizes: string; priority?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={p.src} srcSet={`${p.small} 820w, ${p.src} ${p.width}w`} sizes={sizes} width={p.width} height={p.height} alt={alt[locale]} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
  );
}

function Head({ kicker, title, lead, id }: { kicker: string; title: string; lead?: string; id: string }) {
  return (
    <header className="lg-head lg-head--stack m9-head" data-reveal>
      <p className="pm-kicker">{kicker}</p>
      <h2 className="lg-head__title" id={id}><Bold text={title} /></h2>
      {lead ? <p className="lg-head__lead">{lead}</p> : null}
    </header>
  );
}

export function Moscova9LeasingPage({ locale, project }: { locale: SiteLocale; project: ProjectEntry }) {
  const c = m9Copy;
  const L = (x: Localized) => x[locale];
  const floor = spaceTotals("floor");
  const a = spaceTotals("a");
  const b = spaceTotals("b");
  const nf = new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const area = (v: number) => `${nf.format(v)}\u00a0m²`;
  const [figure, unit] = [nf.format(m9Explication.total), "m²"];
  const pageUrl = `https://www.megaparc.md${localePath(locale, `/projects/${project.slug}`)}/`;
  const { lat, lon } = m9Campaign.coordinates;
  const routeHref = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  const preview = !isProductionEdition;

  return (
    <PageShell locale={locale} experience mainClassName="lg-page lg-page--moscova-9 m9-page">
      <M9Provider mailto={contactLinks.email}>
        {/* 01 · HERO */}
        <section className="lg-hero m9-hero" aria-labelledby="m9-hero-title">
          <div className="xp-shell lg-hero__grid">
            <div className="lg-hero__text">
              <Link href={localePath(locale, "/leasing")} className="pp2-back lg-hero__back"><Icon name="left" /> {L(c.hero.back)}</Link>
              <p className="lg-hero__place lg-rise" style={{ "--d": 0 } as CSSProperties}>{L(c.hero.place)}</p>
              <h1 className="lg-hero__h1" id="m9-hero-title">
                <span className="lg-hero__name lg-rise" style={{ "--d": 1 } as CSSProperties}>{project.name}</span>
                <span className="lg-hero__title lg-rise" style={{ "--d": 2 } as CSSProperties}><Bold text={L(c.hero.title)} /></span>
              </h1>
              <div className="lg-hero__offer lg-rise" style={{ "--d": 3 } as CSSProperties}>
                <p className="lg-hero__area"><strong className="lg-hero__figure">{figure}</strong><span className="lg-hero__unit">{unit}</span></p>
                <p className="lg-hero__offered">{L(c.hero.offered)}</p>
                <p className="lg-hero__status is-soon"><i aria-hidden="true" />{L(c.hero.status)}</p>
              </div>
              <p className="lg-hero__support lg-rise" style={{ "--d": 4 } as CSSProperties}>{L(c.hero.support)}</p>
              <div className="lg-hero__actions lg-rise" style={{ "--d": 5 } as CSSProperties}>
                <a className="btn" href="#space"><span>{L(c.hero.choose)}</span><Icon /></a>
                <a className="pm-link" href="#final"><span>{L(c.hero.viewing)}</span><Icon /></a>
              </div>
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

        {/* decision navigation — the four ways into the page (the M20 architectural navigation, M9 content) */}
        <nav className="m9-portals" aria-label={L(c.portals.label)}>
          <div className="xp-shell m9-portals__grid">
            {c.portals.items.map((p) => (
              <a key={p.key} className="m9-portal" href={p.href}>
                <span className="m9-portal__no">{p.no}</span>
                <span className="m9-portal__label">{L(p.label).split("\n").map((t, i) => <span key={i}>{t}</span>)}</span>
                <span className="m9-portal__word">{L(p.word)}</span>
                <Icon />
              </a>
            ))}
          </div>
        </nav>

        {/* 02 · OVERVIEW */}
        <section className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-overview">
          <div className="xp-shell">
            <Head kicker={L(c.overview.kicker)} title={L(c.overview.title)} id="m9-overview" />
            <div className="m9-cards">
              {[c.overview.floor, c.overview.building, c.overview.date].map((card, i) => (
                <article key={i} className="m9-card" data-reveal>
                  <p className="m9-card__k">{L(card.label)}</p>
                  <p className="m9-card__v">{L(card.value)}</p>
                  <p className="m9-card__t">{L(card.note).replace("{total}", area(m9Explication.total)).replace("{trading}", area(m9Explication.trading)).replace("{offer}", area(floor.total))}</p>
                </article>
              ))}
            </div>
            <p className="m9-note m9-note--wide">{L(c.overview.excluded)}</p>
          </div>
        </section>

        {/* 03 · WHY */}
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

        {/* 04 + 05 · CHOOSE THE SPACE + PLAN */}
        <section id="space" className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-space">
          <div className="xp-shell">
            <Head kicker={L(c.space.kicker)} title={L(c.space.title)} lead={L(c.space.lead)} id="m9-space" />
            <M9SpaceSection locale={locale} />
          </div>
        </section>

        {/* TWO PRODUCTS — the economic difference between the blocks (OWNER R2 §2) */}
        <section id="products" className="m9-products" aria-labelledby="m9-products-t">
          <div className="xp-shell">
            <header className="lg-head lg-head--stack m9-head" data-reveal>
              <p className="pm-kicker">{L(c.products.kicker)}</p>
              <h2 className="lg-head__title" id="m9-products-t"><Bold text={L(c.products.title)} /></h2>
              <p className="lg-head__lead">{L(c.products.lead)}</p>
            </header>
            <div className="m9-products__grid">
              {(["a", "b"] as const).map((k) => {
                const t = spaceTotals(k);
                const pc = k === "a" ? c.products.a : c.products.b;
                return (
                  <article key={k} className={`m9-product is-${k}`} data-reveal>
                    <p className="m9-product__k">{L(m9Spaces[k].label)}</p>
                    <h3 className="m9-product__n">{L(m9Spaces[k].product)}</h3>
                    <dl className="m9-product__kpi">
                      <div><dt>{L(c.products.total)}</dt><dd>{area(t.total)}</dd></div>
                      <div><dt>{L(c.products.sales)}</dt><dd>{new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format((t.trading / t.total) * 100)}&nbsp;%</dd></div>
                      <div><dt>{L(c.products.rooms)}</dt><dd>{area(t.support)}</dd></div>
                    </dl>
                    <p className="m9-product__bar" aria-hidden="true"><i style={{ width: `${(t.trading / t.total) * 100}%` }} /></p>
                    <dl className="m9-product__rows">
                      <div><dt>{L(c.products.best)}</dt><dd>{L(pc.best)}</dd></div>
                      <div><dt>{L(c.products.plus)}</dt><dd>{L(pc.plus)}</dd></div>
                      <div><dt>{L(c.products.check)}</dt><dd>{L(pc.check)}</dd></div>
                    </dl>
                    <M9CompareButton space={k} label={L(c.products.compare)} />
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Block A's working rooms read by five formats */}
        <section className="lg-sec lg-sec--warm m9-sec" aria-labelledby="m9-boh">
          <div className="xp-shell">
            <Head kicker={L(c.boh.kicker)} title={L(c.boh.title)} lead={L(c.boh.lead)} id="m9-boh" />
            <div className="m9-scroll">
              <table className="m9-boh">
                <thead><tr><th scope="col">{L(c.boh.room)}</th>{m9BohFormats.map((k) => <th key={k} scope="col">{L(m9BohFormatLabel[k])}</th>)}</tr></thead>
                <tbody>
                  {m9BackOfHouse.map((r) => (
                    <tr key={r.rooms}>
                      <th scope="row"><b>{L(r.name)}</b><span>№ {r.rooms} · {area(r.area)}</span></th>
                      {m9BohFormats.map((k) => <td key={k}>{L(r.use[k])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="m9-note m9-note--wide">{L(c.boh.note)}</p>
          </div>
        </section>

        {/* 06 · CONCEPTS */}
        <section className="lg-sec lg-sec--paper m9-sec" aria-labelledby="m9-concepts">
          <div className="xp-shell">
            <Head kicker={L(c.concepts.kicker)} title={L(c.concepts.title)} lead={L(c.concepts.lead)} id="m9-concepts" />
            <div className="m9-concepts">
              {([[c.concepts.c1, "supermarket", "a"], [c.concepts.c2, "medical", "a"]] as const).map(([k, seg, sp], i) => (
                <article key={i} className="m9-concept" data-reveal>
                  <h3 className="m9-concept__n">{L(k.name)}</h3>
                  <dl>
                    <div><dt>{L(m9Spaces.a.label)} · {area(a.total)}</dt><dd>{L(k.a)}</dd></div>
                    <div><dt>{L(m9Spaces.b.label)} · {area(b.total)}</dt><dd>{L(k.b)}</dd></div>
                  </dl>
                  <p className="m9-concept__why">{L(k.why)}</p>
                  <M9ConceptButton locale={locale} segment={seg} space={sp} label={L(c.concepts.show)} />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3D TEST-FIT — conceptual renders on the drawing geometry (shown only when delivered) */}
        {m9Renders.length ? (
          <section id="renders" className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-renders">
            <div className="xp-shell">
              <Head kicker={L(c.renders.kicker)} title={L(c.renders.title)} lead={L(c.renders.lead)} id="m9-renders" />
              <div className="m9-renders">
                {m9Renders.map((r) => (
                  <figure key={r.file} className="m9-render" data-reveal>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={publicAsset(`/assets/leasing/moscova-9/3d/${r.file}.webp`)} alt={L(r.caption)} width={1600} height={1000} loading="lazy" decoding="async" />
                    <figcaption className="m9-cap">{L(r.caption)}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* 07 · BUSINESS FIT */}
        <section id="fit" className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-fit">
          <div className="xp-shell">
            <Head kicker={L(c.fit.kicker)} title={L(c.fit.title)} lead={L(c.fit.lead)} id="m9-fit" />
            <M9FitSection locale={locale} />
          </div>
        </section>

        {/* 08–11 · LOCATION */}
        <section id="location" className="lg-sec lg-sec--warm m9-sec" aria-labelledby="m9-location">
          <div className="xp-shell">
            <Head kicker={L(c.location.kicker)} title={L(c.location.title)} lead={L(c.location.lead)} id="m9-location" />
            <figure className="m9-aerial" data-reveal>
              <span className="m9-aerial__img"><Img p={PHOTOS.boulevard} alt={ALT.boulevard} locale={locale} sizes="(min-width: 1200px) 1140px, 100vw" /></span>
              <svg className="m9-aerial__svg" viewBox="0 0 1600 600" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
                <path className="m9-aerial__outline" d="M472 256 L1226 250 L1222 362 L470 368 Z" />
                <g transform="translate(505 372)"><circle r="16" /><text dy="6">A</text></g>
                <g transform="translate(1150 352)"><circle r="16" /><text dy="6">B</text></g>
              </svg>
              <figcaption className="m9-cap">{L(c.location.aerialCaption)}</figcaption>
            </figure>
            <div className="m9-loc">
              <div>
                <h3 className="m9-fit__k">{L(c.location.facts)}</h3>
                <ul className="m9-list">
                  <li>{L({ ro: "Prima linie a bulevardului Moscova, sectorul Rîșcani.", ru: "Первая линия бульвара Москова, сектор Рышкань.", en: "Directly on Moscova Boulevard, Rîșcani district." })}</li>
                  <li>{L({ ro: "Cartier rezidențial dens — blocuri de locuit chiar în spatele clădirii.", ru: "Плотный жилой район — жилые дома прямо за зданием.", en: "A dense residential district — apartment blocks directly behind the building." })}</li>
                  <li>{L({ ro: "Parcare de-a lungul bulevardului.", ru: "Парковка вдоль бульвара.", en: "Parking along the boulevard." })}</li>
                  <li>{L({ ro: "Intrarea pentru clienți a Blocului A — dinspre bulevard; intrarea Blocului B (tamburul nr. 2, proiectul din 2020) se verifică la fața locului; logistică din curte.", ru: "Вход для покупателей блока A\u00a0— с\u00a0бульвара; вход блока B (тамбур №\u00a02, проект 2020\u00a0г.) проверяется на\u00a0месте; логистика со двора.", en: "Block A's customer entrance is from the boulevard; Block B's entrance (vestibule no. 2, 2020 design) is verified on site; logistics from the yard." })}</li>
                </ul>
              </div>
              <div className="m9-loc__actions">
                <a className="btn" href={routeHref} target="_blank" rel="noopener noreferrer" data-m9-event="route"><span>{L(c.location.route)}</span><Icon /></a>
                <a className="pm-link" href={mapHref} target="_blank" rel="noopener noreferrer" data-m9-event="map"><span>{L(c.location.open)}</span><Icon /></a>
                <p className="m9-addr">{L(m9Campaign.address)}</p>
              </div>
            </div>
            {/* 10 · traffic & accessibility — verified routes and modelled walking distances only */}
            <dl className="m9-transport">
              <div><dt>{L({ ro: "Transport public", ru: "Общественный транспорт", en: "Public transport" })}</dt><dd>≈&nbsp;{loc.stop.walkM}&nbsp;m <small>{L(loc.copy.stop)}</small><small>≈&nbsp;{loc.stop.oppositeM}&nbsp;m — {L(loc.copy.opposite)}</small></dd></div>
              <div><dt>{L(loc.copy.routes)}</dt><dd>{L(loc.copy.trolleybus)} {loc.stop.routes.trolleybus.join(", ")} <small>{L(loc.copy.bus)} {loc.stop.routes.bus.join(", ")}</small></dd></div>
              <div><dt>{L({ ro: "Treceri", ru: "Переходы", en: "Crossings" })}</dt><dd>≈&nbsp;{loc.crossingM}&nbsp;m <small>{L(loc.copy.crossing)}</small></dd></div>
            </dl>
            <p className="m9-note m9-note--wide">{L(loc.copy.distanceNote)}</p>
            {/* 09 · catchment */}
            <h3 className="m9-fit__k">{L(loc.copy.catchment)}</h3>
            <dl className="m9-transport m9-transport--catch">
              {loc.catchment.map((z) => (
                <div key={z.min}><dt>{L(loc.copy.minutes).replace("{n}", String(z.min))}</dt><dd>{L(loc.copy.reach).replace("{m}", new Intl.NumberFormat(numberLocale(locale)).format(z.reachM))}<small>≈&nbsp;{new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2 }).format(z.km2)}&nbsp;km²</small></dd></div>
              ))}
            </dl>
            <p className="m9-note m9-note--wide">{L(loc.copy.catchmentNote)}</p>
            <M9Map locale={locale} />
            {/* 11 · commercial ecosystem */}
            <h3 className="m9-fit__k">{L(loc.copy.ecosystem)}</h3>
            <table className="m9-eco">
              <thead><tr><th scope="col">{L(loc.copy.category)}</th><th scope="col">≤&nbsp;400&nbsp;m</th><th scope="col">≤&nbsp;800&nbsp;m</th></tr></thead>
              <tbody>{loc.ecosystem.map((e) => <tr key={e.key}><th scope="row">{L(e.label)}</th><td>{e.r400}</td><td>{e.r800}</td></tr>)}</tbody>
            </table>
            <p className="m9-note m9-note--wide">{L(loc.copy.ecosystemNote)} {L(c.location.field)}</p>
          </div>
        </section>

        {/* 12 · ARCHITECTURE & IDENTITY */}
        <section className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-arch">
          <div className="xp-shell">
            <Head kicker={L(c.architecture.kicker)} title={L(c.architecture.title)} lead={L(c.architecture.lead)} id="m9-arch" />
            <figure className="m9-photo m9-photo--wide" data-reveal>
              <Img p={PHOTOS.angle} alt={ALT.angle} locale={locale} sizes="(min-width: 1200px) 1140px, 100vw" />
              <figcaption className="m9-cap">{L(c.gallery.note)}</figcaption>
            </figure>
          </div>
        </section>

        {/* 13 · ENGINEERING */}
        <section className="lg-sec lg-sec--stone m9-sec" aria-labelledby="m9-eng">
          <div className="xp-shell">
            <Head kicker={L(c.engineering.kicker)} title={L(c.engineering.title)} id="m9-eng" />
            <dl className="m9-spec">
              {c.engineering.rows.map((row, i) => (
                <div key={i} className={row.ok ? "is-ok" : "is-check"}>
                  <dt>{L(row.label)}</dt>
                  <dd>{L(row.value)}</dd>
                  <span className="m9-spec__s">{row.ok ? L(c.engineering.confirmed) : L(c.engineering.checking)}</span>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 14 · FOR MANUFACTURERS & BRANDS */}
        <section className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-producer">
          <div className="xp-shell">
            <Head kicker={L(c.producer.kicker)} title={L(c.producer.title)} id="m9-producer" />
            <ul className="m9-points">{c.producer.points.map((p, i) => <li key={i}><span>{String(i + 1).padStart(2, "0")}</span>{L(p)}</li>)}</ul>
            <p className="m9-producer__ex">{L(c.producer.example).replace("{b}", area(b.trading))}</p>
            <p className="m9-note">{L(c.producer.balance)} {L(c.producer.role)}</p>
          </div>
        </section>

        {/* 17 · LEASING TERMS */}
        <section id="terms" className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-terms">
          <div className="xp-shell">
            <Head kicker={L(c.terms.kicker)} title={L(c.terms.title)} lead={L(c.terms.rates)} id="m9-terms" />
            <dl className="m9-terms">
              {c.terms.rows.map((row, i) => <div key={i}><dt>{L(row.label)}</dt><dd>{L(row.value)}</dd></div>)}
            </dl>
          </div>
        </section>

        {/* 19 · LEASING PACK — the property and each block, RO / RU / EN */}
        <section id="pack" className="lg-sec lg-sec--paper m9-sec" aria-labelledby="m9-pack">
          <div className="xp-shell">
            <Head kicker={L(c.pack.kicker)} title={L(c.pack.title)} lead={L(c.pack.lead)} id="m9-pack" />
            <div className="m9-packs">
              {m9Pack.editions.map((e) => (
                <article key={e.key} className="m9-pack" data-reveal>
                  <p className="m9-card__k">{L(c.pack.editions[e.key])}</p>
                  <p className="m9-pack__t">{e.key === "floor" ? L(c.hero.offered) : L(m9Spaces[e.key].product)}</p>
                  <p className="m9-pack__links">
                    {(["ro", "ru", "en"] as const).map((lang) => <a key={lang} href={publicAsset(m9Pack.file(e.suffix, lang))} download data-m9-event="pack">{lang.toUpperCase()}</a>)}
                  </p>
                  <p className="m9-note">{L(c.pack.meta)} · {m9Pack.code}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 18 · CALCULATORS */}
        <section id="calculators" className="lg-sec lg-sec--warm m9-sec" aria-labelledby="m9-calc">
          <div className="xp-shell">
            <Head kicker={L(c.calc.kicker)} title={L(c.calc.title)} lead={L(c.calc.lead)} id="m9-calc" />
            <M9CalcSection locale={locale} />
          </div>
        </section>

        {/* Technical Director + Architect · e-Cadastru (the same component on every property) */}
        <R3Trust slug={project.slug} locale={locale} tone="stone" verify />

        {/* 20 · FAQ */}
        <section id="faq" className="lg-sec lg-sec--white m9-sec" aria-labelledby="m9-faq">
          <div className="xp-shell">
            <Head kicker={L(c.faq.kicker)} title={L(c.faq.title)} id="m9-faq" />
            <div className="m9-faq">
              {c.faq.items.map((it, i) => (
                <details key={i}>
                  <summary>{L(it.q)}</summary>
                  <p>{L(it.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 21 · FINAL INVITATION */}
        <section id="final" className="lg-sec lg-sec--stone m9-sec m9-final" aria-labelledby="m9-final">
          <div className="xp-shell">
            <Head kicker={L(c.final.kicker)} title={L(c.final.title)} lead={L(c.final.lead)} id="m9-final" />
            <M9FinalActions locale={locale} pageUrl={pageUrl} />
            <p className="m9-contacts">
              <a href={contactLinks.mobile}>{company.mobile.value[locale]}</a>
              <a href={contactLinks.landline}>{company.landline.value[locale]}</a>
              <a href={contactLinks.email}>{company.email.value[locale]}</a>
            </p>
            <p className="m9-note">{L(c.final.mailNote)}</p>
          </div>
        </section>

        <StickyCta name={project.name} meta={`${area(floor.total)} · ${L(c.hero.statusShort)}`} label={L(c.hero.viewing)} href="#final" />
      </M9Provider>
    </PageShell>
  );
}
