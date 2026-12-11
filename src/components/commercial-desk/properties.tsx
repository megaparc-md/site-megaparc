"use client";

import Link from "next/link";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { Chip, Empty, PageHead } from "@/components/commercial-desk/ui";
import { useFmt } from "@/components/commercial-desk/labels";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import { PortfolioStructure } from "@/components/commercial-desk/objects-structure";
import { isPropertyTab, nextStepOf, PropertyCard } from "@/components/commercial-desk/property-card";
import { usePropertyText } from "@/components/commercial-desk/property-text";
import { setAddress, useQuery } from "@/components/visit-planner/use-store";
import type { DealStage } from "@/lib/visits/engine";
import type { AreaKind, DeskTerms } from "@/data/commercial-register";

/**
 * COMMERCIAL DESK — «ОБЪЕКТЫ» (OWNER «PREMIUM REAL ESTATE WORKSPACE» §10, 04.12.2026). The properties the commercial department works
 * with, each identified by its own photograph. Every characteristic (place, area, status, what is on offer, availability) is read on
 * the server page from the same property records the website publishes — never typed again, never a figure the site does not show;
 * the commercial activity (clients in work, negotiations, coming viewings) is counted from the employee's own record. A property
 * without online booking says so plainly: the Desk keeps its enquiries and viewings only for properties with the planner.
 */
type Localized = { ro: string; ru: string; en: string };
/**
 * the property's place in the portfolio (session 22, the property register — filled in properties-data.ts; «Главная», 09.12.2026).
 * Every state is said apart and never replaced by a zero: «fully-let» (occupied = the property's area), «on-request» (the owner does not
 * publish the free area), «offered» (the sum of the published AVAILABLE_NOW spaces — alternative layouts of one space never added up).
 * `upcoming` = the published AVAILABLE_FROM_DATE spaces; `null` for the whole field = the property is not in the register («нет данных»).
 * The building area is the owner's figure, never the registered (cadastral) area. Negotiations are the Desk's record, never here.
 */
export type DeskPortfolio = {
  buildingArea: number;
  occupied: number;
  free: { state: "offered"; area: number } | { state: "fully-let" } | { state: "on-request" };
  upcoming: { from: string; area: number | null; provisional: boolean; scheduledVacancy: boolean }[];
  source: Localized;
  asOf: string;
};
export type DeskProperty = {
  slug: string;
  name: string;
  place: Localized;
  size: Localized;
  status: Localized;
  /** the card photograph of the property (base path applied) — null when the site has none */
  image: string | null;
  /** the planner is open for this property (the Desk keeps its enquiries and viewings) */
  online: boolean;
  pageHref: Localized;
  plannerHref: Localized | null;
  /** the published offer of the property: the units the website shows, with the website's own wording */
  spaces: { id: string; code: string; unit: Localized; area: Localized | null; availability: Localized;
    /** for the advert check (08.12.2026): the published area in m² and, where the site publishes rates, the charged area and the
     *  preliminary monthly rent in EUR excl. VAT — null when the site publishes none */
    areaValue?: number | null; chargedArea?: number | null; monthly?: number | null;
    /** the published levels of the unit (09.12.2026: the area ladder of the ads section) — `charged` = the level enters the rent */
    levels?: { key: string; label: Localized; area: number; charged: boolean }[] | null;
    /** the published rates of the unit (09.12.2026: LinkedIn posts read them, never typed again) — the rate shown and its wording; null when none */
    rates?: { key: string; rate: number; text: Localized }[] | null }[];
  /** the approved commercial terms of the object (src/data/commercial-register.ts, 09.12.2026) — null when the object has none */
  terms?: DeskTerms | null;
  /** the portfolio figures of «Главная» (session 22) — absent or null: «нет данных» in every column */
  portfolio?: DeskPortfolio | null;
  /** the register's areas by kind (D6, session 22) — absent: no block; never summed into one «area» */
  areas?: DeskArea[];
  /** alternative configurations of one space (M9: the whole floor · block A · block B) — never added up; absent: no block */
  configurations?: DeskConfiguration[];
  /** the register's commercial terms and the versions they were approved in — absent: no block */
  termsDetail?: DeskTermsDetail;
};

/** one area figure of the commercial register (src/data/commercial-register.ts › AreaFigure); the kind's words: AREA_KINDS */
export type DeskArea = {
  key: string; kind: AreaKind; value: number; label: Localized; evidence: "OWNER_CONFIRMED" | "PROVISIONAL";
  /** the OWNER decision and its date (YYYY-MM-DD) that approved the figure */
  decision: string; date: string;
  /** may an external advert (999.md, LinkedIn) name it — false: internal only («не для объявлений») */
  external: boolean;
};
/** `space` = the id of the space in `spaces`; the options are alternatives of that one space */
export type DeskConfiguration = { space: string; options: { key: string; label: Localized; area: number | null; note: Localized | null }[] };
/** RegisterTerms + the versions (stage 1: the current one only) and whether the figures still match the approved fingerprint */
export type DeskTermsDetail = {
  rates: "published" | "on-request"; depositMonths: number | null; feePercentOfUtilities: number;
  leaseTermYears: [number, number]; leaseTermExtendedYears: number; indexation: "annual"; availableFrom: string | null;
  versions: { n: number; date: string; decision: string }[];
  current: boolean;
};

const ACTIVE: DealStage[] = ["visit_planned", "visited", "offer_sent", "negotiation"];

export function Properties({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const { state, now } = ctx;
  const t = useDeskText();
  const lang = useDeskLang();
  const p = t.properties;
  const fmt = useFmt();
  const pt = usePremiumText().property;
  const x = usePropertyText();
  // the property card over the section (OWNER §6): the address carries it — ?property=<slug>&ptab=<tab> — so «Главная» can open it too
  const params = new URLSearchParams(useQuery());
  const opened = properties.find((item) => item.slug === params.get("property")) ?? null;
  const ptab = params.get("ptab");
  const openCard = (slug: string) => setAddress({ query: { property: slug, ptab: null } });
  return (
    <>
      <PageHead eyebrow={t.nav.properties} title={p.title} lead={p.lead} />
      {properties.length ? (
        <div className="cd-props">
          {properties.map((item) => {
            const clients = state.clients.filter((client) => client.propertyId === item.slug && !["won", "lost"].includes(client.stage)).length;
            const deals = state.clients.filter((client) => client.propertyId === item.slug && ACTIVE.includes(client.stage)).length;
            const ahead = state.visits.filter((visit) => visit.propertyId === item.slug && ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= now).sort((a, b) => a.startUtc - b.startUtc);
            const visits = ahead.length;
            const occupancy = item.portfolio && item.portfolio.buildingArea > 0 ? item.portfolio.occupied / item.portfolio.buildingArea : null;
            const free = !item.portfolio ? x.overview.noRecord : item.portfolio.free.state === "offered" ? `${fmt.number(item.portfolio.free.area)} ${x.m2}` : item.portfolio.free.state === "fully-let" ? x.overview.fullyLet : x.overview.onRequest;
            const potential = item.spaces.reduce((sum, space) => sum + (space.monthly ?? 0), 0);
            const potentialText = potential > 0 ? new Intl.NumberFormat(fmt.intl, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(potential) : x.terms.onRequest;
            const commercial = {
              ru: { occupancy: "Заполняемость", free: "Свободно сейчас", potential: "Арендный потенциал", negotiations: "Связанные переговоры", actions: "Действия по объекту", potentialNote: "предварительно · не доход" },
              ro: { occupancy: "Grad de ocupare", free: "Liber acum", potential: "Potențial de închiriere", negotiations: "Negocieri asociate", actions: "Acțiuni pentru proprietate", potentialNote: "preliminar · nu este venit" },
              en: { occupancy: "Occupancy", free: "Available now", potential: "Leasing potential", negotiations: "Related negotiations", actions: "Property actions", potentialNote: "preliminary · not income" },
            }[lang];
            // the next step of the card (premium UI pass, 09.12.2026): what waits for the department on this property — the same rule as the property card
            const next = nextStepOf(ctx, item, { pt, calendar: p.calendar }, fmt);
            return (
              <article key={item.slug} className={`cd-prop-card${item.online ? " is-online" : ""}`}>
                <div className="cd-prop-card__media">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the card derivative is already sized (scripts/photo-grade.mjs) */}
                  {item.image ? <img src={item.image} alt="" loading="lazy" decoding="async" /> : <span className="cd-prop-card__placeholder"><Icon name="building" size={28} /><span>{item.name}</span></span>}
                  <span className={`cd-prop-card__badge${item.online ? " is-on" : ""}`}><Icon name={item.online ? "checkCircle" : "dot"} size={14} />{item.online ? p.online : p.offline}</span>
                  <div className="cd-prop-card__identity">
                    <p className="cd-prop-card__place"><Icon name="map" size={14} />{item.place[lang]}</p>
                    <h2 className="cd-prop-card__name"><button type="button" className="cd-prop-card__open" onClick={() => openCard(item.slug)}>{item.name}</button></h2>
                    <p className="cd-prop-card__status">{item.status[lang]}</p>
                  </div>
                </div>
                <div className="cd-prop-card__body">
                  <dl className="cd-prop-card__commercial">
                    <div className="is-lead"><dt>{pt.area}</dt><dd className="cd-mono">{item.size[lang]}</dd></div>
                    <div><dt>{commercial.occupancy}</dt><dd>{occupancy === null ? x.overview.noRecord : fmt.percent(occupancy)}</dd></div>
                    <div><dt>{commercial.free}</dt><dd>{free}</dd></div>
                    <div><dt>{commercial.potential}</dt><dd className={`cd-mono${potential > 0 ? "" : " is-text"}`}>{potentialText}<small>{potential > 0 ? commercial.potentialNote : null}</small></dd></div>
                    <div><dt>{commercial.negotiations}</dt><dd>{deals}<small>{p.clients}: {clients}</small></dd></div>
                    <div><dt>{p.visits}</dt><dd>{visits}</dd></div>
                  </dl>
                  <div className="cd-prop-card__offer">
                    <p className="cd-eyebrow">{p.offered}</p>
                    {item.spaces.length ? (
                      <ul>
                        {item.spaces.map((space) => (
                          <li key={space.id}><span className="cd-mono cd-prop-card__code">{space.code}</span><span className="cd-prop-card__unit">{space.unit[lang]}</span>{space.area ? <b className="cd-mono">{space.area[lang]}</b> : null}<span className="cd-prop-card__avail"><Chip tone="info" icon="dot" label={space.availability[lang]} /></span></li>
                        ))}
                      </ul>
                    ) : <p className="cd-prop-card__none"><Chip tone="neutral" icon="dot" label={pt.noOffer} /></p>}
                  </div>
                  <div className={`cd-prop-card__next is-${next.tone}`}>
                    <p className="cd-prop-card__next-label">{pt.next}</p>
                    <p className="cd-prop-card__next-text"><Icon name={next.icon} size={16} /><span>{next.text}</span></p>
                    {next.action ? <button type="button" className="cd-btn is-secondary is-sm" onClick={((hash) => () => setAddress({ hash }))(next.action.hash)}>{next.action.label}<Icon name="arrowRight" size={16} /></button> : null}
                  </div>
                  {/* the figures of every property — commercial work never depends on online booking */}
                  <div className="cd-prop-card__actions">
                    <button type="button" className="cd-btn is-secondary" onClick={() => openCard(item.slug)}><Icon name="building" size={16} /><span>{x.open}</span></button>
                    <details className="cd-prop-card__more">
                      <summary className="cd-btn is-tertiary"><Icon name="more" size={16} /><span>{t.shell.more}</span></summary>
                      <div className="cd-prop-card__menu" aria-label={commercial.actions}>
                        <Link href={item.pageHref[lang]} target="_blank" rel="noopener"><Icon name="external" size={16} /><span>{p.page}</span></Link>
                        {next.action?.hash === "calendar" ? null : <button type="button" onClick={() => setAddress({ hash: "calendar" })}><Icon name="calendar" size={16} /><span>{p.calendar}</span></button>}
                        {item.plannerHref ? <Link href={item.plannerHref[lang]} target="_blank" rel="noopener"><Icon name="eye" size={16} /><span>{p.planner}</span></Link> : null}
                      </div>
                    </details>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : <Empty text={t.common.emptyHere} icon="building" />}
      {/* the portfolio at a glance (PRODUCT EXCELLENCE, 11.12) — after the buildings (RM takeover: the architecture leads, the analysis follows):
          occupied · offered now · vacant without an offer, per property — a row opens its card */}
      <PortfolioStructure properties={properties} onOpen={openCard} />
      {/* the activity of each card is counted only within the employee's scope — the same set every other section shows */}
      <p className="cd-muted cd-muted--note"><Icon name="alert" size={14} />{p.deskOnly}</p>
      {opened ? <PropertyCard ctx={ctx} item={opened} tab={isPropertyTab(ptab) ? ptab : "overview"} /> : null}
    </>
  );
}
