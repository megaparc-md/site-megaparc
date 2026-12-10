"use client";

import { useMemo, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { sourceName, useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { useFmt } from "@/components/commercial-desk/labels";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataStatusLabel, ExecutionBar, KpiCard, resolveFigure, statusWords, useKitNumbers, type DataStatusView, type KpiDelta } from "@/components/commercial-desk/cards-v2";
import { useKitText } from "@/components/commercial-desk/kit-text";
import { useQueryParam, type DeskLink } from "@/components/commercial-desk/nav-state";
import { DrillList, DrillPanel, linkTo, useDrill, type DrillItem } from "@/components/commercial-desk/drill";
import { BarList, FunnelChart, TimeSeriesChart, type BarRow, type FunnelStage, type TimePoint } from "@/components/commercial-desk/charts";
import { ObjectCard } from "@/components/commercial-desk/object-card";
import { objectFrames } from "@/components/commercial-desk/object-frames";
import { Chip } from "@/components/commercial-desk/ui";
import { useExecutive, type ExecKpi, type ExecPeriodKpi, type ExecReport } from "@/components/commercial-desk/executive-data";
import { executiveDemo } from "@/components/commercial-desk/executive-demo";
import { useExecText, type ExecText } from "@/components/commercial-desk/executive-text";
import { commercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import { tasksOf } from "@/components/commercial-desk/tasks";
import { clock, confirmVisit } from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import { LeasingAnalyticsTiles } from "@/components/commercial-desk/leasing-analytics-tiles";
import { serverMode } from "@/components/visit-planner/remote";
import { confirmsAnyVisit, fromZoned, toZoned } from "@/lib/visits/engine";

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
  if (!allowed || remote.hidden) return null;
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
  const mark = data?.demo ? <span className="cd-exec__demo"><Icon name="flag" size={14} />{x.demo}</span> : null;
  return (
    <section className="cd-exec" aria-label={x.eyebrow}>
      <Band properties={properties} data={data} view={view} fig={fig} mark={mark} days={days}
        period={<span className="cd-segment cd-exec__period" role="group" aria-label={x.period}>{DAYS.map((key) => (
          <button key={key} type="button" className="cd-segment__item" aria-pressed={daysKey === key} onClick={() => setDays(key)}>{x.days(Number(key))}</button>
        ))}</span>} />
      {serverMode && remote.state === "disabled" ? <p className="cd-exec__note"><Icon name="lock" size={16} />{x.unavailable}</p> : null}
      {serverMode && remote.retry ? <p className="cd-exec__note is-error"><Icon name="alert" size={16} />{x.failed}<button type="button" className="cd-btn is-tertiary is-sm" onClick={remote.retry}>{x.retry}</button></p> : null}
      {data?.demo ? <p className="cd-exec__note is-demo"><Icon name="flag" size={16} />{x.demoNote}</p> : null}
      <Decide ctx={ctx} data={data} view={view} fig={fig} mark={mark} />
      {data?.risks || (view.loading && ctx.may("audit.read")) ? <Risks data={data} view={view} fig={fig} mark={mark} /> : null}
      <Objects ctx={ctx} properties={properties} />
      <div className="cd-exec__row">
        <Funnel data={data} view={view} fig={fig} mark={mark} />
        <Origins data={data} view={view} fig={fig} mark={mark} days={days} />
      </div>
      <LeasingAnalyticsTiles ctx={ctx} days={days} />
      <div className="cd-exec__row">
        <Dynamics ctx={ctx} days={days} />
        <PeriodCompare data={data} view={view} mark={mark} days={days} />
      </div>
      <Marketing data={data} view={view} mark={mark} />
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

/* ------------------------------------------------------------------ the brand band */
function Band({ properties, data, view, fig, mark, days, period }: Common & { properties: DeskProperty[]; days: number; period: ReactNode }) {
  const x = useExecText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const go = useGo();
  const area = useMemo(() => new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }), [fmt.intl]);
  const rows = properties.map((item) => ({ item, f: item.portfolio ?? null }));
  const all = rows.length > 0 && rows.every((row) => row.f);
  const total = rows.reduce((sum, row) => sum + (row.f?.buildingArea ?? 0), 0);
  const occupied = rows.reduce((sum, row) => sum + (row.f?.occupied ?? 0), 0);
  const free = rows.reduce((sum, row) => sum + (row.f && row.f.free.state === "offered" ? row.f.free.area : 0), 0);
  const onRequest = rows.filter((row) => row.f?.free.state === "on-request").map((row) => row.item.name);
  const upcoming = rows.flatMap((row) => (row.f ? row.f.upcoming : [])).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const asOf = rows.find((row) => row.f)?.f?.asOf ?? null;
  const own: DataStatusView = all ? { status: "confirmed", reason: null, asOf: null } : NONE;
  const pct = total > 0 ? n.pct(Math.round((occupied / total) * 1000) / 10) : null;
  const toProperties: DeskLink = { section: "properties" };
  const rent = data?.funnel.potentialRent;
  const rentStatus: DataStatusView = rent ? rent.dataStatus : view.fallback.status === "off" ? OFF : { status: "no_data", reason: "model_pending", asOf: null };
  const rentValue = rent?.value?.byCurrency.length ? rent.value.byCurrency.map((m) => n.money(m.amountMinor, m.currency)).join(" · ") : null;
  const contracts = data?.metrics.contracts;
  const contractsFig = fig(contracts);
  const talks = fig(data?.funnel.negotiations);
  return (
    <div className="cd-exec-band">
      <header className="cd-exec-band__head">
        <div>
          <p className="cd-exec-band__eyebrow">{x.eyebrow}</p>
          <h2 className="cd-exec-band__title">{x.band.title}{mark}</h2>
        </div>
        {period}
      </header>
      <div className="cd-exec-band__figures">
        <BandFigure label={x.band.area} value={all ? area.format(total) : null} unit="м²" status={own} note={all ? x.band.objects(rows.length) : null} onOpen={go(toProperties)} />
        <BandFigure label={x.band.occupied} value={all ? area.format(occupied) : null} unit="м²" status={own} note={pct ? x.band.ofArea(pct) : null} onOpen={go(toProperties)} meter={all && total > 0 ? occupied / total : null} />
        <BandFigure label={x.band.free} value={all ? area.format(free) : null} unit="м²" status={own} accent
          note={<>{onRequest.length ? <span>{x.band.onRequest(onRequest.join(", "))}</span> : null}{upcoming ? <span>{x.band.upcoming(fmt.dayNumeric(upcoming.from), upcoming.area === null ? "" : `${area.format(upcoming.area)} м²`)}{upcoming.provisional ? ` · ${x.band.provisional}` : ""}</span> : null}</>}
          onOpen={go(toProperties)} />
        <BandFigure label={x.band.rent} value={rentValue} status={rentStatus} raw={rentValue ? 1 : null} note={x.band.rentNote} onOpen={go(rent?.link ?? { section: "deals" })} loading={view.loading} money />
        {talks ? (
          <BandFigure label={x.r2.negotiations} value={typeof talks.value === "number" ? n.number(talks.value) : null} raw={talks.value}
            status={talks.status} note={x.r2.negotiationsNote} onOpen={go(talks.link)} loading={view.loading} />
        ) : null}
        <BandFigure label={x.band.contracts} value={contractsFig && typeof contractsFig.value === "number" ? n.number(contractsFig.value) : null} raw={contractsFig?.value ?? null}
          status={contractsFig?.status ?? view.fallback} note={contracts ? deltaOf(x, n, contracts, days)?.text ?? null : null} onOpen={go(contractsFig?.link)} loading={view.loading} />
      </div>
      {asOf ? <p className="cd-exec-band__source">{x.band.source(fmt.dayNumeric(asOf))}</p> : null}
    </div>
  );
}

function BandFigure({ label, value, unit, raw, status, note, onOpen, loading, accent, money, meter }: {
  label: string; value: ReactNode | null; unit?: string; raw?: number | null; status: DataStatusView; note?: ReactNode; onOpen?: () => void;
  loading?: boolean; accent?: boolean; money?: boolean; meter?: number | null;
}) {
  const k = useKitText();
  const n = useKitNumbers();
  const { status: s, shown } = resolveFigure(value, status, raw);
  const w = statusWords(k, s, n.stamp);
  const drawn = !loading && shown !== null;
  const body = (
    <>
      <span className="cd-exec-fig__label">{label}{onOpen ? <Icon name="arrowRight" size={16} className="cd-exec-fig__go" /> : null}</span>
      {loading ? <span className="cd-exec-fig__skeleton"><span className="cd-visually-hidden">{k.status.no_data}</span></span>
        : drawn ? <span className={`cd-exec-fig__figure${money ? " is-money" : ""}`}><b className="cd-exec-fig__value">{shown}</b>{unit ? <span className="cd-exec-fig__unit">{unit}</span> : null}</span>
        : <span className="cd-exec-fig__absent"><Icon name={w.icon} size={16} />{w.word}</span>}
      {meter !== null && meter !== undefined && drawn ? <span className="cd-exec-fig__meter" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, meter * 100))}%` }} /></span> : null}
      {drawn ? <DataStatusLabel status={s} /> : null}
      {note ? <span className="cd-exec-fig__note">{note}</span> : null}
    </>
  );
  const className = `cd-exec-fig${accent ? " is-accent" : ""}${drawn ? "" : ` is-${w.kind === "off" ? "off" : "absent"}`}`;
  return onOpen ? <button type="button" className={className} onClick={onOpen}>{body}</button> : <div className={className}>{body}</div>;
}

/* ------------------------------------------------------------------ «Требует решения»: the work with its records */
type DrillKey = "request" | "overdue" | "next" | "result" | "reply";

function Decide({ ctx, data, view, fig, mark }: Common & { ctx: Ctx }) {
  const x = useExecText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const t = useDeskText();
  const go = useGo();
  const team = data?.tasks.team ?? null;
  const [scope, setScope] = useQueryParam<"me" | "team">("scope", ["me", "team"], team ? "team" : "me");
  const listScope: "me" | "team" = scope === "team" && team ? "team" : "me";
  const set = listScope === "team" && team ? team : data?.tasks.mine;
  const drills: Record<DrillKey, ReturnType<typeof useDrill>> = {
    request: useDrill("exec-request"),
    overdue: useDrill("exec-overdue"),
    next: useDrill("exec-next"),
    result: useDrill("exec-result"),
    reply: useDrill("exec-reply"),
  };
  // the records behind the cards: the same function as «Задачи», in the scope the cards show
  const tasks = tasksOf(ctx, listScope);
  const lists: Record<DrillKey, Task[]> = {
    request: tasks.filter((task) => task.kind === "request"),
    overdue: tasks.filter((task) => task.kind === "next" && task.overdue),
    next: tasks.filter((task) => task.kind === "next"),
    result: tasks.filter((task) => task.kind === "result"),
    reply: tasks.filter((task) => task.kind === "reply"),
  };
  const taskLink = (kind: string, more: Record<string, string> = {}): DeskLink => ({ section: "tasks", filters: { scope: listScope, kind, ...more } });
  // «Открыть раздел» of a panel: «Задачи» with the same scope and kind as the list in the panel
  const drillLink: Record<DrillKey, DeskLink> = { request: taskLink("request"), overdue: taskLink("next", { overdue: "1" }), next: taskLink("next"), result: taskLink("result"), reply: taskLink("reply") };
  const counted: DataStatusView = { status: lists.request.length ? "confirmed" : "zero", reason: null, asOf: ctx.now };
  const cards: { key: string; drill?: DrillKey; label: string; icon: IconName; f: Fig | null; note: ReactNode; tone?: "attention"; local?: boolean }[] = [
    { key: "request", drill: "request", label: x.r2.request, icon: "hourglass", f: { value: lists.request.length, status: counted, link: taskLink("request") }, note: x.r2.requestNote, tone: lists.request.length ? "attention" : undefined, local: true },
    { key: "overdue", drill: "overdue", label: x.r2.overdue, icon: "alert",
      f: set ? { value: set.next.overdue, status: set.next.dataStatus, link: drillLink.overdue } : fig(undefined),
      note: x.r2.overdueNote, tone: set && set.next.overdue > 0 ? "attention" : undefined },
    { key: "next", drill: "next", label: x.work.next, icon: "checklist", f: set ? fig(set.next) : fig(undefined), note: set ? x.work.nextNote(n.number(set.next.overdue)) : null },
    { key: "result", drill: "result", label: x.work.result, icon: "flag", f: set ? fig(set.result) : fig(undefined), note: x.work.resultNote },
    { key: "reply", drill: "reply", label: x.work.reply, icon: "inbox", f: set ? fig(set.reply) : fig(undefined), note: x.work.replyNote },
    { key: "deadline", label: x.work.deadline, icon: "megaphone", f: set ? fig(set.deadline) : fig(undefined), note: x.work.deadlineNote },
    { key: "postponed", label: x.work.postponed, icon: "clock", f: fig(data?.funnel.postponed), note: x.work.postponedNote },
    { key: "clarifications", label: x.work.clarifications, icon: "note", f: fig(data?.funnel.clarifications), note: x.work.clarificationsNote },
  ];
  const visitOf = (task: Task) => (task.kind === "request" ? ctx.state.visits.find((item) => `q-${item.id}` === task.key) ?? null : null);
  const itemOf = (task: Task): DrillItem => {
    const visit = visitOf(task);
    // «Подтвердить» only where «Заявки» would offer it: a request, the right to confirm, and the visit is this employee's or they confirm any
    const may = Boolean(visit && visit.status === "requested" && ctx.may("visit.confirm") && (confirmsAnyVisit(ctx.actor.roles) || visit.staffId === ctx.actor.id));
    return {
      id: task.key,
      title: task.title,
      meta: task.meta,
      due: visit ? { text: fmt.stamp(ctx.state, visit.startUtc), late: visit.startUtc < ctx.now } : { text: fmt.stamp(ctx.state, task.at), late: task.overdue },
      onOpen: task.open,
      action: visit && may ? (
        <button type="button" className="cd-btn is-primary is-sm" onClick={() => commit(confirmVisit(ctx.state, visit.id, ctx.actor.id, clock()))}>
          <Icon name="check" size={16} /><span>{x.r2.confirm}</span>
        </button>
      ) : undefined,
    };
  };
  const action = team ? (
    <span className="cd-segment" role="group" aria-label={x.r2.decide}>
      {(["team", "me"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={scope === key} onClick={() => setScope(key)}>{key === "team" ? x.work.team : x.work.mine}</button>)}
    </span>
  ) : null;
  const open = (Object.keys(drills) as DrillKey[]).find((key) => drills[key].open) ?? null;
  const openCard = open ? cards.find((card) => card.drill === open) ?? null : null;
  const fullOf = (link: DeskLink | null) => (link ? { link, section: (t.nav as Record<string, string>)[link.section] ?? t.nav.tasks, from: t.nav.today } : undefined);
  return (
    <section className="cd-exec-panel cd-exec-decide" aria-label={x.r2.decide}>
      <Head title={x.r2.decide} lead={x.r2.decideLead} mark={mark} action={action} />
      <div className="cd-kgrid cd-exec__cards cd-exec-decide__cards">
        {cards.map((card) => (card.f ? (
          <KpiCard key={card.key} label={card.label} icon={card.icon} value={typeof card.f.value === "number" ? n.number(card.f.value) : null} raw={card.f.value} status={card.f.status}
            note={card.note} loading={view.loading && !card.local} tone={card.tone}
            onOpen={card.drill ? drills[card.drill].show : go(card.f.link)} />
        ) : null))}
      </div>
      {open && openCard?.f ? (
        <DrillPanel title={openCard.label} kicker={x.r2.decide} count={lists[open].length} total={typeof openCard.f.value === "number" ? openCard.f.value : null}
          status={openCard.f.status} onClose={drills[open].hide} full={fullOf(drillLink[open])}>
          <DrillList items={lists[open].map(itemOf)} label={openCard.label} />
        </DrillPanel>
      ) : null}
    </section>
  );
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
  return (
    <section className="cd-exec-panel cd-exec-risks" aria-label={x.risks.title}>
      <Head title={x.risks.title} lead={x.risks.lead} mark={mark} />
      <div className="cd-kgrid cd-exec__cards">
        {items.map((item) => (item.f ? (
          <KpiCard key={item.key} label={item.label} icon={item.icon} value={typeof item.f.value === "number" ? n.number(item.f.value) : null} raw={item.f.value} status={item.f.status}
            note={item.note} loading={view.loading} onOpen={go(item.f.link)} tone={typeof item.f.value === "number" && item.f.value > 0 ? "attention" : undefined} />
        ) : null))}
      </div>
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
  return (
    <section className="cd-exec-panel cd-exec-objects" aria-label={x.r2.objects}>
      <Head title={x.r2.objects} lead={x.r2.objectsLead} />
      <ul className="cd-objgrid">
        {properties.map((item) => {
          const f = item.portfolio ?? null;
          const src = objectFrames(item.slug)?.main.src ?? item.image;
          // the same counts as the portfolio table of «Объекты» (dashboard.tsx): negotiations · clients in work · viewings ahead
          const talks = state.clients.filter((client) => client.propertyId === item.slug && client.stage === "negotiation").length;
          const clients = state.clients.filter((client) => client.propertyId === item.slug && client.stage !== "won" && client.stage !== "lost").length;
          const visits = state.visits.filter((visit) => visit.propertyId === item.slug && (visit.status === "requested" || visit.status === "confirmed") && visit.endUtc >= now).length;
          const pct = f && f.buildingArea > 0 ? Math.round((f.occupied / f.buildingArea) * 1000) / 10 : null;
          const next = f ? [...f.upcoming].sort((a, b) => a.from.localeCompare(b.from))[0] ?? null : null;
          const freeText = !f ? null : f.free.state === "offered" ? `${area.format(f.free.area)} м²` : f.free.state === "fully-let" ? x.r2.fullyLet : x.r2.onRequest;
          const status = !f ? null : f.free.state === "offered" ? <Chip tone="success" icon="check" label={item.status[lang]} />
            : f.free.state === "fully-let" ? <Chip tone="neutral" icon="lock" label={x.r2.fullyLet} /> : <Chip tone="pending" icon="hourglass" label={x.r2.onRequest} />;
          return (
            <li key={item.slug}>
              <ObjectCard name={item.name}
                photo={src ? { src, alt: item.name } : null}
                meta={item.place[lang]}
                status={status}
                facts={[
                  { label: x.r2.area, value: f ? `${area.format(f.buildingArea)} м²` : x.r2.noFigures },
                  ...(freeText ? [{ label: x.r2.free, value: freeText }] : []),
                  { label: x.r2.talks, value: n.number(talks) },
                  { label: x.r2.clients, value: n.number(clients) },
                  { label: x.r2.visits, value: n.number(visits) },
                ]}
                occupancy={pct === null ? null : { pct, note: next ? x.r2.nextFree(fmt.dayNumeric(next.from), next.area === null ? "" : `${area.format(next.area)} м²`) : undefined }}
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
function Funnel({ data, view, fig, mark }: Common) {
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
  const list: FunnelStage[] = stages.flatMap((stage) => {
    const f = fig(stage.kpi);
    return f ? [{ id: stage.key, label: x.funnel.stages[stage.key], value: known(f), onOpen: go(f.link) }] : [];
  });
  if (view.loading) {
    return (
      <section className="cd-exec-panel cd-exec-chart" aria-label={x.funnel.title} aria-busy="true">
        <Head title={x.funnel.title} lead={x.funnel.lead} mark={mark} />
        <span className="cd-exec-fig__skeleton" />
      </section>
    );
  }
  return (
    <div className="cd-exec-chart">
      <FunnelChart title={x.funnel.title} subtitle={x.funnel.lead} stages={list} format={(value) => n.number(value)} action={mark} steps={false} status={data ? null : view.fallback} />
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
function Dynamics({ ctx, days }: { ctx: Ctx; days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const minute = Math.floor(ctx.now / 60_000);
  const bucket: "day" | "week" = days <= 30 ? "day" : "week";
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
    const wide = commercialAnalytics(state, now, days * 2 + step, ALL).inbound;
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
    return { main: fill(0), before: flags.previousPartial ? null : fill(count * step), partial };
    // the record changes, the minute turns, the period changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.state, minute, days, bucket]);
  const status: DataStatusView = report.partial ? { status: "stale", reason: "partial_record", asOf: ctx.now } : { status: "confirmed", reason: null, asOf: ctx.now };
  return (
    <div className="cd-exec-chart">
      <TimeSeriesChart title={bucket === "day" ? x.r2.dynamicsDay : x.r2.dynamicsWeek} subtitle={x.r2.dynamicsSub(days)} bucket={bucket} kind={bucket === "day" ? "line" : "columns"}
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
  ] as const).map(([key, kpi]) => ({ id: key, label: x.funnel.stages[key], value: typeof kpi.value === "number" ? kpi.value : null, previous: kpi.previous, onOpen: go(kpi.link) })) : [];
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
      {has && m ? (
        <div className="cd-exec-mkt__grid">
          {m.budgets ? (
            <button type="button" className="cd-exec-mkt__budgets" onClick={go(m.budgets.link)}>
              <span className="cd-exec-mkt__label">{x.marketing.budgets}<Icon name="arrowRight" size={16} /></span>
              {m.budgets.value?.length ? m.budgets.value.map((b) => (
                <span key={b.currency} className="cd-exec-mkt__budget">
                  <span className="cd-exec-mkt__figures"><b>{b.fact === null ? "—" : n.money(b.fact, b.currency)}</b><span> / {n.money(b.plan, b.currency)}</span></span>
                  <ExecutionBar plan={b.plan} fact={b.fact} committed={b.committed} pct={b.executionPct} money={(minor) => n.money(minor, b.currency)} />
                </span>
              )) : <DataStatusLabel status={m.budgets.dataStatus} always />}
            </button>
          ) : null}
          {m.spend ? (
            <KpiCard label={x.marketing.spend} icon="wallet" value={m.spend.value?.byCurrency.length ? m.spend.value.byCurrency.map((s) => n.money(s.amountMinor, s.currency)).join(" · ") : null}
              raw={m.spend.value?.byCurrency.length ? 1 : null} status={m.spend.dataStatus} onOpen={go(m.spend.link)} />
          ) : null}
          {m.channels ? <KpiCard label={x.marketing.channels} icon="megaphone" value={typeof m.channels.value === "number" ? n.number(m.channels.value) : null} raw={m.channels.value} status={m.channels.dataStatus} onOpen={go(m.channels.link)} /> : null}
        </div>
      ) : view.loading ? <KpiCard label={x.marketing.spend} icon="wallet" value={null} loading /> : null}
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
    </section>
  );
}
