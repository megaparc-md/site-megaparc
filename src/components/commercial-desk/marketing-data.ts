import type { DataStatusView, PlanFactView } from "@/components/commercial-desk/cards-v2";
import type { MktAttrChannel, MktCampaignStatus, MktChannel, MktLedgerKind, MktMeasure, MktMode } from "@/components/commercial-desk/marketing-text";
import type { SourceAcquisition } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — the shape of GET /v1/desk/marketing (server/assistant/src/visits/marketing.ts), ONE place for the section, its
 * demonstration (marketing-demo.ts) and nothing else. The R2 fields (10.12.2026) are optional: a server without them still answers, the
 * screen then draws what it has and says «нет данных» where a figure is missing — never a figure of its own.
 *  · dataStatus — the Desk's one data status (cards-v2.tsx) on every figure, channel, campaign and the attribution;
 *  · budget.planFact — the plan-fact of an APPROVED budget (null for a proposal); budget.entryIds / entryCount — the operations the budget
 *    itself counts (its drill-down: the Desk never repeats the server's rule);
 *  · finance.planFactByCurrency — the approved budgets of the period, ONE ROW A CURRENCY: currencies are never added.
 */
export type Currency = "MDL" | "EUR";
export type Basis = "manual" | "utm" | "auto";
export type Funnel = { leads: number; qualified: number; viewingsScheduled: number; viewingsHeld: number; negotiations: number; won: number; lost: number };
export type Figure = {
  value: number | null; currency: Currency | null; basis: "original" | "nbm" | null; reason: string | null; have?: number; of?: number;
  dataStatus?: DataStatusView;
};
export type Money = { byCurrency: { currency: Currency; amountMinor: number }[]; consolidatedMdl: number | null; missingRate: number } | null;
export type Campaign = {
  id: string; channel: MktChannel; object: string; name: string; status: MktCampaignStatus; startsOn: string | null; endsOn: string | null; externalRef: string | null;
  viewsBase: number | null; viewsBaseAt: number | null; note: string | null; version: number; createdBy: string; createdAt: number; updatedAt: number; archivedAt: number | null;
};
export type ChannelRow = {
  id: MktChannel; mode: MktMode; leadsFrom: "auto" | "utm" | "manual"; utmPending: boolean; campaigns: number;
  detail: { okAt?: number | null; paidWrites?: boolean; status?: string; ga4?: string; utm?: string };
  dataStatus?: DataStatusView;
};
export type CostKey = "perEnquiry" | "perQualified" | "perViewingScheduled" | "perViewingHeld" | "perNegotiation" | "cac";
export type ResultKey = "contractRent12m" | "forecastMargin" | "actualRevenue" | "actualMargin" | "marketingCosts" | "resultAfterMarketing" | "marketingCostRatio" | "cac" | "romiForecast" | "romiActual" | "paybackMonths";
export type Results = Record<ResultKey, Figure> & { deals: number };
export type Budget = {
  id: string; name: string; channel: MktChannel | null; campaignId: string | null; object: string | null; currency: Currency; amountMinor: number; periodFrom: string; periodTo: string;
  rules: { turboWeek1?: boolean; autoRenew?: false; note?: string } | null; status: "proposed" | "approved" | "revoked"; version: number;
  proposedName: string | null; proposedAt: number; decisionBy: string | null; decisionOn: string | null; decisionBasis: string | null; revokeNote: string | null; revokeOn: string | null;
  spent: number | null; committed: number | null; remainder: number | null; forecast: number | null; days: { total: number; elapsed: number }; otherCurrency: boolean; over: boolean; forecastOver: boolean;
  planFact?: PlanFactView | null;
  entryIds?: string[]; entryCount?: number;
};
export type Entry = {
  id: string; kind: MktLedgerKind; channel: MktChannel; campaignId: string | null; currency: Currency; amountMinor: number; occurredOn: string; fxRateE4: number | null; fxOn: string | null;
  source: string; extKey: string | null; ref: string | null; note: string | null; reversesId: string | null; reversedBy: string | null; byName: string | null; createdAt: number;
  /** the OWNER's decision the movement rests on (required for a top-up, a commitment and a spend above zero) */
  goOn?: string | null; goBasis?: string | null;
};
export type DealFigure = { amountMinor: number; currency: Currency; asOf: string; fxRateE4: number | null; fxOn: string | null; basis: string; at: number } | null;
/**
 * One won deal of the period's cohort — the deal register (the contract sum is the deal's fact, RM 10.12.2026). A client of active search,
 * a partner or a recommendation (B / C / D) has no marketing attribution: channel, campaign and basis null, its acquisition group named;
 * such a deal is in no channel's and no totals' result or ROMI (the server's rule).
 */
export type Deal = {
  opportunityId: string; clientId: string; property: string; unit: string | null; closedAt: number | null; channel: MktAttrChannel | null; campaignId: string | null; basis: Basis | null;
  acquisition?: SourceAcquisition;
  figures: Record<MktMeasure, DealFigure>; corrections: number;
};
export type ChannelMoney = {
  channel: MktChannel; spend: Money; topups: Money; commitmentsOpen: Money;
  balance: { amountMinor: number; currency: Currency; at: number | null; on: string | null; source: "api" | "manual" } | null;
  costs: Record<CostKey, Figure>; results: Results;
  dataStatus?: DataStatusView; balanceStatus?: DataStatusView;
};
export type CampaignMoney = {
  campaignId: string; spend: Money; adViews: { count: number; from: number | null; to: number | null; dataStatus?: DataStatusView } | null; perAdView: Figure;
  /** LinkedIn only: the Page's impressions and clicks for the campaign key, and the spend per click and per thousand impressions */
  impressions?: number | null; clicks?: number | null; perClick?: Figure; perMille?: Figure;
  dataStatus?: DataStatusView;
};
/** one currency's plan-fact over the approved budgets of the period (the server's sums — the Desk adds nothing) */
export type PlanFactRow = PlanFactView & { currency: Currency; budgets: number; known: number; budgetIds: string[] };
export type Finance = {
  channels: ChannelMoney[];
  campaigns: CampaignMoney[];
  totals: { spend: Money; topups: Money; commitmentsOpen: Money; costs: Record<CostKey, Figure>; results: Results; dataStatus?: DataStatusView };
  deals: Deal[]; budgets: Budget[]; ledger: Entry[]; ledgerTruncated: boolean;
  planFactByCurrency?: PlanFactRow[];
};
export type AttributionRow = Funnel & { channel: MktAttrChannel; object: string | null; campaignId: string | null };
export type MktState = {
  period: { from: string; to: string; days: number; today: string };
  /** prepare = the administrator's campaigns; draft = a manager's own drafts for the assigned objects; attribute = the source of a card held in full */
  can: { prepare: boolean; draft?: boolean; attribute?: boolean; finance: boolean; record: boolean; approve: boolean };
  channels: ChannelRow[];
  campaigns: Campaign[];
  attribution: {
    rows: AttributionRow[]; byChannel: (Funnel & { channel: MktAttrChannel })[]; bases: Record<Basis, number>; corrected?: number; utm: boolean; truncated: boolean;
    dataStatus?: DataStatusView;
  };
  own: Funnel;
  journal: { at: number; action: string; detail: string; staffName: string | null }[];
  finance?: Finance;
  /** the demonstration's answer (marketing-demo.ts): every figure is test data, nothing can be written */
  demo?: true;
};

export const emptyFunnel = (): Funnel => ({ leads: 0, qualified: 0, viewingsScheduled: 0, viewingsHeld: 0, negotiations: 0, won: 0, lost: 0 });
/** the funnel of a set of rows (a campaign's rows of the attribution, a channel's) — counts only, never money */
export function funnelOf(rows: Funnel[]): Funnel {
  const sum = emptyFunnel();
  for (const row of rows) for (const key of Object.keys(sum) as (keyof Funnel)[]) sum[key] += row[key];
  return sum;
}
