"use client";

import { useCallback, useMemo, useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { PageHead, Panel } from "@/components/commercial-desk/ui";
import { KpiCard, KpiStrip, ZeroLine, ownStatus, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { DataTable, EmptyState, PrototypeMark, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { DrillList, DrillPanel, useDrill, type DrillItem } from "@/components/commercial-desk/drill";
import { LaneChip, OpportunityDrawer, ProspectDrawer, placeOf, useDue, useSaid } from "@/components/commercial-desk/opportunities";
import { funnelRows, type FunnelView } from "@/components/commercial-desk/funnel";
import { useSearchText } from "@/components/commercial-desk/search-text";
import { useQueryParam, useQueryValue, type DeskLink } from "@/components/commercial-desk/nav-state";
import { serverIdOf } from "@/components/visit-planner/actions";
import { setAddress } from "@/components/visit-planner/use-store";
import { sourceLabel } from "@/lib/visits/sources";
import { toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «Активный поиск» (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026; RM mapping §2 B): a PROTOTYPE view over the funnel's
 * own-search opportunities (origin «outbound») — no base of its own, no new record. Who found the company (initiator) apart from who leads
 * it (owner); the target segments, the lists (the source detail given at the registration — a list tag on the card is the server's next
 * step), the priority properties; every figure opens its records (drill-down) and the board with the same filter. The demonstration cabinet
 * only: imported through prototypes.tsx, a stub in the production edition.
 */
const FILTERS = ["initiator", "owner", "segment", "object", "list"] as const;
type FilterKey = (typeof FILTERS)[number];
/** the lanes from the viewing on: the company was shown the space and the talk goes further */
const REACHED: ReadonlySet<string> = new Set(["viewing", "offer", "negotiation", "contract_review", "contract_signed"]);
const isLive = (row: FunnelView) => row.outcome === null || row.outcome === "postponed";
const isWon = (row: FunnelView) => row.lane === "contract_signed";
const KPIS = ["found", "live", "overdue", "reached", "won"] as const;
type KpiKey = (typeof KPIS)[number];
const PICK: Record<KpiKey, (row: FunnelView) => boolean> = { found: () => true, live: isLive, overdue: (row) => row.overdue, reached: (row) => REACHED.has(row.lane), won: isWon };
/** the board behind a figure: the own search, and the stage when the figure is one */
const BOARD: Record<KpiKey, Record<string, string>> = { found: { origin: "outbound" }, live: { origin: "outbound" }, overdue: { origin: "outbound" }, reached: { origin: "outbound" }, won: { origin: "outbound", stage: "contract_signed" } };

/** the slices of the own search (OWNER «PRODUCT EXCELLENCE», 11.12 audit §2.9): one panel with a switch instead of four equal lists */
const SLICES = ["segment", "list", "object", "initiator"] as const;
/** NEXT LEVEL 11.12: the own search opens on its agenda (the next touches by date) beside «Где ищем»; the table is the second view */
const VIEWS = ["agenda", "table"] as const;
const BUCKETS = ["late", "today", "week", "later", "none"] as const;
type Bucket = (typeof BUCKETS)[number];
const WEEK = 7 * 86_400_000;
type Slice = (typeof SLICES)[number];
type Group = { key: string; label: string; found: number; live: number; won: number };
function groupsOf(rows: FunnelView[], keyOf: (row: FunnelView) => string, labelOf: (key: string) => string): Group[] {
  const map = new Map<string, Group>();
  for (const row of rows) {
    const key = keyOf(row);
    const group = map.get(key) ?? { key, label: labelOf(key), found: 0, live: 0, won: 0 };
    group.found += 1;
    if (isLive(row)) group.live += 1;
    if (isWon(row)) group.won += 1;
    map.set(key, group);
  }
  return [...map.values()].sort((a, b) => b.live - a.live || b.found - a.found || a.label.localeCompare(b.label));
}

export function ActiveSearchPrototype({ ctx }: { ctx: Ctx }) {
  const S = useSearchText();
  const t = useDeskText();
  const fmt = useFmt();
  const n = useKitNumbers();
  const lang = useDeskLang();
  const said = useSaid();
  const due = useDue(ctx);
  const { state } = ctx;
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [sort, setSort] = useState<DataSort | null>({ key: "due", dir: "asc" });
  const [view, setView] = useQueryParam("view", VIEWS, "agenda");
  const values = {
    initiator: useQueryValue("initiator") ?? "", owner: useQueryValue("owner") ?? "", segment: useQueryValue("segment") ?? "",
    object: useQueryValue("object") ?? "", list: useQueryValue("list") ?? "",
  } satisfies Record<FilterKey, string>;
  const setFilter = useCallback((key: FilterKey, value: string) => setAddress({ query: { [key]: value || null } }), []);
  const resetFilters = useCallback(() => setAddress({ query: Object.fromEntries(FILTERS.map((key) => [key, null])) }), []);
  const drills = { found: useDrill("search.found"), live: useDrill("search.live"), overdue: useDrill("search.overdue"), reached: useDrill("search.reached"), won: useDrill("search.won") };

  const all = useMemo(() => funnelRows(state, ctx.now).filter((row) => row.originKind === "outbound"), [state, ctx.now]);
  const segmentOf = (row: FunnelView) => row.segment || "";
  const listOf = (row: FunnelView) => row.sourceDetail || "";
  const rows = all.filter((row) => (!values.initiator || row.initiatorId === values.initiator) && (!values.owner || row.ownerId === values.owner)
    && (!values.segment || segmentOf(row) === values.segment) && (!values.object || row.propertyId === values.object) && (!values.list || listOf(row) === values.list));
  const filtered = FILTERS.some((key) => values[key]);
  const staffName = (id: string | null) => (id ? fmt.staffName(state, id) : "—");
  const uniq = (list: (string | null)[]) => [...new Set(list.filter((value): value is string => Boolean(value)))].sort();
  const options: Record<FilterKey, { value: string; label: string }[]> = {
    initiator: uniq(all.map((row) => row.initiatorId)).map((id) => ({ value: id, label: staffName(id) })),
    owner: uniq(all.map((row) => row.ownerId)).map((id) => ({ value: id, label: staffName(id) })),
    segment: uniq(all.map(segmentOf)).map((value) => ({ value, label: value })),
    object: uniq(all.map((row) => row.propertyId)).map((id) => ({ value: id, label: propertyName(id) })),
    list: uniq(all.map(listOf)).map((value) => ({ value, label: value })),
  };
  const count = (key: KpiKey) => rows.filter(PICK[key]).length;
  const open = openId ? all.find((row) => row.id === openId || row.id === serverIdOf(openId)) ?? null : null;
  const openKpi = KPIS.find((key) => drills[key].open) ?? null;

  // the slice panel: one group a row, one bar on an absolute scale (the most found = the full track) split into signed · in work · closed
  // without a contract (the rest of the found); the figures in words beside it; a row switches the filter of its slice, as before
  const [slice, setSlice] = useQueryParam<Slice>("slice", SLICES, "segment");
  const sliceGroups: Record<Slice, () => Group[]> = {
    segment: () => groupsOf(rows, segmentOf, (key) => key || S.panels.noSegment),
    list: () => groupsOf(rows, listOf, (key) => key || S.panels.noList),
    object: () => groupsOf(rows, (row) => row.propertyId, propertyName),
    initiator: () => groupsOf(rows, (row) => row.initiatorId ?? "", (id) => staffName(id || null)),
  };
  const groups = sliceGroups[slice]();
  const most = Math.max(1, ...groups.map((group) => group.found));
  const slicePanel = (
    <Panel title={S.slices.title} count={groups.length} className="cd-slices">
      <div className="cd-slices__head">
        <span className="cd-segment" role="group" aria-label={S.slices.label}>{SLICES.map((key) => (
          <button key={key} type="button" className="cd-segment__item" aria-pressed={slice === key} onClick={() => setSlice(key)}>{S.slices[key]}</button>
        ))}</span>
        <p className="cd-slices__legend" aria-hidden="true">
          <span><i className="is-won" />{S.slices.legend.won}</span><span><i className="is-live" />{S.slices.legend.live}</span><span><i className="is-closed" />{S.slices.legend.closed}</span>
        </p>
      </div>
      <p className="cd-muted">{S.slices.lead[slice]}</p>
      <ul className="cd-slices__list">
        {groups.map((group) => {
          const on = values[slice] === group.key && group.key !== "";
          const closed = Math.max(0, group.found - group.live - group.won);
          return (
            <li key={group.key || "—"}>
              <button type="button" className="cd-slices__row" aria-pressed={on} title={on ? S.panels.picked : S.panels.pick} disabled={!group.key} onClick={() => setFilter(slice, on ? "" : group.key)}>
                <span className="cd-slices__name">{group.label}</span>
                <span className="cd-slices__track" role="img" aria-label={S.panels.line(group.found, group.live, group.won)}>
                  <span className="cd-slices__fill" style={{ width: `${(group.found / most) * 100}%` }}>
                    {group.won ? <span className="is-won" style={{ flexGrow: group.won }} /> : null}
                    {group.live ? <span className="is-live" style={{ flexGrow: group.live }} /> : null}
                    {closed ? <span className="is-closed" style={{ flexGrow: closed }} /> : null}
                  </span>
                </span>
                <span className="cd-slices__nums"><b>{n.number(group.found)}</b><span>{S.slices.nums(n.number(group.live), n.number(group.won))}</span></span>
                <Icon name={on ? "check" : "arrowRight"} size={16} />
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );

  const columns: DataColumn<FunnelView>[] = [
    { key: "company", label: S.table.company, primary: true, sortValue: (row) => row.company || row.person || "", render: (row) => <><b className="cd-cx-one" title={row.company || row.person || ""}>{row.company || row.person || "—"}</b>{placeOf(row) || row.segment ? <span className="cd-cx-sub">{[placeOf(row), row.segment].filter(Boolean).join(" · ")}</span> : null}</> },
    { key: "who", label: S.table.finder, sortValue: (row) => staffName(row.initiatorId), render: (row) => <><span className="cd-cx-one is-short" title={staffName(row.initiatorId)}>{staffName(row.initiatorId)}</span><span className="cd-cx-sub">{sourceLabel(row.source, lang)}{row.sourceDetail ? ` · ${row.sourceDetail}` : ""}</span></> },
    { key: "owner", label: S.table.owner, wideOnly: true, sortValue: (row) => staffName(row.ownerId), render: (row) => <span className="cd-cx-one is-short" title={staffName(row.ownerId)}>{staffName(row.ownerId)}</span> },
    { key: "stage", label: S.table.stage, sortValue: (row) => row.lane, render: (row) => <LaneChip lane={row.lane} /> },
    { key: "last", label: S.table.last, wideOnly: true, sortValue: (row) => row.lastResult?.completedAt ?? null, render: (row) => (row.lastResult?.result ? <span className="cd-muted cd-cx-text">{row.lastResult.completedAt ? `${fmt.stamp(state, row.lastResult.completedAt)} · ` : ""}{said(row.lastResult.result)}</span> : <span className="cd-muted">{S.table.noResult}</span>) },
    { key: "due", label: S.table.next, sortValue: (row) => row.nextDue, render: (row) => (row.nextAction ? <><span className="cd-cx-text" title={said(row.nextAction)}>{said(row.nextAction)}</span>{row.nextDue ? <span className={`cd-cx-due${row.overdue ? " is-late" : ""}`}>{due(row.nextDue)}{row.overdue ? ` · ${S.table.overdue}` : ""}</span> : null}</> : <span className="cd-muted">—</span>) },
  ];

  const drillItems = (key: KpiKey): DrillItem[] => rows.filter(PICK[key]).map((row) => ({
    id: row.id,
    title: row.company || row.person || "—",
    meta: <span>{placeOf(row)} · <LaneChip lane={row.lane} /> · {S.table.finder}: {staffName(row.initiatorId)}</span>,
    owner: row.ownerId ? staffName(row.ownerId) : undefined,
    due: row.nextAction && row.nextDue ? { text: `${said(row.nextAction)} · ${due(row.nextDue)}`, late: row.overdue } : undefined,
    reason: row.lastResult?.result ? said(row.lastResult.result) : undefined,
    onOpen: () => setOpenId(row.id),
  }));
  const boardLink = (key: KpiKey): DeskLink => ({ section: "deals", filters: { ...BOARD[key], ...(values.owner ? { owner: values.owner } : {}), ...(values.object ? { object: values.object } : {}) } });

  // «Добавить найденную компанию» — the existing registration form of «Переговоры» (ProspectDrawer), nothing new (RM 11.12)
  const addButton = ctx.may("offer.send") ? <button type="button" className="cd-btn is-primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /><span>{S.add}</span></button> : null;
  return (
    <>
      <PageHead title={S.title} lead={S.lead}>
        {addButton}
      </PageHead>
      <PrototypeMark variant="band" />
      {all.length ? (
        <>
          {/* kit A1: the figures as one strip; «Просрочено в поиске» a card only above zero, at zero the quiet line (leasing-summary.tsx) */}
          <div className={`cd-summary${count("overdue") ? " has-signal" : ""}`}>
            <KpiStrip label={S.kpi.label} items={KPIS.filter((key) => key !== "overdue").map((key) => ({
              key, label: S.kpi[key], value: n.number(count(key)), raw: count(key), status: ownStatus(count(key)), note: S.kpi[`${key}Note`], onOpen: drills[key].show,
            }))} />
            {count("overdue")
              ? <KpiCard icon="alert" label={S.kpi.overdue} value={n.number(count("overdue"))} raw={count("overdue")} note={S.kpi.overdueNote} tone="attention" onOpen={drills.overdue.show} />
              : <ZeroLine items={[{ key: "overdue", label: S.kpi.overdue, onOpen: drills.overdue.show }]} />}
          </div>
          <div className="cd-toolbar">
            <div className="cd-ld-filters" role="group" aria-label={S.filters.label}>
              {FILTERS.map((key) => (
                <label key={key} className="cd-ld-filter"><span>{S.filters[key]}</span>
                  <select className="cd-select cd-select--sm" value={values[key]} onChange={(event) => setFilter(key, event.target.value)}>
                    <option value="">{S.filters.all}</option>
                    {options[key].map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
              ))}
              {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={resetFilters}>{S.filters.reset}</button> : null}
            </div>
          </div>
          <div className="cd-hunt__bar">
            {filtered ? <p className="cd-muted" role="status">{S.filters.shown(rows.length, all.length)}</p> : <span />}
            <span className="cd-segment" role="group" aria-label={S.agenda.views}>
              <button type="button" className="cd-segment__item" aria-pressed={view === "agenda"} onClick={() => setView("agenda")}><Icon name="calendar" size={15} />{S.agenda.agenda}</button>
              <button type="button" className="cd-segment__item" aria-pressed={view === "table"} onClick={() => setView("table")}><Icon name="menu" size={15} />{S.agenda.table}</button>
            </span>
          </div>
          {view === "agenda" ? (
            <div className="cd-hunt">
              <SearchAgenda ctx={ctx} rows={rows} staffName={staffName} onOpen={setOpenId} onTable={() => setView("table")} />
              {slicePanel}
            </div>
          ) : (
            <>
              <Panel title={S.table.caption} count={rows.length}>
                <DataTable caption={S.table.caption} columns={columns} rows={rows} rowKey={(row) => row.id} sort={sort} onSort={setSort} onOpen={(row) => setOpenId(row.id)} empty={<p className="cd-muted">{S.table.empty}</p>} rowTone={(row) => (row.overdue ? "attention" : undefined)} />
              </Panel>
              {slicePanel}
            </>
          )}
        </>
      ) : <EmptyState icon="search" title={S.empty} text={S.emptyLead} action={addButton} />}
      {openKpi ? (
        <DrillPanel title={S.kpi[openKpi]} kicker={S.title} count={count(openKpi)} onClose={drills[openKpi].hide} full={{ link: boardLink(openKpi), section: t.nav.deals, from: S.title }}>
          <DrillList items={drillItems(openKpi)} label={S.kpi[openKpi]} />
        </DrillPanel>
      ) : null}
      {open ? <OpportunityDrawer key={open.id} ctx={ctx} view={open} onClose={() => setOpenId(null)} /> : null}
      {adding ? <ProspectDrawer ctx={ctx} onClose={() => setAdding(false)} onCreated={(id) => { setAdding(false); setOpenId(id); }} /> : null}
    </>
  );
}

/** the agenda of the own search: the companies in work by the date of their next step (overdue · today · 7 days · later · no step) */
function SearchAgenda({ ctx, rows, staffName, onOpen, onTable }: {
  ctx: Ctx; rows: FunnelView[]; staffName: (id: string | null) => string; onOpen: (id: string) => void; onTable: () => void;
}) {
  const S = useSearchText();
  const n = useKitNumbers();
  const said = useSaid();
  const due = useDue(ctx);
  const zone = ctx.state.config.timezone;
  const today = toZoned(ctx.now, zone).date;
  const live = rows.filter(isLive);
  const closed = rows.length - live.length;
  const bucketOf = (row: FunnelView): Bucket => {
    if (!row.nextAction || row.nextDue === null) return "none";
    if (row.overdue || row.nextDue < ctx.now) return "late";
    if (toZoned(row.nextDue, zone).date === today) return "today";
    return row.nextDue - ctx.now <= WEEK ? "week" : "later";
  };
  const groups = BUCKETS.map((key) => ({ key, rows: live.filter((row) => bucketOf(row) === key).sort((x, y) => (x.nextDue ?? Infinity) - (y.nextDue ?? Infinity)) })).filter((group) => group.rows.length);
  return (
    <section className="cd-hunt__agenda" aria-label={S.agenda.title}>
      <header className="cd-hunt__head">
        <h2>{S.agenda.title} <span>{n.number(live.length)}</span></h2>
        <p>{S.agenda.lead}</p>
      </header>
      {groups.length ? groups.map((group) => (
        <div key={group.key} className={`cd-hunt__bucket is-${group.key}`}>
          <h3>{S.agenda.buckets[group.key]} <span>{n.number(group.rows.length)}</span></h3>
          <ul>
            {group.rows.map((row) => (
              <li key={row.id}>
                <button type="button" className="cd-hunt__item" onClick={() => onOpen(row.id)}>
                  <span className="cd-hunt__who">
                    <b>{row.company || row.person || "—"}</b>
                    <span>{[placeOf(row), row.segment].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="cd-hunt__stage"><LaneChip lane={row.lane} /><small>{S.agenda.finder}: {staffName(row.initiatorId)}</small></span>
                  <span className="cd-hunt__next">
                    {row.nextAction ? <b>{said(row.nextAction)}</b> : <span className="cd-muted">—</span>}
                    {row.nextDue ? <small>{due(row.nextDue)}</small> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )) : <p className="cd-muted">{S.agenda.none}</p>}
      {closed ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={onTable}>{S.agenda.closed(n.number(closed))}</button> : null}
    </section>
  );
}
