"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useClientsText } from "@/components/commercial-desk/clients-text";
import { funnelRows, type ActionRow, type StageRow } from "@/components/commercial-desk/funnel";
import { funnel, funnelMode } from "@/components/commercial-desk/funnel-adapter";
import { saidWords, useFunnelText } from "@/components/commercial-desk/funnel-text";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { EmptyState } from "@/components/commercial-desk/kit-v2";
import { propertyName, useFmt } from "@/components/commercial-desk/labels";
import { ChatStatusChip, StatusChip } from "@/components/commercial-desk/ui";
import { addNote, clock, sendOffer, offerChannelLabel } from "@/components/visit-planner/actions";
import type { DemoClient } from "@/components/visit-planner/store";
import { serverMode } from "@/components/visit-planner/remote";
import { commit } from "@/components/visit-planner/use-store";
import { toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — THE CLIENT'S INTERACTION HISTORY (RM brief «Клиенты» R2, 10.12.2026): one feed, newest first, of what happened with the
 * client — the dialogues, the viewings, the offers handed over, the actions and stage changes of the client's commercial opportunities, and
 * the internal notes — each read from its own record (the opportunity journals through funnel.history — the server's GET …/history, the
 * demonstration's own rows; never rebuilt from the current fields). A row of a dialogue or a viewing opens its card. The feed filters by
 * kind; the employee's actions of the earlier sections (plan a viewing, record an offer handed over, write a note) stay at its head.
 * The card's full journal (every line of the record) stays below, folded.
 */

/** the id of the «offer handed over» form of a client — the client card's head opens it without scrolling by hand (OWNER «PRODUCT EXCELLENCE», 11.12) */
export const offerMarkId = (clientId: string) => `cd-offermark-${clientId}`;

type Kind = "dialogue" | "viewing" | "offer" | "action" | "note";
const KINDS: Kind[] = ["dialogue", "viewing", "offer", "action", "note"];
const KIND_ICON: Record<Kind, IconName> = { dialogue: "inbox", viewing: "calendar", offer: "offer", action: "checklist", note: "lock" };
type Item = { id: string; at: number; kind: Kind; title: ReactNode; meta: ReactNode[]; internal?: boolean; open?: () => void };
const SHOWN = 12;

/** an instant as the value of a datetime-local field, in the browser's own time (moved from the card) */
const localInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function ClientHistory({ ctx, client, closed, journal }: { ctx: Ctx; client: DemoClient; closed: boolean; journal: ReactNode }) {
  const { state, actor, may } = ctx;
  const t = useDeskText();
  const F = useFunnelText();
  const x = useClientsText();
  const h = x.history;
  const k = t.client;
  const fmt = useFmt();
  const tz = state.config.timezone;
  const today = toZoned(ctx.now, tz).date;
  const when = (ms: number) => { const z = toZoned(ms, tz); return `${fmt.dayRelative(z.date, today)}, ${z.time}`; };
  const said = (text: string) => saidWords(F, text, fmt.server);
  const [kind, setKind] = useState<Kind | "all">("all");
  const [limit, setLimit] = useState(SHOWN);
  const [note, setNote] = useState("");
  const [offerChannel, setOfferChannel] = useState("email");
  const [offerWhen, setOfferWhen] = useState(() => localInput(clock()));

  // the opportunity journals — one request an opportunity (a client has a few); a refusal says so with a way to try again
  const funnelOn = funnelMode(state) !== "off";
  // read again when an opportunity of the client changes (its updatedAt) — the same rule as the opportunity card; the server reads its own record
  const idsKey = funnelOn ? funnelRows(state, ctx.now).filter((view) => view.clientId === client.id).map((view) => `${view.id}@${view.updatedAt}`).join(",") : "";
  const historyState = serverMode ? null : state;
  const [journals, setJournals] = useState<{ key: string; actions: ActionRow[]; stages: StageRow[]; failed: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!idsKey) return;
    let alive = true;
    void Promise.all(idsKey.split(",").map((entry) => funnel.history(historyState, entry.split("@")[0]))).then((answers) => {
      if (!alive) return;
      const ok = answers.flatMap((answer) => (answer.ok ? [answer.data] : []));
      setJournals({ key: idsKey, actions: ok.flatMap((data) => data.actions), stages: ok.flatMap((data) => data.stages), failed: ok.length < answers.length });
    });
    return () => { alive = false; };
  }, [idsKey, historyState, attempt]);
  const loaded = journals && journals.key === idsKey ? journals : null;

  const items: Item[] = [];
  for (const talk of state.conversations.filter((item) => item.clientId === client.id)) {
    const count = state.messages.filter((message) => message.conversationId === talk.id).length;
    items.push({ id: `d-${talk.id}`, at: Math.max(talk.createdAt, talk.lastVisitorAt ?? 0, talk.lastManagerAt ?? 0), kind: "dialogue", title: h.dialogue(talk.code, talk.pageName), meta: [<ChatStatusChip key="s" status={talk.status} />, count ? h.messages(count) : null, talk.assigneeId ? fmt.staffName(state, talk.assigneeId) : null], open: () => ctx.open({ chat: talk.id }) });
  }
  for (const visit of state.visits.filter((item) => item.clientId === client.id)) {
    items.push({ id: `v-${visit.id}`, at: visit.startUtc, kind: "viewing", title: h.viewing(visit.ref), meta: [<StatusChip key="s" status={visit.status} />, propertyName(visit.propertyId), visit.staffId ? fmt.staffName(state, visit.staffId) : null], open: () => ctx.open({ visit: visit.id }) });
  }
  for (const offer of state.offers.filter((item) => item.clientId === client.id)) {
    items.push({ id: `o-${offer.id}`, at: offer.sentAt ?? offer.at, kind: "offer", title: h.offer(offer.title), meta: [offer.channel ? t.offerChannel[offer.channel] ?? offerChannelLabel[offer.channel] ?? offer.channel : null, fmt.staffName(state, offer.by), offer.note || null] });
  }
  for (const action of loaded?.actions ?? []) {
    const status = action.status === "completed" ? h.done : action.status === "rescheduled" ? h.rescheduled : action.status === "transferred" ? h.transferred : action.status === "cancelled" ? h.cancelled : h.planned;
    items.push({
      id: `a-${action.id}`, at: action.completed_at ?? action.created_at, kind: "action", title: said(action.action_text),
      meta: [<b key="s">{status}</b>, action.result ? said(action.result) : null, action.status === "planned" ? when(action.due_at) : null, action.assigned_to ? fmt.staffName(state, action.assigned_to) : null],
    });
  }
  for (const row of loaded?.stages ?? []) {
    const to = F.stage[row.to_stage] ?? row.to_stage;
    items.push({ id: `s-${row.id}`, at: row.changed_at, kind: "action", title: row.from_stage ? h.stage(F.stage[row.from_stage] ?? row.from_stage, to) : h.stageFirst(to), meta: [row.reason ? F.history.reason[row.reason] ?? said(row.reason) : null, row.changed_by ? fmt.staffName(state, row.changed_by) : null] });
  }
  for (const event of state.events.filter((item) => item.clientId === client.id && item.kind === "note")) {
    items.push({ id: `n-${event.id}`, at: event.at, kind: "note", title: fmt.server(event.text), meta: [fmt.staffName(state, event.actor)], internal: true });
  }
  items.sort((a, b) => b.at - a.at);

  const counts = Object.fromEntries(KINDS.map((key) => [key, items.filter((item) => item.kind === key).length])) as Record<Kind, number>;
  const shown = kind === "all" ? items : items.filter((item) => item.kind === kind);
  return (
    <section className="cd-sec" aria-label={h.title}>
      <h3 className="cd-sec__title"><Icon name="log" size={16} /><span>{h.title}</span>
        {may("visit.create") && !closed ? <span className="cd-sec__aside"><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => ctx.open({ create: client.id })}><Icon name="plus" size={14} /><span>{k.planVisit}</span></button></span> : null}
      </h3>
      <p className="cd-muted">{h.lead}</p>
      <div className="cd-segment" role="group" aria-label={h.title}>
        <button type="button" className="cd-segment__item" aria-pressed={kind === "all"} onClick={() => { setKind("all"); setLimit(SHOWN); }}>{h.kinds.all} · {items.length}</button>
        {KINDS.filter((key) => counts[key]).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={kind === key} onClick={() => { setKind(key); setLimit(SHOWN); }}>{h.kinds[key]} · {counts[key]}</button>)}
      </div>
      {loaded?.failed ? (
        <p className="cd-band cd-band--warn" role="status"><Icon name="alert" size={18} /><span>{h.actionsError}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAttempt((n) => n + 1)}>{h.retry}</button></p>
      ) : null}
      {may("note.write") ? (
        <form className="cd-note" onSubmit={(event: FormEvent) => { event.preventDefault(); if (!note.trim()) return; commit(addNote(state, client.id, null, note.trim(), actor.id, clock())); setNote(""); }}>
          <span className="cd-note__mark"><Icon name="lock" size={14} /></span>
          <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder={k.notePlaceholder} aria-label={t.card.noteAria} />
          <button type="submit" className="cd-btn is-secondary is-sm"><span>{t.common.add}</span></button>
        </form>
      ) : null}
      {shown.length ? (
        <ol className="cd-timeline">
          {shown.slice(0, limit).map((item) => (
            <li key={item.id} className={item.internal ? "is-internal" : ""}>
              <p className="cd-timeline__meta">
                <Icon name={KIND_ICON[item.kind]} size={13} /> <span className="cd-mono">{fmt.stamp(state, item.at)}</span> · {h.kinds[item.kind]}
                {item.internal ? <span className="cd-internal"><Icon name="lock" size={12} />{t.common.internalShort}</span> : null}
              </p>
              <p className="cd-timeline__text">{item.open ? <button type="button" className="cd-link" onClick={item.open}>{item.title}</button> : item.title}</p>
              {item.meta.some(Boolean) ? <p className="cd-timeline__meta">{item.meta.filter(Boolean).map((part, index) => <span key={index}>{index ? " · " : ""}{part}</span>)}</p> : null}
            </li>
          ))}
        </ol>
      ) : <EmptyState icon="log" title={kind === "all" ? t.card.noEvents : h.empty} />}
      {shown.length > limit ? <p className="cd-more"><button type="button" className="cd-btn is-secondary is-sm" onClick={() => setLimit(limit + SHOWN)}>{h.more(Math.min(SHOWN, shown.length - limit))}</button></p> : null}
      {may("offer.send") && !closed ? (
        // the card's head opens this very form and brings it into view (offerMarkId) — the mark itself is unchanged
        <details className="cd-disclosure" id={offerMarkId(client.id)}>
          <summary>{k.offerSubmit}</summary>
          <form className="cd-offer" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const sent = new Date(offerWhen).getTime(); commit(sendOffer(state, client.id, "Moscova 20 — Коммерческое предложение", "", actor.id, clock(), offerChannel, Number.isFinite(sent) ? sent : clock())); event.currentTarget.closest("details")?.removeAttribute("open"); }}>
            <p className="cd-muted">{k.offerNote}</p>
            <div className="cd-grid2">
              <label className="cd-field"><span className="cd-field__label">{k.offerChannel}</span>
                <select className="cd-select" value={offerChannel} onChange={(event) => setOfferChannel(event.target.value)}>
                  {Object.keys(offerChannelLabel).map((value) => <option key={value} value={value}>{t.offerChannel[value] ?? offerChannelLabel[value]}</option>)}
                </select>
              </label>
              <label className="cd-field"><span className="cd-field__label">{k.offerWhen}</span><input type="datetime-local" value={offerWhen} max={localInput(clock())} onChange={(event) => setOfferWhen(event.target.value)} /></label>
            </div>
            <button type="submit" className="cd-btn is-secondary"><Icon name="check" size={16} /><span>{k.offerSubmit}</span></button>
          </form>
        </details>
      ) : null}
      <details className="cd-disclosure">
        <summary>{t.history.titleShort}</summary>
        {journal}
      </details>
    </section>
  );
}
