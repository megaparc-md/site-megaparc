import type { ExecReport } from "@/components/commercial-desk/executive-data";

/**
 * PRODUCTION EDITION STUB (RM 10.12.2026) — next.config.ts aliases the demonstration's executive answer to this file in the production
 * edition: no test figure of «Главная» ever ships; the working cabinet reads GET /v1/desk/executive.
 */
export type ExecDemoInput = Record<string, unknown>;
export function executiveDemo(input: ExecDemoInput): ExecReport | null {
  void input;
  return null;
}
