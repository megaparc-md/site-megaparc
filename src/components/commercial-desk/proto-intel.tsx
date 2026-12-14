"use client";

import "@/components/commercial-desk/proto-intel.css";
import { useMemo, useState, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { KpiStrip, useKitNumbers, ValueKindTag, type KpiDelta, type ValueKind } from "@/components/commercial-desk/cards-v2";
import { BarList, RangeBars, StructureBars, TimeSeriesChart, type BarRow, type StructureRow } from "@/components/commercial-desk/charts";
import { commercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import { contractedRent } from "@/components/commercial-desk/demo-metrics";
import { DrillPanel, linkTo } from "@/components/commercial-desk/drill";
import { Icon } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, PrototypeMark, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { IntelActionsTab, IntelContentTab } from "@/components/commercial-desk/proto-intel-actions";
import { INTEL_TABS, SourceStateTag, TrustTag, useIntelCommonText, type IntelTab, type Trust } from "@/components/commercial-desk/proto-intel-common";
import {
  competitors, GEOS, horecaMonthly, indexing, issues, LANGS, megaparcVisibility, OBJECTS, overview, pages, periodScale, PERIODS, queries,
  SEGMENTS, sources, vitals, weekly, type Competitor, type Geo, type Lang, type ObjectSlug, type PageRow, type Period, type Query,
  type OverviewKey, type Segment, type Source, type SourceKey,
} from "@/components/commercial-desk/proto-intel-data";
import { useIntelText, type IntelText } from "@/components/commercial-desk/proto-intel-text";
import { PageHead, Panel } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the workspace (OWNER 11.12.2026, a UI prototype for the 12:00 presentation). The second
 * part of «Аналитика» (`#analytics?part=intel&tab=…`), never a separate system: the tabs read the Desk's own sections by link (tasks,
 * active search, channels, content plan, the site, budgets). Owner of this file: session 6f (tabs overview · demand · competitors · seo ·
 * sources); the tabs content · actions live in proto-intel-actions.tsx (session d5). Imported only through prototypes.tsx.
 * Every figure carries its kind (TrustTag) and every block its source state (SourceStateTag); the data is proto-intel-data.ts (demo only).
 */
type Filters = { object: ObjectSlug | null; geo: Geo | null; segment: Segment | null; lang: Lang | null; period: Period };
type N = ReturnType<typeof useKitNumbers>;

export function SearchIntelPrototype({ ctx }: { ctx: Ctx }) {
  const w = useIntelCommonText();
  const [tab, goTab] = useQueryParam<IntelTab>("tab", INTEL_TABS, "overview");
  const [filters, setFilters] = useState<Filters>({ object: null, geo: null, segment: null, lang: null, period: 30 });
  const mine = tab === "overview" || tab === "demand" || tab === "competitors" || tab === "seo";
  return (
    <div className="cd-stack cd-intel">
      {/* PRODUCT EXCELLENCE (RM audit 11.12 — «≈ 520 px шапки и дисклеймеров до контента»): the header once — the section's own tab above
          already names «Search & Market Intelligence», so no eyebrow; the prototype tag beside the title; the two caveats of the old lead live
          on the figures they qualify (search interest, contracted rent); the period top right; one row of filters; the prototype's note once,
          after the content */}
      <PageHead title={w.tabs[tab]}>{mine ? <PeriodSwitch value={filters.period} onChange={(period) => setFilters({ ...filters, period })} /> : null}<PrototypeMark /></PageHead>
      <div className="cd-tabs" role="tablist" aria-label={w.parts.intel}>
        {INTEL_TABS.map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => goTab(key)}>{w.tabs[key]}</button>
        ))}
      </div>
      {mine ? <FilterBar filters={filters} onChange={setFilters} /> : null}
      {tab === "content" ? <IntelContentTab ctx={ctx} />
        : tab === "actions" ? <IntelActionsTab ctx={ctx} />
        : tab === "overview" ? <OverviewTab filters={filters} ctx={ctx} />
        : tab === "demand" ? <DemandTab filters={filters} />
        : tab === "competitors" ? <CompetitorsTab filters={filters} />
        : tab === "seo" ? <SeoTab filters={filters} />
        : <SourcesTab />}
      <PrototypeMark variant="band" />
    </div>
  );
}

/* ── shared pieces ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** the drill-down of the workspace, in the address (`drill=intel:…`): «Назад» closes it */
function useIntelDrill(): { open: string | null; show: (id: string) => void; hide: () => void } {
  const value = useQueryValue("drill");
  return {
    open: value?.startsWith("intel:") ? value.slice(6) : null,
    show: (id) => setAddress({ query: { drill: `intel:${id}` }, push: true }),
    hide: () => setAddress({ query: { drill: null } }),
  };
}

function FilterBar({ filters, onChange }: { filters: Filters; onChange: (next: Filters) => void }) {
  const t = useIntelText();
  // on a phone the four selects fold behind one «Фильтры · N» button (RM audit 11.12: the filters ate the first screen); the period stays out
  const [open, setOpen] = useState(false);
  const active = [filters.object, filters.geo, filters.segment, filters.lang].filter((v) => v !== null).length;
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value });
  const select = <T extends string>(label: string, value: T | null, options: readonly T[], name: (v: T) => string, apply: (v: T | null) => void) => (
    <label className="cd-intel__filter">
      <span>{label}</span>
      <select className="cd-select cd-select--sm" value={value ?? ""} onChange={(event) => apply((event.target.value || null) as T | null)}>
        <option value="">{t.filters.all}</option>
        {options.map((option) => <option key={option} value={option}>{name(option)}</option>)}
      </select>
    </label>
  );
  return (
    <div className="cd-intel__filters" role="group" aria-label={t.filters.label} data-open={open ? "" : undefined}>
      <button type="button" className="cd-btn is-tertiary cd-intel__more" aria-expanded={open} aria-controls="cd-intel-selects" onClick={() => setOpen(!open)}>
        {active ? `${t.filters.label} · ${active}` : t.filters.label}<Icon name="chevronDown" size={16} />
      </button>
      <div className="cd-intel__selects" id="cd-intel-selects">
        {select(t.filters.object, filters.object, OBJECTS, (v) => t.objects[v], (v) => set("object", v))}
        {select(t.filters.geo, filters.geo, GEOS, (v) => t.geos[v], (v) => set("geo", v))}
        {select(t.filters.segment, filters.segment, SEGMENTS, (v) => t.segments[v], (v) => set("segment", v))}
        {select(t.filters.lang, filters.lang, LANGS, (v) => t.langs[v], (v) => set("lang", v))}
      </div>
    </div>
  );
}

/** the period — the one time control of the workspace, top right beside the title */
function PeriodSwitch({ value, onChange }: { value: Period; onChange: (next: Period) => void }) {
  const t = useIntelText();
  return (
    <span className="cd-segment cd-intel__period" role="group" aria-label={t.filters.period}>
      {PERIODS.map((p) => <button key={p} type="button" className="cd-segment__item" aria-pressed={value === p} onClick={() => onChange(p)}>{t.filters.days(p)}</button>)}
    </span>
  );
}

/** the kind of the figure and, when given, the state of its source — under every figure */
/** d5's value kind (OWNER «PRODUCT EXCELLENCE» §5) for what has one — fact · external estimate · forecast; the intel tag for a hypothesis or
 *  an AI suggestion; the source's state only when it does not work — one tag a figure, never a pair of pills (RM audit 11.12) */
const VALUE_KIND: Partial<Record<Trust, ValueKind>> = { fact: "fact", estimate: "external", forecast: "forecast" };
function Kind({ trust, source, children }: { trust?: Trust; source?: SourceKey; children?: ReactNode }) {
  const state = source ? sources.find((s) => s.key === source)?.state ?? null : null;
  const pending = state !== null && state !== "working" && state !== "manual";
  const kind = trust ? VALUE_KIND[trust] : undefined;
  // a figure of a source that does not work yet is never a «Факт» (RM 11.12.2026): the pending tag says both the kind and the state
  const tag = !trust ? null : pending && trust === "fact" ? <TrustTag kind="fact" pending /> : kind ? <ValueKindTag kind={kind} /> : <TrustTag kind={trust} />;
  return <span className="cd-intel__kind">{tag}{pending && state && trust !== "fact" ? <SourceStateTag state={state} /> : null}{children ? <span className="cd-intel__note">{children}</span> : null}</span>;
}

function deltaOf(n: N, t: IntelText, value: number, previous: number): KpiDelta | null {
  if (!previous) return null;
  const pct = ((value - previous) / previous) * 100;
  return { text: t.vsPrevious(`${pct > 0 ? "+" : ""}${n.pct(Math.round(pct * 10) / 10)}`), tone: pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat" };
}

/** the filters a query passes */
function queryShown(q: Query, f: Filters): boolean {
  return (!f.lang || q.lang === f.lang) && (!f.segment || q.segment === f.segment) && (!f.geo || q.geo === f.geo) && (!f.object || q.fits.includes(f.object));
}

const DAY = 24 * 3600 * 1000;
const WEEK = 7 * DAY;
const LAST_WEEK = Date.UTC(2026, 11, 7);
const RANK = { high: 0, medium: 1, low: 2 } as const;

/* ── Обзор ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function OverviewTab({ filters, ctx }: { filters: Filters; ctx: Ctx }) {
  const t = useIntelText();
  const n = useKitNumbers();
  const scale = periodScale(filters.period);
  const scaled = (value: number, unit?: "pct") => (unit === "pct" ? value : Math.round(value * scale));
  // ONE CONCEPT — ONE NUMBER (PRODUCT EXCELLENCE, RM audit 11.12): the Desk's own figures — enquiries, qualified opportunities, contracts, the
  // potential and the contracted rent — are read from the record exactly as «Главная», «Аналитика» and «Договоры» read them (commercialAnalytics
  // → demo-metrics; contractedRent, the one rule of «договорная аренда»), for the chosen period and object. Only the search and site figures are estimates of
  // this prototype. The published offer of Moscova 20 is never «договорная аренда».
  const minute = Math.floor(ctx.now / 60_000);
  const crm = useMemo(() => {
    const report = commercialAnalytics(ctx.state, ctx.now, filters.period, { property: filters.object, staff: null, source: null });
    const al = report.current.activeLeasing ?? null;
    return {
      figures: {
        enquiries: { value: report.current.enquiries, previous: report.previous.enquiries },
        qualified: { value: al ? al.qualified : null, previous: null },
        contracts: { value: report.current.leases, previous: report.previous.leases },
      } as Partial<Record<OverviewKey, { value: number | null; previous: number | null }>>,
      potential: al ? al.potentialRent.map((row) => ({ currency: row.currency, minor: row.amountMinor })) : null,
      contracted: contractedRent(ctx.state, ctx.now, ctx.now - filters.period * DAY, filters.object),
    };
    // counted again when the record changes, once a minute, and for another period or object
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.state, minute, filters.period, filters.object]);
  const figures = overview.map((o) => {
    const own = crm.figures[o.key];
    return { ...o, value: own ? own.value : scaled(o.value ?? 0, o.unit), previous: own ? own.previous : scaled(o.previous ?? 0, o.unit) };
  });
  const series = [
    { id: "current", label: t.overview.current, role: "main" as const, points: weekly.current.map((value, i) => ({ t: LAST_WEEK - (11 - i) * WEEK, value })) },
    { id: "previous", label: t.overview.previous, role: "compare" as const, points: weekly.previous.map((value, i) => ({ t: LAST_WEEK - (11 - i) * WEEK, value })) },
  ];
  // the chain from search to contract (PRODUCT EXCELLENCE · RM audit: «ступени с числами, без линейной шкалы»): interest → shown → visit in the
  // zone of search and site (external estimates, sources being connected), enquiry → qualified → contract in the Desk zone (fact); each step
  // once — the old funnel repeated the same five numbers under the cards
  const zones = [
    { id: "market" as const, keys: ["searchDemand", "visibility", "organic"] as OverviewKey[] },
    { id: "desk" as const, keys: ["enquiries", "qualified", "contracts"] as OverviewKey[] },
  ];
  // what grows: the core queries with the strongest rise, for the chosen filters — the bridge to «Рыночный спрос»
  const rising: BarRow[] = queries.filter((q) => queryShown(q, filters) && q.growthPct > 0).sort((a, b) => b.growthPct - a.growthPct).slice(0, 5)
    .map((q) => ({ id: q.id, label: q.text, sublabel: t.overview.risingVolume(n.number(Math.round(q.volume * scale))), value: q.growthPct }));
  const drillQuery = (id: string) => setAddress({ query: { tab: "demand", drill: `intel:q:${id}` }, push: true });
  const period = t.overview.periodOf(filters.period);
  // a step of the chain as a cell of the kit's KpiStrip (A1: the figures a page is about in one band; cards only for signals): an external
  // estimate carries its kind («≈ · Внешняя оценка»), a fact of a source not yet connected the pending tag, a Desk fact nothing — fact unmarked
  const stripItem = (o: (typeof figures)[number]) => {
    const state = sources.find((s) => s.key === o.source)?.state ?? null;
    const pending = state !== null && state !== "working" && state !== "manual";
    const kind = pending && o.trust === "fact" ? undefined : VALUE_KIND[o.trust];
    return {
      key: o.key, label: t.overview.figures[o.key], raw: o.value, kind,
      value: o.value === null ? null : o.unit === "pct" ? n.pct(o.value) : n.number(o.value),
      delta: o.value === null || o.previous === null ? null : deltaOf(n, t, o.value, o.previous),
      note: <Kind trust={kind ? undefined : o.trust} source={o.source}>{t.overview.notes[o.key]}</Kind>,
      onOpen: o.source === "crm" ? () => linkTo({ section: "analytics", filters: { days: String(filters.period) } }, { from: t.overview.figures[o.key] }) : undefined,
    };
  };
  // money: one amount a line, currencies never added; a real zero (no contract in the period) is «0», a missing figure «нет данных»
  // one currency → plain text (the strip fits it to its cell); several → one a line, the «≈» of a forecast stays beside the first
  const amounts = (rows: { currency: string; minor: number }[]) => (rows.length === 1 ? n.money(rows[0].minor, rows[0].currency)
    : <>{rows.map((row, i) => <span key={row.currency}>{i ? <br /> : null}<span className="cd-intel__amount">{n.money(row.minor, row.currency)}</span></span>)}</>);
  const contractsNone = crm.figures.contracts?.value === 0;
  return (
    <>
      <section className="cd-intel-chain" aria-labelledby="cd-intel-chain">
        <header className="cd-intel-chain__head">
          <h2 id="cd-intel-chain">{t.overview.path}</h2>
          <p className="cd-muted">{t.overview.pathSub} · {period}</p>
        </header>
        {zones.map((zone) => (
          <div key={zone.id} className="cd-intel-chain__zone" data-zone={zone.id} role="group" aria-label={t.overview.zones[zone.id]}>
            <p className="cd-intel-chain__ztitle">{t.overview.zones[zone.id]}<span>{t.overview.zoneNotes[zone.id]}</span></p>
            <KpiStrip label={t.overview.zones[zone.id]} items={figures.filter((o) => zone.keys.includes(o.key)).map(stripItem)} />
          </div>
        ))}
      </section>
      <Panel title={t.overview.money} className="cd-intel-money">
        <p className="cd-muted cd-intel__lead">{t.overview.moneyLead}</p>
        <KpiStrip label={t.overview.money} items={[
          { key: "potential", label: t.overview.potential, kind: "forecast", value: crm.potential?.length ? amounts(crm.potential) : null, raw: crm.potential?.length ? 1 : null,
            note: t.overview.potentialNote, onOpen: () => linkTo({ section: "deals" }, { from: t.overview.potential }) },
          { key: "contracted", label: t.overview.contracted, kind: "contract", value: crm.contracted.length ? amounts(crm.contracted) : contractsNone ? n.number(0) : null,
            raw: crm.contracted.length ? 1 : contractsNone ? 0 : null, note: `${t.overview.contractedNote} · ${period}`, onOpen: () => linkTo({ section: "contracts" }, { from: t.overview.contracted }) },
          { key: "received", label: t.overview.received, value: null, raw: null, note: <Kind source="finance">{t.overview.receivedNote}</Kind> },
        ]} />
      </Panel>
      <div className="cd-cardgrid">
        <div className="cd-cardgrid__main">
          <TimeSeriesChart title={t.overview.dynamics} subtitle={<Kind trust="estimate" source="keywordPlanner">{t.overview.dynamicsSub}</Kind>} series={series} bucket="week" kind="columns" format={(v) => n.number(v)} />
        </div>
        <div className="cd-cardgrid__side">
          {rising.length ? (
            <BarList title={t.overview.rising} subtitle={<Kind trust="estimate" source="keywordPlanner">{t.overview.risingSub}</Kind>} rows={rising} sort="given"
              format={(v) => `+${n.pct(v)}`} onOpen={(row) => drillQuery(row.id)}
              action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { tab: "demand" }, push: true })}>{t.overview.risingAll}</button>} />
          ) : <EmptyState icon="search" title={t.overview.rising} text={t.demand.empty} />}
        </div>
      </div>
    </>
  );
}

/** the volume of a query with a quiet bar against the largest of the list (RM audit: «встроенная полоса объёма») */
function Volume({ value, top, shown }: { value: number; top: number; shown: string }) {
  return <span className="cd-intel-vol"><span className="cd-intel-vol__track" aria-hidden="true"><span style={{ width: `${Math.max(2, (value / top) * 100)}%` }} /></span><b>{shown}</b></span>;
}
/** the rise of a query — a sign glyph and the figure in the text ink, never a colour (RM audit: «▲/▼, не цветом») */
function Growth({ pct, shown }: { pct: number; shown: string }) {
  const dir = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
  return <span className={`cd-intel-growth is-${dir}`}><span aria-hidden="true">{dir === "up" ? "▲" : dir === "down" ? "▼" : "–"}</span>{dir === "down" ? "−" : dir === "up" ? "+" : ""}{shown}</span>;
}

/* ── Рыночный спрос ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function DemandTab({ filters }: { filters: Filters }) {
  const t = useIntelText();
  const n = useKitNumbers();
  const drill = useIntelDrill();
  const scale = periodScale(filters.period);
  const shown = useMemo(() => queries.filter((q) => queryShown(q, filters)), [filters]);
  const vol = (q: Query) => Math.round(q.volume * scale);
  const sumBy = <K extends string>(keys: readonly K[], of: (q: Query) => K | null, name: (k: K) => string): BarRow[] =>
    keys.map((k) => ({ id: k, label: name(k), value: shown.filter((q) => of(q) === k).reduce((s, q) => s + vol(q), 0) }));
  const top = Math.max(1, ...shown.map(vol));
  // segments × languages (PRODUCT EXCELLENCE · RM audit): one structure chart instead of two lists — what a segment is searched for and in
  // which language, the volume at the end of the row; the largest segment first
  const segLang: StructureRow[] = SEGMENTS.map((k) => {
    const of = shown.filter((q) => q.segment === k);
    return { id: k, label: t.segments[k], values: Object.fromEntries(LANGS.map((l) => [l, of.filter((q) => q.lang === l).reduce((s, q) => s + vol(q), 0)])) };
  }).filter((row) => Object.values(row.values).some((v) => (v ?? 0) > 0))
    .sort((a, b) => Object.values(b.values).reduce<number>((s, v) => s + (v ?? 0), 0) - Object.values(a.values).reduce<number>((s, v) => s + (v ?? 0), 0));
  // the claim and its key queries — a list with the volume and the rise, not a line of chips
  const key = queries.filter((q) => q.segment === "horeca" && queryShown(q, { ...filters, segment: null })).sort((a, b) => b.growthPct - a.growthPct);
  const columns: DataColumn<Query>[] = [
    { key: "query", label: t.demand.col.query, primary: true, render: (q) => q.text, sortValue: (q) => q.text },
    { key: "lang", label: t.demand.col.lang, render: (q) => t.langs[q.lang], sortValue: (q) => q.lang },
    { key: "volume", label: t.demand.col.volume, num: true, render: (q) => <Volume value={vol(q)} top={top} shown={n.number(vol(q))} />, sortValue: (q) => q.volume },
    { key: "growth", label: t.demand.col.growth, num: true, render: (q) => <Growth pct={q.growthPct} shown={n.pct(Math.abs(q.growthPct))} />, sortValue: (q) => q.growthPct },
    { key: "season", label: t.demand.col.season, render: (q) => t.seasons[q.season], wideOnly: true },
    { key: "segment", label: t.demand.col.segment, render: (q) => t.segments[q.segment], sortValue: (q) => q.segment, wideOnly: true },
    { key: "intent", label: t.demand.col.intent, render: (q) => t.intents[q.intent], wideOnly: true },
    { key: "potential", label: t.demand.col.potential, render: (q) => t.potential[q.potential], sortValue: (q) => RANK[q.potential] },
    { key: "fits", label: t.demand.col.fits, render: (q) => (q.fits.length ? q.fits.map((s) => t.objects[s]).join(", ") : t.demand.none) },
  ];
  const horeca = [
    { id: "current", label: t.overview.current, role: "main" as const, points: horecaMonthly.current.map((value, i) => ({ t: Date.UTC(2026, i, 1), value })) },
    { id: "previous", label: t.overview.previous, role: "compare" as const, points: horecaMonthly.previous.map((value, i) => ({ t: Date.UTC(2026, i, 1), value })) },
  ];
  const openId = drill.open?.startsWith("q:") ? drill.open.slice(2) : null;
  const open = openId ? queries.find((q) => q.id === openId) ?? null : null;
  const noGeo = shown.filter((q) => !q.geo).reduce((s, q) => s + vol(q), 0);
  return (
    <>
      {/* the composition of «Рыночный спрос» (PRODUCT EXCELLENCE, 6f): the claim beside its evidence (the trend and the season) → where
          and in which language the demand is → the core of queries as the detail */}
      <div className="cd-intel-claim">
        <Panel title={t.demand.highlight} className="cd-intel__highlight">
          <Kind trust="estimate" source="keywordPlanner" />
          <p className="cd-intel__lead">{t.demand.highlightLead}</p>
          {key.length ? (
            <>
              <p className="cd-intel-claim__label">{t.demand.keyQueries}</p>
              <ol className="cd-intel-keys">
                {key.map((q) => (
                  <li key={q.id}>
                    <button type="button" onClick={() => drill.show(`q:${q.id}`)}>
                      <span className="cd-intel-keys__text">{q.text}<small>{t.langs[q.lang]}</small></span>
                      <span className="cd-intel-keys__vol">{n.number(vol(q))}</span>
                      <Growth pct={q.growthPct} shown={n.pct(Math.abs(q.growthPct))} />
                    </button>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </Panel>
        <TimeSeriesChart title={t.demand.horeca} subtitle={<Kind trust="estimate" source="trends">{t.demand.horecaSub}</Kind>} series={horeca} bucket="month" format={(v) => n.number(v)} />
      </div>
      <div className="cd-intel-where">
        {segLang.length ? (
          <StructureBars title={t.demand.segLang} subtitle={<Kind trust="estimate">{t.demand.segLangSub}</Kind>} segments={LANGS.map((l) => ({ id: l, label: t.langs[l] }))}
            rows={segLang} format={(v) => n.number(v)} />
        ) : <EmptyState icon="search" title={t.demand.segLang} text={t.demand.empty} />}
        <div className="cd-intel-where__geo">
          <BarList title={t.demand.byGeo} subtitle={<Kind trust="estimate" />} rows={sumBy(GEOS, (q) => q.geo, (k) => t.geos[k])} format={(v) => n.number(v)} />
          {noGeo ? <p className="cd-muted cd-intel-where__note">{t.demand.noGeoNote(n.number(noGeo))}</p> : null}
        </div>
      </div>
      <Panel title={t.demand.core} count={shown.length}>
        <p className="cd-muted cd-intel__lead"><Kind trust="estimate" source="keywordPlanner">{t.demand.coreSub}</Kind></p>
        {shown.length ? <DataTable caption={t.demand.core} columns={columns} rows={shown} rowKey={(q) => q.id} onOpen={(q) => drill.show(`q:${q.id}`)} defaultSort={{ key: "volume", dir: "desc" }} limit={10} />
          : <EmptyState icon="search" title={t.demand.empty} />}
      </Panel>
      {open ? (
        <DrillPanel title={open.text} kicker={t.demand.core} count={1} onClose={drill.hide}>
          <dl className="cd-intel__facts">
            <div><dt>{t.demand.col.lang}</dt><dd>{t.langs[open.lang]}</dd></div>
            <div><dt>{t.demand.col.volume}</dt><dd>{n.number(vol(open))} <TrustTag kind={open.trust} /></dd></div>
            <div><dt>{t.demand.col.growth}</dt><dd>{open.growthPct > 0 ? "+" : ""}{n.pct(open.growthPct)} <TrustTag kind="estimate" /></dd></div>
            <div><dt>{t.demand.col.season}</dt><dd>{t.seasons[open.season]}</dd></div>
            <div><dt>{t.filters.geo}</dt><dd>{open.geo ? t.geos[open.geo] : t.demand.noGeo}</dd></div>
            <div><dt>{t.demand.col.segment}</dt><dd>{t.segments[open.segment]}</dd></div>
            <div><dt>{t.demand.col.intent}</dt><dd>{t.intents[open.intent]}</dd></div>
            <div><dt>{t.demand.col.potential}</dt><dd>{t.potential[open.potential]} <TrustTag kind="hypothesis" /></dd></div>
            <div><dt>{t.demand.col.fits}</dt><dd>{open.fits.length ? open.fits.map((s) => t.objects[s]).join(", ") : t.demand.none}</dd></div>
          </dl>
        </DrillPanel>
      ) : null}
    </>
  );
}

/* ── Конкуренты ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function CompetitorsTab({ filters }: { filters: Filters }) {
  const t = useIntelText();
  const n = useKitNumbers();
  const drill = useIntelDrill();
  const shown = competitors.filter((c) => (!filters.geo || c.geo === filters.geo) && (!filters.segment || c.segment === filters.segment));
  const name = (c: Competitor) => t.competitors.name(c, t.geos[c.geo]);
  const range = (a: number, b: number) => `${n.number(a)}–${n.number(b)}`;
  const columns: DataColumn<Competitor>[] = [
    { key: "name", label: t.competitors.col.name, primary: true, render: name, sortValue: (c) => c.letter },
    { key: "segment", label: t.competitors.col.segment, render: (c) => t.segments[c.segment], wideOnly: true },
    { key: "offers", label: t.competitors.col.offers, num: true, render: (c) => n.number(c.offers), sortValue: (c) => c.offers },
    { key: "area", label: t.competitors.col.area, num: true, render: (c) => range(c.areaFrom, c.areaTo), sortValue: (c) => c.areaTo },
    { key: "rate", label: t.competitors.col.rate, num: true, render: (c) => range(c.rateFrom, c.rateTo), sortValue: (c) => c.rateTo },
    { key: "terms", label: t.competitors.col.terms, render: (c) => t.competitors.terms[c.terms], wideOnly: true },
    { key: "visibility", label: t.competitors.col.visibility, num: true, render: (c) => n.pct(c.visibility), sortValue: (c) => c.visibility },
    { key: "site", label: t.competitors.col.site, num: true, render: (c) => `${n.number(c.siteScore)} / 100`, sortValue: (c) => c.siteScore, wideOnly: true },
    { key: "positioning", label: t.competitors.col.positioning, render: (c) => t.competitors.positioning[c.positioning] },
  ];
  const openId = drill.open?.startsWith("c:") ? drill.open.slice(2) : null;
  const open = openId ? competitors.find((c) => c.id === openId) ?? null : null;
  const visibilityRows: BarRow[] = [
    { id: "megaparc", label: "MEGAPARC", value: megaparcVisibility, tone: "self" },
    ...shown.map((c): BarRow => ({ id: c.id, label: name(c), value: c.visibility, onOpen: () => drill.show(`c:${c.id}`) })),
  ];
  return (
    <>
      {/* the composition of «Конкуренты» (PRODUCT EXCELLENCE, 6f · RM audit §2.21): where MEGAPARC stands — the visibility with MEGAPARC
          as the subject (#222, bold — never red, red read as «плохо») beside the rate ranges (min–max, never the upper bound alone) → MEGAPARC
          against the market in two columns → the offers as the detail */}
      <div className="cd-intel-pos">
        <BarList title={t.competitors.visibility} subtitle={<Kind trust="estimate" source="searchConsole">{t.competitors.visibilitySub}</Kind>} format={(v) => n.pct(v)} rows={visibilityRows} />
        {shown.length ? (
          <RangeBars title={t.competitors.rates} subtitle={<Kind trust="estimate">{t.competitors.ratesSub}</Kind>} format={(v) => n.number(v)} sort="to"
            rows={shown.map((c) => ({ id: c.id, label: name(c), from: c.rateFrom, to: c.rateTo, onOpen: () => drill.show(`c:${c.id}`) }))} />
        ) : <EmptyState icon="building" title={t.competitors.rates} text={t.noData} />}
      </div>
      <Panel title={t.competitors.versus} className="cd-intel-vs">
        <Kind trust="hypothesis" />
        <div className="cd-intel-vs__cols">
          <section aria-labelledby="cd-intel-vs-plus">
            <h3 id="cd-intel-vs-plus"><span aria-hidden="true">+</span>{t.competitors.strengths}</h3>
            <ul>{t.competitors.strengthList.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
          <section aria-labelledby="cd-intel-vs-minus">
            <h3 id="cd-intel-vs-minus"><span aria-hidden="true">−</span>{t.competitors.weaknesses}</h3>
            <ul>{t.competitors.weaknessList.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
        </div>
      </Panel>
      <Panel title={t.competitors.title} count={shown.length}>
        <p className="cd-muted cd-intel__lead"><Kind trust="estimate" source="competitorSites">{t.competitors.lead}</Kind></p>
        {shown.length ? <DataTable caption={t.competitors.title} columns={columns} rows={shown} rowKey={(c) => c.id} onOpen={(c) => drill.show(`c:${c.id}`)} defaultSort={{ key: "visibility", dir: "desc" }} />
          : <EmptyState icon="building" title={t.noData} />}
      </Panel>
      {open ? (
        <DrillPanel title={name(open)} kicker={t.competitors.title} count={open.offers} onClose={drill.hide}>
          <dl className="cd-intel__facts">
            <div><dt>{t.competitors.col.segment}</dt><dd>{t.segments[open.segment]}</dd></div>
            <div><dt>{t.competitors.panelArea}</dt><dd>{range(open.areaFrom, open.areaTo)} м² <TrustTag kind="estimate" /></dd></div>
            <div><dt>{t.competitors.panelRate}</dt><dd>{range(open.rateFrom, open.rateTo)} €/м² <TrustTag kind="estimate" /></dd></div>
            <div><dt>{t.competitors.panelTerms}</dt><dd>{t.competitors.terms[open.terms]} <TrustTag kind="estimate" /></dd></div>
            <div><dt>{t.competitors.panelVisibility}</dt><dd>{n.pct(open.visibility)} <TrustTag kind="estimate" /></dd></div>
            <div><dt>{t.competitors.panelSite}</dt><dd>{n.number(open.siteScore)} / 100 <TrustTag kind="hypothesis" /></dd></div>
            <div><dt>{t.competitors.col.positioning}</dt><dd>{t.competitors.positioning[open.positioning]} <TrustTag kind="hypothesis" /></dd></div>
          </dl>
        </DrillPanel>
      ) : null}
    </>
  );
}

/* ── SEO и AI Search ────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function SeoTab({ filters }: { filters: Filters }) {
  const t = useIntelText();
  const n = useKitNumbers();
  const scale = periodScale(filters.period);
  const object = filters.object;
  const shownPages = object ? pages.filter((p) => p.path.includes(object)) : pages;
  // the problems by importance, then by pages; the importance as a mark + word (RM audit §2.22: «важность-иконка · проблема · страниц, по
  // убыванию») — one list that reads the same at every width
  const issueList = [...issues].sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.pages - a.pages);
  // the state of the tab's sources once, at the top — never a pair of pills on every card (RM audit §2.22)
  const sourceState = (key: SourceKey) => sources.find((s) => s.key === key)?.state ?? null;
  const vital = (id: "lcp" | "inp" | "cls", pct: number) => ({ key: id, label: t.seo.vital[id], value: n.number(pct), unit: "%", raw: pct, note: pct >= 75 ? t.seo.good : t.seo.below });
  const pageColumns: DataColumn<PageRow>[] = [
    { key: "path", label: t.seo.col.path, primary: true, render: (p) => p.path, sortValue: (p) => p.path },
    { key: "impressions", label: t.seo.col.impressions, num: true, render: (p) => n.number(Math.round(p.impressions * scale)), sortValue: (p) => p.impressions },
    { key: "clicks", label: t.seo.col.clicks, num: true, render: (p) => n.number(Math.round(p.clicks * scale)), sortValue: (p) => p.clicks },
    { key: "ctr", label: t.seo.col.ctr, num: true, render: (p) => n.pct(Math.round((p.clicks / p.impressions) * 1000) / 10), sortValue: (p) => p.clicks / p.impressions, wideOnly: true },
    { key: "position", label: t.seo.col.position, num: true, render: (p) => n.number(p.position), sortValue: (p) => p.position },
    { key: "enquiries", label: t.seo.col.enquiries, num: true, render: (p) => n.number(Math.round(p.enquiries * scale)), sortValue: (p) => p.enquiries },
  ];
  return (
    <>
      {/* the composition of «SEO и AI Search» (PRODUCT EXCELLENCE, 6f · RM audit §2.22): the sources' state once → the index as one strip →
          what to fix beside the field speed → which pages bring the visits → the two open questions (markup · AI search) side by side */}
      <p className="cd-intel-src">
        <span className="cd-intel-src__label">{t.seo.sourcesLine}</span>
        {(["searchConsole", "pageSpeed"] as const).map((key) => {
          const state = sourceState(key);
          return <span key={key} className="cd-intel-src__item">{t.sources.names[key]}{state ? <SourceStateTag state={state} /> : null}</span>;
        })}
      </p>
      {/* NEXT LEVEL (6f): the index as one coverage block — indexed of discovered at figure size with its bar, the excluded and the errors as
          quiet rows beside it — instead of four equal figures; the same four values */}
      <section className="cd-intel-cover" aria-label={t.seo.indexing}>
        <div className="cd-intel-cover__main">
          <p className="cd-intel-cover__label">{t.seo.coverage}</p>
          <p className="cd-intel-cover__figure"><b>{n.number(indexing.indexed)}</b><span>{t.seo.ofDiscovered(n.number(indexing.discovered))}</span></p>
          {indexing.discovered > 0 ? (
            <span className="cd-intel-cover__bar" role="img" aria-label={`${t.seo.indexed}: ${n.number(indexing.indexed)} / ${n.number(indexing.discovered)}`}>
              <i style={{ width: `${Math.min(100, (indexing.indexed / indexing.discovered) * 100)}%` }} />
            </span>
          ) : null}
        </div>
        <dl className="cd-intel-cover__rest">
          <div><dt>{t.seo.excluded}</dt><dd>{n.number(indexing.excluded)}</dd></div>
          <div className={indexing.errors ? "is-error" : undefined}><dt>{t.seo.errors}</dt><dd>{n.number(indexing.errors)}</dd>{indexing.errors ? <span>{t.seo.errorsNote}</span> : null}</div>
        </dl>
      </section>
      <div className="cd-intel-pos">
        <Panel title={t.seo.issues} count={issues.length}>
          <ol className="cd-intel-issues">
            {issueList.map((i) => (
              <li key={i.id}>
                <span className={`cd-intel-sev is-${i.severity}`}><i aria-hidden="true" />{t.seo.severity[i.severity]}</span>
                <span className="cd-intel-issues__name">{t.seo.issue[i.kind]}</span>
                <span className="cd-intel-issues__pages">{t.seo.pagesOf(i.pages, n.number(i.pages))}</span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title={t.seo.vitals} className="cd-intel-vitals">
          <p className="cd-muted cd-intel__lead">{t.seo.vitalsSub}</p>
          <KpiStrip label={t.seo.vitals} items={[vital("lcp", vitals.lcpGoodPct), vital("inp", vitals.inpGoodPct), vital("cls", vitals.clsGoodPct)]} />
          <p className="cd-muted cd-intel-src__after">{t.seo.speedNote}</p>
        </Panel>
      </div>
      <Panel title={t.seo.pages} count={shownPages.length}>
        <p className="cd-muted cd-intel__lead">{t.seo.pagesSub}</p>
        <DataTable caption={t.seo.pages} columns={pageColumns} rows={shownPages} rowKey={(p) => p.id} defaultSort={{ key: "impressions", dir: "desc" }} />
      </Panel>
      <div className="cd-intel__pair">
        <Panel title={t.seo.meta}>
          <p className="cd-intel__lead">{t.seo.metaLead}</p>
        </Panel>
        <Panel title={t.seo.ai}>
          <EmptyState icon="eye" title={t.seo.aiTitle} text={t.seo.aiText} />
        </Panel>
      </div>
    </>
  );
}

/* ── Источники данных ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
const STATE_ORDER = ["working", "manual", "prepared", "unchecked", "off"] as const;

function SourcesTab() {
  const t = useIntelText();
  const n = useKitNumbers();
  const drill = useIntelDrill();
  const date = (iso: string | null) => (iso ? iso.split("-").reverse().join(".") : "—");
  const columns: DataColumn<Source>[] = [
    { key: "name", label: t.sources.col.name, primary: true, render: (s) => t.sources.names[s.key], sortValue: (s) => t.sources.names[s.key] },
    { key: "purpose", label: t.sources.col.purpose, render: (s) => t.sources.purpose[s.key], wideOnly: true },
    { key: "state", label: t.sources.col.state, render: (s) => <SourceStateTag state={s.state} />, sortValue: (s) => STATE_ORDER.indexOf(s.state) },
    { key: "mode", label: t.sources.col.mode, render: (s) => (s.auto ? t.sources.auto : t.sources.manual) },
    { key: "updated", label: t.sources.col.updated, num: true, render: (s) => date(s.updated), sortValue: (s) => s.updated },
    { key: "period", label: t.sources.col.period, num: true, render: (s) => date(s.period), sortValue: (s) => s.period, wideOnly: true },
    { key: "completeness", label: t.sources.col.completeness, num: true, render: (s) => (s.completenessPct === null ? "—" : <Volume value={s.completenessPct} top={100} shown={n.pct(s.completenessPct)} />), sortValue: (s) => s.completenessPct },
  ];
  // the composition of «Источники данных» (PRODUCT EXCELLENCE, 6f · RM audit §2.25): how many sources stand in each state — one strip —
  // then the register, the working ones first, the completeness with a quiet 56 px bar
  const w = useIntelCommonText();
  const counts = STATE_ORDER.map((state) => ({ state, count: sources.filter((s) => s.state === state).length })).filter((c) => c.count > 0);
  const openKey = drill.open?.startsWith("s:") ? drill.open.slice(2) : null;
  const open = openKey ? sources.find((s) => s.key === openKey) ?? null : null;
  return (
    <>
      {/* NEXT LEVEL (6f): the readiness of the sources as ONE bar of all of them split by state (working teal · manual slate · awaiting access
          ochre · unchecked / not connected silver) with the counts in its legend — one glance instead of five equal tiles; the same counts */}
      <section className="cd-intel-ready" aria-label={t.sources.summary}>
        <p className="cd-intel-ready__title">{t.sources.summary}<b>{n.number(sources.length)}</b></p>
        <div className="cd-intel-ready__bar" role="img" aria-label={counts.map((c) => `${w.state[c.state]}: ${n.number(c.count)}`).join(", ")}>
          {counts.map((c) => <i key={c.state} className={`is-${c.state}`} style={{ flexGrow: c.count }} title={`${w.state[c.state]}: ${n.number(c.count)}`} />)}
        </div>
        <ul className="cd-intel-ready__keys">
          {counts.map((c) => <li key={c.state}><i className={`is-${c.state}`} aria-hidden="true" /><span>{w.state[c.state]}</span><b>{n.number(c.count)}</b></li>)}
        </ul>
      </section>
      <Panel title={t.sources.title} count={sources.length}>
        <p className="cd-muted cd-intel__lead">{t.sources.lead}</p>
        <DataTable caption={t.sources.title} columns={columns} rows={sources} rowKey={(s) => s.key} onOpen={(s) => drill.show(`s:${s.key}`)} defaultSort={{ key: "state", dir: "asc" }} />
      </Panel>
      {open ? (
        <DrillPanel title={t.sources.names[open.key]} kicker={t.sources.title} count={1} onClose={drill.hide}
          full={open.link ? { link: open.link, section: t.sources.openSection, from: t.sources.title } : undefined}>
          <dl className="cd-intel__facts">
            <div><dt>{t.sources.col.state}</dt><dd><SourceStateTag state={open.state} /></dd></div>
            <div><dt>{t.sources.col.purpose}</dt><dd>{t.sources.purpose[open.key]}</dd></div>
            <div><dt>{t.sources.col.mode}</dt><dd>{open.auto ? t.sources.auto : t.sources.manual}</dd></div>
            <div><dt>{t.sources.col.updated}</dt><dd>{date(open.updated)}</dd></div>
            <div><dt>{t.sources.col.period}</dt><dd>{date(open.period)}</dd></div>
            <div><dt>{t.sources.col.completeness}</dt><dd>{open.completenessPct === null ? "—" : n.pct(open.completenessPct)}</dd></div>
            <div><dt>{t.sources.col.limits}</dt><dd>{t.sources.limits[open.key]}</dd></div>
          </dl>
        </DrillPanel>
      ) : null}
    </>
  );
}
