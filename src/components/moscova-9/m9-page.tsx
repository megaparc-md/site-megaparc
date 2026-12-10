import { M9CalcSection, M9CompareButton, M9ConceptButton, M9FinalActions, M9FitSection, M9FormatButton, M9Provider, M9SpaceButton, M9SpaceSection, M9StickyVisit, M9TermsAction, Bold } from "@/components/moscova-9/m9-interactive";
import { M9Icon, M9ShareGrid } from "@/components/moscova-9/m9-icons";
import { M9Map } from "@/components/moscova-9/m9-map";
import { m9BackOfHouse, m9BohFormatLabel, m9BohFormats } from "@/data/moscova-9-objections";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { ALT, Head, Img, M9Hero, M9Why, PHOTOS } from "@/components/moscova-9/m9-blocks";
import { plannerFor } from "@/components/visit-planner/href";
import { PageShell } from "@/components/page-shell";
import { R3Trust } from "@/components/r3";
import { Icon } from "@/components/ui";
import type { ProjectEntry } from "@/content/source";
import { company, contactLinks } from "@/data/demo-content";
import { m9Campaign, m9Explication, m9Pack, m9Spaces, segmentByKey, spaceTotals } from "@/data/moscova-9-leasing";
import { m9Renders } from "@/data/moscova-9-renders";
import { m9Location as loc } from "@/data/moscova-9-location";
import { localePath, numberLocale, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 9 · COMMERCIAL LEASING PAGE R1 (OWNER directive R1 + R1.1 + R1.2 axis 6 + R1.3 terms, 2026-12-02) — preview edition until
 * the OWNER GO. Built on the Moscova 20 system (Manrope, the lg-/pm- design tokens, the hero and section rhythm, the Technical Director
 * + Architect trust block, the sticky action) with its own commercial concept: the configurable ground floor (Block A · Block B ·
 * the whole floor), the interactive architectural plan, Business Fit by format, the public calculators. Order:
 * 01 hero · portals · 02 overview · 03 why · 04/05 choose the space + plan · two products · Block A's working rooms · 06 concepts ·
 * 07 Business Fit + objection answers · 08–11 location + area map · 12 architecture ·
 * 13 engineering · 14 for manufacturers · 17 terms · 18 calculators · trust · 20 FAQ · 21 final invitation. The three real
 * aerial photographs appear once each (hero, location, architecture) — no gallery that repeats the hero; the interior is shown at an arranged viewing.
 * OWNER «MOSCOVA 9 · EVERGREEN» (2026-12-04): nothing on the page is built on the vacancy date — the status and the date stay in the record M9-01.
 * Not shown until it exists: the 360° tour (16 — no package; never a fake one) and the Leasing Pack PDFs (19 — next step).
 */


/** `copy` — only the Desk preview passes one (the employee’s draft laid over the copy); the site always renders the published copy */
export function Moscova9LeasingPage({ locale, project, copy = m9Copy }: { locale: SiteLocale; project: ProjectEntry; copy?: typeof m9Copy }) {
  const c = copy;
  const L = (x: Localized) => x[locale];
  const floor = spaceTotals("floor");
  const a = spaceTotals("a");
  const b = spaceTotals("b");
  const nf = new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf1 = new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const area = (v: number) => `${nf.format(v)}\u00a0m²`;
  const pageUrl = `https://www.megaparc.md${localePath(locale, `/projects/${project.slug}`)}/`;
  const { lat, lon } = m9Campaign.coordinates;
  const routeHref = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;

  return (
    <PageShell locale={locale} experience mainClassName="lg-page lg-page--moscova-9 m9-page">
      <M9Provider mailto={contactLinks.email}>
        {/* 01 · HERO */}
        <M9Hero locale={locale} project={project} c={c} />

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
        <M9Why locale={locale} c={c} />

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
            {/* R4 (OWNER «R4 PREMIUM VISUAL REFINEMENT» §3–§4): one structure for both cards — identity · the area as the card's main
                figure · the sales-floor share drawn as a floor plate · facts on hairlines (no vertical dividers) · «who it suits» as
                format categories that open Business Fit · the advantage and the check · the actions. Two products, neither ranked. */}
            <div className="m9-products__grid">
              {(["a", "b"] as const).map((k) => {
                const t = spaceTotals(k);
                const pc = k === "a" ? c.products.a : c.products.b;
                const sp = m9Spaces[k];
                return (
                  <article key={k} className={`m9-product is-${k}`} data-reveal aria-labelledby={`m9-product-${k}`}>
                    <header className="m9-product__head">
                      <p className="m9-product__k"><span className="m9-product__mark" aria-hidden="true">{k.toUpperCase()}</span>{L(sp.label)}</p>
                      <h3 className="m9-product__n" id={`m9-product-${k}`}>{L(sp.product)}</h3>
                    </header>
                    <div className="m9-product__hero">
                      <div className="m9-product__area">
                        <p className="m9-product__lbl">{L(c.products.total)}</p>
                        <p className="m9-product__fig"><b>{nf.format(t.total)}</b><span>m²</span></p>
                        <p className="m9-flag m9-flag--dark">{L(c.provisional)}</p>
                      </div>
                      <div className="m9-product__share">
                        <p className="m9-product__lbl">{L(c.products.sales)}</p>
                        <p className="m9-product__pct"><b>{nf1.format((t.trading / t.total) * 100)}</b><span>%</span></p>
                        <M9ShareGrid share={t.trading / t.total} tone={k} />
                        <p className="m9-product__key"><span><i className="is-on" aria-hidden="true" />{L(c.products.sales)}</span><span><i aria-hidden="true" />{L(c.products.rooms)}</span></p>
                      </div>
                    </div>
                    <dl className="m9-product__facts">
                      <div><dt>{L(c.space.trading)}</dt><dd>{area(t.trading)}</dd></div>
                      <div><dt>{L(c.products.rooms)}</dt><dd>{area(t.support)}</dd></div>
                      <div><dt>{L(c.space.frontage)}</dt><dd>≈&nbsp;{nf1.format(sp.frontage)}&nbsp;m</dd></div>
                    </dl>
                    <div className="m9-product__who">
                      <h4 className="m9-product__lbl">{L(c.products.best)}</h4>
                      <ul className="m9-who">
                        {sp.formats.map((f) => {
                          const s = segmentByKey(f);
                          return s ? <li key={f}><M9FormatButton segment={f} space={k} name={L(s.name)} line={L(s.line)} /></li> : null;
                        })}
                      </ul>
                    </div>
                    <dl className="m9-product__rows">
                      <div className="is-plus"><dt><M9Icon name="check" />{L(c.products.plus)}</dt><dd>{L(pc.plus)}</dd></div>
                      <div className="is-check"><dt><M9Icon name="search" />{L(c.products.check)}</dt><dd>{L(pc.check)}</dd></div>
                    </dl>
                    <div className="m9-product__actions">
                      <M9SpaceButton space={k} label={L(c.concepts.show)} className={k === "a" ? "btn btn--light" : "btn"} describedBy={`m9-product-${k}`} />
                      <M9CompareButton space={k} label={L(c.products.compare)} describedBy={`m9-product-${k}`} light={k === "a"} />
                    </div>
                  </article>
                );
              })}
            </div>
            {/* the third commercial scenario — the whole floor for one concept (OWNER R4 §4: kept beside the two blocks) */}
            <article className="m9-floorband" data-reveal aria-labelledby="m9-product-floor">
              <span className="m9-floorband__rule" aria-hidden="true"><i style={{ flexGrow: m9Spaces.a.frontage }} /><i style={{ flexGrow: m9Spaces.b.frontage }} /></span>
              <div className="m9-floorband__id">
                <p className="m9-product__k"><span className="m9-product__mark is-wide" aria-hidden="true">A+B</span>{L(m9Spaces.floor.label)}</p>
                <h3 className="m9-product__n" id="m9-product-floor">{L(m9Spaces.floor.product)}</h3>
                <p className="m9-floorband__lead">{L(m9Spaces.floor.lead)}</p>
              </div>
              <div className="m9-floorband__fig">
                <div>
                  <p className="m9-product__lbl">{L(c.products.total)}</p>
                  <p className="m9-product__fig"><b>{nf.format(floor.total)}</b><span>m²</span></p>
                </div>
                <div>
                  <p className="m9-product__lbl">{L(c.products.sales)}</p>
                  <p className="m9-product__pct"><b>{nf1.format((floor.trading / floor.total) * 100)}</b><span>%</span></p>
                  <M9ShareGrid share={floor.trading / floor.total} tone="floor" />
                </div>
              </div>
              <div className="m9-floorband__who">
                <h4 className="m9-product__lbl">{L(c.products.best)}</h4>
                <ul className="m9-who m9-who--compact">
                  {m9Spaces.floor.formats.map((f) => {
                    const s = segmentByKey(f);
                    return s ? <li key={f}><M9FormatButton segment={f} space="floor" name={L(s.name)} line={L(s.line)} /></li> : null;
                  })}
                </ul>
                <div className="m9-product__actions">
                  <M9SpaceButton space="floor" label={L(c.concepts.show)} className="btn btn--light" describedBy="m9-product-floor" />
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Block A's working rooms read by five formats */}
        <section className="lg-sec lg-sec--warm m9-sec" aria-labelledby="m9-boh">
          <div className="xp-shell">
            <Head kicker={L(c.boh.kicker)} title={L(c.boh.title)} lead={L(c.boh.lead)} id="m9-boh" />
            {/* R6: one card per room group — the area leads, the five formats read the same room on hairline rows */}
            <div className="m9-rooms-grid">
              {m9BackOfHouse.map((r, i) => (
                <article key={r.rooms} className={`m9-roomcard${i === 0 ? " is-lead" : ""}`} data-reveal>
                  <p className="m9-roomcard__no">№ {r.rooms}</p>
                  <h3 className="m9-roomcard__n">{L(r.name)}</h3>
                  <p className="m9-roomcard__fig"><b>{nf.format(r.area)}</b> <span>m²</span></p>
                  <dl className="m9-roomcard__uses">
                    {m9BohFormats.map((k) => <div key={k}><dt>{L(m9BohFormatLabel[k])}</dt><dd>{L(r.use[k])}</dd></div>)}
                  </dl>
                </article>
              ))}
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
                  <figure key={r.file} className={`m9-render${r.block === "both" ? " is-wide" : ""}`} data-reveal>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={publicAsset(`/assets/leasing/moscova-9/3d/${r.file}.webp`)} alt={L(r.caption)} width={1600} height={1000} loading="lazy" decoding="async" />
                    <figcaption className="m9-cap">{L(r.caption)}{r.hatched ? ` ${L(c.plan.hatchNote)}` : ""}</figcaption>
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
                <p className="m9-addr"><M9Icon name="pin" size={18} />{L(m9Campaign.address)}</p>
                <a className="btn" href={routeHref} target="_blank" rel="noopener noreferrer" data-m9-event="route"><span>{L(c.location.route)}</span><Icon name="up-right" /></a>
                <a className="pm-link" href={mapHref} target="_blank" rel="noopener noreferrer" data-m9-event="map"><span>{L(c.location.open)}</span><Icon name="up-right" /></a>
              </div>
            </div>
            {/* 10 · traffic & accessibility — verified routes and modelled walking distances only */}
            <div className="m9-move">
              <article className="m9-move__card is-lead">
                <p className="m9-move__k">{L({ ro: "Transport public", ru: "Общественный транспорт", en: "Public transport" })}</p>
                <p className="m9-move__fig"><b>≈&nbsp;{loc.stop.walkM}</b> <span>m</span></p>
                <p className="m9-move__t">{L(loc.copy.stop)}</p>
                <p className="m9-move__s">≈&nbsp;{loc.stop.oppositeM}&nbsp;m — {L(loc.copy.opposite)}</p>
              </article>
              <article className="m9-move__card">
                <p className="m9-move__k">{L(loc.copy.routes)}</p>
                <p className="m9-move__fig"><b>{loc.stop.routes.trolleybus.length + loc.stop.routes.bus.length}</b></p>
                <p className="m9-move__t">{L(loc.copy.trolleybus)} {loc.stop.routes.trolleybus.join(", ")}</p>
                <p className="m9-move__s">{L(loc.copy.bus)} {loc.stop.routes.bus.join(", ")}</p>
              </article>
              <article className="m9-move__card">
                <p className="m9-move__k">{L({ ro: "Treceri", ru: "Переходы", en: "Crossings" })}</p>
                <p className="m9-move__fig"><b>≈&nbsp;{loc.crossingM}</b> <span>m</span></p>
                <p className="m9-move__t">{L(loc.copy.crossing)}</p>
              </article>
            </div>
            <p className="m9-note m9-note--wide">{L(loc.copy.distanceNote)}</p>
            {/* 09 · catchment */}
            <h3 className="m9-fit__k">{L(loc.copy.catchment)}</h3>
            <div className="m9-catch">
              {loc.catchment.map((z) => (
                <div key={z.min} className="m9-catch__z">
                  <p className="m9-catch__min"><b>{z.min}</b> <span>{L(loc.copy.minutes).replace("{n}", "").trim()}</span></p>
                  <p className="m9-catch__t">{L(loc.copy.reach).replace("{m}", new Intl.NumberFormat(numberLocale(locale)).format(z.reachM))}</p>
                  <p className="m9-catch__s">≈&nbsp;{new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2 }).format(z.km2)}&nbsp;km²</p>
                </div>
              ))}
            </div>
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
            {(["ok", "check"] as const).map((g) => (
              <div key={g} className={`m9-eng is-${g}`}>
                <p className="m9-eng__k"><i aria-hidden="true" />{L(c.engineering.groups[g])}</p>
                <div className="m9-eng__grid">
                  {c.engineering.cards.filter((card) => card.ok === (g === "ok")).map((card, i) => (
                    <article key={i} className={`m9-eng__card${g === "ok" && i === 1 ? " is-lead" : ""}`} data-reveal>
                      <h3 className="m9-eng__label">{L(card.label)}</h3>
                      <p className="m9-eng__value">{L(card.value)}</p>
                      <p className="m9-eng__text">{L(card.text)}</p>
                    </article>
                  ))}
                </div>
              </div>
            ))}
            <p className="m9-band m9-eng__band">{L(c.engineering.note)}</p>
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
            {/* R6: the same terms as the rows, composed — the rent on request leads (Dark Grey), the tax and the networks fee as figures,
                the lease term as its own card (the Moscova 20 «Коммерческие условия» reference); no figure that is not in the terms */}
            <div className="m9-ct">
              <article className="m9-ct__card is-rate">
                <h3 className="m9-ct__label">{L(c.terms.cards.rate.label)}</h3>
                <p className="m9-ct__fig is-text"><b>{L(c.terms.cards.rate.figure)}</b></p>
                <p className="m9-ct__text"><Bold text={L(c.terms.cards.rate.text)} /></p>
              </article>
              <article className="m9-ct__card is-tax">
                <h3 className="m9-ct__label">{L(c.terms.cards.tax.label)}</h3>
                <p className="m9-ct__fig"><b>{L(c.terms.cards.tax.figure)}</b><span>{L(c.terms.cards.tax.unit)}</span></p>
                <p className="m9-ct__text"><Bold text={L(c.terms.cards.tax.text)} /></p>
              </article>
              <article className="m9-ct__card is-fee">
                <h3 className="m9-ct__label">{L(c.terms.cards.fee.label)}</h3>
                <p className="m9-ct__fig"><b>{L(c.terms.cards.fee.figure)}</b><span>{L(c.terms.cards.fee.unit)}</span></p>
                <p className="m9-ct__text"><Bold text={L(c.terms.cards.fee.text)} /></p>
              </article>
              <article className="m9-ct__card is-term">
                <div className="m9-ct__main">
                  <h3 className="m9-ct__label">{L(c.terms.cards.term.label)}</h3>
                  <p className="m9-ct__fig"><b>{L(c.terms.cards.term.figure)}</b><span>{L(c.terms.cards.term.unit)}</span></p>
                  <p className="m9-ct__text">{L(c.terms.cards.term.text)}</p>
                </div>
                <div className="m9-ct__long">
                  <p className="m9-ct__longfig">{L(c.terms.cards.term.longFigure)}</p>
                  <p className="m9-ct__text">{L(c.terms.cards.term.long)}</p>
                </div>
              </article>
              <article className="m9-ct__card is-utilities">
                <h3 className="m9-ct__label">{L(c.terms.cards.utilities.label)}</h3>
                <p className="m9-ct__fig is-text"><b>{L(c.terms.cards.utilities.figure)}</b></p>
                <p className="m9-ct__text">{L(c.terms.cards.utilities.text)}</p>
              </article>
            </div>
            <dl className="m9-ct__rows">
              <div><dt>{L(c.terms.cards.index.label)}</dt><dd>{L(c.terms.cards.index.text)}</dd></div>
              <div><dt>{L(c.terms.cards.fitout.label)}</dt><dd>{L(c.terms.cards.fitout.text)}</dd></div>
            </dl>
            <M9TermsAction locale={locale} />
          </div>
        </section>

        {/* 19 · LEASING PACK — the property and each block, RO / RU / EN */}
        <section id="pack" className="lg-sec lg-sec--paper m9-sec" aria-labelledby="m9-pack">
          <div className="xp-shell">
            <Head kicker={L(c.pack.kicker)} title={L(c.pack.title)} lead={L(c.pack.lead)} id="m9-pack" />
            <div className="m9-packs">
              {m9Pack.editions.map((e) => (
                <article key={e.key} className={`m9-pack is-${e.key}`} data-reveal>
                  <p className="m9-pack__k"><span className="m9-product__mark" aria-hidden="true">{e.key === "floor" ? "A+B" : e.key.toUpperCase()}</span>{L(c.pack.editions[e.key])}</p>
                  <p className="m9-pack__t">{L(m9Spaces[e.key].product)}</p>
                  <p className="m9-pack__fig"><b>{nf.format(spaceTotals(e.key).total)}</b> <span>m²</span></p>
                  <p className="m9-pack__meta"><span>PDF</span><span>{L(c.pack.meta).replace(/^PDF · /, "")}</span><span>{m9Pack.code}</span></p>
                  <p className="m9-pack__links">
                    {([locale, ...(["ro", "ru", "en"] as const).filter((x) => x !== locale)] as const).map((lang, i) => (
                      <a key={lang} className={i === 0 ? "is-main" : undefined} href={publicAsset(m9Pack.file(e.suffix, lang))} download hrefLang={lang} data-m9-event="pack">
                        <M9Icon name="download" /><span>{lang.toUpperCase()}</span>
                      </a>
                    ))}
                  </p>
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
          <div className="xp-shell m9-final__grid">
            <Head kicker={L(c.final.kicker)} title={L(c.final.title)} lead={L(c.final.lead)} id="m9-final" />
            <div className="m9-final__panel" data-reveal>
            <M9FinalActions locale={locale} pageUrl={pageUrl} />
            <p className="m9-contacts">
              <a href={contactLinks.mobile}><M9Icon name="phone" />{company.mobile.value[locale]}</a>
              <a href={contactLinks.landline}><M9Icon name="phone" />{company.landline.value[locale]}</a>
              <a href={contactLinks.email}><M9Icon name="mail" />{company.email.value[locale]}</a>
            </p>
            <p className="m9-note">{L(plannerFor("moscova-9") ? c.final.plannerNote : c.final.mailNote)}</p>
            </div>
          </div>
        </section>

        <M9StickyVisit locale={locale} name={project.name} meta={`${area(floor.total)} · ${L(c.hero.statusShort)}`} fallback={L(c.hero.viewing)} />
      </M9Provider>
    </PageShell>
  );
}
