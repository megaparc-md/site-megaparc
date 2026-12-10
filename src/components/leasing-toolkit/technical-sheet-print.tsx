import { DocFonts, DocKicker, DocLogo } from "@/components/documents/doc-kit";
import { templateOffer } from "@/components/leasing-experience/offer";
import { DataAsOf } from "@/components/leasing-toolkit/generated-date";
import { formatAreaExact, getProject, getSpace } from "@/content/source";
import { company, contactLinks } from "@/data/demo-content";
import { publishable } from "@/data/leasing-experience-model";
import { moscova20Experience as x } from "@/data/leasing-experience-moscova-20";
import { commercialCopy as c, m20Commercial, rentCalculation } from "@/data/moscova-20-commercial";
import { offerCopy as o } from "@/data/moscova-20-offer";
import { technicalSheet as ts } from "@/data/moscova-20-technical-sheet";
import { m20Toolkit, toolkitCopy } from "@/data/moscova-20-toolkit";
import { cadastreNumbers, premisesCadastre } from "@/data/property-trust";
import { publicAsset, type SiteLocale } from "@/lib/site-data";
import "@/app/offer-brand.css";
import "@/app/technical-brand.css";

/**
 * MOSCOVA 20 · TECHNICAL SHEET B1 — the A4 landscape source of the branded technical document of the Leasing Pack (OWNER «COMMERCIAL
 * BRAND PACK 2026» §8 + §10, 2026-11-20): 01 the unified title sheet of the technical materials (identification, the kit's documents,
 * who answers technical questions) · 02 the technical passport (key facts, the two sides, engineering) · 03 the specification (logistics,
 * access, toilets, fit-out) and what we check for your format · 04 · 05 the official plans on titled sheets (the drawing never redrawn;
 * the scale belongs to the original — the annex PDFs travel in the same kit). Facts: the passport, the unit record, the commercial module.
 * Printed by scripts/print-documents.mjs (route offer-print/technical — removed from the production artifact with offer-print).
 */
const N = "\u00a0";
const intl: Record<SiteLocale, string> = { ro: "ro-RO", ru: "ru-RU", en: "en-GB" };
const printSrc = (id: string) => publicAsset(`/assets/leasing/moscova-20/offer/brand/img/${id}.jpg`);
const metres = (m: number, locale: SiteLocale) => m.toLocaleString(intl[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const unitOf = (figure: string) => figure.replace(/\s*(м²|m²)$/, "");

export function TechnicalSheetPrint({ locale }: { locale: SiteLocale }) {
  const t = <T extends Record<SiteLocale, string>>(value: T) => value[locale];
  const r = toolkitCopy.r2;
  const project = getProject(m20Toolkit.project)!;
  const unit = getSpace("moscova-20-corner") ?? null;
  const offer = templateOffer(x, unit, project.name, locale);
  const calc = rentCalculation(offer.breakdown, locale);
  const passport = x.passport!;
  const area = (n: number) => formatAreaExact(n, locale);
  const sq = locale === "ru" ? "м²" : "m²";
  const m = locale === "ru" ? "м" : "m";
  const height = (n: number, approx: boolean) => `${approx ? "≈ " : ""}${metres(n, locale)}${N}${m}`;
  const floors = offer.breakdown.filter((level) => level.height);
  const heights = `${floors.some((l) => l.heightEvidence === "APPROXIMATE") ? "≈ " : ""}${floors.map((l) => metres(l.height!, locale)).join(" / ")}`;
  const facts = passport.facts.filter((fact) => publishable(fact.evidence));
  const cards = (passport.ready.cards ?? []).filter((card) => publishable(card.evidence));
  const parking = cards.find((card) => card.key === "parking");
  const group = (key: string) => passport.groups.find((g) => g.key === key);
  const levels = x.plans.levels.filter((level) => level.drawing);
  const number = cadastreNumbers[m20Toolkit.project]!;
  const premises = premisesCadastre[m20Toolkit.project] ?? [];
  const total = ts.pages;
  const lines = (text: string) => text.split("\n").map((line, i, all) => <span key={i}>{line}{i < all.length - 1 ? " " : ""}</span>);

  const foot = (n: number) => (
    <footer className="ob-foot is-light">
      <DocLogo variant="compact-wordmark_dark" width="21mm" className="ob-foot__logo" />
      <span className="ob-foot__name">{t(ts.name)}</span>
      {/* OWNER «DOCUMENT STANDARD & B3 RELEASE» (2026-11-24): no technical number — the date of the confirmed technical data */}
      <span className="ob-foot__code"><DataAsOf locale={locale} date={ts.dataAsOf} short /> · {n}{N}/{N}{total}</span>
    </footer>
  );
  // A render helper, not a component: a component declared inside render is a new type on every render
  // (react-hooks/static-components). Called as {groupBlock("…")} — the same markup.
  const groupBlock = (k: string) => {
    const g = group(k);
    if (!g) return null;
    return (
      <div className="ts-group">
        <h3 className="db-label ts-group__title">{t(g.title)}</h3>
        <dl>
          {g.items.filter((item) => publishable(item.evidence)).map((item) => (
            <div key={item.key}>
              <dt>{t(item.title)}</dt>
              <dd><b>{t(item.value)}</b>{item.note ? <span>{t(item.note)}</span> : null}</dd>
            </div>
          ))}
        </dl>
        {g.note ? <p className="db-caption ts-group__note">{t(g.note)}</p> : null}
      </div>
    );
  };

  return (
    <main className="db ob ts" lang={locale}>
      <DocFonts />

      {/* 01 · THE TITLE SHEET OF THE TECHNICAL MATERIALS — the unified cover (the template of src/components/documents) */}
      <section className="db-page ob-page ts-cover">
        <header className="ts-cover__top">
          <DocLogo variant="primary_on-light" width="56mm" />
          <p className="ts-cover__kicker"><span>{t(ts.kicker)}</span><span><DataAsOf locale={locale} date={ts.dataAsOf} /></span></p>
        </header>
        <div className="ts-cover__main">
          <h1 className="db-title ts-cover__name">{project.name}</h1>
          <p className="ts-cover__title">{lines(t(ts.title))}</p>
          <span className="db-rule ts-cover__rule" />
          <dl className="ts-ident">
            <div><dt>{t(ts.address)}</dt><dd>{t(o.coverPlace)}</dd></div>
            <div><dt>{t(ts.premises)}</dt><dd>{t(project.format)}</dd></div>
            <div><dt>{t(ts.offered)}</dt><dd><b>{offer.figure}</b> · {offer.breakdown.filter((l) => l.key !== "terrace").map((l) => `${t(l.label)} ${area(l.area)}`).join(" · ")}{calc.terrace ? ` · ${calc.terrace.label} ${area(calc.terrace.area)} (${t(c.terraceShort)})` : ""}</dd></div>
            <div><dt>{t(ts.levels)}</dt><dd>{floors.map((l) => `${t(l.label)} · ${height(l.height!, l.heightEvidence === "APPROXIMATE")}`).join(" · ")}</dd></div>
            <div><dt>{t(ts.cadastre)}</dt><dd>{number}</dd></div>
            {premises.length ? <div><dt>{t(ts.premisesCadastre)}</dt><dd>{premises.join(" · ")}</dd></div> : null}
          </dl>
        </div>
        <aside className="ts-cover__side">
          <p className="db-label ts-cover__label">{t(ts.register)}</p>
          <ol className="ts-register">
            <li><b>01</b><div><h3>{t(ts.documents.proposal)}</h3><p>{t(ts.documents.proposalNote).replace("{pages}", String(m20Commercial.offer.pages))}</p></div></li>
            <li><b>02</b><div><h3>{t(ts.documents.ground)}</h3><p>{t(ts.documents.groundNote)}</p></div></li>
            <li><b>03</b><div><h3>{t(ts.documents.lower)}</h3><p>{t(ts.documents.lowerNote)}</p></div></li>
            <li className="is-this"><b>04</b><div><h3>{t(ts.documents.sheet)}</h3><p>{t(ts.documents.sheetNote).replace("{pages}", String(total))}</p></div></li>
          </ol>
          <div className="ts-cover__q">
            <p className="db-label">{t(ts.questions)}</p>
            <p>{t(ts.questionsText)}</p>
            <p><a href={contactLinks.email}>{t(company.email.value)}</a> · <a href={contactLinks.mobile}>{t(company.mobile.value)}</a> · <a href={contactLinks.landline}>{t(company.landline.value)}</a></p>
          </div>
        </aside>
        {foot(1)}
      </section>

      {/* 02 · THE TECHNICAL PASSPORT — the key facts, the two sides, the engineering systems */}
      <section className="db-page ob-page ts-pass">
        <div className="ts-pass__head">
          <DocKicker n={2}>{t(ts.passport)}</DocKicker>
          <h2 className="db-title ob-title">{lines(t(ts.passportTitle))}</h2>
        </div>
        <dl className="ts-facts">
          {facts.map((fact) => (
            <div key={fact.key}>
              <dt>{t(fact.name ?? fact.label)}</dt>
              <dd><span className="ts-facts__num">{fact.figure === "heights" ? heights : t(fact.figure)}<i>{t(fact.unit)}</i></span><span>{t(fact.label)}</span></dd>
            </div>
          ))}
          {parking ? <div><dt>{t(parking.title)}</dt><dd><span className="ts-facts__num">{t(parking.value).replace(/\D+$/, "")}<i>{t(parking.value).replace(/^\d+\s*/, "")}</i></span><span>{t(parking.text)}</span></dd></div> : null}
        </dl>
        {passport.sides ? (
          <div className="ts-sides">
            <p className="db-label">{t(passport.sides.title)}</p>
            <div className="ts-sides__row">
              {passport.sides.sides.filter((side) => publishable(side.evidence)).map((side, i) => (
                <div key={side.key} className={`ts-side is-${i === 0 ? "a" : "b"}`}>
                  <b>{t(side.name)}</b>
                  <ul>{side.items.map((item, j) => <li key={j}>{t(item)}</li>)}</ul>
                </div>
              ))}
              <div className="ts-sides__core">{t(passport.sides.core)}</div>
            </div>
            <p className="db-caption">{t(passport.sides.caption)}</p>
          </div>
        ) : null}
        <div className="ts-pass__eng">{groupBlock("engineering")}</div>
        {foot(2)}
      </section>

      {/* 03 · THE SPECIFICATION — logistics, access, toilets, fit-out; what we check for your format; the principle */}
      <section className="db-page ob-page ts-spec">
        <div className="ts-spec__head">
          <DocKicker n={3}>{t(ts.specTitle)}</DocKicker>
        </div>
        <div className="ts-spec__cols">
          <div>{groupBlock("logistics")}{groupBlock("sanitary")}</div>
          <div>{groupBlock("access")}</div>
          <div>{groupBlock("fitout")}</div>
        </div>
        {foot(3)}
      </section>

      {/* 04 · THE PROPERTY INFRASTRUCTURE — the eight cards of the site's technical drawer; what we check for your format; the principle */}
      <section className="db-page ob-page ts-ready">
        <div className="ts-ready__head">
          <DocKicker n={4}>{t(passport.ready.title)}</DocKicker>
        </div>
        <ul className="ts-cards">
          {cards.map((card) => (
            <li key={card.key}>
              <p className="db-label">{t(card.title)}</p>
              <b>{t(card.value)}</b>
              {card.lead ? <span className="ts-cards__lead">{t(card.lead)}</span> : null}
              <span>{t(card.text)}</span>
            </li>
          ))}
        </ul>
        <div className="ts-check">
          <p className="db-label">{t(passport.check.title)}</p>
          <p className="ts-check__lead">{t(passport.check.lead)}</p>
          <ul>{passport.check.items.map((item, i) => <li key={i}>{t(item)}</li>)}</ul>
          <p className="ts-check__capex">{t(passport.capex)}</p>
        </div>
        <p className="ts-principle">{t(passport.principle)}</p>
        {foot(4)}
      </section>

      {/* 04 · 05 · THE OFFICIAL PLANS ON TITLED SHEETS — the drawing large, the title block beside it */}
      {levels.map((level, i) => {
        const drawing = x.photos[level.drawing!.photo];
        const br = offer.breakdown.find((item) => item.key === level.key);
        const pdf = `https://www.megaparc.md${level.drawing!.pdf.replace(/^.*?\/assets/, "/assets")}`;
        const mark = locale === "en" ? level.mark.replace(/,/g, ".") : level.mark;
        return (
          <section key={level.key} className={`db-page ob-page ts-plan is-${level.key}`}>
            <figure className="ts-plan__drawing">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={printSrc(drawing.id)} alt={t(drawing.alt)} />
            </figure>
            <aside className="ts-block">
              <DocKicker n={5 + i}>{`${t(ts.plans)} · ${mark}`}</DocKicker>
              <h2 className="db-title ts-block__title">{t(level.label)}</h2>
              <dl className="ts-block__rows">
                <div><dt>{t(ts.titleBlock.project)}</dt><dd>{project.name} · {t(o.coverPlace)}</dd></div>
                <div><dt>{t(ts.titleBlock.source)}</dt><dd>{level.key === "lower" ? t(ts.titleBlock.sourceLower) : t(ts.titleBlock.sourceGround)}</dd></div>
                <div><dt>{t(ts.titleBlock.scale)}</dt><dd>{t(ts.titleBlock.scaleNote)}</dd></div>
                {br ? <div><dt>{t(ts.titleBlock.areas)}</dt><dd><b>{unitOf(area(br.area))}{N}{sq}</b>{br.useful ? ` · ${area(br.useful)} ${r.commercial[locale]}` : ""}{br.height ? ` · ${height(br.height, br.heightEvidence === "APPROXIMATE")}` : ""}</dd></div> : null}
              </dl>
              <p className="db-label ob-rule-label">{t(o.schedule)}</p>
              <ul className="ob-rooms">
                {level.zones.filter((zone) => zone.no).map((zone) => (
                  <li key={zone.key}><b>{zone.no}</b><span>{t(zone.label)}</span><i>{zone.area ? area(zone.area) : ""}</i></li>
                ))}
              </ul>
              <p className="db-caption ts-block__pdf"><a href={pdf}>{r.openPlan[locale]} →</a></p>
            </aside>
            {foot(5 + i)}
          </section>
        );
      })}
    </main>
  );
}
