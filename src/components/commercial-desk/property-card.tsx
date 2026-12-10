"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { useCmsSummary, type CmsSummary } from "@/components/commercial-desk/cms";
import { ApprovalChip, CategoryLabel } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { clientTitle, useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import { usePropertyText, type PropertyText } from "@/components/commercial-desk/property-text";
import type { DeskArea, DeskConfiguration, DeskProperty, DeskTermsDetail } from "@/components/commercial-desk/properties";
import { TermsLine } from "@/components/commercial-desk/terms";
import { Chip, StageChip, StatusChip } from "@/components/commercial-desk/ui";
import { PROTOTYPES_ON, PropertyMediaTab, hasPropertyMedia, usePropertyMediaLabel } from "@/components/commercial-desk/prototypes";
import { setAddress } from "@/components/visit-planner/use-store";
import type { AreaKind } from "@/data/commercial-register";
import { toZoned, type DealStage } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — the property card with tabs (OWNER «MEGAPARC Commercial Operating System» §6, 09.12.2026; data agreed with session 22).
 * A Drawer over «Объекты» (address ?property=<slug>&ptab=<tab>, so «Главная» opens it too): Обзор · Помещения и конфигурации · Условия ·
 * Клиенты и показы. Every figure is read from the property records the website publishes (DeskProperty, built on the server page) and
 * from the Desk's own record within the employee's scope; a figure the Desk does not hold is said in words, never 0; the published
 * monthly figure is a preliminary calculation — never income. A tab or a block appears only when it has something to show: the register's
 * areas and the options of a space under «Помещения», the registered terms under «Условия» (session 22), «Сайт» for an object of the
 * website editor the employee may read (useCmsSummary); media and history join when session 22 provides them. Read only: nothing here
 * changes a record — «Сайт» opens the editor, which keeps its own rules.
 */
// «Медиа» (session 22, 10.12.2026): the object's approved files from the media library — a PROTOTYPE like the library itself, so only in
// the demonstration cabinet (PROTOTYPES_ON) and only for an object the catalogue holds; a stub in the production edition
export type PropertyTab = "overview" | "spaces" | "terms" | "site" | "media" | "clients";
const TABS: PropertyTab[] = ["overview", "spaces", "terms", "site", "media", "clients"];
export const isPropertyTab = (value: string | null): value is PropertyTab => TABS.includes(value as PropertyTab);

const ACTIVE: DealStage[] = ["visit_planned", "visited", "offer_sent", "negotiation"];
type Tone = "attention" | "info" | "neutral";

/** the commercial activity of one property in the Desk's own record (within the employee's scope, as every section counts it) */
export function activityOf(ctx: Ctx, slug: string) {
  const { state, now } = ctx;
  const clients = state.clients.filter((client) => client.propertyId === slug && !["won", "lost"].includes(client.stage));
  const ahead = state.visits.filter((visit) => visit.propertyId === slug && ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= now).sort((a, b) => a.startUtc - b.startUtc);
  return {
    clients,
    deals: clients.filter((client) => ACTIVE.includes(client.stage)).length,
    talks: clients.filter((client) => client.stage === "negotiation"),
    ahead,
    waiting: ahead.filter((visit) => visit.status === "requested").length,
  };
}

/**
 * the next step of a property — what waits for the department on it: requests to confirm → the next viewing → clients in work → quiet
 * (the premium UI pass rule of the «Объекты» card, shared with the property card so both always say the same)
 */
export function nextStepOf(ctx: Ctx, item: DeskProperty, words: { pt: ReturnType<typeof usePremiumText>["property"]; calendar: string }, fmt: Fmt) {
  const { pt, calendar } = words;
  const { ahead, waiting, clients } = activityOf(ctx, item.slug);
  const today = toZoned(ctx.now, ctx.state.config.timezone).date;
  const first = ahead[0] ? toZoned(ahead[0].startUtc, ctx.state.config.timezone) : null;
  return waiting
    ? { tone: "attention" as Tone, icon: "hourglass" as IconName, text: pt.waiting(waiting), action: { label: pt.openRequests, hash: "requests" } }
    : first ? { tone: "info" as Tone, icon: "calendar" as IconName, text: pt.nextVisit(`${fmt.dayRelative(first.date, today)}, ${first.time}`), action: { label: calendar, hash: "calendar" } }
    : clients.length && ctx.may("client.read") ? { tone: "neutral" as Tone, icon: "users" as IconName, text: pt.inWork(clients.length), action: { label: pt.openClients, hash: "clients" } }
    : { tone: "neutral" as Tone, icon: (item.online ? "check" : "lock") as IconName, text: item.online ? pt.quiet : pt.offline, action: null };
}

/** an exact amount in the Desk's number format («7 687,25 €») — the site's own rent calculation, never typed */
const euro = (fmt: Fmt, value: number) => `${new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value)} €`;

/** a register date (YYYY-MM-DD) in the Desk's numeric format; anything else is shown as written, never guessed */
const isoDay = (fmt: Fmt, value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? fmt.dayNumeric(value) : value);

/**
 * the order of the register's area kinds — the order of AREA_KINDS in src/data/commercial-register.ts. A type import only: the register
 * module stays on the server page (properties-data.ts), so none of its internal figures enters the Desk's public bundle; every word the
 * card shows travels on the record itself (DeskArea.label). A Record, so a new kind fails the type check until it has its place.
 */
const KIND_RANK: Record<AreaKind, number> = { building: 0, registered: 1, premises: 2, offer: 3, "rent-basis": 4, commercial: 5, auxiliary: 6 };

function Figure({ label, value, sub, word = false }: { label: string; value: ReactNode; sub?: ReactNode; word?: boolean }) {
  return (
    <div className={`cd-pcard__figure${word ? " is-word" : ""}`}>
      <dt>{label}</dt>
      <dd><b>{value}</b>{sub ? <span>{sub}</span> : null}</dd>
    </div>
  );
}

function Overview({ ctx, item, x }: { ctx: Ctx; item: DeskProperty; x: PropertyText }) {
  const o = x.overview;
  const lang = useDeskLang();
  const fmt = useFmt();
  const m2 = (value: number) => `${fmt.number(value)} ${x.m2}`;
  const t = useDeskText();
  const pt = usePremiumText().property;
  const f = item.portfolio ?? null;
  const act = activityOf(ctx, item.slug);
  const next = nextStepOf(ctx, item, { pt, calendar: t.properties.calendar }, fmt);
  return (
    <div className="cd-pcard__overview">
      <section className="cd-pcard__hero" aria-label={o.figures}>
        <div className="cd-pcard__photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the card derivative is already sized (scripts/photo-grade.mjs) */}
          {item.image ? <img src={item.image} alt="" loading="lazy" decoding="async" /> : <span className="cd-prop-card__placeholder"><Icon name="building" size={28} /><span>{item.name}</span></span>}
        </div>
        <div className="cd-pcard__figures">
          <h3 className="cd-pcard__subhead">{o.figures}</h3>
          {f ? (
            <>
              <dl className="cd-pcard__grid">
                <Figure label={o.area} value={m2(f.buildingArea)} />
                <Figure label={o.occupied} value={m2(f.occupied)} sub={f.buildingArea > 0 ? o.share(fmt.percent(f.occupied / f.buildingArea)) : undefined} />
                <Figure label={o.free} word={f.free.state !== "offered"} value={f.free.state === "offered" ? m2(f.free.area) : f.free.state === "fully-let" ? o.fullyLet : o.onRequest} />
                <Figure
                  label={o.upcoming}
                  word={!f.upcoming.length}
                  value={f.upcoming.length ? f.upcoming.map((u) => (
                    <span key={`${u.from}-${u.area ?? "x"}`} className="cd-pcard__upcoming">
                      {o.from(fmt.dayNumeric(u.from))} · {u.area === null ? o.areaHidden : m2(u.area)}{u.provisional ? <span className="cd-dash__flag">{o.provisional}</span> : null}
                    </span>
                  )) : o.none}
                />
              </dl>
              <p className="cd-pcard__source"><Icon name="note" size={14} />{o.source(f.source[lang], fmt.dayNumeric(f.asOf))}</p>
            </>
          ) : <p className="cd-muted">{o.noRegister}</p>}
        </div>
      </section>

      <section className="cd-pcard__block" aria-label={o.commerce}>
        <h3 className="cd-pcard__subhead">{o.commerce}</h3>
        <dl className="cd-pcard__grid cd-pcard__grid--four">
          <Figure label={o.clients} value={fmt.number(act.clients.length)} />
          <Figure label={o.talks} value={fmt.number(act.talks.length)} />
          <Figure label={o.visits} word={!item.online} value={item.online ? fmt.number(act.ahead.length) : o.noRecord} />
          <Figure label={o.waiting} word={!item.online} value={item.online ? fmt.number(act.waiting) : o.noRecord} />
        </dl>
        <div className={`cd-prop-card__next is-${next.tone}`}>
          <p className="cd-prop-card__next-label">{o.next}</p>
          <p className="cd-prop-card__next-text"><Icon name={next.icon} size={16} /><span>{next.text}</span></p>
          {next.action ? <button type="button" className="cd-btn is-secondary is-sm" onClick={((hash) => () => setAddress({ hash, query: { property: null, ptab: null } }))(next.action.hash)}>{next.action.label}<Icon name="arrowRight" size={16} /></button> : null}
        </div>
      </section>

      {item.terms ? (
        <section className="cd-pcard__block" aria-label={o.terms}>
          <h3 className="cd-pcard__subhead">{o.terms}</h3>
          <TermsLine terms={item.terms} className="cd-pcard__terms" />
        </section>
      ) : null}

      <section className="cd-pcard__block" aria-label={o.links}>
        <h3 className="cd-pcard__subhead">{o.links}</h3>
        <div className="cd-pcard__links">
          <Link className="cd-btn is-secondary is-sm" href={item.pageHref[lang]} target="_blank" rel="noopener"><Icon name="external" size={16} /><span>{t.properties.page}</span></Link>
          {item.plannerHref ? <Link className="cd-btn is-tertiary is-sm" href={item.plannerHref[lang]} target="_blank" rel="noopener"><Icon name="eye" size={16} /><span>{t.properties.planner}</span></Link> : null}
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ hash: "calendar", query: { property: null, ptab: null } })}><Icon name="calendar" size={16} /><span>{t.properties.calendar}</span></button>
        </div>
      </section>
    </div>
  );
}

function Spaces({ item, x }: { item: DeskProperty; x: PropertyText }) {
  const s = x.spaces;
  const lang = useDeskLang();
  const fmt = useFmt();
  const m2 = (value: number) => `${fmt.number(value)} ${x.m2}`;
  const configs = (item.configurations ?? []).filter((config) => config.options.length);
  const optionsOf = (id: string) => configs.find((config) => config.space === id)?.options ?? null;
  // options of a space the website does not show now (M9 before its date) are still said — apart, never lost
  const loose = configs.filter((config) => !item.spaces.some((space) => space.id === config.space));
  return (
    <>
    <section className="cd-pcard__block" aria-label={s.title}>
      <header className="cd-pcard__blockhead"><h3 className="cd-pcard__subhead">{s.title}</h3><p className="cd-muted">{s.lead}</p></header>
      {item.spaces.length ? (
        <ul className="cd-pcard__spaces">
          {item.spaces.map((space) => (
            <li key={space.id} className="cd-pcard__space">
              <div className="cd-pcard__spacehead">
                <span className="cd-mono cd-prop-card__code">{space.code}</span>
                <b className="cd-pcard__spacename">{space.unit[lang]}</b>
                <Chip tone="info" icon="dot" label={space.availability[lang]} />
              </div>
              <dl className="cd-pcard__spacefacts">
                <div><dt>{s.area}</dt><dd className="cd-mono">{space.area ? space.area[lang] : s.areaOnRequest}</dd></div>
                <div><dt>{s.rate}</dt><dd>{space.rates?.length ? <span className="cd-pcard__lines">{space.rates.map((rate) => <span key={rate.key}>{rate.text[lang]}</span>)}</span> : <span className="cd-muted">{s.noRates}</span>}</dd></div>
              </dl>
              {space.levels?.length ? (
                <div className="cd-pcard__levels">
                  <p className="cd-pcard__label">{s.levels}</p>
                  <ul>
                    {space.levels.map((level) => (
                      <li key={level.key} className={level.charged ? "is-charged" : undefined}>
                        <span>{level.label[lang]}</span>
                        <b className="cd-mono">{m2(level.area)}</b>
                        <span className="cd-pcard__charged">{level.charged ? s.charged : s.notCharged}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <Options options={optionsOf(space.id)} x={x} m2={m2} />
            </li>
          ))}
        </ul>
      ) : <p className="cd-muted">{s.none}</p>}
      {loose.map((config) => <Options key={config.space} options={config.options} x={x} m2={m2} apart />)}
    </section>
    {item.areas?.length ? <RegisterAreas areas={item.areas} x={x} m2={m2} /> : null}
    </>
  );
}

/** the options of ONE space (M9: the whole floor · block A · block B) — one is chosen, their areas are never added up */
function Options({ options, x, m2, apart = false }: { options: DeskConfiguration["options"] | null; x: PropertyText; m2: (value: number) => string; apart?: boolean }) {
  const c = x.spaces.config;
  const lang = useDeskLang();
  if (!options?.length) return null;
  return (
    <div className={`cd-pcard__config${apart ? " is-apart" : ""}`}>
      <p className="cd-pcard__label">{c.title}</p>
      <ul className="cd-pcard__options">
        {options.map((option, index) => (
          <li key={option.key} className="cd-pcard__option">
            {index ? <span className="cd-pcard__or">{c.or}</span> : null}
            <span className="cd-pcard__optname">{option.label[lang]}</span>
            <b className={option.area === null ? "is-word" : undefined}>{option.area === null ? c.areaHidden : m2(option.area)}</b>
            {option.note ? <span className="cd-pcard__optnote">{option.note[lang]}</span> : null}
          </li>
        ))}
      </ul>
      <p className="cd-pcard__source"><Icon name="note" size={14} />{c.note}</p>
    </div>
  );
}

/** the register's areas of the object, each with its kind, its caveat and the decision that approved it — never one summed «area» (D6) */
function RegisterAreas({ areas, x, m2 }: { areas: DeskArea[]; x: PropertyText; m2: (value: number) => string }) {
  const r = x.spaces.register;
  const lang = useDeskLang();
  const fmt = useFmt();
  const sorted = [...areas].sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind]);
  return (
    <section className="cd-pcard__block" aria-label={r.title}>
      <header className="cd-pcard__blockhead"><h3 className="cd-pcard__subhead">{r.title}</h3><p className="cd-muted">{r.lead}</p></header>
      <ul className="cd-pcard__areas">
        {sorted.map((area) => (
          <li key={area.key} className="cd-pcard__area">
            <span className="cd-pcard__areaname">{area.label[lang]}</span>
            <b>{m2(area.value)}</b>
            <span className="cd-pcard__areameta">
              {area.evidence === "PROVISIONAL" ? <span className="cd-pcard__flag">{r.provisional}</span> : null}
              {area.external ? null : <span className="cd-pcard__flag is-internal"><Icon name="lock" size={12} />{r.internal}</span>}
              <span>{r.approved(area.decision, isoDay(fmt, area.date))}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Terms({ item, x }: { item: DeskProperty; x: PropertyText }) {
  const c = x.terms;
  const lang = useDeskLang();
  const fmt = useFmt();
  const terms = item.terms ?? null;
  const priced = item.spaces.filter((space) => space.rates?.length || space.monthly);
  const vat = terms?.vat ? c.vat[terms.vat] : null;
  return (
    <section className="cd-pcard__block" aria-label={c.title}>
      <h3 className="cd-pcard__subhead">{c.title}</h3>
      {terms ? <TermsLine terms={terms} className="cd-pcard__terms" /> : item.termsDetail ? null : <p className="cd-muted">{c.noTerms}</p>}
      {terms?.ratesOnRequest ? <p className="cd-pcard__note"><Icon name="lock" size={15} />{c.onRequest}</p> : null}
      {priced.map((space) => (
        <div key={space.id} className="cd-pcard__priced">
          <p className="cd-pcard__label"><span className="cd-mono">{space.code}</span> · {space.unit[lang]}</p>
          {space.rates?.length ? (
            <div className="cd-pcard__rates">
              <p className="cd-pcard__label">{c.rates}{vat ? ` · ${vat}` : ""}</p>
              <ul>{space.rates.map((rate) => <li key={rate.key}>{rate.text[lang]}</li>)}</ul>
            </div>
          ) : null}
          {space.monthly ? (
            <div className="cd-pcard__monthly">
              <p className="cd-pcard__label">{c.monthly}</p>
              <p className="cd-pcard__amount"><b>{euro(fmt, space.monthly)}</b>{vat ? <span>{vat}</span> : null}</p>
              <p className="cd-muted">{c.monthlyNote}</p>
            </div>
          ) : null}
        </div>
      ))}
      {item.termsDetail ? <TermsDetail detail={item.termsDetail} x={x} said={Boolean(terms && !terms.current)} /> : null}
    </section>
  );
}

/**
 * the register's terms of the object and the version they were approved in (session 22). `said` — the line above already warned that the
 * terms changed after their approval, so the warning is not repeated; the figures stay readable under it.
 */
function TermsDetail({ detail, x, said }: { detail: DeskTermsDetail; x: PropertyText; said: boolean }) {
  const d = x.terms.detail;
  const fmt = useFmt();
  const latest = detail.versions.reduce<DeskTermsDetail["versions"][number] | null>((last, version) => (!last || version.n > last.n ? version : last), null);
  return (
    <div className="cd-pcard__detail">
      <p className="cd-pcard__label">{d.title}</p>
      {!detail.current && latest && !said ? <p className="cd-pcard__terms" data-terms="stale" role="note"><Icon name="alert" size={14} /> {d.stale(latest.n)}</p> : null}
      <dl className="cd-pcard__spacefacts">
        <div><dt>{d.rates}</dt><dd>{detail.rates === "published" ? d.ratesPublished : d.ratesOnRequest}</dd></div>
        <div><dt>{d.deposit}</dt><dd>{detail.depositMonths === null ? <span className="cd-pcard__word">{d.depositNone}</span> : d.depositMonths(detail.depositMonths)}</dd></div>
        <div><dt>{d.fee}</dt><dd>{d.feeText(detail.feePercentOfUtilities)}</dd></div>
        <div><dt>{d.term}</dt><dd>{d.termText(detail.leaseTermYears[0], detail.leaseTermYears[1], detail.leaseTermExtendedYears)}</dd></div>
        <div><dt>{d.indexation}</dt><dd>{d.indexationText}</dd></div>
        {detail.availableFrom ? <div><dt>{d.availableFrom}</dt><dd>{isoDay(fmt, detail.availableFrom)}</dd></div> : null}
        {latest ? <div><dt>{d.version}</dt><dd>{d.versionText(latest.n, isoDay(fmt, latest.date))}<span className="cd-pcard__decision">{latest.decision}</span></dd></div> : null}
      </dl>
    </div>
  );
}

function Clients({ ctx, item, x }: { ctx: Ctx; item: DeskProperty; x: PropertyText }) {
  const c = x.clients;
  const fmt = useFmt();
  const { state } = ctx;
  const act = activityOf(ctx, item.slug);
  const today = toZoned(ctx.now, state.config.timezone).date;
  const leave = (hash: string) => setAddress({ hash, query: { property: null, ptab: null } });
  return (
    <div className="cd-pcard__columns">
      <section className="cd-pcard__block" aria-label={c.inWork}>
        <header className="cd-pcard__blockhead cd-pcard__blockhead--row">
          <h3 className="cd-pcard__subhead">{c.inWork} <span className="cd-count">{act.clients.length}</span></h3>
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => leave("clients")}>{c.all}<Icon name="arrowRight" size={15} /></button>
        </header>
        {act.clients.length ? (
          <ul className="cd-pcard__list">
            {act.clients.map((client) => (
              <li key={client.id} className="cd-line">
                <button type="button" className="cd-row" onClick={() => ctx.open({ client: client.id })}>
                  <span className="cd-row__body"><span className="cd-row__main">{clientTitle(client)}</span><span className="cd-row__meta"><span>{fmt.staffName(state, client.ownerId)}</span></span></span>
                  <StageChip stage={client.stage} />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="cd-muted">{c.noClients}</p>}
      </section>
      <section className="cd-pcard__block" aria-label={c.ahead}>
        <header className="cd-pcard__blockhead cd-pcard__blockhead--row">
          <h3 className="cd-pcard__subhead">{c.ahead} {item.online ? <span className="cd-count">{act.ahead.length}</span> : null}</h3>
          {item.online ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => leave("calendar")}>{c.calendar}<Icon name="arrowRight" size={15} /></button> : null}
        </header>
        {!item.online ? <p className="cd-muted">{c.offline}</p> : act.ahead.length ? (
          <ul className="cd-pcard__list">
            {act.ahead.map((visit) => {
              const when = toZoned(visit.startUtc, state.config.timezone);
              return (
                <li key={visit.id} className="cd-line">
                  <button type="button" className="cd-row" onClick={() => ctx.open({ visit: visit.id })}>
                    <span className="cd-row__time"><b>{when.time}</b><span>{fmt.dayRelative(when.date, today)}</span></span>
                    <span className="cd-row__body"><span className="cd-row__main cd-mono">{visit.ref}</span><span className="cd-row__meta"><span>{fmt.staffName(state, visit.staffId)}</span></span></span>
                    <StatusChip status={visit.status} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className="cd-muted">{c.noVisits}</p>}
      </section>
      <section className="cd-pcard__block" aria-label={c.talks}>
        <h3 className="cd-pcard__subhead">{c.talks} <span className="cd-count">{act.talks.length}</span></h3>
        {act.talks.length ? (
          <ul className="cd-pcard__list">
            {act.talks.map((client) => (
              <li key={client.id} className="cd-line">
                <button type="button" className="cd-row" onClick={() => ctx.open({ client: client.id })}>
                  <span className="cd-row__body"><span className="cd-row__main">{clientTitle(client)}</span><span className="cd-row__meta"><span>{fmt.staffName(state, client.ownerId)}</span></span></span>
                  <StageChip stage={client.stage} />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="cd-muted">{c.noTalks}</p>}
      </section>
    </div>
  );
}

/**
 * «Сайт»: the state of the object's page in the website editor — read from the editor's own list (useCmsSummary), never counted again.
 * The button closes the card and opens the editor, so the editor never sits under the card.
 */
function Site({ ctx, summary, x }: { ctx: Ctx; summary: CmsSummary | null; x: PropertyText }) {
  const s = x.site;
  const fmt = useFmt();
  const day = (ms: number) => fmt.dayNumeric(toZoned(ms, ctx.state.config.timezone).date);
  return (
    <section className="cd-pcard__block" aria-label={s.title} aria-busy={!summary}>
      <header className="cd-pcard__blockhead"><h3 className="cd-pcard__subhead">{s.title}</h3><p className="cd-muted">{s.lead}</p></header>
      {!summary ? <p className="cd-muted" role="status">{s.loading}</p> : (
        <div className="cd-pcard__site">
          <div className="cd-pcard__sitestate">
            <ApprovalChip state={summary.state} />
            {summary.draft ? <CategoryLabel category={summary.draft.category} /> : null}
          </div>
          <dl className="cd-pcard__spacefacts">
            <div><dt>{s.live}</dt><dd>{summary.live ? s.liveText(summary.live.n, day(summary.live.at)) : <span className="cd-pcard__word">{s.noLive}</span>}</dd></div>
            {summary.live ? <div><dt>{s.code}</dt><dd className="cd-mono">{summary.live.fingerprint.slice(0, 8)}</dd></div> : null}
            <div><dt>{s.draft}</dt><dd>{summary.draft ? (summary.draft.route ? s.route[summary.draft.route] : s.editing) : <span className="cd-pcard__word">{s.noDraft}</span>}</dd></div>
          </dl>
          {summary.draft?.returned ? <p className="cd-pcard__note"><Icon name="alert" size={15} />{s.returned}</p> : null}
          {summary.canOpen ? (
            <div className="cd-pcard__links">
              <button type="button" className="cd-btn is-secondary is-sm" onClick={() => { setAddress({ query: { property: null, ptab: null } }); summary.open(); }}>
                <Icon name={summary.canEdit ? "note" : "eye"} size={16} /><span>{summary.canEdit ? s.open : s.view}</span>
              </button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

/** the property card: the tabs say what each part holds; ← → Home End move between them (the WAI tabs pattern) */
export function PropertyCard({ ctx, item, tab }: { ctx: Ctx; item: DeskProperty; tab: PropertyTab }) {
  const x = usePropertyText();
  const lang = useDeskLang();
  const t = useDeskText();
  const bar = useRef<HTMLDivElement>(null);
  // «Сайт» only for an object of the website editor the employee may read; while its state loads the tab stays only if it was asked for
  const summary = useCmsSummary(ctx, item.slug);
  const mediaLabel = usePropertyMediaLabel();
  const tabs = TABS.filter((key) => (key === "site" ? Boolean(summary?.canOpen) || (summary === null && tab === "site") : key === "media" ? PROTOTYPES_ON && hasPropertyMedia(item.slug) : key !== "clients" || ctx.may("client.read")));
  const current = tabs.includes(tab) ? tab : "overview";
  const onClose = useCallback(() => setAddress({ query: { property: null, ptab: null } }), []);
  const choose = (key: PropertyTab) => setAddress({ query: { ptab: key === "overview" ? null : key } });
  // on a phone the tab bar scrolls sideways: the active tab (opened by a link, e.g. ?ptab=media, or chosen) is brought into view (d5, pass3)
  useEffect(() => { bar.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [current]);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = tabs.indexOf(current);
    const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    choose(tabs[nextIndex]);
    bar.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
  };
  const id = `cd-pcard-${item.slug}`;
  return (
    <Drawer
      size="xl"
      title={item.name}
      kicker={item.place[lang]}
      onClose={onClose}
      head={(
        <div className="cd-drawer__chips">
          <Chip tone="neutral" icon="building" label={item.status[lang]} />
          <Chip tone={item.online ? "success" : "neutral"} icon={item.online ? "checkCircle" : "dot"} label={item.online ? t.properties.online : t.properties.offline} />
        </div>
      )}
    >
      <div className="cd-pcard">
        <div ref={bar} className="cd-tabs cd-tabs--scroll cd-pcard__tabs" role="tablist" aria-label={x.tabGroup} onKeyDown={onKey}>
          {tabs.map((key) => (
            <button key={key} id={`${id}-${key}`} type="button" role="tab" aria-selected={key === current} aria-controls={`${id}-panel`} tabIndex={key === current ? 0 : -1} onClick={() => choose(key)}>{key === "media" ? mediaLabel : x.tabs[key]}</button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${current}`} className="cd-pcard__panel">
          {current === "overview" ? <Overview ctx={ctx} item={item} x={x} />
            : current === "spaces" ? <Spaces item={item} x={x} />
            : current === "terms" ? <Terms item={item} x={x} />
            : current === "site" ? <Site ctx={ctx} summary={summary} x={x} />
            : current === "media" ? <PropertyMediaTab slug={item.slug} />
            : <Clients ctx={ctx} item={item} x={x} />}
        </div>
      </div>
    </Drawer>
  );
}
