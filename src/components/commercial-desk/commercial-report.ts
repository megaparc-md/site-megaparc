"use client";

import { useCallback, useEffect, useState } from "react";
import type { CommercialAnalytics, Figures, Row, Slice } from "@/components/commercial-desk/commercial-analytics";
import { deskRequest, serverMode } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — «Коммерческая аналитика» counted by the SERVER (GET /v1/desk/commercial, OWNER priority 4, 09.12.2026, session 6f).
 * The same figures and rows as commercialAnalytics() — the server counts them in SQL over the whole record in the viewer's own scope,
 * so in the working mode nothing depends on how much of the record the cabinet has loaded. The demonstration keeps commercialAnalytics()
 * over its own record. One read is shared for a minute by every block that asks for the same period and filters (Главная · Аналитика).
 *
 * The answer carries no client's name, contact or text; employees by id only, and the breakdown by employee only for the administrator
 * and management (null for the others — the cabinet then shows no table by employee). A median of nothing is null («—»).
 */
export type ServerFigures = Figures & { messages: number; opportunities: { created: number; qualified: number } };
type Funnel = { leads: number; qualified: number; viewingsScheduled: number; viewingsHeld: number; negotiations: number; won: number; lost: number; notTarget: number; duplicate: number };
type Speed = { n: number; medianDays: number | null };
export type CommercialReport = {
  period: { from: string; to: string; days: number };
  comparison: { from: string; to: string };
  generatedAt: number;
  /** «all» — the administrator and management; «own» — a manager: their own cards, dialogues and viewings */
  scope: "all" | "own";
  current: ServerFigures;
  previous: ServerFigures;
  bySource: Row[];
  byProperty: Row[];
  byStaff: Row[] | null;
  byDay: { date: string; enquiries: number; dialogues: number }[];
  /** the leads' funnel in the meaning of «Маркетинг и финансы» (4c) — equal to its funnel for the same period */
  leads: { current: Funnel; previous: Funnel };
  speed: { toViewing: Speed; toContract: Speed };
  waiting: { count: number; oldestMinutes: number | null };
  pipeline: { staleDays: number; stages: { stage: string; open: number; stale: number }[]; postponed: { count: number; overdue: number } };
};
export type ReportState = { status: "off" | "loading" | "ok" | "error"; data: CommercialReport | null; retry: () => void };

const TTL = 60_000;
type Answer = { data: CommercialReport } | { error: string; status: number };
const cache = new Map<string, { at: number; answer: Promise<Answer> }>();

const pathOf = (days: number, slice: Slice) => {
  const query = new URLSearchParams({ days: String(days) });
  if (slice.property) query.set("property", slice.property);
  if (slice.staff) query.set("staff", slice.staff);
  if (slice.source) query.set("source", slice.source);
  return `/v1/desk/commercial?${query.toString()}`;
};

function read(path: string, force: boolean): Promise<Answer> {
  const kept = cache.get(path);
  if (kept && !force && Date.now() - kept.at < TTL) return kept.answer;
  const answer = deskRequest<CommercialReport>("GET", path, undefined, "analytics").then((result) => {
    if (!("data" in result)) cache.delete(path);
    return result;
  });
  cache.set(path, { at: Date.now(), answer });
  return answer;
}

/**
 * the server's report for a period of `days` to today and the filters; `tick` (a minute of the cabinet's clock) reads it again when the
 * minute's copy is old. While another period or filter is being read the state is «loading» — never the figures of another query.
 * `enabled` false (a role without analytics.read: the server would refuse) — «off», the caller counts its loaded record.
 */
export function useCommercialReport(days: number, slice: Slice, tick = 0, enabled = true): ReportState {
  const path = pathOf(days, slice);
  const [shown, setShown] = useState<{ path: string; status: "ok" | "error"; data: CommercialReport | null } | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!serverMode || !enabled) return;
    let live = true;
    void read(path, again > 0).then((answer) => {
      if (live) setShown("data" in answer ? { path, status: "ok", data: answer.data } : { path, status: "error", data: null });
    });
    return () => { live = false; };
  }, [path, tick, again, enabled]);
  const retry = useCallback(() => setAgain((n) => n + 1), []);
  if (!serverMode || !enabled) return { status: "off", data: null, retry };
  if (!shown || shown.path !== path) return { status: "loading", data: null, retry };
  return { status: shown.status, data: shown.data, retry };
}

/** the server's report in the shape of commercialAnalytics(): the Desk's properties first, in their order (as rowsBy places them) */
export function fromServer(report: CommercialReport, properties: string[] = [], property: string | null = null): CommercialAnalytics {
  const ids = property ? [property] : properties;
  const byId = new Map(report.byProperty.map((row) => [row.id, row]));
  const empty = (id: string): Row => ({ id, enquiries: 0, dialogues: 0, held: 0, offers: 0, leases: 0, reply: null });
  return {
    current: report.current,
    previous: report.previous,
    inbound: [],
    bySource: report.bySource,
    byProperty: [...ids.map((id) => byId.get(id) ?? empty(id)), ...report.byProperty.filter((row) => !ids.includes(row.id))],
    byStaff: report.byStaff ?? [],
    leaseBasis: "opportunities",
    partial: [],
    previousPartial: false,
    withoutMessages: 0,
    excluded: 0,
  };
}
