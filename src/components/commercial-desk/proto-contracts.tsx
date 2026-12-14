"use client";

import { useEffect, useMemo, useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { KpiStrip, useKitNumbers, type KpiStripItem } from "@/components/commercial-desk/cards-v2";
import { DrillList, DrillPanel, type DrillItem } from "@/components/commercial-desk/drill";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, PrototypeMark, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { marketingDemo } from "@/components/commercial-desk/marketing-demo";
import { contractedRent } from "@/components/commercial-desk/demo-metrics";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { LaneChip, OpportunityDrawer } from "@/components/commercial-desk/opportunities";
import { useContractsText } from "@/components/commercial-desk/proto-contracts-text";
import { NO_FUNNEL_FILTERS, filterRows, funnelRows, sourceKey, type FunnelHistory, type FunnelView } from "@/components/commercial-desk/funnel";
import { funnel, type FunnelOutcome } from "@/components/commercial-desk/funnel-adapter";
import { saidWords, useFunnelText } from "@/components/commercial-desk/funnel-text";
import { PageHead, Panel } from "@/components/commercial-desk/ui";
import { serverMode } from "@/components/visit-planner/remote";
import { setAddress } from "@/components/visit-planner/use-store";
import type { Finance } from "@/components/commercial-desk/lost-deals";
import { toZoned } from "@/lib/visits/engine";
import { ACQUISITION_LABEL, ACQUISITION_LETTER, sourceAcquisition, sourceLabel } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — «ДОГОВОРЫ» (prototype; RM 10.12.2026, group КОММЕРЧЕСКОЕ РАЗВИТИЕ). A view over the commercial opportunities closed
 * «won» — no new field and no second record: the signing date is the opportunity's closedAt, the term and the monthly rent are its
 * finance (offeredMonthly · currency · VAT · termMonths), the 12-month contract sum is the marketing record's contract_rent_12m of the
 * same opportunity (shown only with the right fin.read), the object, the unit, the owner and the source are the opportunity's, the
 * acquisition method A–D is read from the ONE source dictionary (src/lib/visits/sources.ts).
 *
 * The counting rules are those of «Главная» and of the commercial analytics (commercial-analytics.ts → leases): an opportunity
 * «won» whose closedAt falls in the period, a client excluded from the reports never counted — so the number here is the number of the
 * dashboard, the funnel and the marketing. Money is shown per currency and never added across currencies.
 *
 * Lease start / end and the contract number are not kept by the record: the drill-down says so («поле не ведётся — решение OWNER»).
 * Demonstration only (prototypes.tsx → the production edition aliases it to a stub); the full work is 0b's opportunity card.
 */

const DAY = 86_400_000;
const PERIODS = ["all", "7", "30", "90", "365"] as const;
type Period = (typeof PERIODS)[number];
const SORT_KEYS = ["client", "signed", "term", "monthly", "year"] as const;
/** NEXT LEVEL 11.12: the contracts as documents (by the month of signing) or as the table — the same rows, the same drill-downs */
const VIEWS = ["docs", "table"] as const;
const SORTS = ["none", ...SORT_KEYS.flatMap((key) => [`${key}-asc`, `${key}-desc`] as const)] as const;

type Money = { minor: number; currency: string };
type Row = {
  view: FunnelView;
  title: string;
  finance: Finance | null;
  monthly: Money | null;
  vat: string | null;
  term: number | null;
  year: Money | null;
};

const excluded = (record: object) => (record as { excludedFromReports?: boolean }).excludedFromReports === true;
const placeOf = (view: Pick<FunnelView, "propertyId" | "unit">) => `${propertyName(view.propertyId)}${view.unit ? ` · ${view.unit}` : ""}`;

/** one sum per currency, in the order the currencies first appear — never one total across currencies */
function perCurrency(list: (Money | null)[]): Money[] {
  const sums = new Map<string, number>();
  for (const item of list) if (item) sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.minor);
  return [...sums].map(([currency, minor]) => ({ currency, minor }));
}

export function ContractsPrototype({ ctx }: { ctx: Ctx }) {
  const c = useContractsText();
  const k = useKitNumbers();
  const fmt = useFmt();
  const lang = useDeskLang();
  const { state } = ctx;
  const finRead = ctx.may("fin.read");
  const [period, setPeriod] = useQueryParam<Period>("days", PERIODS, "all");
  const [sortKey, setSortKey] = useQueryParam("sort", SORTS, "none");
  const [view, setView] = useQueryParam("view", VIEWS, "docs");
  const object = useQueryValue("object") ?? "", staff = useQueryValue("staff") ?? "", source = useQueryValue("source") ?? "";
  const drill = useQueryValue("drill") ?? "";
  const [dealId, setDealId] = useState<string | null>(null);

  const minute = Math.floor(ctx.now / 60_000);
  const all = useMemo<Row[]>(() => {
    const clients = new Map(state.clients.map((client) => [client.id, client]));
    const records = new Map((state.opportunities ?? []).map((item) => [item.id, item]));
    // the marketing record of the same opportunity: its contract sum for the first 12 months (the demonstration's own record)
    const figures = new Map((marketingDemo(ctx.now)?.finance?.deals ?? []).map((deal) => [deal.opportunityId, deal.figures.contract_rent_12m]));
    return funnelRows(state, ctx.now)
      .filter((view) => view.outcome === "won" && view.closedAt !== null && !excluded(clients.get(view.clientId) ?? {}))
      .map((view): Row => {
        const finance = records.get(view.id)?.finance ?? null;
        const year = figures.get(view.id);
        return {
          view,
          title: view.company || view.person || "—",
          finance,
          monthly: view.potential,
          vat: finance?.vat ?? null,
          term: finance?.termMonths ?? null,
          year: year ? { minor: year.amountMinor, currency: year.currency } : null,
        };
      });
    // counted again when the record changes and once a minute
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, minute]);

  const from = period === "all" ? null : ctx.now - Number(period) * DAY;
  const inPeriod = all.filter((row) => from === null || (row.view.closedAt as number) >= from);
  const shown = filterRows(inPeriod.map((row) => row.view), { ...NO_FUNNEL_FILTERS, object, owner: staff, source }).map((view) => inPeriod.find((row) => row.view.id === view.id) as Row);
  const filtered = Boolean(object || staff || source);
  const reset = () => setAddress({ query: { object: null, staff: null, source: null } });
  const set = (key: "object" | "staff" | "source") => (value: string) => setAddress({ query: { [key]: value || null } });

  // ONE CONCEPT — ONE NUMBER (RM 11.12): the contracted rent is the shared rule of demo-metrics.ts contractedRent — the same function as the
  // intel «Обзор» (won, closed in the period, per currency, excluded clients out; one object when filtered). The employee / source slice is not
  // in that function: then the same rule over the rows shown (they are exactly its rows of the slice)
  const currencies = staff || source ? perCurrency(shown.map((row) => row.monthly)) : contractedRent(state, ctx.now, from ?? 0, object || null);
  const years = perCurrency(shown.map((row) => row.year));
  const owners = [...new Set(inPeriod.map((row) => row.view.ownerId).filter((id): id is string => Boolean(id)))];
  const sources = [...new Set(inPeriod.map((row) => sourceKey(row.view.source)))];
  const objects = [...new Set([...Object.keys(propertyLabel), ...inPeriod.map((row) => row.view.propertyId)])];

  const signed = (ms: number | null) => (ms === null ? "—" : fmt.dayNumeric(toZoned(ms, state.config.timezone).date));
  const money = (sum: Money | null) => (sum ? k.money(sum.minor, sum.currency) : null);
  const acquisition = (raw: string) => {
    const acq = sourceAcquisition(raw);
    return acq ? `${ACQUISITION_LETTER[acq]} · ${ACQUISITION_LABEL[acq][lang === "ru" ? "ru" : "ro"]}` : "—";
  };

  const columns: DataColumn<Row>[] = [
    {
      key: "client", label: c.cols.client, primary: true, sortValue: (row) => row.title,
      render: (row) => <><b className="cd-cx-one" title={row.title}>{row.title}</b>{row.view.company && row.view.person ? <span className="cd-cx-sub">{row.view.person}</span> : null}</>,
    },
    { key: "place", label: c.cols.place, sortValue: (row) => placeOf(row.view), render: (row) => <span className="cd-cx-one" title={placeOf(row.view)}>{placeOf(row.view)}</span> },
    { key: "signed", label: c.cols.signedTerm, sortValue: (row) => row.view.closedAt, render: (row) => <><span className="cd-mono">{signed(row.view.closedAt)}</span><span className={row.term ? "cd-cx-sub" : "cd-cx-sub cd-ct-none"}>{row.term ? c.months(fmt.number(row.term)) : c.notSet}</span></> },
    {
      key: "monthly", label: c.cols.monthly, num: true, sortValue: (row) => (row.monthly && currencies.length === 1 ? row.monthly.minor : null),
      // the VAT basis is its own quiet tag under the amount — never read as part of the figure (audit 11.12 §2.14)
      render: (row) => (row.monthly ? <><b className="cd-mono">{money(row.monthly)}</b>{row.vat ? <span className="cd-ct-vat">{c.vat[row.vat] ?? row.vat}</span> : null}</> : <span className="cd-ct-none">{c.notSet}</span>),
    },
    ...(finRead ? [{
      key: "year", label: c.cols.year, num: true, wideOnly: true, sortValue: (row: Row) => (row.year && years.length === 1 ? row.year.minor : null),
      render: (row: Row) => (row.year ? <span className="cd-mono">{money(row.year)}</span> : <span className="cd-ct-none">{c.notRecorded}</span>),
    }] : []),
    // the employee and, under the name, where the tenant came from: one column, both facts in view at 1440
    { key: "owner", label: c.cols.ownerSource, wideOnly: true, render: (row) => <><span className="cd-cx-one is-short" title={fmt.staffName(state, row.view.ownerId)}>{fmt.staffName(state, row.view.ownerId)}</span><span className="cd-cx-sub" title={`${sourceLabel(row.view.source, lang)} · ${acquisition(row.view.source)}`}>{sourceLabel(row.view.source, lang)} · {acquisition(row.view.source)}</span></> },
  ];
  const sort: DataSort | null = sortKey === "none" ? { key: "signed", dir: "desc" } : { key: sortKey.slice(0, sortKey.lastIndexOf("-")), dir: sortKey.endsWith("-asc") ? "asc" : "desc" };

  // the drill-downs: a figure (all · one currency) → the contracts behind it; a row → the contract and its opportunity's history
  const showDrill = (id: string) => setAddress({ query: { drill: id }, push: true });
  const hideDrill = () => setAddress({ query: { drill: null } });
  const listItem = (row: Row): DrillItem => ({
    id: row.view.id,
    title: row.title,
    meta: `${placeOf(row.view)} · ${signed(row.view.closedAt)}`,
    amount: money(row.monthly) ?? undefined,
    owner: fmt.staffName(state, row.view.ownerId),
    onOpen: () => showDrill(`contract-${row.view.id}`),
  });
  const listOf = drill === "contracts-all" ? shown : drill.startsWith("contracts-") ? shown.filter((row) => row.monthly?.currency === drill.slice("contracts-".length)) : null;
  const picked = drill.startsWith("contract-") ? all.find((row) => `contract-${row.view.id}` === drill) ?? null : null;
  const deal = dealId ? all.find((row) => row.view.id === dealId)?.view ?? null : null;
  const openDeal = (id: string) => { hideDrill(); setDealId(id); };

  return (
    <>
      <PageHead eyebrow={c.eyebrow} title={c.title} lead={c.lead} />
      <PrototypeMark variant="band" />
      {/* kit A1: one strip — the count (a fact), the monthly rent per currency (kind «по договору»: ■) */}
      <KpiStrip label={c.kpi.label} items={[
        { key: "count", label: c.kpi.count, value: k.number(shown.length), raw: shown.length, note: c.kpiNote.count, onOpen: () => showDrill("contracts-all") },
        ...currencies.map((sum): KpiStripItem => {
          const count = shown.filter((row) => row.monthly?.currency === sum.currency).length;
          const year = finRead ? years.find((item) => item.currency === sum.currency) : undefined;
          // the currency once — as the unit of the figure (never «3 671,25 EUR» under «· EUR»); the VAT basis of the sum in the note: one
          // basis named, a mix said as a mix (the sum is the record's, never re-based here)
          const bases = [...new Set(shown.filter((row) => row.monthly?.currency === sum.currency).map((row) => row.vat ?? ""))];
          const basis = bases.length > 1 ? c.kpiNote.vatMixed : bases[0] ? c.vat[bases[0]] ?? bases[0] : c.kpiNote.vatNone;
          const text = k.money(sum.minor, sum.currency);
          const tail = `\u00a0${sum.currency}`;
          return {
            key: sum.currency, label: c.kpi.monthly, value: text.endsWith(tail) ? text.slice(0, -tail.length) : text, unit: sum.currency, raw: sum.minor, kind: "contract",
            note: [basis, c.kpiNote.monthly(k.number(count)), year ? c.kpiNote.year(k.money(year.minor, year.currency)) : null].filter(Boolean).join(" · "),
            onOpen: () => showDrill(`contracts-${sum.currency}`),
          };
        }),
      ]} />
      <div className="cd-toolbar" role="group" aria-label={c.filters.label}>
        <label className="cd-ld-filter"><span>{c.filters.period}</span>
          <select className="cd-select cd-select--sm" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
            {PERIODS.map((key) => <option key={key} value={key}>{c.periods[key]}</option>)}
          </select>
        </label>
        <label className="cd-ld-filter"><span>{c.filters.object}</span>
          <select className="cd-select cd-select--sm" value={object} onChange={(event) => set("object")(event.target.value)}>
            <option value="">{c.filters.any}</option>
            {objects.map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}
          </select>
        </label>
        <label className="cd-ld-filter"><span>{c.filters.staff}</span>
          <select className="cd-select cd-select--sm" value={staff} onChange={(event) => set("staff")(event.target.value)}>
            <option value="">{c.filters.any}</option>
            {[...new Set([...owners, staff].filter(Boolean))].map((id) => <option key={id} value={id}>{fmt.staffName(state, id)}</option>)}
          </select>
        </label>
        <label className="cd-ld-filter"><span>{c.filters.source}</span>
          <select className="cd-select cd-select--sm" value={source} onChange={(event) => set("source")(event.target.value)}>
            <option value="">{c.filters.any}</option>
            {[...new Set([...sources, source].filter(Boolean))].map((code) => <option key={code} value={code}>{sourceLabel(code, lang)}</option>)}
          </select>
        </label>
        {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={reset}>{c.filters.reset}</button> : null}
      </div>
      <div className="cd-ct-bar">
        <p className="cd-muted" role="status">{filtered ? `${c.shown(shown.length, inPeriod.length)} · ` : ""}{c.demo}</p>
        <div className="cd-segment" role="group" aria-label={c.views.label}>
          <button type="button" className="cd-segment__item" aria-pressed={view === "docs"} onClick={() => setView("docs")}><Icon name="note" size={15} />{c.views.docs}</button>
          <button type="button" className="cd-segment__item" aria-pressed={view === "table"} onClick={() => setView("table")}><Icon name="menu" size={15} />{c.views.table}</button>
        </div>
      </div>
      {view === "docs" && shown.length ? (
        <ContractSheets ctx={ctx} rows={shown} finRead={finRead} money={money} acquisition={acquisition} onOpen={(id) => showDrill(`contract-${id}`)} />
      ) : <Panel title={c.panel} count={shown.length} className="cd-panelbox--table">
        <DataTable<Row> caption={c.panel} columns={columns} rows={shown} rowKey={(row) => row.view.id} onOpen={(row) => showDrill(`contract-${row.view.id}`)}
          sort={sort} onSort={(next) => setSortKey(`${next.key}-${next.dir}` as (typeof SORTS)[number])}
          empty={<EmptyState icon="note" title={filtered ? c.empty : c.none} action={filtered ? <button type="button" className="cd-btn is-secondary is-sm" onClick={reset}>{c.filters.reset}</button> : undefined} />} />
      </Panel>}
      {listOf ? (
        <DrillPanel title={drill === "contracts-all" ? c.drill.allTitle : c.drill.currencyTitle(drill.slice("contracts-".length))} kicker={c.periods[period]} count={listOf.length} onClose={hideDrill}>
          <DrillList label={c.drill.list} items={listOf.map(listItem)} />
        </DrillPanel>
      ) : null}
      {picked ? <ContractDrill ctx={ctx} row={picked} finRead={finRead} signed={signed} money={money} acquisition={acquisition} onClose={hideDrill} onOpenDeal={openDeal} /> : null}
      {deal ? <OpportunityDrawer key={deal.id} ctx={ctx} view={deal} onClose={() => setDealId(null)} /> : null}
    </>
  );
}

/** the signed contracts as documents: grouped by the month of signing (the newest first), each a sheet — the date, the tenant, the place,
 *  the term, the monthly rent with its VAT basis, the 12-month sum (fin.read only), who leads it and where the tenant came from */
function ContractSheets({ ctx, rows, finRead, money, acquisition, onOpen }: {
  ctx: Ctx; rows: Row[]; finRead: boolean; money: (sum: Money | null) => string | null; acquisition: (raw: string) => string; onOpen: (id: string) => void;
}) {
  const c = useContractsText();
  const fmt = useFmt();
  const lang = useDeskLang();
  const zone = ctx.state.config.timezone;
  const locale = lang === "ru" ? "ru-RU" : "ro-RO";
  const sorted = [...rows].sort((x, y) => (y.view.closedAt ?? 0) - (x.view.closedAt ?? 0));
  const months = new Map<string, Row[]>();
  for (const row of sorted) { const key = toZoned(row.view.closedAt as number, zone).date.slice(0, 7); months.set(key, [...(months.get(key) ?? []), row]); }
  const monthName = (key: string) => {
    const text = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1)).replace(/\s*г\.$/, "");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };
  const dayOf = (ms: number) => toZoned(ms, zone).date.slice(8, 10);
  const monShort = (ms: number) => new Intl.DateTimeFormat(locale, { month: "short", timeZone: zone }).format(ms).replace(/\.$/, "");
  return (
    <div className="cd-ct-docs">
      {[...months].map(([key, list]) => (
        <section key={key} className="cd-ct-month" aria-label={monthName(key)}>
          <h2 className="cd-ct-month__title">{monthName(key)} <span>{c.doc.count(fmt.number(list.length))}</span></h2>
          <ul className="cd-ct-sheets">
            {list.map((row) => (
              <li key={row.view.id}>
                <button type="button" className="cd-ct-sheet" onClick={() => onOpen(row.view.id)} aria-label={`${row.title} · ${c.doc.open}`}>
                  <span className="cd-ct-sheet__date" aria-label={`${c.doc.signed} ${fmt.dayNumeric(toZoned(row.view.closedAt as number, zone).date)}`}>
                    <b>{dayOf(row.view.closedAt as number)}</b><small>{monShort(row.view.closedAt as number)}</small>
                  </span>
                  <span className="cd-ct-sheet__main">
                    <b className="cd-ct-sheet__client">{row.title}</b>
                    <span className="cd-ct-sheet__place">{placeOf(row.view)}{row.view.company && row.view.person ? ` · ${row.view.person}` : ""}</span>
                    <span className="cd-ct-sheet__meta">
                      <span><small>{c.doc.term}</small>{row.term ? c.months(fmt.number(row.term)) : <span className="cd-ct-none">{c.notSet}</span>}</span>
                      <span><small>{c.doc.owner}</small>{fmt.staffName(ctx.state, row.view.ownerId)}</span>
                      <span><small>{c.cols.source}</small>{sourceLabel(row.view.source, lang)} · {acquisition(row.view.source)}</span>
                    </span>
                  </span>
                  <span className="cd-ct-sheet__money">
                    <small>{c.doc.monthly}</small>
                    {row.monthly ? <b>{money(row.monthly)}</b> : <span className="cd-ct-none">{c.notSet}</span>}
                    {row.vat ? <span className="cd-ct-vat">{c.vat[row.vat] ?? row.vat}</span> : null}
                    {finRead ? <span className="cd-ct-sheet__year"><small>{c.doc.year}</small> {row.year ? money(row.year) : <span className="cd-ct-none">{c.notRecorded}</span>}</span> : null}
                  </span>
                  <Icon name="chevronRight" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ContractDrill({ ctx, row, finRead, signed, money, acquisition, onClose, onOpenDeal }: {
  ctx: Ctx; row: Row; finRead: boolean; signed: (ms: number | null) => string; money: (sum: Money | null) => string | null; acquisition: (raw: string) => string;
  onClose: () => void; onOpenDeal: (id: string) => void;
}) {
  const c = useContractsText();
  const F = useFunnelText();
  const fmt = useFmt();
  const lang = useDeskLang();
  const { state } = ctx;
  const { view } = row;
  const [history, setHistory] = useState<FunnelOutcome<FunnelHistory> | null>(null);
  // the demonstration reads its own record; the server's history does not depend on the working set
  const historyState = serverMode ? null : state;
  useEffect(() => {
    let alive = true;
    void funnel.history(historyState, view.id).then((answer) => { if (alive) setHistory(answer); });
    return () => { alive = false; };
  }, [view.id, view.updatedAt, historyState]);

  const said = (text: string) => saidWords(F, text, fmt.server);
  const stageName = (code: string) => F.stage[code] ?? code;
  // newest first, by the instant each line carries
  const lines: DrillItem[] = history?.ok ? [
    ...history.data.actions.filter((action) => action.status === "completed").map((action) => ({
      at: action.completed_at ?? action.created_at,
      item: {
        id: `a-${action.id}`,
        title: said(action.action_text),
        meta: action.result ? `${F.history.result}: ${said(action.result)}` : undefined,
        due: { text: fmt.stamp(state, action.completed_at ?? action.created_at) },
        owner: action.completed_by ? fmt.staffName(state, action.completed_by) : undefined,
        status: <span className="cd-tag">{F.history.status.completed}</span>,
      } as DrillItem,
    })),
    ...history.data.stages.map((stage) => ({
      at: stage.changed_at,
      item: {
        id: `s-${stage.id}`,
        title: stage.from_stage ? F.history.stage(stageName(stage.from_stage), stageName(stage.to_stage)) : F.history.opened(stageName(stage.to_stage)),
        due: { text: fmt.stamp(state, stage.changed_at) },
        owner: stage.changed_by ? fmt.staffName(state, stage.changed_by) : undefined,
      } as DrillItem,
    })),
  ].sort((a, b) => b.at - a.at).map((line) => line.item) : [];

  const facts: [string, string, boolean?][] = [
    [c.cols.place, placeOf(view)],
    [c.drill.area, view.area ? `${fmt.number(view.area)} m²` : c.notSet],
    [c.cols.signed, signed(view.closedAt)],
    [c.cols.term, row.term ? c.months(fmt.number(row.term)) : c.notSet],
    [c.cols.monthly, row.monthly ? `${money(row.monthly)}${row.vat ? ` · ${c.vat[row.vat] ?? row.vat}` : ""}` : c.notSet],
    ...(finRead ? [[c.cols.year, money(row.year) ?? c.notRecorded] as [string, string]] : []),
    [c.cols.owner, fmt.staffName(state, view.ownerId)],
    [c.cols.source, `${sourceLabel(view.source, lang)} · ${acquisition(view.source)}`],
    [c.drill.start, c.drill.notKept, true],
    [c.drill.end, c.drill.notKept, true],
    [c.drill.number, c.drill.notKept, true],
  ];

  return (
    <DrillPanel title={row.title} kicker={c.drill.kicker} count={1} onClose={onClose}
      actions={<>
        <button type="button" className="cd-btn is-primary" onClick={() => onOpenDeal(view.id)}><span>{c.drill.openDeal}</span><Icon name="arrowRight" size={16} /></button>
        <button type="button" className="cd-btn is-secondary" onClick={() => { onClose(); ctx.open({ client: view.clientId }); }}><span>{c.drill.openClient}</span></button>
      </>}>
      <h3 className="cd-h2">{c.drill.facts} <LaneChip lane={view.lane} /></h3>
      <dl className="cd-facts cd-facts--two">
        {facts.map(([label, value, internal]) => <div key={label} className={internal ? "is-internal" : undefined}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <h3 className="cd-h2">{c.drill.history}</h3>
      {history === null ? <p className="cd-muted">{c.drill.loading}</p> : !history.ok ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{c.drill.historyError}</span></p> : lines.length ? <DrillList label={c.drill.history} items={lines} /> : <p className="cd-muted">{c.drill.noHistory}</p>}
    </DrillPanel>
  );
}
