"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { commercialAnalytics, type Kind, type Row, type Slice } from "@/components/commercial-desk/commercial-analytics";
import { useAnalyticsText } from "@/components/commercial-desk/commercial-analytics-text";
import { fromServer, useCommercialReport, type CommercialReport } from "@/components/commercial-desk/commercial-report";
import { linkTo } from "@/components/commercial-desk/drill";
import { LeasingAnalyticsSection } from "@/components/commercial-desk/leasing-analytics-view";
import { KpiStrip, type KpiDelta } from "@/components/commercial-desk/cards-v2";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { sourceName, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { LostDealsInsights, LostDealsIntelligence, opportunitiesReady } from "@/components/commercial-desk/opportunities";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { FunnelChart } from "@/components/commercial-desk/charts";
import { DataTable } from "@/components/commercial-desk/kit-v2";
import { Avatar, PageHead, Panel, SourceTag } from "@/components/commercial-desk/ui";
import { clock } from "@/components/visit-planner/actions";
import { setAddress } from "@/components/visit-planner/use-store";
import { deskPages, serverMode } from "@/components/visit-planner/remote";
import { toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «Коммерческая аналитика» (OWNER P0, 09.12.2026, RM 50): the commercial figures of a period from the Desk's own record,
 * counted by commercialAnalytics() — every enquiry once from any channel, the separate figures never mixed. Large figures across the full
 * width, the full funnel, the breakdowns by source · property · staff member, a comparison with the previous period, filters; a figure the
 * Desk cannot know is «—» with its reason, a period without records is an empty state — never a wall of zeros. Below: «Сайт и поиск»
 * (session 6f, the Google figures the server reads) and «Анализ потерянных сделок» — one analytics page, no second system.
 */
const NO_FILTER: Slice = { property: null, staff: null, source: null };
/** the period of the page in the address (`days`, shared with «Главная» and the sections a figure opens) */
const PERIODS = ["7", "30", "90"] as const;
const LOADERS: Partial<Record<Kind, () => Promise<void>>> = { dialogues: () => deskPages.moreConversations(), clients: () => deskPages.moreClients(), visits: () => deskPages.moreVisits(), offers: () => deskPages.moreOffers() };

function Figure({ icon, label, value, note, delta, lead }: { icon: IconName; label: string; value: string | null; note?: ReactNode; delta?: ReactNode; lead?: boolean }) {
  return (
    <div className={`cd-ca__kpi${lead ? " is-lead" : ""}${value === null ? " is-empty" : ""}`}>
      <span className="cd-ca__label"><Icon name={icon} size={16} />{label}</span>
      <b className="cd-ca__value">{value ?? "—"}</b>
      {note ? <span className="cd-ca__note">{note}</span> : null}
      {delta}
    </div>
  );
}

function LoadEarlier({ kinds }: { kinds: Kind[] }) {
  const a = useAnalyticsText();
  const t = useDeskText();
  const [busy, setBusy] = useState(false);
  const load = kinds.map((kind) => LOADERS[kind]).filter((fn): fn is () => Promise<void> => Boolean(fn));
  if (!serverMode || !load.length) return null;
  return (
    <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); void Promise.all(load.map((fn) => fn())).finally(() => setBusy(false)); }}>
      {busy ? <span className="cd-spinner" aria-hidden="true" /> : <Icon name="download" size={16} />}<span>{busy ? t.common.loading : a.notes.load}</span>
    </button>
  );
}

/** «Сейчас в работе» — the server's view of now (the working mode only): dialogues waiting for an answer, open opportunities without
 * movement, postponed ones whose agreed contact is overdue, the time from the card to a held viewing and to a contract */
function NowPanel({ report }: { report: CommercialReport }) {
  const a = useAnalyticsText();
  const fmt = useFmt();
  const n = a.now;
  const stale = report.pipeline.stages.reduce((sum, stage) => sum + stage.stale, 0);
  const open = report.pipeline.stages.reduce((sum, stage) => sum + stage.open, 0);
  const days = (value: number | null) => (value === null ? null : n.days(new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 1 }).format(value)));
  return (
    <Panel title={n.title}>
      <div className="cd-ca__more">
        <Figure icon="requests" label={n.waiting} value={fmt.number(report.waiting.count)} note={report.waiting.oldestMinutes === null ? n.none : n.oldest(fmt.minutes(report.waiting.oldestMinutes))} />
        <Figure icon="hourglass" label={n.stale(report.pipeline.staleDays)} value={fmt.number(stale)} note={n.open(fmt.number(open))} />
        <Figure icon="clock" label={n.postponed} value={fmt.number(report.pipeline.postponed.overdue)} note={n.postponedAll(fmt.number(report.pipeline.postponed.count))} />
        <Figure icon="eye" label={n.toViewing} value={days(report.speed.toViewing.medianDays)} note={n.toContract(days(report.speed.toContract.medianDays) ?? "—")} />
      </div>
    </Panel>
  );
}

export function CommercialAnalytics({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const { state } = ctx;
  const a = useAnalyticsText();
  const t = useDeskText();
  const fmt = useFmt();
  // the period and the filters live in the address (R2 drill-down standard): a figure opened from here carries them to its section,
  // «Назад» brings them back, a link from «Главная» opens the page already filtered
  const [period, setPeriod] = useQueryParam("days", PERIODS, "30");
  const days = Number(period);
  const setDays = useCallback((value: number) => setPeriod(String(value) as (typeof PERIODS)[number]), [setPeriod]);
  const object = useQueryValue("object"), staffId = useQueryValue("staff"), sourceId = useQueryValue("source");
  const slice = useMemo<Slice>(() => ({ property: object || null, staff: staffId || null, source: sourceId || null }), [object, staffId, sourceId]);
  const setSlice = useCallback((next: Slice) => setAddress({ query: { object: next.property, staff: next.staff, source: next.source } }), []);
  const propertyIds = useMemo(() => (properties.length ? properties.map((item) => item.slug) : Object.keys(propertyLabel)), [properties]);
  // the working mode: the server's count over the whole record (commercial-report.ts, session 6f); the demonstration — and the working
  // mode when the server does not answer — count the loaded record (commercialAnalytics), with its notes on what is not loaded
  const remote = useCommercialReport(days, slice, Math.floor(ctx.now / 60_000), ctx.may("analytics.read"));
  const local = useMemo(() => commercialAnalytics(state, ctx.now, days, slice, propertyIds), [state, ctx.now, days, slice, propertyIds]);
  const data = remote.data ? fromServer(remote.data, propertyIds, slice.property) : local;
  const counting = remote.status === "loading";
  // a manager's report carries no breakdown by employee (the administrator and management only)
  const staffHidden = remote.data !== null && remote.data.byStaff === null;
  const { current: c, previous: p } = data;
  const off = data.previousPartial;
  const filtered = Boolean(slice.property || slice.staff || slice.source);
  const empty = !c.enquiries && !c.dialogues && !c.planned && !c.offers && !c.leases && !(c.opportunities?.created);
  const staffOptions = state.staff.filter((person) => !person.roles.every((role) => role === "management"));
  const sourceIds = Object.keys(t.source);
  const set = (key: keyof Slice) => (value: string) => setSlice({ ...slice, [key]: value || null });
  const count = (value: number) => fmt.number(value);
  const minutes = (value: number | null) => (value === null ? null : fmt.minutes(value));
  const figure = (value: number) => (value ? fmt.number(value) : <span className="cd-ca__zero">—</span>);
  const change = (now: number, before: number): KpiDelta | null => {
    if (off) return null;
    const diff = now - before;
    return { text: diff === 0 ? a.compare.same : `${diff > 0 ? "+" : "−"}${fmt.number(Math.abs(diff))} · ${a.compare.was(fmt.number(before))}`, tone: diff > 0 ? "up" : diff < 0 ? "down" : "flat" };
  };

  const funnel: [string, number][] = [
    [a.funnel.steps.enquiries, c.enquiries], [a.funnel.steps.dialogues, c.dialogues], [a.funnel.steps.clients, c.uniqueClients],
    [a.funnel.steps.viewings, c.held], [a.funnel.steps.offers, c.offers], [a.funnel.steps.leases, c.leases],
  ];
  const funnelLinks = [{ section: "chat" }, { section: "chat" }, { section: "clients" }, { section: "visits" }, { section: "deals", filters: { stage: "offer" } }, { section: "deals", filters: { stage: "won" } }];

  const exportCsv = () => {
    const csv = a.csv;
    const filters = [slice.property ? propertyName(slice.property) : a.allProperties, slice.staff ? fmt.staffName(state, slice.staff) : a.allStaff, slice.source ? sourceName(t, slice.source) : a.allSources].join(" · ");
    const pair = (label: string, now: number | null, before: number | null) => [label, now ?? "", off ? "" : before ?? ""];
    const rows: (string | number)[][] = [
      [serverMode ? csv.title : csv.titleDemo], [csv.period, days], [csv.made, fmt.stamp(state, clock())], [csv.filters, filters], [],
      [csv.metric, csv.value, csv.previous],
      pair(a.kpi.enquiries, c.enquiries, p.enquiries), pair(a.kpi.dialogues, c.dialogues, p.dialogues), pair(a.kpi.clients, c.uniqueClients, p.uniqueClients),
      pair(a.kpi.messages, c.messages, p.messages), pair(a.kpi.opportunities, c.opportunities?.created ?? null, p.opportunities?.created ?? null),
      pair(a.kpi.qualified("").replace(/[:\s]+$/, ""), c.opportunities?.qualified ?? null, p.opportunities?.qualified ?? null),
      pair(a.viewings.planned, c.planned, p.planned), pair(a.viewings.held, c.held, p.held), pair(a.viewings.cancelled, c.cancelled, p.cancelled), pair(a.viewings.noShow, c.noShow, p.noShow),
      pair(a.kpi.offers, c.offers, p.offers), pair(a.kpi.leases, c.leases, p.leases),
      pair(`${a.kpi.reply}, ${csv.minutes}`, c.reply, p.reply), pair(`${a.kpi.reaction}, ${csv.minutes}`, c.reaction, p.reaction), [],
      [a.cols.property, a.cols.enquiries, a.cols.dialogues, a.cols.held, a.cols.offers, a.cols.leases, `${a.cols.reply}, ${csv.minutes}`], ...data.byProperty.map((row) => [propertyName(row.id), row.enquiries, row.dialogues, row.held, row.offers, row.leases, row.reply ?? ""]), [],
      ...(staffHidden ? [] : [[a.cols.person, a.cols.enquiries, a.cols.dialogues, a.cols.held, a.cols.offers, a.cols.leases, `${a.cols.reply}, ${csv.minutes}`], ...data.byStaff.map((row) => [fmt.staffName(state, row.id), row.enquiries, row.dialogues, row.held, row.offers, row.leases, row.reply ?? ""]), []]),
      [a.cols.source, a.cols.enquiries, a.cols.dialogues, a.cols.held, a.cols.offers, a.cols.leases], ...data.bySource.map((row) => [sourceName(t, row.id), row.enquiries, row.dialogues, row.held, row.offers, row.leases]),
    ];
    const text = String.fromCharCode(0xfeff) + rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    const today = fmt.dayNumeric(toZoned(ctx.now, state.config.timezone).date);
    link.href = url;
    link.download = serverMode ? `MEGAPARC-commercial-analytics-${today}.csv` : `MEGAPARC-commercial-analytics-DEMO-${today}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const table = (title: string, first: string, rows: Row[], name: (id: string) => ReactNode) => (
    <Panel title={title} className="cd-panelbox--table">
      {rows.length ? (
        // the kit table (OWNER 11.12: every section with a full phone view) — one card per row on a phone instead of a sideways scroll
        <DataTable<Row> caption={title} rows={rows} rowKey={(row) => row.id} columns={[
          { key: "name", label: first, primary: true, render: (row) => name(row.id) },
          { key: "enquiries", label: a.cols.enquiries, num: true, render: (row) => figure(row.enquiries), sortValue: (row) => row.enquiries },
          { key: "dialogues", label: a.cols.dialogues, num: true, render: (row) => figure(row.dialogues), sortValue: (row) => row.dialogues },
          { key: "held", label: a.cols.held, num: true, render: (row) => figure(row.held), sortValue: (row) => row.held },
          { key: "offers", label: a.cols.offers, num: true, render: (row) => figure(row.offers), sortValue: (row) => row.offers },
          { key: "leases", label: a.cols.leases, num: true, render: (row) => figure(row.leases), sortValue: (row) => row.leases },
          { key: "reply", label: a.cols.reply, num: true, render: (row) => (row.reply === null ? <span className="cd-ca__zero">{fmt.minutes(row.reply)}</span> : fmt.minutes(row.reply)) },
        ]} />
      ) : <p className="cd-ca__none">{a.empty.table}</p>}
    </Panel>
  );

  return (
    <>
      <PageHead eyebrow={t.nav.analytics} title={a.title} lead={a.lead}>
        <div className="cd-toolbar">
          <div className="cd-segment" role="group" aria-label={a.period}>
            {[7, 30, 90].map((value) => <button key={value} type="button" className="cd-segment__item" aria-pressed={days === value} onClick={() => setDays(value)}>{a.days(value)}</button>)}
          </div>
          {ctx.may("analytics.export") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={exportCsv}><Icon name="download" size={16} /><span>{a.export}</span></button> : null}
        </div>
      </PageHead>

      <div className="cd-ca__filters" role="group" aria-label={a.filters}>
        <select className="cd-select cd-select--auto" value={slice.property ?? ""} onChange={(event) => set("property")(event.target.value)} aria-label={a.cols.property}>
          <option value="">{a.allProperties}</option>
          {propertyIds.map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}
        </select>
        <select className="cd-select cd-select--auto" value={slice.staff ?? ""} onChange={(event) => set("staff")(event.target.value)} aria-label={a.cols.person}>
          <option value="">{a.allStaff}</option>
          {staffOptions.map((person) => <option key={person.id} value={person.id}>{fmt.staffName(state, person.id)}</option>)}
        </select>
        <select className="cd-select cd-select--auto" value={slice.source ?? ""} onChange={(event) => set("source")(event.target.value)} aria-label={a.cols.source}>
          <option value="">{a.allSources}</option>
          {sourceIds.map((id) => <option key={id} value={id}>{sourceName(t, id)}</option>)}
        </select>
        {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setSlice(NO_FILTER)}><Icon name="close" size={16} /><span>{a.reset}</span></button> : null}
      </div>

      {remote.status === "error" ? (
        <p className="cd-band cd-band--quiet" role="status">
          <Icon name="alert" size={16} /><span>{a.server.failed}</span>
          <button type="button" className="cd-btn is-secondary is-sm" onClick={remote.retry}>{a.server.retry}</button>
        </p>
      ) : null}
      {!counting && (data.partial.length || data.withoutMessages || data.excluded) ? (
        <div className="cd-ca__notes" role="note">
          {data.partial.length ? <p className="cd-band cd-band--quiet"><Icon name="alert" size={16} /><span>{a.notes.partial(data.partial.map((kind) => a.notes.kinds[kind]).join(", "))}</span><LoadEarlier kinds={data.partial} /></p> : null}
          {data.withoutMessages ? <p className="cd-muted cd-muted--note">{a.notes.withoutMessages(count(data.withoutMessages))}</p> : null}
          {data.excluded ? <p className="cd-muted cd-muted--note">{a.notes.excluded(count(data.excluded))}</p> : null}
        </div>
      ) : null}

      {/* PRODUCT EXCELLENCE (audit 2.18): the conclusion first — «Выводы для руководства» at the top, the evidence below */}
      {opportunitiesReady(state) ? <LostDealsInsights ctx={ctx} /> : null}

      {counting ? (
        <section className="cd-ca__empty" aria-live="polite" aria-busy="true">
          <span className="cd-spinner" aria-hidden="true" />
          <h2>{a.server.loading}</h2>
        </section>
      ) : empty ? (
        <>
        <section className="cd-ca__empty" aria-live="polite">
          <Icon name="inbox" size={28} />
          <h2>{filtered ? a.empty.filtered : a.empty.period}</h2>
          <p>{filtered ? a.empty.filteredText : a.empty.periodText}</p>
          {filtered ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setSlice(NO_FILTER)}>{a.reset}</button> : null}
        </section>
        <LeasingAnalyticsSection ctx={ctx} days={days} slice={slice} from={t.nav.analytics}
          slots={{ losses: opportunitiesReady(state) ? <LostDealsIntelligence ctx={ctx} /> : null }} />
        </>
      ) : (
        <>
          <KpiStrip label={a.title} items={[
            { key: "enquiries", label: a.kpi.enquiries, value: count(c.enquiries), raw: c.enquiries, note: a.kpi.enquiriesNote, delta: change(c.enquiries, p.enquiries) },
            { key: "dialogues", label: a.kpi.dialogues, value: count(c.dialogues), raw: c.dialogues, note: c.unanswered ? <span className="cd-ca__warn">{a.kpi.unanswered(count(c.unanswered))}</span> : a.kpi.dialoguesNote, delta: change(c.dialogues, p.dialogues) },
            { key: "clients", label: a.kpi.clients, value: count(c.uniqueClients), raw: c.uniqueClients, note: a.kpi.clientsNote, delta: change(c.uniqueClients, p.uniqueClients) },
            { key: "held", label: a.kpi.held, value: count(c.held), raw: c.held, note: a.kpi.planned(count(c.planned)), delta: change(c.held, p.held) },
            { key: "offers", label: a.kpi.offers, value: count(c.offers), raw: c.offers, delta: change(c.offers, p.offers) },
            { key: "leases", label: a.kpi.leases, value: count(c.leases), raw: c.leases, note: data.leaseBasis === "opportunities" ? a.kpi.leasesWon : a.kpi.leasesCards, delta: change(c.leases, p.leases) },
          ]} />
          <section className="cd-ca__reference" aria-label={a.reference}>
            <p className="cd-ca__reference-title">{a.reference}</p>
            <div className="cd-ca__reference-grid">
              <Figure icon="note" label={a.kpi.messages} value={c.messages === null ? null : count(c.messages)} note={c.messages === null ? a.kpi.messagesUnknown : a.kpi.messagesNote} />
              <Figure icon="deals" label={a.kpi.opportunities} value={c.opportunities ? count(c.opportunities.created) : null} note={c.opportunities ? a.kpi.qualified(count(c.opportunities.qualified)) : a.kpi.opportunitiesUnknown} />
              <Figure icon="clock" label={a.kpi.reply} value={minutes(c.reply)} note={c.reply === null ? a.kpi.replyUnknown : a.kpi.replyNote} />
              <Figure icon="hourglass" label={a.kpi.reaction} value={minutes(c.reaction)} note={c.reaction === null ? a.kpi.reactionUnknown : a.kpi.reactionNote} />
            </div>
          </section>
          {off ? <p className="cd-muted cd-muted--note cd-ca__off">{a.compare.off}</p> : null}

          <LeasingAnalyticsSection ctx={ctx} days={days} slice={slice} from={t.nav.analytics} slots={{
            flow: <FunnelChart title={a.funnel.title} subtitle={a.funnel.note} format={count}
              stages={funnel.map(([label, value], index) => ({ id: String(index), label, value, onOpen: () => linkTo(funnelLinks[index], { from: t.nav.analytics }) }))} />,
            viewings: <Panel title={a.viewings.title}>
              <dl className="cd-ca__pairs">
                {([["planned", c.planned], ["held", c.held], ["cancelled", c.cancelled], ["noShow", c.noShow]] as const).map(([key, value]) => (
                  <div key={key}><dt>{a.viewings[key]}</dt><dd className={value ? undefined : "is-zero"}>{value ? fmt.number(value) : "—"}</dd></div>
                ))}
              </dl>
            </Panel>,
            now: remote.data ? <NowPanel report={remote.data} /> : null,
            properties: table(a.properties, a.cols.property, data.byProperty, (id) => propertyName(id)), propertiesTitle: a.properties,
            staff: staffHidden ? null : table(a.staff, a.cols.person, data.byStaff, (id) => <span className="cd-person"><Avatar name={fmt.staffName(state, id)} size="sm" />{fmt.staffName(state, id)}</span>), staffTitle: a.staff,
            sources: table(a.sources, a.cols.source, data.bySource, (id) => <SourceTag source={id} label={sourceName(t, id)} />), sourcesTitle: a.sources,
            losses: opportunitiesReady(state) ? <LostDealsIntelligence ctx={ctx} /> : null,
          }} />
        </>
      )}
      {/* the site · Google lives in «Каналы привлечения» (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026 — desk.tsx) */}
    </>
  );
}
