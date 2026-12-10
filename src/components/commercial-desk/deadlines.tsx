"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Chip, type Tone } from "@/components/commercial-desk/ui";
import { propertyName, useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { useDashText } from "@/components/commercial-desk/dashboard-text";
import { SourceSlot, type SlotState } from "@/components/commercial-desk/dashboard";
import { useDeadlineText, type DeadlineText } from "@/components/commercial-desk/deadlines-text";
import { ICON, ORDER, readBoard, type Board, type DlBalance, type DlFinance, type DlItem, type DlNotice, type DlSync, type Focus } from "@/components/commercial-desk/deadlines-read";
import { deskRequest, serverMode } from "@/components/visit-planner/remote";

/**
 * COMMERCIAL DESK — «Требуют внимания» and the publication / promotion calendar (OWNER «AUTOMATIC PUBLICATION DEADLINE CONTROL»,
 * 09.12.2026). The server is session 86's (r5 @ 7e96b855, migration 0018): GET /v1/desk/deadlines[?summary=1] under mkt.read, on with `modules.marketing` — 404 = the module is
 * off, 403 = hide; money only for fin.read (the keys are absent, never 0); POST /v1/desk/deadline-notices/:id/done {note?} when the
 * notice says canDone (the person responsible for the deadline or mkt.prepare — the server decides, the Desk only shows the button).
 * Every field of the answer is read in ONE place (`readBoard`, deadlines-read.ts) — the r5 JSON example adjusts that file, never the screens.
 * Rules: a failed or contradictory reading of a platform is its own status («подтвердить не удалось») and never reads as «отключено»;
 * nothing here is a payment action; dates and days are the server's (Europe/Chisinau); one reading when opened — never polled.
 */

/* ------------------------------------------------------------------ */
/* words of an item                                                     */
/* ------------------------------------------------------------------ */
/** the server's next action in words; "none" (outside the window) or a code the Desk does not know → no line, never an invented one */
function nextOf(t: DeadlineText, next: DlItem["next"]): string | null {
  if (next.code === "prepare_renewal") return t.next.prepare_renewal(next.days);
  if (next.code === "renew_with_go") return t.next.renew_with_go(next.days);
  const words = (t.next as Record<string, unknown>)[next.code];
  return typeof words === "string" ? words : null;
}

function stateOf(t: DeadlineText, item: DlItem): [Tone, IconName, string] {
  if (item.unconfirmed) return ["pending", "alert", t.unconfirmed];
  if (item.state === "disabled") return ["attention", "ban", t.state.disabled];
  if (item.state === "ended") return ["neutral", "clock", t.state.ended];
  if (item.state === "renewed") return ["success", "checkCircle", t.state.renewed];
  if (item.state === "closed") return ["done", "check", t.state.closed];
  return ["info", "dot", t.state.active];
}

/**
 * Who answers for a deadline — by r5 `responsibleBasis` alone (86): "owner" → responsible[0] (the assignee, active and with the rights);
 * "object" / "admins" → the people the server chose + «по умолчанию: …», and when an assignee is stored beside them a quiet note that the
 * assigned person cannot act (the stored owner's name is never shown as the responsible then). An answer without a basis (the draft) —
 * the owner, then the list.
 */
function whoOf(t: DeadlineText, item: DlItem): { name: string; basis: string | null; note: string | null } {
  const basis = item.ownerFallback;
  const list = item.responsible.length ? item.responsible.join(", ") : null;
  if (basis === "owner") return { name: item.responsible[0] ?? item.owner ?? t.owner.none, basis: null, note: null };
  if (basis === "object" || basis === "admins") {
    const words = t.defaultBy[basis];
    return {
      name: list ?? (basis === "admins" ? t.owner.admins : t.owner.object),
      basis: list ? t.byDefault(words) : null,
      note: item.ownerSet ? t.ownerInactive(item.owner, words) : null,
    };
  }
  return { name: item.owner ?? list ?? t.owner.none, basis: null, note: null };
}
/** the property is named by the Desk from its slug (r5 sends `object`); a campaign or a server-sent name wins when present. The server's two
 *  non-property objects (deadlines.ts OBJECT_NAME): «brand» = the company itself, «unassigned» = an advert tied to no property — words, never the code */
const objectOf = (item: DlItem, t: DeadlineText) =>
  item.objectName ?? (item.objectId === "unassigned" ? t.unassigned : item.objectId === "brand" ? "MEGAPARC" : item.objectId ? propertyName(item.objectId) : null);
const titleOf = (item: DlItem, t: DeadlineText, channelName: (channel: string) => string) => item.campaignName ?? objectOf(item, t) ?? item.extRef ?? channelName(item.channel);
const kindOf = (t: DeadlineText, item: DlItem) => (item.kind === "promotion" ? `${t.kind.promotion} · ${t.service[item.service ?? "other"] ?? t.service.other}` : t.kind.publication);

function useMoney(fmt: Fmt) {
  return useMemo(() => {
    const amount = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (minor: number, currency: string) => `${amount.format(minor / 100)} ${currency}`;
  }, [fmt]);
}

function costOf(t: DeadlineText, finance: DlFinance, money: (minor: number, currency: string) => string) {
  const { cost, budget } = finance;
  // a prepared renewal request names its own amount; a withdrawn one leaves the estimate with a note
  if (budget && budget.status !== "revoked" && budget.minor !== null) return { value: money(budget.minor, budget.currency), note: t.budget[budget.status as keyof DeadlineText["budget"]] ?? null };
  const note = budget?.status === "revoked" ? t.budget.revoked : null;
  if (cost && cost.minor !== null) return { value: money(cost.minor, cost.currency), note: [cost.basis ? t.basis[cost.basis as keyof DeadlineText["basis"]] ?? null : null, note].filter(Boolean).join(" · ") || null };
  return { value: null, note };
}

function useChannelName() {
  const d = useDashText();
  const t = useDeadlineText();
  return (channel: string) => d.marketing.channel[channel] ?? t.channelExtra[channel] ?? channel;
}

function SyncLine({ ctx, sync }: { ctx: Ctx; sync: DlSync[] }) {
  const t = useDeadlineText();
  const fmt = useFmt();
  const channelName = useChannelName();
  if (!sync.length) return null;
  const chip = (entry: DlSync): [Tone, IconName, string] => {
    if (entry.status === "ok") return ["success", "check", entry.okAt ? t.sync.ok(fmt.stamp(ctx.state, entry.okAt)) : t.sync.ok("—")];
    if (entry.status === "stale") return ["pending", "clock", t.sync.stale];
    if (entry.status === "error") return ["attention", "alert", t.sync.error];
    return ["neutral", "ban", t.sync.off];
  };
  return (
    <div className="cd-dl__sync" aria-label={t.syncLabel}>
      <span className="cd-dl__synclabel">{t.syncLabel}</span>
      {sync.map((entry) => { const [tone, icon, words] = chip(entry); return <Chip key={entry.channel} tone={tone} icon={icon} label={`${channelName(entry.channel)}: ${words}`} />; })}
    </div>
  );
}

/* ================================================================== */
/* «Главная» — Требуют внимания                                          */
/* ================================================================== */
type Remote = { state: SlotState; board: Board | null; hidden: boolean; retry: boolean };

export function AttentionSlot({ ctx }: { ctx: Ctx }) {
  const t = useDeadlineText();
  const fmt = useFmt();
  const channelName = useChannelName();
  // deadlines are part of «Маркетинг и финансы» on the server (r5 efea9d4c: MARKETING_ENABLED, every route 404 without it) and /v1/desk/state
  // carries only `modules.marketing` — there is no switch of their own; the routes need mkt.read: without it nothing is asked (it would be 403)
  const on = serverMode && ctx.may("mkt.read") && Boolean((ctx.state as { modules?: { marketing?: boolean } }).modules?.marketing);
  const [remote, setRemote] = useState<Remote>({ state: "loading", board: null, hidden: false, retry: false });
  const [calendar, setCalendar] = useState<{ focus: Focus; item?: string } | null>(null);
  const changed = useRef(false);
  const read = useCallback(() => deskRequest<unknown>("GET", "/v1/desk/deadlines?summary=1", undefined, t.title).then((answer) => {
    if ("data" in answer) setRemote({ state: "ok", board: readBoard(answer.data), hidden: false, retry: false });
    else if (answer.status === 404) setRemote({ state: "disabled", board: null, hidden: false, retry: false });
    else if (answer.status === 403) setRemote({ state: "error", board: null, hidden: true, retry: false });
    else setRemote({ state: "error", board: null, hidden: false, retry: true });
  }), [t.title]);
  useEffect(() => { if (on) void read(); }, [on, read]);
  const retry = () => { setRemote((current) => ({ ...current, state: "loading", retry: false })); void read(); };
  const close = () => {
    setCalendar(null);
    // a notice marked done in the calendar changes the counters: read the summary once more
    if (changed.current) { changed.current = false; void read(); }
  };
  // a working Desk whose server has the module off shows nothing at the top of «Главная» (the demo still shows the slot and its note)
  if (remote.hidden || (serverMode && !on) || remote.state === "disabled") return null;
  const slot: SlotState = !serverMode ? "not_configured" : remote.state;
  const board = remote.board;
  const counted = board ? ORDER.flatMap((category) => (board.counts[category] ? [{ category, count: board.counts[category] as number }] : [])) : [];
  const clear = board ? !counted.length && !board.unconfirmed && !board.balanceLow : false;
  const money = board?.top.some((item) => item.finance) ?? false;
  const stale = board?.sync.some((entry) => entry.status === "stale" || entry.status === "error") ?? false;
  return (
    <>
      <SourceSlot
        title={t.title}
        state={slot === "ok" && stale ? "stale" : slot}
        className="cd-dl"
        aside={slot === "ok" ? t.lead : undefined}
        note={slot === "not_configured" ? t.demo : undefined}
        onRetry={slot === "error" && remote.retry ? retry : undefined}
        how={[[t.how.ending, t.how.endingText], [t.how.disabled, t.how.disabledText], ...(money ? [[t.how.cost, t.how.costText] as [string, string]] : []), [t.how.overdue, t.how.overdueText]]}
      >
        {board ? (
          <>
            {clear ? <p className="cd-dl__clear"><Icon name="checkCircle" size={18} />{t.allClear}</p> : null}
            {counted.length || board.balanceLow ? (
              <ul className="cd-dl__cats">
                {counted.map(({ category, count }) => (
                  <li key={category}>
                    <button type="button" className={`cd-dl__cat is-${category}`} onClick={() => setCalendar({ focus: category })}>
                      <Icon name={ICON[category]} size={18} /><span>{t.category[category]}</span><b>{fmt.number(count)}</b>
                    </button>
                  </li>
                ))}
                {board.balanceLow ? (
                  // the balance is a state of a channel, not a number of deadlines — the row carries no count (fin.read only)
                  <li>
                    <button type="button" className="cd-dl__cat is-topupNeeded" onClick={() => setCalendar({ focus: "topupNeeded" })}>
                      <Icon name={ICON.topupNeeded} size={18} /><span>{t.category.topupNeeded}</span>
                    </button>
                  </li>
                ) : null}
              </ul>
            ) : null}
            {board.unconfirmed ? (
              // kept apart from «отключено»: the Desk could not confirm the platform's status — it does not know the advert is off
              <button type="button" className="cd-dl__unconfirmed" onClick={() => setCalendar({ focus: "unconfirmed" })}>
                <Icon name="alert" size={18} />
                <span><b>{t.unconfirmed}</b><span>{t.unconfirmedNote}</span></span>
                <b className="cd-dl__count">{fmt.number(board.unconfirmed)}</b>
              </button>
            ) : null}
            {board.top.length ? (
              <>
                <h3 className="cd-dash__subhead">{t.nearest}</h3>
                <ul className="cd-dl__top">
                  {board.top.slice(0, 5).map((item) => {
                    const [tone, icon, words] = stateOf(t, item);
                    return (
                      <li key={item.id}>
                        <button type="button" className="cd-dl__toprow" onClick={() => setCalendar({ focus: null, item: item.id })}>
                          <span className="cd-dl__title"><b>{titleOf(item, t, channelName)}</b><span>{channelName(item.channel)} · {kindOf(t, item)}</span></span>
                          <span className={`cd-dl__left${item.daysLeft !== null && item.daysLeft <= 1 ? " is-urgent" : ""}`}>{item.endsOn ? fmt.dayNumeric(item.endsOn) : "—"}{item.daysLeft !== null ? <span>{t.left(item.daysLeft)}</span> : null}</span>
                          <span className="cd-dl__next">{item.unconfirmed || item.state !== "active" ? <Chip tone={tone} icon={icon} label={words} /> : null}{!item.verified ? <Chip tone="pending" icon="alert" label={t.notVerified} /> : null}{nextOf(t, item.next) ? <span>{nextOf(t, item.next)}</span> : null}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}
            <SyncLine ctx={ctx} sync={board.sync} />
            <div className="cd-actions cd-dl__actions">
              <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setCalendar({ focus: null })}><Icon name="calendar" size={16} /><span>{t.openCalendar}</span></button>
            </div>
          </>
        ) : null}
      </SourceSlot>
      {calendar ? <DeadlineCalendar ctx={ctx} focus={calendar.focus} item={calendar.item} onClose={close} onChanged={() => { changed.current = true; }} /> : null}
    </>
  );
}

/* ================================================================== */
/* Календарь публикаций и продвижения                                    */
/* ================================================================== */
export function DeadlineCalendar({ ctx, focus, item: start, onClose, onChanged }: { ctx: Ctx; focus: Focus; item?: string; onClose: () => void; onChanged: () => void }) {
  const t = useDeadlineText();
  const d = useDashText();
  const fmt = useFmt();
  const money = useMoney(fmt);
  const channelName = useChannelName();
  const [phase, setPhase] = useState<"loading" | "ok" | "off" | "error">("loading");
  const [board, setBoard] = useState<Board | null>(null);
  const [channel, setChannel] = useState("");
  const [category, setCategory] = useState<Focus>(focus);
  const read = useCallback(() => deskRequest<unknown>("GET", "/v1/desk/deadlines", undefined, t.calendar).then((answer) => {
    if ("data" in answer) { setBoard(readBoard(answer.data)); setPhase("ok"); }
    else setPhase(answer.status === 404 ? "off" : "error");
  }), [t.calendar]);
  useEffect(() => { void read(); }, [read]);
  // the deadline chosen on «Главная» is brought into view once the list is there
  useEffect(() => {
    if (phase === "ok" && start) document.getElementById(`cd-dl-${start}`)?.scrollIntoView({ block: "center" });
  }, [phase, start]);

  const items = useMemo(() => board?.items ?? [], [board]);
  const channels = useMemo(() => [...new Set(items.map((item) => item.channel))], [items]);
  const marked = category === "unconfirmed" || items.some((item) => item.attention !== null);
  const shown = items.filter((item) => (!channel || item.channel === channel)
    && (!category || !marked || (category === "unconfirmed" ? item.unconfirmed : item.attention?.includes(category))));
  // open deadlines by their end date; the closed and renewed ones after them
  const open = shown.filter((item) => item.daysLeft !== null).sort((a, b) => (a.endsAt ?? 0) - (b.endsAt ?? 0));
  const closed = shown.filter((item) => item.daysLeft === null).sort((a, b) => (b.endsAt ?? 0) - (a.endsAt ?? 0));
  const days = [...new Set(open.map((item) => item.endsOn ?? ""))];
  const finance = items.some((item) => item.finance);
  const balances = board?.balances ?? [];
  const done = () => { onChanged(); void read(); };

  return (
    <Drawer title={t.calendar} size="xl" onClose={onClose}>
      <div className="cd-dl__cal">
        <p className="cd-muted">{t.calendarLead}</p>
        {phase === "loading" ? <p className="cd-muted" role="status">{d.states.loading}</p> : null}
        {phase === "off" ? <p className="cd-muted" role="status">{t.disabledNote}</p> : null}
        {phase === "error" ? (
          <div className="cd-band" role="alert"><span>{d.states.error}</span><button type="button" className="cd-btn is-secondary is-sm" onClick={() => { setPhase("loading"); void read(); }}>{d.states.retry}</button></div>
        ) : null}
        {phase === "ok" && board ? (
          <>
            <SyncLine ctx={ctx} sync={board.sync} />
            <div className="cd-toolbar cd-dl__tools">
              {channels.length > 1 ? (
                <div className="cd-segment" role="group" aria-label={t.channelGroup}>
                  <button type="button" className="cd-segment__item" aria-pressed={!channel} onClick={() => setChannel("")}>{t.channelAll}</button>
                  {channels.map((id) => <button key={id} type="button" className="cd-segment__item" aria-pressed={channel === id} onClick={() => setChannel(id)}>{channelName(id)}</button>)}
                </div>
              ) : null}
              {category ? (
                <span className="cd-dl__filter">
                  {marked ? t.filtered(category === "unconfirmed" ? t.unconfirmed : t.category[category]) : t.noFilter}
                  <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setCategory(null)}><Icon name="close" size={14} /><span>{t.showAll}</span></button>
                </span>
              ) : null}
            </div>
            {board.channelNotices.length || balances.length ? (
              <section className={`cd-dl__day cd-dl__balance${category === "topupNeeded" ? " is-focus" : ""}`} aria-label={t.balanceGroup}>
                <h3 className="cd-dl__date">{t.balanceGroup}</h3>
                <p className="cd-dl__line">{t.balanceLead}</p>
                {balances.map((entry) => <BalanceLine key={entry.channel} ctx={ctx} entry={entry} money={money} />)}
                {board.balanceLow && !balances.some((entry) => entry.low) ? <p className="cd-dl__line is-warn">{t.balanceLow}</p> : null}
                {board.channelNotices.length ? <Notices ctx={ctx} notices={board.channelNotices} onDone={done} open={category === "topupNeeded"} /> : null}
              </section>
            ) : null}
            {!open.length && !closed.length && !(category === "topupNeeded" && (board.channelNotices.length || balances.length)) ? <p className="cd-muted">{t.none}</p> : null}
            {days.map((day) => (
              <section key={day || "none"} className="cd-dl__day" aria-label={day ? fmt.dayNumeric(day) : "—"}>
                <h3 className="cd-dl__date">{day ? fmt.dayNumeric(day) : "—"}</h3>
                {open.filter((item) => (item.endsOn ?? "") === day).map((item) => <Deadline key={item.id} ctx={ctx} item={item} focused={item.id === start} finance={finance} money={money} onDone={done} />)}
              </section>
            ))}
            {closed.length ? (
              <section className="cd-dl__day is-closed" aria-label={t.closedGroup}>
                <h3 className="cd-dl__date">{t.closedGroup}</h3>
                {closed.map((item) => <Deadline key={item.id} ctx={ctx} item={item} focused={item.id === start} finance={finance} money={money} onDone={done} />)}
              </section>
            ) : null}
            <details className="cd-dash__how">
              <summary>{d.how}</summary>
              <dl>
                {[[t.how.ending, t.how.endingText], [t.how.disabled, t.how.disabledText], ...(finance ? [[t.how.cost, t.how.costText]] : []), ...(balances.length ? [[t.balanceHow, t.balanceHowText]] : []), [t.how.overdue, t.how.overdueText]].map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
              </dl>
            </details>
          </>
        ) : null}
      </div>
    </Drawer>
  );
}

function Deadline({ ctx, item, focused, finance, money, onDone }: { ctx: Ctx; item: DlItem; focused: boolean; finance: boolean; money: (minor: number, currency: string) => string; onDone: () => void }) {
  const t = useDeadlineText();
  const fmt = useFmt();
  const channelName = useChannelName();
  const [tone, icon, words] = stateOf(t, item);
  const cost = item.finance ? costOf(t, item.finance, money) : null;
  const who = whoOf(t, item);
  return (
    <article id={`cd-dl-${item.id}`} className={`cd-dl__item${focused ? " is-focus" : ""}${item.unconfirmed ? " is-unconfirmed" : ` is-${item.state}`}`}>
      <header className="cd-dl__head">
        <span className="cd-dl__title"><b>{titleOf(item, t, channelName)}</b><span>{channelName(item.channel)} · {kindOf(t, item)}{item.extRef ? ` · ${item.extRef}` : ""}</span></span>
        <span className="cd-dl__chips">
          <Chip tone={tone} icon={icon} label={words} />
          {!item.verified ? <Chip tone="pending" icon="alert" label={t.notVerified} /> : null}
        </span>
      </header>
      <dl className="cd-dl__facts">
        <div><dt>{t.cols.object}</dt><dd>{objectOf(item, t) ?? "—"}</dd></div>
        <div><dt>{t.cols.ends}</dt><dd>{item.endsOn ? fmt.dayNumeric(item.endsOn) : "—"}{item.daysLeft !== null ? <span className={`cd-dl__left${item.daysLeft <= 1 ? " is-urgent" : ""}`}> · {t.left(item.daysLeft)}</span> : null}</dd></div>
        <div><dt>{t.cols.owner}</dt><dd>{who.name}{who.basis ? <span className="cd-dl__basis">{who.basis}</span> : null}{who.note ? <span className="cd-dl__basis">{who.note}</span> : null}</dd></div>
        {finance ? <div><dt>{t.cols.cost}</dt><dd>{cost ? <>{cost.value ?? <span className="cd-muted">{t.noCost}</span>}{cost.note ? <span className="cd-dl__basis">{cost.note}</span> : null}</> : "—"}</dd></div> : null}
        {nextOf(t, item.next) ? <div className="is-wide"><dt>{t.cols.next}</dt><dd><b>{nextOf(t, item.next)}</b></dd></div> : null}
      </dl>
      {item.state === "disabled" && !item.unconfirmed && item.disabledReason ? <p className="cd-dl__line">{t.disabledReason[item.disabledReason as keyof DeadlineText["disabledReason"]] ?? t.state.disabled}</p> : null}
      {item.unconfirmed ? <p className="cd-dl__line is-warn">{item.mismatch ? `${t.mismatch} ` : ""}{t.unconfirmedNote}</p> : null}
      {!item.verified ? <p className="cd-dl__line">{item.source && t.source[item.source] ? `${t.source[item.source]}. ` : ""}{t.notVerifiedNote}</p> : null}
      <Notices ctx={ctx} notices={item.notices} onDone={onDone} />
    </article>
  );
}

/**
 * One cabinet balance (fin.read only — the server sends nothing otherwise): the cash, the amount the renewals of the next 14 days need
 * («не меньше» when some costs are unknown), the time of the reading. A reading older than 30 minutes is said to be out of date and never
 * compared — the Desk never writes «баланса хватает». Amounts only here, never in Telegram.
 */
function BalanceLine({ ctx, entry, money }: { ctx: Ctx; entry: DlBalance; money: (minor: number, currency: string) => string }) {
  const t = useDeadlineText();
  const fmt = useFmt();
  const channelName = useChannelName();
  const needed = entry.neededMinor !== null && (entry.neededMinor > 0 || entry.unknownCosts > 0)
    ? [t.balanceNeeded(money(entry.neededMinor, entry.currency), entry.unknownCosts > 0), entry.unknownCosts > 0 ? t.balanceUnknown(fmt.number(entry.unknownCosts)) : null].filter(Boolean).join(" ")
    : null;
  return (
    <p className={`cd-dl__line cd-dl__cash${entry.low ? " is-warn" : ""}`}>
      <b>{t.balance(channelName(entry.channel), entry.cashMinor !== null ? money(entry.cashMinor, entry.currency) : t.balanceUnread)}</b>
      {needed ? <span> · {needed}</span> : null}
      {entry.readAt ? <span className="cd-dl__basis">{t.balanceRead(fmt.stamp(ctx.state, entry.readAt))}</span> : null}
      {entry.cashMinor !== null && !entry.fresh ? <span className="cd-dl__basis">{t.balanceStale}</span> : null}
      {entry.low ? <span className="cd-dl__basis">{t.balanceLow}</span> : null}
    </p>
  );
}

function Notices({ ctx, notices, onDone, open = false }: { ctx: Ctx; notices: DlNotice[]; onDone: () => void; open?: boolean }) {
  const t = useDeadlineText();
  const fmt = useFmt();
  const channelName = useChannelName();
  return (
    <details className="cd-dl__notices" open={open || undefined}>
      <summary>{t.notices}<span>{fmt.number(notices.length)}</span></summary>
      {notices.length ? (
        <ol>
          {notices.map((notice) => (
            <li key={notice.id}>
              <span className="cd-dl__nhead">
                <b>{t.threshold[notice.threshold] ?? notice.threshold}{notice.channel ? ` · ${channelName(notice.channel)}` : ""}</b>
                {notice.at ? <span>{fmt.stamp(ctx.state, notice.at)}</span> : null}
              </span>
              <span className="cd-dl__nmeta">
                {[notice.delivery ? t.delivery[notice.delivery] ?? notice.delivery : null,
                  notice.threshold === "escalation" && notice.audience ? t.escalatedTo(t.audience[notice.audience as keyof DeadlineText["audience"]] ?? notice.audience) : null,
                  notice.escalated ? t.threshold.escalation : null,
                  notice.overdue && !notice.done ? t.overdue : null].filter(Boolean).join(" · ")}
              </span>
              {notice.done ? (
                <span className="cd-dl__done"><Icon name="check" size={14} />{t.done(notice.done.by ?? "—", notice.done.at ? fmt.stamp(ctx.state, notice.done.at) : "")}{notice.done.note ? <q>{notice.done.note}</q> : null}</span>
              ) : notice.canDone ? <DoneForm id={notice.id} onDone={onDone} /> : <span className="cd-muted">{t.notDone}</span>}
            </li>
          ))}
        </ol>
      ) : <p className="cd-muted">{t.noNotices}</p>}
    </details>
  );
}

/** «Выполнено» on one notice — the server fixes it and never rewrites it; the Desk only sends the optional comment */
function DoneForm({ id, onDone }: { id: string; onDone: () => void }) {
  const t = useDeadlineText();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<"error" | "forbidden" | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(null);
    const path = `/v1/desk/deadline-notices/${encodeURIComponent(id)}/done`;
    const body = note.trim() ? { note: note.trim() } : {};
    const answer = await deskRequest<unknown>("POST", path, body, t.markDone, (again) => { if ("data" in again) onDone(); });
    setBusy(false);
    if ("data" in answer) { setOpen(false); onDone(); }
    else if ("status" in answer && answer.status === 409) { setOpen(false); onDone(); }
    else if ("status" in answer && answer.status === 403) setFailed("forbidden");
    else if (!("waiting" in answer && answer.waiting)) setFailed("error");
  };
  if (!open) return <button type="button" className="cd-btn is-secondary is-sm cd-dl__mark" onClick={() => setOpen(true)}><Icon name="check" size={14} /><span>{t.markDone}</span></button>;
  return (
    <form className="cd-dl__form" onSubmit={submit}>
      <label className="cd-field"><span className="cd-field__label">{t.note}</span><textarea value={note} maxLength={500} rows={2} onChange={(event) => setNote(event.target.value)} /></label>
      {failed ? <p className="cd-dl__line is-warn" role="alert">{failed === "forbidden" ? t.doneForbidden : t.doneError}</p> : null}
      <div className="cd-actions">
        <button type="submit" className="cd-btn is-primary is-sm" disabled={busy}>{busy ? t.saving : t.save}</button>
        <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setOpen(false)}>{t.cancel}</button>
      </div>
    </form>
  );
}
