import type { ReactNode } from "react";
import { Accent } from "@/components/accent";
import { DocFonts, DocKicker, DocLogo } from "@/components/documents/doc-kit";
import { templateOffer } from "@/components/leasing-experience/offer";
import { MapSvg } from "@/components/leasing-experience/transport-map";
import { SiteMap } from "@/components/site-map";
import { GeneratedDate, PreparedDate } from "@/components/leasing-toolkit/generated-date";
import { UtilityIcon } from "@/components/utility-icons";
import { formatAreaExact, getProject, getSpace } from "@/content/source";
import { company, contactLinks } from "@/data/demo-content";
import { publishable } from "@/data/leasing-experience-model";
import { moscova20Experience as x } from "@/data/leasing-experience-moscova-20";
import { commercialCopy as c, euro, individualOfferHref, m20Commercial, perMonth, rateParts, rentCalculation } from "@/data/moscova-20-commercial";
import { offerAddress, offerCopy as o } from "@/data/moscova-20-offer";
import { offerBrand as b } from "@/data/moscova-20-offer-brand";
import { offerR41 as v } from "@/data/moscova-20-offer-r41";
import { m20Toolkit, toolkitCopy } from "@/data/moscova-20-toolkit";
import { moscova20Transport } from "@/data/moscova-20-transport";
import { cadastreNumbers, eCadastruPortal, premisesCadastre } from "@/data/property-trust";
import { toolVisible } from "@/data/tenant-intelligence";
import { localePath, publicAsset, type SiteLocale } from "@/lib/site-data";
import "@/app/offer-brand.css";

/**
 * MOSCOVA 20 · COMMERCIAL LEASING PROPOSAL — BRAND EDITION B2: the A4 LANDSCAPE source of the one public commercial PDF of each language
 * (OWNER «AUTONOMOUS WEEKEND MANDATE · COMMERCIAL BRAND PACK 2026», 2026-11-20; OWNER CORRECTION «Commercial Documents & Corporate Colour
 * Integration», 2026-11-23). The content of R4.1 — the OWNER-accepted structure — in the approved MEGAPARC identity (Brand Guidelines 2026
 * v1.0.1): the R4.1 cover restored (the entrance photograph full bleed, the approved vector logo where the typed mark stood), white pages
 * with League Spartan titles, Dark #222222 sections, Megaparc Red dosed. The business-card art (texture + arcs) is never used here — it
 * belongs to the business card (brand book p. 9).
 *   01 cover · 02 the address · 03 the space · 04 rates · 05 deposit, utilities, the 15 % fee, indexation · 06 · 07 the official plans
 *   · 08 the engineering base · 09 the location · 10 use scenarios · 11 the invitation.
 * Printed by scripts/moscova-20-dossier.mjs --route offer-print/brand (the print derivatives: offer/brand/img, removed from production).
 */
const ORIGIN = "https://www.megaparc.md";
const N = "\u00a0";
const intl: Record<SiteLocale, string> = { ro: "ro-RO", ru: "ru-RU", en: "en-GB" };
const printSrc = (id: string) => publicAsset(`/assets/leasing/moscova-20/offer/brand/img/${id}.jpg`);
const metres = (m: number, locale: SiteLocale) => m.toLocaleString(intl[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const unitOf = (figure: string) => figure.replace(/\s*(м²|m²)$/, "");

export function OfferPrintBrand({ locale }: { locale: SiteLocale }) {
  const r = toolkitCopy.r2;
  const d = toolkitCopy.dossier;
  const project = getProject(m20Toolkit.project)!;
  const unit = getSpace("moscova-20-corner") ?? null;
  const offer = templateOffer(x, unit, project.name, locale);
  const calc = rentCalculation(offer.breakdown, locale);
  const passport = x.passport!;
  const number = cadastreNumbers[m20Toolkit.project]!;
  const premises = premisesCadastre[m20Toolkit.project] ?? [];
  const packUrl = `${ORIGIN}${localePath(locale, m20Toolkit.packPath)}/`;
  const propertyUrl = `${ORIGIN}${localePath(locale, `/projects/${project.slug}`)}/`;
  const area = (n: number) => formatAreaExact(n, locale);
  const m = locale === "ru" ? "м" : "m";
  const sq = locale === "ru" ? "м²" : "m²";
  const height = (n: number, approx: boolean) => `${approx ? "≈ " : ""}${metres(n, locale)}${N}${m}`;
  const floors = offer.breakdown.filter((level) => level.height);
  const heights = `${floors.some((l) => l.heightEvidence === "APPROXIMATE") ? "≈ " : ""}${floors.map((l) => metres(l.height!, locale)).join(" / ")}`;
  const facts = passport.facts.filter((fact) => publishable(fact.evidence));
  const cards = (passport.ready.cards ?? []).filter((card) => publishable(card.evidence));
  const card = (key: string) => cards.find((item) => item.key === key);
  const levels = x.plans.levels.filter((level) => level.drawing);
  // the page-2 photograph: one setting, replaceable without touching the design (OWNER «COMMERCIAL PROPOSAL CORRECTION», 2026-11-24)
  const addressPhoto = x.photos[offerAddress.photo];
  const transit = x.motion.transit;
  const nearest = moscova20Transport.stops.find((stop) => stop.role === "nearest");
  const walk = transit && nearest?.walkM ? transit.walkValue[locale].replace("{m}", String(Math.round(nearest.walkM / 10) * 10)).replace("{min}", String(nearest.walkMin ?? "")).split("|") : null;
  const growth = x.motion.growth && toolVisible(`${x.project}.district-growth`, false) ? x.motion.growth : null;
  const formats = x.lens?.formats ?? [];
  const mailto = `${contactLinks.email}?subject=${encodeURIComponent(o.mailSubject[locale])}`;
  const photo = (key: string) => x.photos[key];
  const rate = (key: "ground" | "lower") => rateParts(m20Commercial.rates[key], locale);
  const why = c.why.items;
  const street = (s: string) => s.replace(/(^|[\s(])(бул\.|ул\.|bd\.|Bd\.|str\.) /g, `$1$2${N}`).replace(/(Матей|Matei) (Басараб|Basarab)/g, `$1${N}$2`).replace(/(Moscova|Москова) (Blvd|St)/g, `$1${N}$2`).replace(/(Москова|Moscova),? (20)/g, (s2) => s2.replace(/ /g, N));
  const access = card("access");
  const total = m20Commercial.offer.pages;
  // the basis of the preliminary calculation with its areas (OWNER R2 decision F) — the same sums as the site's commercial terms block
  const charged = offer.breakdown.filter((level) => level.key in m20Commercial.rates);
  const sum = (values: number[]) => Math.round(values.reduce((a2, b2) => a2 + b2, 0) * 100) / 100;
  const basis = charged.length && charged.every((level) => level.useful)
    ? c.basisNoteAreas[locale].replace("{levels}", area(sum(charged.map((level) => level.area)))).replace("{halls}", area(sum(charged.map((level) => level.useful ?? 0))))
    : c.basisNote[locale];

  const foot = (n: number, tone: "light" | "dark" = "light") => (
    <footer className={`ob-foot is-${tone}`}>
      <DocLogo variant={tone === "dark" ? "compact-wordmark_white" : "compact-wordmark_dark"} width="21mm" className="ob-foot__logo" />
      <span className="ob-foot__name">{b.footer[locale]}</span>
      {/* OWNER «PDF DATE» (2026-11-16): the date the file is generated, inserted automatically at print; the document code is no longer
          printed (OWNER «COMMERCIAL PROPOSAL CORRECTION», 2026-11-24 — metadata and registry only) */}
      <span className="ob-foot__code"><GeneratedDate locale={locale} /> · {n}{N}/{N}{total}</span>
    </footer>
  );
  const title = (text: string, className = "ob-title") => {
    const lines = text.split("\n");
    return <h2 className={`db-title ${className}`}>{lines.map((line, i) => <span key={i}>{line}{i < lines.length - 1 ? " " : ""}</span>)}</h2>;
  };
  const img = (key: string, className: string, caption?: string): ReactNode => (
    <figure className={`db-img ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={printSrc(photo(key).id)} alt={photo(key).alt[locale]} />
      {caption ? <figcaption className="db-img__cap">{caption}</figcaption> : null}
    </figure>
  );
  const big = (figure: string, u: string, className = "db-num") => <p className={className}><strong>{figure}</strong><span>{u}</span></p>;

  return (
    <main className="db ob" lang={locale}>
      <DocFonts />

      {/* 01 · COVER — the approved R4.1 composition restored (OWNER CORRECTION 2026-11-23: the business-card art belongs to the business
          card, never to a commercial document): the real entrance photograph full bleed with its baked legibility shade, the name, the
          thesis, the area and the status in the proportions and the typography of R4.1 (Manrope); only the logo is new — the approved
          vector master for a dark ground where the typed «MEGAPARC®» stood */}
      <section className="db-page ob-page ob-cover">
        <figure className="db-img ob-cover__photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={printSrc(`${photo("entranceProcessed").id}-cover`)} alt={photo("entranceProcessed").alt[locale]} />
        </figure>
        <header className="ob-cover__top">
          <DocLogo variant="on-dark" width="38mm" />
          <p className="ob-cover__kicker">{b.kicker[locale]}</p>
        </header>
        <div className="ob-cover__body">
          <h1 className="ob-cover__name">{project.name}</h1>
          <p className="ob-cover__thesis"><Accent text={x.hero.title[locale]} /></p>
          <div className="ob-cover__facts">
            {big(unitOf(offer.figure), sq, "db-num ob-cover__area")}
            <dl className="ob-cover__meta">
              <div><dt>{v.coverLevels[locale]}</dt><dd>{x.hero.offer[locale]}</dd></div>
              <div><dt className={`ob-status is-${offer.state}`}><i aria-hidden="true" />{offer.status}</dt><dd>{o.coverPlace[locale]}</dd></div>
            </dl>
          </div>
        </div>
        {/* OWNER «COMMERCIAL PROPOSAL CORRECTION» (2026-11-24): no technical number on the visible document — the date the proposal is
            prepared, written automatically at print (Europe/Chisinau); the code and edition live in the file's metadata and the registry */}
        <footer className="ob-cover__foot">
          <span>megaparc.md</span>
          <span><PreparedDate locale={locale} /></span>
        </footer>
      </section>

      {/* 02 · THE ADDRESS — the statement and three arguments; the clean aerial frame large (B3) */}
      <section className="db-page ob-page ob-addr">
        <div className="ob-addr__copy">
          <DocKicker n={2}>{o.opportunity.kicker[locale]}</DocKicker>
          {title(o.opportunity.title[locale])}
          <p className="db-lead ob-addr__place">{o.coverPlace[locale]}</p>
          <ol className="ob-args">
            {[
              { key: "glazing", title: why[0].title[locale], text: why[0].text[locale] },
              { key: "entrance", title: o.r4.entranceTitle[locale], text: access?.text[locale] ?? "" },
              { key: "district", title: why[1].title[locale], text: why[1].text[locale] },
            ].filter((item) => item.text).map((item, i) => (
              <li key={item.key}><b>{String(i + 1).padStart(2, "0")}</b><h3>{item.title}</h3><p>{item.text}</p></li>
            ))}
          </ol>
        </div>
        {/* OWNER «MOSCOVA 20 · COMMERCIAL PROPOSAL CORRECTION» (2026-11-24): the clean original aerial frame — no contour, lines, numbered
            markers or veil, and no legend of the markers; the photograph is one setting (offerAddress.photo / position) so a new aerial shoot
            replaces it without touching the design; the QR of the 360° tour appears here once the tour exists (offerAddress.tourQr) */}
        <figure className="ob-addr__photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ob-aerial" src={printSrc(addressPhoto.id)} alt={addressPhoto.alt[locale]} style={{ objectPosition: offerAddress.position }} />
          {offerAddress.tourQr ? (
            <figcaption className="ob-addr__tour">
              {/* the tour on the site's page of the language (the MEGAPARC layer): a link in the PDF, the QR on paper */}
              <a href={offerAddress.tourQr.url[locale]}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicAsset(offerAddress.tourQr.svg[locale])} alt="" />
                <span>{offerAddress.tourCaption[locale]}</span>
              </a>
            </figcaption>
          ) : null}
        </figure>
        <p className="db-caption ob-addr__caption">{addressPhoto.alt[locale]}</p>
        {foot(2)}
      </section>

      {/* 03 · THE SPACE — the ground floor along the shopfront; the figures of the two levels; the terrace apart */}
      <section className="db-page ob-page ob-space">
        {img("intGroundHall", "ob-space__photo", v.captions.formats[locale])}
        <div className="ob-space__copy">
          <DocKicker n={3}>{o.space.kicker[locale]}</DocKicker>
          {title(o.space.statement[locale].replace(". ", ".\n"))}
          <p className="db-lead">{why[2].text[locale]}</p>
          <div className="ob-space__total">
            <p className="db-label">{o.space.total[locale]}</p>
            {big(unitOf(offer.figure), sq, "db-num ob-num--xl")}
            {offer.usefulArea ? <p className="ob-small">{area(offer.usefulArea)} · {r.commercial[locale]}</p> : null}
          </div>
          <dl className="ob-levels">
            {offer.breakdown.filter((level) => level.key !== "terrace").map((level) => (
              <div key={level.key}>
                <dt className="db-label">{level.label[locale]}</dt>
                <dd>
                  {big(unitOf(area(level.area)), sq, "db-num ob-num--l")}
                  <span>{level.useful ? `${area(level.useful)} · ${r.commercial[locale]}` : null}{level.height ? ` · ${d.height[locale].toLowerCase()} ${height(level.height, level.heightEvidence === "APPROXIMATE")}` : null}</span>
                </dd>
              </div>
            ))}
            {calc.terrace ? (
              <div className="is-terrace">
                <dt className="db-label">{calc.terrace.label}</dt>
                <dd><b>{area(calc.terrace.area)}</b><span>{c.terraceShort[locale]}</span></dd>
              </div>
            ) : null}
          </dl>
        </div>
        {foot(3)}
      </section>

      {/* 04 · RATES — the two rates; the preliminary month on the Dark panel */}
      <section className="db-page ob-page ob-terms">
        <div className="ob-terms__rates">
          <DocKicker n={4}>{c.kicker[locale]}</DocKicker>
          {title(`${c.title[locale]}.`)}
          <div className="ob-rates">
            {calc.lines.map((line) => {
              const parts = rateParts(line.rate, locale);
              return (
                <article key={line.key} className={`ob-rate is-${line.key}`}>
                  <p className="db-label">{line.label}</p>
                  <p className="ob-rate__figure"><strong>{parts.figure}</strong><span>{parts.unit}<em>{c.vatInline[locale]}</em></span></p>
                  <p className="ob-rate__calc">{area(line.area)} × {parts.figure} = <b>{euro(line.monthly, locale)}</b> {perMonth[locale]}</p>
                </article>
              );
            })}
            {calc.terrace ? (
              <article className="ob-rate is-terrace">
                <p className="db-label">{calc.terrace.label} · {area(calc.terrace.area)}</p>
                <p className="ob-rate__tbc">{c.terraceShort[locale]}</p>
              </article>
            ) : null}
          </div>
        </div>
        <div className="ob-terms__sheet">
          <div className="ob-total">
            <p className="db-label">{c.total[locale]}</p>
            <p className="ob-total__figure"><strong>{euro(calc.monthly, locale)}</strong><span>{perMonth[locale]} · {c.vatInline[locale]}</span></p>
            <p className="ob-total__sum">{calc.lines.map((line) => euro(line.monthly, locale)).join(" + ")} = {euro(calc.monthly, locale)}</p>
            <p className="ob-total__annual">{c.annual[locale]}{N}— <b>{euro(calc.annual, locale)}</b> {c.vatInline[locale]}</p>
          </div>
          <p className="ob-notes">{basis} {c.vatNote[locale]}</p>
        </div>
        {foot(4)}
      </section>

      {/* 05 · LEASE CONDITIONS — deposit, utilities, the 15 % fee (external networks), terrace, indexation; the individual offer */}
      <section className="db-page ob-page ob-cond">
        <div className="ob-cond__head">
          <DocKicker n={5}>{c.kicker[locale]}</DocKicker>
          {title(v.conditionsTitle[locale])}
          <a className="ob-next" href={individualOfferHref(locale)}>
            <span className="db-label">{d.sections.next[locale]}</span>
            <b>{c.individualCta[locale]}<i aria-hidden="true">→</i></b>
            <span>{v.individualLead[locale]} {company.email.value[locale]}</span>
          </a>
        </div>
        <dl className="ob-conditions">
          {/* OWNER «MOSCOVA 20 LEASE TERM» (2026-11-26): the lease term — 3–5 years large, the renewal right, the longer term as a further option */}
          <div className="is-lease"><dt>{c.leaseLabel[locale]}</dt><dd><strong>{c.leaseFigure[locale]} {c.leaseUnit[locale]}</strong><span>{c.leaseRenewal[locale]}</span><span className="ob-lease-long"><b>{c.leaseLongFigure[locale]}</b>{c.leaseLong[locale]}</span></dd></div>
          <div><dt>{c.depositLabel[locale]}</dt><dd><strong>{c.depositFigure[locale]}</strong> {c.depositUnit[locale]}</dd></div>
          <div><dt>{c.utilitiesLabel[locale]}</dt><dd><strong>{c.utilitiesShort[locale]}</strong><span>{c.otherExpenses[locale]}</span></dd></div>
          <div><dt>{c.feeLabel[locale]}</dt><dd><strong>{c.feeFigure[locale]}</strong> {c.feeUnit[locale]}<span>{o.r4.feeOnce[locale]}</span></dd></div>
          {calc.terrace ? <div><dt>{calc.terrace.label} · {area(calc.terrace.area)}</dt><dd><strong>{c.terraceShort[locale]}</strong></dd></div> : null}
          <div className="is-index"><dt>{c.indexationTitle[locale]}</dt><dd><span>{c.indexation[locale]}</span></dd></div>
        </dl>
        {foot(5)}
      </section>

      {/* 06 · 07 · THE OFFICIAL PLANS — the drawings large on white, never redrawn */}
      {levels.map((level, i) => {
        const drawing = photo(level.drawing!.photo);
        const br = offer.breakdown.find((item) => item.key === level.key);
        const pdf = `${ORIGIN}${level.drawing!.pdf.replace(/^.*?\/assets/, "/assets")}`;
        const mark = locale === "en" ? level.mark.replace(/,/g, ".") : level.mark;
        const key = level.key === "lower" ? "lower" : "ground";
        return (
          <section key={level.key} className={`db-page ob-page ob-plan is-${level.key}`}>
            <figure className="ob-plan__drawing">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={printSrc(drawing.id)} alt={drawing.alt[locale]} />
            </figure>
            <aside className="ob-plan__info">
              <DocKicker n={6 + i}>{`${d.sections.plans[locale]} · ${mark}`}</DocKicker>
              <h2 className="db-title ob-title--plan">{level.label[locale]}</h2>
              {br ? (
                <div className="ob-plan__lead">
                  {big(unitOf(area(br.area)), sq, "db-num ob-num--l")}
                  <p className="ob-small">{br.useful ? `${area(br.useful)} · ${r.commercial[locale]}` : null}{br.height ? ` · ${height(br.height, br.heightEvidence === "APPROXIMATE")}` : null}</p>
                </div>
              ) : null}
              <p className="db-label ob-rule-label">{o.schedule[locale]}</p>
              <ul className="ob-rooms">
                {level.zones.filter((zone) => zone.no).map((zone) => (
                  <li key={zone.key}><b>{zone.no}</b><span>{zone.label[locale]}</span><i>{zone.area ? area(zone.area) : ""}</i></li>
                ))}
              </ul>
              <div className="ob-plan__rate">
                <p className="db-label">{c.rate[locale]}</p>
                <p className="ob-plan__ratefig"><strong>{rate(key).figure}</strong><span>{rate(key).unit}<em>{c.vatInline[locale]}</em></span></p>
              </div>
              <p className="db-caption ob-plan__legend">{v.planLegend[locale]} <a href={pdf}>{r.openPlan[locale]} →</a></p>
            </aside>
            {foot(6 + i)}
          </section>
        );
      })}

      {/* 08 · THE ENGINEERING BASE — the Dark section; the figures as one row; the photograph of the ducts beside */}
      <section className="db-page ob-page ob-tech">
        {img("intLowerDepth", "ob-tech__photo", v.captions.tech[locale])}
        <div className="ob-tech__body">
          <DocKicker n={8} tone="dark">{d.sections.technical[locale]}</DocKicker>
          {title(o.technical.title[locale], "ob-title is-dark")}
          <dl className="ob-tech__figs">
            {facts.map((fact) => (
              <div key={fact.key} className={`is-${fact.key}`}>
                <dt>{(fact.name ?? fact.label)[locale]}</dt>
                <dd>
                  <span className="ob-tech__num">{fact.figure === "heights" ? heights : fact.figure[locale]}<i>{fact.unit[locale]}</i></span>
                  <span className="ob-tech__why">{fact.label[locale]}</span>
                </dd>
              </div>
            ))}
            {card("parking") ? (
              <div className="is-parking">
                <dt>{card("parking")!.title[locale]}</dt>
                <dd><span className="ob-tech__num">{card("parking")!.value[locale].replace(/\D+$/, "")}<i>{card("parking")!.value[locale].replace(/^\d+\s*/, "")}</i></span><span className="ob-tech__why">{card("parking")!.text[locale]}</span></dd>
              </div>
            ) : null}
          </dl>
          <ul className="ob-tech__list">
            {["heating", "climate", "logistics", "fitout"].map((k) => card(k)).filter(Boolean).map((item) => (
              <li key={item!.key}><span className="db-label">{item!.title[locale]}</span><b>{item!.value[locale]}</b><span>{item!.lead ? item!.lead[locale] : item!.text[locale]}</span></li>
            ))}
          </ul>
          <p className="ob-tech__principle">{d.support[locale]}</p>
        </div>
        {foot(8, "dark")}
      </section>

      {/* 09 · THE LOCATION — the map large; ≈ 140 m to the stop; the routes; the district */}
      <section className="db-page ob-page ob-loc">
        <figure className="ob-loc__map">
          {transit ? <MapSvg copy={transit} name={project.name} locale={locale} crop="wide" /> : <SiteMap slug={project.slug} name={project.name} label={x.address[locale]} />}
        </figure>
        <div className="ob-loc__copy">
          <DocKicker n={9}>{d.sections.location[locale]}</DocKicker>
          {title(`${r.district[locale]}.\n${street(r.crossing[locale])}.`, "ob-title ob-title--loc")}
          <p className="ob-small">{street(`${x.location.lead[locale].replace(/\n/g, " ")} ${d.facade[locale]}.`)}</p>
          {walk ? (
            <div className="ob-walk">
              <p className="ob-walk__figure">{walk[0]}</p>
              <p className="ob-walk__text">{walk[1]}</p>
              <p className="db-caption">{transit!.estimate[locale]}</p>
            </div>
          ) : null}
          {transit ? (
            <dl className="ob-routes">
              {transit.routes.map((route) => <div key={route.mode}><dt>{route.label[locale]}</dt><dd>{route.refs.join(`,${N}`)}</dd></div>)}
            </dl>
          ) : null}
        </div>
        {growth ? (
          <div className="ob-growth">
            <p className="db-label">{v.growth.label[locale]}</p>
            <p className="ob-small">{v.growth.text[locale]}</p>
            <p className="db-caption">{v.growth.status[locale]}</p>
          </div>
        ) : null}
        {foot(9)}
      </section>

      {/* 10 · USE SCENARIOS — an editorial index beside the shopfront */}
      <section className="db-page ob-page ob-formats">
        {img("intGroundGlazing", "ob-formats__photo", v.captions.space[locale])}
        <div className="ob-formats__body">
          <DocKicker n={10}>{o.scenarios.kicker[locale]}</DocKicker>
          {title(o.scenarios.title[locale])}
          <ol className="ob-index">
            {formats.map((format, i) => {
              const ev = format.evidence.filter((e) => publishable(e.evidence))[0];
              return (
                <li key={format.key}>
                  <b>{String(i + 1).padStart(2, "0")}</b>
                  <div><h3>{format.label[locale]}</h3><p className="ob-index__q">{format.question[locale]}</p></div>
                  {ev ? <p className="ob-index__ev">{ev.title ? <strong>{ev.title[locale]}. </strong> : null}{ev.text[locale]}</p> : null}
                </li>
              );
            })}
          </ol>
          <p className="ob-notes">{x.lens?.honesty[locale]} {x.lens?.regulated[locale]}</p>
        </div>
        {foot(10)}
      </section>

      {/* 11 · THE INVITATION — the R4.1 composition (OWNER CORRECTION 2026-11-23: no business-card art): a Dark #222222 panel — the brand
          book's dark surface, R4.1's burgundy being retired — with the viewing, the contacts once and the QR; the lower-ground hall beside */}
      <section className="db-page ob-page ob-final">
        <div className="ob-final__panel">
          <header className="ob-final__top">
            <DocKicker n={11} tone="dark">{d.sections.next[locale]}</DocKicker>
            <DocLogo variant="compact-wordmark_white" width="24mm" />
          </header>
          {title(r.finalTitle[locale].replace(/Moscova\s+20/, `Moscova${N}20`), "ob-title is-dark ob-final__title")}
          <p className="ob-final__lead">{r.finalSupport[locale]}</p>
          <div className="ob-cta">
            <a className="ob-cta__primary" href={`${packUrl}#book`}>{r.ctaPrimary[locale]}<span aria-hidden="true">→</span></a>
            <a className="ob-cta__secondary" href={`${packUrl}#precheck`}>{o.technical.consult[locale]}<span aria-hidden="true">→</span></a>
          </div>
          {x.viewing?.steps?.length ? (
            <ol className="ob-steps">
              {x.viewing.steps.map((step, i) => <li key={i}><b>{String(i + 1).padStart(2, "0")}</b><span>{step.title[locale]}</span><p>{step.text[locale]}</p></li>)}
            </ol>
          ) : null}
          <div className="ob-final__grid">
            <div>
              <p className="db-label ob-final__label">{b.contacts[locale]}</p>
              <ul className="ob-contacts">
                <li><a href={contactLinks.mobile}><UtilityIcon name="phone" size={13} />{company.mobile.value[locale]}</a></li>
                <li><a href={contactLinks.landline}><UtilityIcon name="phone" size={13} />{company.landline.value[locale]}</a></li>
                <li><a href={mailto}><UtilityIcon name="mail" size={13} />{company.email.value[locale]}</a></li>
                <li><a href={propertyUrl}><UtilityIcon name="link" size={13} />{r.site[locale]}</a></li>
              </ul>
              <p className="ob-cadastre">{b.cadastre[locale]} · <a href={eCadastruPortal}>{number}</a>{premises.length ? <><br />{premises.join(" · ")}</> : null}</p>
            </div>
            <div className="ob-qr">
              <a href={packUrl} className="ob-qr__code">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m20Toolkit.qr.byLocale[locale]} alt="QR" />
              </a>
              <p><b>{r.qrCaption[locale]}</b><a href={packUrl}>{`${new URL(packUrl).host}${new URL(packUrl).pathname}`.split("/").map((part, i, all) => <span key={i}>{part}{i < all.length - 1 ? <>/<wbr /></> : null}</span>)}</a></p>
            </div>
          </div>
        </div>
        {img("intLowerColumns", "ob-final__photo", v.captions.final[locale])}
        {foot(11, "dark")}
      </section>
    </main>
  );
}
