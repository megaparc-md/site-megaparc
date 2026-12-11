import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import type { CommercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import type { ExecKpi, ExecReport, ExecTasks } from "@/components/commercial-desk/executive-data";
import { STALE_DAYS } from "@/components/commercial-desk/demo-metrics";
import { marketingDemo } from "@/components/commercial-desk/marketing-demo";

/**
 * THE DEMONSTRATION'S EXECUTIVE ANSWER (OWNER preview without a server, RM 10.12.2026) — the SAME shape as GET /v1/desk/executive, so the
 * screen the OWNER reviews is the screen the working cabinet draws. What the demonstration's own record holds is counted from it
 * (enquiries, viewings, offers, leases, tasks); the marketing keys are the demonstration's own «Маркетинг и финансы» answer
 * (marketing-demo.ts, 86) reduced as the server's marketingKpis reduces the section's summary — the same test figures on «Главная» and in
 * the section, the same rights (no mkt.read → no key; no fin.read → the channels only). The Active Leasing funnel, the potential rent,
 * the period's qualified clients and negotiations and the risks' counts come from ONE function, demo-metrics.ts (the mirror of the
 * server's active-leasing-metrics-v1 and of its leads, over the opportunities the board reads; commercialAnalytics hands it over as
 * `current.activeLeasing`) — never a fixed or floored figure (11.12.2026). What the demonstration's record does not hold (the broker
 * register, the publication and promotion terms) is null with «нет данных», never 0. The answer carries `demo: true` and the screen
 * marks every figure as test data.
 *
 * next.config.ts replaces this file in the production edition (src/editions/production/desk-executive-demo.ts → null): no invented
 * figure ever ships.
 */
type Counts = { next: number; overdue: number; result: number; reply: number };
export type ExecDemoInput = {
  now: number; days: number; all: boolean;
  current: CommercialAnalytics["current"]; previous: CommercialAnalytics["previous"]; bySource: CommercialAnalytics["bySource"];
  mine: Counts; team: Counts;
  /** the viewer's marketing rights: null without mkt.read (no marketing key), money = fin.read (budgets and spend) */
  marketing: { money: boolean } | null;
};

const at = (now: number): DataStatusView => ({ status: "confirmed", reason: null, asOf: now });
const kpi = (value: number, now: number, link: DeskLink): ExecKpi => ({ value, dataStatus: value === 0 ? { status: "zero", reason: null, asOf: now } : at(now), link });
/** a figure the demonstration's record does not hold: «нет данных», never 0 */
const absent = (link: DeskLink, reason = "not_in_model"): ExecKpi => ({ value: null, dataStatus: { status: "no_data", reason, asOf: null }, link });
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

type MarketingKeys = Pick<ExecReport["metrics"], "budgets" | "spend" | "channels">;
/**
 * The marketing keys as 86's marketingKpis builds them from marketingState ?summary=1, here from marketing-demo.ts: the channels in work
 * (mode ≠ off); with fin.read the budgets' plan-fact one currency a row (currencies never added) and the spend totals with their status.
 * No mkt.read, or no demonstration answer (the production edition) → no key at all; no fin.read → the money keys absent.
 */
function marketingKeys(now: number, d: string, rights: ExecDemoInput["marketing"]): MarketingKeys {
  const state = rights ? marketingDemo(now) : null;
  if (!rights || !state) return {};
  const link = (tab: string): DeskLink => ({ section: "marketing", filters: { tab, days: d } });
  const working = state.channels.filter((c) => c.mode !== "off").length;
  const keys: MarketingKeys = { channels: { value: working, dataStatus: working === 0 ? { status: "zero", reason: null, asOf: now } : at(now), link: link("funnel") } };
  const finance = rights.money ? state.finance : undefined;
  if (!finance) return keys;
  const rows = finance.planFactByCurrency ?? [];
  const live = rows.map((r) => r.dataStatus).filter((s) => s.status !== "no_data");
  const latest = live.reduce<number | null>((max, s) => (s.asOf !== null && (max === null || s.asOf > max) ? s.asOf : max), null);
  keys.budgets = {
    value: rows.length ? rows.map((r) => ({ currency: r.currency, plan: r.plan, fact: r.fact, committed: r.committed, executionPct: r.executionPct })) : null,
    dataStatus: !rows.length ? { status: "no_data", reason: "no_budgets", asOf: null } : live.length ? { status: "confirmed", reason: null, asOf: latest } : rows[0].dataStatus,
    link: link("budgets"),
  };
  keys.spend = {
    value: finance.totals.spend ? { byCurrency: finance.totals.spend.byCurrency } : null,
    dataStatus: finance.totals.dataStatus ?? (finance.totals.spend ? at(now) : { status: "no_data", reason: "no_spend", asOf: null }),
    link: link("ledger"),
  };
  return keys;
}

export function executiveDemo(input: ExecDemoInput): ExecReport | null {
  const { now, days, all, current, previous } = input;
  // the ONE count of the leasing figures (demo-metrics.ts — active-leasing-metrics-v1 over the board's opportunities); without it (an
  // older caller) the screen shows its «нет ответа» state, never invented figures
  const al = current.activeLeasing;
  if (!al) return null;
  const d = String(days);
  const analytics = (filters: Record<string, string> = {}): DeskLink => ({ section: "analytics", filters: { view: "commercial", days: d, ...filters } });
  const period = (value: number, before: number) => ({ ...kpi(value, now, analytics()), previous: before });
  const tasks = (counts: Counts, scope: "me" | "team"): ExecTasks => ({
    next: { ...kpi(counts.next, now, { section: "tasks", filters: { scope, kind: "next" } }), overdue: counts.overdue },
    result: kpi(counts.result, now, { section: "tasks", filters: { scope, kind: "result" } }),
    // the publication and promotion terms are not a record of the demonstration (the server's terms module)
    deadline: absent({ section: "tasks", filters: { scope, kind: "deadline" } }),
    reply: kpi(counts.reply, now, { section: "tasks", filters: { scope, kind: "reply" } }),
  });
  const settings: DeskLink = { section: "settings", filters: { view: "integrations" } };
  const integrations: NonNullable<ExecReport["integrations"]> = [
    { key: "google", dataStatus: at(now - 3_600_000), link: settings },
    { key: "999", dataStatus: { status: "stale", reason: "older_than_30_min", asOf: now - 2 * 3_600_000 }, link: settings },
    { key: "linkedin", dataStatus: { status: "off", reason: "api_off", asOf: null }, link: settings },
  ];
  // the risk counts the integrations the list above shows as off or stale (executive.ts: the same list, the same rule)
  const broken = integrations.filter((item) => item.dataStatus.status === "off" || item.dataStatus.status === "stale");
  return {
    period: { from: day(now - days * 86_400_000), to: day(now), days },
    generatedAt: now,
    scope: all ? "all" : "own",
    metrics: {
      enquiries: period(current.enquiries, previous.enquiries),
      // the period's leads with a qualified / a negotiated opportunity (executive.ts report.leads — never the current count of the funnel)
      qualified: period(al.leads.current.qualified, al.leads.previous.qualified),
      viewings: period(current.held, previous.held),
      negotiations: period(al.leads.current.negotiations, al.leads.previous.negotiations),
      contracts: period(current.leases, previous.leases),
      sources: input.bySource.filter((row) => row.enquiries > 0).map((row) => ({ source: row.id, ...kpi(row.enquiries, now, analytics({ source: row.id })) })),
      deadlines: absent({ section: "tasks", filters: { scope: all ? "team" : "me", kind: "deadline" } }),
      ...marketingKeys(now, d, input.marketing),
    },
    funnel: {
      contract: "active-leasing-metrics-v1",
      potential: kpi(al.potential, now, { section: "clients" }),
      outbound: kpi(al.outbound, now, { section: "clients" }),
      enquiries: kpi(current.enquiries, now, analytics()),
      qualified: kpi(al.qualified, now, analytics()),
      offers: kpi(al.offers, now, { section: "deals" }),
      negotiations: kpi(al.negotiations, now, { section: "deals" }),
      contracts: kpi(al.contracts, now, { section: "deals" }),
      nextActions: kpi(al.nextActions, now, { section: "tasks", filters: { kind: "next" } }),
      overdue: kpi(al.overdue, now, { section: "tasks", filters: { kind: "next", overdue: "1" } }),
      postponed: kpi(al.postponed, now, { section: "deals" }),
      clarifications: kpi(al.clarifications, now, { section: "deals" }),
      // the demonstration keeps no broker register: «нет данных», never a zero
      brokers: absent({ section: "clients" }),
      brokersPending: absent({ section: "clients" }),
      brokersDisputed: absent({ section: "clients" }),
      potentialRent: al.potentialRent.length
        ? { value: { kind: "forecast", actualRevenue: false, byCurrency: al.potentialRent }, dataStatus: at(now), link: { section: "deals" } }
        : { value: null, dataStatus: { status: "no_data", reason: "not_recorded", asOf: null }, link: { section: "deals" } },
    },
    tasks: { mine: tasks(input.mine, "me"), team: all ? tasks(input.team, "team") : null },
    risks: all ? {
      unanswered: kpi(al.unanswered24h, now, { section: "chat", filters: { status: "waiting", age: "24h" } }),
      overdue: kpi(input.team.overdue, now, { section: "tasks", filters: { kind: "next", overdue: "1" } }),
      stalled: { ...kpi(al.stalled, now, { section: "deals", filters: { stalled: String(STALE_DAYS) } }), days: STALE_DAYS },
      terms: { value: null, dataStatus: { status: "off", reason: "terms_off", asOf: null }, link: { section: "properties", filters: { tab: "terms" } } },
      publication: absent({ section: "tasks", filters: { kind: "deadline" } }),
      integrations: { ...kpi(broken.length, now, settings), keys: broken.map((item) => item.key) },
    } : null,
    integrations: all ? integrations : null,
    demo: true,
  };
}
