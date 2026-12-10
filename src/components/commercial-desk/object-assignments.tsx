"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { useAssignmentText, type AssignmentText } from "@/components/commercial-desk/assignments-text";
import { propertyName, useFmt } from "@/components/commercial-desk/labels";
import { Icon } from "@/components/commercial-desk/icons";
import { Chip, Panel } from "@/components/commercial-desk/ui";
import { deskRequest, type DeskAnswer } from "@/components/visit-planner/remote";
import { can, type StaffRole } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «Закрепление объектов» in «Сотрудники» (RM 10.12.2026, 0b's audit P1). The server is assignments.ts:
 *   GET  /v1/desk/object-assignments          staff.read     { assignments: [{staffId, object, role, assignedBy, assignedAt}], objects, roles }
 *   POST /v1/desk/object-assignments          staff.manage + step-up {staffId, object, role}
 *   POST /v1/desk/object-assignments/remove   staff.manage + step-up {staffId, object, role}
 * One shared source of «the objects an employee answers for» (the CMS scope, the manager's marketing drafts, the person answering for a
 * publication's term). An assignment gives no right — the mode shown is read from the employee's roles. The Desk shows what the server
 * answered and never guesses: no right to read → a notice; no right to change → no buttons; an error → its reason; nothing → «empty».
 */

export type Assignment = { staffId: string; object: string; role: string; assignedBy: string; assignedAt: number };
type ListAnswer = { assignments: Assignment[]; objects: string[]; roles: string[] };
/** what the panel holds: loading · the list · no right to read · an error with its code */
export type AssignmentsState = { phase: "loading" } | { phase: "ready"; list: ListAnswer } | { phase: "forbidden" } | { phase: "error"; code: string };
type Mode = "edit" | "read" | "none";
const ROLE = "responsible";

/** the mode an assignment has for this person: what their roles let them do on an assigned object (the server decides the same way) */
export const modeOf = (roles: readonly StaffRole[]): Mode =>
  can(roles as StaffRole[], "cms.edit") || can(roles as StaffRole[], "mkt.draft") ? "edit" : can(roles as StaffRole[], "cms.read") || can(roles as StaffRole[], "mkt.read") ? "read" : "none";
const MODE_TONE: Record<Mode, ["info" | "neutral" | "attention", "note" | "eye" | "ban"]> = { edit: ["info", "note"], read: ["neutral", "eye"], none: ["attention", "ban"] };

const reasonOf = (x: AssignmentText, code: string) => {
  const words = x.reason[code as Exclude<keyof AssignmentText["reason"], "other">];
  return typeof words === "string" ? words : x.reason.other(code);
};

/** the list from the server; `reload` reads it again (after a change) */
export function useObjectAssignments(enabled: boolean): { state: AssignmentsState; reload: () => void } {
  const [state, setState] = useState<AssignmentsState>({ phase: "loading" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void deskRequest<ListAnswer>("GET", "/v1/desk/object-assignments").then((answer) => {
      if (!live) return;
      if ("data" in answer) setState({ phase: "ready", list: answer.data });
      else if (answer.status === 403) setState({ phase: "forbidden" });
      else setState({ phase: "error", code: answer.error });
    });
    return () => { live = false; };
  }, [enabled, tick]);
  return { state, reload: useCallback(() => setTick((n) => n + 1), []) };
}

/** the line in an employee's card: the objects assigned to them (nothing while the list is not read) */
export function PersonObjects({ state, staffId }: { state: AssignmentsState; staffId: string }) {
  const x = useAssignmentText();
  if (state.phase !== "ready") return null;
  const objects = state.list.assignments.filter((a) => a.staffId === staffId && a.role === ROLE).map((a) => propertyName(a.object));
  return <span><Icon name="flag" size={14} />{objects.length ? x.personObjects(objects.join(", ")) : x.personNone}</span>;
}

export function ObjectAssignments({ ctx, state, reload }: { ctx: Ctx; state: AssignmentsState; reload: () => void }) {
  const x = useAssignmentText();
  const fmt = useFmt();
  const manage = ctx.may("staff.manage");
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Assignment | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const staffById = new Map(ctx.state.staff.map((person) => [person.id, person]));

  const finish = (answer: DeskAnswer<{ ok: boolean; unchanged?: boolean }>, done: string) => {
    if ("data" in answer) { setNotice({ tone: "ok", text: answer.data.unchanged ? x.done.unchanged : done }); reload(); return true; }
    if (answer.waiting) return false; // the step-up prompt is open; the request runs again after the code (its answer comes to `after`)
    setNotice({ tone: "error", text: reasonOf(x, answer.error) });
    return false;
  };
  const remove = async (line: Assignment) => {
    setBusy(true);
    setNotice(null);
    const body = { staffId: line.staffId, object: line.object, role: line.role };
    const answer = await deskRequest<{ ok: boolean; unchanged?: boolean }>("POST", "/v1/desk/object-assignments/remove", body, x.stepUpLabel, (again) => { if (finish(again, x.done.removed)) setRemoving(null); });
    if (finish(answer, x.done.removed)) setRemoving(null);
    setBusy(false);
  };

  if (state.phase === "loading") return <Panel title={x.title}><p className="cd-muted">{x.loading}</p></Panel>;
  if (state.phase === "forbidden") return <Panel title={x.title}><p className="cd-notice"><Icon name="lock" size={16} /><span>{x.noRead}</span></p></Panel>;
  if (state.phase === "error") {
    return (
      <Panel title={x.title}>
        <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={16} /><span>{reasonOf(x, state.code)}</span></p>
        <div className="cd-actions"><button type="button" className="cd-btn is-secondary is-sm" onClick={reload}>{x.retry}</button></div>
      </Panel>
    );
  }
  const { list } = state;
  const lines = list.assignments.filter((a) => a.role === ROLE);
  return (
    <Panel title={x.title} count={lines.length} className="cd-panelbox--table">
      <p className="cd-muted">{x.lead}</p>
      {!manage ? <p className="cd-notice"><Icon name="lock" size={16} /><span>{x.readOnly}</span></p> : null}
      {notice ? <p className={`cd-band cd-band--${notice.tone} cd-band--inline`} role={notice.tone === "error" ? "alert" : "status"}><Icon name={notice.tone === "error" ? "alert" : "checkCircle"} size={16} /><span>{notice.text}</span></p> : null}
      {!lines.length ? <p className="cd-muted">{x.empty}</p> : null}
      <div className="cd-scroll">
        <table className="cd-table">
          <thead><tr><th scope="col">{x.object}</th><th scope="col">{x.people}</th>{manage ? <th scope="col"><span className="cd-visually-hidden">{x.actions}</span></th> : null}</tr></thead>
          <tbody>
            {list.objects.map((object) => {
              const here = lines.filter((a) => a.object === object);
              return (
                <tr key={object}>
                  <th scope="row">{propertyName(object)}</th>
                  <td>
                    {!here.length ? <span className="cd-muted">{x.nobody}</span> : (
                      <ul className="cd-rows">
                        {here.map((line) => {
                          const person = staffById.get(line.staffId);
                          const mode = modeOf(person?.roles ?? []);
                          const [tone, icon] = MODE_TONE[mode];
                          return (
                            <li key={line.staffId}>
                              <b>{person ? fmt.person(person.name) : line.staffId}</b>
                              {person ? <span className="cd-mkt__sub">{fmt.rolesLabel(person.roles)} · {x.since(fmt.stamp(ctx.state, line.assignedAt))}</span> : null}
                              <Chip tone={tone} icon={icon} label={x.mode[mode]} />
                              {person && !person.active ? <Chip tone="neutral" icon="ban" label={x.inactive} /> : null}
                              {manage ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => { setRemoving(line); setNotice(null); }}>{x.remove}</button> : null}
                              {removing && removing.staffId === line.staffId && removing.object === line.object ? (
                                <div className="cd-band cd-band--warn" role="alertdialog" aria-label={x.removeYes}>
                                  <span>{x.removeSure(person ? fmt.person(person.name) : line.staffId, propertyName(object))}</span>
                                  <div className="cd-actions">
                                    <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={() => void remove(line)}>{x.removeYes}</button>
                                    <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setRemoving(null)}>{x.cancel}</button>
                                  </div>
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </td>
                  {manage ? <td><button type="button" className="cd-btn is-secondary is-sm" onClick={() => { setOpen(object); setNotice(null); }}><Icon name="plus" size={16} /><span>{x.assign}</span></button></td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="cd-muted">{x.modeNote}</p>
      {open ? <AssignDrawer ctx={ctx} list={list} object={open} onClose={() => setOpen(null)} onDone={(text) => { setOpen(null); setNotice({ tone: "ok", text }); reload(); }} /> : null}
    </Panel>
  );
}

function AssignDrawer({ ctx, list, object: start, onClose, onDone }: { ctx: Ctx; list: ListAnswer; object: string; onClose: () => void; onDone: (text: string) => void }) {
  const x = useAssignmentText();
  const fmt = useFmt();
  const [object, setObject] = useState(start);
  const [staffId, setStaffId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);
  const dirty = staffId !== "" || object !== start;
  const assigned = new Set(list.assignments.filter((a) => a.object === object && a.role === ROLE).map((a) => a.staffId));
  const candidates = ctx.state.staff.filter((person) => person.active && !assigned.has(person.id));
  const chosen = candidates.find((person) => person.id === staffId) ?? null;
  const mode = chosen ? modeOf(chosen.roles) : null;
  // the Drawer re-arms its focus trap whenever its onClose changes — one stable callback reads the current state (cms-editor.tsx)
  const closeNow = useRef<() => void>(onClose);
  useEffect(() => { closeNow.current = dirty && !busy ? () => setConfirmClose(true) : onClose; }, [dirty, busy, onClose]);
  const close = useCallback(() => closeNow.current(), []);

  const result = (answer: DeskAnswer<{ ok: boolean; unchanged?: boolean }>) => {
    if ("data" in answer) { onDone(answer.data.unchanged ? x.done.unchanged : x.done.assigned); return; }
    if (answer.waiting) return;
    setError(reasonOf(x, answer.error));
  };
  const save = async () => {
    if (!chosen) return;
    setBusy(true);
    setError("");
    const answer = await deskRequest<{ ok: boolean; unchanged?: boolean }>("POST", "/v1/desk/object-assignments", { staffId: chosen.id, object, role: ROLE }, x.stepUpLabel, result);
    result(answer);
    setBusy(false);
  };
  return (
    <Drawer title={x.drawerTitle} kicker={x.drawerKicker} onClose={close}>
      <label className="cd-field"><span className="cd-field__label">{x.fieldObject}</span>
        <select className="cd-select" value={object} onChange={(event) => { setObject(event.target.value); setStaffId(""); }} disabled={busy}>
          {list.objects.map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}
        </select>
      </label>
      <label className="cd-field"><span className="cd-field__label">{x.fieldPerson}</span>
        <select className="cd-select" value={staffId} onChange={(event) => setStaffId(event.target.value)} disabled={busy || !candidates.length}>
          <option value="" disabled>{x.pick}</option>
          {candidates.map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)} — {fmt.rolesLabel(person.roles)}</option>)}
        </select>
      </label>
      {!candidates.length ? <p className="cd-muted">{x.noCandidates}</p> : null}
      {mode ? <p className="cd-muted">{x.willBe(x.mode[mode])}</p> : null}
      {chosen && chosen.roles.includes("management") ? <p className="cd-band cd-band--warn" role="note"><Icon name="alert" size={16} /><span>{x.managementWarn}</span></p> : null}
      {error ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
      {confirmClose ? (
        <div className="cd-band cd-band--warn" role="alertdialog" aria-label={x.dirtyClose}>
          <span>{x.dirtyClose}</span>
          <div className="cd-actions">
            <button type="button" className="cd-btn is-secondary" onClick={onClose}>{x.dirtyLeave}</button>
            <button type="button" className="cd-btn is-tertiary" onClick={() => setConfirmClose(false)}>{x.dirtyStay}</button>
          </div>
        </div>
      ) : null}
      <div className="cd-actions">
        <button type="button" className="cd-btn is-primary" disabled={busy || !chosen} onClick={() => void save()}>{busy ? x.saving : x.save}</button>
        <button type="button" className="cd-btn is-tertiary" onClick={close}>{x.cancel}</button>
      </div>
    </Drawer>
  );
}
