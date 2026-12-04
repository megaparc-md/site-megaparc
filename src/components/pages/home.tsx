import Link from "next/link";
import { BrandArcs } from "@/components/brand-arcs";
import { OperatorProof } from "@/components/operator-proof";
import { MaskTitle } from "@/components/experience";
import { PageShell } from "@/components/page-shell";
import { LanguageEntry } from "@/components/language-entry";
import { ArtImage } from "@/components/primitives";
import { Figure, NB, R3Label, R3Link, ValueSequence, projectState, r3Href, viewableNow } from "@/components/r3";
import { Icon } from "@/components/ui";
import { getProject, spaceArea, spacesFor } from "@/content/source";
import { itemHref, leaseRequestsClosed, leasingOnRequest, leasingProjects, portfolioCategories, portfolioCounts, waitlistHref, waitlistLabel } from "@/lib/portfolio";
import { company, contactLinks, portfolioFigures } from "@/data/demo-content";
import { businessStatement, positioning } from "@/lib/business";
import { noPrice } from "@/lib/leasing";
import { historyCopy, teaserImage } from "@/lib/history";
import { localePath, publicAsset, type SiteLocale } from "@/lib/site-data";

/**
 * HOME — R3.2 «REFERENCE-LED ART DIRECTION» (OWNER 2026-11-10). Seven deliberate editorial scenes:
 * FINMENTOR editorial discipline (one idea per scene, the claim followed by its evidence) · Yellow Tree investment
 * authority · Inamstro real-estate scale (buildings are the content) · Moscova 20 decision depth (derived statuses).
 *   01 hero — one architectural composition: positioning line, the approved headline, the OWNER business sentence,
 *      two quiet typographic paths (Investment · Leasing);
 *   02 positioning — one large statement, then the confirmed evidence (10 939 m² · 04 · 5,05 ha · group years);
 *   03 projects — one large scene (Dacia 31) → one secondary (Moscova 20) → one large scene (VATRA), the rest as an index;
 *   04 investment — Acquire · Develop · Operate · Reinvest as one typographic sequence on real projects;
 *   05 leasing — what can be leased now, and what comes next, read from the status model;
 *   06 history — one large year, the short story (an archival frame only where approved);
 *   07 two direct actions.
 * Strong photograph = large, weak photograph = small (Moscova 9, Creangă 78), rejected photograph = never.
 */
const copy = {
  ro: {
    heroTitle: ["De la investiție", "la un imobil", "în exploatare."],
    invest: "Investiții",
    lease: "Închiriere",
    statement: "Investim capital în active reale — și răspundem pentru rezultatele lor.",
    statementNote: "Clădirile și terenurile aparțin MEGAPARC: le dezvoltăm, le exploatăm și le închiriem noi înșine.",
    area: "suprafața imobilelor în exploatare",
    operating: "imobile în exploatare",
    land: "terenuri pentru dezvoltare",
    years: "ani de experiență antreprenorială",
    assetsLabel: "Proiecte",
    assetsTitle: "Proprietățile MEGAPARC.",
    open: "Vedeți imobilul",
    openProject: "Vedeți proiectul",
    all: "Toate proiectele",
    valueLabel: "Investiții",
    valueTitle: "De la teren la clădirea în exploatare.",
    valueLink: "Investiții și parteneriat",
    leaseLabel: "Închiriere",
    leaseTitle: "Ce se poate închiria.",
    nowTitle: "Se poate vedea acum",
    soonTitle: "Deschiși pentru propuneri",
    leaseAll: "Toate spațiile disponibile",
    historyLabel: "Istoric",
    historyCta: "Citiți istoria",
    historyRule: "MEGAPARC a fost fondată în 2005. Anii de dinainte sunt istoria grupului.",
    nextLabel: "Pasul următor",
    owner: "Am un imobil sau un teren",
    ownerNote: "Analizăm achiziția imobilului sau dezvoltarea lui în parteneriat.",
    tenant: "Am nevoie de un spațiu comercial",
    tenantNote: "Spații în clădirile noastre — cu verificare tehnică înainte de semnarea contractului.",
    partnership: "Discutați un parteneriat",
  },
  ru: {
    heroTitle: [`От${NB}инвестиции`, `до${NB}действующего`, `объекта недвижимости.`],
    invest: "Инвестиции",
    lease: "Аренда",
    statement: `Мы вкладываем капитал в${NB}реальные объекты${NB}— и${NB}отвечаем за${NB}результат.`,
    statementNote: `Здания и${NB}земля принадлежат MEGAPARC: мы сами их развиваем, эксплуатируем и${NB}сдаём в${NB}аренду.`,
    area: "площадь действующих объектов",
    operating: "действующих объекта",
    land: "земли под\u00a0развитие",
    years: "лет предпринимательского опыта",
    assetsLabel: "Проекты",
    assetsTitle: "Недвижимость MEGAPARC.",
    open: "Смотреть объект",
    openProject: "Смотреть проект",
    all: "Все проекты",
    valueLabel: "Инвестиции",
    valueTitle: `От${NB}участка до${NB}действующего здания.`,
    valueLink: `Инвестиции и${NB}партнёрство`,
    leaseLabel: "Аренда",
    leaseTitle: `Что можно арендовать.`,
    nowTitle: "Можно посмотреть сейчас",
    soonTitle: "Открыты к\u00a0предложениям",
    leaseAll: "Все свободные помещения",
    historyLabel: "История",
    historyCta: "Читать историю",
    historyRule: `MEGAPARC основана в${NB}2005${NB}году. Годы до${NB}этого${NB}— история группы.`,
    nextLabel: "Следующий шаг",
    owner: `У${NB}меня есть объект или${NB}земля`,
    ownerNote: `Рассмотрим покупку объекта или совместный проект развития.`,
    tenant: `Мне нужно коммерческое помещение`,
    tenantNote: `Помещения в${NB}наших зданиях${NB}— с${NB}технической проверкой до${NB}подписания договора.`,
    partnership: "Обсудить партнёрство",
  },
  en: {
    heroTitle: ["From investment", "to an operating", "property."],
    invest: "Investment",
    lease: "Leasing",
    statement: "We invest in real assets — and take responsibility for how they perform.",
    statementNote: "The buildings and land belong to MEGAPARC: we develop, operate and lease them ourselves.",
    area: "operating property area",
    operating: "operating properties",
    land: "land for development",
    years: "years of entrepreneurial experience",
    assetsLabel: "Projects",
    assetsTitle: "MEGAPARC properties.",
    open: "View the property",
    openProject: "View the project",
    all: "All projects",
    valueLabel: "Investment",
    valueTitle: "From a plot of land to an operating building.",
    valueLink: "Investment and partnership",
    leaseLabel: "Leasing",
    leaseTitle: "What you can lease.",
    nowTitle: "Available to view now",
    soonTitle: "Open to proposals",
    leaseAll: "All available spaces",
    historyLabel: "History",
    historyCta: "Read the history",
    historyRule: "MEGAPARC was founded in 2005. The years before are the group's history.",
    nextLabel: "Next step",
    owner: "I have a property or land",
    ownerNote: "We'll consider buying the property or developing it with you.",
    tenant: "I need commercial space",
    tenantNote: "Space in our own buildings — with a technical check before you sign.",
    partnership: "Discuss a partnership",
  },
} as const;

const groupYears = Math.floor((2026 - 1991) / 5) * 5;

export function HomePage({ locale }: { locale: SiteLocale }) {
  const c = copy[locale];
  const p = (path: string) => localePath(locale, path);
  const dacia = getProject("dacia-31")!;
  const m20 = getProject("moscova-20")!;
  const vatra = getProject("vatra")!;
  const leasing = leasingProjects();
  const counts = portfolioCounts();
  /** the index after the three large scenes: the other leasing buildings, then the two other categories (R3.3 §5) */
  const indexLeasing = leasing.filter((project) => project.slug !== m20.slug);
  const m20State = projectState(m20, locale);
  // R4 §13 — the leasing hierarchy from the status model: viewable now (an available unit, or a building that can be visited
  // today — Dacia 31 on request) · upcoming (occupied until a date — Moscova 9) · fully let (Creangă 78, a waiting list)
  const offers = leasing.map((project) => {
    const unit = spacesFor(project.slug)[0] ?? null;
    const state = projectState(project, locale);
    const now = unit ? viewableNow(unit) : Boolean(leasingOnRequest[project.slug]);
    return { project, unit, state, now, full: state.tone === "full" };
  });
  const offersNow = offers.filter((offer) => !offer.full && offer.now);
  const offersSoon = offers.filter((offer) => !offer.full && !offer.now);
  const offersFull = offers.filter((offer) => offer.full);
  const evidence = [
    { value: portfolioFigures.operating.value[locale], label: c.operating },
    { value: portfolioFigures.land.value[locale], label: c.land },
    { value: `${groupYears}+`, label: c.years },
  ];

  return (
    <PageShell locale={locale} variant="solid" experience mainClassName="r3-page r3-home r32-home r4-page r4-home">
      {/* OWNER «PREMIUM LANGUAGE ENTRY EXPERIENCE» (2026-11-12): the first direct visit offers the language once — preview concept, never in production */}
      <LanguageEntry locale={locale} />
      {/* 01 HERO — R3.3.1 §1: architecture leads with the typography. The strongest real MEGAPARC exterior — Dacia 31, the
          whole building in its park — in an intentional split (58 % from 1280 px; on top, 45–67 % of the viewport below);
          the frame is chosen so the building is never cut. cv-hero-plaza stays OWNER REJECTED. */}
      <section className="r3-hero r32-hero r33-hero r331-hero" id="home" data-xp-hero>
        <figure className="r331-hero__media">
          <ArtImage media={dacia.media!} alt={`${dacia.name} — ${dacia.format[locale]}, ${dacia.city[locale]}`} priority sizes="(min-width: 1280px) 58vw, 100vw" position="52% 54%" />
          <figcaption className="r331-hero__caption">{dacia.name} · {dacia.city[locale]}</figcaption>
        </figure>
        <div className="r3-shell r3-hero__inner r331-hero__copy">
          <R3Label tone="light">{positioning[locale]}</R3Label>
          <MaskTitle as="h1" className="r3-display r3-hero__title" lines={[...c.heroTitle]} />
          <div className="r3-hero__foot" data-reveal>
            <p className="r3-hero__sub">{businessStatement[locale]}</p>
            <nav className="r32-paths" aria-label={`${c.invest} · ${c.lease}`}>
              <Link href={p("/partnership")} className="r32-path">{c.invest}<Icon size={20} /></Link>
              <Link href={`${p("/leasing")}#available`} className="r32-path">{c.lease}<Icon size={20} /></Link>
            </nav>
          </div>
        </div>
      </section>

      {/* 02 POSITIONING — one statement, then its evidence (FINMENTOR: claim → proof) */}
      <section className="r3-sec r3-sec--ivory r32-position" id="position">
        <div className="r3-shell">
          <p className="r32-position__statement" data-reveal>{c.statement}</p>
          <p className="r3-lead r32-position__note" data-reveal>{c.statementNote}</p>
          <div className="r32-proof" data-reveal>
            <p className="r32-proof__lead">
              <Figure className="r32-proof__value" value={portfolioFigures.area.value[locale]} />
              <span className="r32-proof__label">{c.area}</span>
            </p>
            <dl className="r32-proof__row">
              {evidence.map((figure) => (
                <div key={figure.label}>
                  <dt>{figure.label}</dt>
                  <dd><Figure value={figure.value} /></dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 03 PROJECTS — architecture first: one large scene → one secondary → one large scene, the rest as an index */}
      <section className="r3-sec r3-sec--ivory r3-sec--flush-top r3-assets r32-assets" id="projects">
        <div className="r3-shell r3-head" data-reveal>
          <R3Label>{c.assetsLabel}</R3Label>
          <h2 className="r3-title">{c.assetsTitle}</h2>
        </div>
        <div className="r3-shell r3-second">
          <Link href={p(`/projects/${m20.slug}`)} className="r3-second__media" data-reveal tabIndex={-1} aria-hidden="true">
            <ArtImage media={m20.media!} variant="card" alt="" sizes="(min-width: 900px) 58vw, 100vw" />
          </Link>
          <div className="r3-second__copy" data-reveal>
            <h3 className="r3-second__name"><Link href={p(`/projects/${m20.slug}`)}>{m20.name}</Link></h3>
            <p className="r3-second__line">{m20.line[locale]}</p>
            <p className={`r3-state is-${m20State.tone}`}>{m20State.text}</p>
            <R3Link href={p(`/projects/${m20.slug}`)}>{c.open}</R3Link>
          </div>
        </div>
        <Link href={p(`/projects/${vatra.slug}`)} className="r32-scene" data-reveal>
          <figure className="r32-scene__media">
            <ArtImage media={{ ...vatra.media!, mobile: vatra.media!.wide }} variant="wide" alt={`${vatra.name} — ${vatra.format[locale]}`} sizes="100vw" position="52% 58%" />
          </figure>
          <span className="r3-shell r32-scene__copy">
            <span className="r32-scene__name">{vatra.name}</span>
            <span className="r32-scene__meta">{vatra.format[locale]} · {vatra.card.status[locale]}</span>
            <span className="r3-more">{c.openProject}<Icon size={16} /></span>
          </span>
        </Link>
        <ol className="r3-shell r3-index r32-index" data-reveal>
          {indexLeasing.map((project) => {
            const state = projectState(project, locale);
            return (
              <li key={project.slug}>
                <Link href={p(`/projects/${project.slug}`)}>
                  <span className="r3-index__name">{project.name}</span>
                  <span className="r3-index__meta">{project.format[locale]}</span>
                  <span className={`r3-index__state is-${state.tone}`}>{state.text}</span>
                  {project.media ? (
                    <span className="r3-index__peek" aria-hidden="true">
                      <ArtImage media={project.media} variant="card" alt="" sizes="22rem" />
                    </span>
                  ) : null}
                  <Icon size={20} />
                </Link>
              </li>
            );
          })}
          {portfolioCategories.filter((category) => category.key !== "leasing").map((category) => (
            <li key={category.key}>
              <Link href={itemHref(locale, null, category.anchor)}>
                <span className="r3-index__name">{category.label[locale]}</span>
                <span className="r3-index__meta">{category.lead[locale]}</span>
                <span className="r3-index__state">{String(counts[category.key]).padStart(2, "0")}</span>
                <Icon size={20} />
              </Link>
            </li>
          ))}
        </ol>
        <div className="r3-shell r3-assets__foot">
          <R3Link href={p("/projects")}>{c.all} · {String(counts.leasing + counts.land + counts.development).padStart(2, "0")}</R3Link>
        </div>
      </section>

      {/* 04 INVESTMENT — one statement, then Acquire · Develop · Operate · Reinvest as one sequence on real projects */}
      <section className="r3-sec r3-sec--ink r3-value r32-value" id="value">
        <div className="r3-shell">
          <div className="r3-head r3-head--light" data-reveal>
            <R3Label tone="light">{c.valueLabel}</R3Label>
            <h2 className="r3-title">{c.valueTitle}</h2>
          </div>
          <ValueSequence locale={locale} tone="dark" />
          <div className="r32-value__foot" data-reveal>
            <R3Link href={p("/partnership")} tone="light" large>{c.valueLink}</R3Link>
          </div>
        </div>
        {/* the brand arcs, once on the page: the bottom of the dark investment scene (Brand Guidelines «Brand Graphics», on a dark ground) */}
        <BrandArcs className="brand-arcs--section" />
      </section>

      {/* 05 LEASING — the leasing portfolio (R3.3 §5): four buildings, each with its own status — never copied */}
      <section className="r3-sec r3-sec--paper r32-lease" id="leasing">
        <div className="r3-shell r32-lease__grid">
          <div className="r32-lease__head" data-reveal>
            <R3Label>{c.leaseLabel}</R3Label>
            <h2 className="r3-title">{c.leaseTitle}</h2>
            <p className="r3-lead">{noPrice[locale]}</p>
            <R3Link href={`${p("/leasing")}#available`}>{c.leaseAll}</R3Link>
          </div>
          <div className="r32-lease__list">
            {/* R4 (OWNER overnight mandate §13): available now leads, upcoming follows; a fully let building never competes */}
            {[{ key: "now", items: offersNow, title: c.nowTitle }, { key: "soon", items: offersSoon, title: c.soonTitle }].map((group) =>
              group.items.length ? (
                <div key={group.key} className={`r32-lease__group r4-lease__group r4-lease__group--${group.key}`} data-reveal>
                  <p className={`r4-lease__when is-${group.key}`}>{group.title}<small>{String(group.items.length).padStart(2, "0")}</small></p>
                  <ul>
                    {group.items.map(({ project, unit, state }) => {
                      const area = unit ? spaceArea(unit, locale) : null;
                      return (
                        <li key={project.slug}>
                          <Link href={p(`/projects/${project.slug}`)} className="r32-offer">
                            <span className="r32-offer__media" aria-hidden="true">
                              {project.media ? <ArtImage media={project.media} variant="card" alt="" sizes="9rem" /> : null}
                            </span>
                            <span className="r32-offer__name">{project.name}</span>
                            <span className="r32-offer__unit">{unit ? unit.unit[locale] : project.format[locale]}{area ? <> · <Figure value={area} /></> : null}</span>
                            <span className={`r3-state is-${state.tone}`}>{state.text}</span>
                            <Icon size={20} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null,
            )}
            {offersFull.length ? (
              <p className="r4-lease__full" data-reveal>
                {offersFull.map(({ project, state }, i) => (
                  <span key={project.slug}>{i ? " · " : ""}{project.name} — {state.text}{leaseRequestsClosed.has(project.slug) ? null : <> · <Link href={waitlistHref(locale, project.slug)}>{waitlistLabel[locale]}</Link></>}</span>
                ))}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* OPERATOR PROOF — renders nothing until a brand passes the triple gate (OWNER «THIRD-PARTY BRAND SAFETY LOCK», 2026-11-11) */}
      <OperatorProof locale={locale} />

      {/* 06 HISTORY — one large year, the short story; an archival frame only where approved */}
      <section className={`r3-sec r3-sec--ivory r3-heritage r32-heritage${teaserImage.home ? "" : " r3-heritage--type"}`} id="history">
        {teaserImage.home ? (
          <figure className="r3-heritage__media" data-reveal>
            <picture>
              <source media="(min-width: 721px)" srcSet={publicAsset(`/assets/history/${teaserImage.home}.webp`)} />
              <img src={publicAsset(`/assets/history/${teaserImage.home}-mobile.webp`)} alt="" loading="lazy" decoding="async" />
            </picture>
          </figure>
        ) : null}
        <p className="r3-heritage__year" aria-hidden="true" data-reveal>1991</p>
        <div className="r3-heritage__copy" data-reveal>
          <R3Label>{c.historyLabel}</R3Label>
          <h2 className="r3-title r3-heritage__title">{historyCopy.title[locale].join(" ")}</h2>
          <p className="r3-lead">{historyCopy.lead[locale]}</p>
          <p className="r3-heritage__rule">{c.historyRule}</p>
          <R3Link href={p("/history")} large>{c.historyCta}</R3Link>
        </div>
      </section>

      {/* 07 NEXT — two direct actions, large and calm */}
      <section className="r3-sec r3-sec--stone r3-next" id="next">
        <div className="r3-shell">
          <R3Label>{c.nextLabel}</R3Label>
          <div className="r3-next__grid">
            <Link className="r3-next__action" href={p("/offer")} data-reveal>
              <span className="r3-next__title">{c.owner}</span>
              <span className="r3-next__note">{c.ownerNote}</span>
              <Icon size={28} />
            </Link>
            <Link className="r3-next__action" href={`${p("/leasing")}#available`} data-reveal>
              <span className="r3-next__title">{c.tenant}</span>
              <span className="r3-next__note">{c.tenantNote}</span>
              <Icon size={28} />
            </Link>
          </div>
          <ul className="r3-next__contacts">
            <li><a href={contactLinks.email}>{company.email.value[locale]}</a></li>
            <li><a href={contactLinks.mobile}>{company.mobile.value[locale]}</a></li>
            <li><a href={contactLinks.landline}>{company.landline.value[locale]}</a></li>
            <li><Link href={r3Href(locale, "/contact?subject=partnership#partnership")}>{c.partnership}</Link></li>
          </ul>
        </div>
      </section>
    </PageShell>
  );
}
