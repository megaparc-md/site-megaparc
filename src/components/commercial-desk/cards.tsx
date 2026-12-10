"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { clientTitle, propertyLabel, propertyName, useFmt, whenOf, type Fmt } from "@/components/commercial-desk/labels";
import { sourceName, useDeskText, type DeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { Avatar, SourceTag, StageChip, StatusChip } from "@/components/commercial-desk/ui";
import { ClientNextAction, OpportunitiesSection, negotiates, opportunitiesReady } from "@/components/commercial-desk/opportunities";
import { funnelMode } from "@/components/commercial-desk/funnel-adapter";
import { CALENDAR_WEEKS, Calendar, SlotList, mondayOf } from "@/components/visit-planner/calendar";
import {
  addNote, assignDuties, assignVisit, clock, type Duty, cancelVisit, eraseClient, confirmVisit, declineVisit, keepApart, linkConversation, mergeClients, moveVisit, recordResult, registerClient, requestVisit, revealContacts, sendOffer, offerChannelLabel, setNextAction, setStage, snapshotOf, verifyLink,
  type DemoClient, type DemoEnquiry, type DemoVisit, type DeskState, type Locale,
} from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import { deskPages, serverMode } from "@/components/visit-planner/remote";
import { addDays, canDo, confirmsAnyVisit, fromZoned, takesDuty, openDays, slotsForDate, toZoned, type DealStage, type LocalDate, type Permission, type Slot, type Staff, type VisitSource } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — the cards (OWNER «PREMIUM REAL ESTATE WORKSPACE» §9, 04.12.2026, on the cards of «VISIT PLANNER & COMMERCIAL
 * DESK» V1 / V2): a visit, a client — the commercial manager's workspace, its data in blocks by meaning — and a new visit. Every action
 * goes through the store (and so through the engine and, in the working mode, the server); what a role may not do is not offered — the
 * server enforces the same table on every request, the cabinet only mirrors it. Contacts a role may not see arrive masked from the
 * server — never hidden by styling alone. Internal comments carry the mark «только для сотрудников» and never reach the visitor.
 */
/** an instant as the value of a datetime-local field, in the browser's own time */
const localInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export type Ctx = { state: DeskState; now: number; actor: Staff; may: (permission: Permission) => boolean; open: (target: { visit?: string; client?: string; create?: string; chat?: string } | null) => void };

export function Drawer({ title, kicker, onClose, children, size = "md", head }: { title: string; kicker?: string; onClose: () => void; children: ReactNode; size?: "md" | "lg" | "xl"; head?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useDeskText();
  // the latest close action without re-running the effect: an inline onClose would otherwise move the focus back to the panel on every render
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    // cards can stack (a client opened from the property card): Escape closes only the card on top — the last panel in the document
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const panels = document.querySelectorAll(".cd-drawer__panel");
      if (panels[panels.length - 1] === ref.current) close.current();
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("cd-locked");
    return () => {
      document.removeEventListener("keydown", onKey);
      // the page stays locked while another card is still open (the cleanup runs after this panel has left the document)
      if (!document.querySelector(".cd-drawer__panel")) document.documentElement.classList.remove("cd-locked");
      previous?.focus?.();
    };
  }, []);
  return (
    <div className="cd-drawer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={`cd-drawer__panel is-${size}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header className="cd-drawer__head">
          <div className="cd-drawer__titles">
            {kicker ? <p className="cd-eyebrow">{kicker}</p> : null}
            <h2 className="cd-drawer__title">{title}</h2>
            {head}
          </div>
          <button type="button" className="cd-iconbtn" onClick={onClose} aria-label={t.card.close}><Icon name="close" /></button>
        </header>
        <div className="cd-drawer__body">{children}</div>
      </div>
    </div>
  );
}

function Section({ title, children, internal, icon, aside }: { title: string; children: ReactNode; internal?: boolean; icon?: Parameters<typeof Icon>[0]["name"]; aside?: ReactNode }) {
  const t = useDeskText();
  return (
    <section className={`cd-sec${internal ? " is-internal" : ""}`} aria-label={title}>
      <h3 className="cd-sec__title">{icon ? <Icon name={icon} size={16} /> : null}<span>{title}</span>{internal ? <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internal}</span> : null}{aside ? <span className="cd-sec__aside">{aside}</span> : null}</h3>
      {children}
    </section>
  );
}

/** choose a free interval — the same calendar as the visitor's, with the employee's rules (no minimum notice, no horizon) */
function SlotPicker({ ctx, propertyId, ignoreVisitId, staffId, value, onChange }: { ctx: Ctx; propertyId: string; ignoreVisitId?: string; staffId?: string; value: Slot | null; onChange: (slot: Slot | null) => void }) {
  const { state, now } = ctx;
  const t = useDeskText();
  const today = toZoned(now, state.config.timezone).date;
  const last = addDays(today, 120);
  const options = useMemo(() => ({ internal: true, ignoreVisitId, staffId: staffId || undefined }), [ignoreVisitId, staffId]);
  const snapshot = useMemo(() => snapshotOf(state), [state]);
  const [start, setStart] = useState<LocalDate>(mondayOf(value?.date ?? today));
  const [date, setDate] = useState<LocalDate | null>(value?.date ?? null);
  const open = useMemo(() => openDays(snapshot, propertyId, start, CALENDAR_WEEKS * 7, now, options), [snapshot, propertyId, start, now, options]);
  const slots = useMemo(() => (date ? slotsForDate(snapshot, propertyId, date, now, options) : []), [snapshot, propertyId, date, now, options]);
  return (
    <div className="cd-picker">
      <Calendar start={start} today={today} last={last} open={open} selected={date} intl={t.intl} labels={t.calendarLabels} onStart={setStart} onSelect={(next) => { setDate(next); onChange(null); }} />
      {date ? (slots.length ? <SlotList slots={slots} selected={value?.startUtc ?? null} onSelect={onChange} /> : <p className="cd-muted">{t.card.noSlots}</p>) : <p className="cd-muted">{t.card.pickDay}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* A visit                                                              */
/* ------------------------------------------------------------------ */

export function VisitCard({ ctx, visit }: { ctx: Ctx; visit: DemoVisit }) {
  const { state, actor, may } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const c = t.card;
  const client = state.clients.find((item) => item.id === visit.clientId) as DemoClient;
  const when = whenOf(state, visit);
  const today = toZoned(ctx.now, state.config.timezone).date;
  const [panel, setPanel] = useState<"move" | "decline" | "cancel" | "result" | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const conductors = state.staff.filter((person) => person.conducts && person.active && person.properties.includes(visit.propertyId));
  const events = state.events.filter((event) => event.visitId === visit.id).sort((a, b) => b.at - a.at);
  const at = clock;
  const close = () => { setPanel(null); setText(""); setSlot(null); setError(""); };
  const confirms = may("visit.confirm") && (confirmsAnyVisit(actor.roles) || visit.staffId === actor.id);

  const move = () => {
    if (!slot) return;
    const result = moveVisit(state, visit.id, slot.startUtc, actor.id, at());
    if (!result.ok) return setError(c.taken);
    commit(result.state);
    close();
  };
  const assign = (staffId: string) => {
    const result = assignVisit(state, visit.id, staffId, actor.id, at());
    if (!result.ok) return setError(c.busy);
    setError("");
    commit(result.state);
  };

  return (
    <Drawer title={`${propertyName(visit.propertyId)} · ${fmt.dayRelative(when.date, today)}, ${when.time}`} kicker={c.visitKicker(visit.ref)} onClose={() => ctx.open(null)}
      head={<div className="cd-drawer__chips"><StatusChip status={visit.status} />{visit.movedFrom ? <span className="cd-tag"><Icon name="clock" size={12} />{c.moved}</span> : null}</div>}>
      <div className="cd-when">
        <span className="cd-when__day"><Icon name="calendar" size={18} />{fmt.dayLong(when.date)}</span>
        <span className="cd-when__time cd-mono">{when.time}–{when.end}</span>
        <span className="cd-muted">{t.common.chisinau}</span>
      </div>
      <dl className="cd-facts">
        <div><dt>{c.client}</dt><dd>{client ? <button type="button" className="cd-link" onClick={() => ctx.open({ client: client.id })}>{clientTitle(client)}</button> : "—"}</dd></div>
        <div><dt>{c.contacts}</dt><dd>{client?.phone}{client?.email ? ` · ${client.email}` : ""} · {t.locale[visit.locale]}</dd></div>
        <div><dt>{c.source}</dt><dd><SourceTag source={visit.source} label={sourceName(t, visit.source)} /></dd></div>
        <div>
          <dt>{c.responsible}</dt>
          <dd>
            {may("visit.assign") && canDo(visit.status, "assign") ? (
              <select className="cd-select" value={visit.staffId ?? ""} onChange={(event) => assign(event.target.value)} aria-label={c.responsibleAria}>
                {conductors.map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)}</option>)}
              </select>
            ) : <span className="cd-person"><Avatar name={fmt.staffName(state, visit.staffId)} size="sm" />{fmt.staffName(state, visit.staffId)}</span>}
          </dd>
        </div>
        {visit.clientNote ? <div><dt>{c.wishes}</dt><dd>{visit.clientNote}</dd></div> : null}
        {visit.clientMessage ? <div><dt>{c.told}</dt><dd>{visit.clientMessage}</dd></div> : null}
        {visit.result ? <div className="is-internal"><dt>{c.result} <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internal}</span></dt><dd>{visit.result}</dd></div> : null}
      </dl>
      {error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}

      {panel === null ? (
        <div className="cd-actions">
          {confirms && canDo(visit.status, "confirm") ? <button type="button" className="cd-btn is-primary" onClick={() => commit(confirmVisit(state, visit.id, actor.id, at()))}><Icon name="check" size={16} /><span>{c.confirm}</span></button> : null}
          {may("visit.result") && canDo(visit.status, "complete") && visit.startUtc <= ctx.now ? <button type="button" className="cd-btn is-primary" onClick={() => setPanel("result")}><Icon name="flag" size={16} /><span>{c.recordResult}</span></button> : null}
          {may("visit.reschedule") && canDo(visit.status, "reschedule") ? <button type="button" className="cd-btn is-secondary" onClick={() => setPanel("move")}><Icon name="calendar" size={16} /><span>{c.move}</span></button> : null}
          {confirms && canDo(visit.status, "decline") ? <button type="button" className="cd-btn is-secondary" onClick={() => setPanel("decline")}><span>{c.decline}</span></button> : null}
          {may("visit.cancel") && visit.status === "confirmed" ? <button type="button" className="cd-btn is-danger-quiet" onClick={() => setPanel("cancel")}><span>{c.cancel}</span></button> : null}
          {may("visit.result") && canDo(visit.status, "complete") && visit.startUtc > ctx.now ? <button type="button" className="cd-btn is-tertiary" onClick={() => setPanel("result")}>{c.resultLink}</button> : null}
        </div>
      ) : null}

      {panel === "move" ? (
        <section className="cd-panel" aria-label={c.moveTitle}>
          <p className="cd-panel__title">{c.moveTitle}</p>
          <SlotPicker ctx={ctx} propertyId={visit.propertyId} ignoreVisitId={visit.id} value={slot} onChange={setSlot} />
          <p className="cd-muted">{c.moveNote}</p>
          <div className="cd-actions"><button type="button" className="cd-btn is-primary" disabled={!slot} onClick={move}><span>{slot ? c.moveTo(slot.time) : c.move}</span></button><button type="button" className="cd-btn is-tertiary" onClick={close}>{c.keep}</button></div>
        </section>
      ) : null}
      {panel === "decline" || panel === "cancel" ? (
        <section className="cd-panel is-danger" aria-label={panel === "decline" ? c.declineTitle : c.cancelTitle}>
          <p className="cd-panel__title">{panel === "decline" ? c.declineTitle : c.cancelTitle}</p>
          <label className="cd-field"><span className="cd-field__label">{c.messageToClient} <em><Icon name="eye" size={12} />{c.clientSees}</em></span><textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} placeholder={c.messageExample} /></label>
          <div className="cd-actions">
            <button type="button" className="cd-btn is-danger" onClick={() => { commit(panel === "decline" ? declineVisit(state, visit.id, actor.id, text.trim(), at()) : cancelVisit(state, visit.id, actor.id, text.trim(), at())); close(); }}><span>{panel === "decline" ? c.decline : c.cancelTitle}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={close}>{t.common.back}</button>
          </div>
        </section>
      ) : null}
      {panel === "result" ? (
        <section className="cd-panel is-internal" aria-label={c.resultTitle}>
          <p className="cd-panel__title">{c.resultTitle} <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internal}</span></p>
          <label className="cd-field"><span className="cd-field__label">{c.resultQuestion}</span><textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} placeholder={c.resultExample} /></label>
          <div className="cd-actions">
            <button type="button" className="cd-btn is-primary" onClick={() => { commit(recordResult(state, visit.id, "completed", text.trim(), actor.id, at())); close(); }}><Icon name="checkCircle" size={16} /><span>{c.held}</span></button>
            <button type="button" className="cd-btn is-secondary" onClick={() => { commit(recordResult(state, visit.id, "no_show", text.trim(), actor.id, at())); close(); }}><Icon name="ban" size={16} /><span>{c.noShow}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={close}>{t.common.back}</button>
          </div>
        </section>
      ) : null}

      {client ? <Responsibility state={state} visit={visit} client={client} fmt={fmt} t={t} /> : null}

      <TelegramPreview state={state} visit={visit} fmt={fmt} t={t} />

      <Section title={c.notes} internal icon="note">
        {may("note.write") && client ? (
          <form className="cd-note" onSubmit={(event: FormEvent) => { event.preventDefault(); if (!note.trim()) return; commit(addNote(state, client.id, visit.id, note.trim(), actor.id, at())); setNote(""); }}>
            <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder={c.notePlaceholder} aria-label={c.noteAria} />
            <button type="submit" className="cd-btn is-secondary is-sm"><span>{t.common.add}</span></button>
          </form>
        ) : null}
        <Timeline state={state} events={events} fmt={fmt} t={t} />
      </Section>
    </Drawer>
  );
}

/** the responsibility for a visit — read from the journal of actions, never typed: who took the request, confirmed, conducts, moved, cancelled, recorded the result */
function Responsibility({ state, visit, client, fmt, t }: { state: DeskState; visit: DemoVisit; client: DemoClient; fmt: Fmt; t: DeskText }) {
  const events = state.events.filter((event) => event.visitId === visit.id);
  const last = (kinds: string[]) => [...events].reverse().find((event) => kinds.includes(event.kind)) ?? null;
  const who = (event: DeskState["events"][number] | null) => (event ? `${fmt.staffName(state, event.actor)} · ${fmt.stamp(state, event.at)}` : "—");
  const talk = state.conversations.find((item) => item.id === visit.conversationId) ?? null;
  const r = t.card.resp;
  const confirmEvent = last(["confirm"]);
  const rows: [string, string][] = [
    [r.accepted, talk?.acceptedBy ? `${fmt.staffName(state, talk.acceptedBy)}${talk.acceptedAt ? ` · ${fmt.stamp(state, talk.acceptedAt)}` : ""}` : who(last(["request"]))],
    [r.chat, talk?.assigneeId ? fmt.staffName(state, talk.assigneeId) : "—"],
    [r.owner, client.ownerId ? fmt.staffName(state, client.ownerId) : "—"],
    [r.confirmed, visit.confirmedBy ? `${fmt.staffName(state, visit.confirmedBy)}${confirmEvent ? ` · ${fmt.stamp(state, confirmEvent.at)}` : ""}` : who(confirmEvent)],
    [r.conducts, fmt.staffName(state, visit.staffId)],
    [r.moved, who(last(["move"]))],
    [r.cancelled, who(last(["cancel", "decline"]))],
    [r.result, who(last(["result", "no_show"]))],
    [r.negotiator, client.negotiatorId ? fmt.staffName(state, client.negotiatorId) : "—"],
  ];
  return (
    <Section title={t.card.responsibility} icon="users">
      <dl className="cd-resp">{rows.filter(([, value]) => value !== "—").map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </Section>
  );
}

/** what the responsible employee receives in Telegram: the minimum — never the client's telephone, e-mail or comment */
function TelegramPreview({ state, visit, fmt, t }: { state: DeskState; visit: DemoVisit; fmt: Fmt; t: DeskText }) {
  const when = whenOf(state, visit);
  const c = t.card;
  return (
    <details className="cd-tg">
      <summary><Icon name="telegram" size={16} /><span>{c.tg}</span><Icon name="chevronDown" size={16} className="cd-tg__chev" /></summary>
      <div className="cd-tg__msg" aria-label={c.tgAria}>
        <p><b>{visit.status === "requested" ? c.tgNew : c.tgVisit(t.visitStatus[visit.status].toLowerCase())}</b></p>
        <p>{c.tgProperty}: {propertyName(visit.propertyId)}<br />{c.tgWhen}: {fmt.dayLong(when.date)}, {when.time}–{when.end}<br />{c.tgRef}: {visit.ref}<br />{c.tgStatus}: {t.visitStatus[visit.status]}</p>
        <p className="cd-tg__link">{c.tgLink}</p>
        <div className="cd-tg__keys" aria-hidden="true">{c.tgKeys.map((key) => <span key={key}>{key}</span>)}</div>
      </div>
      <p className="cd-muted">{c.tgNote}</p>
    </details>
  );
}

function Timeline({ state, events, fmt, t }: { state: DeskState; events: DeskState["events"]; fmt: Fmt; t: DeskText }) {
  if (!events.length) return <p className="cd-muted">{t.card.noEvents}</p>;
  return (
    <ol className="cd-timeline">
      {events.map((event) => (
        <li key={event.id} className={event.internal ? "is-internal" : event.actor === "client" ? "is-client" : ""}>
          <p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(state, event.at)}</span> · {fmt.staffName(state, event.actor)}{event.internal ? <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internalShort}</span> : null}</p>
          <p className="cd-timeline__text">{fmt.server(event.text)}</p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* A client — the commercial manager's workspace                        */
/* ------------------------------------------------------------------ */

const PIPELINE: DealStage[] = ["new", "visit_planned", "visited", "offer_sent", "negotiation", "won"];

export function ClientCard({ ctx, client }: { ctx: Ctx; client: DemoClient }) {
  const { state, actor, may } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const k = t.client;
  const today = toZoned(ctx.now, state.config.timezone).date;
  const visits = state.visits.filter((visit) => visit.clientId === client.id).sort((a, b) => b.startUtc - a.startUtc);
  const offers = state.offers.filter((offer) => offer.clientId === client.id).sort((a, b) => b.at - a.at);
  const events = state.events.filter((event) => event.clientId === client.id).sort((a, b) => b.at - a.at);
  const [note, setNote] = useState("");
  const [next, setNext] = useState(client.nextAction?.text ?? "");
  const [due, setDue] = useState<LocalDate>(client.nextAction ? toZoned(client.nextAction.dueUtc, state.config.timezone).date : addDays(today, 1));
  const [lost, setLost] = useState("");
  const [closing, setClosing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [duties, setDuties] = useState<Duty[]>(["owner", "negotiator", "chat"]);
  const [offerChannel, setOfferChannel] = useState("email");
  // the working mode: the whole card — every visit, offer, journal line and dialogue of the client, beyond the working set (P2-SCALE-001)
  useEffect(() => { if (serverMode) void deskPages.card(client.id); }, [client.id]);
  const [offerWhen, setOfferWhen] = useState(() => localInput(clock()));
  const at = clock;
  const edit = may("client.edit");
  const talks = state.conversations.filter((item) => item.clientId === client.id);
  const twin = client.duplicateOf ? state.clients.find((item) => item.id === client.duplicateOf?.clientId) ?? null : null;
  const closed = client.stage === "won" || client.stage === "lost";
  const openTalk = talks.find((talk) => talk.status !== "closed");
  const stageIndex = PIPELINE.indexOf(client.stage);

  return (
    <Drawer size="lg" title={client.company || client.name} kicker={client.company ? client.name : k.kicker} onClose={() => ctx.open(null)}
      head={<div className="cd-drawer__chips"><StageChip stage={client.stage} /><span className="cd-tag"><Icon name="building" size={12} />{propertyName(client.propertyId)}</span><SourceTag source={client.source} label={sourceName(t, client.source)} /></div>}>
      {/* the client's way from the enquiry to the lease — the stage the record holds, never a separate state */}
      <ol className="cd-pipeline" aria-label={k.pipeline}>
        {PIPELINE.map((stage, index) => (
          <li key={stage} className={client.stage === "lost" ? "is-off" : index < stageIndex ? "is-done" : index === stageIndex ? "is-current" : ""} aria-current={index === stageIndex ? "step" : undefined}>
            <span className="cd-pipeline__dot">{index < stageIndex && client.stage !== "lost" ? <Icon name="check" size={12} /> : null}</span>
            <span className="cd-pipeline__label">{t.stage[stage]}</span>
          </li>
        ))}
        {client.stage === "lost" ? <li className="is-lost is-current" aria-current="step"><span className="cd-pipeline__dot"><Icon name="close" size={12} /></span><span className="cd-pipeline__label">{t.stage.lost}{client.lostReason ? ` — ${client.lostReason}` : ""}</span></li> : null}
      </ol>
      <div className="cd-actions cd-actions--card">
        {may("visit.create") && !closed ? <button type="button" className="cd-btn is-primary" onClick={() => ctx.open({ create: client.id })}><Icon name="calendar" size={16} /><span>{k.planVisit}</span></button> : null}
        {openTalk ? <button type="button" className="cd-btn is-secondary" onClick={() => ctx.open({ chat: openTalk.id })}><Icon name="inbox" size={16} /><span>{t.client.talks}</span></button> : null}
        {may("client.transfer") && !closed ? <button type="button" className="cd-btn is-secondary" onClick={() => { setMoving(!moving); setTarget(""); }} aria-expanded={moving}><Icon name="users" size={16} /><span>{k.assign}</span></button> : null}
      </div>

      {twin ? (
        <section className="cd-panel is-attention" aria-label={k.duplicate}>
          <p className="cd-panel__title"><Icon name="alert" size={16} />{k.duplicate}</p>
          <p className="cd-muted">{k.duplicateText(client.duplicateOf?.by === "phone" ? "phone" : "email", clientTitle(twin))}</p>
          <div className="cd-actions">
            {may("client.merge") ? <button type="button" className="cd-btn is-primary" onClick={() => { commit(mergeClients(state, client.id, twin.id, actor.id, at())); ctx.open({ client: twin.id }); }}><span>{k.merge}</span></button> : null}
            {may("client.merge") ? <button type="button" className="cd-btn is-secondary" onClick={() => commit(keepApart(state, client.id, actor.id, at()))}><span>{k.apart}</span></button> : null}
            <button type="button" className="cd-btn is-tertiary" onClick={() => ctx.open({ client: twin.id })}>{k.openTwin}</button>
          </div>
        </section>
      ) : null}

      {moving ? (
        <section className="cd-panel" aria-label={k.assignTitle}>
          <p className="cd-panel__title">{k.assignTitle}</p>
          <label className="cd-field"><span className="cd-field__label">{k.to}</span>
            <select className="cd-select" value={target} onChange={(event) => setTarget(event.target.value)}>
              <option value="" disabled>{k.pick}</option>
              {state.staff.filter((person) => person.active && duties.every((duty) => takesDuty(person.roles, duty))).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
          <fieldset className="cd-roles cd-roles--inline">
            <legend>{k.duties}</legend>
            {(["owner", "negotiator", "chat"] as Duty[]).map((duty) => (
              <label key={duty} className={`cd-role${duties.includes(duty) ? " is-on" : ""}`}><input type="checkbox" checked={duties.includes(duty)} onChange={(event) => setDuties(event.target.checked ? [...duties, duty] : duties.filter((item) => item !== duty))} /><span><b>{t.duty[duty]}</b></span></label>
            ))}
          </fieldset>
          <label className="cd-field"><span className="cd-field__label">{k.comment} <em><Icon name="lock" size={12} />{t.common.internal}</em></span><textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={k.commentExample} /></label>
          <p className="cd-muted">{k.assignNote}</p>
          <div className="cd-actions"><button type="button" className="cd-btn is-primary" disabled={!target || !duties.length} onClick={() => { commit(assignDuties(state, client.id, duties, target, reason.trim(), actor.id, at())); setMoving(false); setReason(""); }}><span>{k.assignSubmit}</span></button><button type="button" className="cd-btn is-tertiary" onClick={() => setMoving(false)}>{t.common.cancel}</button></div>
        </section>
      ) : null}

      <div className="cd-cardgrid">
        <div className="cd-cardgrid__main">
          <Section title={t.card.client} icon="user">
            <dl className="cd-facts cd-facts--two">
              <div className="is-wide">
                <dt>{k.contacts}</dt>
                <dd>
                  <span className="cd-contact">{client.phone ? <span><Icon name="phone" size={14} />{client.phone}</span> : "—"}{client.email ? <span><Icon name="mail" size={14} />{client.email}</span> : null}</span>
                  {client.masked ? (
                    <span className="cd-masked">
                      <span className="cd-muted"><Icon name="lock" size={12} /> {k.masked}</span>
                      <button type="button" className="cd-btn is-secondary is-sm" onClick={() => revealContacts("clients", client.id)}><Icon name="eye" size={14} /><span>{k.reveal}</span></button>
                    </span>
                  ) : null}
                </dd>
              </div>
              <div><dt>{k.language}</dt><dd>{t.locale[client.locale]}</dd></div>
              <div><dt>{k.source}</dt><dd><SourceTag source={client.source} label={sourceName(t, client.source)} /></dd></div>
              {client.needs ? <div className="is-wide is-internal"><dt>{k.needs} <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internal}</span></dt><dd>{client.needs}</dd></div> : null}
            </dl>
          </Section>

          {/* the client's commercial opportunities — one per property and block, each with its stage or structured outcome (OWNER «LOST DEALS …») */}
          <OpportunitiesSection ctx={ctx} client={client} />

          <Section title={k.next} icon="flag">
            {/* Active Leasing: read only, the client's nearest opportunity action — it changes only through an action's result (RM 10.12, OWNER «no way around») */}
            {funnelMode(state) !== "off" ? <ClientNextAction ctx={ctx} client={client} /> : edit && !closed ? (
              <form className="cd-next" onSubmit={(event: FormEvent) => { event.preventDefault(); commit(setNextAction(state, client.id, next.trim(), next.trim() ? fromZoned(due, "10:00", state.config.timezone) : null, actor.id, at())); }}>
                <input type="text" value={next} onChange={(event) => setNext(event.target.value)} placeholder={k.nextPlaceholder} aria-label={k.nextAria} />
                <input type="date" value={due} min={today} onChange={(event) => setDue(event.target.value)} aria-label={k.due} />
                <button type="submit" className="cd-btn is-secondary"><span>{t.common.save}</span></button>
              </form>
            ) : <p className="cd-muted">{client.nextAction ? `${client.nextAction.text} · ${fmt.dayRelative(toZoned(client.nextAction.dueUtc, state.config.timezone).date, today)}` : k.notSet}</p>}
          </Section>

          <Section title={k.visits} icon="calendar" aside={may("visit.create") && !closed ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => ctx.open({ create: client.id })}><Icon name="plus" size={14} /><span>{k.planVisit}</span></button> : null}>
            {visits.length ? (
              <ul className="cd-rows cd-rows--card">
                {visits.map((visit) => { const when = whenOf(state, visit); return (
                  <li key={visit.id} className="cd-line"><button type="button" className="cd-row" onClick={() => ctx.open({ visit: visit.id })}><span className="cd-row__time"><b>{when.time}</b><span>{fmt.dayRelative(when.date, today)}</span></span><span className="cd-row__body"><span className="cd-row__main cd-mono">{visit.ref}</span><span className="cd-row__meta"><span>{fmt.staffName(state, visit.staffId)}</span>{visit.result ? <span>{visit.result}</span> : null}</span></span><StatusChip status={visit.status} /></button></li>
                ); })}
              </ul>
            ) : <p className="cd-muted">{k.noVisits}</p>}
          </Section>

          <Section title={k.offers} icon="offer">
            {offers.length ? <ul className="cd-rows cd-rows--card">{offers.map((offer) => <li key={offer.id} className="cd-line"><div className="cd-row is-static"><span className="cd-filetile"><Icon name="offer" size={16} /></span><span className="cd-row__body"><span className="cd-row__main">{offer.title}</span><span className="cd-row__meta"><span>{k.offerMeta(fmt.stamp(state, offer.sentAt ?? offer.at), fmt.staffName(state, offer.by))}</span>{offer.channel ? <span>{t.offerChannel[offer.channel] ?? offer.channel}</span> : null}{offer.note ? <span>{offer.note}</span> : null}</span></span></div></li>)}</ul> : <p className="cd-muted">{k.noOffers}</p>}
            {may("offer.send") && !closed ? (
              <form className="cd-offer" onSubmit={(event: FormEvent) => { event.preventDefault(); const sent = new Date(offerWhen).getTime(); commit(sendOffer(state, client.id, "Moscova 20 — Коммерческое предложение", "", actor.id, at(), offerChannel, Number.isFinite(sent) ? sent : at())); }}>
                <p className="cd-muted">{k.offerNote}</p>
                <div className="cd-grid2">
                  <label className="cd-field"><span className="cd-field__label">{k.offerChannel}</span>
                    <select className="cd-select" value={offerChannel} onChange={(event) => setOfferChannel(event.target.value)}>
                      {Object.keys(offerChannelLabel).map((value) => <option key={value} value={value}>{t.offerChannel[value] ?? offerChannelLabel[value]}</option>)}
                    </select>
                  </label>
                  <label className="cd-field"><span className="cd-field__label">{k.offerWhen}</span><input type="datetime-local" value={offerWhen} max={localInput(at())} onChange={(event) => setOfferWhen(event.target.value)} /></label>
                </div>
                <button type="submit" className="cd-btn is-secondary"><Icon name="check" size={16} /><span>{k.offerSubmit}</span></button>
              </form>
            ) : null}
          </Section>

          <Section title={k.history} icon="log">
            {may("note.write") ? (
              <form className="cd-note" onSubmit={(event: FormEvent) => { event.preventDefault(); if (!note.trim()) return; commit(addNote(state, client.id, null, note.trim(), actor.id, at())); setNote(""); }}>
                <span className="cd-note__mark"><Icon name="lock" size={14} /></span>
                <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder={k.notePlaceholder} aria-label={t.card.noteAria} />
                <button type="submit" className="cd-btn is-secondary is-sm"><span>{t.common.add}</span></button>
              </form>
            ) : null}
            <Timeline state={state} events={events} fmt={fmt} t={t} />
          </Section>
        </div>

        <aside className="cd-cardgrid__side">
          <Section title={k.responsibility} icon="users">
            <dl className="cd-resp">
              <div><dt>{k.accepted}</dt><dd>{talks[0]?.acceptedBy ? fmt.staffName(state, talks[0].acceptedBy) : "—"}</dd></div>
              <div><dt>{k.chat}</dt><dd>{openTalk?.assigneeId ? fmt.staffName(state, openTalk.assigneeId) : "—"}</dd></div>
              <div><dt>{k.owner}</dt><dd>{client.ownerId ? <span className="cd-person"><Avatar name={fmt.staffName(state, client.ownerId)} size="sm" />{fmt.staffName(state, client.ownerId)}</span> : "—"}</dd></div>
              <div><dt>{k.negotiator}</dt><dd>{client.negotiatorId ? fmt.staffName(state, client.negotiatorId) : "—"}</dd></div>
            </dl>
          </Section>

          <Section title={k.stage} icon="deals">
            {/* Active Leasing (Codex 0019): the stage changes only through an action's result in the opportunity card — the card shows it */}
            {funnelMode(state) !== "off" ? <StageChip stage={client.stage} /> : edit && !closed ? (
              <select className="cd-select" value={client.stage} onChange={(event) => commit(setStage(state, client.id, event.target.value as DealStage, "", actor.id, at()))} aria-label={k.stage}>
                {(["new", "visit_planned", "visited", "offer_sent", "negotiation"] as DealStage[]).map((stage) => <option key={stage} value={stage}>{t.stage[stage]}</option>)}
              </select>
            ) : <p className="cd-sec__value">{t.stage[client.stage]}{client.lostReason ? ` — ${client.lostReason}` : ""}</p>}
          </Section>

          {talks.length ? (
            <Section title={k.talks} icon="inbox">
              <ul className="cd-rows cd-rows--card">{talks.map((talk) => <li key={talk.id} className="cd-line"><button type="button" className="cd-row" onClick={() => ctx.open({ chat: talk.id })}><span className="cd-row__body"><span className="cd-row__main">{k.talk(talk.code, talk.pageName)}</span><span className="cd-row__meta"><span>{k.talkMeta(fmt.staffName(state, talk.assigneeId), talk.lastManagerAt ? fmt.stamp(state, talk.lastManagerAt) : k.noAnswerYet)}</span></span></span></button></li>)}</ul>
            </Section>
          ) : null}

          <Section title={k.links} icon="key">
            <ul className="cd-links">
              {client.links.map((link, index) => (
                <li key={`${link.channel}-${index}`}>
                  <span><SourceTag source={link.channel} label={sourceName(t, link.channel)} /> <span className="cd-muted">{fmt.server(link.label)}</span></span>
                  {link.verified ? <span className="cd-ok"><Icon name="checkCircle" size={14} />{k.linkOk}</span> : may("client.merge") ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => commit(verifyLink(state, client.id, index, actor.id, at()))}>{k.linkVerify}</button> : <span className="cd-warn"><Icon name="hourglass" size={14} />{k.linkWait}</span>}
                </li>
              ))}
            </ul>
            <p className="cd-muted">{k.linksNote}</p>
          </Section>

          {may("deal.close") && !closed && !(negotiates(ctx) && opportunitiesReady(state)) ? (
            <Section title={k.close} icon="checkCircle">
              {closing ? (
                <div className="cd-panel">
                  <label className="cd-field"><span className="cd-field__label">{k.lostReason}</span><input type="text" value={lost} onChange={(event) => setLost(event.target.value)} placeholder={k.lostExample} /></label>
                  <div className="cd-actions">
                    <button type="button" className="cd-btn is-success" onClick={() => { commit(setStage(state, client.id, "won", "", actor.id, at())); setClosing(false); }}><Icon name="checkCircle" size={16} /><span>{k.won}</span></button>
                    <button type="button" className="cd-btn is-secondary" onClick={() => { commit(setStage(state, client.id, "lost", lost.trim(), actor.id, at())); setClosing(false); }}><span>{k.lost}</span></button>
                    <button type="button" className="cd-btn is-tertiary" onClick={() => setClosing(false)}>{t.common.back}</button>
                  </div>
                </div>
              ) : <button type="button" className="cd-btn is-secondary is-block" onClick={() => setClosing(true)}><span>{k.closeStart}</span></button>}
            </Section>
          ) : null}

          {/* on the client's request — the administrator only, the working mode only (the server's one-batch erase; the answer shows above) */}
          {serverMode && may("client.erase") ? <EraseClient onErase={() => { ctx.open(null); void eraseClient(client.id); }} t={t} /> : null}
        </aside>
      </div>
    </Drawer>
  );
}

function EraseClient({ onErase, t }: { onErase: () => void; t: DeskText }) {
  const [asking, setAsking] = useState(false);
  const k = t.client;
  return (
    <section className="cd-sec cd-sec--danger" aria-label={k.eraseAria}>
      {asking ? (
        <div className="cd-panel is-danger" role="alertdialog" aria-label={k.eraseConfirmAria}>
          <p className="cd-panel__title"><Icon name="alert" size={16} />{k.eraseConfirm}</p>
          <div className="cd-actions">
            <button type="button" className="cd-btn is-danger" onClick={onErase}><span>{k.eraseYes}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={() => setAsking(false)}>{t.common.cancel}</button>
          </div>
        </div>
      ) : <button type="button" className="cd-btn is-danger-quiet is-sm" onClick={() => setAsking(true)}>{k.erase}</button>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* A new visit / a new client                                           */
/* ------------------------------------------------------------------ */

// the sources an employee may record by hand — the same list the server accepts (visits/desk.ts: createVisit, findOrMakeClient); the
// 999.md ones only while the server says the 999 channel is on (Codex P2-999-06: the channel off is inert in the cabinet too)
const manualSources: VisitSource[] = ["phone", "assistant", "telegram", "desk", "999", "999-call"];
const is999Source = (source: VisitSource) => source === "999" || source === "999-call";

export function NewVisit({ ctx, preset }: { ctx: Ctx; /** a client id, a telephone enquiry («q-…»), a dialogue («k-…», «k-…:client» for the card alone) or «new» */ preset: string }) {
  const { state, actor } = ctx;
  const t = useDeskText();
  const n = t.newVisit;
  const fmt = useFmt();
  const [presetId, mode] = preset.split(":");
  const enquiry: DemoEnquiry | null = state.enquiries.find((item) => item.id === presetId) ?? null;
  const talk = state.conversations.find((item) => item.id === presetId) ?? null;
  const presetClient = state.clients.find((item) => item.id === (talk?.clientId ?? enquiry?.clientId ?? presetId)) ?? null;
  const firstLine = talk ? state.messages.find((message) => message.conversationId === talk.id && message.direction === "visitor")?.body ?? "" : "";
  const [clientId, setClientId] = useState<string>(presetClient?.id ?? "");
  const on999 = state.channels?.["999"] === true;
  const offeredSources = on999 ? manualSources : manualSources.filter((item) => !is999Source(item));
  const [source, setSource] = useState<VisitSource>(talk ? (talk.channel === "telegram" ? "telegram" : talk.channel === "999" ? (on999 ? "999" : "desk") : "assistant") : enquiry?.channel ?? (presetClient ? "desk" : "phone"));
  const [language, setLanguage] = useState<Locale>(talk?.locale ?? enquiry?.locale ?? presetClient?.locale ?? "ru");
  const [staffId, setStaffId] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [withVisit, setWithVisit] = useState(mode !== "client");
  const [error, setError] = useState("");
  // OWNER «MOSCOVA 9 — ONLINE BOOKING»: the property is a choice — any MEGAPARC property (commercial work never depends on the public calendar);
  // the dialogue's, the enquiry's or the card's property comes first
  const [propertyId, setPropertyId] = useState<string>(talk?.propertyId || enquiry?.propertyId || presetClient?.propertyId || "moscova-20");
  const conductors = state.staff.filter((person) => person.conducts && person.active && person.properties.includes(propertyId));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    const now = clock();
    let working = state;
    let id = clientId;
    if (!id) {
      if (get("name").length < 2 || (!get("phone") && !get("email"))) return setError(n.needName);
      const registered = registerClient(working, { name: get("name"), company: get("company"), phone: get("phone"), email: get("email"), needs: get("needs"), source, locale: language, propertyId, enquiryId: enquiry?.id, conversationId: talk?.id }, actor.id, now);
      working = registered.state;
      id = registered.clientId;
    } else if (enquiry) {
      working = { ...working, enquiries: working.enquiries.map((item) => (item.id === enquiry.id ? { ...item, handled: true, clientId: id } : item)) };
    }
    if (talk) working = linkConversation(working, talk.id, id, actor.id, now);
    if (withVisit) {
      if (!slot) return setError(n.needSlot);
      const client = working.clients.find((item) => item.id === id) as DemoClient;
      const result = requestVisit(working, { propertyId, startUtc: slot.startUtc, name: client.name, company: client.company, phone: client.phone, email: client.email, note: get("note"), locale: client.locale, source, by: actor.id, clientId: id, staffId: staffId || null, conversationId: talk?.id ?? null }, now);
      if (!result.ok) return setError(result.reason === "staff_busy" ? t.card.busy : t.card.taken);
      commit(result.state);
      return ctx.open({ visit: result.visit.id });
    }
    commit(working);
    ctx.open({ client: id });
  };

  return (
    <Drawer title={withVisit ? n.titleVisit : n.titleClient} kicker={talk ? n.fromTalk(talk.code) : enquiry ? enquiry.title : n.byStaff} onClose={() => ctx.open(null)}>
      <form className="cd-form" onSubmit={onSubmit} noValidate>
        {talk && firstLine ? <p className="cd-quote">{firstLine}</p> : enquiry ? <p className="cd-quote">{enquiry.excerpt}</p> : null}
        <fieldset className="cd-fieldset">
          <legend>{n.client}</legend>
          <label className="cd-field"><span className="cd-field__label">{n.card}</span>
            <select className="cd-select" value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">{n.newClient}</option>
              {state.clients.map((item) => <option key={item.id} value={item.id}>{clientTitle(item)}</option>)}
            </select>
          </label>
          {!clientId ? (
            <div className="cd-grid2">
              <label className="cd-field"><span className="cd-field__label">{n.name}</span><input name="name" type="text" autoComplete="off" defaultValue={talk?.contact?.name ?? ""} /></label>
              <label className="cd-field"><span className="cd-field__label">{n.company}</span><input name="company" type="text" autoComplete="off" /></label>
              <label className="cd-field"><span className="cd-field__label">{n.phone}</span><input name="phone" type="tel" autoComplete="off" defaultValue={talk?.contact?.phone ?? ""} /></label>
              <label className="cd-field"><span className="cd-field__label">{n.email}</span><input name="email" type="email" autoComplete="off" defaultValue={talk?.contact?.email ?? ""} /></label>
              <label className="cd-field"><span className="cd-field__label">{n.language}</span><select className="cd-select" value={language} onChange={(event) => setLanguage(event.target.value as Locale)}>{(["ro", "ru", "en"] as const).map((item) => <option key={item} value={item}>{t.locale[item]}</option>)}</select></label>
              <label className="cd-field cd-grid2__full"><span className="cd-field__label">{n.needs} <em><Icon name="lock" size={12} />{t.common.internal}</em></span><textarea name="needs" rows={2} /></label>
              <p className="cd-muted cd-grid2__full">{n.exists}</p>
            </div>
          ) : null}
          <label className="cd-field"><span className="cd-field__label">{n.source}</span>
            <select className="cd-select" value={source} onChange={(event) => setSource(event.target.value as VisitSource)}>{offeredSources.map((item) => <option key={item} value={item}>{sourceName(t, item)}</option>)}</select>
          </label>
        </fieldset>
        <label className="cd-field"><span className="cd-field__label">{n.property}</span>
          <select className="cd-select" value={propertyId} onChange={(event) => { setPropertyId(event.target.value); setStaffId(""); setSlot(null); }}>
            {Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}
          </select>
        </label>
        <label className="cd-switch cd-switch--inline">
          <input type="checkbox" checked={withVisit} onChange={(event) => setWithVisit(event.target.checked)} />
          <span className="cd-switch__track" aria-hidden="true"><span /></span>
          <span className="cd-switch__text"><b>{n.withVisit}</b></span>
        </label>
        {withVisit ? (
          <fieldset className="cd-fieldset">
            <legend>{n.visit(propertyName(propertyId))}</legend>
            <label className="cd-field"><span className="cd-field__label">{n.conductor}</span>
              <select className="cd-select" value={staffId} onChange={(event) => { setStaffId(event.target.value); setSlot(null); }}>
                <option value="">{n.anyone}</option>
                {conductors.map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)}</option>)}
              </select>
            </label>
            {!conductors.length ? <p className="cd-muted"><Icon name="alert" size={14} /> {n.noConductor}</p> : null}
            <SlotPicker ctx={ctx} propertyId={propertyId} staffId={staffId} value={slot} onChange={setSlot} />
            <label className="cd-field"><span className="cd-field__label">{n.wishes}</span><textarea name="note" rows={2} /></label>
            <p className="cd-muted">{n.confirmedNote}</p>
          </fieldset>
        ) : null}
        {error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
        <div className="cd-actions cd-actions--sticky"><button type="submit" className="cd-btn is-primary"><Icon name={withVisit ? "calendar" : "check"} size={16} /><span>{withVisit ? n.submitVisit : n.submitClient}</span></button><button type="button" className="cd-btn is-tertiary" onClick={() => ctx.open(null)}>{t.common.cancel}</button></div>
      </form>
    </Drawer>
  );
}
