"use client";

import { useState, type FormEvent } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { ObjectAssignments, PersonObjects, useObjectAssignments } from "@/components/commercial-desk/object-assignments";
import { Avatar, PageHead, Panel } from "@/components/commercial-desk/ui";
import { addStaff, clock, dutiesOf, editStaff, endStaffSessions, handOver, type Duty, type StaffCard, type StaffInput } from "@/components/visit-planner/actions";
import { serverMode } from "@/components/visit-planner/remote";
import { commit } from "@/components/visit-planner/use-store";
import { visitProperties } from "@/data/visit-planner";
import { PERMISSIONS, STAFF_ROLES, permissionsOf, takesDuty, type Permission, type StaffRole } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «КОМАНДА» (OWNER «PREMIUM REAL ESTATE WORKSPACE» §6, 04.12.2026, on «COMMERCIAL DESK V2 · EMPLOYEE MANAGEMENT»,
 * 2026-11-30). The administrator adds employees, gives them one or several roles, the properties they answer for, and hands their
 * responsibilities over to another employee; the schedule and the availability of each person live in «Расписание». No employee name
 * lives in the code: every row is data. The server enforces the same rights on every request; the cabinet only shows what a role may do.
 */
const PERMISSION_ROWS: Permission[] = ["chat.reply", "chat.assign", "visit.create", "visit.confirm", "visit.result", "client.transfer", "offer.send", "deal.close", "schedule.edit", "availability.edit", "staff.manage", "audit.read", "analytics.export"];
const DUTIES: Duty[] = ["owner", "negotiator", "chat", "viewing"];
/** OWNER decision MANAGER_NAME = role: a client always sees the role, never an employee's name — not an editable field; the value the server stores */
const VISITOR_ROLE = "Менеджер MEGAPARC";

function RolePicker({ value, onChange, disabled }: { value: StaffRole[]; onChange: (roles: StaffRole[]) => void; disabled?: boolean }) {
  const t = useDeskText();
  return (
    <fieldset className="cd-roles" disabled={disabled}>
      <legend>{t.staff.roles} <em>{t.staff.rolesNote}</em></legend>
      {STAFF_ROLES.map((role) => (
        <label key={role} className={`cd-role${value.includes(role) ? " is-on" : ""}`}>
          <input type="checkbox" checked={value.includes(role)} onChange={(event) => onChange(event.target.checked ? [...value, role] : value.filter((item) => item !== role))} />
          <span><b>{t.role[role]}</b><small>{t.roleNote[role]}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

function PropertyPicker({ value, onChange, disabled }: { value: string[]; onChange: (properties: string[]) => void; disabled?: boolean }) {
  const t = useDeskText();
  return (
    <fieldset className="cd-roles cd-roles--inline" disabled={disabled}>
      <legend>{t.staff.properties}</legend>
      {/* OWNER «MOSCOVA 9 — ONLINE BOOKING»: any MEGAPARC property — manual viewings never depend on the public calendar */}
      {Object.keys(propertyLabel).map((slug) => (
        <label key={slug} className={`cd-role${value.includes(slug) ? " is-on" : ""}`}>
          <input type="checkbox" checked={value.includes(slug)} onChange={(event) => onChange(event.target.checked ? [...value, slug] : value.filter((item) => item !== slug))} />
          <span><b>{propertyName(slug)}</b></span>
        </label>
      ))}
    </fieldset>
  );
}

function StaffForm({ ctx, person, onDone }: { ctx: Ctx; person: StaffCard | null; onDone: () => void }) {
  const { state, actor } = ctx;
  const t = useDeskText();
  const f = t.staff;
  const [roles, setRoles] = useState<StaffRole[]>(person?.roles ?? ["operator"]);
  const [conducts, setConducts] = useState(person?.conducts ?? false);
  const [properties, setProperties] = useState<string[]>(person?.properties ?? [...visitProperties]);
  const [error, setError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input: StaffInput = { name: String(data.get("name") ?? ""), publicName: VISITOR_ROLE, roles, conducts, properties, telegramId: String(data.get("telegramId") ?? ""), email: String(data.get("email") ?? "") };
    const result = person ? editStaff(state, person.id, input, actor.id, clock()) : addStaff(state, input, actor.id, clock());
    if (!result.ok) return setError(f.reason[result.reason]);
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel cd-staff-form" onSubmit={submit} noValidate>
      <p className="cd-panel__title">{person ? f.formEdit(person.name) : f.formNew}</p>
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{f.name}</span><input name="name" type="text" defaultValue={person?.name ?? ""} autoComplete="off" /></label>
        <label className="cd-field"><span className="cd-field__label">{f.visitorSees} <em>{f.visitorSeesNote}</em></span><input type="text" value={f.visitorRole} readOnly aria-readonly="true" /></label>
        <label className="cd-field"><span className="cd-field__label">{f.telegram} <em>{f.telegramNote}</em></span><input name="telegramId" type="text" inputMode="numeric" defaultValue={person?.telegramId ?? ""} autoComplete="off" /></label>
        <label className="cd-field"><span className="cd-field__label">{f.email} <em>{f.emailNote}</em></span><input name="email" type="email" defaultValue={person?.email ?? ""} autoComplete="off" /></label>
      </div>
      <RolePicker value={roles} onChange={setRoles} />
      <label className="cd-switch cd-switch--inline">
        <input type="checkbox" checked={conducts} onChange={(event) => setConducts(event.target.checked)} />
        <span className="cd-switch__track" aria-hidden="true"><span /></span>
        <span className="cd-switch__text"><b>{f.conductsCheck}</b></span>
      </label>
      {conducts ? <PropertyPicker value={properties} onChange={setProperties} /> : null}
      <p className="cd-muted">{f.signInNote}</p>
      {error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
      <div className="cd-actions"><button type="submit" className="cd-btn is-primary"><span>{person ? f.saveEdit : f.saveNew}</span></button><button type="button" className="cd-btn is-tertiary" onClick={onDone}>{t.common.cancel}</button></div>
    </form>
  );
}

function HandOver({ ctx, person, onDone }: { ctx: Ctx; person: StaffCard; onDone: () => void }) {
  const { state, actor, now } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const f = t.staff;
  const held = dutiesOf(state, person.id, now);
  const [to, setTo] = useState("");
  const [duties, setDuties] = useState<Duty[]>([...DUTIES]);
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");
  // (Codex re-audit round 2) only who can carry every chosen duty: owner / negotiator — a manager or the administrator; dialogues — also the secretary
  const receivers = state.staff.filter((item) => item.id !== person.id && item.active && duties.every((duty) => takesDuty(item.roles, duty)));
  const go = () => {
    const { state: next, moved } = handOver(state, person.id, to, duties, note.trim(), actor.id, clock());
    commit(next);
    setResult(f.handDone(moved.clients, moved.negotiations, moved.chats, moved.visits, moved.visitsLeft));
  };
  return (
    <section className="cd-panel" aria-label={f.handOver}>
      <p className="cd-panel__title">{f.handTitle(person.name)}</p>
      <p className="cd-muted">{f.handNow(held.clients, held.negotiations, held.chats, held.visits)}</p>
      <label className="cd-field"><span className="cd-field__label">{t.client.to}</span>
        <select className="cd-select" value={to} onChange={(event) => setTo(event.target.value)}>
          <option value="" disabled>{t.client.pick}</option>
          {receivers.map((item) => <option key={item.id} value={item.id}>{fmt.person(item.name)} — {fmt.rolesLabel(item.roles)}</option>)}
        </select>
      </label>
      <fieldset className="cd-roles cd-roles--inline">
        <legend>{f.handWhat}</legend>
        {DUTIES.map((duty) => (
          <label key={duty} className={`cd-role${duties.includes(duty) ? " is-on" : ""}`}><input type="checkbox" checked={duties.includes(duty)} onChange={(event) => setDuties(event.target.checked ? [...duties, duty] : duties.filter((item) => item !== duty))} /><span><b>{t.duty[duty]}</b></span></label>
        ))}
      </fieldset>
      <label className="cd-field"><span className="cd-field__label">{t.client.comment} <em><Icon name="lock" size={12} />{t.common.internal}</em></span><input type="text" value={note} onChange={(event) => setNote(event.target.value)} placeholder={f.handExample} /></label>
      {result ? <p className="cd-band cd-band--ok cd-band--inline" role="status"><Icon name="checkCircle" size={16} /><span>{result}</span></p> : null}
      <div className="cd-actions"><button type="button" className="cd-btn is-primary" disabled={!to || !duties.length} onClick={go}><span>{f.handSubmit}</span></button><button type="button" className="cd-btn is-tertiary" onClick={onDone}>{t.common.close}</button></div>
    </section>
  );
}

export function StaffSection({ ctx }: { ctx: Ctx }) {
  const { state, actor, may, now } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const f = t.staff;
  const manage = may("staff.manage");
  const [editing, setEditing] = useState<string | null>(null);
  const [handing, setHanding] = useState<string | null>(null);
  const [error, setError] = useState("");
  // the objects each employee answers for (assignments.ts) — read from the server only; the demonstration has none
  const assignments = useObjectAssignments(serverMode);
  const toggle = (person: StaffCard) => {
    const result = editStaff(state, person.id, { active: !person.active }, actor.id, clock());
    if (!result.ok) return setError(f.reason[result.reason]);
    setError("");
    commit(result.state);
  };
  const journal = state.events.filter((event) => event.kind === "staff").sort((a, b) => b.at - a.at).slice(0, 12);
  return (
    <>
      <PageHead eyebrow={t.nav.staff} title={f.title} lead={f.lead}>
        {manage ? <button type="button" className="cd-btn is-primary" onClick={() => { setEditing("new"); setHanding(null); }}><Icon name="plus" size={16} /><span>{f.add}</span></button> : null}
      </PageHead>
      {!manage ? <p className="cd-notice"><Icon name="lock" size={16} /><span>{f.onlyAdmin}</span></p> : null}
      {error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
      {editing === "new" ? <StaffForm key="new" ctx={ctx} person={null} onDone={() => setEditing(null)} /> : null}
      <ul className="cd-people">
        {state.staff.map((person) => {
          const held = dutiesOf(state, person.id, now);
          return (
            <li key={person.id} className={person.active ? "" : "is-off"}>
              <div className="cd-people__head">
                <Avatar name={person.name} size="lg" tone={person.active ? undefined : "light"} />
                <div className="cd-people__who">
                  <b>{fmt.person(person.name)}</b>
                  <p className="cd-people__roles">{person.roles.length ? person.roles.map((role) => <span key={role} className="cd-tag">{t.role[role]}</span>) : <span className="cd-tag is-attention">{f.waitsRole}</span>}</p>
                </div>
                <p className={`cd-people__state${person.active ? " is-on" : ""}`}><Icon name={person.active ? "checkCircle" : "ban"} size={14} />{person.active ? f.on : f.off}{person.telegramId ? "" : ` · ${f.noTelegram}`}</p>
              </div>
              <div className="cd-people__meta">
                <span><Icon name="building" size={14} />{person.conducts ? f.conducts(person.properties.map((slug) => propertyName(slug)).join(", ") || f.noProperties) : f.noViewings}</span>
                <span><Icon name="users" size={14} />{f.held(held.clients, held.negotiations, held.chats, held.visits)}</span>
                <span><Icon name="eye" size={14} />{f.clientSees(f.visitorRole)}</span>
                {serverMode ? <PersonObjects state={assignments.state} staffId={person.id} /> : null}
              </div>
              {manage ? (
                <div className="cd-actions cd-actions--row">
                  <button type="button" className="cd-btn is-secondary is-sm" aria-expanded={editing === person.id} onClick={() => { setEditing(editing === person.id ? null : person.id); setHanding(null); }}>{f.edit}</button>
                  <button type="button" className="cd-btn is-secondary is-sm" aria-expanded={handing === person.id} onClick={() => { setHanding(handing === person.id ? null : person.id); setEditing(null); }}>{f.handOver}</button>
                  <button type="button" className={`cd-btn is-sm ${person.active ? "is-danger-quiet" : "is-tertiary"}`} onClick={() => toggle(person)}>{person.active ? f.disable : f.enable}</button>
                  {serverMode ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => endStaffSessions(person.id)}>{t.session.endAll}</button> : null}
                </div>
              ) : null}
              {editing === person.id ? <StaffForm key={person.id} ctx={ctx} person={person} onDone={() => setEditing(null)} /> : null}
              {handing === person.id ? <HandOver key={`h-${person.id}`} ctx={ctx} person={person} onDone={() => setHanding(null)} /> : null}
            </li>
          );
        })}
      </ul>

      {serverMode ? <ObjectAssignments ctx={ctx} state={assignments.state} reload={assignments.reload} /> : null}

      <Panel title={f.rights} className="cd-panelbox--table">
        <div className="cd-scroll">
          <table className="cd-table cd-rights">
            <thead><tr><th scope="col">{f.right}</th>{STAFF_ROLES.map((role) => <th key={role} scope="col">{t.role[role]}</th>)}</tr></thead>
            <tbody>
              {PERMISSION_ROWS.map((permission) => (
                <tr key={permission}><th scope="row">{t.permission[permission] ?? permission}</th>{STAFF_ROLES.map((role) => { const yes = PERMISSIONS[role].includes(permission); return <td key={role} aria-label={yes ? t.common.yes : t.common.no} className={yes ? "is-yes" : "is-no"}>{yes ? <Icon name="check" size={16} /> : "—"}</td>; })}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="cd-muted">{f.rightsNote(fmt.rolesLabel(actor.roles), permissionsOf(actor.roles).length)}</p>
      </Panel>

      {may("audit.read") || manage ? (
        <Panel title={f.journal}>
          {journal.length ? <ol className="cd-timeline">{journal.map((event) => <li key={event.id}><p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(state, event.at)}</span> · {fmt.staffName(state, event.actor)}</p><p className="cd-timeline__text">{fmt.server(event.text)}</p></li>)}</ol> : <p className="cd-muted">{f.journalEmpty}</p>}
        </Panel>
      ) : null}
    </>
  );
}
