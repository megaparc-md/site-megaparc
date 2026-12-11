"use client";

import type { Ctx } from "@/components/commercial-desk/cards";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { clientTitle, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { KpiCard, KpiStrip, ZeroLine } from "@/components/commercial-desk/cards-v2";
import { DataTable, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { useQueryParam } from "@/components/commercial-desk/nav-state";
import { Empty, PageHead, Panel } from "@/components/commercial-desk/ui";
import { AttentionSlot } from "@/components/commercial-desk/deadlines";
import { waitingConversations } from "@/components/visit-planner/store";
import { setAddress } from "@/components/visit-planner/use-store";
import { toZoned } from "@/lib/visits/engine";
// 11.12.2026 · the prototypes' parts of «Задачи» (demonstration cabinet only — see Tasks below)
import { ApprovalsPrototype, AssignmentsPrototype, PROTOTYPES_ON } from "@/components/commercial-desk/prototypes";
import { DRILL_KEYS } from "@/components/commercial-desk/drill";
import { VIEW_KEYS } from "@/components/commercial-desk/nav-state";

/**
 * COMMERCIAL DESK — «Задачи» (Desk v2 · V2-1, the Release Manager's decision 10.12.2026: a VIEW of the record the Desk already has, no
 * server of its own). What an employee owes, in one list: the next actions due today or earlier, the viewings held without a result,
 * the dialogues waiting for an answer, the requests waiting for a confirmation. «Мои» = assigned to me (a dialogue without an operator
 * counts for everyone who reads the chat); «Команда» = every task the employee may see. The publication deadlines live in «Маркетинг и
 * финансы» (their own board) — linked, never copied. Filters in the address: ?scope=team&kind=next&overdue=1#tasks.
 */
type Kind = "next" | "result" | "reply" | "request";
const KINDS: readonly Kind[] = ["next", "result", "reply", "request"];
const SCOPES = ["me", "team"] as const;
const ALL = ["all", ...KINDS] as const;
/** the views of the address: the task kinds and «deadline» — the publication and promotion terms of «Маркетинг и финансы» (their own list, mkt.read) */
const VIEWS = [...ALL, "deadline"] as const;
const FLAG = ["0", "1"] as const;
const ICON: Record<Kind, IconName> = { next: "flag", result: "checkCircle", reply: "inbox", request: "calendar" };

const TEXT = {
  ru: {
    title: "Задачи", lead: "Всё, что ждёт действия: следующие шаги, итоги показов, ответы клиентам, подтверждения.",
    scope: { me: "Мои", team: "Команда" }, all: "Все", overdueOnly: "Только просроченные",
    kind: { next: "Следующее действие", result: "Итог показа", reply: "Ответ клиенту", request: "Подтвердить запрос" },
    kpi: { total: "Всего задач", overdue: "Просрочено", today: "На сегодня", reply: "Ждут ответа" },
    kpiNote: { total: "в выбранном круге", overdue: "срок прошёл", today: "срок сегодня", reply: "клиент написал последним" },
    bottlenecks: { title: "Узкие места", lead: "Где работа накапливается и требует внимания.", kind: "Тип задачи", open: "Открыто", overdue: "Просрочено", oldest: "Самая ранняя" },
    empty: "Задач нет — всё сделано.", emptyFiltered: "По этому фильтру задач нет.",
    calmTitle: "Задач нет — всё сделано", calmMe: "В вашем круге ничего не ждёт действия. Задачи отдела — в режиме «Команда».",
    calmTeam: "У отдела ничего не ждёт действия: следующие шаги, итоги показов, ответы клиентам и подтверждения выполнены.", showTeam: "Показать задачи команды",
    overdue: "просрочено", today: "сегодня", noResult: "итог не записан", wrote: (ago: string) => `клиент написал ${ago}`, wants: (when: string) => `просмотр ${when}`,
    deadlines: "Сроки публикаций и продвижения", deadlinesLink: "Открыть в «Маркетинг и финансы»", deadlineTab: "Сроки публикаций",
  },
  ro: {
    title: "Sarcini", lead: "Tot ce așteaptă o acțiune: pașii următori, rezultatele vizionărilor, răspunsuri clienților, confirmări.",
    scope: { me: "Ale mele", team: "Echipa" }, all: "Toate", overdueOnly: "Doar cele întârziate",
    kind: { next: "Acțiunea următoare", result: "Rezultatul vizionării", reply: "Răspuns clientului", request: "Confirmați cererea" },
    kpi: { total: "Total sarcini", overdue: "Întârziate", today: "Pentru azi", reply: "Așteaptă răspuns" },
    kpiNote: { total: "în cercul ales", overdue: "termenul a trecut", today: "termen azi", reply: "clientul a scris ultimul" },
    bottlenecks: { title: "Blocaje", lead: "Unde se acumulează lucrul și este nevoie de atenție.", kind: "Tipul sarcinii", open: "Deschise", overdue: "Întârziate", oldest: "Cea mai veche" },
    empty: "Nu sunt sarcini — totul este făcut.", emptyFiltered: "Nu sunt sarcini pentru acest filtru.",
    calmTitle: "Nu sunt sarcini — totul este făcut", calmMe: "În aria dumneavoastră nimic nu așteaptă o acțiune. Sarcinile departamentului — în modul «Echipa».",
    calmTeam: "Nimic nu așteaptă o acțiune în departament: pașii următori, rezultatele vizionărilor, răspunsurile și confirmările sunt făcute.", showTeam: "Afișați sarcinile echipei",
    overdue: "întârziat", today: "azi", noResult: "rezultatul nu este înregistrat", wrote: (ago: string) => `clientul a scris ${ago}`, wants: (when: string) => `vizionare ${when}`,
    deadlines: "Termenele publicărilor și promovării", deadlinesLink: "Deschideți în «Marketing și finanțe»", deadlineTab: "Termenele publicărilor",
  },
  en: {
    title: "Tasks", lead: "Everything waiting for an action: next steps, viewing results, replies to clients, confirmations.",
    scope: { me: "Mine", team: "Team" }, all: "All", overdueOnly: "Overdue only",
    kind: { next: "Next action", result: "Viewing result", reply: "Reply to the client", request: "Confirm the request" },
    kpi: { total: "All tasks", overdue: "Overdue", today: "Due today", reply: "Awaiting reply" },
    kpiNote: { total: "in the chosen scope", overdue: "past the due date", today: "due today", reply: "the client wrote last" },
    bottlenecks: { title: "Bottlenecks", lead: "Where work is accumulating and needs attention.", kind: "Task type", open: "Open", overdue: "Overdue", oldest: "Earliest" },
    empty: "No tasks — everything is done.", emptyFiltered: "No tasks for this filter.",
    calmTitle: "No tasks — everything is done", calmMe: "Nothing in your scope waits for an action. The department's tasks — in «Team».",
    calmTeam: "Nothing in the department waits for an action: next steps, viewing results, replies and confirmations are done.", showTeam: "Show the team's tasks",
    overdue: "overdue", today: "today", noResult: "no result recorded", wrote: (ago: string) => `the client wrote ${ago}`, wants: (when: string) => `viewing ${when}`,
    deadlines: "Publication and promotion deadlines", deadlinesLink: "Open in «Marketing & finance»", deadlineTab: "Publication terms",
  },
};

type Task = { key: string; kind: Kind; at: number; overdue: boolean; today: boolean; title: string; meta: string; open: () => void };

/** the tasks of the record in the employee's scope; «Главная» counts its tiles with the same function */
export function tasksOf(ctx: Ctx, scope: "me" | "team"): Task[] {
  const { state, now, actor } = ctx;
  const tz = state.config.timezone;
  const today = toZoned(now, tz).date;
  const mine = (id: string | null) => scope === "team" || id === actor.id;
  const name = (clientId: string | null) => { const client = state.clients.find((item) => item.id === clientId); return client ? clientTitle(client) : null; };
  const list: Task[] = [];
  for (const client of state.clients) {
    if (!client.nextAction || !mine(client.ownerId) || ["won", "lost"].includes(client.stage)) continue;
    const date = toZoned(client.nextAction.dueUtc, tz).date;
    if (date > today) continue;
    // overdue by TIME, the funnel's rule (active-leasing-metrics-v1: next_due < now) — a call due at 09:00 is overdue at 10:00 the same day
    list.push({ key: `n-${client.id}`, kind: "next", at: client.nextAction.dueUtc, overdue: client.nextAction.dueUtc < now, today: date === today, title: client.nextAction.text, meta: clientTitle(client), open: () => ctx.open({ client: client.id }) });
  }
  for (const visit of state.visits) {
    if (visit.status === "confirmed" && visit.endUtc < now && mine(visit.staffId)) {
      list.push({ key: `r-${visit.id}`, kind: "result", at: visit.endUtc, overdue: toZoned(visit.endUtc, tz).date < today, today: toZoned(visit.endUtc, tz).date === today, title: name(visit.clientId) ?? visit.ref, meta: `${propertyName(visit.propertyId)} · ${visit.ref}`, open: () => ctx.open({ visit: visit.id }) });
    }
    if (visit.status === "requested" && mine(visit.staffId)) {
      list.push({ key: `q-${visit.id}`, kind: "request", at: visit.createdAt, overdue: visit.startUtc < now, today: toZoned(visit.startUtc, tz).date === today, title: name(visit.clientId) ?? visit.ref, meta: `${propertyName(visit.propertyId)} · ${visit.ref}`, open: () => ctx.open({ visit: visit.id }) });
    }
  }
  if (ctx.may("chat.read")) {
    for (const talk of waitingConversations(state)) {
      // «Мои» = the dialogues assigned to me; a dialogue nobody accepted yet is the team's, never counted as anyone's own
      if (scope === "me" && talk.assigneeId !== actor.id) continue;
      list.push({ key: `t-${talk.id}`, kind: "reply", at: talk.lastVisitorAt, overdue: now - talk.lastVisitorAt > 24 * 3_600_000, today: true, title: name(talk.clientId) ?? (talk.contact?.name || talk.code), meta: talk.pageName, open: () => ctx.open({ chat: talk.id }) });
    }
  }
  return list.sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.at - b.at);
}

/* ---------------- 11.12.2026 prototypes: «Задачи | Поручения | Согласования» ----------------
 * OWNER 11.12.2026: the head's standalone assignments («Поручения», proto-assignments.tsx) and the approvals («Согласования»,
 * proto-approvals.tsx) live INSIDE «Задачи», not as a second task system. The switch shows only in the demonstration cabinet
 * (PROTOTYPES_ON; the production edition aliases prototypes.tsx to a stub); the first part is the list below, unchanged (TaskList).
 * The part is the address's `part` (as the merged sections' PartsBar in desk.tsx): switching clears the views, filters and drill-downs. */
const PARTS = ["tasks", "assignments", "approvals"] as const;
const PART_LABEL = {
  ru: { tasks: "Задачи", assignments: "Поручения", approvals: "Согласования" },
  ro: { tasks: "Sarcini", assignments: "Însărcinări", approvals: "Aprobări" },
  en: { tasks: "Tasks", assignments: "Assignments", approvals: "Approvals" },
};

export function Tasks({ ctx }: { ctx: Ctx }) {
  const label = PART_LABEL[useDeskLang()];
  const [part] = useQueryParam("part", PARTS, "tasks");
  if (!PROTOTYPES_ON) return <TaskList ctx={ctx} />;
  return (
    <>
      <div className="cd-tabs cd-parts" role="tablist" aria-label={label.tasks}>
        {PARTS.map((key) => (
          <button key={key} type="button" role="tab" aria-selected={part === key} onClick={() => setAddress({ query: { ...VIEW_KEYS, ...DRILL_KEYS, part: key === "tasks" ? null : key }, push: true })}>{label[key]}</button>
        ))}
      </div>
      {part === "assignments" ? <AssignmentsPrototype ctx={ctx} /> : part === "approvals" ? <ApprovalsPrototype ctx={ctx} /> : <TaskList ctx={ctx} />}
    </>
  );
}

/** «Задачи» — the list of what an employee owes (the first part; unchanged by the prototypes) */
function TaskList({ ctx }: { ctx: Ctx }) {
  const x = TEXT[useDeskLang()];
  const fmt = useFmt();
  // (OWNER «NEXT LEVEL», 11.12.2026) the head of the team opens on the team's work — never on an empty «Мои» while colleagues have overdue
  // items; an employee still opens on their own. Only the first view changes: «Мои / Команда» works as before.
  const leads = ctx.actor.roles.includes("administrator") || ctx.actor.roles.includes("management");
  const [scope, setScope] = useQueryParam("scope", SCOPES, leads ? "team" : "me");
  const [view, setKind] = useQueryParam("kind", VIEWS, "all");
  const terms = view === "deadline" && ctx.may("mkt.read");
  const kind = view === "deadline" ? "all" : view;
  const [overdue, setOverdue] = useQueryParam("overdue", FLAG, "0");
  const all = tasksOf(ctx, scope);
  const shown = all.filter((task) => (kind === "all" || task.kind === kind) && (overdue === "0" || task.overdue));
  const count = (pick: (task: Task) => boolean) => all.filter(pick).length;
  const overdueCount = count((task) => task.overdue);
  type Bottleneck = { kind: Kind; open: number; overdue: number; oldest: number };
  const bottlenecks: Bottleneck[] = KINDS.map((key) => {
    const rows = all.filter((task) => task.kind === key);
    return { kind: key, open: rows.length, overdue: rows.filter((task) => task.overdue).length, oldest: Math.min(...rows.map((task) => task.at)) };
  }).filter((row) => row.open > 0);
  const bottleneckColumns: DataColumn<Bottleneck>[] = [
    { key: "kind", label: x.bottlenecks.kind, primary: true, render: (row) => x.kind[row.kind] },
    { key: "open", label: x.bottlenecks.open, num: true, render: (row) => fmt.number(row.open), sortValue: (row) => row.open },
    { key: "overdue", label: x.bottlenecks.overdue, num: true, render: (row) => <span className={row.overdue ? "cd-task-bottlenecks__late" : undefined}>{fmt.number(row.overdue)}</span>, sortValue: (row) => row.overdue },
    { key: "oldest", label: x.bottlenecks.oldest, render: (row) => fmt.stamp(ctx.state, row.oldest), sortValue: (row) => row.oldest },
  ];
  // nothing waits (PRODUCT EXCELLENCE, 11.12): one calm statement instead of four zero cards, zero counters and an empty list — the
  // first thing a manager sees is that the work is done (and, in «Мои», where the department's work is)
  const nothing = all.length === 0 && !terms;
  const meta = (task: Task) => {
    const when = task.kind === "reply" ? x.wrote(fmt.ago(task.at, ctx.now)) : task.kind === "result" ? x.noResult : fmt.stamp(ctx.state, task.at);
    return [task.meta, when].filter(Boolean).join(" · ");
  };
  return (
    <>
      <PageHead title={x.title} lead={x.lead}>
        <div className="cd-segment" role="group" aria-label={x.title}>
          {SCOPES.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={scope === key} onClick={() => setScope(key)}>{x.scope[key]}</button>)}
        </div>
      </PageHead>
      {nothing ? (
        <section className="cd-tasks-calm">
          <span className="cd-tasks-calm__icon"><Icon name="checkCircle" size={26} /></span>
          <div className="cd-tasks-calm__body">
            <h2 className="cd-tasks-calm__title">{x.calmTitle}</h2>
            <p className="cd-tasks-calm__text">{scope === "me" ? x.calmMe : x.calmTeam}</p>
          </div>
          {scope === "me" ? <button type="button" className="cd-btn is-secondary" onClick={() => setScope("team")}>{x.showTeam}<Icon name="arrowRight" size={16} /></button> : null}
        </section>
      ) : <div className="cd-tasks-summary">
        <KpiStrip label={x.title} items={[
          { key: "total", label: x.kpi.total, value: fmt.number(all.length), raw: all.length, note: x.kpiNote.total, onOpen: () => { setKind("all"); setOverdue("0"); } },
          { key: "today", label: x.kpi.today, value: fmt.number(count((task) => task.today && !task.overdue)), raw: count((task) => task.today && !task.overdue), note: x.kpiNote.today },
          { key: "reply", label: x.kpi.reply, value: fmt.number(count((task) => task.kind === "reply")), raw: count((task) => task.kind === "reply"), note: x.kpiNote.reply, onOpen: () => setKind("reply") },
        ]} />
        {overdueCount > 0
          ? <KpiCard icon="alert" label={x.kpi.overdue} value={fmt.number(overdueCount)} raw={overdueCount} note={x.kpiNote.overdue} delta={{ text: x.overdue, tone: "attention" }} onOpen={() => setOverdue("1")} />
          : <ZeroLine items={[{ key: "overdue", label: x.kpi.overdue, onOpen: () => setOverdue("1") }]} />}
      </div>}
      {/* (OWNER «NEXT LEVEL», 11.12.2026) the work itself leads: the list in the main column, the bottlenecks beside it — not above it */}
      <div className={`cd-tasks-layout${!nothing && !terms && bottlenecks.length ? " has-aside" : ""}`}>
      <div className="cd-tasks-main">
      <nav className="cd-tabs cd-tabs--scroll" aria-label={x.title}>
        {ALL.map((key) => <button key={key} type="button" aria-current={!terms && kind === key ? "page" : undefined} className={!terms && kind === key ? "is-current" : undefined} onClick={() => setKind(key)}>{key === "all" ? x.all : x.kind[key]}<span className="cd-count">{key === "all" ? all.length : count((task) => task.kind === key)}</span></button>)}
        {ctx.may("mkt.read") ? <button type="button" aria-current={terms ? "page" : undefined} className={terms ? "is-current" : undefined} onClick={() => setKind("deadline")}>{x.deadlineTab}</button> : null}
      </nav>
      {terms ? <AttentionSlot ctx={ctx} /> : nothing ? null : <>
      <label className="cd-check"><input type="checkbox" checked={overdue === "1"} onChange={(event) => setOverdue(event.target.checked ? "1" : "0")} /><span>{x.overdueOnly}</span></label>
      <Panel title={kind === "all" ? x.all : x.kind[kind]} count={shown.length}>
        {shown.length ? (
          <ul className="cd-queue">
            {shown.map((task) => (
              <li key={task.key} className={`cd-queue__item is-${task.overdue ? "overdue" : task.kind === "reply" || task.kind === "request" ? "talk" : "next"}`}>
                <button type="button" className="cd-queue__open" onClick={task.open}>
                  <span className="cd-queue__icon"><Icon name={ICON[task.kind]} size={18} /></span>
                  <span className="cd-queue__body">
                    <span className="cd-queue__kind">{x.kind[task.kind]}{task.overdue ? ` · ${x.overdue}` : task.today && task.kind !== "reply" ? ` · ${x.today}` : ""}</span>
                    <span className="cd-queue__title">{task.title}</span>
                    <span className="cd-queue__meta">{meta(task)}</span>
                  </span>
                  <Icon name="arrowRight" size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : <Empty text={all.length ? x.emptyFiltered : x.empty} icon="checkCircle" />}
      </Panel>
      </>}
      </div>
      {!nothing && !terms && bottlenecks.length ? (
        <Panel title={x.bottlenecks.title} className="cd-task-bottlenecks cd-tasks-aside">
          <p className="cd-task-bottlenecks__lead">{x.bottlenecks.lead}</p>
          <DataTable caption={x.bottlenecks.title} columns={bottleneckColumns} rows={bottlenecks} rowKey={(row) => row.kind}
            onOpen={(row) => { setKind(row.kind); setOverdue("0"); }} rowTone={(row) => (row.overdue ? "attention" : null)} />
        </Panel>
      ) : null}
      </div>
      {ctx.may("mkt.read") && !terms ? (
        <p className="cd-band cd-band--quiet"><Icon name="flag" size={16} /><span>{x.deadlines}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ hash: "marketing", push: true })}>{x.deadlinesLink}<Icon name="arrowRight" size={16} /></button></p>
      ) : null}
    </>
  );
}
