"use client";

import { useCallback, useEffect, useState } from "react";
import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import { deskRequest } from "@/components/visit-planner/remote";

/**
 * «Главная» руководителя — the ONE data source of the executive overview: GET /v1/desk/executive (6f, server
 * feature/desk-executive-2026-12-10 @ 1da50b5a, in the chain feature/chain-active-leasing-2026-12-10). Its leasing figures are Codex's
 * active-leasing-metrics-v1 read through one function on the server — the cabinet never counts them again (OWNER directive 10.12.2026:
 * one model of metrics). Every figure comes as { value, dataStatus, link }: the status is the Desk's one vocabulary (cards-v2.tsx), the
 * link the navigation contract (nav-state.ts). A figure the viewer's roles may not read is ABSENT (the server's protection) — the
 * cabinet draws nothing for it, never a zero.
 *
 * Not in this answer, by the server's design: the portfolio, availability and occupancy — the website's published register
 * (DeskProperty.portfolio, the same the visitor sees). Proposed to 6f (10.12): `funnel.potentialRent` (Codex's potentialRent —
 * { kind: "forecast", actualRevenue: false, byCurrency }) and the marketing figures of 86 in the shapes below.
 */
export type ExecKpi = { value: number | null; dataStatus: DataStatusView; link: DeskLink };
export type ExecPeriodKpi = ExecKpi & { previous: number | null };
export type ExecSourceKpi = ExecKpi & { source: string };
export type ExecMoney = { currency: string; amountMinor: number };
/** a currency row of the forecast rent (Codex byCurrency in minor units, with the count of its opportunities; currencies are never added) */
export type ExecRentRow = ExecMoney & { opportunities?: number };
/** potential rent — a FORECAST of the active opportunities' offered monthly rent, never actual revenue (Codex contract §6) */
export type ExecRent = { value: { kind: "forecast"; actualRevenue: false; byCurrency: ExecRentRow[] } | null; dataStatus: DataStatusView; link: DeskLink };
/** «Маркетинг и финансы» (86): the approved budgets' plan-fact in one currency each, the spend by currency, the channels in work */
export type ExecBudgets = { value: { currency: string; plan: number; fact: number | null; committed: number | null; executionPct: number | null }[] | null; dataStatus: DataStatusView; link: DeskLink };
export type ExecSpend = { value: { byCurrency: ExecMoney[] } | null; dataStatus: DataStatusView; link: DeskLink };
export type ExecChannels = { value: number | null; dataStatus: DataStatusView; link: DeskLink };
export type ExecTasks = { next: ExecKpi & { overdue: number }; result: ExecKpi; deadline: ExecKpi | null; reply: ExecKpi };
export type ExecIntegration = { key: "google" | "999" | "linkedin"; dataStatus: DataStatusView; link: DeskLink };

export type ExecReport = {
  period: { from: string; to: string; days: number };
  generatedAt: number;
  scope: "all" | "own";
  metrics: {
    enquiries: ExecPeriodKpi; qualified: ExecPeriodKpi; viewings: ExecPeriodKpi; negotiations: ExecPeriodKpi; contracts: ExecPeriodKpi;
    sources: ExecSourceKpi[]; deadlines: ExecKpi | null;
    budgets?: ExecBudgets; spend?: ExecSpend; channels?: ExecChannels;
  };
  funnel: {
    contract: string | null;
    potential: ExecKpi; outbound: ExecKpi; enquiries: ExecKpi; qualified: ExecKpi; offers: ExecKpi; negotiations: ExecKpi; contracts: ExecKpi;
    nextActions: ExecKpi; overdue: ExecKpi; postponed: ExecKpi; clarifications: ExecKpi; brokers: ExecKpi;
    /** the brokers' clients waiting for attribution and in dispute (Codex brokerClients.pending / .disputed) — when the server passes them */
    brokersPending?: ExecKpi; brokersDisputed?: ExecKpi;
    potentialRent?: ExecRent;
  };
  tasks: { mine: ExecTasks; team: ExecTasks | null };
  risks: {
    unanswered: ExecKpi; overdue: ExecKpi; stalled: ExecKpi & { days: number }; terms: ExecKpi; publication: ExecKpi | null;
    integrations: ExecKpi & { keys: string[] };
  } | null;
  integrations: ExecIntegration[] | null;
  /** the demonstration's test figures (OWNER preview without a server): every figure on the screen is marked as test data */
  demo?: true;
};

export type ExecRemote = { state: "loading" | "ok" | "disabled" | "error"; data: ExecReport | null; hidden: boolean; retry: (() => void) | null };

/**
 * The executive answer for the period: «loading» until the first answer, «disabled» while the route is not on this server (404),
 * hidden for a role the server refuses (403), «error» with a retry otherwise. Read again when the period changes and every five
 * minutes (`tick`) — never on every render.
 */
export function useExecutive(days: number, enabled: boolean, tick: number): ExecRemote {
  const [remote, setRemote] = useState<Omit<ExecRemote, "retry"> & { retry: boolean }>({ state: "loading", data: null, hidden: false, retry: false });
  const read = useCallback(() => deskRequest<ExecReport>("GET", `/v1/desk/executive?days=${days}`, undefined, "Desk").then((answer) => {
    if ("data" in answer) setRemote({ state: "ok", data: answer.data, hidden: false, retry: false });
    else if (answer.status === 404) setRemote({ state: "disabled", data: null, hidden: false, retry: false });
    else if (answer.status === 403) setRemote({ state: "error", data: null, hidden: true, retry: false });
    else setRemote((current) => ({ state: current.data ? "ok" : "error", data: current.data, hidden: false, retry: true }));
  }), [days]);
  useEffect(() => { if (enabled) void read(); }, [enabled, read, tick]);
  const retry = useCallback(() => { setRemote((current) => ({ ...current, state: "loading", retry: false })); void read(); }, [read]);
  return { ...remote, retry: remote.retry ? retry : null };
}
