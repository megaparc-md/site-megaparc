import type { ReactNode } from "react";
import { DOC_ASSETS, DocFonts, DocKicker, DocLogo } from "@/components/documents/doc-kit";
import { trustCopy, trustItems } from "@/components/leasing/property-trust";
import { projectState } from "@/components/r3";
import { getProject } from "@/content/source";
import { company, contactLinks, portfolioFigures } from "@/data/demo-content";
import { corporateProfile as cp } from "@/data/corporate-profile";
import type { LeasingExperience } from "@/data/leasing-experience-model";
import { creanga78Experience } from "@/data/leasing-experience-creanga-78";
import { dacia31Experience } from "@/data/leasing-experience-dacia-31";
import { moscova20Experience } from "@/data/leasing-experience-moscova-20";
import { moscova9Experience } from "@/data/leasing-experience-moscova-9";
import { commercialCopy, m20Commercial, rateText, type RateLevel } from "@/data/moscova-20-commercial";
import { acquisitionTypes, businessStatement, developmentStages, directions, geography, holdOrSell, operations, principles, reinvestment } from "@/lib/business";
import { chapters, heritage, historyCopy } from "@/lib/history";
import { developmentPortfolio, landPortfolio, leasingSlugs } from "@/lib/portfolio";
import { localePath, publicAsset, type SiteLocale } from "@/lib/site-data";
import { getSpace, spacesFor } from "@/content/source";
import { templateOffer } from "@/components/leasing-experience/offer";
import "@/app/profile-brand.css";

/**
 * MEGAPARC · CORPORATE PROFILE 2026 — the 16:9 source of the presentation PDF, RO / RU / EN (OWNER «AUTONOMOUS WEEKEND MANDATE ·
 * COMMERCIAL BRAND PACK 2026» §9, 2026-11-20). Twelve slides in the approved identity (Brand Guidelines 2026 v1.0.1 — the brand
 * book's own proportions, 16:9; margins ≈ 7 % of the width, the logo ≈ 1/5 of the width on the title slide, the compact logo in the
 * footer). Facts are read from the site's sources exactly as the pages show them (see src/data/corporate-profile.ts); nothing is typed.
 *   01 cover · 02 about · 03 lines of business · 04 history · 05 portfolio · 06 Moscova 20 · 07 Moscova 9 · 08 Dacia 31 · 09 Creangă 78
 *   · 10 project development · 11 working with tenants · 12 contacts.
 * Printed by scripts/print-documents.mjs (route document-print/corporate-profile, removed from the production artifact).
 */
const N = "\u00a0";
const ORIGIN = "https://www.megaparc.md";
const img = (name: string) => publicAsset(`${DOC_ASSETS}/img/${name}.jpg`);
const TOTAL = cp.pages;

type PropertySlide = { slug: string; x: LeasingExperience; photo: string; position?: string };

export function CorporateProfilePrint({ locale }: { locale: SiteLocale }) {
  const t = <T extends Record<SiteLocale, string>>(value: T) => value[locale];
  const lines = (text: string) => text.split("\n").map((line, i, all) => <span key={i}>{line}{i < all.length - 1 ? " " : ""}</span>);
  const aboutUrl = `${ORIGIN}${localePath(locale, "/about")}/`;
  const historyChapter = (key: string) => chapters.find((chapter) => chapter.key === key);
  const milestoneChapter: Record<string, string> = { "1991": "origins", "1995": "group", "2005": "megaparc", "2020": "focus" };
  const megaparcYears = new Set(["2005", "2020"]);
  const m20Unit = getSpace("moscova-20-corner");

  const foot = (n: number, tone: "light" | "dark" = "light") => (
    <footer className={`cp-foot is-${tone}`}>
      <DocLogo variant={tone === "dark" ? "compact-wordmark_white" : "compact-wordmark_dark"} width="25mm" />
      <span className="cp-foot__name">{t(cp.footer)}</span>
      <span className="cp-foot__page">{String(n).padStart(2, "0")}{N}/{N}{TOTAL}</span>
    </footer>
  );
  const title = (text: string, className = "") => <h2 className={`db-title cp-title ${className}`.trim()}>{lines(text)}</h2>;
  const photo = (name: string, className: string, caption?: string, position?: string): ReactNode => (
    <figure className={`db-img ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img(name)} alt={caption ?? ""} style={position ? { objectPosition: position } : undefined} />
      {caption ? <figcaption className="db-img__cap">{caption}</figcaption> : null}
    </figure>
  );

  const properties: PropertySlide[] = [
    { slug: "moscova-20", x: moscova20Experience, photo: "moscova-20-entrance", position: "34% 50%" },
    { slug: "moscova-9", x: moscova9Experience, photo: "moscova-9", position: "50% 55%" },
    { slug: "dacia-31", x: dacia31Experience, photo: "dacia-31", position: "50% 55%" },
    { slug: "creanga-78", x: creanga78Experience, photo: "creanga-78", position: "50% 55%" },
  ];

  return (
    <main className="db cp" lang={locale}>
      <DocFonts />

      {/* 01 · COVER — an architectural cover (OWNER CORRECTION 2026-11-23: the business-card art belongs to the business card): a real
          MEGAPARC building large across the top, a Dark #222222 band — the brand book's dark surface — with the approved logo, the title,
          the three lines of business and the year */}
      <section className="db-page cp-page cp-cover">
        {photo("dacia-31-wide", "cp-cover__photo", t(cp.about.photoCaption), "50% 42%")}
        <div className="cp-cover__band">
          <DocLogo variant="on-dark" width="60mm" className="cp-cover__logo" />
          <div className="cp-cover__body">
            <h1 className="db-title is-dark cp-cover__title">{lines(t(cp.title))}</h1>
            <p className="cp-cover__line">{directions.map((d) => t(d.title)).join(" · ")}</p>
          </div>
          <p className="cp-cover__year">{cp.year}</p>
        </div>
      </section>

      {/* 02 · ABOUT — who we are; the vision and the mission of the brand book; Dacia 31 */}
      <section className="db-page cp-page cp-about">
        <div className="cp-about__copy">
          <DocKicker n={1}>{t(cp.sections.about)}</DocKicker>
          {title(t(cp.about.title), "cp-title--xl")}
          <p className="cp-statement">{t(businessStatement)}</p>
          <p className="db-lead cp-muted">{t(cp.about.lead)}</p>
          <div className="cp-about__vm">
            <div className="db-ruled"><p className="db-label">{t(cp.about.visionLabel)}</p><p>{t(cp.about.vision)}</p></div>
            <div className="db-ruled"><p className="db-label">{t(cp.about.missionLabel)}</p><p>{t(cp.about.mission)}</p></div>
          </div>
        </div>
        {photo("dacia-31", "cp-about__photo", t(cp.about.photoCaption), "50% 55%")}
        {foot(2)}
      </section>

      {/* 03 · LINES OF BUSINESS — Dark: investment, development, leasing; hold-or-sell and reinvestment as the closing lines */}
      <section className="db-page cp-page cp-dirs">
        <DocKicker n={2} tone="dark">{t(cp.sections.directions)}</DocKicker>
        {title(t(cp.directions.title), "is-dark")}
        <ol className="cp-dirs__list">
          {directions.map((d) => (
            <li key={d.key}>
              <b>{d.no}</b>
              <h3>{t(d.title)}</h3>
              <p className="cp-dirs__statement">{t(d.statement)}</p>
              <p className="cp-dirs__text">{t(d.text)}</p>
            </li>
          ))}
        </ol>
        <div className="cp-dirs__close">
          <p>{t(holdOrSell)}</p>
          <p>{t(reinvestment)}</p>
          <p>{t(geography.text)}</p>
        </div>
        {foot(3, "dark")}
      </section>

      {/* 04 · HISTORY — the four years of the heritage hierarchy; the group and MEGAPARC kept apart (two tones) */}
      <section className="db-page cp-page cp-history">
        <div className="cp-history__head">
          <DocKicker n={3}>{t(cp.sections.history)}</DocKicker>
          {title(historyCopy.title[locale].join("\n"))}
          <p className="db-lead cp-muted cp-history__lead">{t(historyCopy.lead)}</p>
        </div>
        <ol className="cp-years">
          {heritage.map((h) => {
            const chapter = historyChapter(milestoneChapter[h.year]);
            const own = megaparcYears.has(h.year);
            return (
              <li key={h.year} className={own ? "is-megaparc" : "is-group"}>
                <p className="cp-years__scope">{own ? t(cp.history.megaparc) : t(cp.history.group)}</p>
                <p className="cp-years__year">{h.year}</p>
                <h3>{t(h.label)}</h3>
                {chapter ? <p>{t(chapter.lead)}</p> : null}
              </li>
            );
          })}
        </ol>
        <p className="cp-history__rule">{t(historyCopy.rule)}</p>
        {foot(4)}
      </section>

      {/* 05 · PORTFOLIO — the published figures; the operating properties, the land, the development projects */}
      <section className="db-page cp-page cp-port">
        <div className="cp-port__head">
          <DocKicker n={4}>{t(cp.sections.portfolio)}</DocKicker>
          {title(t(cp.portfolio.title))}
        </div>
        <dl className="cp-figs">
          <div><dt>{t(cp.portfolio.operating)}</dt><dd>{t(portfolioFigures.operating.value)}</dd></div>
          <div><dt>{t(cp.portfolio.area)}</dt><dd>{t(portfolioFigures.area.value)}</dd></div>
          <div><dt>{t(cp.portfolio.land)}</dt><dd>{t(portfolioFigures.land.value)}</dd></div>
          <div><dt>{t(cp.portfolio.projects)}</dt><dd>{String(developmentPortfolio().length).padStart(2, "0")}</dd></div>
        </dl>
        <div className="cp-port__cols">
          <div>
            <p className="db-label cp-port__label">{t(cp.portfolio.leasing)}</p>
            <ul className="cp-rows">
              {leasingSlugs.map((slug) => {
                const p = getProject(slug)!;
                return <li key={slug}><b>{p.name}</b><span>{t(p.format)}</span><em>{projectState(p, locale).text}</em></li>;
              })}
            </ul>
          </div>
          <div>
            <p className="db-label cp-port__label">{t(cp.portfolio.landTitle)}</p>
            <ul className="cp-rows">
              {landPortfolio.map((plot) => <li key={plot.slug}><b>{t(plot.name)}</b><span>{plot.area ? t(plot.area) : t(cp.portfolio.onRequest)}</span></li>)}
            </ul>
          </div>
          <div>
            <p className="db-label cp-port__label">{t(cp.portfolio.devTitle)}</p>
            <ul className="cp-rows">
              {developmentPortfolio().map((item) => <li key={item.slug}><b>{item.name}</b><span>{t(item.status)}</span></li>)}
            </ul>
          </div>
        </div>
        <p className="db-caption cp-port__note">{t(cp.portfolio.areaNote)}</p>
        {foot(5)}
      </section>

      {/* 06–09 · THE FOUR OPERATING PROPERTIES — the photograph large; the property's own approved lines */}
      {properties.map(({ slug, x, photo: photoName, position }, i) => {
        const p = getProject(slug)!;
        const state = projectState(p, locale);
        // the same {area} figure the property page inserts (templateOffer, the unit record or the register) — never a re-typed area
        const figure = templateOffer(x, spacesFor(slug)[0] ?? null, p.name, locale).figure;
        const fill = (s: string) => s.replace("{area}", figure);
        const cards = x.summary ? x.summary.slice(0, 3).map((card) => ({ key: card.key, title: fill(t(card.title)), text: fill(t(card.text)) })) : commercialCopy.why.items.map((item) => ({ key: item.key, title: t(item.title), text: t(item.text) }));
        const place = [t(x.address), p.district && !/__DEMO/.test(t(p.district)) ? t(p.district) : null, t(p.city)].filter(Boolean).join(" · ");
        return (
          <section key={slug} className={`db-page cp-page cp-prop is-${slug}`}>
            {photo(photoName, "cp-prop__photo", `${p.name} · ${t(p.city)}`, position)}
            <div className="cp-prop__body">
              <DocKicker n={5 + i}>{t(cp.sections.property)}</DocKicker>
              <h2 className="db-title cp-title cp-prop__name">{p.name}</h2>
              <p className="cp-prop__thesis">{t(x.hero.title)}</p>
              <dl className="cp-prop__facts">
                <div><dt>{t(cp.property.address)}</dt><dd>{place}</dd></div>
                <div><dt>{t(cp.property.status)}</dt><dd className={`is-${state.tone}`}>{state.text}</dd></div>
                {slug === "moscova-20" && m20Unit ? (
                  <div><dt>{t(cp.property.rates)}</dt><dd>{(Object.keys(m20Commercial.rates) as RateLevel[]).map((key) => <span key={key} className="cp-rate">{t(commercialCopy.level[key])}{N}— {rateText(m20Commercial.rates[key], locale)}</span>)}<span className="cp-rate cp-muted">{t(commercialCopy.vat)}</span></dd></div>
                ) : null}
              </dl>
              {cards.length ? (
                <ul className="cp-prop__cards">
                  {cards.map((card) => <li key={card.key}><b>{card.title}</b><span>{card.text}</span></li>)}
                </ul>
              ) : null}
              {slug === "moscova-20" ? <p className="cp-prop__note">{t(cp.property.proposal)} <span className="cp-nowrap">{m20Commercial.offer.pages}{N}{locale === "ru" ? "стр." : locale === "ro" ? "p." : "pp."}</span></p> : null}
            </div>
            {foot(6 + i)}
          </section>
        );
      })}

      {/* 10 · PROJECT DEVELOPMENT — the six stages; what we acquire; VATRA in progress (never presented as completed) */}
      <section className="db-page cp-page cp-dev">
        <div className="cp-dev__head">
          <DocKicker n={9}>{t(cp.sections.development)}</DocKicker>
          {title(t(cp.development.title))}
        </div>
        <ol className="cp-stages">
          {developmentStages.map((s) => <li key={s.no}><b>{s.no}</b><h3>{t(s.title)}</h3><p>{t(s.text)}</p></li>)}
        </ol>
        <div className="cp-dev__acq">
          <p className="db-label cp-port__label">{t(cp.development.whatLabel)}</p>
          <ul className="cp-acq">
            {acquisitionTypes.map((a) => <li key={a.key}><b>{t(a.title)}</b><span>{t(a.text)}</span></li>)}
          </ul>
        </div>
        {photo("vatra", "cp-dev__photo", t(cp.development.vatraCaption), "50% 50%")}
        {foot(10)}
      </section>

      {/* 11 · WORKING WITH TENANTS — our own team; technical feasibility first; the four ownership principles */}
      <section className="db-page cp-page cp-ten">
        {photo("moscova-20-hall", "cp-ten__photo", undefined, "40% 50%")}
        <div className="cp-ten__body">
          <DocKicker n={10}>{t(cp.sections.tenants)}</DocKicker>
          {title(t(operations.title))}
          <p className="db-lead cp-muted">{t(operations.text)}</p>
          <div className="cp-ten__trust">
            <p className="cp-ten__principle">{t(trustCopy.principle)}</p>
            <p className="cp-small">{t(trustCopy.lead)}</p>
            <p className="db-label cp-ten__checks">{t(trustCopy.checks)}</p>
            <ul className="cp-ten__items">{trustItems.map((item) => <li key={item.en}>{t(item)}</li>)}</ul>
          </div>
          <p className="db-label cp-port__label">{t(cp.tenants.principlesLabel)}</p>
          <ol className="cp-principles">
            {principles.map((rule, i) => <li key={rule.title.en}><b>{String(i + 1).padStart(2, "0")}</b><h3>{t(rule.title)}</h3><p>{t(rule.text)}</p></li>)}
          </ol>
        </div>
        {foot(11)}
      </section>

      {/* 12 · CONTACTS — a Dark #222222 panel (no business-card art) with the confirmed public contacts once and the QR to the About
          page; the Moscova 20 glazing to the boulevard beside */}
      <section className="db-page cp-page cp-contacts">
        {photo("moscova-20-glazing", "cp-contacts__photo", `${getProject("moscova-20")!.name} · ${t(getProject("moscova-20")!.city)}`, "55% 50%")}
        <DocLogo variant="on-dark" width="44mm" className="cp-contacts__logo" />
        <div className="cp-contacts__body">
          <DocKicker n={11} tone="dark">{t(cp.sections.contacts)}</DocKicker>
          <h2 className="db-title is-dark cp-contacts__title">{lines(t(cp.contacts.title))}</h2>
          <p className="cp-contacts__lead">{t(cp.contacts.lead)}</p>
          <ul className="cp-contacts__list">
            <li><a href={contactLinks.mobile}>{t(company.mobile.value)}</a></li>
            <li><a href={contactLinks.landline}>{t(company.landline.value)}</a></li>
            <li><a href={contactLinks.email}>{t(company.email.value)}</a></li>
            <li><a href={`${ORIGIN}${localePath(locale, "/")}${locale === "ro" ? "" : "/"}`}>{t(cp.contacts.site)}</a></li>
          </ul>
          <p className="cp-contacts__city">{t(company.city.value)}</p>
        </div>
        <a className="cp-qr" href={aboutUrl}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={publicAsset(`${DOC_ASSETS}/qr/megaparc-about-${locale}.svg`)} alt="QR" />
          <span>{t(cp.contacts.qr)}</span>
        </a>
      </section>
    </main>
  );
}
