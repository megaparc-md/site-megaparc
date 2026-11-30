import { proposedSchedule } from "@/data/visit-planner";
import type { DeskState } from "@/components/visit-planner/store";
import { toZoned } from "@/lib/visits/engine";

/**
 * PRODUCTION EDITION STUB (OWNER «COMMERCIAL DESK V2», 2026-11-30) — next.config.ts aliases the demonstration seed to this file in the
 * production edition: no invented person, client, visit or dialogue ever ships. The working cabinet and planner read the server.
 */
/** the number shown on the screen until the server answers with the real one */
export const refOf: (seq: number) => string = () => "…";

export function seedState(nowMs: number): DeskState {
  const config = JSON.parse(JSON.stringify(proposedSchedule)) as DeskState["config"];
  return { v: 0, seedDay: toZoned(nowMs, config.timezone).date, config, staff: [], blocks: [], clients: [], visits: [], events: [], offers: [], enquiries: [], conversations: [], messages: [], seq: 0 };
}
