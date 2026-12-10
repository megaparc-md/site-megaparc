"use client";

import { useCallback, useEffect, useState } from "react";
import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import { deskRequest, serverMode } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — «Аналитика» R2: the answer of GET /v1/desk/leasing/analytics (contract leasing-analytics-v1, session 6f; server
 * feature/leasing-analytics-al-2026-12-10). Three kinds of figures that are never mixed:
 *  · NOW — `pipeline`: the open opportunities by their current stage (the period does not apply);
 *  · EVENTS of the period — `dynamics`, `lost`, the negotiation result of an employee;
 *  · a COHORT — the opportunities created in the period and what they reached by now: `funnel`, `sources`, `origins`, `acquisition`,
 *    `segments`.
 * Every block carries its date (`asOf`) and status; `null` is «нет данных», never a zero. Every row carries `drill` (the ids of the
 * opportunities behind its count — the Desk lists them from its own records in the employee's scope) and `link` (the section with the
 * same filters). Money comes in three rows that are never added up: the forecast, the contract and the actual revenue.
 * The cabinet only presents the answer — it never counts these figures again.
 */
export type LaFigure = { value: number | null; reason: string | null };
export type LaRent = { currency: string; amountMinor: number; pairs: number };
export type LaDrill = { opportunities: string[]; more: number };
export type LaStep = { stage: string; count: number; conversion: LaFigure; link: DeskLink };
export type LaFunnel = {
  potential: number; opportunities: number; inboundClients: number; stages: LaStep[]; contracts: number; lost: number; disqualified: number;
  conversion: { potentialToContract: LaFigure }; cycleDays: number | null;
};
export type LaPoint = { t: number; value: number | null; reason?: "not_tracked" | "partial" };
export type LaSeries = { id: string; points: LaPoint[]; previous: LaPoint[]; total: number | null; previousTotal: number | null; trackedFrom: number | null; dataStatus: DataStatusView };
export type LaSharePoint = { t: number; value: number | null; reason?: string | null };
export type LaEmployee = {
  staffId: string;
  acquisition: { found: number; selfFound: number; firstContact: number; qualified: number; contracts: number; conversion: { foundToQualified: LaFigure; qualifiedToContract: LaFigure } };
  negotiation: {
    viewingsHeld: number; viewingClients: number; offers: number; activeNegotiations: number; contracts: number; lost: number; disqualified: number; open: number; overdue: number;
    potentialRent: LaRent[]; contractRent: LaRent[];
  };
  actions: { due: number; onTime: number; overdue: number; onTimeShare: LaFigure };
  transfers: { handedOver: number; received: number };
  drill: LaDrill;
  links: { results: DeskLink; opportunities: DeskLink; tasks: DeskLink; lost: DeskLink };
};
export type LaWords = { ro: string; ru: string };
export type LaCost = { value: number | null; currency: string | null; basis: string | null; reason: string | null };
export type LaSource = LaFunnel & {
  source: string | null; label: LaWords; group: string | null; channel: string | null; enquiries: number; dialogues: number;
  spend: { byCurrency: { currency: string; amountMinor: number }[] | null; consolidatedMdl: number | null; dataStatus: DataStatusView };
  costs: { perEnquiry: LaCost; perQualified: LaCost; perContract: LaCost };
  potentialRent: LaRent[]; contractRent: LaRent[]; romi: LaFigure; drill: LaDrill; link: DeskLink;
};
export type LaPipelineStage = {
  stage: string; opportunities: number; clients: number; overdue: number; withoutAction: number;
  daysInStage: { value: number | null; measured: number; reason: string | null }; drill: LaDrill; link: DeskLink;
};
export type LaReason = { reason: string; group: string; lost: number; clients: number; share: LaFigure; secondary: number; basis: { client: number; manager: number }; drill: LaDrill; link: DeskLink };
export type LaOrigin = LaFunnel & { origin: string; drill: LaDrill; link: DeskLink };
export type LaBroker = {
  brokerId: string; company: string; status: string; ownerId: string | null; referred: number; accepted: number; pending: number; disputed: number; rejected: number;
  qualified: number; contracts: number; conversion: { acceptedToContract: LaFigure }; drill: LaDrill; link: DeskLink;
};
export type LaAcquisitionRow = LaFunnel & { acquisition: "marketing" | "active_search" | "partners" | "recommendations" | null; letter: "A" | "B" | "C" | "D" | null; enquiries: number; drill: LaDrill };
export type LaSegment = LaFunnel & { segment: string | null; drill: LaDrill; link: DeskLink | null };
export type LaCampaign = {
  campaignId: string | null; name: string | null; channel: string | null; archived: boolean;
  leads: number; qualified: number; viewingsHeld: number; negotiations: number; won: number; lost: number; conversion: { leadToWon: LaFigure };
};
export type LaMoney = {
  asOf: number; neverSummed: true;
  forecast: { kind: "potential_rent_monthly"; byCurrency: LaRent[]; dataStatus: DataStatusView; link: DeskLink };
  contract: { kind: "contract_rent_12m"; byCurrency: LaRent[] | null; recorded: number | null; won: number | null; drill: LaDrill | null; dataStatus: DataStatusView; link: DeskLink | null };
  actual: { kind: "actual_revenue"; byCurrency: LaRent[] | null; recorded: number | null; lastAsOf: string | null; drill: LaDrill | null; dataStatus: DataStatusView; link: DeskLink | null };
};

export type LeasingAnalytics = {
  contract: "leasing-analytics-v1"; generatedAt: number; asOf: number;
  period: { from: string; to: string; days: number }; filters: { property: string | null; staff: string | null; source: string | null }; scope: "all" | "own";
  funnel: LaFunnel & { asOf: number; dataStatus: DataStatusView };
  stageDurations: { stage: string; days: number | null; n: number }[];
  rent: { potential: LaRent[]; contract: LaRent[]; kind: "forecast_and_contract"; actualRevenue: false; asOf: number };
  employees: LaEmployee[];
  sources: LaSource[]; sourcesTotal: LaFunnel & { enquiries: number }; sourcesAsOf: number;
  spend: { available: boolean; reason: string | null; asOf: number } & Record<string, unknown>;
  enquiries: { total: number; previousTotal: number; dialogues: number; inboundOpportunities: number; toFunnel: LaFigure; asOf: number; dataStatus: DataStatusView };
  dynamics: {
    unit: "day" | "week" | "month"; asOf: number;
    buckets: { t: number; from: string; to: string; partial: boolean }[]; previous: { t: number; from: string; to: string }[];
    series: LaSeries[]; onTimeShare: { points: LaSharePoint[]; previous: LaSharePoint[]; total: LaFigure };
  };
  pipeline: {
    asOf: number; stages: LaPipelineStage[]; open: number; dataStatus: DataStatusView;
    postponed: { opportunities: number; clients: number; contactDue: number; drill: LaDrill; link: DeskLink };
    clarifications: { opportunities: number; drill: LaDrill; link: DeskLink };
  };
  lost: {
    asOf: number; total: number; dataStatus: DataStatusView; reasons: LaReason[];
    byOutcome: { outcome: string; kind: "lost" | "disqualified"; n: number; drill: LaDrill }[];
    byStage: { stage: string; n: number; share: LaFigure; drill: LaDrill }[]; link: DeskLink;
  };
  origins: LaOrigin[]; originsAsOf: number;
  brokers: { asOf: number; rows: LaBroker[]; dataStatus: DataStatusView };
  /** R2b (783da956) — optional: an older server answers without them and the blocks say «нет данных» */
  acquisition?: { asOf: number; dataStatus: DataStatusView; rows: LaAcquisitionRow[]; recommenders: { value: null; dataStatus: DataStatusView } };
  segments?: { asOf: number; dataStatus: DataStatusView; truncated: boolean; rows: LaSegment[] };
  campaigns?: { asOf: number; dataStatus: DataStatusView; basis: "marketing_leads"; truncated: boolean; rows: LaCampaign[]; link: DeskLink | null };
  money?: LaMoney;
};

export type LaSlice = { property: string | null; staff: string | null; source: string | null };
export type LaRemote = { state: "off" | "loading" | "ok" | "missing" | "error"; data: LeasingAnalytics | null; retry: () => void };

const TTL = 60_000;
type Answer = { data: LeasingAnalytics } | { error: string; status: number };
const cache = new Map<string, { at: number; answer: Promise<Answer> }>();

export const laPath = (days: number, slice: LaSlice) => {
  const query = new URLSearchParams({ days: String(days) });
  if (slice.property) query.set("property", slice.property);
  if (slice.staff) query.set("staff", slice.staff);
  if (slice.source) query.set("source", slice.source);
  return `/v1/desk/leasing/analytics?${query.toString()}`;
};

function read(path: string, force: boolean): Promise<Answer> {
  const kept = cache.get(path);
  if (kept && !force && Date.now() - kept.at < TTL) return kept.answer;
  const answer = deskRequest<LeasingAnalytics>("GET", path, undefined, "analytics").then((result) => {
    if (!("data" in result)) cache.delete(path);
    return result;
  });
  cache.set(path, { at: Date.now(), answer });
  return answer;
}

/**
 * The analytics answer for the period and the filters. «off» — the demonstration, or a role without analytics.read (the server would
 * refuse: the page shows nothing of it); «missing» — the route is not on this server yet (404); while another period or filter is read
 * the state is «loading», never the figures of another query. `tick` (a minute of the cabinet's clock) refreshes an old copy.
 */
export function useLeasingAnalytics(days: number, slice: LaSlice, enabled: boolean, tick = 0): LaRemote {
  const path = laPath(days, slice);
  const [shown, setShown] = useState<{ path: string; state: "ok" | "missing" | "error"; data: LeasingAnalytics | null } | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!serverMode || !enabled) return;
    let live = true;
    void read(path, again > 0).then((answer) => {
      if (!live) return;
      if ("data" in answer && answer.data?.contract === "leasing-analytics-v1") setShown({ path, state: "ok", data: answer.data });
      else setShown({ path, state: "status" in answer && answer.status === 404 ? "missing" : "error", data: null });
    });
    return () => { live = false; };
  }, [path, tick, again, enabled]);
  const retry = useCallback(() => setAgain((n) => n + 1), []);
  if (!serverMode || !enabled) return { state: "off", data: null, retry };
  if (!shown || shown.path !== path) return { state: "loading", data: null, retry };
  return { state: shown.state, data: shown.data, retry };
}

/** the money of one currency row in major units (minor / 100) */
export const major = (minor: number) => minor / 100;
