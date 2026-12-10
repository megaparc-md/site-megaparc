"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { Metric, SourceSlot, type SlotState } from "@/components/commercial-desk/dashboard";
import { useDashText } from "@/components/commercial-desk/dashboard-text";
import { useGaText, type GaText } from "@/components/commercial-desk/google-analytics-text";
import { Icon } from "@/components/commercial-desk/icons";
import { propertyLabel, useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { Panel } from "@/components/commercial-desk/ui";
import { deskRequest, serverMode } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — «Сайт и поиск» in «Аналитика» (session 6f, 09.12.2026): the figures the server reads from the EXISTING Google
 * resources (GA4 property, Search Console domain property) and keeps in its own cache — GET /v1/desk/analytics, right analytics.read.
 * Read once when the section opens, never polled; no «refresh now» (the server synchronises with Google once an hour).
 *
 *  · every table names its own period and says when it is out of date; «today» is always marked incomplete;
 *  · a figure Google did not give is «—», never 0; visitors are Google's own count per period and per property — never added;
 *  · Moscova 20 first in the properties; search clicks are never presented as visits;
 *  · the technical details (service account, codes, quota) only reach the administrator — the server sends them to ads.manage alone.
 * Without the server (the demonstration) the block says there is no Google data — no invented figures.
 */
type Payload = { dims: string[]; mets: string[]; rows: [string[], (number | null)[]][]; rowCount: number; thresholded?: boolean; otherRow?: boolean; sampled?: boolean; hidden?: number };
type Report = { source: string; status: string; start: string | null; end: string | null; syncedAt: number | null; stale: boolean; incomplete: boolean; data: Payload | null };
type GaBlock = { start: string; end: string; syncedAt: number | null; stale: boolean; sessions: number | null; users: number | null; views: number | null; keyEvents: number | null; engagementRate: number | null };
type SearchBlock = { start: string; end: string; syncedAt: number | null; stale: boolean; clicks: number | null; impressions: number | null; ctr: number | null; position: number | null };
type Quota = { consumed?: number; remaining?: number };
type Diagnostics = {
  property: string | null; site: string | null; serviceAccount: string | null; problem?: string | null; calls?: number | null; checkedAt?: number | null;
  check?: { missing: Record<string, string[]>; incompatible: Record<string, string[]> } | null;
  quota?: { tokensPerDay?: Quota } | null;
  search?: { sites: { siteUrl: string; permissionLevel: string }[] | null; problem?: string } | null;
  problems?: { key: string; status: string; problem: string }[];
};
type GoogleAnswer = {
  status: "not_configured" | "key_invalid" | "disabled" | "never" | "ok" | "stale" | "error";
  reason: string | null;
  summary: { ga4: GaBlock | null; ga4Previous: GaBlock | null; search: SearchBlock | null } | null;
  reports: Record<string, Report>;
  syncedAt: number | null; searchSyncedAt: number | null; attemptedAt: number | null;
  diagnostics?: Diagnostics;
};
type Remote = { state: SlotState; data: GoogleAnswer | null; hidden: boolean; retry: boolean };

const STATE: Record<GoogleAnswer["status"], SlotState> = { not_configured: "not_configured", key_invalid: "error", disabled: "disabled", never: "no_data", ok: "ok", stale: "stale", error: "error" };
const LOOKER = "https://lookerstudio.google.com/reporting/6772e072-ba34-497f-9c40-02805f5387e4";
const SHOWN = 12;
const PROPERTY = "customEvent:property_id";
const FIRST = "moscova-20";
/** the property columns: each a set of the catalogue's events, added as event counts (counts add up; visitors never do) */
const GROUPS = {
  views: ["page_view"], plans: ["floorplan_view"], terms: ["rental_terms_view"], documents: ["leasing_pack_download"],
  contacts: ["phone_click", "email_click", "telegram_click", "route_click"], media: ["video_start", "tour_open"],
  requests: ["visit_request_submitted"], leads: ["generate_lead"],
} as const;
type Group = keyof typeof GROUPS;
const GROUP_KEYS = Object.keys(GROUPS) as Group[];

/** null stays null: an unknown part makes the sum unknown */
const add = (a: number | null | undefined, b: number | null) => (a === null || b === null ? null : (a ?? 0) + b);
const blank = (value: string | undefined) => !value || value === "(not set)";
const usable = (report: Report | undefined): report is Report & { data: Payload } => Boolean(report?.data);

function useGoogle(label: string) {
  const [remote, setRemote] = useState<Remote>({ state: serverMode ? "loading" : "not_configured", data: null, hidden: false, retry: false });
  const read = useCallback(() => deskRequest<GoogleAnswer>("GET", "/v1/desk/analytics", undefined, label).then((answer) => {
    if ("data" in answer) setRemote({ state: STATE[answer.data.status] ?? "error", data: answer.data, hidden: false, retry: false });
    // the route does not exist before the server release — «not connected», not a failure
    else if (answer.status === 404) setRemote({ state: "not_configured", data: null, hidden: false, retry: false });
    else if (answer.status === 403) setRemote({ state: "error", data: null, hidden: true, retry: false });
    else setRemote({ state: "error", data: null, hidden: false, retry: true });
  }), [label]);
  useEffect(() => { if (serverMode) void read(); }, [read]);
  const retry = () => { setRemote((current) => ({ ...current, state: "loading", retry: false })); void read(); };
  return { remote, retry };
}

export function GoogleSection({ ctx }: { ctx: Ctx }) {
  const d = useDashText();
  const s = d.site;
  const g = useGaText();
  const fmt = useFmt();
  const { remote, retry } = useGoogle(s.title);
  const [days, setDays] = useState<28 | 7>(28);
  if (remote.hidden) return null;
  const data = remote.data;
  const ga = data?.summary?.ga4 ?? null;
  const prev = data?.summary?.ga4Previous ?? null;
  const search = data?.summary?.search ?? null;
  const reports = data?.reports ?? {};
  const n = numbers(fmt);
  const range = (block: { start: string | null; end: string | null }) => (block.start && block.end ? g.range(fmt.dayNumeric(block.start), fmt.dayNumeric(block.end)) : null);
  const vs = (current: number | null, before: number | null) => (current !== null && before !== null && before > 0 ? s.vsPrev(n.change.format((current - before) / before)) : undefined);
  const status = data?.status;
  const note = !serverMode ? s.demo
    : remote.state === "not_configured" ? s.notConfiguredNote
    : status === "disabled" ? s.disabledNote
    : status === "key_invalid" || status === "never" ? s.status[status]
    : status === "stale" || status === "error" ? `${data?.reason ? s.reason[data.reason] ?? s.reason.other : s.reason.other} ${s.nextTry}`.trim()
    : undefined;
  const week = figureOf(reports.overview_d7, "sessions");
  const today = figureOf(reports.overview_today, "sessions");
  const has = Boolean(ga || search);
  const updated = data?.syncedAt ? s.updated(fmt.stamp(ctx.state, data.syncedAt)) : null;
  return (
    <section id="google" className="cd-google" aria-label={s.title}>
      <SourceSlot
        title={s.title}
        state={remote.state}
        note={note}
        aside={g.lead}
        onRetry={remote.retry ? retry : undefined}
        how={[[s.ga, s.howGa], [s.search, s.howSearch], [s.engagement, s.howEngagement], [s.position, s.howPosition], [s.clicks, g.clicksNote]]}
      >
        {has ? (
          <div className="cd-dash__pair">
            <section className="cd-dash__block" aria-label={s.ga}>
              <h3 className="cd-dash__subhead">{s.ga}{ga ? <span>{range(ga)}</span> : null}</h3>
              {ga ? (
                <div className="cd-dash__metrics">
                  <Metric label={s.sessions} value={n.int(ga.sessions)} sub={vs(ga.sessions, prev?.sessions ?? null)} />
                  <Metric label={s.users} value={n.int(ga.users)} sub={vs(ga.users, prev?.users ?? null)} />
                  <Metric label={s.keyEvents} value={n.int(ga.keyEvents)} sub={vs(ga.keyEvents, prev?.keyEvents ?? null)} />
                  <Metric label={s.engagement} value={ga.engagementRate === null ? null : n.percent.format(ga.engagementRate)} />
                </div>
              ) : <p className="cd-muted">{d.states.noData}</p>}
              {week !== null || today !== null ? (
                <p className="cd-muted cd-dash__source">{[week === null ? null : g.week(fmt.number(week)), today === null ? null : g.today(fmt.number(today))].filter(Boolean).join(" · ")}</p>
              ) : null}
              {updated ? <p className="cd-muted cd-dash__source">{updated}</p> : null}
            </section>
            <section className="cd-dash__block" aria-label={s.search}>
              <h3 className="cd-dash__subhead">{s.search}{search ? <span>{range(search)}</span> : null}</h3>
              {search ? (
                <div className="cd-dash__metrics">
                  <Metric label={s.clicks} value={n.int(search.clicks)} />
                  <Metric label={s.impressions} value={n.int(search.impressions)} />
                  <Metric label={s.ctr} value={search.ctr === null ? null : n.percent.format(search.ctr)} />
                  <Metric label={s.position} value={search.position === null ? null : n.decimal.format(search.position)} />
                </div>
              ) : <p className="cd-muted">{d.states.noData}</p>}
              {search?.syncedAt ? <p className="cd-muted cd-dash__source">{s.updated(fmt.stamp(ctx.state, search.syncedAt))}</p> : null}
            </section>
          </div>
        ) : null}
        {has ? <p className="cd-dash__source"><a className="cd-btn is-tertiary is-sm" href={LOOKER} target="_blank" rel="noopener noreferrer"><span>{g.looker}</span><Icon name="external" size={15} /></a> <span className="cd-muted">{g.lookerNote}</span></p> : null}
      </SourceSlot>
      {data?.diagnostics ? <Technical ctx={ctx} answer={data} diagnostics={data.diagnostics} /> : null}
      {has ? (
        <>
          <div className="cd-toolbar">
            <div className="cd-segment" role="group" aria-label={g.period}>
              {([28, 7] as const).map((value) => <button key={value} type="button" className="cd-segment__item" aria-pressed={days === value} onClick={() => setDays(value)}>{g.days(value)}</button>)}
            </div>
          </div>
          <Properties report={reports[`properties_d${days}`]} users={days === 28 ? reports.property_users_d28 : undefined} g={g} fmt={fmt} range={range} />
          <div className="cd-grid-half">
            <Channels report={reports.channels_d28} g={g} n={n} range={range} />
            <KeyEvents report={reports.key_events_d28} g={g} n={n} range={range} />
          </div>
          <Sources report={reports[`sources_d${days}`]} g={g} n={n} range={range} />
          <Queries report={reports.search_queries} g={g} n={n} range={range} />
          <Pages report={reports.search_pages} g={g} n={n} range={range} />
        </>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ figures */

type Numbers = ReturnType<typeof numbers>;
function numbers(fmt: Fmt) {
  return {
    percent: new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 1 }),
    change: new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }),
    decimal: new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    int: (value: number | null | undefined) => (value === null || value === undefined ? null : fmt.number(value)),
    cell: (value: number | null | undefined) => (value === null || value === undefined ? "—" : fmt.number(value)),
  };
}

/** a figure of a one-row report — null when Google gave none (never 0 for «no data») */
function figureOf(report: Report | undefined, name: string): number | null {
  const p = report?.data;
  if (!p || p.dims.length || !p.rows.length) return null;
  const i = p.mets.indexOf(name);
  return i < 0 ? null : p.rows[0][1][i] ?? null;
}

/** the period of a report, «out of date» beside it; the data loss Google declared under the table */
function Frame({ title, report, g, range, lead, children }: { title: string; report: Report | undefined; g: GaText; range: (r: Report) => string | null; lead?: string; children: ReactNode }) {
  const fmt = useFmt();
  const period = report ? range(report) : null;
  // the rows Google has beyond those shown (top-N); queries withheld for privacy are said apart, never counted as a cut
  const total = report?.data ? report.data.rowCount - (report.data.hidden ?? 0) : 0;
  const limited = report?.data && total > report.data.rows.length ? g.limited(fmt.number(report.data.rows.length), fmt.number(total)) : null;
  return (
    <Panel title={title} className="cd-panelbox--table">
      <p className="cd-dash__aside">{[period, report?.stale ? g.staleMark : null].filter(Boolean).join(" · ")}{lead ? <>{period ? <br /> : null}{lead}</> : null}</p>
      {usable(report) ? children : <p className="cd-muted">{g.noData}</p>}
      {limited ? <p className="cd-muted">{limited}</p> : null}
      {report?.data?.thresholded || report?.data?.otherRow || report?.data?.sampled ? <p className="cd-muted">{g.partial}</p> : null}
    </Panel>
  );
}

function useShown<T>(rows: T[]) {
  const [all, setAll] = useState(false);
  return { rows: all ? rows : rows.slice(0, SHOWN), all, toggle: rows.length > SHOWN ? () => setAll(!all) : undefined };
}
function MoreButton({ count, all, toggle, g }: { count: number; all: boolean; toggle?: () => void; g: GaText }) {
  return toggle ? <p className="cd-dash__source"><button type="button" className="cd-btn is-tertiary is-sm" onClick={toggle}>{all ? g.less : g.more(count)}</button></p> : null;
}

/* ------------------------------------------------------------------ properties */

type PropertyRow = { slug: string; users: number | null; groups: Record<Group, number | null> };

function propertyRows(events: Payload, users: Payload | null): PropertyRow[] {
  const pi = events.dims.indexOf(PROPERTY), ei = events.dims.indexOf("eventName"), ci = events.mets.indexOf("eventCount");
  if (pi < 0 || ei < 0 || ci < 0) return [];
  const map = new Map<string, Map<string, number | null>>();
  for (const [keys, values] of events.rows) {
    const slug = blank(keys[pi]) ? "" : keys[pi];
    const byEvent = map.get(slug) ?? new Map<string, number | null>();
    byEvent.set(keys[ei], add(byEvent.get(keys[ei]), values[ci] ?? null));
    map.set(slug, byEvent);
  }
  const people = new Map<string, number | null>();
  if (users) {
    const ui = users.dims.indexOf(PROPERTY), ti = users.mets.indexOf("totalUsers");
    // one row per property from Google; «(not set)» and an empty value are the same «other pages» row
    if (ui >= 0 && ti >= 0) for (const [keys, values] of users.rows) {
      const slug = blank(keys[ui]) ? "" : keys[ui];
      people.set(slug, people.has(slug) ? null : values[ti] ?? null);
    }
  }
  const rows = [...map.entries()].map(([slug, byEvent]): PropertyRow => ({
    slug,
    // a property without a row of its own in Google's count of visitors: unknown, never 0
    users: people.get(slug) ?? null,
    groups: Object.fromEntries(GROUP_KEYS.map((group) => [group, GROUPS[group].reduce<number | null>((sum, name) => add(sum, byEvent.get(name) ?? 0), 0)])) as Record<Group, number | null>,
  }));
  const rank = (row: PropertyRow) => (row.slug === FIRST ? 0 : row.slug === "" ? 2 : 1);
  return rows.sort((a, b) => rank(a) - rank(b) || (b.groups.views ?? -1) - (a.groups.views ?? -1) || a.slug.localeCompare(b.slug));
}

function Properties({ report, users, g, fmt, range }: { report: Report | undefined; users: Report | undefined; g: GaText; fmt: Fmt; range: (r: Report) => string | null }) {
  const p = g.properties;
  const how = useDashText().how;
  const withUsers = users !== undefined;
  const rows = usable(report) ? propertyRows(report.data, usable(users) ? users.data : null) : [];
  const cell = (value: number | null) => (value === null ? "—" : fmt.number(value));
  return (
    <Frame title={p.title} report={report} g={g} range={range} lead={withUsers ? p.lead : `${p.lead} ${p.usersWeek}`}>
      {rows.length ? (
        <div className="cd-scroll">
          <table className="cd-table">
            <thead><tr>
              <th scope="col">{p.cols.property}</th>
              {withUsers ? <th scope="col" className="is-num">{p.cols.users}</th> : null}
              {GROUP_KEYS.map((group) => <th key={group} scope="col" className="is-num">{p.cols[group]}</th>)}
            </tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.slug || "other"}>
                <th scope="row">{row.slug ? propertyLabel[row.slug] ?? row.slug : p.other}</th>
                {withUsers ? <td className="is-num">{usable(users) ? cell(row.users) : "—"}</td> : null}
                {GROUP_KEYS.map((group) => <td key={group} className="is-num">{cell(row.groups[group])}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="cd-muted">{p.none}</p>}
      <details className="cd-dash__how">
        <summary>{how}</summary>
        <dl>{p.how.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
      </details>
    </Frame>
  );
}

/* ------------------------------------------------------------------ channels · key actions · sources */

function Channels({ report, g, n, range }: { report: Report | undefined; g: GaText; n: Numbers; range: (r: Report) => string | null }) {
  const c = g.channels;
  const p = report?.data;
  const ci = p ? p.dims.indexOf("sessionDefaultChannelGroup") : -1;
  const [si, ei, ki] = p ? [p.mets.indexOf("sessions"), p.mets.indexOf("engagedSessions"), p.mets.indexOf("keyEvents")] : [-1, -1, -1];
  const rows = p && ci >= 0 ? p.rows : [];
  return (
    <Frame title={c.title} report={report} g={g} range={range}>
      {rows.length ? (
        <div className="cd-scroll"><table className="cd-table">
          <thead><tr><th scope="col">{c.cols.channel}</th><th scope="col" className="is-num">{c.cols.sessions}</th><th scope="col" className="is-num">{c.cols.engagement}</th><th scope="col" className="is-num">{c.cols.keyEvents}</th></tr></thead>
          <tbody>{rows.map(([keys, values]) => {
            const sessions = values[si] ?? null, engaged = values[ei] ?? null;
            return (
              <tr key={keys[ci]}>
                <th scope="row">{c.names[keys[ci]] ?? keys[ci]}</th>
                <td className="is-num">{n.cell(sessions)}</td>
                {/* a rate of its own row (engaged ÷ visits of the same channel) — rates are never added or averaged */}
                <td className="is-num">{sessions && engaged !== null ? n.percent.format(engaged / sessions) : "—"}</td>
                <td className="is-num">{n.cell(values[ki])}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      ) : <p className="cd-muted">{c.none}</p>}
    </Frame>
  );
}

function KeyEvents({ report, g, n, range }: { report: Report | undefined; g: GaText; n: Numbers; range: (r: Report) => string | null }) {
  const k = g.keyEvents;
  const p = report?.data;
  const [ei, li, ci] = p ? [p.dims.indexOf("eventName"), p.dims.indexOf("customEvent:lead_type"), p.mets.indexOf("eventCount")] : [-1, -1, -1];
  const merged = new Map<string, number | null>();
  if (p && ei >= 0 && ci >= 0) for (const [keys, values] of p.rows) {
    const type = li >= 0 && !blank(keys[li]) ? keys[li] : "";
    const id = `${keys[ei]}:${keys[ei] === "generate_lead" && (type === "chat" || type === "visit") ? type : ""}`;
    merged.set(id, add(merged.get(id), values[ci] ?? null));
  }
  const rows = [...merged.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <Frame title={k.title} report={report} g={g} range={range} lead={k.lead}>
      {rows.length ? (
        <table className="cd-table">
          <thead><tr><th scope="col">{k.cols.action}</th><th scope="col" className="is-num">{k.cols.count}</th></tr></thead>
          <tbody>{rows.map(([id, value]) => <tr key={id}><th scope="row">{k.names[id] ?? id.split(":")[0]}</th><td className="is-num">{n.cell(value)}</td></tr>)}</tbody>
        </table>
      ) : <p className="cd-muted">{k.none}</p>}
    </Frame>
  );
}

function Sources({ report, g, n, range }: { report: Report | undefined; g: GaText; n: Numbers; range: (r: Report) => string | null }) {
  const c = g.sources;
  const p = report?.data;
  const [si, mi, ki] = p ? [p.dims.indexOf("sessionSource"), p.dims.indexOf("sessionMedium"), p.dims.indexOf("sessionCampaignName")] : [-1, -1, -1];
  const [vi, ei] = p ? [p.mets.indexOf("sessions"), p.mets.indexOf("keyEvents")] : [-1, -1];
  const all = p && si >= 0 ? p.rows : [];
  const shown = useShown(all);
  const word = (value: string | undefined) => (blank(value) ? c.notSet : value === "(other)" ? c.other : value ?? c.notSet);
  const sourceOf = (keys: string[]) => {
    if (keys[si] === "(direct)") return c.direct;
    const medium = mi >= 0 && keys[mi] && keys[mi] !== "(none)" ? keys[mi] : null;
    return medium ? `${word(keys[si])} / ${word(medium)}` : word(keys[si]);
  };
  // GA4's own words for «no campaign» are never shown as a campaign name
  const campaignOf = (keys: string[]) => (ki < 0 || blank(keys[ki]) || ["(direct)", "(organic)", "(referral)"].includes(keys[ki]) ? c.noCampaign : keys[ki] === "(other)" ? c.other : keys[ki]);
  return (
    <Frame title={c.title} report={report} g={g} range={range} lead={c.lead}>
      {all.length ? (
        <>
          <div className="cd-scroll"><table className="cd-table">
            <thead><tr><th scope="col">{c.cols.source}</th><th scope="col">{c.cols.campaign}</th><th scope="col" className="is-num">{c.cols.sessions}</th><th scope="col" className="is-num">{c.cols.keyEvents}</th></tr></thead>
            <tbody>{shown.rows.map(([keys, values], index) => (
              <tr key={`${keys.join("|")}-${index}`}>
                <th scope="row">{sourceOf(keys)}</th>
                <td>{campaignOf(keys)}</td>
                <td className="is-num">{n.cell(values[vi])}</td>
                <td className="is-num">{n.cell(values[ei])}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <MoreButton count={all.length} all={shown.all} toggle={shown.toggle} g={g} />
        </>
      ) : <p className="cd-muted">{c.none}</p>}
    </Frame>
  );
}

/* ------------------------------------------------------------------ search */

function SearchTable({ report, g, n, label, cellOf }: { report: Report & { data: Payload }; g: GaText; n: Numbers; label: string; cellOf: (key: string) => ReactNode }) {
  const q = g.queries.cols;
  const p = report.data;
  const shown = useShown(p.rows);
  const [ci, ii, ti, pi] = [p.mets.indexOf("clicks"), p.mets.indexOf("impressions"), p.mets.indexOf("ctr"), p.mets.indexOf("position")];
  return (
    <>
      <div className="cd-scroll"><table className="cd-table">
        <thead><tr><th scope="col">{label}</th><th scope="col" className="is-num">{q.clicks}</th><th scope="col" className="is-num">{q.impressions}</th><th scope="col" className="is-num">{q.ctr}</th><th scope="col" className="is-num">{q.position}</th></tr></thead>
        <tbody>{shown.rows.map(([keys, values], index) => (
          <tr key={`${keys[0]}-${index}`}>
            <th scope="row">{cellOf(keys[0] ?? "")}</th>
            <td className="is-num">{n.cell(values[ci])}</td>
            <td className="is-num">{n.cell(values[ii])}</td>
            <td className="is-num">{values[ti] === null || values[ti] === undefined ? "—" : n.percent.format(values[ti] as number)}</td>
            <td className="is-num">{values[pi] === null || values[pi] === undefined ? "—" : n.decimal.format(values[pi] as number)}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <MoreButton count={p.rows.length} all={shown.all} toggle={shown.toggle} g={g} />
    </>
  );
}

function Queries({ report, g, n, range }: { report: Report | undefined; g: GaText; n: Numbers; range: (r: Report) => string | null }) {
  const q = g.queries;
  return (
    <Frame title={q.title} report={report} g={g} range={range} lead={g.clicksNote}>
      {usable(report) && report.data.rows.length ? <SearchTable report={report} g={g} n={n} label={q.cols.query} cellOf={(key) => key} /> : <p className="cd-muted">{q.none}</p>}
      {report?.data?.hidden ? <p className="cd-muted">{q.hidden(report.data.hidden)}</p> : null}
    </Frame>
  );
}

/** a page of the site: its path, with the property's name when the address is a property's page */
function pageCell(url: string): ReactNode {
  let path = url;
  try { path = new URL(url).pathname; } catch { /* not an address — shown as Search Console gave it */ }
  const slug = path.match(/\/(?:projects|leasing)\/([a-z0-9-]+)/)?.[1];
  const name = slug ? propertyLabel[slug] : undefined;
  return name ? <><b>{name}</b> · {path}</> : path;
}

function Pages({ report, g, n, range }: { report: Report | undefined; g: GaText; n: Numbers; range: (r: Report) => string | null }) {
  const p = g.pages;
  return (
    <Frame title={p.title} report={report} g={g} range={range}>
      {usable(report) && report.data.rows.length ? <SearchTable report={report} g={g} n={n} label={p.cols.page} cellOf={pageCell} /> : <p className="cd-muted">{p.none}</p>}
    </Frame>
  );
}

/* ------------------------------------------------------------------ the administrator's technical details */

function Technical({ ctx, answer, diagnostics }: { ctx: Ctx; answer: GoogleAnswer; diagnostics: Diagnostics }) {
  const a = useGaText().admin;
  const fmt = useFmt();
  const email = diagnostics.serviceAccount ?? "—";
  const hint = answer.reason === "access_ga4" ? a.accessGa(email, diagnostics.property ?? "—")
    : answer.reason === "access_search" ? a.accessSearch(email, diagnostics.site ?? "—")
    : answer.status === "not_configured" || answer.status === "key_invalid" || answer.status === "disabled" ? a.hints[answer.status]
    : answer.reason ? a.hints[answer.reason] ?? a.hints.other
    : null;
  const day = diagnostics.quota?.tokensPerDay;
  const check = diagnostics.check;
  const fields = (record: Record<string, string[]> | undefined) => Object.entries(record ?? {}).map(([key, names]) => `${key}: ${names.join(", ")}`).join("; ");
  const sites = diagnostics.search?.sites;
  const rows: [string, ReactNode][] = [
    [a.account, email],
    [a.property, diagnostics.property ?? a.none],
    [a.site, diagnostics.site ?? a.none],
    [a.problem, diagnostics.problem ?? a.none],
    [a.attempt, answer.attemptedAt ? fmt.stamp(ctx.state, answer.attemptedAt) : a.none],
    [a.calls, diagnostics.calls ?? a.none],
    [a.checked, diagnostics.checkedAt ? fmt.stamp(ctx.state, diagnostics.checkedAt) : a.none],
    [a.quota, day && typeof day.remaining === "number" && typeof day.consumed === "number" ? a.quotaLeft(fmt.number(day.remaining), fmt.number(day.remaining + day.consumed)) : a.none],
  ];
  if (fields(check?.missing)) rows.push([a.missing, fields(check?.missing)]);
  if (fields(check?.incompatible)) rows.push([a.incompatible, fields(check?.incompatible)]);
  if (sites !== undefined) rows.push([a.sites, sites === null ? diagnostics.search?.problem ?? a.none : sites.length ? sites.map((site) => `${site.siteUrl} (${site.permissionLevel})`).join("; ") : a.noSites]);
  if (diagnostics.problems?.length) rows.push([a.reports, diagnostics.problems.map((item) => `${item.key}: ${item.problem}`).join("; ")]);
  return (
    <details className="cd-disclosure">
      <summary>{a.title}</summary>
      <div className="cd-dash__how">
        {hint ? <p className="cd-muted">{hint}</p> : null}
        <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
    </details>
  );
}
