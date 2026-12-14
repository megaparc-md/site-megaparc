"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { LeasingSummary } from "@/components/commercial-desk/leasing-summary";
import { useClientsText } from "@/components/commercial-desk/clients-text";
import { DrillList, DrillPanel, useDrill, type DrillItem } from "@/components/commercial-desk/drill";
import { FUNNEL_STAGES, LANES, funnelRows, sourceKey, type FunnelView, type Lane } from "@/components/commercial-desk/funnel";
import { funnelMode } from "@/components/commercial-desk/funnel-adapter";
import { saidWords, useFunnelText } from "@/components/commercial-desk/funnel-text";
import { sourceName, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { LaneChip } from "@/components/commercial-desk/opportunities";
import { PageHead, Panel, StageChip } from "@/components/commercial-desk/ui";
import type { DemoClient, DeskState } from "@/components/visit-planner/store";
import { deskPages, deskStore, serverMode } from "@/components/visit-planner/remote";
import { setAddress } from "@/components/visit-planner/use-store";
import { toZoned, type DealStage } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «КЛИЕНТЫ» R2 (RM brief 10.12.2026, OWNER R2: «структура принята, визуал — стандартная CRM»).
 * The table is d5's DataTable at almost the page's width; a row is a client, read from the one record — the client card and, under Active
 * Leasing, the client's commercial opportunities (funnelRows — the same view the funnel's board and table draw, never a second reading):
 *   · segment — the business segment of the client's opportunities (the funnel records it there, not on the client);
 *   · stage — under Active Leasing the furthest live stage of the client's opportunities (else its latest outcome), otherwise the card's
 *     earlier stage; objects and responsible employees — the card's and every opportunity's;
 *   · next action — the nearest open one (an opportunity's under Active Leasing, else the card's), «просрочено» in the Desk's zone;
 *   · potential — the offered monthly rent of the live opportunities, one figure a currency (a forecast, never revenue).
 * Six filters live in the address (segment · source · object · stage · owner · overdue) and the sort too. A row opens the quick view (d5's
 * DrillPanel, `drill=client-<id>` in the address — the client's opportunities with stage, potential, next action and owner); the full work
 * is the client card, one button away.
 */

export type ClientRow = {
  id: string;
  client: DemoClient;
  title: string;
  contact: string;
  segments: string[];
  source: string;
  objects: string[];
  owners: string[];
  lane: Lane | null;
  stage: DealStage;
  next: { text: string; due: number } | null;
  overdue: boolean;
  potential: { minor: number; currency: string }[];
  open: number;
  views: FunnelView[];
};

type Row = ClientRow;
const OPEN_LANES = new Set<string>([...FUNNEL_STAGES.slice(0, -1), "postponed"]);
const uniq = (values: (string | null | undefined)[]) => [...new Set(values.filter((value): value is string => Boolean(value)))];

/** the client rows — the card, and under Active Leasing its opportunities as the funnel reads them (exported: «Предложения» names the client's stage with this very reading, never a second one) */
export function clientRows(state: DeskState, now: number, funnelOn: boolean): ClientRow[] {
  const views = funnelOn ? funnelRows(state, now) : [];
  const byClient = new Map<string, FunnelView[]>();
  for (const view of views) byClient.set(view.clientId, [...(byClient.get(view.clientId) ?? []), view]);
  return state.clients.map((client): ClientRow => {
    const own = byClient.get(client.id) ?? [];
    const live = own.filter((view) => OPEN_LANES.has(view.lane));
    // the furthest live stage; without one the latest outcome (signed, closed, disqualified)
    const furthest = live.filter((view) => view.lane !== "postponed").sort((a, b) => LANES.indexOf(b.lane) - LANES.indexOf(a.lane))[0]
      ?? live[0] ?? [...own].sort((a, b) => (b.closedAt ?? b.updatedAt) - (a.closedAt ?? a.updatedAt))[0];
    const nextOf = live.filter((view) => view.nextAction && view.nextDue).sort((a, b) => (a.nextDue ?? 0) - (b.nextDue ?? 0))[0];
    const next = funnelOn
      ? nextOf ? { text: nextOf.nextAction ?? "", due: nextOf.nextDue ?? 0 } : null
      : client.nextAction ? { text: client.nextAction.text, due: client.nextAction.dueUtc } : null;
    const overdue = funnelOn ? live.some((view) => view.overdue) : Boolean(client.nextAction && client.nextAction.dueUtc < now && client.stage !== "won" && client.stage !== "lost");
    const sums = new Map<string, number>();
    for (const view of live) if (view.potential) sums.set(view.potential.currency, (sums.get(view.potential.currency) ?? 0) + view.potential.minor);
    return {
      id: client.id,
      client,
      title: client.company || client.name || "—",
      contact: client.company ? client.name : client.phone || client.email,
      segments: uniq(own.map((view) => view.segment)),
      source: sourceKey(client.source),
      objects: uniq([client.propertyId, ...own.map((view) => view.propertyId)]),
      owners: uniq([client.ownerId, client.negotiatorId, ...own.map((view) => view.ownerId)]),
      lane: furthest?.lane ?? null,
      stage: client.stage,
      next,
      overdue,
      potential: [...sums.entries()].map(([currency, minor]) => ({ currency, minor })),
      open: live.length,
      views: own,
    };
  });
}

const FILTER_KEYS = ["segment", "source", "object", "stage", "owner"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
const SORT_KEYS = ["client", "object", "stage", "next", "potential"] as const;
const SORTS = ["none", ...SORT_KEYS.flatMap((key) => [`${key}-asc`, `${key}-desc`] as const)] as const;
/** the cards of «Требуют внимания сегодня» (the rest: «Все просроченные» = the overdue filter of the table) */
const FOCUS_LIMIT = 4;
const LEGACY_STAGES: DealStage[] = ["new", "visit_planned", "visited", "offer_sent", "negotiation", "won", "lost"];

export function Clients({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const F = useFunnelText();
  const x = useClientsText();
  const fmt = useFmt();
  const k = useKitNumbers();
  const funnelOn = funnelMode(state) !== "off";
  const [query, setQuery] = useState("");
  // the working mode: the search also asks the server — a card beyond the working set is found too (in the employee's scope)
  useEffect(() => {
    const text = query.trim();
    if (!serverMode || text.length < 2) return;
    const timer = window.setTimeout(() => void deskPages.searchClients(text), 400);
    return () => window.clearTimeout(timer);
  }, [query]);

  const segment = useQueryValue("segment") ?? "", source = useQueryValue("source") ?? "", object = useQueryValue("object") ?? "";
  const stage = useQueryValue("stage") ?? "", owner = useQueryValue("owner") ?? "";
  const [overdue, setOverdue] = useQueryParam("overdue", ["all", "yes"] as const, "all");
  const [sortKey, setSortKey] = useQueryParam("sort", SORTS, "none");
  const filters: Record<FilterKey, string> = { segment, source, object, stage, owner };
  const setFilter = (key: FilterKey, value: string) => setAddress({ query: { [key]: value || null } });
  const filtered = FILTER_KEYS.some((key) => filters[key]) || overdue === "yes";
  const reset = () => setAddress({ query: { ...Object.fromEntries(FILTER_KEYS.map((key) => [key, null])), overdue: null } });

  const rows = useMemo(() => clientRows(state, ctx.now, funnelOn), [state, ctx.now, funnelOn]);
  const text = query.trim().toLowerCase();
  const stageOf = (row: Row) => (funnelOn ? row.lane ?? "" : row.stage);
  const shown = rows.filter((row) =>
    (!text || `${row.client.name} ${row.client.company} ${row.client.phone} ${row.client.email}`.toLowerCase().includes(text))
    && (!segment || row.segments.includes(segment)) && (!source || row.source === sourceKey(source)) && (!object || row.objects.includes(object))
    && (!stage || stageOf(row) === stage) && (!owner || row.owners.includes(owner)) && (overdue !== "yes" || row.overdue));

  const options: Record<FilterKey, { value: string; label: string }[]> = {
    segment: uniq(rows.flatMap((row) => row.segments)).sort().map((value) => ({ value, label: value })),
    source: uniq(rows.map((row) => row.source)).map((value) => ({ value, label: sourceName(t, value) })).sort((a, b) => a.label.localeCompare(b.label)),
    object: uniq(rows.flatMap((row) => row.objects)).map((value) => ({ value, label: propertyName(value) })).sort((a, b) => a.label.localeCompare(b.label)),
    stage: (funnelOn ? [...LANES] : LEGACY_STAGES).map((value) => ({ value, label: funnelOn ? F.stage[value] ?? value : t.stage[value as DealStage] })),
    owner: uniq(rows.flatMap((row) => row.owners)).map((value) => ({ value, label: fmt.staffName(state, value) })).sort((a, b) => a.label.localeCompare(b.label)),
  };
  const words: Record<FilterKey, string> = { segment: x.filters.segment, source: F.filters.source, object: F.filters.object, stage: F.filters.stage, owner: F.card.owner };

  const tz = state.config.timezone;
  const today = toZoned(ctx.now, tz).date;
  const due = useCallback((ms: number) => { const z = toZoned(ms, tz); return `${fmt.dayRelative(z.date, today)}, ${z.time}`; }, [fmt, tz, today]);
  const said = useCallback((value: string) => saidWords(F, value, fmt.server), [F, fmt]);
  const columns: DataColumn<Row>[] = [
    {
      key: "client", label: t.clients.cols.client, primary: true, sortValue: (row) => row.title,
      render: (row) => (
        <>
          <b className="cd-cx-one" title={row.title}>{row.title}</b>
          {row.contact || row.segments.length || row.open > 1 ? <span className="cd-cx-sub">{[row.contact, row.segments.join(" · "), row.open > 1 ? x.opportunities(row.open) : ""].filter(Boolean).join(" · ")}</span> : null}
          {row.client.duplicateOf ? <> <em className="cd-flag">{t.clients.duplicate}</em></> : null}
        </>
      ),
    },
    { key: "object", label: x.cols.object, render: (row) => row.objects.map(propertyName).join(" · ") || "—", sortValue: (row) => row.objects.map(propertyName).join(" ") },
    {
      key: "stage", label: t.clients.cols.stage,
      render: (row) => (funnelOn ? row.lane ? <LaneChip lane={row.lane} /> : <span className="cd-muted">{x.noStage}</span> : <StageChip stage={row.stage} />),
      sortValue: (row) => (funnelOn ? row.lane ? LANES.indexOf(row.lane) : null : LEGACY_STAGES.indexOf(row.stage)),
    },
    {
      key: "next", label: x.cols.next, sortValue: (row) => row.next?.due ?? null,
      render: (row) => (row.next ? (
        <>
          <span className="cd-cx-text" title={said(row.next.text)}>{said(row.next.text)}</span>
          <span className={`cd-cx-due${row.overdue ? " is-late" : ""}`}>{due(row.next.due)}{row.overdue ? ` · ${x.overdue}` : ""}</span>
        </>
      ) : "—"),
    },
    { key: "owner", label: t.clients.cols.owner, wideOnly: true, render: (row) => (row.client.ownerId ? <span className="cd-cx-one is-short" title={fmt.staffName(state, row.client.ownerId)}>{fmt.staffName(state, row.client.ownerId)}</span> : "—") },
    {
      key: "potential", label: x.cols.potential, num: true, sortValue: (row) => (row.potential.length === 1 ? row.potential[0].minor : null),
      render: (row) => (row.potential.length ? <b>{row.potential.map((sum) => k.money(sum.minor, sum.currency)).join(" · ")}</b> : "—"),
    },
  ];
  // the working order by default: the most urgent first — overdue, then today, then by the due of the next action; without one at the end
  const sort: DataSort | null = sortKey === "none" ? { key: "next", dir: "asc" } : { key: sortKey.slice(0, sortKey.lastIndexOf("-")), dir: sortKey.endsWith("-asc") ? "asc" : "desc" };
  // the quick view of a row (drill-down standard: the whole row → DrillPanel; the full work → the client card)
  const drill = useQueryValue("drill");
  const picked = drill?.startsWith("client-") ? rows.find((row) => `client-${row.id}` === drill) ?? null : null;
  const quick = useDrill(`client-${picked?.id ?? ""}`);
  const showQuick = (id: string) => setAddress({ query: { drill: `client-${id}` }, push: true });
  const openCard = (id: string) => { quick.hide(); ctx.open({ client: id }); };
  const quickItems = (row: Row): DrillItem[] => (row.views.length
    ? [...row.views].sort((a, b) => Number(!OPEN_LANES.has(a.lane)) - Number(!OPEN_LANES.has(b.lane)) || (a.nextDue ?? Infinity) - (b.nextDue ?? Infinity)).map((view): DrillItem => ({
      id: view.id,
      title: propertyName(view.propertyId),
      meta: [view.segment, view.area ? `${fmt.number(view.area)} m²` : null].filter(Boolean).join(" · ") || undefined,
      amount: view.potential ? k.money(view.potential.minor, view.potential.currency) : undefined,
      due: view.nextAction && view.nextDue ? { text: `${said(view.nextAction)} · ${due(view.nextDue)}`, late: view.overdue } : undefined,
      owner: view.ownerId ? fmt.staffName(state, view.ownerId) : undefined,
      status: <LaneChip lane={view.lane} />,
      onOpen: () => openCard(row.id),
    }))
    : [{
      id: row.id,
      title: row.objects.map(propertyName).join(" · ") || row.title,
      due: row.next ? { text: `${said(row.next.text)} · ${due(row.next.due)}`, late: row.overdue } : undefined,
      owner: row.client.ownerId ? fmt.staffName(state, row.client.ownerId) : undefined,
      status: <StageChip stage={row.stage} />,
      onOpen: () => openCard(row.id),
    }]);
  const pickedItems = picked ? quickItems(picked) : [];
  // the focus: overdue first, then today's next steps, by the due time; the stage counts over all the clients (the navigator sets the filter)
  const focus = rows.filter((row) => row.next && (row.overdue || toZoned(row.next.due, tz).date === today)).sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.next?.due ?? 0) - (b.next?.due ?? 0));
  const late = rows.filter((row) => row.overdue).length;
  const stageCounts = options.stage.map((item) => ({ ...item, count: rows.filter((row) => stageOf(row) === item.value).length })).filter((item) => item.count);
  const limits = deskStore.get().state?.limits;
  const more = serverMode && !text && (limits?.clients?.total ?? 0) > state.clients.length && deskPages.more("clients");
  const [loading, setLoading] = useState(false);

  return (
    <>
      <PageHead eyebrow={t.nav.clients} title={t.clients.title} lead={x.lead}>
        {ctx.may("visit.create") ? <button type="button" className="cd-btn is-primary" onClick={() => ctx.open({ create: "new" })}><Icon name="plus" size={16} /><span>{t.clients.newClient}</span></button> : null}
      </PageHead>
      {/* the summary (OWNER «PRODUCT EXCELLENCE», RM 11.12 «одно понятие — одно число»): the table count, then THE figures of «Главная» —
          same answer, same period, same words (leasing-summary.tsx); a figure opens the same list as there */}
      <LeasingSummary ctx={ctx} from={t.nav.clients} label={x.kpi.label} keys={["negotiations", "overdue", "rent"]} className="cd-clients__kpis"
        lead={{ key: "total", label: x.kpi.total, value: fmt.number(rows.length), raw: rows.length, note: x.kpi.totalNote, onOpen: () => { setQuery(""); reset(); } }} />
      <div className="cd-toolbar">
        <label className="cd-search">
          <span className="cd-visually-hidden">{t.clients.search}</span>
          <Icon name="search" size={18} />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.clients.searchPlaceholder} />
        </label>
        <div className="cd-ld-filters" role="group" aria-label={x.filters.label}>
          {FILTER_KEYS.map((key) => (options[key].length || filters[key] ? (
            <label key={key} className="cd-ld-filter"><span>{words[key]}</span>
              <select className="cd-select cd-select--sm" value={filters[key]} onChange={(event) => setFilter(key, event.target.value)}>
                <option value="">{F.filters.all}</option>
                {options[key].map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          ) : null))}
          <label className="cd-check"><input type="checkbox" checked={overdue === "yes"} onChange={(event) => setOverdue(event.target.checked ? "yes" : "all")} /><span>{x.filters.overdue}</span></label>
          {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={reset}>{F.filters.reset}</button> : null}
        </div>
      </div>
      {/* NEXT LEVEL 11.12: the working day first — the clients whose next step is overdue or due today, as cards; then the stages as
          one navigator with counts (it sets the same «stage» filter as the toolbar); then the register */}
      <section className="cd-cl-focus" aria-label={x.focus.title}>
        <header className="cd-cl-focus__head">
          <h2>{x.focus.title} <span>{k.number(focus.length)}</span></h2>
          <p>{x.focus.lead}</p>
          {late > FOCUS_LIMIT || (late && focus.length > FOCUS_LIMIT) ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOverdue("yes")}>{x.focus.more(k.number(late))}</button> : null}
        </header>
        {focus.length ? (
          <ul className="cd-cl-focus__list">
            {focus.slice(0, FOCUS_LIMIT).map((row) => (
              <li key={row.id}>
                <button type="button" className={`cd-cl-card${row.overdue ? " is-late" : " is-today"}`} onClick={() => showQuick(row.id)}>
                  <span className="cd-cl-card__name">{row.title}</span>
                  <span className="cd-cl-card__meta">{[row.objects.map(propertyName).join(" · "), row.client.ownerId ? fmt.staffName(state, row.client.ownerId) : null].filter(Boolean).join(" · ")}</span>
                  {row.next ? <span className="cd-cl-card__next"><b>{said(row.next.text)}</b><small>{row.overdue ? `${x.focus.late} · ` : ""}{due(row.next.due)}</small></span> : null}
                  {row.potential.length ? <span className="cd-cl-card__money">{row.potential.map((sum) => k.money(sum.minor, sum.currency)).join(" · ")}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="cd-cl-focus__none"><Icon name="checkCircle" size={16} />{x.focus.none}</p>}
      </section>
      <nav className="cd-cl-stages" aria-label={x.stages.label}>
        <button type="button" aria-pressed={!stage} onClick={() => setFilter("stage", "")}><b>{k.number(rows.length)}</b><span>{x.stages.all}</span></button>
        {stageCounts.map((item) => (
          <button key={item.value} type="button" aria-pressed={stage === item.value} className={`is-${item.value}`} onClick={() => setFilter("stage", stage === item.value ? "" : item.value)}><b>{k.number(item.count)}</b><span>{item.label}</span></button>
        ))}
      </nav>
      {filtered || text ? <p className="cd-muted" role="status">{x.filters.shown(shown.length, rows.length)}</p> : null}
      <Panel className="cd-panelbox--table">
        <DataTable<Row> caption={t.clients.title} columns={columns} rows={shown} rowKey={(row) => row.id} onOpen={(row) => showQuick(row.id)}
          sort={sort} onSort={(next) => setSortKey(`${next.key}-${next.dir}` as (typeof SORTS)[number])} rowTone={(row) => (row.overdue ? "attention" : null)}
          empty={<EmptyState icon="users" title={filtered || text ? x.empty : t.common.nothingFound} action={filtered ? <button type="button" className="cd-btn is-secondary is-sm" onClick={reset}>{x.emptyAction}</button> : undefined} />} />
        {more ? (
          <p className="cd-more">
            <button type="button" className="cd-btn is-secondary" disabled={loading} aria-busy={loading} onClick={() => { setLoading(true); void deskPages.moreClients().finally(() => setLoading(false)); }}>
              {loading ? <span className="cd-spinner" aria-hidden="true" /> : null}<span>{loading ? t.common.loading : t.clients.more}</span>
            </button>
          </p>
        ) : null}
      </Panel>
      {picked && quick.open ? (
        <DrillPanel title={picked.title} kicker={[x.quick.kicker, picked.contact].filter(Boolean).join(" · ")} count={pickedItems.length} onClose={quick.hide}
          actions={<button type="button" className="cd-btn is-primary" onClick={() => openCard(picked.id)}><span>{x.quick.openCard}</span><Icon name="arrowRight" size={16} /></button>}>
          <DrillList label={x.quick.list} items={pickedItems} />
        </DrillPanel>
      ) : null}
    </>
  );
}
