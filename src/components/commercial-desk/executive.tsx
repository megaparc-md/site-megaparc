"use client";

import { useMemo, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { sourceName, useDeskText } from "@/components/commercial-desk/i18n";
import { useFmt } from "@/components/commercial-desk/labels";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataStatusLabel, ExecutionBar, KpiCard, resolveFigure, statusWords, useKitNumbers, type DataStatusView, type KpiDelta } from "@/components/commercial-desk/cards-v2";
import { useKitText } from "@/components/commercial-desk/kit-text";
import { openLink, useQueryParam, type DeskLink } from "@/components/commercial-desk/nav-state";
import { useExecutive, type ExecKpi, type ExecPeriodKpi, type ExecReport } from "@/components/commercial-desk/executive-data";
import { executiveDemo } from "@/components/commercial-desk/executive-demo";
import { useExecText, type ExecText } from "@/components/commercial-desk/executive-text";
import { commercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import { tasksOf } from "@/components/commercial-desk/tasks";
import { serverMode } from "@/components/visit-planner/remote";

/**
 * «ГЛАВНАЯ» РУКОВОДИТЕЛЯ (OWNER «FINAL DESIGN & CORE FUNCTIONALITY» + «FINAL PREMIUM DESIGN», 10.12.2026; RM P0). One screen of the
 * whole commercial situation, every figure a door to its list:
 *  · the brand band — portfolio, occupancy, what is free now, potential rent (a FORECAST, never revenue), leases of the period;
 *  · the leasing funnel (potential → enquiries → qualified → viewings → offers → negotiations → leases) and where the clients come from
 *    (found by the team · incoming · brokers) with the enquiries by source;
 *  · the team's work (next actions, overdue, viewing results, publication terms, replies, postponed, records to clarify);
 *  · the risks (administrator and management — the server leaves them out for a manager);
 *  · marketing and finance (budgets plan / actual, spend, channels) and the connections.
 * Data: ONLY GET /v1/desk/executive (6f; its leasing figures are Codex's active-leasing-metrics-v1) — the portfolio alone is the website's
 * register (DeskProperty.portfolio), which the server deliberately does not copy. «Нет данных» and «не подключено» are different words
 * (cards-v2.tsx); a figure the server leaves out is not drawn. The OWNER preview without a server reads the demonstration's answer of the
 * same shape (executive-demo.ts — stubbed out of the production edition), marked as test data.
 */

const DAYS = ["7", "30", "90"] as const;
const ALL = { property: null, staff: null, source: null };
/** the route is not on this server (404): every server figure says «не подключено» — never «нет данных», never 0 */
const OFF: DataStatusView = { status: "off", reason: "not_connected", asOf: null };
const NONE: DataStatusView = { status: "no_data", reason: null, asOf: null };

type Fig = { value: number | null; status: DataStatusView; link: DeskLink | null };
type View = { loading: boolean; fallback: DataStatusView };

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
      <div className="cd-exec__row">
        <Funnel data={data} view={view} fig={fig} mark={mark} days={days} />
        <Origins data={data} view={view} fig={fig} mark={mark} days={days} />
      </div>
      <Work data={data} view={view} fig={fig} mark={mark} />
      {data?.risks || (view.loading && ctx.may("audit.read")) ? <Risks data={data} view={view} fig={fig} mark={mark} /> : null}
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
  return executiveDemo({ now: ctx.now, days, all: ctx.may("audit.read"), current: report.current, previous: report.previous, bySource: report.bySource, mine: counts("me"), team: counts("team") });
}

/* ------------------------------------------------------------------ helpers */
type Common = { data: ExecReport | null; view: View; fig: (kpi: ExecKpi | null | undefined) => Fig | null; mark: ReactNode };

function deltaOf(x: ExecText, n: ReturnType<typeof useKitNumbers>, kpi: ExecPeriodKpi | undefined, days: number): KpiDelta | null {
  if (!kpi || typeof kpi.value !== "number" || typeof kpi.previous !== "number") return null;
  const diff = kpi.value - kpi.previous;
  return diff > 0 ? { text: x.delta.more(n.number(diff), days), tone: "up" } : diff < 0 ? { text: x.delta.less(n.number(-diff), days), tone: "down" } : { text: x.delta.same(days), tone: "flat" };
}
const go = (link: DeskLink | null | undefined) => (link ? () => openLink(link) : undefined);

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
  const area = useMemo(() => new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }), [fmt.intl]);
  const rows = properties.map((item) => ({ item, f: item.portfolio ?? null }));
  const known = rows.length > 0 && rows.every((row) => row.f);
  const total = rows.reduce((sum, row) => sum + (row.f?.buildingArea ?? 0), 0);
  const occupied = rows.reduce((sum, row) => sum + (row.f?.occupied ?? 0), 0);
  const free = rows.reduce((sum, row) => sum + (row.f && row.f.free.state === "offered" ? row.f.free.area : 0), 0);
  const onRequest = rows.filter((row) => row.f?.free.state === "on-request").map((row) => row.item.name);
  const upcoming = rows.flatMap((row) => (row.f ? row.f.upcoming : [])).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const asOf = rows.find((row) => row.f)?.f?.asOf ?? null;
  const own: DataStatusView = known ? { status: "confirmed", reason: null, asOf: null } : NONE;
  const pct = total > 0 ? n.pct(Math.round((occupied / total) * 1000) / 10) : null;
  const toProperties: DeskLink = { section: "properties" };
  const rent = data?.funnel.potentialRent;
  const rentStatus: DataStatusView = rent ? rent.dataStatus : view.fallback.status === "off" ? OFF : { status: "no_data", reason: "model_pending", asOf: null };
  const rentValue = rent?.value?.byCurrency.length ? rent.value.byCurrency.map((m) => n.money(m.amountMinor, m.currency)).join(" · ") : null;
  const contracts = data?.metrics.contracts;
  const contractsFig = fig(contracts);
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
        <BandFigure label={x.band.area} value={known ? area.format(total) : null} unit="м²" status={own} note={known ? x.band.objects(rows.length) : null} onOpen={go(toProperties)} />
        <BandFigure label={x.band.occupied} value={known ? area.format(occupied) : null} unit="м²" status={own} note={pct ? x.band.ofArea(pct) : null} onOpen={go(toProperties)} meter={known && total > 0 ? occupied / total : null} />
        <BandFigure label={x.band.free} value={known ? area.format(free) : null} unit="м²" status={own} accent
          note={<>{onRequest.length ? <span>{x.band.onRequest(onRequest.join(", "))}</span> : null}{upcoming ? <span>{x.band.upcoming(fmt.dayNumeric(upcoming.from), upcoming.area === null ? "" : `${area.format(upcoming.area)} м²`)}{upcoming.provisional ? ` · ${x.band.provisional}` : ""}</span> : null}</>}
          onOpen={go(toProperties)} />
        <BandFigure label={x.band.rent} value={rentValue} status={rentStatus} raw={rentValue ? 1 : null} note={x.band.rentNote} onOpen={go(rent?.link ?? { section: "deals" })} loading={view.loading} money />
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

/* ------------------------------------------------------------------ the funnel */
function Funnel({ data, view, fig, mark, days }: Common & { days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const k = useKitText();
  const stages: { key: keyof ExecText["funnel"]["stages"]; kpi: ExecKpi | undefined; period?: ExecPeriodKpi }[] = [
    { key: "potential", kpi: data?.funnel.potential },
    { key: "enquiries", kpi: data?.metrics.enquiries, period: data?.metrics.enquiries },
    { key: "qualified", kpi: data?.funnel.qualified },
    { key: "viewings", kpi: data?.metrics.viewings, period: data?.metrics.viewings },
    { key: "offers", kpi: data?.funnel.offers },
    { key: "negotiations", kpi: data?.funnel.negotiations },
    { key: "contracts", kpi: data?.funnel.contracts },
  ];
  const figures = stages.map((stage) => ({ ...stage, f: fig(stage.kpi) }));
  const top = Math.max(1, ...figures.map((stage) => (stage.f && typeof stage.f.value === "number" ? stage.f.value : 0)));
  return (
    <section className="cd-exec-panel cd-exec-funnel" aria-label={x.funnel.title}>
      <Head title={x.funnel.title} lead={x.funnel.lead} mark={mark} />
      <ol className="cd-exec-funnel__list">
        {figures.map((stage, index) => {
          if (!stage.f) return null;
          const { status, shown } = resolveFigure(typeof stage.f.value === "number" ? n.number(stage.f.value) : null, stage.f.status, stage.f.value);
          const w = statusWords(k, status, n.stamp);
          const delta = stage.period ? deltaOf(x, n, stage.period, days) : null;
          const width = shown !== null && typeof stage.f.value === "number" ? Math.max(2, (stage.f.value / top) * 100) : 0;
          const inner = (
            <>
              <span className="cd-exec-funnel__step" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="cd-exec-funnel__label">{x.funnel.stages[stage.key]}</span>
              <span className="cd-exec-funnel__track" aria-hidden="true">{shown !== null && !view.loading ? <i style={{ width: `${width}%` }} /> : null}</span>
              <span className="cd-exec-funnel__value">{view.loading ? <span className="cd-exec-fig__skeleton is-sm" /> : shown !== null ? <b>{shown}</b> : <span className={`cd-exec-funnel__absent is-${w.kind}`}><Icon name={w.icon} size={14} />{w.word}</span>}</span>
              {delta && shown !== null ? <span className={`cd-exec-funnel__delta is-${delta.tone}`}>{delta.text}</span> : null}
            </>
          );
          return (
            <li key={stage.key} className={`cd-exec-funnel__item is-${stage.key}`}>
              {stage.f.link ? <button type="button" className="cd-exec-funnel__row" onClick={go(stage.f.link)}>{inner}</button> : <span className="cd-exec-funnel__row">{inner}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ where the clients come from */
function Origins({ data, view, fig, mark, days }: Common & { days: number }) {
  const x = useExecText();
  const n = useKitNumbers();
  const t = useDeskText();
  const outbound = fig(data?.funnel.outbound);
  const incoming = fig(data?.metrics.enquiries);
  const brokers = fig(data?.funnel.brokers);
  const pending = data?.funnel.brokersPending;
  const disputed = data?.funnel.brokersDisputed;
  const sources = (data?.metrics.sources ?? []).filter((row) => typeof row.value === "number" && row.value > 0).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 6);
  const top = Math.max(1, ...sources.map((row) => row.value ?? 0));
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
      {data ? (
        <div className="cd-exec-sources">
          <h3 className="cd-exec-sources__title">{x.funnel.sources}</h3>
          {sources.length ? (
            <ul className="cd-exec-sources__list">
              {sources.map((row) => (
                <li key={row.source}>
                  <button type="button" className="cd-exec-sources__row" onClick={go(row.link)}>
                    <span className="cd-exec-sources__name">{sourceName(t, row.source as Parameters<typeof sourceName>[1])}</span>
                    <span className="cd-exec-sources__track" aria-hidden="true"><i style={{ width: `${((row.value ?? 0) / top) * 100}%` }} /></span>
                    <b className="cd-exec-sources__value">{n.number(row.value ?? 0)}</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="cd-exec-sources__none">{x.funnel.noSources}</p>}
        </div>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ the team's work */
function Work({ data, view, fig, mark }: Common) {
  const x = useExecText();
  const n = useKitNumbers();
  const team = data?.tasks.team ?? null;
  const [scope, setScope] = useQueryParam<"me" | "team">("scope", ["me", "team"], team ? "team" : "me");
  const set = scope === "team" && team ? team : data?.tasks.mine;
  const next = set ? fig(set.next) : fig(undefined);
  const overdue = set?.next.overdue ?? null;
  const num = (f: Fig | null) => (f && typeof f.value === "number" ? n.number(f.value) : null);
  const action = team ? (
    <span className="cd-segment" role="group" aria-label={x.work.title}>
      {(["team", "me"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={scope === key} onClick={() => setScope(key)}>{key === "team" ? x.work.team : x.work.mine}</button>)}
    </span>
  ) : null;
  const items: { key: string; label: string; icon: IconName; f: Fig | null; note: ReactNode; tone?: "attention" }[] = [
    { key: "next", label: x.work.next, icon: "checklist", f: next, note: overdue !== null ? x.work.nextNote(n.number(overdue)) : null, tone: overdue ? "attention" : undefined },
    { key: "result", label: x.work.result, icon: "flag", f: set ? fig(set.result) : fig(undefined), note: x.work.resultNote },
    { key: "deadline", label: x.work.deadline, icon: "hourglass", f: set ? fig(set.deadline) : fig(undefined), note: x.work.deadlineNote },
    { key: "reply", label: x.work.reply, icon: "inbox", f: set ? fig(set.reply) : fig(undefined), note: x.work.replyNote },
    { key: "postponed", label: x.work.postponed, icon: "clock", f: fig(data?.funnel.postponed), note: x.work.postponedNote },
    { key: "clarifications", label: x.work.clarifications, icon: "note", f: fig(data?.funnel.clarifications), note: x.work.clarificationsNote },
  ];
  return (
    <section className="cd-exec-panel" aria-label={x.work.title}>
      <Head title={x.work.title} mark={mark} action={action} />
      <div className="cd-kgrid cd-exec__cards">
        {items.map((item) => (item.f ? (
          <KpiCard key={item.key} label={item.label} icon={item.icon} value={num(item.f)} raw={item.f.value} status={item.f.status} note={item.note} loading={view.loading} onOpen={go(item.f.link)} tone={item.tone} />
        ) : null))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ the risks */
function Risks({ data, view, fig, mark }: Common) {
  const x = useExecText();
  const n = useKitNumbers();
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
          <KpiCard key={item.key} label={item.label} icon={item.icon} value={item.f && typeof item.f.value === "number" ? n.number(item.f.value) : null} raw={item.f.value} status={item.f.status}
            note={item.note} loading={view.loading} onOpen={go(item.f.link)} tone={typeof item.f.value === "number" && item.f.value > 0 ? "attention" : undefined} />
        ) : null))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ marketing and finance */
function Marketing({ data, view, mark }: Omit<Common, "fig">) {
  const x = useExecText();
  const n = useKitNumbers();
  const m = data?.metrics;
  const has = Boolean(m && (m.budgets || m.spend || m.channels));
  const integrations = data?.integrations ?? null;
  if (!data && !view.loading) return null;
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
                  <span className="cd-exec-mkt__figures"><b>{b.fact === null ? "—" : n.money(b.fact, b.currency)}</b><span> / {n.money(b.plan, b.currency)}</span>{b.executionPct !== null ? <em>{n.pct(b.executionPct)}</em> : null}</span>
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
      ) : (
        <KpiCard label={x.marketing.spend} icon="wallet" value={null} status={view.loading ? null : view.fallback.status === "off" ? OFF : { status: "no_data", reason: "model_pending", asOf: null }} note={x.marketing.notYet} loading={view.loading} />
      )}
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
