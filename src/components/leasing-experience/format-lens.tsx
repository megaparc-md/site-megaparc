import { FormatPicker } from "@/components/leasing-experience/format-picker";
import { LgHead, LgPhoto, ui } from "@/components/leasing-experience/parts";
import { Icon } from "@/components/ui";
import type { TemplateOffer } from "@/components/leasing-experience/offer";
import { company, contactLinks } from "@/data/demo-content";
import { calculatorHref, producerBlock } from "@/data/producer-retail";
import Link from "next/link";
import { publishable, type LeasingExperience, type LensFormat, type LensRef } from "@/data/leasing-experience-model";
import { isProductionEdition, localePath, publicAsset, type SiteLocale, numberLocale } from "@/lib/site-data";
import { formatAreaExact } from "@/content/source";
import { conceptFrameFor, m20ConceptFrames } from "@/data/moscova-20-media";

/**
 * SCENE — «КАКОЙ БИЗНЕС ВЫ РАССМАТРИВАЕТЕ?» (content: OWNER "FINAL VIEWING
 * CONVERSION PASS" + "LOCATION INTELLIGENCE …", 2026-11-06; art direction:
 * "FINAL ART DIRECTION & VISUAL CONVERSION PASS", 2026-11-09, §13–14). An
 * editorial selector, not tabs in a white box: the four formats as large
 * numbered words beside a large real interior; the chosen format changes the
 * photograph, the main question and the proof. Only one format is shown at a
 * time. Since OWNER «MOSCOVA 20 · VISUAL CORRECTION» (2026-11-24) nothing is
 * drawn over the photograph.
 * Card & air pass (2026-11-09, §10): the arguments «что говорит в пользу» as
 * short evidence cards (one thesis each, with «смотреть»), the checks «что
 * проверим вместе» apart and quieter beside the question.
 */

const target: Record<LensRef, { href: string; drawer?: string }> = {
  location: { href: "#location" },
  tech: { href: "#tech", drawer: "tech" },
  readiness: { href: "#readiness", drawer: "readiness" },
  plans: { href: "#plans" },
  photos: { href: "#photos" },
  capex: { href: "#capex" },
};

/** the caption under the clean photograph of a format (OWNER «MOSCOVA 20 · VISUAL CORRECTION», 2026-11-24) */
const photoLabel: Record<SiteLocale, string> = { ro: "Fotografia spațiului", ru: "Фото помещения", en: "Photograph of the space" };

/** the approximate height of a level, one decimal in the visitor's locale (≈ 3,0 · 3.0) — read from the unit record */
const height = (value: number | undefined, locale: SiteLocale) => (value ? value.toLocaleString(numberLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—");

function Pane({ x, format, locale, offer }: { x: LeasingExperience; format: LensFormat; locale: SiteLocale; offer: TemplateOffer }) {
  const l = x.lens;
  const o = format.overlay;
  const photo = o ? x.photos[o.photo] : undefined;
  // OWNER R10 §03: the levels of the scenario exist only where the unit record carries them (areas and heights never typed twice)
  const levels = format.levels ? (["ground", "lower"] as const).flatMap((key) => {
    const item = format.levels!.items[key];
    const level = offer.breakdown.find((entry) => entry.key === key);
    return item && level ? [{ key, item, level }] : [];
  }) : [];
  const levelNote = format.levels ? format.levels.note[locale].replace("{ground}", height(offer.breakdown.find((e) => e.key === "ground")?.height, locale)).replace("{lower}", height(offer.breakdown.find((e) => e.key === "lower")?.height, locale)) : "";
  return (
    <div className={`lg-lens__grid${format.advantages ? " has-advantages" : ""}${levels.length ? " has-levels" : ""}`}>
      {format.advantages ? (
        <div className="r10-adv">
          <p className="lg-label">{(format.advantagesTitle ?? l.evidenceTitle)[locale]}</p>
          <ol className="r10-adv__list">
            {format.advantages.map((item, i) => (
              <li key={item.title.en} className="r10-adv__card">
                <span className="r10-adv__no">{String(i + 1).padStart(2, "0")}</span>
                <strong className="r10-adv__title">{item.title[locale]}</strong>
                <span className="r10-adv__text">{item.text[locale]}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {/* no interior photograph yet: the same frame says where the organisation is shown — never a borrowed or repeated photo */}
      {!o || !photo ? (
        <figure className="lg-lens__visual">
          <div className="lg-lens__nophoto">
            <span className="lg-lens__nophoto-label">{l.scenarioNote[locale]}</span>
            <p className="lg-lens__nophoto-text">{l.noPhoto?.[locale] ?? ""}</p>
          </div>
        </figure>
      ) : (
      /* OWNER «MOSCOVA 20 · VISUAL CORRECTION» (2026-11-24): the clean original photograph — nothing drawn over it (no zones, dashed
         lines, numbered markers or labels); the format's question, arguments and checks beside it are unchanged. OWNER «FINAL MEDIA
         COMPOSITION» (2026-11-24): the store · showroom · client-office formats take the concept-interior frame of the promo film once it
         is delivered and approved (src/data/moscova-20-media.ts → m20ConceptFrames), labelled as a concept visualisation */
      conceptFrameFor(x.project, format.key) ? (() => {
        const frame = conceptFrameFor(x.project, format.key)!;
        return (
          <figure className="lg-lens__visual is-concept">
            <span className="lg-scene lg-lens__scene">
              <LgPhoto photo={{ id: `concept-${format.key}`, src: publicAsset(frame.src), small: publicAsset(frame.small), smallWidth: 960, width: frame.width, height: frame.height, alt: frame.alt, evidence: "OWNER_CONFIRMED", source: "OWNER — a concept-interior frame of the promo film, labelled as a concept visualisation" }} locale={locale} ratio={`${frame.width} / ${frame.height}`} sizes="(min-width: 1024px) 66vw, 100vw" className="lg-scene__photo" />
            </span>
            <figcaption className="lg-lens__caption"><span className="lg-lens__note">{m20ConceptFrames.label[locale]}</span></figcaption>
          </figure>
        );
      })() :
      <figure className="lg-lens__visual is-photo">
        <span className="lg-scene lg-lens__scene">
          <LgPhoto photo={photo} locale={locale} ratio={`${photo.width} / ${photo.height}`} sizes="(min-width: 1024px) 66vw, 100vw" className="lg-scene__photo" />
        </span>
        <figcaption className="lg-lens__caption"><span className="lg-lens__note">{photoLabel[locale]}</span></figcaption>
      </figure>
      )}
      <div className="lg-lens__ask">
        <p className="lg-lens__question">{format.question[locale]}</p>
        <a className="btn" href={offer.planner ?? "#viewing"} data-visit-planner={offer.planner ? "" : undefined} data-intent="viewing" data-format={format.label[locale]}><span>{x.cta || !offer.open ? offer.primary : ui.viewingPersonal[locale]}</span><Icon /></a>
        {/* OWNER R10 §05 + «P1 FINAL HOTFIX» (2026-11-15): the economics action opens the calculator v2.1 of the page's language */}
        {format.consult ? (
          <div className="r10-consult">
            <Link className="btn btn--ghost r10-consult__btn" href={calculatorHref(locale)} data-intent="producer-store"><span>{format.consult.label[locale]}</span><Icon name="up-right" /></Link>
            <p className="r10-consult__note">{format.consult.note[locale]} <a href={contactLinks.mobile}>{company.mobile.value[locale]}</a>{" ·"} <a href={contactLinks.landline}>{company.landline.value[locale]}</a></p>
            {/* the CFO-model prototype is OWNER preview only until its methodology is verified (R10 §04) */}
            {isProductionEdition ? null : <Link className="r10-consult__proto" href={`${localePath(locale, "/producer-economics")}/`}>{producerBlock.prototype[locale]}</Link>}
          </div>
        ) : null}
        <div className="lg-lens__checkwrap">
          <p className="lg-label">{(format.checksTitle ?? l.checksTitle)[locale]}</p>
          <ul className="lg-circles lg-lens__checks">
            {format.checks.map((check) => (
              <li key={check.en}>{check[locale]}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="lg-lens__proof">
        <p className="lg-label">{(format.evidenceTitle ?? l.evidenceTitle)[locale]}</p>
        <ul className="lg-lens__cards">
          {format.evidence.filter((item) => publishable(item.evidence)).map((item, i) => (
            <li key={item.text.en} className="lg-card lg-lens__card">
              <span className="lg-card__no">{String(i + 1).padStart(2, "0")}</span>
              <span className="lg-lens__cardtext">
                {item.title ? <strong className="lg-lens__cardtitle">{item.title[locale]}</strong> : null}
                {item.text[locale]}
              </span>
              <a href={target[item.ref].href} data-drawer={target[item.ref].drawer} className="lg-lens__see" aria-label={`${ui.see[locale]}: ${item.text[locale]}`}>{ui.see[locale]}</a>
            </li>
          ))}
        </ul>
        {format.closing && format.closingTitle ? (
          <div className="lg-lens__closing r10-closing">
            <p className="r10-closing__title">{format.closingTitle[locale]}</p>
            <p className="r10-closing__main">{format.closing[locale]}</p>
            {format.closingNote ? <p className="r10-closing__note">{format.closingNote[locale]}</p> : null}
          </div>
        ) : format.closing ? <p className="lg-lens__closing">{format.closing[locale]}</p> : null}
      </div>
      {levels.length ? (
        <div className="r10-levels">
          <div className="r10-levels__head">
            <p className="lg-label">{format.levels!.title[locale]}</p>
            <p className="r10-levels__caption">{format.levels!.caption[locale]}</p>
          </div>
          <ol className="r10-levels__list">
            {levels.map(({ key, item, level }) => (
              <li key={key} className={`r10-level is-${key}`}>
                <span className="r10-level__name">{level.label[locale]}</span>
                <span className="r10-level__area">{formatAreaExact(level.area, locale)}</span>
                <strong className="r10-level__title">{item.title[locale]}</strong>
                <span className="r10-level__text">{item.text[locale]}</span>
              </li>
            ))}
          </ol>
          <p className="r10-levels__note">{levelNote}</p>
        </div>
      ) : null}
    </div>
  );
}

/** the instruction above the format controls (OWNER selector redesign 2026-11-11) — what the buttons do, nothing about the business */
const pickHint: Record<SiteLocale, string> = {
  ro: "Alegeți formatul — scenariul de mai jos se actualizează.",
  ru: "Выберите формат\u00a0— сценарий ниже обновится.",
  en: "Choose a format — the scenario below updates.",
};

export function FormatLens({ x, offer, locale }: { x: LeasingExperience; offer: TemplateOffer; locale: SiteLocale }) {
  const l = x.lens;
  return (
    <section id="format" className="lg-sec lg-sec--white lg-lens" aria-labelledby="lg-format-title">
      <div className="xp-shell">
        <LgHead heading={l} locale={locale} id="lg-format-title" layout="split" />
        <FormatPicker
          label={l.title[locale]}
          hint={pickHint[locale]}
          formats={l.formats.map((format, i) => ({ key: format.key, no: String(i + 1).padStart(2, "0"), label: format.label[locale] }))}
          panes={l.formats.map((format) => <Pane key={format.key} x={x} format={format} locale={locale} offer={offer} />)}
        />
        {/* the closing statement lives in each format; a dataset without per-format closings keeps the section line */}
        <div className="lg-lens__foot" data-reveal>
          {l.formats.every((format) => format.closing) ? null : <p className="lg-lens__honesty">{l.honesty[locale]}</p>}
          <p className="lg-lens__regulated">{l.regulated[locale]}</p>
        </div>
      </div>
    </section>
  );
}
