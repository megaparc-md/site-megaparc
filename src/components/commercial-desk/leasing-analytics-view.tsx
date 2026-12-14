"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { KpiStrip, useKitNumbers, type DataStatusView, type KpiDelta, type KpiStripItem } from "@/components/commercial-desk/cards-v2";
import { BarList, FunnelChart, TimeSeriesChart, type BarRow, type TimeSeries } from "@/components/commercial-desk/charts";
import { DrillList, DrillPanel, linkTo, type DrillItem } from "@/components/commercial-desk/drill";
import { laneOf } from "@/components/commercial-desk/funnel";
import { useFunnelText } from "@/components/commercial-desk/funnel-text";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { DataTable, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { propertyName, useFmt } from "@/components/commercial-desk/labels";
import { leasingAnalyticsDemo } from "@/components/commercial-desk/leasing-analytics-demo";
import { useLeasingAnalytics, type LaDrill, type LaPoint, type LaRent, type LaSlice, type LeasingAnalytics } from "@/components/commercial-desk/leasing-analytics-data";
import { useLaText, type LaText } from "@/components/commercial-desk/leasing-analytics-text";
import { useCodeNames } from "@/components/commercial-desk/lost-deals-text";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import { serverMode } from "@/components/visit-planner/remote";
import { setAddress, useQuery } from "@/components/visit-planner/use-store";
import { ACQUISITION_LABEL } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — «Аналитика» R2 (OWNER R2 + «FINAL BUSINESS ARCHITECTURE», 10.12.2026; session 6f). The professional analytics of the
 * leasing funnel on ONE contract — GET /v1/desk/leasing/analytics (leasing-analytics-v1) — drawn with the kit's charts (d5: absolute
 * scales, null = «нет данных», never a zero) and the kit's drill-down standard (docs/DESK_DESIGN_SYSTEM.md §9–§10):
 *  · every figure, bar, stage and row opens — a quick look in the side panel (`drill=la:…` in the address: «Назад» closes it, a reload
 *    keeps it) listing the opportunities behind the count from the Desk's own records in the employee's scope; the full work in the
 *    section with the same period, property, employee and source (linkTo carries them) and «Назад: Аналитика»;
 *  · the current state (NOW), the events of the period and the cohort of the period stay in separate blocks, each with its date;
 *  · money in three rows that are never added up.
 * The demonstration draws the same contract counted from its own records, marked «Тестовые данные» (the production edition stubs it).
 */
const PREFIX = "la:";

type Target = { title: string; kicker: string; drill: LaDrill | null; total: number | null; status?: DataStatusView | null; full?: { link: DeskLink; section: string } | null; actions?: { label: string; link: DeskLink }[] };

export type LeasingAnalyticsSlots = {
  flow?: ReactNode;
  viewings?: ReactNode;
  now?: ReactNode;
  properties?: ReactNode;
  propertiesTitle?: string;
  staff?: ReactNode;
  staffTitle?: string;
  sources?: ReactNode;
  sourcesTitle?: string;
  losses?: ReactNode;
};

const sumRent = (rows: LaRent[] | null | undefined) => (rows ?? []).reduce((total, row) => total + row.pairs, 0);

/** Seven-day sums from the first day of the selected period. A week with no tracked value stays unknown, never zero. */
function weekly(points: LaPoint[]): LaPoint[] {
  const rows: LaPoint[] = [];
  for (let i = 0; i < points.length; i += 7) {
    const part = points.slice(i, i + 7);
    const known = part.filter((point) => point.value !== null);
    rows.push({ t: part[0].t, value: known.length ? known.reduce((sum, point) => sum + (point.value ?? 0), 0) : null, reason: known.length ? undefined : part.find((point) => point.reason)?.reason });
  }
  return rows;
}

/** a card that holds a figure (confirmed / zero / stale): its qualifier is worth a line; a missing one is worded by the card itself */
const hasValue = (status: DataStatusView) => status.status !== "no_data" && status.status !== "off";

function Block({ id, title, kind, lead, children, wide }: { id?: string; title: string; kind: string; lead?: string; children: ReactNode; wide?: boolean }) {
  return (
    <section id={id} className={`cd-la__block${wide ? " is-wide" : ""}`} aria-label={title}>
      <header className="cd-la__head">
        <span className="cd-la__kind">{kind}</span>
        <h2 className="cd-la__title">{title}</h2>
        {lead ? <p className="cd-la__lead">{lead}</p> : null}
      </header>
      {children}
    </section>
  );
}

/** a status reason of this contract in the page's words (the kit words the common ones) */
function Reason({ x, status }: { x: LaText; status: DataStatusView | null | undefined }) {
  if (!status || (status.status === "confirmed" && !status.reason)) return null;
  const word = status.reason ? x.reason[status.reason] : null;
  return word ? <p className="cd-la__reason"><Icon name="note" size={14} /><span>{word}</span></p> : null;
}

export function LeasingAnalyticsSection({ ctx, days, slice, from, slots }: { ctx: Ctx; days: number; slice: LaSlice; from: string; slots?: LeasingAnalyticsSlots }) {
  const x = useLaText();
  const F = useFunnelText();
  const names = useCodeNames();
  const lang = useDeskLang() === "ru" ? "ru" : "ro";
  const n = useKitNumbers();
  const fmt = useFmt();
  const query = useQuery();
  const allowed = ctx.may("analytics.read");
  // the demonstration reads finance's records only with the server's rights (mkt.read and fin.read)
  const financeRead = ctx.may("mkt.read") && ctx.may("fin.read");
  const remote = useLeasingAnalytics(days, slice, allowed, Math.floor(ctx.now / 300_000));
  const [funnelView, setFunnelView] = useState<"flow" | "cohort">("flow");
  const demo = useMemo(() => (serverMode ? null : leasingAnalyticsDemo(ctx.state, ctx.now, days, slice, { money: financeRead })), [ctx.state, ctx.now, days, slice, financeRead]);
  const data: LeasingAnalytics | null = remote.data ?? demo;

  const active = useMemo(() => {
    const id = new URLSearchParams(query).get("drill");
    return id && id.startsWith(PREFIX) ? id : null;
  }, [query]);
  const show = useCallback((id: string) => setAddress({ query: { drill: PREFIX + id }, push: true }), []);
  const hide = useCallback(() => setAddress({ query: { drill: null } }), []);
  const go = useCallback((link: DeskLink) => linkTo(link, { from }), [from]);

  const stamp = n.stamp;
  const count = (value: number) => n.number(value);
  const dayWord = (value: number) => x.days(new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 1 }).format(value));
  const stage = (code: string) => F.stage[code] ?? code;
  const staff = (id: string | null) => fmt.staffName(ctx.state, id);
  const money = (rows: LaRent[] | null | undefined) => (rows && rows.length ? rows.map((row) => n.money(row.amountMinor, row.currency)).join(" · ") : null);
  const deltaOf = (now: number, before: number | null): KpiDelta | null => {
    if (before === null) return null;
    const diff = now - before;
    return { text: diff === 0 ? x.enquiries.was(count(before)) : `${diff > 0 ? "+" : "−"}${count(Math.abs(diff))} · ${x.enquiries.was(count(before))}`, tone: diff > 0 ? "up" : diff < 0 ? "down" : "flat" };
  };

  // every drill-down target of the page, by its address id (built after the early returns below)
  const targetsOf = (data: LeasingAnalytics) => {
    const map = new Map<string, Target>();
    for (const s of data.pipeline.stages) map.set(`stage:${s.stage}`, { title: stage(s.stage), kicker: x.pipeline.title, drill: s.drill, total: s.opportunities, status: data.pipeline.dataStatus, full: { link: s.link, section: x.drill.board } });
    map.set("postponed", { title: x.pipeline.postponed, kicker: x.pipeline.title, drill: data.pipeline.postponed.drill, total: data.pipeline.postponed.opportunities, full: { link: data.pipeline.postponed.link, section: x.drill.board } });
    map.set("clarifications", { title: x.pipeline.clarifications, kicker: x.pipeline.title, drill: data.pipeline.clarifications.drill, total: data.pipeline.clarifications.opportunities, full: { link: data.pipeline.clarifications.link, section: x.drill.board } });
    for (const r of data.lost.reasons) map.set(`reason:${r.reason}`, { title: names.reason(r.reason), kicker: x.lost.title, drill: r.drill, total: r.lost, status: data.lost.dataStatus, full: { link: r.link, section: x.lost.open } });
    for (const r of data.lost.byStage) map.set(`loststage:${r.stage}`, { title: stage(r.stage), kicker: x.lost.byStage, drill: r.drill, total: r.n, status: data.lost.dataStatus, full: { link: data.lost.link, section: x.lost.open } });
    for (const e of data.employees) map.set(`emp:${e.staffId}`, {
      title: x.employees.panel(staff(e.staffId)), kicker: x.employees.title, drill: e.drill, total: e.negotiation.open, full: { link: e.links.opportunities, section: x.drill.board },
      actions: [{ label: x.employees.results, link: e.links.results }, { label: x.employees.tasks, link: e.links.tasks }, { label: x.employees.lostLink, link: e.links.lost }],
    });
    data.sources.forEach((s, i) => map.set(`src:${i}`, { title: s.source === null ? x.sources.none : s.label[lang], kicker: x.sources.title, drill: s.drill, total: s.opportunities, full: { link: s.link, section: x.drill.board } }));
    for (const o of data.origins) map.set(`origin:${o.origin}`, { title: x.origins.names[o.origin] ?? o.origin, kicker: x.origins.title, drill: o.drill, total: o.opportunities, full: { link: o.link, section: x.drill.board } });
    for (const b of data.brokers.rows) map.set(`broker:${b.brokerId}`, { title: b.company, kicker: x.brokers.title, drill: b.drill, total: b.drill.opportunities.length + b.drill.more, full: { link: { section: "partners" }, section: x.brokers.open } });
    data.acquisition?.rows.forEach((r) => map.set(`acq:${r.acquisition ?? "none"}`, { title: r.acquisition ? `${r.letter} · ${ACQUISITION_LABEL[r.acquisition][lang]}` : x.sources.undetermined, kicker: x.sources.acquisition, drill: r.drill, total: r.opportunities, full: null }));
    data.segments?.rows.forEach((r, i) => map.set(`seg:${i}`, { title: r.segment ?? x.segments.none, kicker: x.segments.title, drill: r.drill, total: r.opportunities, full: r.link ? { link: r.link, section: x.segments.title } : null }));
    if (data.money?.contract.drill) map.set("money:contract", { title: x.money.contract, kicker: x.money.title, drill: data.money.contract.drill, total: data.money.contract.recorded, status: data.money.contract.dataStatus, full: data.money.contract.link ? { link: data.money.contract.link, section: x.campaigns.open } : null });
    if (data.money?.actual.drill) map.set("money:actual", { title: x.money.actual, kicker: x.money.title, drill: data.money.actual.drill, total: data.money.actual.recorded, status: data.money.actual.dataStatus, full: data.money.actual.link ? { link: data.money.actual.link, section: x.campaigns.open } : null });
    return map;
  };

  if (!allowed) return null;
  if (serverMode && remote.state === "missing") return <p className="cd-band cd-band--quiet cd-la__band" role="status"><Icon name="note" size={16} /><span>{x.missing}</span></p>;
  if (serverMode && remote.state === "error") {
    return (
      <p className="cd-band cd-band--quiet cd-la__band" role="status">
        <Icon name="alert" size={16} /><span>{x.failed}</span>
        <button type="button" className="cd-btn is-secondary is-sm" onClick={remote.retry}>{x.retry}</button>
      </p>
    );
  }
  if (serverMode && remote.state === "loading") return <section className="cd-ca__empty" aria-busy="true"><span className="cd-spinner" aria-hidden="true" /><h2>{x.loading}</h2></section>;
  if (!data) return null;

  const d = data;
  const target = active ? targetsOf(d).get(active.slice(PREFIX.length)) ?? null : null;
  const items: DrillItem[] = target?.drill
    ? target.drill.opportunities.flatMap((id) => {
        const o = (ctx.state.opportunities ?? []).find((item) => item.id === id);
        if (!o) return [];
        const client = ctx.state.clients.find((item) => item.id === o.clientId);
        const due = o.nextDue ?? o.nextContactAt ?? null;
        return [{
          id, title: client ? client.company || client.name : x.drill.unknown,
          meta: `${propertyName(o.propertyId)}${o.unit ? ` · ${o.unit}` : ""} · ${stage(laneOf(o))}`,
          owner: o.ownerId ? staff(o.ownerId) : undefined,
          // the panel labels the line «Причина» itself: «unknown» reads «неизвестна», never «Причина Причина неизвестна»
          reason: o.primaryReason ? (o.primaryReason === "unknown" ? x.drill.reasonUnknown : names.reason(o.primaryReason)) : undefined,
          due: due !== null && !o.outcome ? { text: fmt.stamp(ctx.state, due), late: due < ctx.now } : undefined,
          // the opportunity card of the deals board (0b, ?deal=<id>)
          onOpen: () => go({ section: "deals", filters: { deal: id } }),
        }];
      })
    : [];

  /* ---------- dynamics: small multiples on one shared scale ---------- */
  const series = new Map(d.dynamics.series.map((s) => [s.id, s]));
  const multiples = ["enquiries", "created", "qualified", "viewings", "offers", "contracts", "lost"].filter((id) => series.has(id));
  // More than two weeks of sparse daily counts read as noise. Aggregate from the period's first day; an untracked week remains null.
  const toWeeks = d.dynamics.unit === "day" && (d.dynamics.series[0]?.points.length ?? 0) > 14;
  const bucketOf = toWeeks ? "week" : d.dynamics.unit;
  const shaped = new Map(multiples.map((id) => {
    const s = series.get(id)!;
    return [id, toWeeks ? { points: weekly(s.points), previous: weekly(s.previous) } : { points: s.points, previous: s.previous }] as const;
  }));
  const sharedMax = Math.max(0, ...[...shaped.values()].flatMap((s) => [...s.points, ...s.previous].map((p) => p.value ?? 0)));
  const sectionOf: Record<string, DeskLink> = {
    enquiries: { section: "chat" }, created: { section: "deals" }, qualified: { section: "deals", filters: { stage: "qualification" } }, viewings: { section: "visits" },
    offers: { section: "deals", filters: { stage: "offer" } }, contracts: { section: "deals", filters: { stage: "won" } }, lost: d.lost.link,
  };
  const timeline = (id: string): TimeSeries[] => {
    const s = shaped.get(id)!;
    return [
      { id: "now", label: x.current, points: s.points.map((p) => ({ t: p.t, value: p.value })) },
      { id: "before", label: x.previous, role: "compare", points: s.previous.map((p, i) => ({ t: s.points[i]?.t ?? p.t, value: p.value })) },
    ];
  };
  const asOf = x.asOf(stamp(d.asOf));

  /* ---------- rows ---------- */
  const pipelineRows: BarRow[] = [
    ...d.pipeline.stages.map((s) => ({ id: `stage:${s.stage}`, label: stage(s.stage), sublabel: `${x.pipeline.clients(count(s.clients))} · ${x.pipeline.sub(count(s.overdue), count(s.withoutAction))}`, value: s.opportunities, tone: s.overdue > 0 ? ("attention" as const) : undefined })),
    { id: "postponed", label: x.pipeline.postponed, sublabel: x.pipeline.postponedSub(count(d.pipeline.postponed.contactDue)), value: d.pipeline.postponed.opportunities, tone: d.pipeline.postponed.contactDue > 0 ? ("attention" as const) : undefined },
    { id: "clarifications", label: x.pipeline.clarifications, value: d.pipeline.clarifications.opportunities },
  ];
  const durationRows: BarRow[] = d.pipeline.stages.filter((s) => s.opportunities > 0).map((s) => ({
    id: `stage:${s.stage}`, label: stage(s.stage), value: s.daysInStage.value,
    sublabel: s.daysInStage.value === null ? x.durations.unknown : x.durations.measured(count(s.daysInStage.measured), count(s.opportunities)),
  }));
  const lostRows: BarRow[] = d.lost.reasons.map((r) => ({ id: `reason:${r.reason}`, label: names.reason(r.reason), sublabel: x.lost.sub(count(r.lost), count(r.secondary)), value: r.share.value === null ? null : r.share.value * 100 }));
  const lostStageRows: BarRow[] = d.lost.byStage.map((r) => ({ id: `loststage:${r.stage}`, label: stage(r.stage), sublabel: count(r.n), value: r.share.value === null ? null : r.share.value * 100 }));
  const sourceRows: BarRow[] = d.sources.map((s, i) => ({ id: `src:${i}`, label: s.source === null ? x.sources.none : s.label[lang], sublabel: x.sources.sub(count(s.opportunities), count(s.contracts)), value: s.enquiries }));
  const acqRows: BarRow[] = (d.acquisition?.rows ?? []).map((r) => ({
    id: `acq:${r.acquisition ?? "none"}`, label: r.acquisition ? `${r.letter} · ${ACQUISITION_LABEL[r.acquisition][lang]}` : x.sources.undetermined,
    sublabel: x.sources.acqSub(count(r.enquiries), count(r.opportunities)), value: r.potential,
  }));
  const originRows: BarRow[] = d.origins.map((o) => ({ id: `origin:${o.origin}`, label: x.origins.names[o.origin] ?? o.origin, sublabel: x.origins.sub(count(o.stages.find((s) => s.stage === "qualification")?.count ?? 0), count(o.contracts)), value: o.potential }));
  const outbound = d.origins.find((o) => o.origin === "outbound") ?? null;
  const segmentRows: BarRow[] = (d.segments?.rows ?? []).map((r, i) => ({ id: `seg:${i}`, label: r.segment ?? x.segments.none, sublabel: x.segments.sub(count(r.opportunities), count(r.contracts)), value: r.potential }));
  const onTimeRows: BarRow[] = d.employees.map((e) => ({ id: `emp:${e.staffId}`, label: staff(e.staffId), sublabel: `${count(e.actions.onTime)} / ${count(e.actions.due)}`, value: e.actions.onTimeShare.value === null ? null : e.actions.onTimeShare.value * 100, tone: e.actions.overdue > 0 ? ("attention" as const) : undefined }));
  const open = (row: BarRow) => show(row.id);
  const onTime = d.dynamics.onTimeShare;
  const pct = (value: number | null) => (value === null ? null : n.pct(value * 100));
  // the kit table (pass8): the name opens the drill, below 768 px each row is a card; four secondary columns leave the table under 1 024 px (the card keeps them)
  type Employee = (typeof d.employees)[number];
  const employeeColumns: DataColumn<Employee>[] = [
    { key: "person", label: x.employees.person, primary: true, render: (e) => staff(e.staffId) },
    { key: "found", label: x.employees.found, num: true, render: (e) => count(e.acquisition.found) },
    { key: "qualified", label: x.employees.qualified, num: true, wideOnly: true, render: (e) => count(e.acquisition.qualified) },
    { key: "viewings", label: x.employees.viewings, num: true, wideOnly: true, render: (e) => count(e.negotiation.viewingsHeld) },
    { key: "offers", label: x.employees.offers, num: true, wideOnly: true, render: (e) => count(e.negotiation.offers) },
    { key: "contracts", label: x.employees.contracts, num: true, render: (e) => count(e.negotiation.contracts) },
    { key: "lost", label: x.employees.lost, num: true, wideOnly: true, render: (e) => count(e.negotiation.lost) },
    { key: "open", label: x.employees.open, num: true, render: (e) => count(e.negotiation.open) },
    { key: "overdue", label: x.employees.overdue, num: true, render: (e) => <span className={e.negotiation.overdue ? "cd-la__late" : undefined}>{e.negotiation.overdue ? <Icon name="alert" size={14} /> : null}{count(e.negotiation.overdue)}</span> },
    { key: "onTime", label: x.employees.onTime, num: true, render: (e) => pct(e.actions.onTimeShare.value) ?? "—" },
  ];
  type Broker = (typeof d.brokers.rows)[number];
  const brokerColumns: DataColumn<Broker>[] = [
    { key: "company", label: x.brokers.company, primary: true, render: (b) => b.company },
    { key: "referred", label: x.brokers.referred, num: true, render: (b) => count(b.referred) },
    { key: "accepted", label: x.brokers.accepted, num: true, render: (b) => count(b.accepted) },
    { key: "pending", label: x.brokers.pending, num: true, wideOnly: true, render: (b) => count(b.pending) },
    { key: "disputed", label: x.brokers.disputed, num: true, wideOnly: true, render: (b) => count(b.disputed) },
    { key: "qualified", label: x.brokers.qualified, num: true, render: (b) => count(b.qualified) },
    { key: "contracts", label: x.brokers.contracts, num: true, render: (b) => count(b.contracts) },
  ];

  const m = d.money;
  const groups: (keyof typeof x.toc.groups)[] = ["funnel", "dynamics", "staff", "channels", "losses", ...(m ? ["money" as const] : [])];
  const jump = (id: string) => document.getElementById(`cd-la-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const funnelFigures: KpiStripItem[] = [
    { key: "enquiries", label: x.enquiries.enquiries, value: count(d.enquiries.total), raw: d.enquiries.total, status: d.enquiries.dataStatus, note: `${x.enquiries.dialogues}: ${count(d.enquiries.dialogues)}`, delta: deltaOf(d.enquiries.total, d.enquiries.previousTotal), onOpen: () => go(sectionOf.enquiries) },
    { key: "opportunities", label: x.enquiries.opportunities, value: count(d.enquiries.inboundOpportunities), raw: d.enquiries.inboundOpportunities, status: d.enquiries.dataStatus, onOpen: () => go({ section: "deals" }) },
    { key: "toFunnel", label: x.enquiries.toFunnel, value: d.enquiries.toFunnel.value === null ? null : count(d.enquiries.toFunnel.value), raw: d.enquiries.toFunnel.value, status: d.enquiries.toFunnel.value === null ? { status: "no_data", reason: d.enquiries.toFunnel.reason, asOf: d.asOf } : d.enquiries.dataStatus },
    { key: "potential", label: x.funnel.potential, value: count(d.funnel.potential), raw: d.funnel.potential, status: d.funnel.dataStatus, note: d.funnel.cycleDays === null ? undefined : x.funnel.cycle(dayWord(d.funnel.cycleDays)), onOpen: () => go({ section: "deals" }) },
  ];
  const moneyNote = (base: string, extra: (ReactNode | null)[]) => <>{base}{extra.filter(Boolean).map((line, i) => <span key={i} className="cd-la__sublead">{line}</span>)}</>;
  return (
    <div className="cd-la">
      {!serverMode ? <p className="cd-la__demo" role="note"><Icon name="note" size={16} /><b>{x.demo}</b><span>{x.demoNote}</span></p> : null}

      <nav className="cd-la__toc" aria-label={x.toc.label}>
        {groups.map((id) => <button key={id} type="button" className="cd-la__tocitem" onClick={() => jump(id)}>{x.toc.groups[id]}</button>)}
      </nav>

      <Block id="cd-la-funnel" title={x.enquiries.title} kind={x.kinds.events} lead={x.enquiries.lead} wide>
        <KpiStrip label={x.enquiries.title} items={funnelFigures} stamp={stamp} />
      </Block>

      <div className="cd-la__pair">
        <Block title={x.funnel.title} kind={x.kinds.cohort} lead={x.funnel.lead}>
          {slots?.flow ? <div className="cd-segment cd-segment--sm cd-la__switch" role="group" aria-label={x.flow.label}>
            <button type="button" className="cd-segment__item" aria-pressed={funnelView === "flow"} onClick={() => setFunnelView("flow")}>{x.flow.flow}</button>
            <button type="button" className="cd-segment__item" aria-pressed={funnelView === "cohort"} onClick={() => setFunnelView("cohort")}>{x.flow.cohort}</button>
          </div> : null}
          {funnelView === "flow" && slots?.flow ? slots.flow : <FunnelChart
              title={x.funnel.title} subtitle={asOf} status={d.funnel.dataStatus} stamp={stamp} format={count}
              stages={[{ id: "potential", label: x.funnel.potential, value: d.funnel.potential, onOpen: () => go({ section: "deals" }) }, ...d.funnel.stages.map((s) => ({ id: s.stage, label: stage(s.stage), value: s.count, onOpen: () => go(s.link) }))]}
            />}
        </Block>
        <Block title={x.pipeline.title} kind={x.kinds.now} lead={x.pipeline.lead}>
          <BarList title={x.pipeline.open(count(d.pipeline.open))} subtitle={asOf} rows={pipelineRows} sort="given" format={count} status={d.pipeline.dataStatus} stamp={stamp} onOpen={open} />
        </Block>
      </div>

      <div className="cd-la__pair">
        <Block title={x.durations.title} kind={x.kinds.now} lead={x.durations.lead}>
          <BarList title={x.durations.title} subtitle={asOf} rows={durationRows} sort="given" format={dayWord} status={d.pipeline.dataStatus} stamp={stamp} onOpen={open} />
        </Block>
        <Block title={x.employees.onTimeChart} kind={x.kinds.events}>
          <BarList title={x.employees.onTimeChart} subtitle={asOf} rows={onTimeRows} kind="share" format={(v) => n.pct(v)} stamp={stamp} onOpen={open} />
        </Block>
      </div>
      {/* NEXT LEVEL (6f): the viewings (four columns) and «сейчас» share a row — a lone one takes half of it, never a full-width strip */}
      {slots?.viewings || slots?.now ? (
        <div className="cd-la__pair">
          {slots?.viewings ? <div className="cd-la__reference">{slots.viewings}</div> : null}
          {slots?.now ? <div className="cd-la__reference">{slots.now}</div> : null}
        </div>
      ) : null}
      {slots?.properties ? <details className="cd-disclosure cd-la__more"><summary>{x.toc.more} · {slots.propertiesTitle}</summary>{slots.properties}</details> : null}

      <Block id="cd-la-dynamics" title={x.dynamics.title} kind={x.kinds.events} lead={x.dynamics.lead} wide>
        <div className="cd-la__multiples">
          {multiples.map((id) => {
            const s = series.get(id)!;
            return (
              <TimeSeriesChart key={id} title={x.dynamics.series[id] ?? id}
                subtitle={s.total === null ? x.reason.not_tracked : `${count(s.total)}${s.previousTotal === null ? "" : ` · ${x.enquiries.was(count(s.previousTotal))}`}`}
                series={timeline(id)} bucket={bucketOf} kind="columns" format={count} max={sharedMax} status={s.dataStatus} stamp={stamp} height={160}
                onOpen={() => go(sectionOf[id])}
                action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => go(sectionOf[id])}><span>{x.dynamics.open}</span><Icon name="arrowRight" size={14} /></button>} />
            );
          })}
        </div>
        <TimeSeriesChart title={x.dynamics.onTime}
          subtitle={onTime.total.value === null ? x.reason[onTime.total.reason ?? "no_data"] : x.dynamics.onTimeLead(pct(onTime.total.value) ?? "—")}
          series={[
            { id: "now", label: x.current, points: onTime.points.map((p) => ({ t: p.t, value: p.value === null ? null : p.value * 100 })) },
            { id: "before", label: x.previous, role: "compare", points: onTime.previous.map((p, i) => ({ t: onTime.points[i]?.t ?? p.t, value: p.value === null ? null : p.value * 100 })) },
          ]}
          bucket={d.dynamics.unit} kind="line" format={(v) => n.pct(v)} max={100} stamp={stamp} height={200} nullWord={x.dynamics.noEvents}
          status={onTime.total.value === null ? { status: "no_data", reason: onTime.total.reason, asOf: d.dynamics.asOf } : { status: "confirmed", reason: null, asOf: d.dynamics.asOf }}
          onOpen={() => go({ section: "tasks", filters: { scope: "team" } })} />
      </Block>

      <Block id="cd-la-staff" title={x.employees.title} kind={x.kinds.events} lead={x.employees.lead} wide>
        {d.scope === "own" ? <p className="cd-muted cd-muted--note">{x.employees.own}</p> : null}
        <DataTable caption={x.employees.title} columns={employeeColumns} rows={d.employees} rowKey={(e) => e.staffId} onOpen={(e) => show(`emp:${e.staffId}`)}
          rowTone={(e) => (e.negotiation.overdue ? "attention" : null)} />
      </Block>
      {slots?.staff ? <details className="cd-disclosure cd-la__more"><summary>{x.toc.more} · {slots.staffTitle}</summary>{slots.staff}</details> : null}

      <div id="cd-la-channels" className="cd-la__pair cd-la__anchor">
        <Block title={x.sources.title} kind={x.kinds.cohort} lead={x.sources.lead}>
          <BarList title={x.sources.title} subtitle={x.asOf(stamp(d.sourcesAsOf))} rows={sourceRows} format={count} stamp={stamp} onOpen={open} />
        </Block>
        <Block title={x.sources.acquisition} kind={x.kinds.cohort} lead={x.sources.acquisitionLead}>
          {d.acquisition ? (
            <>
              <BarList title={x.sources.acquisition} subtitle={x.asOf(stamp(d.acquisition.asOf))} rows={acqRows} sort="given" format={count} status={d.acquisition.dataStatus} stamp={stamp} onOpen={open} />
              <p className="cd-la__reason"><Icon name="dot" size={14} /><b>{x.sources.recommenders}</b><span>{x.sources.recommendersNone}</span></p>
            </>
          ) : <Reason x={x} status={{ status: "no_data", reason: "not_in_model", asOf: null }} />}
        </Block>
      </div>
      {slots?.sources ? <details className="cd-disclosure cd-la__more"><summary>{x.toc.more} · {slots.sourcesTitle}</summary>{slots.sources}</details> : null}

      <div className="cd-la__pair">
        <Block title={x.origins.title} kind={x.kinds.cohort} lead={x.origins.lead}>
          <BarList title={x.origins.title} subtitle={x.asOf(stamp(d.originsAsOf))} rows={originRows} sort="given" format={count} stamp={stamp} onOpen={open} />
          {outbound ? (
            <FunnelChart title={x.origins.funnel} format={count} stamp={stamp}
              stages={[{ id: "potential", label: x.funnel.potential, value: outbound.potential, onOpen: () => show("origin:outbound") }, ...outbound.stages.map((s) => ({ id: s.stage, label: stage(s.stage), value: s.count, onOpen: () => show("origin:outbound") }))]} />
          ) : null}
        </Block>
        <Block title={x.segments.title} kind={x.kinds.cohort} lead={x.segments.lead}>
          {d.segments ? (
            <>
              <BarList title={x.segments.title} subtitle={x.asOf(stamp(d.segments.asOf))} rows={segmentRows} format={count} status={d.segments.dataStatus} stamp={stamp} onOpen={open} />
              {d.segments.truncated ? <p className="cd-muted cd-muted--note">{x.segments.truncated}</p> : null}
            </>
          ) : <Reason x={x} status={{ status: "no_data", reason: "not_in_model", asOf: null }} />}
        </Block>
      </div>

      <Block title={x.brokers.title} kind={x.kinds.events} lead={x.brokers.lead} wide>
        {d.brokers.rows.length ? (
          <DataTable caption={x.brokers.title} columns={brokerColumns} rows={d.brokers.rows} rowKey={(b) => b.brokerId} onOpen={(b) => show(`broker:${b.brokerId}`)} />
        ) : <p className="cd-muted">{x.brokers.none}</p>}
        <p className="cd-la__stamp">{x.asOf(stamp(d.brokers.asOf))}</p>
      </Block>

      <div className="cd-la__pair">
        <Block title={x.campaigns.title} kind={x.kinds.cohort} lead={x.campaigns.lead}>
          {d.campaigns && d.campaigns.rows.length ? (
            <BarList
              title={x.campaigns.title} subtitle={x.asOf(stamp(d.campaigns.asOf))} format={count} status={d.campaigns.dataStatus} stamp={stamp}
              rows={d.campaigns.rows.map((c, i) => ({ id: `cmp:${i}`, label: c.name ?? x.campaigns.without, sublabel: `${x.campaigns.sub(count(c.qualified), count(c.won))}${c.archived ? ` · ${x.campaigns.archived}` : ""}`, value: c.leads }))}
              onOpen={d.campaigns.link ? () => go(d.campaigns!.link!) : undefined}
            />
          ) : <Reason x={x} status={d.campaigns?.dataStatus ?? { status: "no_data", reason: "not_in_model", asOf: null }} />}
        </Block>
      </div>

      <div id="cd-la-losses" className="cd-la__pair cd-la__anchor">
        <Block title={x.lost.title} kind={x.kinds.events} lead={x.lost.lead(count(d.lost.total))}>
          <BarList title={x.lost.title} subtitle={asOf} rows={lostRows} kind="share" format={(v) => n.pct(v)} status={d.lost.dataStatus} stamp={stamp} onOpen={open}
            action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => go(d.lost.link)}><span>{x.lost.open}</span><Icon name="arrowRight" size={14} /></button>} />
        </Block>
        <Block title={x.lost.byStage} kind={x.kinds.events} lead={x.lost.byStageLead}>
          <BarList title={x.lost.byStage} subtitle={asOf} rows={lostStageRows} kind="share" sort="given" format={(v) => n.pct(v)} status={d.lost.dataStatus} stamp={stamp} onOpen={open} />
        </Block>
      </div>
      {slots?.losses ? <div className="cd-la__reference">{slots.losses}</div> : null}

      {m ? (
        <Block id="cd-la-money" title={x.money.title} kind={x.kinds.cohort} lead={x.money.lead} wide>
          <KpiStrip label={x.money.title} stamp={stamp} items={[
            { key: "forecast", label: x.money.forecast, value: money(m.forecast.byCurrency), raw: sumRent(m.forecast.byCurrency), status: m.forecast.dataStatus, kind: "forecast", note: x.money.forecastNote, onOpen: () => go(m.forecast.link) },
            { key: "contract", label: x.money.contract, value: money(m.contract.byCurrency), raw: m.contract.byCurrency ? sumRent(m.contract.byCurrency) : null, status: m.contract.dataStatus, kind: "contract",
              note: moneyNote(x.money.contractNote, [m.contract.won !== null && m.contract.recorded !== null && m.contract.won > 0 ? x.money.recorded(count(m.contract.recorded), count(m.contract.won)) : null, hasValue(m.contract.dataStatus) && m.contract.dataStatus.reason && x.reason[m.contract.dataStatus.reason] ? x.reason[m.contract.dataStatus.reason] : null]),
              onOpen: m.contract.drill ? () => show("money:contract") : undefined },
            { key: "actual", label: x.money.actual, value: money(m.actual.byCurrency), raw: m.actual.byCurrency ? sumRent(m.actual.byCurrency) : null, status: m.actual.dataStatus, kind: "fact",
              note: moneyNote(x.money.actualNote, [m.actual.lastAsOf ? x.money.lastAsOf(m.actual.lastAsOf.split("-").reverse().join(".")) : null, hasValue(m.actual.dataStatus) && m.actual.dataStatus.reason && x.reason[m.actual.dataStatus.reason] ? x.reason[m.actual.dataStatus.reason] : null]),
              onOpen: m.actual.drill ? () => show("money:actual") : undefined },
          ]} />
        </Block>
      ) : null}

      {target ? (
        <DrillPanel
          title={target.title} kicker={target.kicker} count={items.length} total={target.total} status={target.status ?? null} stamp={stamp} onClose={hide}
          full={target.full ? { link: target.full.link, section: target.full.section, from } : undefined}
          actions={target.actions?.map((a) => (
            <button key={a.label} type="button" className="cd-btn is-tertiary is-sm" onClick={() => go(a.link)}><span>{a.label}</span><Icon name="arrowRight" size={14} /></button>
          ))}
        >
          <DrillList items={items} label={x.drill.opportunities} />
          {target.drill && target.drill.more > 0 ? <p className="cd-muted cd-muted--note">{x.drill.more(count(target.drill.more))}</p> : null}
        </DrillPanel>
      ) : null}
    </div>
  );
}
