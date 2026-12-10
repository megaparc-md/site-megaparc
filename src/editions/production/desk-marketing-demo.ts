import type { MktState } from "@/components/commercial-desk/marketing-data";

/**
 * PRODUCTION EDITION STUB (RM 10.12.2026) — next.config.ts aliases the demonstration's «Маркетинг и финансы» to this file in the
 * production edition: no test campaign, operation, budget or figure ever ships; the working cabinet reads GET /v1/desk/marketing.
 */
export const MARKETING_DEMO = false;
export function marketingDemo(now: number): MktState | null {
  void now;
  return null;
}
