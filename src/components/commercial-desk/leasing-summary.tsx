"use client";
import { useMemo, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, KpiStrip, ZeroLine, useKitNumbers, type DataStatusView, type KpiStripItem } from "@/components/commercial-desk/cards-v2";
import type { IconName } from "@/components/commercial-desk/icons";
import { linkTo } from "@/components/commercial-desk/drill";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import { useExecutive, type ExecKpi, type ExecReport } from "@/components/commercial-desk/executive-data";
import { executiveDemo } from "@/components/commercial-desk/executive-demo";
import { useExecText } from "@/components/commercial-desk/executive-text";
import { useFunnelText } from "@/components/commercial-desk/funnel-text";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { commercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import { tasksOf } from "@/components/commercial-desk/tasks";
import { serverMode } from "@/components/visit-planner/remote";

/**
 * The summary of «Клиенты» and «Переговоры» (OWNER «PRODUCT EXCELLENCE», RM 11.12.2026: «одно понятие — одно число»). It draws no figure
 * of its own: it reads THE answer of «Главная» — GET /v1/desk/executive (the leasing figures = Codex's active-leasing-metrics-v1) over the
 * period «Главная» opens on (30 days), and in the OWNER preview without a server the same demonstration answer, built from the same inputs
 * as executive.tsx demoReport. Same labels and notes as «Главная»; a figure opens the same list as there. A role the server refuses the
 * overview (or without analytics.read) sees no summary — never a second count under the same name.
 *
 * Two counts of «просрочено» exist and never share a name (live check of preview d9c99a6, 11.12): «Просрочено» of «Главная» counts the
 * CLIENTS whose next action is past due (tasksOf — the list «Требует решения» filters; the team circle for audit.read, otherwise own) — «Клиенты» shows
 * exactly that figure and opens the same list; the funnel's own count is per OPPORTUNITY (active-leasing-metrics-v1 `overdue`, the sum of
 * the stages' overdue in «Аналитика») — «Переговоры» shows it under its own name and opens the funnel table sorted by due (overdue first).
 */
export const SUMMARY_DAYS = 30;
const ALL = { property: null, staff: null, source: null };
const OFF: DataStatusView = { status: "off", reason: "not_connected", asOf: null };
/** the circle of «Просрочено» when it is the actor's own (no team circle): said in the note, since the list beside it may show the team's */
const MINE = { ru: "мои задачи", ro: "sarcinile mele" } as const;

export type SummaryKey = "negotiations" | "overdue" | "overdueDeals" | "rent" | "contracts";

/** the demonstration's answer — the same call as executive.tsx demoReport (one source for both screens) */
function demoAnswer(ctx: Ctx, days: number): ExecReport | null {
  const report = commercialAnalytics(ctx.state, ctx.now, days, ALL);
  const counts = (scope: "me" | "team") => {
    const list = tasksOf(ctx, scope);
    const next = list.filter((task) => task.kind === "next");
    return { next: next.length, overdue: next.filter((task) => task.overdue).length, result: list.filter((task) => task.kind === "result").length, reply: list.filter((task) => task.kind === "reply").length };
  };
  return executiveDemo({ now: ctx.now, days, all: ctx.may("audit.read"), current: report.current, previous: report.previous, bySource: report.bySource, mine: counts("me"), team: counts("team"), marketing: ctx.may("mkt.read") ? { money: ctx.may("fin.read") } : null });
}

/** a figure of the summary: its strip cell, and whether it is a signal (a card above zero, the zero line at zero) */
type Figure = { item: KpiStripItem; signal?: { icon: IconName; value: number | null } };

/**
 * The page's key figures as ONE strip (d5 kit A1 «KpiStrip»: no cards; the forecast «≈ · Прогноз»), the overdue signal as a card only
 * above zero (tone attention), at zero in the quiet line «В порядке: … 0» (ZeroLine). A signal without data stays in the strip and says so.
 * @example <LeasingSummary ctx={ctx} from={t.nav.clients} label="Сводка" keys={["negotiations", "overdue", "rent"]} lead={{ label: "Клиенты", value: "23", raw: 23 }} />
 */
export function LeasingSummary({ ctx, from, label, keys, lead, className }: { ctx: Ctx; from: string; label: string; keys: readonly SummaryKey[]; lead?: KpiStripItem; className?: string }) {
  const x = useExecText();
  const n = useKitNumbers();
  const allowed = ctx.may("analytics.read");
  const remote = useExecutive(SUMMARY_DAYS, serverMode && allowed, Math.floor(ctx.now / 300_000));
  const minute = Math.floor(ctx.now / 60_000);
  const demo = useMemo(() => (serverMode || !allowed ? null : demoAnswer(ctx, SUMMARY_DAYS)),
    // counted again when the record changes and once a minute — as «Главная»
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ctx.state, ctx.actor.id, minute, allowed]);
  const F = useFunnelText();
  const lang = useDeskLang() === "ru" ? "ru" : "ro";
  if (!allowed || remote.hidden) return null;
  const data = serverMode ? remote.data : demo;
  if (!serverMode && !data) return null;
  const box = `cd-summary${className ? ` ${className}` : ""}`;
  // the server is answering: the kit's skeleton cards, one a figure (never «нет данных» for a figure that is on its way)
  if (serverMode && remote.state === "loading" && !remote.data) {
    return <div className={`cd-kgrid ${box}`} role="group" aria-label={label} aria-busy="true">{keys.map((key) => <KpiCard key={key} icon="pulse" label="" value={null} loading />)}</div>;
  }
  const fallback: DataStatusView = remote.state === "disabled" ? OFF : { status: "no_data", reason: null, asOf: null };
  const go = (link: DeskLink | null | undefined) => (link ? () => linkTo(link, { from }) : undefined);
  const count = (kpi: ExecKpi | null | undefined) => (kpi && typeof kpi.value === "number" ? n.number(kpi.value) : null);
  const numberOf = (kpi: ExecKpi | null | undefined) => (kpi && typeof kpi.value === "number" ? kpi.value : null);

  const rent = data?.funnel.potentialRent;
  const parts = rent?.value?.byCurrency ?? [];
  // one currency: the amount is the figure and the currency its unit (as on «Главная»); several: one amount a line
  const amountOf = (m: (typeof parts)[number]) => { const text = n.money(m.amountMinor, m.currency); const cut = text.length - m.currency.length - 1; return text.endsWith(m.currency) && /[\s\u00a0]/.test(text.charAt(cut)) ? text.slice(0, cut) : text; };
  const rentValue: ReactNode = parts.length === 1 ? amountOf(parts[0]) : parts.length ? <>{parts.map((m) => <span key={m.currency} className="cd-exec-fig__amount">{n.money(m.amountMinor, m.currency)}</span>)}</> : null;

  const talks = data?.funnel.negotiations;
  // «Главная»'s figure (executive.tsx Ops, its default scope): the team circle when the answer carries one (audit.read), otherwise the
  // actor's own — the same answer in both modes (the demonstration answer is built from the same tasksOf counts)
  const set = data ? data.tasks.team ?? data.tasks.mine : null;
  const lateLink: DeskLink = { section: "tasks", filters: { scope: data?.tasks.team ? "team" : "me", kind: "next", overdue: "1" } };
  const late: ExecKpi | null = set ? { value: set.next.overdue, dataStatus: set.next.dataStatus, link: lateLink } : null;
  const lateNote = data && !data.tasks.team ? `${x.r2.overdueNote} · ${MINE[lang]}` : x.r2.overdueNote;
  const lateDeals = data?.funnel.overdue;
  const contracts = data?.metrics.contracts;
  const figure: Record<SummaryKey, Figure> = {
    negotiations: { item: { key: "negotiations", label: x.r2.negotiations, value: count(talks), raw: numberOf(talks), status: talks?.dataStatus ?? fallback, note: x.r2.negotiationsNote, onOpen: go(talks?.link) } },
    overdue: {
      item: { key: "overdue", label: x.r2.overdue, value: count(late), raw: numberOf(late), status: late?.dataStatus ?? fallback, note: lateNote, onOpen: go(lateLink) },
      signal: { icon: "alert", value: numberOf(late) },
    },
    overdueDeals: {
      item: { key: "overdueDeals", label: F.summary.overdue, value: count(lateDeals), raw: numberOf(lateDeals), status: lateDeals?.dataStatus ?? fallback, note: F.summary.overdueNote, onOpen: go({ section: "deals", filters: { view: "table", sort: "due" } }) },
      signal: { icon: "alert", value: numberOf(lateDeals) },
    },
    rent: { item: { key: "rent", label: x.band.rent, value: rentValue, unit: parts.length === 1 ? parts[0].currency : undefined, raw: rentValue ? undefined : null, status: rent ? rent.dataStatus : fallback, kind: "forecast", note: x.band.rentNote, onOpen: go(rent?.link ?? { section: "deals" }) } },
    contracts: { item: { key: "contracts", label: x.band.contracts, value: count(contracts), raw: numberOf(contracts), status: contracts?.dataStatus ?? fallback, note: `${x.period}: ${x.days(SUMMARY_DAYS)}`, onOpen: go(contracts?.link) } },
  };
  const chosen = keys.map((key) => figure[key]);
  const hot = chosen.filter((f) => f.signal && f.signal.value !== null && f.signal.value > 0);
  const calm = chosen.filter((f) => f.signal && f.signal.value === 0);
  // the strip: the lead, the figures, and a signal without data (it still says «нет данных» in its place)
  const strip = [...(lead ? [lead] : []), ...chosen.filter((f) => !f.signal || f.signal.value === null).map((f) => f.item)];
  return (
    <div className={`${box}${hot.length ? " has-signal" : ""}`}>
      <KpiStrip label={label} items={strip} />
      {hot.map(({ item, signal }) => (
        <KpiCard key={item.key} icon={signal!.icon} label={item.label} value={item.value} raw={item.raw} status={item.status} note={item.note} onOpen={item.onOpen} tone="attention" />
      ))}
      {calm.length ? <ZeroLine items={calm.map(({ item }) => ({ key: item.key, label: item.label, onOpen: item.onOpen }))} /> : null}
    </div>
  );
}
