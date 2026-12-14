"use client";

import { useMemo, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { sourceName, useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { clientTitle, propertyName, useFmt, whenOf } from "@/components/commercial-desk/labels";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataStatusLabel, ExecutionBar, KpiCard, resolveFigure, statusWords, useKitNumbers, ValueKindTag, ZeroLine, type DataStatusView, type KpiDelta, type ValueKind } from "@/components/commercial-desk/cards-v2";
import { useKitText } from "@/components/commercial-desk/kit-text";
import { useQueryParam, type DeskLink } from "@/components/commercial-desk/nav-state";
import { DrillList, DrillPanel, linkTo, useDrill, type DrillItem } from "@/components/commercial-desk/drill";
import { BarList, ColumnChart, Sparkline, TimeSeriesChart, type BarRow, type ColumnRow, type TimePoint } from "@/components/commercial-desk/charts";
import { ObjectCard } from "@/components/commercial-desk/object-card";
import { objectFrames } from "@/components/commercial-desk/object-frames";
import { Chip, StatusChip } from "@/components/commercial-desk/ui";
import { useExecutive, type ExecKpi, type ExecPeriodKpi, type ExecReport } from "@/components/commercial-desk/executive-data";
import { executiveDemo } from "@/components/commercial-desk/executive-demo";
import { negotiationsByProperty } from "@/components/commercial-desk/demo-metrics";
import { carrierOf } from "@/components/commercial-desk/funnel";
import { useExecText, type ExecText } from "@/components/commercial-desk/executive-text";
import { commercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import { tasksOf } from "@/components/commercial-desk/tasks";
import { clock, confirmVisit, type DemoVisit } from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import { LeasingAnalyticsTiles } from "@/components/commercial-desk/leasing-analytics-tiles";
import { serverMode } from "@/components/visit-planner/remote";
import { addDays, confirmsAnyVisit, fromZoned, toZoned } from "@/lib/visits/engine";

/**
 * «ГЛАВНАЯ» — the decision center (OWNER R2, 10.12.2026: the structure is accepted, the look «стандартная административная CRM» is not →
 * improve, never restart; RM P0 part 4). The first screen answers «what is the situation and what waits for me»:
 *  · the brand band — portfolio area, occupied, free now, potential rent (a FORECAST, never revenue), active negotiations, leases;
 *  · «Требует решения» — requests to confirm, overdue actions, next actions, viewing results, replies, publication terms, postponed,
 *    records to clarify. A card opens its records in a DrillPanel; «Подтвердить» sits in the panel under the same rights as in «Заявки»
 *    (OWNER: from a figure to the working action — at most two clicks); the full work is the section with its filters (linkTo, «Назад: Главная»);
 *  · the risks (administrator and management — the server leaves them out for a manager);
 *  · the properties as visual cards (the media library's real photographs, area, free, occupancy, negotiations, clients, viewings);
 *  · the leasing funnel and where the clients come from (absolute scales, every stage / row a door to its list);
 *  · the dynamics of the enquiries with the period before, the period-on-period comparison; marketing and finance; the connections.
 * Data: the figures of GET /v1/desk/executive (6f; its leasing figures are Codex's active-leasing-metrics-v1); the portfolio is the website's
 * register (DeskProperty.portfolio). The drill-down records, the per-property work and the daily enquiries are read from the Desk record with
 * the same functions as «Задачи», «Объекты» and «Аналитика» — a panel says «показано N из M» when the loaded record holds fewer rows than the
 * server's figure. A figure the server leaves out is not drawn. The OWNER preview without a server reads the demonstration's answer of the same
 * shape (executive-demo.ts — stubbed out of the production edition), marked as test data.
 */

const DAYS = ["7", "30", "90"] as const;
const ALL = { property: null, staff: null, source: null };
const DAY = 86_400_000;
/** the route is not on this server (404): every server figure says «не подключено» — never «нет данных», never 0 */
const OFF: DataStatusView = { status: "off", reason: "not_connected", asOf: null };
const NONE: DataStatusView = { status: "no_data", reason: null, asOf: null };

type Fig = { value: number | null; status: DataStatusView; link: DeskLink | null };
type View = { loading: boolean; fallback: DataStatusView };
type Task = ReturnType<typeof tasksOf>[number];

export function Executive({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const x = useExecText();
  const allowed = ctx.may("analytics.read");
  const [daysKey, setDays] = useQueryParam<(typeof DAYS)[number]>("days", DAYS, "30");
  const days = Number(daysKey);
  const remote = useExecutive(days, serverMode && allowed, Math.floor(ctx.now / 300_000));
  const minute = Math.floor(ctx.now / 60_000);
  const demo = useMemo(() => (serverMode || !allowed ? null : demoReport(ctx, days)),
    // the demonstration is counted again when its record changes, once a minute and when the period changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ctx.state, ctx.actor.id, minute, days, allowed]);
  if (!allowed) return null;
  // the server leaves the overview out for this employee: the operational block still reads the record (the work never disappears from «Главная»)
  if (remote.hidden) return <Ops ctx={ctx} />;
  const data: ExecReport | null = serverMode ? remote.data : demo;
  const view: View = {
    loading: serverMode && remote.state === "loading" && !remote.data,
    fallback: serverMode && remote.state === "disabled" ? OFF : NONE,
  };
  const fig = (kpi: ExecKpi | null | undefined): Fig | null => {
    if (kpi === null) return null; // left out by the server for this role
    if (!kpi) return { value: null, status: view.fallback, link: null };
    return { value: kpi.value, status: kpi.dataStatus, link: kpi.link };
  };
  // OWNER 11.12 point 5: the global band «OWNER DEMO · DATE DE TEST» marks the demonstration — no amber chip on every block; one quiet note under the band
  const mark: ReactNode = null;
  return (
    <section className="cd-exec cd-home" aria-label={x.eyebrow}>
      <Band ctx={ctx} properties={properties} data={data} view={view} fig={fig} mark={mark} days={days}
        period={<span className="cd-segment cd-exec__period" role="group" aria-label={x.period}>{DAYS.map((key) => (
          <button key={key} type="button" className="cd-segment__item" aria-pressed={daysKey === key} onClick={() => setDays(key)}>{x.days(Number(key))}</button>
        ))}</span>} />
      {serverMode && remote.state === "disabled" ? <p className="cd-exec__note"><Icon name="lock" size={16} />{x.unavailable}</p> : null}
      {serverMode && remote.retry ? <p className="cd-exec__note is-error"><Icon name="alert" size={16} />{x.failed}<button type="button" className="cd-btn is-tertiary is-sm" onClick={remote.retry}>{x.retry}</button></p> : null}
      {data?.demo ? <p className="cd-exec__note is-demo"><Icon name="flag" size={16} />{x.demoNote}</p> : null}
      {/* NEXT LEVEL (OWNER 11.12, 6f): the first screen — the position, the risks (compact: a tile only for an exceeded threshold), the work */}
      {data?.risks || (view.loading && ctx.may("audit.read")) ? <Risks data={data} view={view} fig={fig} mark={mark} /> : null}
      <Ops ctx={ctx} data={data} view={view} fig={fig} />
      <Objects ctx={ctx} properties={properties} />
      <div className="cd-exec__row">
        <Funnel data={data} view={view} fig={fig} mark={mark} days={days} />
        <Origins data={data} view={view} fig={fig} mark={mark} days={days} />
      </div>
      <div className="cd-exec__row">
        <Dynamics ctx={ctx} days={days} />
        <PeriodCompare data={data} view={view} mark={mark} days={days} />
      </div>
      {/* the channels A–D beside marketing and finance (one row instead of two full-width panels — a shorter page, nothing left out) */}
      <div className="cd-exec__row cd-exec__row--tail">
        <LeasingAnalyticsTiles ctx={ctx} days={days} />
        <Marketing data={data} view={view} mark={mark} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ the demonstration (OWNER preview, no server) */
function demoReport(ctx: Ctx, days: number): ExecReport | null {
  const report = commercialAnalytics(ctx.state, ctx.now, days, ALL);
  const counts = (scope: "me" | "team") => {
    const list = tasksOf(ctx, scope);
    const next = list.filter((task) => task.kind === "next");
    return { next: next.length, overdue: next.filter((task) => task.overdue).length, result: list.filter((task) => task.kind === "result").length, reply: list.filter((task) => task.kind === "reply").length };
  };
  return executiveDemo({ now: ctx.now, days, all: ctx.may("audit.read"), current: report.current, previous: report.previous, bySource: report.bySource, mine: counts("me"), team: counts("team"), marketing: ctx.may("mkt.read") ? { money: ctx.may("fin.read") } : null });
}

/* ------------------------------------------------------------------ helpers */
type Common = { data: ExecReport | null; view: View; fig: (kpi: ExecKpi | null | undefined) => Fig | null; mark: ReactNode };

function deltaOf(x: ExecText, n: ReturnType<typeof useKitNumbers>, kpi: ExecPeriodKpi | undefined, days: number): KpiDelta | null {
  if (!kpi || typeof kpi.value !== "number" || typeof kpi.previous !== "number") return null;
  const diff = kpi.value - kpi.previous;
  return diff > 0 ? { text: x.delta.more(n.number(diff), days), tone: "up" } : diff < 0 ? { text: x.delta.less(n.number(-diff), days), tone: "down" } : { text: x.delta.same(days), tone: "flat" };
}

/** a figure's door: the section with its filters, the page's period / property / employee / source carried, «Назад: Главная» offered */
function useGo() {
  const t = useDeskText();
  return (link: DeskLink | null | undefined) => (link ? () => linkTo(link, { from: t.nav.today }) : undefined);
}

/** a figure the chart can draw (a known value); anything else is «нет данных» on the chart, never 0 */
const known = (f: Fig | null) => (f && typeof f.value === "number" && (f.status.status === "confirmed" || f.status.status === "zero" || f.status.status === "stale") ? f.value : null);

function Head({ title, lead, mark, action }: { title: string; lead?: string; mark?: ReactNode; action?: ReactNode }) {
  return (
    <header className="cd-exec__head">
      <div className="cd-exec__heading"><h2 className="cd-exec__title">{title}</h2>{mark}</div>
      {lead ? <p className="cd-exec__lead">{lead}</p> : null}
      {action ? <div className="cd-exec__action">{action}</div> : null}
    </header>
  );
}

/* ------------------------------------------------------------------ the commercial position */
/**
 * NEXT LEVEL (OWNER 11.12, 6f): the first block of «Главная» is the commercial position on a light surface — three groups of different weight
 * instead of a dark band of equal figures: the SPACE (what is free now at the largest size, the portfolio as one bar — occupied · offered ·
 * the rest, with its legend in m²), the MONEY (the potential rent — a forecast, «≈» and its kind — and the contracts of the period), the
 * DEMAND (the negotiations open now; the enquiries of the period with their weeks as a sparkline — the same record and count as the chart
 * «Обращения по неделям» below). Every figure keeps its door; nothing is left out of the earlier band.
 */
function Band({ ctx, properties, data, view, fig, mark, days, period }: Common & { ctx: Ctx; properties: DeskProperty[]; days: number; period: ReactNode }) {
  const x = useExecText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const go = useGo();
  const weeks = useEnquiryWeeks(ctx, days);
  const area = useMemo(() => new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }), [fmt.intl]);
  const rows = properties.map((item) => ({ item, f: item.portfolio ?? null }));
  const all = rows.length > 0 && rows.every((row) => row.f);
  const total = rows.reduce((sum, row) => sum + (row.f?.buildingArea ?? 0), 0);
  const occupied = rows.reduce((sum, row) => sum + (row.f?.occupied ?? 0), 0);
  const free = rows.reduce((sum, row) => sum + (row.f && row.f.free.state === "offered" ? row.f.free.area : 0), 0);
  const rest = Math.max(0, total - occupied - free);
  const onRequest = rows.filter((row) => row.f?.free.state === "on-request").map((row) => row.item.name);
  // the earliest space to come, with the name of its property (the line reads «Moscova 9: с 15.01.2027 — …», never under another property's name)
  const upcoming = rows.flatMap((row) => (row.f ? row.f.upcoming.map((item) => ({ ...item, name: row.item.name })) : [])).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const asOf = rows.find((row) => row.f)?.f?.asOf ?? null;
  const own: DataStatusView = all ? { status: "confirmed", reason: null, asOf: null } : NONE;
  const share = (part: number) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);
  const pct = total > 0 ? n.pct(share(occupied)) : null;
  const toProperties: DeskLink = { section: "properties" };
  const rent = data?.funnel.potentialRent;
  const rentStatus: DataStatusView = rent ? rent.dataStatus : view.fallback.status === "off" ? OFF : { status: "no_data", reason: "model_pending", asOf: null };
  // one currency: the amount is the figure and the currency its unit (as «м²») — «11 704,05» never breaks inside «EUR»; several: one amount a line
  const rentParts = rent?.value?.byCurrency ?? [];
  const amountOf = (m: (typeof rentParts)[number]) => { const text = n.money(m.amountMinor, m.currency); const tail = `\u00a0${m.currency}`; return text.endsWith(tail) ? text.slice(0, -tail.length) : text; };
  const rentValue: ReactNode = rentParts.length === 1 ? amountOf(rentParts[0]) : rentParts.length ? <>{rentParts.map((m) => <span key={m.currency} className="cd-exec-fig__amount">{n.money(m.amountMinor, m.currency)}</span>)}</> : null;
  const rentUnit = rentParts.length === 1 ? rentParts[0].currency : undefined;
  const contracts = data?.metrics.contracts;
  const contractsFig = fig(contracts);
  const talks = fig(data?.funnel.negotiations);
  const enquiries = data?.metrics.enquiries;
  const enquiriesFig = fig(enquiries);
  const m2 = (value: number) => `${area.format(value)}\u00a0${x.m2}`;
  return (
    <div className="cd-exec-pos">
      <header className="cd-exec-pos__head">
        <h2 className="cd-exec-pos__title">{x.band.title}{mark}</h2>
        {period}
      </header>
      <div className="cd-exec-pos__grid">
        <section className="cd-exec-pos__group is-space" aria-label={x.band.groupSpace}>
          <p className="cd-exec-pos__gtitle">{x.band.groupSpace}</p>
          <BandFigure label={x.band.free} value={all ? area.format(free) : null} unit={x.m2} status={own} accent
            note={<>{onRequest.length ? <span>{x.band.onRequest(onRequest.join(", "))}</span> : null}{upcoming ? <span>{x.band.upcoming(upcoming.name, fmt.dayNumeric(upcoming.from), upcoming.area === null ? "" : m2(upcoming.area))}{upcoming.provisional ? ` · ${x.band.provisional}` : ""}</span> : null}</>}
            onOpen={go(toProperties)} />
          {all && total > 0 ? (
            <button type="button" className="cd-exec-pos__stock" onClick={go(toProperties)}>
              <span className="cd-exec-pos__bar" aria-hidden="true">
                <i className="is-occupied" style={{ width: `${share(occupied)}%` }} />
                <i className="is-free" style={{ width: `${share(free)}%` }} />
                <i className="is-rest" style={{ width: `${share(rest)}%` }} />
              </span>
              <span className="cd-exec-pos__legend">
                <span><i className="is-occupied" />{x.band.occupied}<b>{m2(occupied)}</b>{pct ? <em>{pct}</em> : null}</span>
                <span><i className="is-free" />{x.band.offered}<b>{m2(free)}</b></span>
                <span><i className="is-rest" />{x.band.rest}<b>{m2(rest)}</b></span>
              </span>
              <span className="cd-exec-pos__total">{x.band.area}<b>{m2(total)}</b><span>{x.band.objects(rows.length)}</span><Icon name="arrowRight" size={16} /></span>
            </button>
          ) : (
            <BandFigure label={x.band.occupied} value={all ? area.format(occupied) : null} unit={x.m2} status={own} note={pct ? x.band.ofArea(pct) : null} onOpen={go(toProperties)} />
          )}
        </section>
        <section className="cd-exec-pos__group is-money" aria-label={x.band.groupMoney}>
          <p className="cd-exec-pos__gtitle">{x.band.groupMoney}</p>
          <BandFigure label={x.band.rent} value={rentValue} unit={rentUnit} status={rentStatus} raw={rentValue ? 1 : null} note={x.band.rentNote} onOpen={go(rent?.link ?? { section: "deals" })} loading={view.loading} money kind="forecast" />
          <BandFigure label={x.band.contracts} value={contractsFig && typeof contractsFig.value === "number" ? n.number(contractsFig.value) : null} raw={contractsFig?.value ?? null}
            status={contractsFig?.status ?? view.fallback} note={contracts ? deltaOf(x, n, contracts, days)?.text ?? null : null} onOpen={go(contractsFig?.link)} loading={view.loading} />
        </section>
        <section className="cd-exec-pos__group is-demand" aria-label={x.band.groupDemand}>
          <p className="cd-exec-pos__gtitle">{x.band.groupDemand}</p>
          {talks ? (
            <BandFigure label={x.r2.negotiations} value={typeof talks.value === "number" ? n.number(talks.value) : null} raw={talks.value}
              status={talks.status} note={x.r2.negotiationsNote} onOpen={go(talks.link)} loading={view.loading} />
          ) : null}
          {enquiriesFig ? (
            <BandFigure label={x.r2.enquiries} value={typeof enquiriesFig.value === "number" ? n.number(enquiriesFig.value) : null} raw={enquiriesFig.value}
              status={enquiriesFig.status} note={enquiries ? deltaOf(x, n, enquiries, days)?.text ?? null : null} onOpen={go(enquiriesFig.link)} loading={view.loading}
              spark={<Sparkline points={weeks.report.main} label={weeks.bucket === "day" ? x.r2.dynamicsDay : x.r2.dynamicsWeek} />} />
          ) : null}
        </section>
      </div>
      {asOf ? <p className="cd-exec-pos__source">{x.band.source(fmt.dayNumeric(asOf))}</p> : null}
    </div>
  );
}

function BandFigure({ label, value, unit, raw, status, note, onOpen, loading, accent, money, meter, kind, spark }: {
  label: string; value: ReactNode | null; unit?: string; raw?: number | null; status: DataStatusView; note?: ReactNode; onOpen?: () => void;
  loading?: boolean; accent?: boolean; money?: boolean; meter?: number | null;
  /** the figure's own trend beside it (a Sparkline of a real series) */
  spark?: ReactNode;
  /** what the figure IS (d5's ValueKind) when it is not a plain fact: a forecast reads «≈», quieter, with its mark and word — never colour alone */
  kind?: ValueKind;
}) {
  const k = useKitText();
  const n = useKitNumbers();
  const { status: s, shown } = resolveFigure(value, status, raw);
  const w = statusWords(k, s, n.stamp);
  const drawn = !loading && shown !== null;
  const body = (
    <>
      <span className="cd-exec-fig__label"><span>{label}</span>{onOpen ? <Icon name="arrowRight" size={16} className="cd-exec-fig__go" /> : null}</span>
      {loading ? <span className="cd-exec-fig__skeleton"><span className="cd-visually-hidden">{k.status.no_data}</span></span>
        : drawn ? <span className={`cd-exec-fig__figure${money ? " is-money" : ""}`}>{kind === "forecast" ? <span className="cd-exec-fig__approx" aria-hidden="true">≈</span> : null}<b className="cd-exec-fig__value">{shown}</b>{unit ? <span className="cd-exec-fig__unit">{unit}</span> : null}{spark}</span>
        : <span className="cd-exec-fig__absent"><Icon name={w.icon} size={16} />{w.word}</span>}
      {meter !== null && meter !== undefined && drawn ? <span className="cd-exec-fig__meter" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, meter * 100))}%` }} /></span> : null}
      {drawn && kind ? <ValueKindTag kind={kind} /> : null}
      {drawn ? <DataStatusLabel status={s} /> : null}
      {note ? <span className="cd-exec-fig__note">{note}</span> : null}
    </>
  );
  const className = `cd-exec-fig${accent ? " is-accent" : ""}${kind === "forecast" ? " is-forecast" : ""}${drawn ? "" : ` is-${w.kind === "off" ? "off" : "absent"}`}`;
  return onOpen ? <button type="button" className={className} onClick={onOpen}>{body}</button> : <div className={className}>{body}</div>;
}

/* ------------------------------------------------------------------ «Требует решения»: one operational list, the tiles its filters */
type OpsKey = "request" | "overdue" | "next" | "result" | "reply" | "call";
type OpsView = OpsKey | "all";
const OPS: readonly OpsKey[] = ["request", "overdue", "next", "result", "reply", "call"];
const VIEWS: readonly OpsView[] = ["all", ...OPS];
type Enquiry = Ctx["state"]["enquiries"][number];
type Row = { key: string; kind: Exclude<OpsKey, "overdue">; overdue: boolean; at: number; task: Task | null; enquiry: Enquiry | null };
/** the rows the block shows before «Весь список» (the panel holds every row — its count is the tile's figure) */
const SHOWN = 6;
/** the tiles a client or a colleague is waiting on — at figure size; the planned work is the compact second tier (PRODUCT EXCELLENCE, 6f) */
const MAJOR: readonly OpsKey[] = ["request", "overdue", "reply"];
const LOCAL: View = { loading: false, fallback: NONE };
const localFig = (kpi: ExecKpi | null | undefined): Fig | null => (kpi === null ? null : kpi ? { value: kpi.value, status: kpi.dataStatus, link: kpi.link } : { value: null, status: NONE, link: null });
const DAY_STATUSES = ["requested", "confirmed", "completed", "no_show"];

/**
 * «Требует решения» (OWNER 11.12.2026 «CONDITIONAL APPROVAL & DESIGN FREEZE», point 7): the five operational blocks of the earlier «Главная»
 * — the decision cards, «Требует реакции», «Следующие действия», today's and the coming viewings — are ONE block. The counter tiles are the
 * filters of one list (a second press clears the filter; the filter lives in the address — ?work=… — so «Назад» brings it back); a row opens
 * its record and offers the working action of the earlier queue under the same rights (confirm a request · plan a viewing from a dialogue ·
 * create a viewing from a call); «Весь список» opens the panel with every row (?drill=exec-<filter> — the R2 addresses keep working; the panel's
 * count is the tile's figure, «показано N из M» when the loaded record holds fewer). The column «Сегодня» — the day's viewings and the next
 * seven days. The figures and the lists are the earlier ones, unchanged (tasksOf = «Задачи»; the server's figures where the server gives them).
 * The roles without analytics read the same block from the record alone; the three figures of their earlier tiles that are not a task
 * (new dialogues, negotiations, offers) stay as the quiet figures under the tiles.
 */
export function Ops({ ctx, data = null, view = LOCAL, fig = localFig }: { ctx: Ctx; data?: ExecReport | null; view?: View; fig?: (kpi: ExecKpi | null | undefined) => Fig | null }) {
  const x = useExecText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const t = useDeskText();
  const go = useGo();
  const { state, now } = ctx;
  // the server's figures where the executive overview is there (loading, answered, or «не подключено»); the record alone otherwise
  const server = ctx.may("analytics.read") && (data !== null || view.loading || view.fallback.status === "off");
  const team = data?.tasks.team ?? null;
  // the team list: the server's team figures for the analytics roles; the record in the employee's scope for the others (the earlier queue)
  const teamOk = server ? Boolean(team) : true;
  const [scope, setScope] = useQueryParam<"me" | "team">("scope", ["me", "team"], teamOk ? "team" : "me");
  const listScope: "me" | "team" = scope === "team" && teamOk ? "team" : "me";
  const set = server ? (listScope === "team" && team ? team : data?.tasks.mine) : undefined;
  const [filter, setFilter] = useQueryParam<OpsView>("work", VIEWS, "all");
  const drills: Record<OpsView, ReturnType<typeof useDrill>> = {
    all: useDrill("exec-all"),
    request: useDrill("exec-request"),
    overdue: useDrill("exec-overdue"),
    next: useDrill("exec-next"),
    result: useDrill("exec-result"),
    reply: useDrill("exec-reply"),
    call: useDrill("exec-call"),
  };
  // the records: «Задачи» (the same function, the scope the tiles show) and the calls / listing enquiries without a viewing (the earlier queue)
  const rows: Row[] = [
    ...tasksOf(ctx, listScope).map((task): Row => ({ key: task.key, kind: task.kind, overdue: task.overdue, at: task.at, task, enquiry: null })),
    ...state.enquiries.filter((item) => !item.handled && !(item.clientId && carrierOf(state, "client", item.clientId))).map((item): Row => ({ key: `c-${item.id}`, kind: "call", overdue: false, at: item.at, task: null, enquiry: item })),
  ].sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.at - b.at);
  const lists: Record<OpsView, Row[]> = {
    all: rows,
    request: rows.filter((row) => row.kind === "request"),
    overdue: rows.filter((row) => row.kind === "next" && row.overdue),
    next: rows.filter((row) => row.kind === "next"),
    result: rows.filter((row) => row.kind === "result"),
    reply: rows.filter((row) => row.kind === "reply"),
    call: rows.filter((row) => row.kind === "call"),
  };
  const counted = (count: number): DataStatusView => ({ status: count ? "confirmed" : "zero", reason: null, asOf: now });
  const local = (key: OpsView): Fig => ({ value: lists[key].length, status: counted(lists[key].length), link: null });
  const taskLink = (kind: string, more: Record<string, string> = {}): DeskLink => ({ section: "tasks", filters: { scope: listScope, kind, ...more } });
  // «Открыть раздел»: «Задачи» with the scope and kind of the list; the calls — «Заявки и звонки»
  const full: Record<OpsView, DeskLink> = { all: taskLink("all"), request: taskLink("request"), overdue: taskLink("next", { overdue: "1" }), next: taskLink("next"), result: taskLink("result"), reply: taskLink("reply"), call: { section: "requests" } };
  const figs: Record<OpsKey, Fig | null> = {
    request: local("request"),
    overdue: set ? { value: set.next.overdue, status: set.next.dataStatus, link: full.overdue } : server ? fig(undefined) : local("overdue"),
    next: set ? fig(set.next) : server ? fig(undefined) : local("next"),
    result: set ? fig(set.result) : server ? fig(undefined) : local("result"),
    reply: set ? fig(set.reply) : server ? fig(undefined) : ctx.may("chat.read") ? local("reply") : null,
    call: local("call"),
  };
  const label: Record<OpsView, string> = { all: x.ops.all, request: x.r2.request, overdue: x.r2.overdue, next: x.work.next, result: x.work.result, reply: x.work.reply, call: t.requests.calls };
  const note: Record<OpsView, string> = {
    all: x.ops.allNote, request: x.r2.requestNote, overdue: x.r2.overdueNote, next: x.work.nextNote(n.number(set ? set.next.overdue : lists.overdue.length)),
    result: x.work.resultNote, reply: x.work.replyNote, call: x.ops.callNote,
  };
  const icon: Record<OpsKey, IconName> = { request: "hourglass", overdue: "alert", next: "checklist", result: "flag", reply: "inbox", call: "phone" };
  const tileLoading = (key: OpsKey) => view.loading && key !== "request" && key !== "call";
  const tiles = OPS.filter((key) => figs[key]);
  // the figures that are not a list of tasks — doors to their sections (the analytics roles: the server's terms; the others: their earlier tiles)
  const since = now - 30 * DAY;
  const more: { key: string; label: string; f: Fig | null }[] = server ? [
    { key: "deadline", label: x.work.deadline, f: set ? fig(set.deadline) : fig(undefined) },
    { key: "postponed", label: x.work.postponed, f: fig(data?.funnel.postponed) },
    { key: "clarifications", label: x.work.clarifications, f: fig(data?.funnel.clarifications) },
  ] : [
    { key: "talks", label: t.overview.kpi.newTalks, f: ((count) => ({ value: count, status: counted(count), link: { section: "chat" } }))(state.conversations.filter((talk) => talk.status === "new").length) },
    { key: "deals", label: t.overview.kpi.deals, f: ((count) => ({ value: count, status: counted(count), link: { section: "deals" } }))(state.clients.filter((client) => ["visit_planned", "visited", "offer_sent", "negotiation"].includes(client.stage)).length) },
    ...(ctx.may("client.read") ? [{ key: "offers", label: t.overview.kpi.offers, f: ((count: number): Fig => ({ value: count, status: counted(count), link: { section: "offers" } }))(state.offers.filter((offer) => (offer.sentAt ?? offer.at) >= since).length) }] : []),
  ];
  const itemOf = (row: Row): DrillItem => {
    const kind = filter === "all" ? <span className="cd-ops__kind">{x.ops.kind[row.kind]}</span> : null;
    if (row.enquiry) {
      const item = row.enquiry;
      return {
        id: row.key,
        title: item.title,
        meta: <>{kind}<b>{propertyName(item.propertyId)}</b>{` · ${sourceName(t, item.channel)} · ${item.excerpt}`}</>,
        due: { text: fmt.ago(item.at, now), late: false },
        onOpen: () => linkTo({ section: "requests" }, { from: t.nav.today }),
        action: ctx.may("visit.create") ? (
          <button type="button" className="cd-btn is-secondary is-sm" onClick={() => ctx.open({ create: item.id })}><Icon name="calendar" size={16} /><span>{t.requests.createVisit}</span></button>
        ) : undefined,
      };
    }
    const task = row.task as Task;
    const visit = task.kind === "request" || task.kind === "result" ? state.visits.find((item) => task.key === `q-${item.id}` || task.key === `r-${item.id}`) ?? null : null;
    // «Подтвердить» only where «Заявки» would offer it: a request, the right to confirm, and the visit is this employee's or they confirm any
    const may = Boolean(visit && task.kind === "request" && visit.status === "requested" && ctx.may("visit.confirm") && (confirmsAnyVisit(ctx.actor.roles) || visit.staffId === ctx.actor.id));
    const talkId = task.kind === "reply" ? task.key.slice(2) : null;
    return {
      id: task.key,
      title: task.title,
      meta: task.kind === "next" ? <>{kind}<b>{task.meta}</b></> : visit ? <>{kind}<b>{propertyName(visit.propertyId)}</b>{" · "}<span className="cd-ops__ref">{visit.ref}</span></> : <>{kind}{task.meta}</>,
      due: task.kind === "request" && visit ? { text: fmt.stamp(state, visit.startUtc), late: visit.startUtc < now }
        : task.kind === "reply" ? { text: fmt.ago(task.at, now), late: task.overdue }
        : { text: fmt.stamp(state, task.at), late: task.overdue },
      onOpen: task.open,
      action: may && visit ? (
        <button type="button" className="cd-btn is-primary is-sm" onClick={() => commit(confirmVisit(state, visit.id, ctx.actor.id, clock()))}><Icon name="check" size={16} /><span>{x.r2.confirm}</span></button>
      ) : talkId && ctx.may("visit.create") ? (
        <button type="button" className="cd-btn is-secondary is-sm" onClick={() => ctx.open({ create: talkId })}><Icon name="calendar" size={16} /><span>{t.overview.planVisit}</span></button>
      ) : undefined,
    };
  };
  const list = lists[filter];
  const total = filter === "all" ? list.length : figs[filter]?.value ?? null;
  const open = VIEWS.find((key) => drills[key].open) ?? null;
  const openFig = open === null ? null : open === "all" ? local("all") : figs[open];
  const fullOf = (link: DeskLink) => ({ link, section: (t.nav as Record<string, string>)[link.section] ?? t.nav.tasks, from: t.nav.today });
  const section = (link: DeskLink) => (t.nav as Record<string, string>)[link.section] ?? t.nav.tasks;
  // «Сегодня»: the day's viewings and the next seven days (the earlier «Просмотры сегодня» and «Ближайшие просмотры»)
  const today = toZoned(now, state.config.timezone).date;
  const day = state.visits.filter((visit) => whenOf(state, visit).date === today && DAY_STATUSES.includes(visit.status)).sort((a, b) => a.startUtc - b.startUtc);
  const upcoming = state.visits.filter((visit) => (visit.status === "requested" || visit.status === "confirmed") && whenOf(state, visit).date > today && whenOf(state, visit).date <= addDays(today, 7)).sort((a, b) => a.startUtc - b.startUtc);
  const visitLine = (visit: DemoVisit, upcomingLine: boolean) => {
    const when = whenOf(state, visit);
    const client = state.clients.find((item) => item.id === visit.clientId);
    return (
      <li key={visit.id} className={`cd-ops__visit is-${visit.status}${visit.endUtc < now ? " is-past" : ""}`}>
        <button type="button" className="cd-ops__vopen" onClick={() => ctx.open({ visit: visit.id })}>
          <span className="cd-ops__vtime"><b>{when.time}</b><span>{upcomingLine ? fmt.dayRelative(when.date, today) : when.end}</span></span>
          <span className="cd-ops__vbody">
            <b className="cd-ops__vclient">{client ? clientTitle(client) : visit.ref}</b>
            <span className="cd-ops__vmeta"><span className="cd-prop"><Icon name="building" size={14} /><b>{propertyName(visit.propertyId)}</b></span><span>{fmt.staffName(state, visit.staffId)}</span></span>
          </span>
          <StatusChip status={visit.status} />
        </button>
      </li>
    );
  };
  const action = teamOk ? (
    <span className="cd-segment" role="group" aria-label={x.r2.decide}>
      {(["team", "me"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={scope === key} onClick={() => setScope(key)}>{key === "team" ? x.work.team : x.work.mine}</button>)}
    </span>
  ) : null;
  return (
    <section className="cd-exec-panel cd-ops" aria-label={x.r2.decide}>
      <Head title={x.r2.decide} lead={x.ops.lead} action={action} />
      {/* PRODUCT EXCELLENCE (6f, 11.12): two tiers instead of six equal tiles — what a client or a colleague is waiting for (to confirm · overdue ·
          to answer) at figure size; the planned work (next actions · results · calls) as compact rows beside them. Same filters, same figures. */}
      <div className="cd-ops__tiles" role="group" aria-label={x.ops.filters} data-count={tiles.length}>
        {[tiles.filter((key) => MAJOR.includes(key)), tiles.filter((key) => !MAJOR.includes(key))].map((keys, tier) => (keys.length ? (
          <div key={tier} className={tier ? "cd-ops__minor" : "cd-ops__major"} data-count={keys.length}>
            {keys.map((key) => {
              const f = figs[key] as Fig;
              const on = filter === key;
              return (
                <div key={key} className={`cd-ops__tile${on ? " is-on" : ""}${f.value === 0 ? " is-zero" : ""}`}>
                  <KpiCard label={label[key]} icon={icon[key]} value={typeof f.value === "number" ? n.number(f.value) : null} raw={f.value} status={f.status}
                    note={on ? <span className="cd-visually-hidden">{x.ops.selected}</span> : undefined} loading={tileLoading(key)}
                    tone={(key === "request" || key === "overdue") && typeof f.value === "number" && f.value > 0 ? "attention" : undefined}
                    onOpen={() => setFilter(on ? "all" : key)} />
                </div>
              );
            })}
          </div>
        ) : null))}
      </div>
      {more.some((item) => item.f) ? (
        <ul className="cd-ops__more" aria-label={x.ops.more}>
          {more.map((item) => (item.f ? <li key={item.key}><MoreFigure label={item.label} f={item.f} loading={view.loading && server} onOpen={go(item.f.link)} /></li> : null))}
        </ul>
      ) : null}
      <div className="cd-ops__body">
        <div className="cd-ops__list">
          <header className="cd-ops__lhead">
            <h3 className="cd-ops__ltitle">{label[filter]}<span className="cd-ops__lcount">{n.number(list.length)}</span></h3>
            {filter !== "all" ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setFilter("all")}><Icon name="close" size={14} /><span>{x.ops.reset}</span></button> : null}
            <p className="cd-ops__lnote">{note[filter]}</p>
            {typeof total === "number" && total > list.length ? <p className="cd-ops__lnote is-partial"><Icon name="alert" size={14} />{x.ops.partial(n.number(list.length), n.number(total))}</p> : null}
          </header>
          {list.length ? <DrillList items={list.slice(0, SHOWN).map(itemOf)} label={label[filter]} />
            : <p className="cd-ops__empty"><Icon name="checkCircle" size={16} />{filter === "all" ? x.ops.empty : x.ops.emptyFiltered}</p>}
          <div className="cd-ops__lfoot">
            {list.length > SHOWN ? <button type="button" className="cd-btn is-secondary is-sm" onClick={drills[filter].show}>{x.ops.showAll(n.number(list.length))}</button> : null}
            <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => linkTo(full[filter], { from: t.nav.today })}><span>{section(full[filter])}</span><Icon name="arrowRight" size={16} /></button>
          </div>
        </div>
        <aside className="cd-ops__day" aria-label={x.ops.today}>
          <header className="cd-ops__lhead">
            <h3 className="cd-ops__ltitle">{x.ops.today}<span className="cd-ops__lcount">{n.number(day.length)}</span></h3>
            <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => linkTo({ section: "calendar" }, { from: t.nav.today })}><span>{t.nav.calendar}</span><Icon name="arrowRight" size={16} /></button>
          </header>
          {day.length ? <ol className="cd-ops__visits">{day.map((visit) => visitLine(visit, false))}</ol>
            : <p className="cd-ops__empty is-quiet"><Icon name="calendar" size={16} />{t.overview.scheduleEmpty}</p>}
          <h4 className="cd-ops__dsub">{t.overview.upcoming}<span className="cd-ops__lcount">{n.number(upcoming.length)}</span></h4>
          {upcoming.length ? <ol className="cd-ops__visits">{upcoming.slice(0, 5).map((visit) => visitLine(visit, true))}</ol>
            : <p className="cd-ops__empty is-quiet"><Icon name="calendar" size={16} />{t.overview.upcomingEmpty}</p>}
          {upcoming.length > 5 ? <button type="button" className="cd-btn is-tertiary is-sm cd-ops__dmore" onClick={() => linkTo({ section: "visits" }, { from: t.nav.today })}><span>{x.ops.allVisits(n.number(upcoming.length))}</span><Icon name="arrowRight" size={16} /></button> : null}
        </aside>
      </div>
      {open && openFig ? (
        <DrillPanel title={label[open]} kicker={x.r2.decide} count={lists[open].length} total={typeof openFig.value === "number" ? openFig.value : null}
          status={openFig.status} onClose={drills[open].hide} full={fullOf(full[open])}>
          <DrillList items={lists[open].map(itemOf)} label={label[open]} />
        </DrillPanel>
      ) : null}
    </section>
  );
}

/** a quiet figure under the tiles: the label, the figure in bold, the door to its section */
function MoreFigure({ label, f, loading, onOpen }: { label: string; f: Fig; loading: boolean; onOpen?: () => void }) {
  const k = useKitText();
  const n = useKitNumbers();
  const { status: s, shown } = resolveFigure(typeof f.value === "number" ? n.number(f.value) : null, f.status, f.value);
  const w = statusWords(k, s, n.stamp);
  const body = (
    <>
      <span className="cd-ops__mlabel">{label}</span>
      {loading ? <span className="cd-exec-fig__skeleton is-sm" /> : shown !== null ? <b className="cd-ops__mvalue">{shown}</b> : <span className="cd-ops__mabsent"><Icon name={w.icon} size={14} />{w.word}</span>}
      {onOpen ? <Icon name="arrowRight" size={14} className="cd-ops__mgo" /> : null}
    </>
  );
  return onOpen ? <button type="button" className="cd-ops__mfig" onClick={onOpen}>{body}</button> : <span className="cd-ops__mfig">{body}</span>;
}

/* ------------------------------------------------------------------ the risks */
function Risks({ data, view, fig, mark }: Common) {
  const x = useExecText();
  const n = useKitNumbers();
  const go = useGo();
  const r = data?.risks ?? null;
  const keys = r?.integrations.keys ?? [];
  const items: { key: string; label: string; icon: IconName; f: Fig | null; note?: ReactNode }[] = [
    { key: "unanswered", label: x.risks.unanswered, icon: "inbox", f: fig(r?.unanswered) },
    { key: "overdue", label: x.risks.overdue, icon: "alert", f: fig(r?.overdue) },
    { key: "stalled", label: x.risks.stalled(r?.stalled.days ?? 14), icon: "hourglass", f: fig(r?.stalled) },
    { key: "terms", label: x.risks.terms, icon: "offer", f: fig(r?.terms) },
    { key: "publication", label: x.risks.publication, icon: "megaphone", f: r ? fig(r.publication) : fig(undefined), note: x.risks.publicationNote },
    { key: "integrations", label: x.risks.integrations, icon: "pulse", f: fig(r?.integrations), note: r ? x.risks.integrationsNote(keys.map((key) => x.marketing.keys[key] ?? key).join(", ")) : null },
  ];
  // PRODUCT EXCELLENCE (6f, 11.12): a tile only for a threshold that is exceeded; the zeros and the checks without data are one quiet line of
  // figures (each still opens its list and says its state in words) — «Риски» no longer spends six tiles to say «всё в порядке»
  const shown = items.filter((item) => item.f);
  const hot = view.loading ? shown : shown.filter((item) => typeof item.f?.value === "number" && item.f.value > 0);
  const calm = view.loading ? [] : shown.filter((item) => !hot.includes(item));
  const zero = calm.filter((item) => item.f?.value === 0);
  const unknown = calm.filter((item) => item.f?.value !== 0);
  return (
    <section className={`cd-exec-panel cd-exec-risks${hot.length ? "" : " is-calm"}`} aria-label={x.risks.title}>
      <Head title={x.risks.title} lead={hot.length ? x.risks.lead : undefined} mark={mark} />
      {hot.length ? (
        // NEXT LEVEL (6f, 11.12): an exceeded threshold is a compact row of a list (icon · what · why · the figure · the way to the list),
        // ordered by size — no longer a large tile; the figure stays the figure of the record and the row opens the same list
        <ul className="cd-exec-risks__list" data-count={hot.length}>
          {[...hot].sort((a, b) => (b.f?.value ?? 0) - (a.f?.value ?? 0)).map((item) => {
            const f = item.f as Fig;
            const open = go(f.link);
            const body = (
              <>
                <span className="cd-exec-risks__icon" aria-hidden><Icon name={item.icon} size={18} /></span>
                <span className="cd-exec-risks__what">
                  <span className="cd-exec-risks__label">{item.label}</span>
                  {item.note ? <span className="cd-exec-risks__note">{item.note}</span> : null}
                </span>
                {view.loading ? <span className="cd-exec-fig__skeleton is-sm" /> : <b className="cd-exec-risks__value">{typeof f.value === "number" ? n.number(f.value) : null}</b>}
                {open ? <Icon name="arrowRight" size={16} className="cd-exec-risks__go" /> : null}
              </>
            );
            return <li key={item.key}>{open ? <button type="button" className="cd-exec-risks__row" onClick={open}>{body}</button> : <div className="cd-exec-risks__row">{body}</div>}</li>;
          })}
        </ul>
      ) : <p className="cd-exec-risks__calm"><Icon name="checkCircle" size={18} />{x.risks.calm}</p>}
      {zero.length ? <ZeroLine items={zero.map((item) => ({ key: item.key, label: item.label, onOpen: go(item.f?.link) }))} /> : null}
      {unknown.length ? (
        <ul className="cd-ops__more cd-exec-risks__rest" aria-label={x.risks.rest}>
          {unknown.map((item) => { const f = item.f as Fig; return <li key={item.key}><MoreFigure label={item.label} f={f} loading={false} onOpen={go(f.link)} /></li>; })}
        </ul>
      ) : null}
    </section>
  );
}
/* ------------------------------------------------------------------ the properties as visual cards */
function Objects({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const x = useExecText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const lang = useDeskLang();
  const t = useDeskText();
  const area = useMemo(() => new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }), [fmt.intl]);
  if (!properties.length) return null;
  const { state, now } = ctx;
  // «Переговоры» by property: the one definition of the header and the funnel (demo-metrics.ts, active-leasing-metrics-v1) — the cards add up to them
  const talksBy = negotiationsByProperty(state);
  return (
    <section className="cd-exec-panel cd-exec-objects" aria-label={x.r2.objects}>
      <Head title={x.r2.objects} lead={x.r2.objectsLead} />
      <ul className="cd-objgrid">
        {properties.map((item) => {
          const f = item.portfolio ?? null;
          const src = objectFrames(item.slug)?.main.src ?? item.image;
          // clients in work and viewings ahead — the clients' cards and the visits of the record
          const talks = talksBy.get(item.slug) ?? 0;
          const clients = state.clients.filter((client) => client.propertyId === item.slug && client.stage !== "won" && client.stage !== "lost").length;
          const visits = state.visits.filter((visit) => visit.propertyId === item.slug && (visit.status === "requested" || visit.status === "confirmed") && visit.endUtc >= now).length;
          const pct = f && f.buildingArea > 0 ? Math.round((f.occupied / f.buildingArea) * 1000) / 10 : null;
          const next = f ? [...f.upcoming].sort((a, b) => a.from.localeCompare(b.from))[0] ?? null : null;
          const freeText = !f ? null : f.free.state === "offered" ? `${area.format(f.free.area)}\u00a0${x.m2}` : f.free.state === "fully-let" ? x.r2.fullyLet : x.r2.onRequest;
          const status = !f ? null : f.free.state === "offered" ? <Chip tone="success" icon="check" label={item.status[lang]} />
            : f.free.state === "fully-let" ? <Chip tone="neutral" icon="lock" label={x.r2.fullyLet} /> : <Chip tone="pending" icon="hourglass" label={x.r2.onRequest} />;
          return (
            <li key={item.slug}>
              <ObjectCard name={item.name}
                photo={src ? { src, alt: item.name } : null}
                meta={item.place[lang]}
                status={status}
                // the large first figure is always a NUMBER (PRODUCT EXCELLENCE, 11.12): the free area when there is an offer, else the
                // property area \u2014 \u00ab\u0421\u0434\u0430\u043d\u043e \u043f\u043e\u043b\u043d\u043e\u0441\u0442\u044c\u044e\u00bb / \u00ab\u041f\u043e \u0437\u0430\u043f\u0440\u043e\u0441\u0443\u00bb stay words (the status chip and a normal fact), never at figure size
                facts={f && f.free.state === "offered" ? [
                  ...(freeText ? [{ label: x.r2.free, value: freeText }] : []),
                  { label: x.r2.talks, value: n.number(talks) },
                  { label: x.r2.area, value: `${area.format(f.buildingArea)}\u00a0${x.m2}` },
                  { label: x.r2.clients, value: n.number(clients) },
                  { label: x.r2.visits, value: n.number(visits) },
                ] : [
                  { label: x.r2.area, value: f ? `${area.format(f.buildingArea)}\u00a0${x.m2}` : x.r2.noFigures },
                  { label: x.r2.talks, value: n.number(talks) },
                  ...(freeText ? [{ label: x.r2.free, value: freeText }] : []),
                  { label: x.r2.clients, value: n.number(clients) },
                  { label: x.r2.visits, value: n.number(visits) },
                ]}
                occupancy={pct === null ? null : { pct, note: next ? x.r2.nextFree(fmt.dayNumeric(next.from), next.area === null ? "" : `${area.format(next.area)}\u00a0${x.m2}`) : undefined }}
                openLabel={x.r2.openObject}
                onOpen={() => linkTo({ section: "properties", filters: { property: item.slug } }, { from: t.nav.today })} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ the funnel */
function Funnel({ data, view, fig, mark, days }: Common & { days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const go = useGo();
  const stages: { key: keyof ExecText["funnel"]["stages"]; kpi: ExecKpi | undefined }[] = [
    { key: "potential", kpi: data?.funnel.potential },
    { key: "enquiries", kpi: data?.metrics.enquiries },
    { key: "qualified", kpi: data?.funnel.qualified },
    { key: "viewings", kpi: data?.metrics.viewings },
    { key: "offers", kpi: data?.funnel.offers },
    { key: "negotiations", kpi: data?.funnel.negotiations },
    { key: "contracts", kpi: data?.funnel.contracts },
  ];
  // the stages are separate server figures (a snapshot, events of the period, open counts): never a conversion between them — steps off
  // the steps are events of the period; «Переговоры» is the count open NOW (active_negotiations): PRODUCT EXCELLENCE (6f, 11.12) — it leaves the
  // row of period steps and stands under a line inside the frame, so «за 30 дней» and «сейчас» never read as one sequence
  const list: ColumnRow[] = stages.flatMap((stage) => {
    if (stage.key === "negotiations") return [];
    const f = fig(stage.kpi);
    return f ? [{ id: stage.key, label: x.funnel.stages[stage.key], value: known(f), onOpen: go(f.link) }] : [];
  });
  const nowFig = fig(data?.funnel.negotiations);
  const nowValue = nowFig ? known(nowFig) : null;
  const now = nowFig ? (
    <button type="button" className="cd-exec-funnel__now" onClick={go(nowFig.link)}>
      <span className="cd-exec-funnel__nowlabel">{x.funnel.negotiationsNow}</span>
      <b className="cd-exec-funnel__nowvalue">{nowValue === null ? <DataStatusLabel status={nowFig.status} always compact /> : n.number(nowValue)}</b>
      <Icon name="arrowRight" size={14} />
    </button>
  ) : null;
  if (view.loading) {
    return (
      <section className="cd-exec-panel cd-exec-chart" aria-label={x.funnel.title} aria-busy="true">
        <Head title={x.funnel.title} lead={x.funnel.lead(days)} mark={mark} />
        <span className="cd-exec-fig__skeleton" />
      </section>
    );
  }
  return (
    <div className="cd-exec-chart">
      {/* NEXT LEVEL (6f, 11.12): the period's figures are independent events — columns on one scale, not a funnel (no step, no conversion) */}
      <ColumnChart title={x.funnel.title} subtitle={x.funnel.leadPeriod(days)} rows={list} format={(value) => n.number(value)} action={mark} status={data ? null : view.fallback} after={now} />
    </div>
  );
}

/* ------------------------------------------------------------------ where the clients come from */
function Origins({ data, view, fig, mark, days }: Common & { days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const t = useDeskText();
  const go = useGo();
  const outbound = fig(data?.funnel.outbound);
  const incoming = fig(data?.metrics.enquiries);
  const brokers = fig(data?.funnel.brokers);
  const pending = data?.funnel.brokersPending;
  const disputed = data?.funnel.brokersDisputed;
  const rows: BarRow[] = (data?.metrics.sources ?? []).filter((row) => typeof row.value === "number" && row.value > 0).map((row) => ({
    id: row.source, label: sourceName(t, row.source as Parameters<typeof sourceName>[1]), value: row.value, onOpen: go(row.link),
  }));
  const card = (label: string, icon: IconName, f: Fig | null, note: ReactNode, delta?: KpiDelta | null) => (f ? (
    <KpiCard label={label} icon={icon} value={typeof f.value === "number" ? n.number(f.value) : null} raw={f.value} status={f.status} note={note} delta={delta} loading={view.loading} onOpen={go(f.link)} />
  ) : null);
  return (
    <section className="cd-exec-panel cd-exec-origins" aria-label={x.funnel.origin}>
      <Head title={x.funnel.origin} mark={mark} />
      <div className="cd-exec-origins__cards">
        {card(x.funnel.outbound, "search", outbound, x.funnel.outboundNote)}
        {card(x.funnel.incoming, "inbox", incoming, x.funnel.incomingNote, deltaOf(x, n, data?.metrics.enquiries, days))}
        {card(x.funnel.brokers, "briefcase", brokers, pending && disputed && typeof pending.value === "number" && typeof disputed.value === "number" ? x.funnel.brokersNote(n.number(pending.value), n.number(disputed.value)) : undefined)}
      </div>
      {data ? (rows.length ? <BarList title={x.funnel.sources} rows={rows} format={(value) => n.number(value)} /> : <p className="cd-exec-sources__none">{x.funnel.noSources}</p>) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ the dynamics: the enquiries by local day / week, with the period before */
/** the enquiries of the record by local day / week with the period before — the band's sparkline and the chart read the same count */
function useEnquiryWeeks(ctx: Ctx, days: number) {
  const minute = Math.floor(ctx.now / 60_000);
  // PRODUCT EXCELLENCE (6f, 11.12): columns, never a daily line — small daily counts drew a saw of triangles; 7 days by day, 30 and 90 by week
  const bucket: "day" | "week" = days <= 7 ? "day" : "week";
  const report = useMemo(() => {
    const { state, now } = ctx;
    const tz = state.config.timezone;
    const today = toZoned(now, tz).date;
    const step = bucket === "day" ? 1 : 7;
    const count = Math.ceil(days / step);
    // the calendar days of the property's time zone: bucket 0 is the oldest; «ago» = whole days between a date and today
    const ago = (ms: number) => Math.round((Date.parse(today) - Date.parse(toZoned(ms, tz).date)) / DAY);
    const startOf = (index: number, shift: number) => {
      const back = (count - index) * step - 1 + shift;
      const date = new Date(Date.parse(today) - back * DAY).toISOString().slice(0, 10);
      return fromZoned(date, "00:00", tz) ?? Date.parse(date);
    };
    const flags = commercialAnalytics(state, now, days, ALL);
    // whole weeks: the chart covers count × step days (30 → 5 weeks), says so in its subtitle, and the record read covers both spans
    const wide = commercialAnalytics(state, now, count * step * 2 + 1, ALL).inbound;
    const fill = (shift: number): TimePoint[] => {
      const values = Array.from({ length: count }, () => 0);
      for (const item of wide) {
        const back = ago(item.at) - shift;
        if (back < 0 || back >= count * step) continue;
        values[count - 1 - Math.floor(back / step)] += 1;
      }
      // the compare series is drawn on the same axis as the current one (the same positions, the earlier period's counts)
      return values.map((value, i) => ({ t: startOf(i, 0), value }));
    };
    const partial = flags.partial.includes("dialogues") || flags.partial.includes("clients");
    return { main: fill(0), before: flags.previousPartial ? null : fill(count * step), partial, weeks: bucket === "week" ? count : 0 };
    // the record changes, the minute turns, the period changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.state, minute, days, bucket]);
  return { bucket, report };
}

function Dynamics({ ctx, days }: { ctx: Ctx; days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const { bucket, report } = useEnquiryWeeks(ctx, days);
  const status: DataStatusView = report.partial ? { status: "stale", reason: "partial_record", asOf: ctx.now } : { status: "confirmed", reason: null, asOf: ctx.now };
  return (
    <div className="cd-exec-chart">
      <TimeSeriesChart title={bucket === "day" ? x.r2.dynamicsDay : x.r2.dynamicsWeek} subtitle={report.weeks ? x.r2.dynamicsSubWeeks(report.weeks) : x.r2.dynamicsSub(days)} bucket={bucket} kind="columns"
        series={[
          { id: "current", label: x.r2.enquiries, points: report.main, role: "main" },
          ...(report.before ? [{ id: "previous", label: x.r2.compare, points: report.before, role: "compare" as const }] : []),
        ]}
        format={(value) => n.number(value)} status={status} />
    </div>
  );
}

/* ------------------------------------------------------------------ period on period: the server's figures and their previous values */
function PeriodCompare({ data, view, mark, days }: Omit<Common, "fig"> & { days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const go = useGo();
  if (!data && !view.loading) return null;
  const m = data?.metrics;
  const rows: BarRow[] = m ? ([
    ["enquiries", m.enquiries], ["qualified", m.qualified], ["viewings", m.viewings], ["negotiations", m.negotiations], ["contracts", m.contracts],
  ] as const).map(([key, kpi]) => ({ id: key, label: key === "negotiations" ? x.funnel.negotiationsPeriod : x.funnel.stages[key], value: typeof kpi.value === "number" ? kpi.value : null, previous: kpi.previous, onOpen: go(kpi.link) })) : [];
  return (
    <div className="cd-exec-chart">
      <BarList title={x.r2.compare} subtitle={x.r2.compareSub(days)} rows={rows} sort="given" format={(value) => n.number(value)} action={mark} status={m ? null : view.fallback} />
    </div>
  );
}

/* ------------------------------------------------------------------ marketing and finance */
function Marketing({ data, view, mark }: Omit<Common, "fig">) {
  const x = useExecText();
  const n = useKitNumbers();
  const go = useGo();
  const m = data?.metrics;
  const has = Boolean(m && (m.budgets || m.spend || m.channels));
  const integrations = data?.integrations ?? null;
  if (!data && !view.loading) return null;
  // «Маркетинг и финансы» exports its figures (86 marketingKpis): a key the server leaves out means no right (mkt.read; fin.read for
  // budgets and spend) or the module off — nothing is drawn for it, never «пока не ведётся»; a panel with nothing to show is not drawn
  if (data && !has && !integrations?.length) return null;
  return (
    <section className="cd-exec-panel cd-exec-mkt" aria-label={x.marketing.title}>
      <Head title={x.marketing.title} mark={mark} />
      <div className={`cd-exec-mkt__grid${m?.budgets ? " has-budgets" : ""}`}>
        {m?.budgets ? (
          <button type="button" className="cd-exec-mkt__budgets" onClick={go(m.budgets.link)}>
            <span className="cd-exec-mkt__label">{x.marketing.budgets}<Icon name="arrowRight" size={16} /></span>
            <span className="cd-exec-mkt__kinds"><ValueKindTag kind="fact" /><ValueKindTag kind="plan" /></span>
            {m.budgets.value?.length ? m.budgets.value.map((b) => (
              <span key={b.currency} className="cd-exec-mkt__budget">
                <span className="cd-exec-mkt__figures">{b.fact === null ? <ValueKindTag kind="none" /> : <><b>{n.money(b.fact, b.currency)}</b><ValueKindTag kind="fact" compact /></>}<span> / {n.money(b.plan, b.currency)}</span><ValueKindTag kind="plan" compact /></span>
                <ExecutionBar plan={b.plan} fact={b.fact} committed={b.committed} pct={b.executionPct} money={(minor) => n.money(minor, b.currency)} />
              </span>
            )) : <DataStatusLabel status={m.budgets.dataStatus} always />}
          </button>
        ) : null}
        {m?.spend ? (
          <div className="cd-exec-mkt__spend">
            <KpiCard label={x.marketing.spend} icon="wallet" value={m.spend.value?.byCurrency.length ? <>{m.spend.value.byCurrency.map((item) => <span key={item.currency} className="cd-exec-fig__amount">{n.money(item.amountMinor, item.currency)}</span>)}</> : null} kind="fact"
              raw={m.spend.value?.byCurrency.length ? 1 : null} status={m.spend.dataStatus} onOpen={go(m.spend.link)} />
          </div>
        ) : null}
        {m?.channels ? (
          <div className="cd-exec-mkt__channels">
            <KpiCard label={x.marketing.channels} icon="megaphone" value={typeof m.channels.value === "number" ? n.number(m.channels.value) : null} raw={m.channels.value} status={m.channels.dataStatus} onOpen={go(m.channels.link)} />
          </div>
        ) : null}
        {!has && view.loading ? <KpiCard label={x.marketing.spend} icon="wallet" value={null} loading /> : null}
        {integrations?.length ? (
          <div className="cd-exec-links">
            <h3 className="cd-exec-sources__title">{x.marketing.integrations}</h3>
            <ul className="cd-exec-links__list">
              {integrations.map((item) => (
                <li key={item.key}>
                  <button type="button" className="cd-exec-links__item" onClick={go(item.link)}>
                    <span className="cd-exec-links__name">{x.marketing.keys[item.key] ?? item.key}</span>
                    <DataStatusLabel status={item.dataStatus} always />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
