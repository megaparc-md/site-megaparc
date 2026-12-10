import type { LaSlice, LeasingAnalytics } from "@/components/commercial-desk/leasing-analytics-data";
import type { DeskState } from "@/components/visit-planner/store";

/**
 * PRODUCTION EDITION STUB (session 6f, 10.12.2026) — next.config.ts aliases the demonstration's «Аналитика» R2 answer (test figures) to
 * this file in the production edition: no test figure ever ships; the working cabinet reads GET /v1/desk/leasing/analytics.
 */
export function leasingAnalyticsDemo(state: DeskState, now: number, days: number, slice: LaSlice, rights: { money: boolean }): LeasingAnalytics | null {
  void state; void now; void days; void slice; void rights;
  return null;
}
