"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import type { DeskPortfolio, DeskProperty } from "@/components/commercial-desk/properties";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, Chip, Panel, type Tone } from "@/components/commercial-desk/ui";
import { useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { useDashText, type DashText } from "@/components/commercial-desk/dashboard-text";
import { deskRequest, serverMode } from "@/components/visit-planner/remote";
import { setAddress } from "@/components/visit-planner/use-store";
import { dutiesOf } from "@/components/visit-planner/actions";
import { commercialAnalytics, type Slice } from "@/components/commercial-desk/commercial-analytics";
import { fromServer, useCommercialReport } from "@/components/commercial-desk/commercial-report";

/**
 * COMMERCIAL DESK — «Главная» as the executive overview (OWNER «MEGAPARC Commercial Operating System» §7 / §9, 09.12.2026), under the
 * department's work of the day. Four sources, each in its own slot, none mixed with another:
 *  · Портфель — the property register (session 22: `DeskProperty.portfolio`, built on the server page) + the Desk's own record;
 *  · Коммерция · 30 дней — the Desk's own record through `commercialAnalytics()` (the same figures as «Коммерческая аналитика»);
 *  · Маркетинг — GET /v1/desk/marketing?summary=1 (session 4c; the server checks mkt.read / fin.read, 404 = switched off, 403 = hidden);
 *  · Сайт и поиск — GET /v1/desk/analytics (session 6f; Google Analytics + Search Console, synchronised by the server once an hour).
 * Rules: only real data; a figure the Desk cannot know is said in words, never 0; every figure says how it is counted and leads to its
 * section; potential rent is never income (no rent figure here at all); occupied · free · becoming free · negotiations are kept apart —
 * negotiations never reduce the free area. Each remote source is read once when «Главная» opens — never polled.
 */
const goTo = (hash: string) => setAddress({ hash });
const ALL: Slice = { property: null, staff: null, source: null };

/** the client state of a slot; from the server's dataStatus through `slotStateOf` (cards-v2.tsx): zero = a confirmed 0, drawn as 0 */
export type SlotState = "loading" | "ok" | "zero" | "no_data" | "not_configured" | "disabled" | "stale" | "error";
const SLOT: Record<Exclude<SlotState, "ok">, [Tone, IconName, keyof DashText["states"]]> = {
  loading: ["neutral", "hourglass", "loading"],
  zero: ["neutral", "checkCircle", "zero"],
  no_data: ["neutral", "dot", "noData"],
  not_configured: ["neutral", "lock", "notConfigured"],
  disabled: ["neutral", "ban", "disabled"],
  stale: ["pending", "clock", "stale"],
  error: ["attention", "alert", "error"],
};

/** one source on «Главная»: its state in words, its figures, how they are counted and the way to the section with the details */
export function SourceSlot({ title, state, note, how, onMore, onRetry, aside, children, className }: {
  title: string; state: SlotState; note?: ReactNode; how?: [string, string][]; onMore?: () => void; onRetry?: () => void; aside?: ReactNode; children?: ReactNode; className?: string;
}) {
  const d = useDashText();
  const shown = state === "ok" || state === "zero" || state === "stale" || (state === "error" && children);
  return (
    <Panel title={title} className={`cd-dash${className ? ` ${className}` : ""} is-${state}`} action={onMore ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={onMore}>{d.details}<Icon name="arrowRight" size={16} /></button> : undefined}>
      {aside ? <p className="cd-dash__aside">{aside}</p> : null}
      {state !== "ok" ? (
        <div className="cd-dash__state" role="status">
          <Chip tone={SLOT[state][0]} icon={SLOT[state][1]} label={d.states[SLOT[state][2]]} />
          {note ? <p>{note}</p> : null}
          {onRetry ? <button type="button" className="cd-btn is-secondary is-sm" onClick={onRetry}>{d.states.retry}</button> : null}
        </div>
      ) : null}
      {shown ? children : null}
      {how?.length && shown ? (
        <details className="cd-dash__how">
          <summary>{d.how}</summary>
          <dl>{how.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
        </details>
      ) : null}
    </Panel>
  );
}

/** a figure of a slot — `null` is said in words («нет данных» or the reason given), never drawn as 0 */
export function Metric({ label, value, sub, empty }: { label: string; value: ReactNode | null; sub?: ReactNode; empty?: string }) {
  const d = useDashText();
  return (
    <div className={`cd-dash__metric${value === null ? " is-empty" : ""}`}>
      <span className="cd-dash__label">{label}</span>
      <b className="cd-dash__value">{value ?? empty ?? d.states.noData}</b>
      {sub ? <span className="cd-dash__sub">{sub}</span> : null}
    </div>
  );
}

const area = (fmt: Fmt, value: number, unit: string) => `${fmt.number(value)} ${unit}`;

/* ================================================================== */
/* Портфель                                                             */
/* ================================================================== */
export function PortfolioPanel({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const { state, now } = ctx;
  const d = useDashText();
  const p = d.portfolio;
  const fmt = useFmt();
  const lang = useDeskLang();
  if (!properties.length) return null;
  const rows = properties.map((item) => ({
    item,
    f: item.portfolio ?? null,
    talks: state.clients.filter((client) => client.propertyId === item.slug && client.stage === "negotiation").length,
    clients: state.clients.filter((client) => client.propertyId === item.slug && !["won", "lost"].includes(client.stage)).length,
    visits: state.visits.filter((visit) => visit.propertyId === item.slug && ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= now).length,
  }));
  const known = rows.every((row) => row.f);
  const sum = (pick: (f: DeskPortfolio) => number) => rows.reduce((total, row) => total + (row.f ? pick(row.f) : 0), 0);
  const totalArea = sum((f) => f.buildingArea);
  const totalOccupied = sum((f) => f.occupied);
  const freeKnown = known && rows.every((row) => row.f?.free.state !== "on-request");
  const totalFree = sum((f) => (f.free.state === "offered" ? f.free.area : 0));
  const asOf = [...new Set(rows.flatMap((row) => (row.f ? [row.f.asOf] : [])))];
  const sources = [...new Set(rows.flatMap((row) => (row.f ? [row.f.source[lang]] : [])))];
  const nodata = <span className="cd-dash__none">{d.states.noData}</span>;
  const freeCell = (f: DeskPortfolio) => (f.free.state === "offered" ? area(fmt, f.free.area, p.m2) : <span className="cd-dash__word">{f.free.state === "fully-let" ? p.fullyLet : p.onRequest}</span>);
  const upcomingCell = (f: DeskPortfolio) => (f.upcoming.length ? (
    <span className="cd-dash__lines">{f.upcoming.map((next) => (
      <span key={`${next.from}-${next.area ?? "x"}`}>
        <b>{p.from(fmt.dayNumeric(next.from))}</b> · {next.area === null ? p.areaHidden : area(fmt, next.area, p.m2)}{next.provisional ? <span className="cd-dash__flag">{p.provisional}</span> : null}
      </span>
    ))}</span>
  ) : <span className="cd-dash__word">{p.none}</span>);
  return (
    <SourceSlot
      title={p.title}
      // the CRM columns are always real; the register's columns say «нет данных» cell by cell until session 22 fills `portfolio`
      state="ok"
      className="cd-dash--portfolio cd-panelbox--table"
      aside={p.lead}
      onMore={() => goTo("properties")}
      how={[[p.cols.area, p.howArea], [p.cols.free, p.howFree], [p.cols.upcoming, p.howUpcoming], [p.cols.talks, p.howTalks], [p.cols.clients, p.howClients], [p.cols.visits, p.howVisits]]}
    >
      <div className="cd-scroll">
        <table className="cd-table cd-dash__table cd-dash__table--stack">
          <thead><tr>
            <th scope="col">{p.cols.property}</th><th scope="col" className="is-num">{p.cols.area}</th><th scope="col" className="is-num">{p.cols.occupied}</th>
            <th scope="col" className="is-num">{p.cols.free}</th><th scope="col">{p.cols.upcoming}</th>
            <th scope="col" className="is-num">{p.cols.talks}</th><th scope="col" className="is-num">{p.cols.clients}</th><th scope="col" className="is-num">{p.cols.visits}</th>
          </tr></thead>
          <tbody>
            {rows.map(({ item, f, talks, clients, visits }) => (
              <tr key={item.slug}>
                <th scope="row"><button type="button" className="cd-dash__name cd-dash__name--open" onClick={() => setAddress({ hash: "properties", query: { property: item.slug, ptab: null } })}><Icon name="building" size={16} /><span><b>{item.name}</b><span>{item.place[lang]}</span></span></button></th>
                <td className="is-num" data-label={p.cols.area}>{f ? area(fmt, f.buildingArea, p.m2) : nodata}</td>
                <td className="is-num" data-label={p.cols.occupied}>{f ? <span className="cd-dash__lines"><span>{area(fmt, f.occupied, p.m2)}</span>{f.buildingArea > 0 ? <span className="cd-dash__sub">{p.share(fmt.percent(f.occupied / f.buildingArea))}</span> : null}</span> : nodata}</td>
                <td className="is-num" data-label={p.cols.free}>{f ? freeCell(f) : nodata}</td>
                <td data-label={p.cols.upcoming}>{f ? upcomingCell(f) : nodata}</td>
                <td className="is-num" data-label={p.cols.talks}>{fmt.number(talks)}</td>
                <td className="is-num" data-label={p.cols.clients}>{fmt.number(clients)}</td>
                <td className="is-num" data-label={p.cols.visits}>{item.online ? fmt.number(visits) : <span className="cd-dash__word">{p.noRecord}</span>}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr>
            <th scope="row">{p.total}</th>
            <td className="is-num" data-label={p.cols.area}>{known ? area(fmt, totalArea, p.m2) : nodata}</td>
            <td className="is-num" data-label={p.cols.occupied}>{known ? <span className="cd-dash__lines"><span>{area(fmt, totalOccupied, p.m2)}</span>{totalArea > 0 ? <span className="cd-dash__sub">{p.share(fmt.percent(totalOccupied / totalArea))}</span> : null}</span> : nodata}</td>
            <td className="is-num" data-label={p.cols.free}>{freeKnown ? area(fmt, totalFree, p.m2) : known ? <span className="cd-dash__word">{p.partial}</span> : nodata}</td>
            <td />
            <td className="is-num" data-label={p.cols.talks}>{fmt.number(rows.reduce((total, row) => total + row.talks, 0))}</td>
            <td className="is-num" data-label={p.cols.clients}>{fmt.number(rows.reduce((total, row) => total + row.clients, 0))}</td>
            <td className="is-num" />
          </tr></tfoot>
        </table>
      </div>
      {asOf.length || sources.length ? <p className="cd-muted cd-dash__source">{[...sources, ...asOf.map((date) => p.asOf(fmt.dayNumeric(date)))].join(" ")}</p> : null}
    </SourceSlot>
  );
}

/* ================================================================== */
/* Коммерция · 30 дней                                                  */
/* ================================================================== */
export function CommercePanel({ ctx }: { ctx: Ctx }) {
  const { state, now } = ctx;
  const d = useDashText();
  const c = d.commerce;
  const fmt = useFmt();
  // the same counting as «Коммерческая аналитика»: every enquiry once, from any channel — never the cards alone; in the working mode the
  // server's count over the whole record (commercial-report.ts, the same read as the section's 30 days), else the loaded record
  const remote = useCommercialReport(30, ALL, Math.floor(now / 60_000), ctx.may("analytics.read"));
  const local = useMemo(() => commercialAnalytics(state, now, 30, ALL), [state, now]);
  const result = remote.data ? fromServer(remote.data) : local;
  const data = result.current;
  return (
    <SourceSlot
      title={c.title}
      state={remote.status === "loading" ? "loading" : "ok"}
      aside={c.lead}
      onMore={ctx.may("analytics.read") ? () => goTo("analytics") : undefined}
      how={[[c.enquiries, c.enquiriesHow], [c.held, c.heldHow], [c.offers, c.offersHow], [c.leases, result.leaseBasis === "opportunities" ? c.leasesHow : c.leasesHowCards], [c.reply, c.replyHow], [c.unanswered, c.unansweredHow]]}
    >
      <div className="cd-dash__metrics">
        <Metric label={c.enquiries} value={fmt.number(data.enquiries)} />
        <Metric label={c.held} value={fmt.number(data.held)} />
        <Metric label={c.offers} value={fmt.number(data.offers)} />
        <Metric label={c.leases} value={fmt.number(data.leases)} />
        <Metric label={c.reply} value={data.reply === null ? null : fmt.minutes(data.reply)} />
        <Metric label={c.unanswered} value={fmt.number(data.unanswered)} />
      </div>
      {result.partial.length ? <p className="cd-muted cd-muted--note">{c.partial}</p> : null}
    </SourceSlot>
  );
}

/* ================================================================== */
/* Команда — сейчас и за 30 дней                                        */
/* ================================================================== */
/**
 * One row per employee: what they hold now (`dutiesOf` — the same count as the employees' cabinet) and their results of the last 30 days —
 * in the working mode the server's report (GET /v1/desk/commercial, `useCommercialReport` — the same read as CommercePanel and «Коммерческая
 * аналитика», one copy a minute for all three), in the demonstration `commercialAnalytics().byStaff` over its own record; the figures match
 * «Коммерческая аналитика» row for row. The server sends the breakdown by employee only to the administrator and management (`byStaff` null
 * for the others): then the panel shows nothing — never zeros beside names. Read failed: the error with «Повторить», never the loaded record's
 * partial figures beside named people.
 * Who answers for an enquiry is the record's own: the dialogue's assignee, the card's owner, the viewing's conductor, the offer's sender.
 * Enquiries without an owner (calls without a card, unassigned cards / dialogues) are in no row — said once under the table, never spread.
 * Rows: everybody with a figure of the 30 days (an employee switched off later keeps their results, marked) + every active employee who
 * is not only management + anybody switched off who still holds clients, dialogues or viewings (to be handed over in «Сотрудники»). A comparison of named colleagues is for the administrator and the head of the department only (RM 09.12):
 * gated on `audit.read`, which the engine gives exactly to administrator (ALL) and management — a manager reads the totals in «Коммерция».
 * A value the Desk cannot count is «—» on screen and words for a screen reader; a counted zero stays 0.
 */
export function TeamPanel({ ctx }: { ctx: Ctx }) {
  const { state, now } = ctx;
  const d = useDashText();
  const k = d.team;
  const c = d.commerce;
  const fmt = useFmt();
  const allowed = ctx.may("audit.read");
  const remote = useCommercialReport(30, ALL, Math.floor(now / 60_000), allowed);
  const local = useMemo(() => commercialAnalytics(state, now, 30, ALL), [state, now]);
  const result = useMemo(() => (remote.data ? fromServer(remote.data) : local), [remote.data, local]);
  const rows = useMemo(() => {
    const period = new Map(result.byStaff.map((row) => [row.id, row]));
    const holds = (id: string) => { const held = dutiesOf(state, id, now); return held.clients + held.negotiations + held.chats + held.visits > 0; };
    // active colleagues who are not only management, and anybody switched off who still holds clients, dialogues or viewings
    const working = state.staff.filter((person) => (person.active && !person.roles.every((role) => role === "management")) || (!person.active && holds(person.id))).map((person) => person.id);
    const ids = [...result.byStaff.map((row) => row.id), ...working.filter((id) => !period.has(id))];
    return ids.map((id) => ({ id, person: state.staff.find((person) => person.id === id) ?? null, period: period.get(id) ?? null, held: dutiesOf(state, id, now) }));
  }, [result, state, now]);
  if (!allowed || (remote.status === "ok" && remote.data?.byStaff === null)) return null;
  if (remote.status === "loading" || remote.status === "error") {
    return <SourceSlot title={k.title} state={remote.status} className="cd-dash--team cd-panelbox--table" aside={k.lead} onRetry={remote.status === "error" ? remote.retry : undefined} />;
  }
  if (!rows.length) return null;
  const assigned = result.byStaff.reduce((total, row) => total + row.enquiries, 0);
  const unassigned = Math.max(0, result.current.enquiries - assigned);
  const unknown = <><span aria-hidden="true">—</span><span className="cd-visually-hidden">{d.states.noData}</span></>;
  const cell = (label: string, value: ReactNode, group?: boolean) => <td className={`is-num${group ? " is-group" : ""}`} data-label={label}>{value}</td>;
  return (
    <SourceSlot
      title={k.title}
      state="ok"
      className="cd-dash--team cd-panelbox--table"
      aside={k.lead}
      onMore={() => goTo("analytics")}
      how={[[k.now, k.howNow], [k.cols.enquiries, k.howEnquiries], [k.cols.held, k.howHeld], [k.cols.offers, k.howOffers], [k.cols.leases, result.leaseBasis === "opportunities" ? k.howLeases : k.howLeasesCards], [k.cols.reply, k.howReply]]}
    >
      <div className="cd-scroll">
        <table className="cd-table cd-dash__table cd-dash__table--stack cd-dash__table--team">
          <thead>
            <tr className="cd-dash__groups">
              <td />
              <th scope="colgroup" colSpan={4} className="is-group">{k.now}</th>
              <th scope="colgroup" colSpan={5} className="is-group">{k.period}</th>
            </tr>
            <tr>
              <th scope="col">{k.cols.person}</th>
              <th scope="col" className="is-num is-group">{k.cols.clients}</th><th scope="col" className="is-num">{k.cols.talks}</th>
              <th scope="col" className="is-num">{k.cols.chats}</th><th scope="col" className="is-num">{k.cols.visits}</th>
              <th scope="col" className="is-num is-group">{k.cols.enquiries}</th><th scope="col" className="is-num">{k.cols.held}</th>
              <th scope="col" className="is-num">{k.cols.offers}</th><th scope="col" className="is-num">{k.cols.leases}</th>
              <th scope="col" className="is-num">{k.cols.reply}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, person, period, held }) => {
              const name = person ? fmt.person(person.name) : k.unknown;
              return (
                <tr key={id}>
                  <th scope="row">
                    <span className="cd-person"><Avatar name={person?.name ?? "?"} size="sm" /><span className="cd-dash__lines"><b>{name}</b>{person && !person.active ? <span className="cd-dash__sub">{k.inactive}</span> : null}</span></span>
                  </th>
                  {cell(k.full.clients, fmt.number(held.clients), true)}
                  {cell(k.full.talks, fmt.number(held.negotiations))}
                  {cell(k.full.chats, fmt.number(held.chats))}
                  {cell(k.full.visits, fmt.number(held.visits))}
                  {cell(k.full.enquiries, fmt.number(period?.enquiries ?? 0), true)}
                  {cell(k.full.held, fmt.number(period?.held ?? 0))}
                  {cell(k.full.offers, fmt.number(period?.offers ?? 0))}
                  {cell(k.full.leases, fmt.number(period?.leases ?? 0))}
                  {cell(k.full.reply, period?.reply === null || period?.reply === undefined ? unknown : fmt.minutes(period.reply))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {unassigned ? <p className="cd-muted cd-dash__source">{k.unassigned(fmt.number(unassigned), fmt.number(result.current.enquiries))}</p> : null}
      {result.partial.length ? <p className="cd-muted cd-muted--note">{c.partial}</p> : null}
    </SourceSlot>
  );
}

/* ================================================================== */
/* Маркетинг (session 4c)                                               */
/* ================================================================== */
type Money = { byCurrency: { currency: string; amountMinor: number }[]; consolidatedMdl: number | null; missingRate: number } | null;
type Figure = { value: number | null; currency: string | null; basis: "original" | "nbm" | null; reason: string | null };
type MktFigures = { leads: number; viewingsHeld: number; won: number };
type MktFunnel = MktFigures & { channel: string };
type MktSummary = {
  period: { from: string; to: string; days: number };
  channels: { id: string; mode: string }[];
  /** r4 (4c, O2): the SIGNED-IN employee's own results — the leads of the cards they answer for; never the period's totals (an
   *  administrator or management, who answer for no card, get zeros) — the tile does not read it */
  own?: MktFigures;
  /** truncated: the server read only part of the period's records — the figures say so */
  attribution: { byChannel: MktFunnel[]; truncated?: boolean };
  /** only for the roles with fin.read — absent (never null) for the others */
  finance?: { totals?: { spend: Money; costs?: { perEnquiry?: Figure } } };
};
type Remote<T> = { state: SlotState; data: T | null; hidden: boolean; retry: boolean };

const moneyOf = (fmt: Fmt) => {
  const amount = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (minor: number, currency: string) => `${amount.format(minor / 100)} ${currency}`;
};

export function MarketingSlot({ ctx }: { ctx: Ctx }) {
  const d = useDashText();
  const m = d.marketing;
  const fmt = useFmt();
  const money = useMemo(() => moneyOf(fmt), [fmt]);
  // the module's switch comes with /v1/desk/state (4c): with it off the section and its routes do not exist — nothing is asked
  // mkt.read is in the engine since r4 (b915ac74): without it the tile is not there and nothing is asked (the server would answer 403)
  const allowed = ctx.may("mkt.read");
  const on = serverMode && allowed && Boolean((ctx.state as { modules?: { marketing?: boolean } }).modules?.marketing);
  const [remote, setRemote] = useState<Remote<MktSummary>>({ state: "loading", data: null, hidden: false, retry: false });
  // the state is set only by the answer (never synchronously in the effect); a repeat first shows «loading» from the button's own press
  const read = useCallback(() => deskRequest<MktSummary>("GET", "/v1/desk/marketing?summary=1", undefined, m.title).then((answer) => {
    if ("data" in answer) setRemote({ state: "ok", data: answer.data, hidden: false, retry: false });
    else if (answer.status === 404) setRemote({ state: "disabled", data: null, hidden: false, retry: false });
    else if (answer.status === 403) setRemote({ state: "error", data: null, hidden: true, retry: false });
    else setRemote({ state: "error", data: null, hidden: false, retry: true });
  }), [m.title]);
  useEffect(() => { if (on) void read(); }, [on, read]);
  const retry = () => { setRemote((current) => ({ ...current, state: "loading", retry: false })); void read(); };
  if (remote.hidden || (serverMode && !allowed)) return null;
  const slot: SlotState = !serverMode ? "not_configured" : !on ? "disabled" : remote.state;
  const data = remote.data;
  const rows = data ? data.attribution.byChannel.filter((row) => row.leads > 0).sort((a, b) => b.leads - a.leads) : [];
  // the period's totals = the sum over the channels: the server attributes every lead to exactly one channel (the same rows as the list below
  // and as the denominator of the cost per enquiry) — never `own`, which is one employee's share
  const total = (key: keyof MktFigures) => (data ? data.attribution.byChannel.reduce((sum, row) => sum + row[key], 0) : 0);
  const top = Math.max(1, ...rows.map((row) => row.leads));
  const finance = data && "finance" in data ? data.finance?.totals ?? null : null;
  const spend = finance ? finance.spend : null;
  const cost = finance?.costs?.perEnquiry ?? null;
  const apiError = data ? data.channels.some((channel) => channel.mode === "api_error") : false;
  const how: [string, string][] = [[m.leads, m.howLeads], [m.viewings, m.howViewings], ...(finance ? ([[m.spend, m.howSpend], [m.perEnquiry, m.howCost]] as [string, string][]) : [])];
  return (
    <SourceSlot
      title={m.title}
      state={slot === "ok" && apiError ? "stale" : slot}
      note={slot === "not_configured" ? m.demo : slot === "disabled" ? m.disabledNote : slot === "ok" && apiError ? m.apiError : undefined}
      aside={slot === "ok" && data ? m.period(fmt.dayNumeric(data.period.from), fmt.dayNumeric(data.period.to)) : undefined}
      onMore={slot === "ok" ? () => goTo("marketing") : undefined}
      onRetry={slot === "error" && remote.retry ? retry : undefined}
      how={how}
    >
      {slot === "ok" && data ? (
        <>
          <div className="cd-dash__metrics">
            <Metric label={m.leads} value={fmt.number(total("leads"))} />
            <Metric label={m.viewings} value={fmt.number(total("viewingsHeld"))} />
            <Metric label={m.won} value={fmt.number(total("won"))} />
            {finance ? (
              <Metric
                label={m.spend}
                value={spend && spend.byCurrency.length ? <span className="cd-dash__lines">{spend.byCurrency.map((item) => <span key={item.currency}>{money(item.amountMinor, item.currency)}</span>)}</span> : null}
                empty="—"
                sub={!spend ? m.noSpend : spend.byCurrency.length > 1 ? (spend.consolidatedMdl !== null ? m.consolidated(money(spend.consolidatedMdl, "MDL").replace(/ MDL$/, "")) : m.noRate) : undefined}
              />
            ) : null}
            {finance ? (
              <Metric
                label={m.perEnquiry}
                value={cost && cost.value !== null ? money(cost.value, cost.currency ?? "MDL") : null}
                empty="—"
                sub={cost ? (cost.value === null ? (cost.reason ? m.reason[cost.reason] ?? undefined : undefined) : cost.basis === "nbm" ? m.basisNbm : undefined) : undefined}
              />
            ) : null}
          </div>
          <h3 className="cd-dash__subhead">{m.byChannel}</h3>
          {rows.length ? (
            <ul className="cd-bars">
              {rows.map((row) => (
                <li key={row.channel}>
                  <span className="cd-bars__name">{m.channel[row.channel] ?? row.channel}</span>
                  <span className="cd-bars__track" aria-hidden="true"><i style={{ width: `${(row.leads / top) * 100}%` }} /></span>
                  <span className="cd-bars__figures"><b>{fmt.number(row.leads)}</b></span>
                </li>
              ))}
            </ul>
          ) : <p className="cd-muted">{m.noLeads}</p>}
          {data.attribution.truncated ? <p className="cd-muted cd-muted--note">{m.truncated}</p> : null}
        </>
      ) : null}
    </SourceSlot>
  );
}

/* ================================================================== */
/* Сайт и поиск (session 6f)                                            */
/* ================================================================== */
type GaBlock = { start: string; end: string; syncedAt: number | null; stale: boolean; sessions: number | null; users: number | null; views: number | null; keyEvents: number | null; engagementRate: number | null };
type SearchBlock = { start: string; end: string; syncedAt: number | null; stale: boolean; clicks: number | null; impressions: number | null; ctr: number | null; position: number | null };
type SiteAnswer = {
  status: "not_configured" | "key_invalid" | "disabled" | "never" | "ok" | "stale" | "error";
  reason: string | null;
  summary: { ga4: GaBlock | null; ga4Previous: GaBlock | null; search: SearchBlock | null } | null;
  syncedAt: number | null; searchSyncedAt: number | null; attemptedAt: number | null;
};
const SITE_STATE: Record<SiteAnswer["status"], SlotState> = { not_configured: "not_configured", key_invalid: "error", disabled: "disabled", never: "no_data", ok: "ok", stale: "stale", error: "error" };

export function SiteSlot({ ctx }: { ctx: Ctx }) {
  const d = useDashText();
  const s = d.site;
  const fmt = useFmt();
  const [remote, setRemote] = useState<Remote<SiteAnswer>>({ state: serverMode ? "loading" : "not_configured", data: null, hidden: false, retry: false });
  const read = useCallback(() => deskRequest<SiteAnswer>("GET", "/v1/desk/analytics", undefined, s.title).then((answer) => {
    if ("data" in answer) setRemote({ state: SITE_STATE[answer.data.status] ?? "error", data: answer.data, hidden: false, retry: false });
    // the route does not exist before the server release — «not connected», not a failure
    else if (answer.status === 404) setRemote({ state: "not_configured", data: null, hidden: false, retry: false });
    else if (answer.status === 403) setRemote({ state: "error", data: null, hidden: true, retry: false });
    // only our own reading may be repeated: the server synchronises with Google once an hour, there is no refresh on request
    else setRemote({ state: "error", data: null, hidden: false, retry: true });
  }), [s.title]);
  useEffect(() => { if (serverMode) void read(); }, [read]);
  const retry = () => { setRemote((current) => ({ ...current, state: "loading", retry: false })); void read(); };
  if (remote.hidden) return null;
  const data = remote.data;
  const ga = data?.summary?.ga4 ?? null;
  const prev = data?.summary?.ga4Previous ?? null;
  const search = data?.summary?.search ?? null;
  const percent = new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 1 });
  const change = new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" });
  const decimal = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const vs = (current: number | null, before: number | null) => (current !== null && before !== null && before > 0 ? s.vsPrev(change.format((current - before) / before)) : undefined);
  const num = (value: number | null) => (value === null ? null : fmt.number(value));
  const range = (block: { start: string; end: string }) => `${fmt.dayNumeric(block.start)} — ${fmt.dayNumeric(block.end)}`;
  const status = data?.status;
  const note = !serverMode ? s.demo
    : remote.state === "not_configured" ? s.notConfiguredNote
    : status === "disabled" ? s.disabledNote
    : status === "key_invalid" || status === "never" ? s.status[status]
    : status === "stale" || status === "error" ? `${data?.reason ? s.reason[data.reason] ?? s.reason.other : s.reason.other} ${s.nextTry}`.trim()
    : undefined;
  const has = Boolean(ga || search);
  return (
    <SourceSlot
      title={s.title}
      state={remote.state}
      note={note}
      onMore={ctx.may("analytics.read") && has ? () => goTo("analytics") : undefined}
      onRetry={remote.retry ? retry : undefined}
      how={[[s.ga, s.howGa], [s.search, s.howSearch], [s.engagement, s.howEngagement], [s.position, s.howPosition]]}
    >
      {has ? (
        <div className="cd-dash__pair">
          <section className="cd-dash__block" aria-label={s.ga}>
            <h3 className="cd-dash__subhead">{s.ga}{ga ? <span>{range(ga)}</span> : null}</h3>
            {ga ? (
              <div className="cd-dash__metrics">
                <Metric label={s.sessions} value={num(ga.sessions)} sub={vs(ga.sessions, prev?.sessions ?? null)} />
                <Metric label={s.users} value={num(ga.users)} />
                <Metric label={s.keyEvents} value={num(ga.keyEvents)} sub={vs(ga.keyEvents, prev?.keyEvents ?? null)} />
                <Metric label={s.engagement} value={ga.engagementRate === null ? null : percent.format(ga.engagementRate)} />
              </div>
            ) : <p className="cd-muted">{d.states.noData}</p>}
            {ga?.syncedAt ? <p className="cd-muted cd-dash__source">{s.updated(fmt.stamp(ctx.state, ga.syncedAt))}</p> : null}
          </section>
          <section className="cd-dash__block" aria-label={s.search}>
            <h3 className="cd-dash__subhead">{s.search}{search ? <span>{range(search)}</span> : null}</h3>
            {search ? (
              <div className="cd-dash__metrics">
                <Metric label={s.clicks} value={num(search.clicks)} />
                <Metric label={s.impressions} value={num(search.impressions)} />
                <Metric label={s.ctr} value={search.ctr === null ? null : percent.format(search.ctr)} />
                <Metric label={s.position} value={search.position === null ? null : decimal.format(search.position)} />
              </div>
            ) : <p className="cd-muted">{d.states.noData}</p>}
            {search?.syncedAt ? <p className="cd-muted cd-dash__source">{s.updated(fmt.stamp(ctx.state, search.syncedAt))}</p> : null}
          </section>
        </div>
      ) : null}
    </SourceSlot>
  );
}
