import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import type { CommercialAnalytics } from "@/components/commercial-desk/commercial-analytics";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import type { ExecKpi, ExecReport, ExecTasks } from "@/components/commercial-desk/executive-data";

/**
 * THE DEMONSTRATION'S EXECUTIVE ANSWER (OWNER preview without a server, RM 10.12.2026) — the SAME shape as GET /v1/desk/executive, so the
 * screen the OWNER reviews is the screen the working cabinet draws. What the demonstration's own record holds is counted from it
 * (enquiries, viewings, offers, leases, tasks); what it does not hold yet (the Active Leasing funnel, brokers, potential rent, budgets)
 * is a fixed TEST figure. The answer carries `demo: true` and the screen marks every figure as test data.
 *
 * next.config.ts replaces this file in the production edition (src/editions/production/desk-executive-demo.ts → null): no invented
 * figure ever ships.
 */
type Counts = { next: number; overdue: number; result: number; reply: number };
export type ExecDemoInput = {
  now: number; days: number; all: boolean;
  current: CommercialAnalytics["current"]; previous: CommercialAnalytics["previous"]; bySource: CommercialAnalytics["bySource"];
  mine: Counts; team: Counts;
};

const at = (now: number): DataStatusView => ({ status: "confirmed", reason: null, asOf: now });
const kpi = (value: number, now: number, link: DeskLink): ExecKpi => ({ value, dataStatus: value === 0 ? { status: "zero", reason: null, asOf: now } : at(now), link });
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function executiveDemo(input: ExecDemoInput): ExecReport | null {
  const { now, days, all, current, previous } = input;
  const d = String(days);
  const analytics = (filters: Record<string, string> = {}): DeskLink => ({ section: "analytics", filters: { view: "commercial", days: d, ...filters } });
  const period = (value: number, before: number) => ({ ...kpi(value, now, analytics()), previous: before });
  const tasks = (counts: Counts, scope: "me" | "team"): ExecTasks => ({
    next: { ...kpi(counts.next, now, { section: "tasks", filters: { scope, kind: "next" } }), overdue: counts.overdue },
    result: kpi(counts.result, now, { section: "tasks", filters: { scope, kind: "result" } }),
    deadline: kpi(scope === "me" ? 1 : 2, now, { section: "tasks", filters: { scope, kind: "deadline" } }),
    reply: kpi(counts.reply, now, { section: "tasks", filters: { scope, kind: "reply" } }),
  });
  // the funnel the demonstration's record does not hold yet: fixed test figures, consistent with each other (each stage ≤ the one before)
  const negotiations = Math.max(current.opportunities?.qualified ?? 0, 4);
  return {
    period: { from: day(now - days * 86_400_000), to: day(now), days },
    generatedAt: now,
    scope: all ? "all" : "own",
    metrics: {
      enquiries: period(current.enquiries, previous.enquiries),
      qualified: period(current.opportunities?.qualified ?? 0, previous.opportunities?.qualified ?? 0),
      viewings: period(current.held, previous.held),
      negotiations: period(negotiations, Math.max(0, negotiations - 1)),
      contracts: period(current.leases, previous.leases),
      sources: input.bySource.filter((row) => row.enquiries > 0).map((row) => ({ source: row.id, ...kpi(row.enquiries, now, analytics({ source: row.id })) })),
      deadlines: kpi(2, now, { section: "tasks", filters: { scope: all ? "team" : "me", kind: "deadline" } }),
      budgets: { value: [{ currency: "MDL", plan: 6_000_000, fact: 3_870_000, committed: 950_000, executionPct: 64.5 }, { currency: "EUR", plan: 150_000, fact: 42_000, committed: 0, executionPct: 28 }], dataStatus: at(now), link: { section: "marketing", filters: { tab: "budgets", days: d } } },
      spend: { value: { byCurrency: [{ currency: "MDL", amountMinor: 3_870_000 }, { currency: "EUR", amountMinor: 42_000 }] }, dataStatus: at(now), link: { section: "marketing", filters: { tab: "ledger", days: d } } },
      channels: { value: 4, dataStatus: at(now), link: { section: "marketing", filters: { tab: "funnel", days: d } } },
    },
    funnel: {
      contract: "active-leasing-metrics-v1",
      potential: kpi(14, now, { section: "clients" }),
      outbound: kpi(6, now, { section: "clients" }),
      enquiries: kpi(current.enquiries, now, analytics()),
      qualified: kpi(Math.max(current.opportunities?.qualified ?? 0, 7), now, analytics()),
      offers: kpi(Math.max(current.offers, 5), now, { section: "deals" }),
      negotiations: kpi(negotiations, now, { section: "deals" }),
      contracts: kpi(current.leases, now, { section: "deals" }),
      nextActions: kpi(input.team.next, now, { section: "tasks", filters: { kind: "next" } }),
      overdue: kpi(input.team.overdue, now, { section: "tasks", filters: { kind: "next", overdue: "1" } }),
      postponed: kpi(1, now, { section: "deals" }),
      clarifications: kpi(2, now, { section: "deals" }),
      brokers: kpi(3, now, { section: "clients" }),
      brokersPending: kpi(1, now, { section: "clients" }),
      brokersDisputed: kpi(1, now, { section: "clients" }),
      potentialRent: { value: { kind: "forecast", actualRevenue: false, byCurrency: [{ currency: "EUR", amountMinor: 985_000 }] }, dataStatus: at(now), link: { section: "deals" } },
    },
    tasks: { mine: tasks(input.mine, "me"), team: all ? tasks(input.team, "team") : null },
    risks: all ? {
      unanswered: kpi(current.unanswered, now, { section: "chat", filters: { status: "waiting", age: "24h" } }),
      overdue: kpi(input.team.overdue, now, { section: "tasks", filters: { kind: "next", overdue: "1" } }),
      stalled: { ...kpi(2, now, { section: "deals", filters: { stalled: "14" } }), days: 14 },
      terms: { value: null, dataStatus: { status: "off", reason: "terms_off", asOf: null }, link: { section: "properties", filters: { tab: "terms" } } },
      publication: kpi(1, now, { section: "tasks", filters: { kind: "deadline" } }),
      integrations: { ...kpi(1, now, { section: "settings", filters: { view: "integrations" } }), keys: ["linkedin"] },
    } : null,
    integrations: all ? [
      { key: "google", dataStatus: at(now - 3_600_000), link: { section: "settings", filters: { view: "integrations" } } },
      { key: "999", dataStatus: { status: "stale", reason: "older_than_30_min", asOf: now - 2 * 3_600_000 }, link: { section: "settings", filters: { view: "integrations" } } },
      { key: "linkedin", dataStatus: { status: "off", reason: "api_off", asOf: null }, link: { section: "settings", filters: { view: "integrations" } } },
    ] : null,
    demo: true,
  };
}
