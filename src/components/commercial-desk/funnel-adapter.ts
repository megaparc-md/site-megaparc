import { deskRequest, deskStore, serverMode } from "@/components/visit-planner/remote";
import { clock, serverIdOf } from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import type { DeskState } from "@/components/visit-planner/store";
import type { StaffRole } from "@/lib/visits/engine";
import {
  demoAdd, demoAssign, demoClarify, demoComplete, demoEdit, demoHistory, demoInquiry, demoProspect, demoReopen, demoReschedule,
  type InquiryAnswer, type InquiryInput, type InquiryKind,
  type ActivateInput, type AddAnswer, type AddInput, type AssignInput, type CompleteAnswer, type CompleteInput, type DemoAnswer, type EditInput, type FunnelHistory, type ProspectAnswer, type ProspectInput, type RescheduleInput,
} from "@/components/commercial-desk/funnel";

/**
 * COMMERCIAL DESK — THE ONE ADAPTER of the Active Leasing funnel (Codex contract docs/ACTIVE_LEASING_API_CONTRACT.md @ bc18fc69). The board,
 * the table, the card and every form call only `funnel.*` — never a route, never the store. Two implementations behind one signature:
 *
 *  · the demonstration (no endpoint): commercial-desk/funnel.ts runs the server's operation over the browser's record — the same checks in
 *    the same order, the same refusal codes, the same journal rows — and the record is committed only when the operation succeeds;
 *  · the working mode: the contract's route; the answer is the server's (a refusal comes back as its code, a confirmation by code from
 *    Telegram is asked and the operation runs again), then the record is read again — nothing is written next to the server's answer.
 *
 * `funnelMode` says which: «off» while the server does not send the Active Leasing fields (an older server) — the earlier board stays.
 */
export type FunnelMode = "demo" | "server" | "off";
export function funnelMode(state: DeskState | null | undefined): FunnelMode {
  if (!serverMode) return "demo";
  return (state?.opportunities ?? []).some((item) => item.actionVersion !== undefined || item.needsClarification !== undefined) ? "server" : "off";
}

export type FunnelOutcome<T> = { ok: true; data: T } | { ok: false; error: string; waiting?: boolean; details?: Record<string, unknown> };
/** who acts: the demonstration checks the role the way the server's matrix does */
export type FunnelActor = { id: string; roles: readonly StaffRole[] };

const id = (value: string) => encodeURIComponent(serverIdOf(value) ?? value);
async function call<T>(method: "GET" | "POST" | "PATCH", path: string, body: unknown, label: string): Promise<FunnelOutcome<T>> {
  const answer = await deskRequest<T>(method, path, body, label, (again) => { if ("data" in again && method !== "GET") void deskStore.refresh(); });
  if ("data" in answer) {
    if (method !== "GET") await deskStore.refresh();
    return { ok: true, data: answer.data };
  }
  return { ok: false, error: answer.error, waiting: answer.waiting, ...(answer.body ? { details: answer.body } : {}) };
}
function local<T>(answer: DemoAnswer<T>): FunnelOutcome<T> {
  if (!answer.ok) return { ok: false, error: answer.error, ...(answer.details ? { details: answer.details } : {}) };
  commit(answer.state);
  return { ok: true, data: answer.data };
}

const INQUIRY_ROUTE: Record<InquiryKind, string> = { conversation: "conversations", visit: "visits", client: "clients" };

export const funnel = {
  /** POST /v1/desk/{conversations|visits|clients}/:id/funnel — the inquiry moved into the funnel, or linked to the negotiation under way
   *  (mode «link»); 409 in_funnel names that negotiation in `details` (OWNER «INQUIRY TO ACTIVE LEASING», server 34be8d75) */
  inquiry: (state: DeskState, actor: FunnelActor, kind: InquiryKind, refId: string, input: InquiryInput): Promise<FunnelOutcome<InquiryAnswer>> =>
    serverMode ? call("POST", `/v1/desk/${INQUIRY_ROUTE[kind]}/${id(refId)}/funnel`, input, "перевод в коммерческую воронку") : Promise.resolve(local(demoInquiry(state, kind, refId, input, actor, clock()))),
  /** POST /opportunities/:id/complete — result + one disposition (A next · B stage · C postpone · D close) */
  complete: (state: DeskState, actor: FunnelActor, opportunityId: string, input: CompleteInput): Promise<FunnelOutcome<CompleteAnswer>> =>
    serverMode ? call("POST", `/v1/desk/opportunities/${id(opportunityId)}/complete`, input, "результат действия") : Promise.resolve(local(demoComplete(state, opportunityId, input, actor, clock()))),
  /** POST /opportunities/:id/reschedule — a new due date with its reason; the earlier one is kept */
  reschedule: (state: DeskState, actor: FunnelActor, opportunityId: string, input: RescheduleInput) =>
    serverMode ? call<{ previousDueAt: number; dueAt: number }>("POST", `/v1/desk/opportunities/${id(opportunityId)}/reschedule`, input, "перенос срока") : Promise.resolve(local(demoReschedule(state, opportunityId, input, actor, clock()))),
  /** POST /opportunities/:id/assign — the responsible employee and the planned action move together */
  assign: (state: DeskState, actor: FunnelActor, opportunityId: string, input: AssignInput) =>
    serverMode ? call<{ ownerId: string }>("POST", `/v1/desk/opportunities/${id(opportunityId)}/assign`, input, "передача ответственного") : Promise.resolve(local(demoAssign(state, opportunityId, input, actor, clock()))),
  /** POST /opportunities/:id/clarify — a quarantined record gets its whole active state at once */
  clarify: (state: DeskState, actor: FunnelActor, opportunityId: string, input: ActivateInput) =>
    serverMode ? call<{ stage: string }>("POST", `/v1/desk/opportunities/${id(opportunityId)}/clarify`, input, "уточнение записи") : Promise.resolve(local(demoClarify(state, opportunityId, input, actor, clock()))),
  /** POST /opportunities/:id/reopen — a finished opportunity opens again with an owner, a stage, an action and a due date */
  reopen: (state: DeskState, actor: FunnelActor, opportunityId: string, input: ActivateInput) =>
    serverMode ? call<{ stage: string }>("POST", `/v1/desk/opportunities/${id(opportunityId)}/reopen`, input, "возобновление переговоров") : Promise.resolve(local(demoReopen(state, opportunityId, input, actor, clock()))),
  /** POST /v1/desk/leasing/prospects — a self-sourced tenant (409 duplicate_client · 409 duplicate_review → apart + reason) */
  prospect: (state: DeskState, actor: FunnelActor, input: ProspectInput): Promise<FunnelOutcome<ProspectAnswer>> =>
    serverMode ? call("POST", "/v1/desk/leasing/prospects", input, "потенциальный арендатор") : Promise.resolve(local(demoProspect(state, input, actor, clock()))),
  /** POST /v1/desk/clients/:id/opportunities — another property or block of a known client, with its responsible employee, first action and due date */
  add: (state: DeskState, actor: FunnelActor, clientId: string, input: AddInput): Promise<FunnelOutcome<AddAnswer>> =>
    serverMode ? call("POST", `/v1/desk/clients/${id(clientId)}/opportunities`, input, "коммерческая возможность") : Promise.resolve(local(demoAdd(state, clientId, input, actor, clock()))),
  /** PATCH /opportunities/:id — the block, category, area and forecast; the stage is refused (409 use_action_completion) */
  edit: (state: DeskState, actor: FunnelActor, opportunityId: string, input: EditInput): Promise<FunnelOutcome<{ ok: true }>> =>
    serverMode ? call("PATCH", `/v1/desk/opportunities/${id(opportunityId)}`, input, "коммерческая возможность") : Promise.resolve(local(demoEdit(state, opportunityId, input, actor, clock()))),
  /** GET /opportunities/:id/history — the journals the card draws (never rebuilt from the current fields); the server reads its own, the demonstration the record it is given */
  history: async (state: DeskState | null, opportunityId: string): Promise<FunnelOutcome<FunnelHistory>> => {
    if (serverMode) return call<FunnelHistory>("GET", `/v1/desk/opportunities/${id(opportunityId)}/history`, undefined, "история возможности");
    const history = state ? demoHistory(state, opportunityId) : null;
    return history ? { ok: true, data: history } : { ok: false, error: "not_found" };
  },
};
