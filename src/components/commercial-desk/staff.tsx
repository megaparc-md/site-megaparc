"use client";

import { useState, type FormEvent } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { propertyLabel, roleLabel, staffName, stamp } from "@/components/commercial-desk/labels";
import { addStaff, clock, dutiesOf, dutyLabel, editStaff, handOver, type Duty, type StaffCard, type StaffInput } from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import { visitProperties } from "@/data/visit-planner";
import { PERMISSIONS, STAFF_ROLES, permissionsOf, type Permission, type StaffRole } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «СОТРУДНИКИ И ПРАВА ДОСТУПА» (OWNER «COMMERCIAL DESK V2 · EMPLOYEE MANAGEMENT», 2026-11-30). The administrator adds
 * employees, gives them one or several roles, the properties they answer for, and hands their responsibilities over to another
 * employee; the schedule and the availability of each person live in «Расписание». No employee name lives in the code: every row is
 * data. The server enforces the same rights on every request; the cabinet only shows what a role may do.
 */
const roleNote: Record<StaffRole, string> = {
  administrator: "всё, включая сотрудников, права, параметры записи и журнал",
  manager: "клиенты, визиты, переговоры, назначения; без параметров записи и сотрудников",
  operator: "чат и регистрация обращений; без подтверждений, назначений и журнала",
  specialist: "проводит просмотры, фиксирует результат, ведёт свою доступность",
  management: "только чтение: визиты, клиенты, аналитика, полная история действий",
};
const permissionLabel: Partial<Record<Permission, string>> = {
  "chat.reply": "Отвечать в чате", "chat.assign": "Назначать операторов", "visit.create": "Создавать визиты", "visit.confirm": "Подтверждать визиты",
  "visit.result": "Фиксировать результат", "client.transfer": "Передавать ответственность", "offer.send": "Коммерческие предложения", "deal.close": "Завершать переговоры",
  "schedule.edit": "Параметры записи и праздники", "availability.edit": "Отпуска и блокировки сотрудников", "staff.manage": "Сотрудники и права", "audit.read": "Полная история действий", "analytics.export": "Отчёт",
};
const DUTIES: Duty[] = ["owner", "negotiator", "chat", "viewing"];
/** OWNER decision MANAGER_NAME = role: a client always sees the role, never an employee's name — not an editable field */
const VISITOR_ROLE = "Менеджер MEGAPARC";
const reasonText = { name: "Укажите имя сотрудника.", roles: "Нужна хотя бы одна роль.", last_admin: "Нельзя отключить или лишить роли последнего активного администратора.", duplicate: "Такой Telegram ID или e-mail уже есть у другого сотрудника." } as const;
const rolesText = (roles: StaffRole[]) => roles.map((role) => roleLabel[role]).join(" · ");

function RolePicker({ value, onChange, disabled }: { value: StaffRole[]; onChange: (roles: StaffRole[]) => void; disabled?: boolean }) {
  return (
    <fieldset className="cd-roles" disabled={disabled}>
      <legend>Роли <em>можно несколько</em></legend>
      {STAFF_ROLES.map((role) => (
        <label key={role} className={`cd-role${value.includes(role) ? " is-on" : ""}`}>
          <input type="checkbox" checked={value.includes(role)} onChange={(event) => onChange(event.target.checked ? [...value, role] : value.filter((item) => item !== role))} />
          <span><b>{roleLabel[role]}</b><small>{roleNote[role]}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

function PropertyPicker({ value, onChange, disabled }: { value: string[]; onChange: (properties: string[]) => void; disabled?: boolean }) {
  return (
    <fieldset className="cd-roles cd-roles--inline" disabled={disabled}>
      <legend>Объекты ответственности</legend>
      {visitProperties.map((slug) => (
        <label key={slug} className={`cd-role${value.includes(slug) ? " is-on" : ""}`}>
          <input type="checkbox" checked={value.includes(slug)} onChange={(event) => onChange(event.target.checked ? [...value, slug] : value.filter((item) => item !== slug))} />
          <span><b>{propertyLabel[slug] ?? slug}</b></span>
        </label>
      ))}
    </fieldset>
  );
}

function StaffForm({ ctx, person, onDone }: { ctx: Ctx; person: StaffCard | null; onDone: () => void }) {
  const { state, actor } = ctx;
  const [roles, setRoles] = useState<StaffRole[]>(person?.roles ?? ["operator"]);
  const [conducts, setConducts] = useState(person?.conducts ?? false);
  const [properties, setProperties] = useState<string[]>(person?.properties ?? [...visitProperties]);
  const [error, setError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input: StaffInput = { name: String(data.get("name") ?? ""), publicName: VISITOR_ROLE, roles, conducts, properties, telegramId: String(data.get("telegramId") ?? ""), email: String(data.get("email") ?? "") };
    const result = person ? editStaff(state, person.id, input, actor.id, clock()) : addStaff(state, input, actor.id, clock());
    if (!result.ok) return setError(reasonText[result.reason]);
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel cd-staff-form" onSubmit={submit} noValidate>
      <p className="cd-panel__title">{person ? `Сотрудник · ${person.name}` : "Новый сотрудник"}</p>
      <div className="cd-grid2">
        <label className="cd-field"><span>Имя для сотрудников</span><input name="name" type="text" defaultValue={person?.name ?? ""} autoComplete="off" /></label>
        <label className="cd-field"><span>Что видит клиент <em>всегда роль, не имя</em></span><input type="text" value={VISITOR_ROLE} readOnly aria-readonly="true" /></label>
        <label className="cd-field"><span>Telegram ID <em>вход в кабинет и ответы в Telegram</em></span><input name="telegramId" type="text" inputMode="numeric" defaultValue={person?.telegramId ?? ""} autoComplete="off" /></label>
        <label className="cd-field"><span>E-mail <em>необязательно</em></span><input name="email" type="email" defaultValue={person?.email ?? ""} autoComplete="off" /></label>
      </div>
      <RolePicker value={roles} onChange={setRoles} />
      <label className="cd-check"><input type="checkbox" checked={conducts} onChange={(event) => setConducts(event.target.checked)} /><span>Проводит просмотры</span></label>
      {conducts ? <PropertyPicker value={properties} onChange={setProperties} /> : null}
      <p className="cd-muted">Вход в кабинет — по одноразовой ссылке от бота MEGAPARC в личном чате (команда /desk) и только для участников рабочей группы MEGAPARC Commercial. Новый участник появляется в списке после первой команды /desk — назначьте ему роль.</p>
      {error ? <p className="cd-error" role="alert">{error}</p> : null}
      <div className="cd-actions"><button type="submit" className="btn vp-btn"><span>{person ? "Сохранить" : "Добавить сотрудника"}</span></button><button type="button" className="cd-link" onClick={onDone}>Отмена</button></div>
    </form>
  );
}

function HandOver({ ctx, person, onDone }: { ctx: Ctx; person: StaffCard; onDone: () => void }) {
  const { state, actor, now } = ctx;
  const held = dutiesOf(state, person.id, now);
  const [to, setTo] = useState("");
  const [duties, setDuties] = useState<Duty[]>([...DUTIES]);
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");
  const receivers = state.staff.filter((item) => item.id !== person.id && item.active && !item.roles.every((role) => role === "management"));
  const go = () => {
    const { state: next, moved } = handOver(state, person.id, to, duties, note.trim(), actor.id, clock());
    commit(next);
    setResult(`Передано — клиентов: ${moved.clients}, переговоров: ${moved.negotiations}, диалогов: ${moved.chats}, просмотров: ${moved.visits}${moved.visitsLeft ? `; не передано просмотров (получатель занят в это время): ${moved.visitsLeft}` : ""}.`);
  };
  return (
    <section className="cd-panel" aria-label="Передача ответственности">
      <p className="cd-panel__title">Передача ответственности · {person.name}</p>
      <p className="cd-muted">Сейчас за сотрудником: клиентов — {held.clients}, переговоров — {held.negotiations}, диалогов — {held.chats}, будущих просмотров — {held.visits}. История остаётся целиком; передача — строка журнала.</p>
      <label className="cd-field"><span>Кому</span>
        <select className="cd-select" value={to} onChange={(event) => setTo(event.target.value)}>
          <option value="" disabled>Выберите сотрудника</option>
          {receivers.map((item) => <option key={item.id} value={item.id}>{item.name} — {rolesText(item.roles)}</option>)}
        </select>
      </label>
      <fieldset className="cd-roles cd-roles--inline">
        <legend>Что передать</legend>
        {DUTIES.map((duty) => (
          <label key={duty} className={`cd-role${duties.includes(duty) ? " is-on" : ""}`}><input type="checkbox" checked={duties.includes(duty)} onChange={(event) => setDuties(event.target.checked ? [...duties, duty] : duties.filter((item) => item !== duty))} /><span><b>{dutyLabel[duty]}</b></span></label>
        ))}
      </fieldset>
      <label className="cd-field"><span>Комментарий <em>только для сотрудников</em></span><input type="text" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Например: отпуск с 7 по 11 декабря" /></label>
      {result ? <p className="cd-banner" role="status">{result}</p> : null}
      <div className="cd-actions"><button type="button" className="btn vp-btn" disabled={!to || !duties.length} onClick={go}><span>Передать</span></button><button type="button" className="cd-link" onClick={onDone}>Закрыть</button></div>
    </section>
  );
}

export function StaffSection({ ctx }: { ctx: Ctx }) {
  const { state, actor, may, now } = ctx;
  const manage = may("staff.manage");
  const [editing, setEditing] = useState<string | null>(null);
  const [handing, setHanding] = useState<string | null>(null);
  const [error, setError] = useState("");
  const toggle = (person: StaffCard) => {
    const result = editStaff(state, person.id, { active: !person.active }, actor.id, clock());
    if (!result.ok) return setError(reasonText[result.reason]);
    setError("");
    commit(result.state);
  };
  const journal = state.events.filter((event) => event.kind === "staff").sort((a, b) => b.at - a.at).slice(0, 12);
  return (
    <>
      <header className="cd-head">
        <div>
          <p className="cd-label">Сотрудники и права доступа</p>
          <h1 className="cd-title">Команда коммерческого отдела</h1>
          <p className="cd-lead">Администратор добавляет сотрудников, назначает роли и объекты, передаёт ответственность. Расписание и доступность — в разделе «Расписание».</p>
        </div>
        {manage ? <div className="cd-head__aside"><button type="button" className="btn vp-btn" onClick={() => { setEditing("new"); setHanding(null); }}><span>Добавить сотрудника</span></button></div> : null}
      </header>
      {!manage ? <p className="cd-banner">Состав сотрудников и права меняет только администратор.</p> : null}
      {error ? <p className="cd-error" role="alert">{error}</p> : null}
      {editing === "new" ? <StaffForm key="new" ctx={ctx} person={null} onDone={() => setEditing(null)} /> : null}
      <ul className="cd-people">
        {state.staff.map((person) => {
          const held = dutiesOf(state, person.id, now);
          return (
            <li key={person.id} className={person.active ? "" : "is-off"}>
              <div className="cd-people__head">
                <div>
                  <b>{person.name}</b>
                  <p className="cd-people__roles">{person.roles.length ? person.roles.map((role) => <span key={role} className="cd-chip">{roleLabel[role]}</span>) : <span className="cd-chip">ждёт роли</span>}</p>
                </div>
                <p className="cd-people__state">{person.active ? "доступ включён" : "доступ отключён"}{person.telegramId ? "" : " · нет Telegram ID"}</p>
              </div>
              <p className="cd-people__meta">
                {person.conducts ? `Проводит просмотры: ${person.properties.map((slug) => propertyLabel[slug] ?? slug).join(", ") || "объекты не назначены"}` : "Просмотры не проводит"}
                {" · "}клиенты {held.clients} · переговоры {held.negotiations} · диалоги {held.chats} · просмотры {held.visits}
                {" · "}клиент видит: «{VISITOR_ROLE}»
              </p>
              {manage ? (
                <div className="cd-actions">
                  <button type="button" className="cd-link" onClick={() => { setEditing(editing === person.id ? null : person.id); setHanding(null); }}>Изменить</button>
                  <button type="button" className="cd-link" onClick={() => { setHanding(handing === person.id ? null : person.id); setEditing(null); }}>Передать ответственность</button>
                  <button type="button" className="cd-link" onClick={() => toggle(person)}>{person.active ? "Отключить доступ" : "Включить доступ"}</button>
                </div>
              ) : null}
              {editing === person.id ? <StaffForm key={person.id} ctx={ctx} person={person} onDone={() => setEditing(null)} /> : null}
              {handing === person.id ? <HandOver key={`h-${person.id}`} ctx={ctx} person={person} onDone={() => setHanding(null)} /> : null}
            </li>
          );
        })}
      </ul>

      <section className="cd-block">
        <h2 className="cd-block__title">Права ролей</h2>
        <div className="cd-scroll">
          <table className="cd-table cd-rights">
            <thead><tr><th scope="col">Право</th>{STAFF_ROLES.map((role) => <th key={role} scope="col">{roleLabel[role]}</th>)}</tr></thead>
            <tbody>
              {(Object.keys(permissionLabel) as Permission[]).map((permission) => (
                <tr key={permission}><th scope="row">{permissionLabel[permission]}</th>{STAFF_ROLES.map((role) => <td key={role} aria-label={PERMISSIONS[role].includes(permission) ? "да" : "нет"}>{PERMISSIONS[role].includes(permission) ? "●" : "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="cd-muted">У сотрудника с несколькими ролями права складываются. Сейчас у вас: {rolesText(actor.roles)} — {permissionsOf(actor.roles).length} прав.</p>
      </section>

      {may("audit.read") || manage ? (
        <section className="cd-block">
          <h2 className="cd-block__title">Изменения состава и прав</h2>
          {journal.length ? <ol className="cd-timeline">{journal.map((event) => <li key={event.id}><p className="cd-timeline__meta">{stamp(state, event.at)} · {staffName(state, event.actor)}</p><p className="cd-timeline__text">{event.text}</p></li>)}</ol> : <p className="cd-muted">Изменений пока не было.</p>}
        </section>
      ) : null}
    </>
  );
}
