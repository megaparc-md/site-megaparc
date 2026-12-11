"use client";

import { useMemo } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { BarList, type BarRow } from "@/components/commercial-desk/charts";
import { linkTo } from "@/components/commercial-desk/drill";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { leasingAnalyticsDemo } from "@/components/commercial-desk/leasing-analytics-demo";
import { useLeasingAnalytics, type LaSlice, type LeasingAnalytics } from "@/components/commercial-desk/leasing-analytics-data";
import { useLaText } from "@/components/commercial-desk/leasing-analytics-text";
import { serverMode } from "@/components/visit-planner/remote";
import { ACQUISITION_LABEL } from "@/lib/visits/sources";

/**
 * «ГЛАВНАЯ» — the §7 / §8 tiles of «Аналитика» R2 (RM R2 assignment, 10.12.2026; session 6f): the acquisition channels A–D (the cohort of the period), read from the SAME
 * contract as «Аналитика» — GET /v1/desk/leasing/analytics, the whole portfolio, the period of «Главная» (the 60-second cache of the hook
 * makes the section open at once on the same answer). No figure is counted here. Every row opens «Аналитика» with its drill-down panel
 * already open (`drill=la:emp:<id>` · `drill=la:acq:<code>`), the period kept and «Назад: Главная». The demonstration draws the same
 * contract from its own records, marked as test data (the production edition stubs it out).
 * PRODUCT EXCELLENCE (OWNER 11.12, 6f): the team table left «Главная» — it repeated «Аналитика» (the same table, the same drill) and the block
 * «Команда» below (TeamPanel: now and 30 days); the panel keeps the channels A–D.
 */
const ALL: LaSlice = { property: null, staff: null, source: null };

export function LeasingAnalyticsTiles({ ctx, days }: { ctx: Ctx; days: number }) {
  const x = useLaText();
  const t = useDeskText();
  const lang = useDeskLang() === "ru" ? "ru" : "ro";
  const n = useKitNumbers();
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
      </div>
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
  const acqRows: BarRow[] = (d.acquisition?.rows ?? []).map((r) => ({
    id: r.acquisition ?? "none", label: r.acquisition ? `${r.letter} · ${ACQUISITION_LABEL[r.acquisition][lang]}` : x.sources.undetermined,
    sublabel: x.sources.acqSub(count(r.enquiries), count(r.opportunities)), value: r.potential,
  }));

  // PRODUCT EXCELLENCE (6f, 11.12): one frame, one title — the panel no longer wraps the chart card in a second card with a second heading;
  // «Вся аналитика» is the chart's own action, the note on recommenders its subtitle
  if (!d.acquisition) {
    return (
      <section className="cd-exec-panel cd-la-tiles" aria-label={x.tiles.title}>
        {head}
        <p className="cd-la__reason"><Icon name="note" size={14} /><span>{x.reason.not_in_model}</span></p>
      </section>
    );
  }
  return (
    <section className="cd-exec-chart cd-la-tiles" aria-label={x.tiles.title}>
      <BarList title={x.tiles.acquisition} rows={acqRows} sort="given" format={count} status={d.acquisition.dataStatus} stamp={n.stamp} onOpen={(row) => open(`acq:${row.id}`)}
        subtitle={<>{x.asOf(n.stamp(d.acquisition.asOf))} · {x.tiles.lead}<span className="cd-la-tiles__note"><b>{x.sources.recommenders}</b>{" "}{x.sources.recommendersNone}</span></>}
        action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => open(null)}>{x.tiles.all}<Icon name="arrowRight" size={14} /></button>} />
    </section>
  );
}
