"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { clientTitle, propertyLabel, propertyName, useFmt, whenOf, type Fmt } from "@/components/commercial-desk/labels";
import { visitProperties } from "@/data/visit-planner";
import { sourceName, useDeskText, type DeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, BoardEmpty, ChatStatusChip, Empty, Kpi, PageHead, Panel, SourceTag, StageChip, StatusChip } from "@/components/commercial-desk/ui";
import { FunnelSection, OpportunityBoard, ReactivationPanel, negotiates, opportunitiesReady } from "@/components/commercial-desk/opportunities";
import { funnelMode } from "@/components/commercial-desk/funnel-adapter";
import { useLostText } from "@/components/commercial-desk/lost-deals-text";
import { PortfolioPanel, SiteSlot, TeamPanel } from "@/components/commercial-desk/dashboard";
import { Executive } from "@/components/commercial-desk/executive";
import { AttentionSlot } from "@/components/commercial-desk/deadlines";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { deskPages, deskStore, serverMode } from "@/components/visit-planner/remote";
import { addBlock, clock, confirmVisit, removeBlock, resetState, snapshotOf, updateConfig, updateStaff, waitingConversations, type DemoVisit, type DeskState } from "@/components/visit-planner/actions";
import { commit, setAddress } from "@/components/visit-planner/use-store";
import { addDays, confirmsAnyVisit, fromMinutes, icsCalendar, isHoliday, onTimeOff, slotsForDate, toMinutes, toZoned, weekdayOf, type DealStage, type Interval, type LocalDate, type Staff, type Weekday, type WeekHours } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — the sections (OWNER «PREMIUM REAL ESTATE WORKSPACE», 04.12.2026, on the sections of «VISIT PLANNER & COMMERCIAL
 * DESK» V1 / V2). Every list and every figure is derived from the one record the server sends in the employee's scope — nothing is
 * typed twice, nothing is shown that the record cannot count. The actions and their permission checks are the ones of the earlier
 * cabinet, unchanged; only the presentation is new.
 */
const todayOf = (ctx: Ctx) => toZoned(ctx.now, ctx.state.config.timezone).date;
const byStart = (a: DemoVisit, b: DemoVisit) => a.startUtc - b.startUtc;
const goTo = (hash: string) => setAddress({ hash });
const ACTIVE_STAGES: DealStage[] = ["visit_planned", "visited", "offer_sent", "negotiation"];

/** may this employee confirm this request — the same rule as the visit card and the server (Codex re-audit 02.12.2026) */
const confirmable = (ctx: Ctx, visit: DemoVisit) => visit.status === "requested" && ctx.may("visit.confirm") && (confirmsAnyVisit(ctx.actor.roles) || visit.staffId === ctx.actor.id);

function VisitRow({ ctx, visit, quick = false }: { ctx: Ctx; visit: DemoVisit; quick?: boolean }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const client = state.clients.find((item) => item.id === visit.clientId);
  const when = whenOf(state, visit);
  return (
    <li className="cd-line">
      <button type="button" className="cd-row" onClick={() => ctx.open({ visit: visit.id })}>
        <span className="cd-row__time"><b>{when.time}</b><span>{fmt.dayRelative(when.date, todayOf(ctx))}</span></span>
        <span className="cd-row__body">
          <span className="cd-row__main">{client ? clientTitle(client) : "—"}</span>
          <span className="cd-row__meta"><span className="cd-prop"><Icon name="building" size={14} />{propertyName(visit.propertyId)}</span><span>{fmt.staffName(state, visit.staffId)}</span><span className="cd-mono">{visit.ref}</span></span>
        </span>
        <StatusChip status={visit.status} />
      </button>
      {quick && confirmable(ctx, visit) ? <button type="button" className="cd-btn is-secondary is-sm is-confirm cd-line__quick" onClick={() => commit(confirmVisit(state, visit.id, ctx.actor.id, clock()))}><Icon name="check" size={16} /><span>{t.requests.confirm}</span></button> : null}
    </li>
  );
}

/* ================================================================== */
/* Главная — the commercial overview                                    */
/* ================================================================== */

type QueueItem = { key: string; kind: keyof DeskText["overview"]["kind"]; icon: IconName; at: number; title: string; meta: string; chip?: ReactNode; open: () => void; quick?: ReactNode };

export function Today({ ctx, properties = [] }: { ctx: Ctx; properties?: DeskProperty[] }) {
  const { state, now } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const today = todayOf(ctx);
  const hour = Number(toZoned(now, state.config.timezone).time.slice(0, 2));
  const firstName = (ctx.actor.name.includes("·") ? ctx.actor.name.split("·")[0].trim() : ctx.actor.name.split(/\s+/)[0]) || ctx.actor.name;
  const day = state.visits.filter((visit) => whenOf(state, visit).date === today && ["requested", "confirmed", "completed", "no_show"].includes(visit.status)).sort(byStart);
  const requests = state.visits.filter((visit) => visit.status === "requested").sort(byStart);
  const enquiries = state.enquiries.filter((item) => !item.handled);
  const waiting = waitingConversations(state);
  const due = state.clients.filter((client) => client.nextAction && toZoned(client.nextAction.dueUtc, state.config.timezone).date <= today).sort((a, b) => (a.nextAction?.dueUtc ?? 0) - (b.nextAction?.dueUtc ?? 0));
  const overdue = due.filter((client) => toZoned(client.nextAction?.dueUtc ?? 0, state.config.timezone).date < today);
  const awaiting = state.visits.filter((visit) => visit.status === "confirmed" && visit.endUtc < now);
  const newTalks = state.conversations.filter((talk) => talk.status === "new");
  const deals = state.clients.filter((client) => ACTIVE_STAGES.includes(client.stage));
  const offers30 = state.offers.filter((offer) => (offer.sentAt ?? offer.at) >= now - 30 * 86_400_000);
  const upcoming = state.visits.filter((visit) => ["requested", "confirmed"].includes(visit.status) && whenOf(state, visit).date > today && whenOf(state, visit).date <= addDays(today, 7)).sort(byStart);
  const executive = ctx.may("analytics.read");
  const nameOf = (clientId: string | null) => { const client = state.clients.find((item) => item.id === clientId); return client ? clientTitle(client) : null; };

  const queue: QueueItem[] = [
    ...waiting.map((talk): QueueItem => ({
      key: `t-${talk.id}`, kind: "talk", icon: "inbox", at: talk.lastVisitorAt, title: nameOf(talk.clientId) ?? (talk.contact?.name || t.common.visitor(talk.code)),
      meta: `${talk.pageName} · ${talk.assigneeId ? fmt.staffName(state, talk.assigneeId) : t.overview.noOperator} · ${t.overview.clientWrote(fmt.ago(talk.lastVisitorAt, now))}`, chip: <ChatStatusChip status={talk.status} />,
      open: () => ctx.open({ chat: talk.id }), quick: ctx.may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => ctx.open({ create: talk.id })}>{t.overview.planVisit}</button> : undefined,
    })),
    ...requests.map((visit): QueueItem => {
      const when = whenOf(state, visit);
      return {
        key: `r-${visit.id}`, kind: "request", icon: "calendar", at: visit.createdAt, title: nameOf(visit.clientId) ?? visit.ref,
        meta: `${propertyName(visit.propertyId)} · ${t.overview.wantsViewing(`${fmt.dayRelative(when.date, today)}, ${when.time}`)} · ${fmt.staffName(state, visit.staffId)}`, chip: <StatusChip status={visit.status} />,
        open: () => ctx.open({ visit: visit.id }), quick: confirmable(ctx, visit) ? <button type="button" className="cd-btn is-secondary is-sm is-confirm" onClick={() => commit(confirmVisit(state, visit.id, ctx.actor.id, clock()))}><Icon name="check" size={16} /><span>{t.overview.confirm}</span></button> : undefined,
      };
    }),
    ...enquiries.map((item): QueueItem => ({
      key: `q-${item.id}`, kind: "call", icon: "phone", at: item.at, title: item.title, meta: `${sourceName(t, item.channel)} · ${fmt.ago(item.at, now)} · ${item.excerpt}`,
      open: () => goTo("requests"), quick: ctx.may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => ctx.open({ create: item.id })}>{t.requests.createVisit}</button> : undefined,
    })),
    ...awaiting.map((visit): QueueItem => ({
      key: `a-${visit.id}`, kind: "result", icon: "flag", at: visit.endUtc, title: nameOf(visit.clientId) ?? visit.ref, meta: `${propertyName(visit.propertyId)} · ${fmt.stamp(state, visit.startUtc)} · ${t.overview.resultMissing}`,
      open: () => ctx.open({ visit: visit.id }),
    })),
    ...overdue.map((client): QueueItem => ({
      key: `o-${client.id}`, kind: "overdue", icon: "alert", at: client.nextAction?.dueUtc ?? 0, title: client.nextAction?.text ?? "", meta: `${clientTitle(client)} · ${fmt.dayRelative(toZoned(client.nextAction?.dueUtc ?? 0, state.config.timezone).date, today)} · ${fmt.staffName(state, client.ownerId)}`,
      open: () => ctx.open({ client: client.id }),
    })),
  ].sort((a, b) => a.at - b.at);

  // interest by property — the clients in work and the coming viewings, read from the same record; on «Главная» as the executive overview
  // (09.12.2026) the portfolio table carries these columns for the register's properties, the bars stay only where no property list exists
  const interest = properties.length ? [] : Object.entries(state.clients.filter((client) => !["won", "lost"].includes(client.stage)).reduce<Record<string, number>>((acc, client) => ({ ...acc, [client.propertyId]: (acc[client.propertyId] ?? 0) + 1 }), {}))
    .map(([id, clients]) => ({ id, clients, visits: state.visits.filter((visit) => visit.propertyId === id && ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= now).length }))
    .sort((a, b) => b.clients - a.clients);
  const topInterest = Math.max(1, ...interest.map((item) => item.clients));

  return (
    <>
      <PageHead eyebrow={fmt.dayLong(today)} title={t.overview.greeting(hour < 12 ? "morning" : hour < 18 ? "day" : "evening", firstName)} lead={t.overview.lead} />
      {/* the executive overview (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026): GET /v1/desk/executive for the roles that read analytics —
          it replaces the six operational tiles and the «Коммерция» / «Маркетинг» slots; the roles without analytics keep the tiles */}
      {executive ? <Executive ctx={ctx} properties={properties} /> : null}
      {executive ? null : <div className="cd-kpis">
        <Kpi icon="alert" label={t.overview.kpi.reaction} value={waiting.length + requests.length + enquiries.length} note={t.overview.kpi.reactionNote} tone={waiting.length + requests.length + enquiries.length ? "attention" : undefined} onClick={() => goTo("requests")} />
        <Kpi icon="inbox" label={t.overview.kpi.newTalks} value={newTalks.length} note={t.overview.kpi.newTalksNote} onClick={() => goTo("chat")} />
        <Kpi icon="calendar" label={t.overview.kpi.today} value={day.length} note={t.overview.kpi.todayNote(day.filter((visit) => visit.status === "confirmed").length)} tone="info" onClick={() => goTo("calendar")} />
        <Kpi icon="deals" label={t.overview.kpi.deals} value={deals.length} note={t.overview.kpi.dealsNote} tone="pending" onClick={() => goTo("deals")} />
        <Kpi icon="offer" label={t.overview.kpi.offers} value={offers30.length} note={t.overview.kpi.offersNote} tone={offers30.length ? "success" : undefined} onClick={ctx.may("client.read") ? () => goTo("offers") : undefined} />
        <Kpi icon="clock" label={t.overview.kpi.overdue} value={overdue.length + awaiting.length} note={t.overview.kpi.overdueNote} tone={overdue.length + awaiting.length ? "attention" : undefined} />
      </div>}

      <div className="cd-grid-main">
        <div className="cd-stack">
          <Panel title={t.overview.queue} count={queue.length}>
            {queue.length ? (
              <ul className="cd-queue">
                {queue.map((item) => (
                  <li key={item.key} className={`cd-queue__item is-${item.kind}`}>
                    <button type="button" className="cd-queue__open" onClick={item.open}>
                      <span className="cd-queue__icon"><Icon name={item.icon} size={18} /></span>
                      <span className="cd-queue__body">
                        <span className="cd-queue__kind">{t.overview.kind[item.kind]}</span>
                        <span className="cd-queue__title">{item.title}</span>
                        <span className="cd-queue__meta">{item.meta}</span>
                      </span>
                      {item.chip}
                    </button>
                    {item.quick ? <span className="cd-queue__quick">{item.quick}</span> : null}
                  </li>
                ))}
              </ul>
            ) : <Empty text={t.overview.queueEmpty} icon="checkCircle" />}
            {enquiries.length ? <p className="cd-muted">{t.overview.calls(enquiries.length)}</p> : null}
          </Panel>
          <Panel title={t.overview.schedule} count={day.length} action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => goTo("calendar")}>{t.nav.calendar}<Icon name="arrowRight" size={16} /></button>}>
            {day.length ? <ol className="cd-agenda-line">{day.map((visit) => { const when = whenOf(state, visit); const client = state.clients.find((item) => item.id === visit.clientId); return (
              <li key={visit.id} className={`is-${visit.status}${visit.endUtc < now ? " is-past" : ""}`}>
                <span className="cd-agenda-line__time"><b>{when.time}</b><span>{when.end}</span></span>
                <button type="button" className="cd-agenda-line__card" onClick={() => ctx.open({ visit: visit.id })}>
                  <span className="cd-agenda-line__title">{client ? clientTitle(client) : visit.ref}</span>
                  <span className="cd-agenda-line__meta"><span className="cd-prop"><Icon name="building" size={14} />{propertyName(visit.propertyId)}</span><span>{fmt.staffName(state, visit.staffId)}</span></span>
                  <StatusChip status={visit.status} />
                </button>
              </li>
            ); })}</ol> : <Empty text={t.overview.scheduleEmpty} icon="calendar" />}
          </Panel>
        </div>
        <div className="cd-stack">
          <Panel title={t.overview.upcoming} count={upcoming.length}>
            {upcoming.length ? <ul className="cd-rows">{upcoming.slice(0, 8).map((visit) => <VisitRow key={visit.id} ctx={ctx} visit={visit} />)}</ul> : <Empty text={t.overview.upcomingEmpty} icon="calendar" />}
          </Panel>
          <Panel title={t.overview.next} count={due.length}>
            {due.length ? (
              <ul className="cd-rows">
                {due.map((client) => { const date = toZoned(client.nextAction?.dueUtc ?? 0, state.config.timezone).date; return (
                  <li key={client.id} className="cd-line"><button type="button" className="cd-row" onClick={() => ctx.open({ client: client.id })}>
                    <span className="cd-row__body"><span className="cd-row__main">{client.nextAction?.text}</span><span className="cd-row__meta"><span>{clientTitle(client)}</span><span className={date < today ? "is-late" : ""}>{fmt.dayRelative(date, today)}</span><span>{fmt.staffName(state, client.ownerId)}</span></span></span>
                  </button></li>
                ); })}
              </ul>
            ) : <Empty text={t.overview.nextEmpty} />}
          </Panel>
          {properties.length ? null : <Panel title={t.overview.interest}>
            {interest.length ? (
              <ul className="cd-bars">
                {interest.map((item) => (
                  <li key={item.id}>
                    <span className="cd-bars__name"><Icon name="building" size={16} />{propertyName(item.id)}</span>
                    <span className="cd-bars__track" aria-hidden="true"><i style={{ width: `${(item.clients / topInterest) * 100}%` }} /></span>
                    <span className="cd-bars__figures"><b>{item.clients}</b> {t.overview.interestClients} · <b>{item.visits}</b> {t.overview.interestVisits}</span>
                  </li>
                ))}
              </ul>
            ) : <Empty text={t.overview.interestEmpty} icon="building" />}
          </Panel>}
        </div>
      </div>

      {/* the executive overview (OWNER «Commercial Operating System» §7 / §9): each source in its own slot, every figure with its method */}
      {/* publication and promotion deadlines (4c r5): the server answers only for mkt.read and hides the slot otherwise */}
      <AttentionSlot ctx={ctx} />
      <PortfolioPanel ctx={ctx} properties={properties} />
      {ctx.may("analytics.read") ? (
        <>
          {/* the team — now and over 30 days, counted like «Коммерция»; named rows for administrator / management only (the panel checks audit.read) */}
          <TeamPanel ctx={ctx} />
          <SiteSlot ctx={ctx} />
        </>
      ) : null}
    </>
  );
}

/* ================================================================== */
/* Календарь показов                                                     */
/* ================================================================== */
export function WeekCalendar({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const today = todayOf(ctx);
  const monday = (date: LocalDate) => addDays(date, 1 - weekdayOf(date));
  const [start, setStart] = useState<LocalDate>(monday(today));
  const [staffId, setStaffId] = useState("");
  // OWNER «MOSCOVA 9 — ONLINE BOOKING»: one property or all of them — the free time of every property with online booking
  const [place, setPlace] = useState("");
  const snapshot = useMemo(() => snapshotOf(state), [state]);
  const workdays = ([1, 2, 3, 4, 5, 6, 7] as Weekday[]).filter((day) => state.config.week[day]?.length);
  const days = workdays.map((day) => addDays(start, day - 1));
  const times = useMemo(() => {
    const set = new Set<string>();
    for (const day of workdays) for (const hours of state.config.week[day] ?? []) for (let m = toMinutes(hours.from); m <= toMinutes(hours.to) - state.config.visitMinutes; m += state.config.stepMinutes) set.add(fromMinutes(m));
    return [...set].sort();
  }, [state.config, workdays]);
  const conductors = state.staff.filter((person) => person.conducts && person.active);
  // the .ics subscription — an extra, read-only: the planner's own calendar stays the source of the entries (OWNER V2 §5)
  const feed = () => {
    const mine = state.visits.filter((visit) => visit.status === "confirmed" && (ctx.actor.conducts ? visit.staffId === ctx.actor.id : true));
    const text = icsCalendar(t.calendar.icsCalendar(ctx.actor.name), mine.map((visit) => { const client = state.clients.find((item) => item.id === visit.clientId); return { uid: `${visit.ref}@megaparc.md`, startUtc: visit.startUtc, endUtc: visit.endUtc, title: t.calendar.icsEvent(propertyName(visit.propertyId)), location: propertyName(visit.propertyId), description: `${visit.ref}${client?.company ? ` · ${client.company}` : ""}`, stampUtc: visit.updatedAt }; }));
    const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    // P2-PROD-002: the working mode names real exports without «DEMO»; the demonstration keeps its mark
    link.download = serverMode ? "MEGAPARC-vizionari.ics" : "MEGAPARC-visits-DEMO.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const cell = (date: LocalDate, time: string) => {
    const visits = state.visits.filter((visit) => { const when = whenOf(state, visit); return when.date === date && when.time === time && ["requested", "confirmed", "completed", "no_show"].includes(visit.status) && (!place || visit.propertyId === place) && (!staffId || visit.staffId === staffId); });
    const block = state.blocks.find((item) => item.date === date && toMinutes(item.from) <= toMinutes(time) && toMinutes(time) < toMinutes(item.to) && (!staffId || item.staffId === null || item.staffId === staffId));
    const free = (place ? [place] : visitProperties).some((id) => slotsForDate(snapshot, id, date, ctx.now, { internal: true, staffId: staffId || undefined }).some((slot) => slot.time === time));
    return { visits, block, free };
  };
  const event = (visit: DemoVisit, time: string) => { const client = state.clients.find((item) => item.id === visit.clientId); return (
    <button key={visit.id} type="button" className={`cd-event is-${visit.status}`} onClick={() => ctx.open({ visit: visit.id })}>
      <b>{time} · {client?.company || client?.name}</b>
      <span>{propertyName(visit.propertyId)} · {fmt.staffName(state, visit.staffId)}</span>
      <span className="cd-event__status">{t.visitStatus[visit.status]}</span>
    </button>
  ); };
  return (
    <>
      <PageHead eyebrow={t.nav.calendar} title={`${fmt.dayMonth(days[0] ?? start)} — ${fmt.dayMonth(days[days.length - 1] ?? addDays(start, 6))}`} lead={t.calendar.lead}>
        <div className="cd-toolbar">
          <div className="cd-segment" role="group" aria-label={t.nav.calendar}>
            <button type="button" className="cd-iconbtn" onClick={() => setStart(addDays(start, -7))} aria-label={t.calendar.prev}><Icon name="chevronLeft" size={18} /></button>
            <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setStart(monday(today))}>{t.calendar.thisWeek}</button>
            <button type="button" className="cd-iconbtn" onClick={() => setStart(addDays(start, 7))} aria-label={t.calendar.next}><Icon name="chevronRight" size={18} /></button>
          </div>
          <select className="cd-select cd-select--auto" value={place} onChange={(changeEvent) => setPlace(changeEvent.target.value)} aria-label={t.calendar.property}>
            <option value="">{t.calendar.allProperties}</option>
            {Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}
          </select>
          <select className="cd-select cd-select--auto" value={staffId} onChange={(changeEvent) => setStaffId(changeEvent.target.value)} aria-label={t.calendar.staff}>
            <option value="">{t.common.allStaff}</option>
            {conductors.map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)}</option>)}
          </select>
          <button type="button" className="cd-btn is-secondary is-sm" onClick={feed} title={t.calendar.icsTitle}><Icon name="download" size={16} /><span>{t.calendar.ics}</span></button>
        </div>
      </PageHead>
      <ul className="cd-legend" aria-label={t.nav.calendar}>
        <li className="is-requested">{t.calendar.legend.requested}</li><li className="is-confirmed">{t.calendar.legend.confirmed}</li><li className="is-completed">{t.calendar.legend.done}</li><li className="is-block">{t.calendar.legend.block}</li><li className="is-free">{t.calendar.legend.free}</li>
      </ul>
      <div className="cd-week" style={{ "--cd-days": days.length } as CSSProperties}>
        <div className="cd-week__corner" aria-hidden="true" />
        {days.map((date) => {
          const holiday = isHoliday(state.config, date);
          const away = conductors.filter((person) => onTimeOff(person, date));
          return (
            <div key={date} className={`cd-week__day${date === today ? " is-today" : ""}`}>
              <b>{fmt.dayShort(date)}</b>
              {holiday ? <span className="cd-week__note">{t.calendar.holiday(fmt.server(holiday.name))}</span> : null}
              {away.map((person) => <span key={person.id} className="cd-week__note">{t.calendar.away(person.name)}</span>)}
            </div>
          );
        })}
        {times.map((time) => (
          <div key={time} className="cd-week__row">
            <div className="cd-week__time">{time}</div>
            {days.map((date) => {
              const { visits, block, free } = cell(date, time);
              return (
                <div key={date} className={`cd-week__cell${date === today ? " is-today" : ""}`} data-day={fmt.dayShort(date)}>
                  {visits.map((visit) => event(visit, time))}
                  {!visits.length && block ? <span className="cd-event is-block"><b>{t.calendar.closed}</b><span>{block.reason || t.calendar.block}</span></span> : null}
                  {!visits.length && !block && free && ctx.may("visit.create") ? <button type="button" className="cd-free" onClick={() => ctx.open({ create: "new" })} aria-label={t.calendar.freeAria(fmt.dayShort(date), time)}><Icon name="plus" size={14} /><span>{t.calendar.free}</span></button> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {/* phones: the same week as an agenda — a day, its visits, its closed time, what is still free */}
      <div className="cd-agenda">
        {days.map((date) => {
          const holiday = isHoliday(state.config, date);
          const cells = times.map((time) => ({ time, ...cell(date, time) }));
          const free = cells.filter((item) => !item.visits.length && !item.block && item.free).map((item) => item.time);
          return (
            <section key={date} className={`cd-agenda__day${date === today ? " is-today" : ""}`}>
              <h2>{fmt.dayLong(date)}{date === today ? <span className="cd-agenda__today">{t.common.today}</span> : null}</h2>
              {holiday ? <p className="cd-muted">{t.calendar.holiday(fmt.server(holiday.name))}</p> : null}
              {conductors.filter((person) => onTimeOff(person, date)).map((person) => <p key={person.id} className="cd-muted">{t.calendar.away(person.name)}</p>)}
              {cells.flatMap((item) => item.visits.map((visit) => event(visit, item.time)))}
              {cells.filter((item) => !item.visits.length && item.block).map((item) => <span key={item.time} className="cd-event is-block"><b>{t.calendar.closedAt(item.time)}</b><span>{item.block?.reason || t.calendar.block}</span></span>)}
              {free.length ? <p className="cd-agenda__free">{t.calendar.freeList(free.join(" · "))}</p> : !cells.some((item) => item.visits.length) ? <p className="cd-muted">{t.calendar.noFree}</p> : null}
            </section>
          );
        })}
      </div>
    </>
  );
}

/* ================================================================== */
/* Заявки и звонки                                                       */
/* ================================================================== */
export function Requests({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const requests = state.visits.filter((visit) => visit.status === "requested").sort(byStart);
  const enquiries = state.enquiries.filter((item) => !item.handled).sort((a, b) => b.at - a.at);
  const waiting = waitingConversations(state).sort((a, b) => b.lastVisitorAt - a.lastVisitorAt);
  return (
    <>
      <PageHead eyebrow={t.nav.requests} title={t.requests.title} lead={t.requests.lead} />
      <Panel title={t.requests.visits} count={requests.length}>
        {requests.length ? <ul className="cd-rows">{requests.map((visit) => <VisitRow key={visit.id} ctx={ctx} visit={visit} quick />)}</ul> : <Empty text={t.requests.visitsEmpty} />}
      </Panel>
      <Panel title={t.requests.talks} count={waiting.length}>
        {waiting.length ? (
          <ul className="cd-rows">
            {waiting.map((talk) => { const client = state.clients.find((item) => item.id === talk.clientId); const first = state.messages.find((message) => message.conversationId === talk.id && message.direction === "visitor"); return (
              <li key={talk.id} className="cd-line">
                <button type="button" className="cd-row" onClick={() => ctx.open({ chat: talk.id })}>
                  <span className="cd-row__body">
                    <span className="cd-row__main">{client ? clientTitle(client) : t.common.visitor(talk.code)}</span>
                    <span className="cd-row__meta"><SourceTag source={talk.channel} label={t.channel[talk.channel] ?? talk.channel} /><span>{fmt.stamp(state, talk.lastVisitorAt)}</span>{first?.body ? <span className="cd-row__quote">{first.body}</span> : null}</span>
                  </span>
                  <ChatStatusChip status={talk.status} />
                </button>
                {ctx.may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm cd-line__quick" onClick={() => ctx.open({ create: talk.id })}><span>{t.requests.planVisit}</span></button> : null}
              </li>
            ); })}
          </ul>
        ) : <Empty text={t.requests.talksEmpty} />}
      </Panel>
      <Panel title={t.requests.calls} count={enquiries.length}>
        {enquiries.length ? (
          <ul className="cd-rows">
            {enquiries.map((item) => (
              <li key={item.id} className="cd-line">
                <div className="cd-row is-static">
                  <span className="cd-row__body">
                    <span className="cd-row__main">{item.title}</span>
                    <span className="cd-row__meta"><SourceTag source={item.channel} label={sourceName(t, item.channel)} /><span>{fmt.stamp(state, item.at)}</span><span className="cd-row__quote">{item.excerpt}</span></span>
                  </span>
                </div>
                {ctx.may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm cd-line__quick" onClick={() => ctx.open({ create: item.id })}><span>{t.requests.createVisit}</span></button> : null}
              </li>
            ))}
          </ul>
        ) : <Empty text={t.requests.callsEmpty} />}
      </Panel>
    </>
  );
}

/* ================================================================== */
/* Визиты                                                                */
/* ================================================================== */
export function Visits({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const [tab, setTab] = useState<"upcoming" | "past" | "closed">("upcoming");
  const lists = {
    upcoming: state.visits.filter((visit) => ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= ctx.now).sort(byStart),
    past: state.visits.filter((visit) => ["completed", "no_show"].includes(visit.status) || (visit.status === "confirmed" && visit.endUtc < ctx.now)).sort((a, b) => b.startUtc - a.startUtc),
    closed: state.visits.filter((visit) => ["cancelled", "declined"].includes(visit.status)).sort((a, b) => b.startUtc - a.startUtc),
  };
  const tabs = ["upcoming", "past", "closed"] as const;
  return (
    <>
      <PageHead eyebrow={t.nav.visits} title={t.visits.title} lead={t.visits.lead}>
        {ctx.may("visit.create") ? <button type="button" className="cd-btn is-primary" onClick={() => ctx.open({ create: "new" })}><Icon name="plus" size={16} /><span>{t.shell.newVisit}</span></button> : null}
      </PageHead>
      <div className="cd-tabs" role="tablist">{tabs.map((key) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{t.visits.tabs[key]}<span className="cd-count">{lists[key].length}</span></button>)}</div>
      <Panel>
        {lists[tab].length ? <ul className="cd-rows">{lists[tab].map((visit) => <VisitRow key={visit.id} ctx={ctx} visit={visit} quick={tab === "upcoming"} />)}</ul> : <Empty text={t.common.emptyHere} icon="calendar" />}
        {tab !== "upcoming" ? <More show={(limitsOf()?.visits?.total ?? 0) > state.visits.length && deskPages.more("visits")} label={t.visits.more} load={deskPages.moreVisits} /> : null}
      </Panel>
    </>
  );
}

/* ---------- P2-SCALE-001: «показать ещё» — what the server holds beyond the working set, read in the employee's scope ---------- */
const limitsOf = () => deskStore.get().state?.limits;
function More({ show, label, load }: { show: boolean; label: string; load: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const t = useDeskText();
  if (!serverMode || !show) return null;
  return (
    <p className="cd-more">
      <button type="button" className="cd-btn is-secondary" disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); void load().finally(() => setBusy(false)); }}>{busy ? <span className="cd-spinner" aria-hidden="true" /> : null}<span>{busy ? t.common.loading : label}</span></button>
    </p>
  );
}

/* ================================================================== */
/* Клиенты                                                               */
/* ================================================================== */
export function Clients({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const [query, setQuery] = useState("");
  const today = todayOf(ctx);
  // the working mode: the search also asks the server — a card beyond the working set is found too (in the employee's scope)
  useEffect(() => {
    const text = query.trim();
    if (!serverMode || text.length < 2) return;
    const timer = window.setTimeout(() => void deskPages.searchClients(text), 400);
    return () => window.clearTimeout(timer);
  }, [query]);
  const list = state.clients.filter((client) => `${client.name} ${client.company} ${client.phone} ${client.email}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHead eyebrow={t.nav.clients} title={t.clients.title} lead={t.clients.lead}>
        {ctx.may("visit.create") ? <button type="button" className="cd-btn is-primary" onClick={() => ctx.open({ create: "new" })}><Icon name="plus" size={16} /><span>{t.clients.newClient}</span></button> : null}
      </PageHead>
      <label className="cd-search">
        <span className="cd-visually-hidden">{t.clients.search}</span>
        <Icon name="search" size={18} />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.clients.searchPlaceholder} />
      </label>
      <Panel className="cd-panelbox--flush">
        {list.length ? (
          <div className="cd-dtable" role="table" aria-label={t.clients.title}>
            <div className="cd-dtable__head" role="row"><span role="columnheader">{t.clients.cols.client}</span><span role="columnheader">{t.clients.cols.source}</span><span role="columnheader">{t.clients.cols.owner}</span><span role="columnheader">{t.clients.cols.next}</span><span role="columnheader">{t.clients.cols.stage}</span></div>
            {list.map((client) => (
              <button key={client.id} type="button" className="cd-dtable__row" role="row" onClick={() => ctx.open({ client: client.id })}>
                <span role="cell" className="cd-dtable__lead"><Avatar name={client.company || client.name} /><span><b>{client.company || client.name}</b><span>{client.company ? client.name : client.phone || client.email}</span>{client.duplicateOf ? <em className="cd-flag">{t.clients.duplicate}</em> : null}</span></span>
                <span role="cell"><SourceTag source={client.source} label={sourceName(t, client.source)} /></span>
                <span role="cell" className="cd-dtable__muted">{fmt.staffName(state, client.ownerId)}</span>
                <span role="cell" className="cd-dtable__muted">{client.nextAction ? <>{client.nextAction.text} <span className={toZoned(client.nextAction.dueUtc, state.config.timezone).date < today ? "is-late" : ""}>· {fmt.dayRelative(toZoned(client.nextAction.dueUtc, state.config.timezone).date, today)}</span></> : "—"}</span>
                <span role="cell"><StageChip stage={client.stage} /></span>
              </button>
            ))}
          </div>
        ) : <Empty text={t.common.nothingFound} icon="search" />}
        <More show={!query.trim() && (limitsOf()?.clients?.total ?? 0) > state.clients.length && deskPages.more("clients")} label={t.clients.more} load={deskPages.moreClients} />
      </Panel>
    </>
  );
}

/* ================================================================== */
/* Переговоры                                                            */
/* ================================================================== */
export function Deals({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const today = todayOf(ctx);
  const columns: DealStage[] = ["visit_planned", "visited", "offer_sent", "negotiation", "won", "lost"];
  const lostText = useLostText();
  // the negotiating roles and management: the board by commercial opportunities and the reactivation list (OWNER «LOST DEALS …»)
  // Active Leasing 1.0 (OWNER 10.12.2026): the funnel of nine stages from a server that sends its fields, and always in the demonstration
  if (negotiates(ctx) && opportunitiesReady(state) && funnelMode(state) !== "off") return <FunnelSection ctx={ctx} />;
  if (negotiates(ctx) && opportunitiesReady(state)) return (
    <>
      <PageHead eyebrow={t.nav.deals} title={t.deals.title} lead={t.deals.lead} />
      <ReactivationPanel ctx={ctx} />
      <OpportunityBoard ctx={ctx} />
    </>
  );
  return (
    <>
      <PageHead eyebrow={t.nav.deals} title={t.deals.title} lead={t.deals.lead} />
      {serverMode && negotiates(ctx) ? <p className="cd-muted cd-muted--note">{lostText.board.older}</p> : null}
      <div className="cd-board">
        {columns.map((stage) => {
          const items = state.clients.filter((client) => client.stage === stage);
          return (
            <section key={stage} className={`cd-board__col is-${stage}`} aria-label={t.stage[stage]}>
              <h2 className="cd-board__title"><span>{t.stage[stage]}</span><span className="cd-count">{items.length}</span></h2>
              {items.map((client) => (
                <button key={client.id} type="button" className="cd-deal" onClick={() => ctx.open({ client: client.id })}>
                  <b>{client.company || client.name}</b>
                  <span>{client.company ? client.name : sourceName(t, client.source)}</span>
                  <span className="cd-deal__foot"><span className="cd-person"><Avatar name={fmt.staffName(state, client.ownerId)} size="sm" />{fmt.staffName(state, client.ownerId)}</span><span className="cd-prop"><Icon name="building" size={14} />{propertyName(client.propertyId)}</span></span>
                  {client.nextAction ? <em className={toZoned(client.nextAction.dueUtc, state.config.timezone).date < today ? "is-late" : ""}>{t.deals.next(client.nextAction.text, fmt.dayRelative(toZoned(client.nextAction.dueUtc, state.config.timezone).date, today))}</em> : null}
                  {client.lostReason ? <em>{client.lostReason}</em> : null}
                </button>
              ))}
              {!items.length ? <BoardEmpty /> : null}
            </section>
          );
        })}
      </div>
    </>
  );
}

/* ================================================================== */
/* Коммерческие предложения — the offers handed to clients (read from the same record) */
/* ================================================================== */
/** `extra` — the demonstration's prototype of the offer builder (desk.tsx passes it only while PROTOTYPES_ON), placed under the head */
export function Offers({ ctx, extra }: { ctx: Ctx; extra?: ReactNode }) {
  const { state, now } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const list = [...state.offers].sort((a, b) => (b.sentAt ?? b.at) - (a.sentAt ?? a.at));
  const last30 = list.filter((offer) => (offer.sentAt ?? offer.at) >= now - 30 * 86_400_000).length;
  const atStage = state.clients.filter((client) => client.stage === "offer_sent").length;
  return (
    <>
      <PageHead eyebrow={t.nav.offers} title={t.offers.title} lead={t.offers.lead} />
      {extra}
      <div className="cd-kpis cd-kpis--three">
        <Kpi icon="offer" label={t.offers.total} value={list.length} />
        <Kpi icon="clock" label={t.offers.last30} value={last30} tone={last30 ? "success" : undefined} />
        <Kpi icon="deals" label={t.offers.atStage} value={atStage} tone="pending" onClick={() => goTo("deals")} />
      </div>
      <Panel className="cd-panelbox--flush">
        {list.length ? (
          <div className="cd-dtable cd-dtable--offers" role="table" aria-label={t.offers.title}>
            <div className="cd-dtable__head" role="row"><span role="columnheader">{t.offers.cols.offer}</span><span role="columnheader">{t.offers.cols.client}</span><span role="columnheader">{t.offers.cols.channel}</span><span role="columnheader">{t.offers.cols.sent}</span><span role="columnheader">{t.offers.cols.by}</span></div>
            {list.map((offer) => { const client = state.clients.find((item) => item.id === offer.clientId); return (
              <button key={offer.id} type="button" className="cd-dtable__row" role="row" onClick={() => client && ctx.open({ client: client.id })} disabled={!client}>
                <span role="cell" className="cd-dtable__lead"><span className="cd-filetile"><Icon name="offer" size={18} /></span><span><b>{offer.title}</b>{offer.note ? <span>{offer.note}</span> : null}</span></span>
                <span role="cell">{client ? clientTitle(client) : "—"}</span>
                <span role="cell" className="cd-dtable__muted">{offer.channel ? t.offerChannel[offer.channel] ?? offer.channel : "—"}</span>
                <span role="cell" className="cd-dtable__muted cd-mono">{fmt.stamp(state, offer.sentAt ?? offer.at)}</span>
                <span role="cell" className="cd-dtable__muted">{fmt.staffName(state, offer.by)}</span>
              </button>
            ); })}
          </div>
        ) : <Empty text={t.offers.empty} icon="offer" />}
        <More show={Boolean(limitsOf()?.offers?.more) && deskPages.more("offers")} label={t.offers.more} load={deskPages.moreOffers} />
      </Panel>
    </>
  );
}

/* ================================================================== */
/* Журнал                                                                */
/* ================================================================== */
export function History({ ctx }: { ctx: Ctx }) {
  const { state } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const [only, setOnly] = useState<"all" | "client" | "staff">("all");
  const [who, setWho] = useState("");
  const full = ctx.may("audit.read");
  const events = [...state.events].sort((a, b) => b.at - a.at).filter((event) => (only === "all" || (only === "client" ? event.actor === "client" : event.actor !== "client" && event.actor !== "system")) && (!who || event.actor === who || event.fromStaff === who || event.toStaff === who)).slice(0, serverMode ? 3000 : full ? 400 : 120);
  return (
    <>
      <PageHead eyebrow={t.nav.history} title={full ? t.history.titleFull : t.history.titleShort} lead={full ? t.history.leadFull : t.history.leadShort}>
        <select className="cd-select cd-select--auto" value={who} onChange={(event) => setWho(event.target.value)} aria-label={t.calendar.staff}><option value="">{t.common.allStaff}</option>{state.staff.filter((person) => !person.roles.every((role) => role === "management")).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select>
      </PageHead>
      <div className="cd-tabs" role="tablist">{(["all", "client", "staff"] as const).map((key) => <button key={key} type="button" role="tab" aria-selected={only === key} onClick={() => setOnly(key)}>{t.history.tabs[key]}</button>)}</div>
      <Panel>
        {events.length ? <Timeline fmt={fmt} t={t} state={state} events={events} ctx={ctx} /> : <Empty text={t.common.emptyHere} icon="log" />}
        <More show={Boolean(limitsOf()?.events?.more) && deskPages.more("events")} label={t.history.more} load={deskPages.moreEvents} />
      </Panel>
    </>
  );
}

function Timeline({ fmt, t, state, events, ctx }: { fmt: Fmt; t: DeskText; state: DeskState; events: DeskState["events"]; ctx: Ctx }) {
  return (
    <ol className="cd-timeline cd-timeline--wide">
      {events.map((event) => {
        const client = state.clients.find((item) => item.id === event.clientId);
        return (
          <li key={event.id} className={event.internal ? "is-internal" : event.actor === "client" ? "is-client" : ""}>
            <p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(state, event.at)}</span> · {fmt.staffName(state, event.actor)}{event.internal ? <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internalShort}</span> : null}</p>
            <p className="cd-timeline__text">{fmt.server(event.text)}{client ? <> — <button type="button" className="cd-link" onClick={() => ctx.open(event.visitId ? { visit: event.visitId } : { client: client.id })}>{clientTitle(client)}</button></> : event.conversationId ? <> — <button type="button" className="cd-link" onClick={() => ctx.open({ chat: event.conversationId as string })}>{t.history.dialogue}</button></> : null}</p>
          </li>
        );
      })}
    </ol>
  );
}

/* ================================================================== */
/* Расписание: параметры записи                                          */
/* ================================================================== */
const hoursText = (hours: Interval[] | undefined) => (hours ?? []).map((item) => `${item.from}–${item.to}`).join(", ");
const parseHours = (text: string): Interval[] | null => {
  const out: Interval[] = [];
  for (const part of text.split(",").map((item) => item.trim()).filter(Boolean)) {
    const match = part.match(/^(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const from = `${match[1].padStart(2, "0")}:${match[2]}`, to = `${match[3].padStart(2, "0")}:${match[4]}`;
    if (toMinutes(to) <= toMinutes(from) || toMinutes(to) > 24 * 60) return null;
    out.push({ from, to });
  }
  return out;
};

export function Schedule({ ctx }: { ctx: Ctx }) {
  const { state, actor } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const s = t.schedule;
  const edit = ctx.may("schedule.edit");
  const avail = ctx.may("availability.edit");
  const manage = ctx.may("staff.manage");
  const today = todayOf(ctx);
  const [error, setError] = useState("");
  const at = clock;
  const number = (key: "visitMinutes" | "stepMinutes" | "bufferMinutes" | "minNoticeHours" | "horizonDays" | "propertyCapacity", label: string, unit: string, min: number, max: number, step = 1) => (
    <label className="cd-field cd-param">
      <span className="cd-field__label">{label}</span>
      <span className="cd-param__box"><input type="number" min={min} max={max} step={step} value={state.config[key]} disabled={!edit} onChange={(event) => { const value = Number(event.target.value); if (Number.isFinite(value) && value >= min && value <= max) commit(updateConfig(state, { [key]: value }, actor.id, at())); }} />{unit ? <em>{unit}</em> : null}</span>
    </label>
  );
  const setHours = (day: Weekday, text: string) => {
    const parsed = parseHours(text);
    if (!parsed) return setError(s.badHours(text));
    setError("");
    const week = { ...state.config.week };
    if (parsed.length) week[day] = parsed; else delete week[day];
    commit(updateConfig(state, { week }, actor.id, at()));
  };
  const addHoliday = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date") ?? ""), name = String(data.get("name") ?? "").trim();
    if (!date) return;
    commit(updateConfig(state, { holidays: [...state.config.holidays.filter((item) => item.date !== date), { date, name: name || s.holidayDefault }].sort((a, b) => a.date.localeCompare(b.date)) }, actor.id, at()));
    event.currentTarget.reset();
  };
  const addOff = (staffId: string) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const from = String(data.get("from") ?? ""), to = String(data.get("to") ?? "") || from;
    if (!from || to < from) return;
    const person = state.staff.find((item) => item.id === staffId);
    if (!person) return;
    commit(updateStaff(state, staffId, { timeOff: [...person.timeOff, { from, to, reason: String(data.get("reason") ?? "").trim() || s.offDefault }] }, actor.id, at()));
    event.currentTarget.reset();
  };
  // an employee's own hours: empty — the property's hours; «-» — the employee does not show that day
  const setOwnHours = (person: Staff, day: Weekday, text: string) => {
    const week: WeekHours = { ...(person.week ?? {}) };
    const value = text.trim();
    if (!value) delete week[day];
    else if (value === "-" || value === "—") week[day] = [];
    else { const parsed = parseHours(value); if (!parsed) return setError(s.badHours(text)); week[day] = parsed; }
    setError("");
    commit(updateStaff(state, person.id, { week: Object.keys(week).length ? week : undefined }, actor.id, at()));
  };
  const ownText = (person: Staff, day: Weekday) => (person.week?.[day] === undefined ? "" : person.week[day]?.length ? hoursText(person.week[day]) : "-");
  const addManualBlock = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date") ?? ""), from = String(data.get("from") ?? ""), to = String(data.get("to") ?? ""), who = String(data.get("who") ?? "");
    if (!date || !from || !to || to <= from) return setError(s.badBlock);
    setError("");
    // «place:<slug>» — the whole property (any MEGAPARC property); otherwise one employee
    const place = who.startsWith("place:") ? who.slice(6) : null;
    commit(addBlock(state, { propertyId: place, staffId: place ? null : who || null, date, from, to, reason: String(data.get("reason") ?? "").trim() }, actor.id, at()));
    event.currentTarget.reset();
  };
  return (
    <>
      <PageHead eyebrow={t.nav.schedule} title={s.title} lead={s.lead} />
      {!edit ? <p className="cd-notice"><Icon name="lock" size={16} /><span>{s.readOnly(fmt.rolesLabel(actor.roles), avail)}</span></p> : null}
      {error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
      <Panel title={s.general}>
        <div className="cd-params">
          {number("visitMinutes", s.visitMinutes, s.unitMin, 15, 180, 15)}
          {number("stepMinutes", s.stepMinutes, s.unitMin, 15, 120, 15)}
          {number("bufferMinutes", s.bufferMinutes, s.unitMin, 0, 60, 15)}
          {number("minNoticeHours", s.minNoticeHours, s.unitHour, 0, 96)}
          {number("horizonDays", s.horizonDays, s.unitDay, 7, 120)}
          {number("propertyCapacity", s.propertyCapacity, "", 1, 3)}
        </div>
      </Panel>
      <div className="cd-grid-half">
        <Panel title={s.week}>
          <ul className="cd-hours">
            {([1, 2, 3, 4, 5, 6, 7] as Weekday[]).map((day) => (
              <li key={day}><label><span>{t.weekday[day]}</span><input key={hoursText(state.config.week[day])} type="text" defaultValue={hoursText(state.config.week[day])} placeholder={s.dayOff} disabled={!edit} onBlur={(event) => { if (event.target.value.trim() !== hoursText(state.config.week[day])) setHours(day, event.target.value); }} /></label></li>
            ))}
          </ul>
          <p className="cd-muted">{s.hoursHint}</p>
        </Panel>
        <Panel title={s.holidays}>
          <ul className="cd-rows cd-rows--tight">
            {state.config.holidays.filter((item) => item.date >= today).map((item) => (
              <li key={item.date} className="cd-line"><div className="cd-row is-static"><span className="cd-row__body"><span className="cd-row__main cd-mono">{fmt.dayNumeric(item.date)}</span><span className="cd-row__meta">{fmt.server(item.name)}</span></span>{edit ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => commit(updateConfig(state, { holidays: state.config.holidays.filter((other) => other.date !== item.date) }, actor.id, at()))}>{t.common.remove}</button> : null}</div></li>
            ))}
          </ul>
          {edit ? <form className="cd-inline" onSubmit={addHoliday}><input type="date" name="date" min={today} aria-label={s.holidayDate} required /><input type="text" name="name" placeholder={s.holidayName} aria-label={s.holidayName} /><button type="submit" className="cd-btn is-secondary is-sm"><Icon name="plus" size={16} /><span>{t.common.add}</span></button></form> : null}
          <p className="cd-muted">{s.holidaysHint}</p>
        </Panel>
      </div>
      <Panel title={s.people}>
        <ul className="cd-staff">
          {state.staff.map((person) => (
            <li key={person.id}>
              <div className="cd-staff__head">
                <span className="cd-person"><Avatar name={person.name} /><b>{fmt.person(person.name)}</b></span><span className="cd-muted">{fmt.rolesLabel(person.roles)}{person.conducts ? ` · ${s.conducts}` : ""}{person.active ? "" : ` · ${s.off}`}</span>
              </div>
              {person.conducts ? (
                <>
                  {person.timeOff.map((off, index) => <p key={`${off.from}-${index}`} className="cd-staff__off"><span className="cd-mono">{fmt.dayNumeric(off.from)} — {fmt.dayNumeric(off.to)}</span> · {fmt.server(off.reason)}{avail ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => commit(updateStaff(state, person.id, { timeOff: person.timeOff.filter((_, i) => i !== index) }, actor.id, at()))}>{t.common.remove}</button> : null}</p>)}
                  {avail ? <form className="cd-inline" onSubmit={addOff(person.id)}><input type="date" name="from" min={today} aria-label={s.offFrom} required /><input type="date" name="to" min={today} aria-label={s.offTo} /><input type="text" name="reason" placeholder={s.offReason} aria-label={s.blockReason} /><button type="submit" className="cd-btn is-secondary is-sm"><Icon name="plus" size={16} /><span>{s.addOff}</span></button></form> : null}
                  <details className="cd-own">
                    <summary><Icon name="chevronDown" size={16} />{s.ownHours} · {person.week ? s.ownSet : s.ownProperty}</summary>
                    <ul className="cd-hours">
                      {([1, 2, 3, 4, 5, 6, 7] as Weekday[]).map((day) => (
                        <li key={day}><label><span>{t.weekday[day]}</span><input key={ownText(person, day)} type="text" defaultValue={ownText(person, day)} placeholder={hoursText(state.config.week[day]) || s.dayOff} disabled={!avail} onBlur={(event) => { if (event.target.value.trim() !== ownText(person, day)) setOwnHours(person, day, event.target.value); }} /></label></li>
                      ))}
                    </ul>
                    <p className="cd-muted">{s.ownHint}</p>
                  </details>
                </>
              ) : null}
            </li>
          ))}
        </ul>
        {!manage ? <p className="cd-muted">{s.staffOnlyAdmin}</p> : null}
      </Panel>
      <Panel title={s.blocks}>
        <ul className="cd-rows cd-rows--tight">
          {state.blocks.filter((block) => block.date >= today).sort((a, b) => a.date.localeCompare(b.date)).map((block) => (
            <li key={block.id} className="cd-line"><div className="cd-row is-static"><span className="cd-row__body"><span className="cd-row__main cd-mono">{fmt.dayNumeric(block.date)}, {block.from}–{block.to}</span><span className="cd-row__meta">{block.staffId ? fmt.staffName(state, block.staffId) : t.common.wholeProperty}{block.reason ? ` · ${block.reason}` : ""}</span></span>{avail ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => commit(removeBlock(state, block.id, actor.id, at()))}>{t.common.lift}</button> : null}</div></li>
          ))}
        </ul>
        {avail ? (
          <form className="cd-inline" onSubmit={addManualBlock}>
            <input type="date" name="date" min={today} aria-label={s.blockDay} required /><input type="time" name="from" step={900} aria-label={s.blockFrom} required /><input type="time" name="to" step={900} aria-label={s.blockTo} required />
            <select name="who" className="cd-select" aria-label={s.blockWho}>{Object.keys(propertyLabel).map((id) => <option key={`place:${id}`} value={`place:${id}`}>{`${propertyName(id)} · ${t.common.wholeProperty}`}</option>)}{state.staff.filter((person) => person.conducts).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select>
            <input type="text" name="reason" placeholder={s.blockReason} aria-label={s.blockReason} /><button type="submit" className="cd-btn is-secondary is-sm"><Icon name="lock" size={16} /><span>{s.blockSubmit}</span></button>
          </form>
        ) : null}
      </Panel>
      {serverMode ? null : <Panel title={s.demo}>
        <p className="cd-muted">{s.demoText}</p>
        <button type="button" className="cd-btn is-danger is-sm" onClick={() => commit(resetState(clock()))}><span>{s.demoReset}</span></button>
      </Panel>}
    </>
  );
}

export type SectionKey = "today" | "tasks" | "chat" | "calendar" | "requests" | "visits" | "properties" | "clients" | "deals" | "offers" | "history" | "analytics" | "ads" | "marketing" | "partners" | "site" | "media" | "schedule" | "staff" | "settings";
export const sectionCount = (state: DeskState, key: SectionKey) => (key === "chat" ? waitingConversations(state).length : key === "requests" ? state.visits.filter((visit) => visit.status === "requested").length + state.enquiries.filter((item) => !item.handled).length : 0);
