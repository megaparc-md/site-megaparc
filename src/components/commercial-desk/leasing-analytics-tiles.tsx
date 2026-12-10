"use client";

import { useMemo } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { BarList, type BarRow } from "@/components/commercial-desk/charts";
import { linkTo } from "@/components/commercial-desk/drill";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt } from "@/components/commercial-desk/labels";
import { leasingAnalyticsDemo } from "@/components/commercial-desk/leasing-analytics-demo";
import { useLeasingAnalytics, type LaSlice, type LeasingAnalytics } from "@/components/commercial-desk/leasing-analytics-data";
import { useLaText } from "@/components/commercial-desk/leasing-analytics-text";
import { serverMode } from "@/components/visit-planner/remote";
import { ACQUISITION_LABEL } from "@/lib/visits/sources";

/**
 * «ГЛАВНАЯ» — the §7 / §8 tiles of «Аналитика» R2 (RM R2 assignment, 10.12.2026; session 6f): the team (who found the clients and who
 * brought them to a lease — events of the period) and the acquisition channels A–D (the cohort of the period), read from the SAME
 * contract as «Аналитика» — GET /v1/desk/leasing/analytics, the whole portfolio, the period of «Главная» (the 60-second cache of the hook
 * makes the section open at once on the same answer). No figure is counted here. Every row opens «Аналитика» with its drill-down panel
 * already open (`drill=la:emp:<id>` · `drill=la:acq:<code>`), the period kept and «Назад: Главная». The demonstration draws the same
 * contract from its own records, marked as test data (the production edition stubs it out).
 */
const ALL: LaSlice = { property: null, staff: null, source: null };
const TEAM_ROWS = 5;

export function LeasingAnalyticsTiles({ ctx, days }: { ctx: Ctx; days: number }) {
  const x = useLaText();
  const t = useDeskText();
  const lang = useDeskLang() === "ru" ? "ru" : "ro";
  const n = useKitNumbers();
  const fmt = useFmt();
  const allowed = ctx.may("analytics.read");
  const remote = useLeasingAnalytics(days, ALL, allowed, Math.floor(ctx.now / 300_000));
  const demo = useMemo(() => (serverMode || !allowed ? null : leasingAnalyticsDemo(ctx.state, ctx.now, days, ALL, { money: false })), [ctx.state, ctx.now, days, allowed]);
  if (!allowed || (serverMode && remote.state === "off")) return null;
  const data: LeasingAnalytics | null = remote.data ?? demo;
  const from = t.nav.today;
  const open = (drill: string | null) => linkTo({ section: "analytics", filters: { days: String(days), ...(drill ? { drill: `la:${drill}` } : {}) } }, { from });
  const count = (value: number) => n.number(value);

  const head = (
    <header className="cd-exec__head">
      <div className="cd-exec__heading">
        <h2 className="cd-exec__title">{x.tiles.title}</h2>
        {data && !serverMode ? <span className="cd-exec__demo"><Icon name="flag" size={14} />{x.demo}</span> : null}
      </div>
      <p className="cd-exec__lead">{x.tiles.lead}</p>
      <div className="cd-exec__action">
        <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => open(null)}>{x.tiles.all}<Icon name="arrowRight" size={14} /></button>
      </div>
    </header>
  );

  if (!data) {
    return (
      <section className="cd-exec-panel cd-la-tiles" aria-label={x.tiles.title} aria-busy={remote.state === "loading" || undefined}>
        {head}
        {remote.state === "missing" ? <p className="cd-exec__note"><Icon name="note" size={16} />{x.missing}</p> : null}
        {remote.state === "error" ? <p className="cd-exec__note is-error"><Icon name="alert" size={16} />{x.failed}<button type="button" className="cd-btn is-tertiary is-sm" onClick={remote.retry}>{x.retry}</button></p> : null}
        {remote.state === "loading" ? <span className="cd-exec-fig__skeleton is-sm" /> : null}
      </section>
    );
  }

  const d = data;
  const pct = (value: number | null) => (value === null ? "—" : n.pct(value * 100));
  const team = [...d.employees].sort((a, b) =>
    b.negotiation.contracts - a.negotiation.contracts || b.acquisition.found - a.acquisition.found || b.negotiation.open - a.negotiation.open);
  const shown = team.slice(0, TEAM_ROWS);
  const acqRows: BarRow[] = (d.acquisition?.rows ?? []).map((r) => ({
    id: r.acquisition ?? "none", label: r.acquisition ? `${r.letter} · ${ACQUISITION_LABEL[r.acquisition][lang]}` : x.sources.undetermined,
    sublabel: x.sources.acqSub(count(r.enquiries), count(r.opportunities)), value: r.potential,
  }));

  return (
    <section className="cd-exec-panel cd-la-tiles" aria-label={x.tiles.title}>
      {head}
      <div className="cd-la-tiles__grid">
        <div className="cd-la-tiles__team">
          <h3 className="cd-la-tiles__title">{x.tiles.team}<span className="cd-la__stamp">{x.asOf(n.stamp(d.asOf))}</span></h3>
          {d.scope === "own" ? <p className="cd-muted cd-muted--note">{x.employees.own}</p> : null}
          {shown.length ? (
            <div className="cd-scroll">
              <table className="cd-table cd-la__table">
                <thead>
                  <tr>
                    <th scope="col">{x.employees.person}</th><th scope="col" className="is-num">{x.employees.found}</th><th scope="col" className="is-num">{x.employees.contracts}</th>
                    <th scope="col" className="is-num">{x.employees.open}</th><th scope="col" className="is-num">{x.employees.overdue}</th><th scope="col" className="is-num">{x.employees.onTime}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((e) => (
                    <tr key={e.staffId} className="cd-la__row" onClick={() => open(`emp:${e.staffId}`)}>
                      <th scope="row"><button type="button" className="cd-la__rowbtn" onClick={(event) => { event.stopPropagation(); open(`emp:${e.staffId}`); }}>{fmt.staffName(ctx.state, e.staffId)}<Icon name="arrowRight" size={14} /></button></th>
                      <td className="is-num">{count(e.acquisition.found)}</td><td className="is-num">{count(e.negotiation.contracts)}</td><td className="is-num">{count(e.negotiation.open)}</td>
                      <td className={`is-num${e.negotiation.overdue ? " cd-la__late" : ""}`}>{e.negotiation.overdue ? <Icon name="alert" size={14} /> : null}{count(e.negotiation.overdue)}</td>
                      <td className="is-num">{pct(e.actions.onTimeShare.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="cd-muted">{x.tiles.none}</p>}
          {team.length > shown.length ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => open(null)}>{x.tiles.more(count(team.length - shown.length), t.nav.analytics)}</button> : null}
        </div>
        <div className="cd-la-tiles__sources">
          {d.acquisition ? (
            <>
              <BarList title={x.tiles.acquisition} subtitle={x.asOf(n.stamp(d.acquisition.asOf))} rows={acqRows} sort="given" format={count} status={d.acquisition.dataStatus} stamp={n.stamp} onOpen={(row) => open(`acq:${row.id}`)} />
              <p className="cd-la__reason"><Icon name="dot" size={14} /><b>{x.sources.recommenders}</b><span>{x.sources.recommendersNone}</span></p>
            </>
          ) : <p className="cd-la__reason"><Icon name="note" size={14} /><span>{x.reason.not_in_model}</span></p>}
        </div>
      </div>
    </section>
  );
}
