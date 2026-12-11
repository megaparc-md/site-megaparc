"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { clientTitle, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { Avatar, ChatStatusChip, Empty, SourceTag, StageChip } from "@/components/commercial-desk/ui";
import { InquiryFunnelAction } from "@/components/commercial-desk/opportunities";
import {
  acceptConversation, assignConversation, clock, eraseConversation, newRequestId, noteConversation, replyConversation, revealContacts, sendNote, sendReply, setConversationStatus,
  waitingConversations, type ChatStatus, type DemoConversation, type DeskState,
} from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
import { deskPages, deskStore, serverMode } from "@/components/visit-planner/remote";
import { can, toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «ОБРАЩЕНИЯ», THE COMMERCIAL MESSENGER (OWNER «PREMIUM REAL ESTATE WORKSPACE» §8, 04.12.2026, on the commercial chat
 * of «VISIT PLANNER & COMMERCIAL DESK V2» §3). Three panes on a wide screen — the dialogues, the conversation, the context of the client,
 * the property and the negotiations; one pane at a time on a phone, the context one tap away. The channel of each dialogue has its own
 * icon and name; a dialogue whose client wrote last is marked as waiting, with how long. Internal notes look nothing like a reply to the
 * client. The statuses are the server's own; every action and its permission check is the one of the earlier chat, unchanged.
 */
const CHAT_STATUSES: ChatStatus[] = ["new", "progress", "viewing", "negotiation", "closed"];

/*
 * (P2 / P3, 10.12.2026) The composer of each dialogue — its draft (the text and the mode), the request id of a reply the server may already
 * hold, the refusal to show — and the messages still on their way live in this tab's memory only: personal data, never localStorage or
 * sessionStorage. A change of dialogue keeps them; the end of the session on this tab (sign-out, a session the server ended) clears them,
 * and so does closing the tab. A message is shown as on its way until the server's 2xx — never as sent before it.
 */
type Draft = { text: string; internal: boolean; requestId: string; sentText: string; problem: string };
type Outgoing = { id: string; text: string; internal: boolean };
const EMPTY_DRAFT: Draft = { text: "", internal: false, requestId: "", sentText: "", problem: "" };
const drafts = new Map<string, Draft>();
const outgoing = new Map<string, Outgoing[]>();
/** the session's generation on this tab: an answer that arrives after the session ended brings nothing back */
let era = 0;
let version = 0;
const watchers = new Set<() => void>();
const changed = () => { version += 1; watchers.forEach((watcher) => watcher()); };
const draftOf = (talkId: string) => drafts.get(talkId) ?? EMPTY_DRAFT;
function putDraft(talkId: string, patch: Partial<Draft>) {
  const next = { ...draftOf(talkId), ...patch };
  if (!next.text && !next.internal && !next.requestId && !next.problem) drafts.delete(talkId);
  else drafts.set(talkId, next);
  changed();
}
function putOutgoing(talkId: string, list: Outgoing[]) {
  if (list.length) outgoing.set(talkId, list);
  else outgoing.delete(talkId);
  changed();
}
let watchingSession = false;
function watchComposer(listener: () => void) {
  watchers.add(listener);
  if (!watchingSession && serverMode) {
    watchingSession = true;
    deskStore.subscribe(() => {
      if (deskStore.get().phase !== "signed-out" || (!drafts.size && !outgoing.size)) return;
      drafts.clear();
      outgoing.clear();
      era += 1;
      changed();
    });
  }
  return () => { watchers.delete(listener); };
}
const composerVersion = () => version;
const FILTERS = ["waiting", "mine", "open", "closed"] as const;
type Filter = (typeof FILTERS)[number];

const titleOf = (state: DeskState, talk: DemoConversation, visitor: (code: string) => string) => {
  const client = state.clients.find((item) => item.id === talk.clientId);
  return client ? clientTitle(client) : talk.contact?.name || visitor(talk.code);
};

export function Chat({ ctx, selected, onSelect }: { ctx: Ctx; selected: string | null; onSelect: (id: string | null) => void }) {
  const { state, actor } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const [filter, setFilter] = useState<Filter>("waiting");
  const [context, setContext] = useState(false);
  const today = toZoned(ctx.now, state.config.timezone).date;
  const waiting = waitingConversations(state);
  const lists: Record<Filter, DemoConversation[]> = {
    waiting,
    mine: state.conversations.filter((talk) => talk.assigneeId === actor.id && talk.status !== "closed"),
    open: state.conversations.filter((talk) => talk.status !== "closed"),
    closed: state.conversations.filter((talk) => talk.status === "closed"),
  };
  const list = [...lists[filter]].sort((a, b) => Math.max(b.lastVisitorAt, b.lastManagerAt ?? 0) - Math.max(a.lastVisitorAt, a.lastManagerAt ?? 0));
  const talk = state.conversations.find((item) => item.id === selected) ?? null;
  const longest = [...waiting].sort((a, b) => a.lastVisitorAt - b.lastVisitorAt)[0] ?? null;
  return (
    <div className={`cd-inbox${talk ? " has-talk" : ""}${context ? " show-context" : ""}`}>
      <aside className="cd-inbox__list" aria-label={t.chat.title}>
        <header className="cd-inbox__head">
          <h1 className="cd-inbox__title">{t.chat.title}<span className="cd-count">{waiting.length}</span></h1>
          <p className="cd-inbox__lead">{t.chat.lead}</p>
          <div className="cd-tabs cd-inbox__filters" role="tablist" aria-label={t.chat.title}>{FILTERS.map((key) => <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{t.chat.filters[key]}<span className="cd-count">{lists[key].length}</span></button>)}</div>
        </header>
        {list.length ? (
          <ul className="cd-talks">
            {list.map((item) => {
              const last = [...state.messages].reverse().find((message) => message.conversationId === item.id && message.direction !== "system");
              const unanswered = waiting.includes(item);
              const name = titleOf(state, item, t.common.visitor);
              return (
                <li key={item.id}>
                  <button type="button" className={`cd-talk${item.id === selected ? " is-on" : ""}${unanswered ? " is-waiting" : ""}`} onClick={() => { onSelect(item.id); setContext(false); }} aria-current={item.id === selected ? "true" : undefined}>
                    <Avatar name={name} />
                    <span className="cd-talk__body">
                      <span className="cd-talk__top"><b>{name}</b><span className="cd-mono">{fmt.clock(state, Math.max(item.lastVisitorAt, item.lastManagerAt ?? 0), today)}</span></span>
                      <span className="cd-talk__text">{last ? `${last.direction === "manager" ? t.chat.you : ""}${fmt.server(last.body)}` : "—"}</span>
                      <span className="cd-talk__meta">
                        <SourceTag source={item.channel} label={t.channelShort[item.channel] ?? item.channel} />
                        <ChatStatusChip status={item.status} />
                        <span className="cd-talk__who">{item.assigneeId ? fmt.staffName(state, item.assigneeId) : t.chat.noOperator}</span>
                      </span>
                      {unanswered ? <span className="cd-talk__wait"><span className="cd-pulse" aria-hidden="true" />{t.chat.waiting} · {fmt.ago(item.lastVisitorAt, ctx.now)}</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <Empty text={t.chat.empty} icon="inbox" />}
        {/* P2-SCALE-001: older dialogues the employee may see, read from the server */}
        {serverMode && (deskStore.get().state?.limits?.conversations?.total ?? 0) > state.conversations.length && deskPages.more("conversations") ? (
          <p className="cd-more"><button type="button" className="cd-btn is-secondary is-sm" onClick={() => void deskPages.moreConversations()}><span>{t.chat.more}</span></button></p>
        ) : null}
      </aside>
      {talk ? <Conversation key={talk.id} ctx={ctx} talk={talk} today={today} onBack={() => onSelect(null)} onContext={() => setContext(!context)} context={context} /> : (
        <section className="cd-inbox__conv cd-inbox__none" aria-label={t.chat.thread}>
          <span className="cd-inbox__none-icon"><Icon name="inbox" size={28} /></span>
          <p><b>{t.chat.choose}</b></p>
          <p className="cd-muted">{t.chat.chooseNote}</p>
          {/* the dialogue waiting longest, one press away — the empty pane names the next one to answer (OWNER «PRODUCT EXCELLENCE», 11.12) */}
          {longest ? (
            <div className="cd-inbox__next">
              <p className="cd-inbox__next-label"><span className="cd-pulse" aria-hidden="true" />{t.chat.filters.waiting}<span className="cd-count">{waiting.length}</span></p>
              <button type="button" className="cd-talk is-waiting" onClick={() => { onSelect(longest.id); setContext(false); }}>
                <Avatar name={titleOf(state, longest, t.common.visitor)} />
                <span className="cd-talk__body">
                  <span className="cd-talk__top"><b>{titleOf(state, longest, t.common.visitor)}</b><SourceTag source={longest.channel} label={t.channelShort[longest.channel] ?? longest.channel} /></span>
                  <span className="cd-talk__wait">{t.chat.waiting} · {fmt.ago(longest.lastVisitorAt, ctx.now)}</span>
                </span>
                <Icon name="arrowRight" size={16} />
              </button>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}

function Conversation({ ctx, talk, today, onBack, onContext, context }: { ctx: Ctx; talk: DemoConversation; today: string; onBack: () => void; onContext: () => void; context: boolean }) {
  const { state, actor, may } = ctx;
  const t = useDeskText();
  const fmt = useFmt();
  const ch = t.chat;
  // the draft of THIS dialogue from the tab's memory (above): switching dialogues never loses it
  useSyncExternalStore(watchComposer, composerVersion, composerVersion);
  const draft = draftOf(talk.id);
  const { text, internal } = draft;
  const pending = outgoing.get(talk.id) ?? [];
  const sending = pending.length > 0;
  const setText = (value: string) => putDraft(talk.id, { text: value });
  const setInternal = (value: boolean) => putDraft(talk.id, { internal: value });
  const [manage, setManage] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const client = state.clients.find((item) => item.id === talk.clientId) ?? null;
  const messages = state.messages.filter((message) => message.conversationId === talk.id);
  const notes = state.events.filter((event) => event.conversationId === talk.id && event.kind === "note");
  const feed = [...messages.map((message) => ({ at: message.at, message, note: null as null | (typeof notes)[number] })), ...notes.map((note) => ({ at: note.at, message: null as null | (typeof messages)[number], note }))].sort((a, b) => a.at - b.at);
  const visits = state.visits.filter((visit) => visit.conversationId === talk.id || (client && visit.clientId === client.id));
  const operators = state.staff.filter((person) => person.active && can(person.roles, "chat.reply"));
  const canReply = may("chat.reply");
  // where the reply goes (Codex P3-999-10): a 999.md client gets it in the 999 chat — text only
  const replyGoesTo = talk.channel === "999" ? ch.where999 : ch.whereSite;
  const count = feed.length + pending.length;
  const name = titleOf(state, talk, t.common.visitor);
  useEffect(() => { const box = thread.current; if (box) box.scrollTop = box.scrollHeight; }, [count]);
  // the working mode: the whole dialogue (beyond the working set's latest messages), read in the employee's scope
  useEffect(() => { if (serverMode) void deskPages.conversation(talk.id); }, [talk.id]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    // the demonstration: the browser's own record, as before
    if (!serverMode) {
      commit(internal ? noteConversation(state, talk.id, body, actor.id, clock()) : replyConversation(state, talk.id, body, actor.id, clock()));
      putDraft(talk.id, { text: "", problem: "" });
      return;
    }
    // the working mode: «on its way» until the server's 2xx. The same reply text sent again after a refusal keeps its request id — the
    // server takes it once (a refusal that came after the server had stored it never makes two messages to the client)
    const talkId = talk.id;
    const requestId = internal ? "" : draft.requestId && draft.sentText === body ? draft.requestId : newRequestId();
    const item: Outgoing = { id: internal ? newRequestId() : requestId, text: body, internal };
    const session = era;
    putOutgoing(talkId, [...(outgoing.get(talkId) ?? []), item]);
    putDraft(talkId, internal ? { text: "", problem: "" } : { text: "", problem: "", requestId, sentText: body });
    void (internal ? sendNote(talkId, body) : sendReply(talkId, body, requestId)).catch(() => ({ ok: false as const, error: "" })).then((outcome) => {
      if (session !== era) return;
      putOutgoing(talkId, (outgoing.get(talkId) ?? []).filter((entry) => entry !== item));
      if (outcome.ok) {
        if (!internal) putDraft(talkId, { requestId: "", sentText: "" });
        return;
      }
      // refused: the text goes back into the field, in its mode, with the reason (the field was locked while it was on its way)
      const now = draftOf(talkId);
      putDraft(talkId, { text: now.text.trim() ? `${body}\n\n${now.text}` : body, internal: item.internal, problem: outcome.error || ch.notSent });
    });
  };
  const late = talk.lastManagerAt === null || talk.lastManagerAt < talk.lastVisitorAt;
  const dayOf = (ms: number) => toZoned(ms, state.config.timezone).date;

  return (
    <>
      <section className="cd-inbox__conv" aria-label={ch.thread}>
        <header className="cd-conv__head">
          <button type="button" className="cd-iconbtn cd-conv__back" onClick={onBack} aria-label={ch.back}><Icon name="arrowLeft" /></button>
          <Avatar name={name} />
          <div className="cd-conv__title">
            <h2>{name}</h2>
            <p><SourceTag source={talk.channel} label={t.channel[talk.channel] ?? talk.channel} /><span>{talk.pageName}</span><span className="cd-mono">{talk.code}</span></p>
            {/* who answers and in which status, at a glance (OWNER «PRODUCT EXCELLENCE», 11.12): changing them stays behind the gear */}
            <p className="cd-conv__who"><ChatStatusChip status={talk.status} /><span className={talk.assigneeId ? undefined : "is-none"}>{talk.assigneeId ? fmt.staffName(state, talk.assigneeId) : ch.noOperator}</span></p>
          </div>
          <button type="button" className={`cd-iconbtn cd-conv__manage-toggle${manage ? " is-on" : ""}`} onClick={() => setManage(!manage)} aria-expanded={manage} aria-label={ch.manage} title={ch.manage}><Icon name="settings" size={18} /></button>
          <button type="button" className={`cd-btn is-secondary is-sm cd-conv__ctx${context ? " is-on" : ""}`} onClick={onContext} aria-expanded={context} aria-label={ch.context}><Icon name="user" size={16} /><span>{ch.context}</span></button>
        </header>

        <div className={`cd-conv__manage${manage ? " is-open" : ""}`}>
        <div className="cd-conv__bar">
          <div className="cd-conv__fields">
            {may("chat.assign") ? (
              <label className="cd-conv__field"><span>{ch.operator}</span>
                <select className="cd-select cd-select--sm" value={talk.assigneeId ?? ""} onChange={(event) => commit(assignConversation(state, talk.id, event.target.value, actor.id, clock()))}>
                  <option value="" disabled>{t.common.notAssigned}</option>
                  {operators.map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)}</option>)}
                </select>
              </label>
            ) : <p className="cd-conv__field"><span>{ch.operator}</span><b>{talk.assigneeId ? fmt.staffName(state, talk.assigneeId) : t.common.notAssigned}</b></p>}
            {canReply ? (
              <label className="cd-conv__field"><span>{ch.status}</span>
                <select className="cd-select cd-select--sm" value={talk.status} onChange={(event) => commit(setConversationStatus(state, talk.id, event.target.value as ChatStatus, actor.id, clock()))}>
                  {CHAT_STATUSES.map((status) => <option key={status} value={status}>{t.chatStatus[status]}</option>)}
                </select>
              </label>
            ) : <p className="cd-conv__field"><span>{ch.status}</span><b>{t.chatStatus[talk.status]}</b></p>}
          </div>
        </div>
        <div className="cd-conv__facts">
          <p><span>{ch.accepted}</span><b>{talk.acceptedBy ? `${fmt.staffName(state, talk.acceptedBy)}${talk.acceptedAt ? ` · ${fmt.clock(state, talk.acceptedAt, today)}` : ""}` : ch.nobody}</b></p>
          <p><span>{ch.lastClient}</span><b className="cd-mono">{fmt.clock(state, talk.lastVisitorAt, today)}</b></p>
          <p><span>{ch.lastReply}</span><b className={`cd-mono${late ? " is-late" : ""}`}>{talk.lastManagerAt ? fmt.clock(state, talk.lastManagerAt, today) : ch.noReply}</b></p>
        </div>
        </div>
          <div className="cd-conv__actions">
            {canReply && !talk.assigneeId ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => commit(acceptConversation(state, talk.id, actor.id, clock()))}><Icon name="check" size={16} /><span>{ch.accept}</span></button> : null}
            {talk.assigneeId ? <InquiryFunnelAction ctx={ctx} kind="conversation" refId={talk.id} size="sm" /> : null}
            {may("visit.create") ? <button type="button" className={`cd-btn is-sm ${talk.assigneeId && !may("offer.send") ? "is-primary" : "is-secondary"}`} onClick={() => ctx.open({ create: talk.id })}><Icon name="calendar" size={16} /><span>{ch.planVisit}</span></button> : null}
            {client ? <button type="button" className="cd-btn is-secondary is-sm cd-conv__card" onClick={() => ctx.open({ client: client.id })}><Icon name="user" size={16} /><span>{ch.clientCard}</span></button> : may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => ctx.open({ create: `${talk.id}:client` })}><Icon name="plus" size={16} /><span>{ch.createCard}</span></button> : null}
          </div>

        <div className="cd-conv__thread" ref={thread} role="log" aria-label={ch.thread}>
          {feed.map(({ message, note, at }, index) => {
            const day = dayOf(at);
            const separator = index === 0 || dayOf(feed[index - 1].at) !== day ? <p key={`d-${day}`} className="cd-daysep"><span>{day === today ? t.common.today : fmt.dayRelative(day, today) === fmt.dayShort(day) ? fmt.dayLong(day) : fmt.dayRelative(day, today)}</span></p> : null;
            const item = message ? (
              <div key={message.id} className={`cd-msg is-${message.direction}`}>
                {message.direction === "system" ? <p className="cd-msg__system">{fmt.server(message.body)} · {fmt.clock(state, message.at, today)}</p> : (
                  <>
                    <p className="cd-msg__meta">{message.direction === "visitor" ? (client ? client.name : t.common.client) : fmt.staffName(state, message.staffId)} · <span className="cd-mono">{fmt.clock(state, message.at, today)}</span>{message.direction === "manager" ? ` · ${message.via === "telegram" ? ch.fromTelegram : ch.fromDesk}` : ""}</p>
                    <p className="cd-msg__body">{fmt.server(message.body)}</p>
                  </>
                )}
              </div>
            ) : note ? (
              <div key={note.id} className="cd-msg is-note">
                <p className="cd-msg__meta"><Icon name="lock" size={12} /> {ch.note} · {fmt.staffName(state, note.actor)} · <span className="cd-mono">{fmt.clock(state, note.at, today)}</span> <span className="cd-internal">{t.common.internal}</span></p>
                <p className="cd-msg__body">{fmt.server(note.text)}</p>
              </div>
            ) : null;
            return separator ? [separator, item] : item;
          })}
          {/* on their way: shown as sending until the server's 2xx — never as sent before it */}
          {pending.map((item) => item.internal ? (
            <div key={item.id} className="cd-msg is-note" aria-busy="true">
              <p className="cd-msg__meta"><Icon name="lock" size={12} /> {ch.note} · {fmt.staffName(state, actor.id)} · <span className="cd-spinner" aria-hidden="true" /> {ch.saving} <span className="cd-internal">{t.common.internal}</span></p>
              <p className="cd-msg__body">{item.text}</p>
            </div>
          ) : (
            <div key={item.id} className="cd-msg is-manager" aria-busy="true">
              <p className="cd-msg__meta">{fmt.staffName(state, actor.id)} · <span className="cd-spinner" aria-hidden="true" /> {ch.sending}</p>
              <p className="cd-msg__body">{item.text}</p>
            </div>
          ))}
        </div>

        {canReply ? (
          <form className={`cd-composer${internal ? " is-internal" : ""}`} onSubmit={send}>
            <div className="cd-segment cd-composer__mode" role="group" aria-label={ch.modeReply}>
              <button type="button" className="cd-segment__item" aria-pressed={!internal} disabled={sending} onClick={() => setInternal(false)}><Icon name="inbox" size={14} />{ch.modeReply}</button>
              <button type="button" className="cd-segment__item" aria-pressed={internal} disabled={sending} onClick={() => setInternal(true)}><Icon name="lock" size={14} />{ch.modeNote}</button>
            </div>
            <textarea rows={3} value={text} readOnly={sending} aria-busy={sending} onChange={(event) => setText(event.target.value)} placeholder={internal ? ch.placeholderNote : talk.status === "closed" ? ch.placeholderClosed : ch.placeholderReply} aria-label={internal ? ch.modeNote : ch.modeReply} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
            {draft.problem ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{fmt.server(draft.problem)} {ch.textBack}</span></p> : null}
            <div className="cd-composer__row">
              <p className="cd-composer__hint">{internal ? ch.noteHint : serverMode ? ch.goesTo(replyGoesTo) : ch.goesToDemo(replyGoesTo)}</p>
              <button type="submit" className={`cd-btn ${internal ? "is-dark" : "is-primary"}`} disabled={!text.trim() || sending}>{sending ? <span className="cd-spinner" aria-hidden="true" /> : <Icon name={internal ? "lock" : "arrowRight"} size={16} />}<span>{internal ? ch.saveNote : ch.send}</span></button>
            </div>
            <p className="cd-composer__keys">{ch.sendHint}</p>
          </form>
        ) : <p className="cd-notice"><Icon name="eye" size={16} /><span>{ch.readOnly}</span></p>}
        {/* a 999.md client has no window to erase their dialogue: the administrator does it on their request — a 999 dialogue without a card,
            the working mode only (Codex P1-999-05); a dialogue with a card is erased with its card */}
        {serverMode && may("client.erase") && talk.channel === "999" && !talk.clientId ? <EraseTalk onErase={() => { onBack(); void eraseConversation(talk.id); }} /> : null}
      </section>

      <aside className="cd-inbox__ctx" aria-label={ch.context}>
        <header className="cd-ctx__head"><b>{ch.context}</b><button type="button" className="cd-iconbtn" onClick={onContext} aria-label={t.common.close}><Icon name="close" /></button></header>
        <section className="cd-ctx__block">
          <h3 className="cd-ctx__title"><Icon name="user" size={16} />{ch.side.client}</h3>
          {client ? (
            <>
              <p className="cd-ctx__name">{clientTitle(client)}</p>
              <p className="cd-ctx__line"><StageChip stage={client.stage} /></p>
              <dl className="cd-ctx__facts">
                <div><dt>{ch.side.owner}</dt><dd>{fmt.staffName(state, client.ownerId)}</dd></div>
                <div><dt>{ch.side.next}</dt><dd>{client.nextAction ? `${client.nextAction.text} · ${fmt.dayRelative(toZoned(client.nextAction.dueUtc, state.config.timezone).date, today)}` : ch.side.notSet}</dd></div>
              </dl>
              <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => ctx.open({ client: client.id })}>{ch.side.openCard}<Icon name="arrowRight" size={14} /></button>
            </>
          ) : <p className="cd-muted">{ch.side.noCard}</p>}
        </section>
        {talk.contact && (talk.contact.phone || talk.contact.email) ? (
          <section className="cd-ctx__block">
            <h3 className="cd-ctx__title"><Icon name="phone" size={16} />{ch.contacts}</h3>
            <p className="cd-contact cd-contact--stack">
              {talk.contact.phone ? (talk.contact.masked ? <span><Icon name="phone" size={14} />{talk.contact.phone}</span> : <a href={`tel:${talk.contact.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" size={14} />{talk.contact.phone}</a>) : null}
              {talk.contact.email ? (talk.contact.masked ? <span><Icon name="mail" size={14} />{talk.contact.email}</span> : <a href={`mailto:${talk.contact.email}`}><Icon name="mail" size={14} />{talk.contact.email}</a>) : null}
            </p>
            {talk.contact.masked ? <><p className="cd-muted"><Icon name="lock" size={12} /> {ch.maskedContacts}</p><button type="button" className="cd-btn is-secondary is-sm" onClick={() => revealContacts("conversations", talk.id)}><Icon name="eye" size={14} /><span>{ch.reveal}</span></button></> : null}
          </section>
        ) : null}
        <section className="cd-ctx__block">
          <h3 className="cd-ctx__title"><Icon name="calendar" size={16} />{ch.side.visits}</h3>
          {visits.length ? <ul className="cd-rows cd-rows--card">{visits.map((visit) => { const z = toZoned(visit.startUtc, state.config.timezone); return <li key={visit.id} className="cd-line"><button type="button" className="cd-row" onClick={() => ctx.open({ visit: visit.id })}><span className="cd-row__time"><b>{z.time}</b><span>{fmt.dayRelative(z.date, today)}</span></span><span className="cd-row__body"><span className="cd-row__main cd-mono">{visit.ref}</span><span className="cd-row__meta"><span>{fmt.staffName(state, visit.staffId)}</span></span></span></button></li>; })}</ul> : <p className="cd-muted">{ch.side.noVisits}</p>}
        </section>
        <section className="cd-ctx__block">
          <h3 className="cd-ctx__title"><Icon name="building" size={16} />{ch.side.details}</h3>
          <dl className="cd-ctx__facts">
            <div><dt>{ch.side.property}</dt><dd>{propertyName(talk.propertyId)}</dd></div>
            <div><dt>{ch.side.page}</dt><dd>{talk.pageName}</dd></div>
            <div><dt>{ch.side.channel}</dt><dd>{t.channel[talk.channel] ?? talk.channel}</dd></div>
            <div><dt>{ch.side.language}</dt><dd>{t.locale[talk.locale]}</dd></div>
            <div><dt>{ch.side.code}</dt><dd className="cd-mono">{talk.code}</dd></div>
            <div><dt>{ch.side.started}</dt><dd className="cd-mono">{fmt.stamp(state, talk.createdAt)}</dd></div>
          </dl>
        </section>
      </aside>
    </>
  );
}

function EraseTalk({ onErase }: { onErase: () => void }) {
  const [asking, setAsking] = useState(false);
  const t = useDeskText();
  return (
    <section className="cd-sec cd-sec--danger cd-conv__erase" aria-label={t.chat.erase999Aria}>
      {asking ? (
        <div className="cd-panel is-danger" role="alertdialog" aria-label={t.chat.eraseConfirmAria}>
          <p className="cd-panel__title"><Icon name="alert" size={16} />{t.chat.erase999Confirm}</p>
          <div className="cd-actions">
            <button type="button" className="cd-btn is-danger" onClick={onErase}><span>{t.chat.eraseYes}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={() => setAsking(false)}>{t.common.cancel}</button>
          </div>
        </div>
      ) : <button type="button" className="cd-btn is-danger-quiet is-sm" onClick={() => setAsking(true)}>{t.chat.erase999}</button>}
    </section>
  );
}
