"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { GOTO_KEY, anchorExists, openAnchor } from "@/components/assistant/anchors";
import { checkContact, type ContactField, type ContactInput } from "@/components/assistant/contact";
import { tie, type AssistantCopy } from "@/components/assistant/copy";
import { intentOf, localTransport } from "@/components/assistant/engine";
import {
  LIVE_ENDPOINT,
  LiveError,
  eraseConversation,
  fetchEvents,
  fetchFile,
  formatSize,
  liveConfigured,
  liveStatus,
  newClientId,
  openChallenge,
  openConversation,
  sendFile,
  sendText,
  telegramLink,
  type EraseAnswer,
  type LiveMessage,
  type LivePage,
  type LiveSession,
  type LiveState,
  type LiveStatus,
} from "@/components/assistant/live";
import { StoreTimeout, StoreUnavailable, bounded, hasEvidence, hasIndexedDB, liveStore, onLiveChange, peekSession, readWithin, rememberErased, storeIsOpen, withLiveLock, withStore, within, type LiveStore } from "@/components/assistant/live-store";
import { onFinalGone } from "@/components/assistant/gone";
import { draftKey, dropGoneThreads, liveTurn, readThread, threadKey, type StoredThread } from "@/components/assistant/stored-thread";
import type { AssistantAction, AssistantAnswers, AssistantChip, AssistantContext, AssistantData, AssistantFile, AssistantReply, AssistantRequest, AssistantTurn } from "@/components/assistant/types";
import { brand, localePath, locales, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";
import { registrationKey } from "@/lib/analytics/registration";
import { track } from "@/lib/track";

/**
 * the lines of an erase: in progress, still in progress after a while, not confirmed (no answer — the check resumes when the
 * window opens again; or the server does not know the conversation), confirmed (with the state of the Telegram copy)
 */
const ERASE_LINES = ["erasing", "erasingSlow", "eraseInterrupted", "eraseUnconfirmed", "erased", "erasedCopyPending", "erasedCopyDone"];
/** how long the window follows an erase (the server bounds an erase well below this) */
const ERASE_FOLLOW_MS = 180_000;
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * MEGAPARC COMMERCIAL ASSISTANT — the panel.
 *
 * One thread, two kinds of turns:
 *   — guided turns (OWNER «INTELLIGENT COMMERCIAL ASSISTANT», 2026-11-24): the scenarios of engine.ts — a short text, cards,
 *     actions, the next choices. They never leave the browser.
 *   — live turns (OWNER «TELEGRAM FIRST · TWO-WAY COMMUNICATION», 2026-11-24): what the visitor writes goes to MEGAPARC's
 *     managers (the assistant server → their Telegram group), and what an employee answers there appears here.
 *
 * No questionnaire stands before the first message: the visitor writes, a person answers, contacts are asked for in the talk.
 *
 * Honest by construction:
 *   — the status line says what the channel really is: a live chat only when the server reports the managers' group
 *     connected; otherwise «automatic assistant» and the letter / telephone actions;
 *   — every message of the visitor shows its real delivery state (sending · delivering · not sent — retry);
 *   — no typing indicator, no «online», no promised reply time; working hours are stated only when configured;
 *   — the visitor is told, before writing, who receives the messages and that they pass through Telegram, and can erase
 *     the conversation from the server.
 *
 * A side panel on wide screens; a full-height modal sheet on phones. Escape closes it; the focus returns to the launcher.
 */
/** `keep` = the window is only minimised: the launcher then offers to continue the conversation */
export type AssistantPanelProps = { data: AssistantData; copy: AssistantCopy; context: AssistantContext; onClose: (refocus?: boolean, keep?: boolean) => void };

type Thread = { turns: AssistantTurn[]; answers: AssistantAnswers };

/** the field grows with the text up to this height, then scrolls */
const FIELD_MAX = 132;
const MAX_TURNS = 120;
const TEST_MODE = process.env.NEXT_PUBLIC_ASSISTANT_MODE === "test";
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPT = [...IMAGE_TYPES, "application/pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".zip"].join(",");

/** «Continue in …» — offered once, when the browser's language is another language of the site */
const continueIn: Localized = { ro: "Continuați în română", ru: "Продолжить на русском", en: "Continue in English" };

const enc = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);

const fileOf = (m: LiveMessage): AssistantFile | undefined => (m.file ? { id: m.id, name: m.file.name, mime: m.file.mime, size: m.file.size, image: m.kind === "photo" } : undefined);
type LiveTurnState = "sending" | "sent" | "pending" | "failed";
const stateOf = (delivery: LiveMessage["delivery"]): LiveTurnState => (delivery === "done" ? "sent" : delivery === "pending" ? "pending" : "failed");
/** the clock, read in handlers and effects only (never while rendering) */
const clock = () => Date.now();

/** Brings messages of the server into the thread: each server message appears once, in the order it arrived. */
function merge(turns: AssistantTurn[], messages: LiveMessage[]): AssistantTurn[] {
  let next = turns;
  for (const m of messages) {
    if (m.from === "visitor") {
      const index = next.findIndex((turn) => turn.from === "visitor" && turn.live && (turn.live.id === m.id || (m.clientId !== null && turn.live.key === m.clientId)));
      const live = { key: m.clientId ?? `s${m.id}`, id: m.id, state: stateOf(m.delivery), channel: m.channel, ...(fileOf(m) ? { file: fileOf(m) } : {}) } as const;
      if (index === -1) next = [...next, { from: "visitor", text: m.text, at: m.at, live }];
      // the words are shown as the server stored them (normalised, cut cleanly at the limit)
      else next = next.map((turn, i) => (i === index && turn.from === "visitor" ? { ...turn, text: m.kind === "text" && m.text ? m.text : turn.text, at: turn.at ?? m.at, live: { ...live, key: turn.live?.key ?? live.key } } : turn));
    } else if (m.from === "manager") {
      if (!next.some((turn) => turn.from === "manager" && turn.id === m.id)) next = [...next, { from: "manager", id: m.id, text: m.text, author: m.author, at: m.at, ...(fileOf(m) ? { file: fileOf(m) } : {}) }];
    } else if (!next.some((turn) => turn.from === "system" && turn.id === m.id)) next = [...next, { from: "system", id: m.id, code: m.text }];
  }
  return next.length > MAX_TURNS ? next.slice(-MAX_TURNS) : next;
}

/** The address the chat offers outside working hours is a link the visitor can use at once (the text itself is unchanged). */
const MAIL = "receptie@imc.md";
const withMail = (text: string): ReactNode => {
  const parts = text.split(MAIL);
  if (parts.length === 1) return text;
  return parts.flatMap((part, index) =>
    index
      ? [
          <a key={index} className="mca-mail" href={`mailto:${MAIL}`}>
            {MAIL}
          </a>,
          part,
        ]
      : [part],
  );
};

export function AssistantPanel({ data, copy, context, onClose }: AssistantPanelProps) {
  const locale = data.locale;
  const router = useRouter();
  const transport = useMemo(() => localTransport(copy), [copy]);
  const ui = copy.ui;
  const lv = copy.live;
  const panel = useRef<HTMLElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLDivElement>(null);
  /** the visitor's message that the newest answer replies to: the thread scrolls to it, so the visitor sees their own words above the answer */
  const asked = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  // the panel exists in the browser only (it is mounted by a click), so the unsent text can be read at once
  const [text, setText] = useState(() => {
    try {
      return (window.sessionStorage.getItem(draftKey(data.locale)) ?? "").slice(0, 400);
    } catch {
      return "";
    }
  });
  /** the field's text as it is now (read by «new conversation» after it completes) */
  const textNow = useRef(text);
  useEffect(() => {
    textNow.current = text;
  }, [text]);

  /** the next choices folded away (true) or shown (false) by the visitor; null = no choice made yet */
  const [quickPref, setQuickPref] = useState<boolean | null>(null);
  const clockTime = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    return (at?: number) => (at ? format.format(at) : null);
  }, [locale]);
  const [state, setState] = useState<Thread>({ turns: [], answers: {} });
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  /** the live messenger's two steps: the contact form (A), then the conversation (B) — B once the contacts are given */
  const [contactDone, setContactDone] = useState(false);
  const [comment, setComment] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  /** the one scrolling area of the window (status, thread, contact step, notice) — the head and the composer stay fixed */
  const body = useRef<HTMLDivElement>(null);
  const fromThread = useRef(false);

  /* --- the live channel */
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [liveState, setLiveState] = useState<LiveState | null>(null);
  const [session, setSessionState] = useState<LiveSession | null>(null);
  const sessionRef = useRef<LiveSession | null>(null);
  const cursor = useRef(0);
  const activity = useRef(0);
  const [notice, setNotice] = useState<string | null>(null);
  /** the contact step before the first message: the three fields, kept in this window's memory only (never in any storage) */
  const [contact, setContact] = useState<ContactInput>({ name: "", phone: "", email: "" });
  const [contactShown, setContactShown] = useState(false);
  const contactNow = useRef(contact);
  useEffect(() => {
    contactNow.current = contact;
  }, [contact]);
  const contactFields = useRef<Partial<Record<ContactField, HTMLInputElement | null>>>({});
  /** the fields are checked before anything is sent: the errors show, the first field to fix gets the focus */
  const contactReady = (): boolean => {
    const check = checkContact(contactNow.current);
    if (check.ok) return true;
    setContactShown(true);
    setContactDone(false);
    const first = (["name", "phone", "email"] as const).find((field) => check.errors[field]);
    if (first) contactFields.current[first]?.focus();
    return false;
  };
  /** files that were not delivered for a passing reason, kept in memory only: the visitor sends them again with one action */
  const [unsent, setUnsent] = useState<Record<string, File>>({});
  const [eraseAsk, setEraseAsk] = useState(false);
  /** the erase being followed: its run (a newer one stops the older), its stop (the window closes) and its conversation */
  const eraseRun = useRef(0);
  const eraseStop = useRef<AbortController | null>(null);
  const eraseFor = useRef<string | null>(null);
  /** the conversation whose erase this window is following at this moment (null when no check runs) */
  const eraseLive = useRef<string | null>(null);
  /** IndexedDB cannot be used in this browser: the live chat is not offered on the page (the guided assistant, and a line on how to reach the managers) */
  // a browser without the IndexedDB API is known at once (the panel renders in the browser only); a failing open, when it is tried
  const [storeBroken, setStoreBroken] = useState(() => typeof window !== "undefined" && !hasIndexedDB());
  const liveOn = Boolean(status?.live) && !storeBroken;
  // a live chat is a conversation with a person, not a menu of the site: the scenarios wait folded until asked for
  const quickHidden = quickPref ?? liveOn;

  /** the conversation the thread belongs to while this window holds none yet (the restored thread's — stored-thread.ts) */
  const bound = useRef<string | null>(null);
  /** the opening greeting of this page, for a thread started again */
  const greeting = useRef<AssistantReply | null>(null);
  /** the conversation the server no longer has whose thread has already left the window (the store did not let it go yet) */
  const goneShown = useRef<string | null>(null);
  /**
   * The thread of a conversation this browser no longer holds leaves the window (P1-W): the opening greeting, the line saying
   * why, and — when a message is being sent into a new conversation at this moment — that message only. No visitor line of any
   * kind remains: the guided choices, the live lines, the unsent text and files; the contact fields too, unless that message
   * still needs them. The stored thread follows (the persistence effect below).
   */
  const dropThread = useCallback(
    (line: string | null, keep?: string) => {
      bound.current = sessionRef.current?.id ?? null;
      const start: AssistantTurn[] = greeting.current ? [{ from: "assistant", reply: greeting.current, at: clock(), opening: true }] : [];
      const said: AssistantTurn[] = line ? [{ from: "system", id: null, code: line }] : [];
      setState((thread) => ({ turns: [...start, ...said, ...(keep ? thread.turns.filter((turn) => turn.from === "visitor" && turn.live?.key === keep) : [])], answers: {} }));
      setText("");
      setUnsent({});
      if (!keep) {
        setContact({ name: "", phone: "", email: "" });
        setContactShown(false);
      }
      try {
        window.sessionStorage.removeItem(draftKey(locale));
      } catch {
        /* storage blocked */
      }
    },
    [locale],
  );
  /**
   * This window takes over the browser's record: its copy, its rendering, and — for another conversation — a fresh cursor. A
   * thread of the conversation it held before leaves the window (`drop`: the line said, a message being sent kept; the default
   * line «this conversation is no longer available»; false: the caller starts the thread again itself).
   */
  const sync = useCallback((fresh: LiveSession | null, drop?: { line: string | null; keep?: string } | false) => {
    const mine = sessionRef.current;
    const was = mine?.id ?? bound.current;
    sessionRef.current = fresh;
    if (was && was !== fresh?.id && drop !== false) dropThread(drop ? drop.line : "ended", drop?.keep);
    bound.current = fresh?.id ?? null;
    // only the «seen» mark moved (another tab read new messages): nothing to redraw, the poll goes on
    if (mine && fresh && mine.id === fresh.id && Boolean(mine.erasing) === Boolean(fresh.erasing)) return;
    setSessionState(fresh);
    if (mine?.id !== fresh?.id) {
      cursor.current = 0;
      setLiveState(null);
    }
  }, [dropThread]);
  /** the erase follower, reachable from the callbacks made before it is defined */
  const followLatest = useRef<(target: LiveSession) => Promise<void>>(async () => undefined);
  /**
   * The record as the browser's store gives it (another tab changed it, or a change was refused because the record is not what
   * this window thought — live-store.ts: every change is one transaction). A conversation this window is erasing is let go only
   * by a 200 this window receives itself (the server keeps the receipt): while the record no longer shows that erase the window
   * keeps it, and starts its own check if none runs.
   */
  const adopt = useCallback(
    (fresh: LiveSession | null, keep?: string) => {
      const mine = sessionRef.current;
      if (mine?.erasing && !(fresh && fresh.id === mine.id && fresh.erasing)) {
        if (eraseLive.current !== mine.id) {
          eraseFor.current = mine.id;
          void followLatest.current(mine);
        }
        return;
      }
      // a message being sent at this moment stays in the thread (it goes into the conversation the record holds now)
      sync(fresh, keep ? { line: "ended", keep } : undefined);
    },
    [sync],
  );
  /** this window's copy says the conversation is being erased: the form and every send wait (the store decides each change) */
  const erasingHeld = () => Boolean(sessionRef.current?.erasing);

  /** Server messages into the thread; the newest id is the cursor and the «seen» mark of the launcher's badge. */
  const absorb = useCallback((messages: LiveMessage[]) => {
    if (!messages.length) return;
    cursor.current = Math.max(cursor.current, ...messages.map((m) => m.id));
    const current = sessionRef.current;
    if (current && cursor.current > current.seen) {
      sessionRef.current = { ...current, seen: cursor.current };
      const id = current.id;
      const seen = cursor.current;
      // the mark has its own key and only moves forward: it never touches the record or an erase request
      void liveStore()
        .then((store) => store.markSeen(id, seen))
        .catch(() => undefined);
    }
    setState((thread) => ({ ...thread, turns: merge(thread.turns, messages) }));
  }, []);

  const pageInfo = useCallback(
    (): LivePage => ({ path: context.path, name: context.name ?? (document.title.split(/\s[|—–·]\s/)[0] || "").slice(0, 60), url: `${window.location.origin}${window.location.pathname}`, key: context.key }),
    [context.key, context.name, context.path],
  );

  /* --- the first reply, or the conversation of this visit continued on the page the visitor is on now */
  useEffect(() => {
    let cancelled = false;
    const begin = async () => {
      // the stored threads of conversations this browser no longer holds leave first (P1-W): the record is read only when a
      // stored thread belongs to a conversation, bounded — a store that does not answer in time decides nothing
      await dropGoneThreads();
      if (cancelled) return;
      const stored = readThread(locale);
      bound.current = stored?.conv ?? null;
      const reply = await transport.reply({ type: "open" }, context, stored?.answers ?? {}, data);
      greeting.current = stored && Object.keys(stored.answers).length ? await transport.reply({ type: "open" }, context, {}, data) : reply;
      if (cancelled) return;
      // a message that was still being sent when the page changed is settled by the server's history below
      const kept = (stored?.turns ?? []).map((turn) => (turn.from === "visitor" && turn.live?.state === "sending" ? { ...turn, live: { ...turn.live, state: "failed" as const } } : turn));
      if (stored && stored.path === context.path) setState({ turns: kept, answers: stored.answers });
      else if (stored) setState({ turns: [...kept, { from: "assistant" as const, reply, at: clock(), opening: true }].slice(-MAX_TURNS), answers: stored.answers });
      else {
        const preferred = (navigator.languages?.[0] ?? navigator.language ?? "").slice(0, 2).toLowerCase() as SiteLocale;
        const other = locales.includes(preferred) && preferred !== locale ? preferred : null;
        const first: AssistantReply = other ? { ...reply, actions: [...(reply.actions ?? []), { kind: "route", label: continueIn[other], path: context.path, locale: other }] } : reply;
        setState({ turns: [{ from: "assistant", reply: first, at: clock(), opening: true }], answers: {} });
      }
      setReady(true);
    };
    void begin();
    return () => {
      cancelled = true;
    };
    // the conversation is rebuilt only when the panel opens (the panel unmounts on close and on a route change)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      // live turns are written only once the browser's database is known open (a live chat exists only with it)
      const turns = storeIsOpen() ? state.turns : state.turns.filter((turn) => !liveTurn(turn));
      // the conversation the thread belongs to: every tab drops the thread once the browser no longer holds it (stored-thread.ts)
      const conv = sessionRef.current?.id ?? bound.current;
      window.sessionStorage.setItem(threadKey(locale), JSON.stringify({ path: context.path, turns, answers: state.answers, conv } satisfies StoredThread));
    } catch {
      /* storage blocked: the conversation simply does not survive a navigation */
    }
  }, [ready, state, locale, context.path]);

  /* --- the unsent text survives a minimised window; the field is as tall as its text */
  useEffect(() => {
    try {
      if (text) window.sessionStorage.setItem(draftKey(locale), text);
      else window.sessionStorage.removeItem(draftKey(locale));
    } catch {
      /* storage blocked: the text lives while the window is open */
    }
    const box = field.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, FIELD_MAX)}px`;
    box.style.overflowY = box.scrollHeight > FIELD_MAX ? "auto" : "hidden";
  }, [text, locale]);

  /** is there a conversation to come back to: something the visitor said here, or a talk with the managers on the server */
  const conversing = () => state.turns.some((turn) => turn.from === "visitor" || turn.from === "manager") || sessionRef.current !== null;
  /** «minimise» keeps the conversation AND the unsent text; the launcher then offers to continue */
  const minimise = (refocus = true) => onClose(refocus, conversing() || text.trim().length > 0);
  /** «close» hides the window and never ends the conversation (OWNER decision, 2026-11-25): only the unsent text goes */
  const shut = () => {
    try {
      window.sessionStorage.removeItem(draftKey(locale));
    } catch {
      /* storage blocked */
    }
    onClose(true, conversing());
  };
  /** «new conversation» asks first (OWNER decision, 2026-11-25) */
  const [confirmNew, setConfirmNew] = useState(false);
  const confirmYes = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirmNew) confirmYes.current?.focus({ preventScroll: true });
  }, [confirmNew]);
  /** Escape always reaches the newest state (the key listener is attached once): it cancels the question, else minimises */
  const onEscape = useRef<() => void>(() => undefined);
  useEffect(() => {
    onEscape.current = () => (confirmNew ? setConfirmNew(false) : minimise());
  });

  /* --- live: is the managers' group connected; the conversation of this browser, if it has one */
  useEffect(() => {
    if (!liveConfigured || !ready) return;
    let cancelled = false;
    let timer = 0;
    let tries = 0;
    const load = () =>
      liveStatus()
        .then((value) => {
          if (cancelled) return;
          setStatus(value);
          if (!value.live) return;
          void peekSession().then(
            (saved) => {
              if (cancelled) return;
              // the restored thread belongs to a conversation the browser no longer holds: it leaves the window (P1-W)
              if (!saved) return void (bound.current && sync(null));
              sync(saved);
              activity.current = clock();
            },
            (error: unknown) => {
              if (!cancelled && error instanceof StoreUnavailable) setStoreBroken(true);
            },
          );
        })
        .catch(() => {
          // the server is unreachable: the assistant stays the guided one and says nothing about a live chat — and asks
          // again, rarely, so that the window becomes the live chat (with its conversation) when the server is back
          if (cancelled || tries >= 30) return;
          tries += 1;
          timer = window.setTimeout(load, 20_000);
        });
    void load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready, sync]);

  const ended = useCallback(
    (id: string) => {
      if (sessionRef.current?.id !== id) return;
      // one bounded transaction — refused while an erase is recorded or the record holds another conversation; a store that
      // does not answer decides nothing (the next poll tries again)
      void withStore((store, signal) => store.forget(id, signal)).then(
        (result) => {
          if (sessionRef.current?.id !== id) return;
          if (!result.ok) return void adopt(result.value);
          // the server no longer has the conversation (its term, an administrator's erase, a cleanup): its thread leaves the
          // window with the line «no longer available» — unless it already left at the final 401 / 410 (gone.ts: not twice) — and
          // every other tab follows the change of the record (P1-W)
          sync(null, goneShown.current === id ? false : undefined);
        },
        () => {
          // the store did not answer: the record is let go at the next poll — the texts leave the window now, once
          if (sessionRef.current?.id !== id || goneShown.current === id) return;
          goneShown.current = id;
          dropThread("ended");
        },
      );
    },
    [adopt, dropThread, sync],
  );

  /* --- live: what arrived since the last look — quick while the talk is active, slower when it rests, never in a hidden tab */
  useEffect(() => {
    // a conversation being erased is not read any more (the server answers 410): its erase is followed instead (below)
    if (!session || session.erasing) return;
    let timer = 0;
    let stopped = false;
    // How often an open window asks for news: at once while the talk is alive, rarely once it has been quiet for long —
    // a tab left open for a day must not use up the server's daily allowance (free plan: 100 000 requests a day).
    // Opening the window, writing and an employee's answer all count as the talk being alive.
    let asked = 0;
    // the request in flight is aborted when the poll stops (an erase began: the session changed; the window closed)
    const quit = new AbortController();
    activity.current = clock();
    const every = () => {
      const quiet = clock() - activity.current;
      return quiet < 120_000 ? 1500 : quiet < 600_000 ? 4000 : quiet < 1_800_000 ? 15_000 : 60_000;
    };
    const tick = async () => {
      if (stopped) return;
      const current = sessionRef.current;
      if (current && !document.hidden && clock() - asked >= every() - 50) {
        asked = clock();
        try {
          const result = await fetchEvents(current, cursor.current, quit.signal);
          if (stopped) return;
          absorb(result.messages);
          setLiveState(result.state);
          if (result.messages.some((m) => m.from === "manager")) activity.current = clock();
          const unsettled = new Map(result.unsettled.map((item) => [item.id, item.delivery]));
          setState((thread) => {
            let changed = false;
            const turns = thread.turns.map((turn) => {
              if (turn.from !== "visitor" || !turn.live || turn.live.id === null || turn.live.state === "sending") return turn;
              const now = unsettled.get(turn.live.id);
              const next: LiveTurnState = now ? (now === "pending" ? "pending" : "failed") : turn.live.state === "pending" ? "sent" : turn.live.state;
              if (next === turn.live.state) return turn;
              changed = true;
              return { ...turn, live: { ...turn.live, state: next } };
            });
            return changed ? { ...thread, turns } : thread;
          });
        } catch (error) {
          // a late answer acts only while the poll runs and for the conversation it asked about
          if (stopped || sessionRef.current?.id !== current.id) return;
          if (error instanceof LiveError && (error.status === 401 || error.status === 410)) {
            // a FINAL 401 / 410 (Codex P1-05): the tab's texts go at once, synchronously, BEFORE any read of the browser's store; the
            // record is read afterwards, in the background, only to take another tab's erase over or to let the record go (gone.ts)
            const id = current.id;
            onFinalGone({
              id,
              erasingHere: () => Boolean(sessionRef.current?.erasing),
              alive: () => !stopped && sessionRef.current?.id === id,
              drop: () => {
                if (goneShown.current === id) return;
                goneShown.current = id;
                dropThread("ended");
              },
              read: () => readWithin(),
              takeOver: (record) => {
                // the erase race: another tab erases this conversation — its lines follow here (the «no longer available» line goes)
                setState((thread) => ({ ...thread, turns: thread.turns.filter((turn) => !(turn.from === "system" && turn.id === null && turn.code === "ended")) }));
                if (!sessionRef.current?.erasing) sync(record);
              },
              end: () => ended(id),
            });
          } else {
            // any other failure: the record is read only to resolve the erase race — it says the conversation is being erased
            // (another tab asked; its event not heard here yet): the window takes it over, the poll stops, the erase is followed here
            const now = await readWithin().catch(() => undefined);
            if (stopped || sessionRef.current?.id !== current.id) return;
            if (now !== undefined && (sessionRef.current?.erasing || now?.erasing)) {
              if (now?.erasing && !sessionRef.current?.erasing) sync(now);
              return;
            }
          }
        }
      }
      timer = window.setTimeout(tick, Math.min(every(), 1500));
    };
    void tick();
    const wake = () => {
      if (!document.hidden) {
        window.clearTimeout(timer);
        asked = 0;
        void tick();
      }
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      stopped = true;
      quit.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [session, absorb, ended, sync, dropThread]);

  /* --- phone sheet: a modal — the page behind does not scroll */
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639.98px)");
    const apply = () => setSheet(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    document.documentElement.classList.add("mca-lock");
    const vv = window.visualViewport;
    const box = panel.current;
    const fit = () => {
      if (!vv || !box) return;
      box.style.setProperty("--mca-vvh", `${Math.round(vv.height)}px`);
      box.style.setProperty("--mca-vvt", `${Math.round(vv.offsetTop)}px`);
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    // a modal: the rest of the page is inert while the sheet covers it (the header, the content, the footer — never the assistant)
    const root = panel.current?.closest(".mca") ?? null;
    const others = root?.parentElement ? Array.from(root.parentElement.children).filter((node): node is HTMLElement => node instanceof HTMLElement && node !== root && !node.hasAttribute("inert")) : [];
    others.forEach((node) => node.setAttribute("inert", ""));
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      box?.style.removeProperty("--mca-vvh");
      box?.style.removeProperty("--mca-vvt");
      document.documentElement.classList.remove("mca-lock");
      others.forEach((node) => node.removeAttribute("inert"));
    };
  }, [sheet]);

  /* --- focus: into the panel on opening; Escape closes; Tab moves among the panel's own controls */
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const box = panel.current;
      if (!box) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        // Escape folds the window away: nothing typed is lost
        onEscape.current();
        return;
      }
      const active = document.activeElement;
      if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || !(active instanceof Node) || !box.contains(active)) return;
      // The panel moves Tab itself: its actions are links, and Safari's Tab skips links by default — a keyboard user would
      // never reach «open the letter» or «call». On a phone the sheet is a modal and Tab wraps; beside the page it leaves
      // the panel at either end, as in any other part of the page.
      const items = Array.from(box.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type=file])")).filter((node) => node.offsetParent !== null);
      if (!items.length) return;
      const index = items.indexOf(active as HTMLElement);
      let next: number;
      if (index !== -1) next = index + (event.shiftKey ? -1 : 1);
      else {
        // the focus is on the panel or on an answer: the first control after it (or the last one before it)
        const after = items.findIndex((node) => Boolean(active.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) && !active.contains(node));
        const inside = items.findIndex((node) => active.contains(node));
        const forward = inside !== -1 ? inside : after === -1 ? items.length : after;
        next = event.shiftKey ? forward - 1 : forward;
      }
      if (next < 0 || next >= items.length) {
        if (!sheet) return;
        next = next < 0 ? items.length - 1 : 0;
      }
      event.preventDefault();
      items[next].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  /* --- a new turn: bring its beginning into view; a choice made in the thread moves the focus to the answer */
  const count = state.turns.length;
  useEffect(() => {
    const box = body.current;
    const node = last.current;
    if (!box || !node) return;
    const target = asked.current ?? node;
    box.scrollTop = Math.max(0, box.scrollTop + target.getBoundingClientRect().top - box.getBoundingClientRect().top - 12);
    if (fromThread.current) node.focus({ preventScroll: true });
    fromThread.current = false;
  }, [count]);

  const ask = useCallback(
    async (request: AssistantRequest, said: string | null, set?: Record<string, string>) => {
      const answers = set ? { ...state.answers, ...set } : state.answers;
      const reply = await transport.reply(request, context, answers, data);
      // with the managers connected, «a manager» means: write here
      const toManager: AssistantReply = liveOn && request.type === "chip" && request.node === "manager" ? { ...reply, text: lv.managerReply } : reply;
      // the typed message itself has gone to the managers: no «open an e-mail with this message» beside its ready answer
      const shown: AssistantReply = liveOn && request.type === "text" ? { ...toManager, actions: toManager.actions?.filter((action) => !(action.kind === "mail" && action.label === copy.actions.sendText)) } : toManager;
      const at = clock();
      setState((current) => ({ turns: [...current.turns, ...(said === null ? [] : [{ from: "visitor" as const, text: said, at }]), { from: "assistant" as const, reply: shown, at }].slice(-MAX_TURNS), answers }));
    },
    [context, copy.actions.sendText, data, liveOn, lv.managerReply, state.answers, transport],
  );

  const choose = (chip: AssistantChip) => {
    fromThread.current = true;
    track("assistant_chip", { node: chip.node });
    void ask({ type: "chip", node: chip.node }, chip.label, chip.set);
  };

  /* --- live: sending */
  const mark = (key: string, patch: Partial<NonNullable<Extract<AssistantTurn, { from: "visitor" }>["live"]>>) =>
    setState((current) => ({ ...current, turns: current.turns.map((turn) => (turn.from === "visitor" && turn.live?.key === key ? { ...turn, live: { ...turn.live, ...patch } } : turn)) }));

  /**
   * The conversation to write into: the one the window knows, else the one this browser holds on the device — a window
   * opened while the server was unreachable has not loaded it yet, and a new conversation (a new topic) must never be
   * opened beside an existing one.
   */
  const held = async (keep: string): Promise<LiveSession | null> => {
    const now = await readWithin();
    if (now?.id !== sessionRef.current?.id || Boolean(now?.erasing) !== Boolean(sessionRef.current?.erasing)) adopt(now, keep);
    return now;
  };

  const problem = (error: unknown) => {
    const code = error instanceof LiveError ? error.code : "server";
    const wait = error instanceof LiveError && error.retryAfter ? ` ${lv.retryIn.replace("{n}", String(Math.max(1, Math.ceil(error.retryAfter / 60))))}` : "";
    setNotice(`${lv.errors[code] ?? lv.errors.server}${wait}`);
    // No answer at all (no network, the server down, or this site switched off on the server — a refused origin reaches the
    // browser as a network failure): is the chat itself still there? If the status does not answer either, the honest line
    // is «the chat with a manager is unavailable now — call or write an e-mail», not «check the internet and repeat».
    if (error instanceof LiveError && (error.status === 0 || error.code === "origin")) {
      const gone = () => setNotice(lv.errors.not_connected);
      // a probe of its own: the status the window already has is not thrown away by a failed answer
      fetch(`${LIVE_ENDPOINT}/v1/status`, { credentials: "omit" })
        .then((response) => (response.ok ? (response.json() as Promise<{ live?: boolean }>) : Promise.reject(new Error("status"))))
        .then((value) => {
          if (!value.live) gone();
        }, gone);
    }
  };

  /** The guided choices made before the first message travel with it: the manager sees what the visitor was looking for. */
  const trail = () =>
    state.turns
      .filter((turn): turn is Extract<AssistantTurn, { from: "visitor" }> => turn.from === "visitor" && !turn.live)
      .map((turn) => turn.text)
      .slice(-12);

  /**
   * The conversation the server has just opened, kept in the browser's store (bounded; a write not made in time never commits).
   * Refused, or not in time: it is erased again at once — never held anywhere else.
   */
  const persist = async (store: LiveStore, created: { id: string; token: string }) => {
    try {
      return { kept: await within((signal) => store.open({ id: created.id, token: created.token }, signal)), refused: false };
    } catch {
      void discard(created);
      return { kept: { kept: false, value: null as LiveSession | null }, refused: true };
    }
  };
  /** a conversation the server opened but the browser's store did not keep: erased again at once */
  const discard = async (created: { id: string; token: string }) => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        // 200 erased · 202 begun (the server completes it by itself)
        await eraseConversation({ id: created.id, token: created.token, seen: 0 });
        return;
      } catch (error) {
        if (error instanceof LiveError && (error.status === 401 || error.status === 410)) return;
        await pause(3_000);
      }
    }
  };
  /** the store did not answer in time, or refused the write: the chat is unavailable for this action — the visitor tries again */
  const unavailable = () => setNotice(lv.errors.store_unavailable ?? lv.errors.server);
  /** a store error of an action: IndexedDB cannot be used here (no live chat on this page), or «try again» */
  const storeTrouble = (error: unknown) => {
    if (error instanceof StoreUnavailable) setStoreBroken(true);
    else unavailable();
  };
  const storeError = (error: unknown) => error instanceof StoreUnavailable || error instanceof StoreTimeout;

  const deliver = async (said: string, key: string, retried = false): Promise<void> => {
    setNotice(null);
    activity.current = clock();
    // the form is closed while an erase runs; a send that slipped through is not made
    if (erasingHeld()) return void mark(key, { state: "failed" });
    let current: LiveSession | null = null;
    try {
      current = await held(key);
      if (!current) {
        // the visitor's contact data (checked again by the server)
        const who = checkContact(contactNow.current);
        if (!who.ok) {
          setContactShown(true);
          setContactDone(false);
          return void mark(key, { state: "failed" });
        }
        // what opening needs first, before the lock: the server's status and a challenge when it asks (a visitor may take a while)
        const challenge = await openChallenge();
        // the first message opens the conversation — one tab at a time: the lock (waited for at most 4 s) is held across the
        // request (its own 20 s deadline); inside it the store is read again (bounded) and a conversation another tab has just
        // opened is written into instead of opening a second one
        const opened = await withLiveLock(async () => {
          const store = await bounded(liveStore());
          const again = await within((signal) => store.read(signal));
          if (again) return { kind: "reuse" as const, now: again };
          // sent again after the server let the earlier conversation go: its guided choices left with its thread
          const created = await openConversation({ locale, page: pageInfo(), scenario: retried ? [] : trail(), text: said, clientId: key, ...who.value }, challenge);
          return { kind: "opened" as const, created, ...(await persist(store, created)) };
        });
        if (opened.kind === "opened" && opened.refused) {
          unavailable();
          return void mark(key, { state: "failed" });
        }
        if (opened.kind === "reuse") {
          adopt(opened.now);
          current = opened.now;
        } else {
          // the browser already held a conversation (opened elsewhere in the same instant, without Web Locks): the new one is kept
          // to be erased with the next erase, and the message is not in the conversation the window shows
          if (!opened.kept.kept) {
            adopt(opened.kept.value);
            return void mark(key, { state: "failed" });
          }
          sync(opened.kept.value, { line: null, keep: key });
          setLiveState(opened.created.state);
          absorb(opened.created.messages);
          // said once, when the conversation starts: who has the message and where the answer will appear
          setState((thread) => ({ ...thread, turns: [...thread.turns, { from: "system" as const, id: null, code: "sent" }] }));
          // the conversation the server registered — its one-way mark only (the analytics counts a registration once)
          track("assistant_live_open", { context: context.key, reg: registrationKey(opened.created.id) });
          return;
        }
      }
      // never into a conversation being erased
      if (current.erasing) return void mark(key, { state: "failed" });
      const sent = current;
      const result = await sendText(sent, { text: said, clientId: key, page: pageInfo() });
      // the window let that conversation go meanwhile (its thread has left): nothing of it comes back
      if (sessionRef.current?.id === sent.id) absorb([result.message]);
    } catch (error) {
      if (storeError(error)) {
        storeTrouble(error);
        return void mark(key, { state: "failed" });
      }
      // the conversation is gone on the server (erased, or past its term): its thread leaves the window and the message starts a
      // new one — never while this browser's conversation is being erased (the guard refuses), and only if the window still
      // holds the one it wrote to
      if (error instanceof LiveError && (error.status === 401 || error.status === 410) && !retried && !erasingHeld()) {
        const gone = current?.id ?? null;
        const result = await withStore((store, signal) => store.forget(gone, signal)).catch(() => null);
        if (result?.ok) {
          sync(null, { line: "ended", keep: key });
          return deliver(said, key, true);
        }
        if (result) adopt(result.value);
        // the store did not answer: the record is let go later — the texts leave the window now, the message stays to retry
        else if (gone && goneShown.current !== gone) {
          goneShown.current = gone;
          dropThread("ended", key);
        }
      }
      mark(key, { state: "failed" });
      // a refused contact field is the form's matter, not a failed delivery
      if (!(error instanceof LiveError && ["name_required", "phone_invalid", "email_invalid"].includes(error.code))) track("assistant_live_error", { code: error instanceof LiveError ? error.code : "offline" });
      if (error instanceof LiveError && ["name_required", "phone_invalid", "email_invalid"].includes(error.code)) {
        setContactShown(true);
        setContactDone(false);
      }
      problem(error);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (liveOn && erasingHeld()) return;
    const said = text.trim().slice(0, liveOn ? (status?.maxText ?? 2000) : 400);
    if (!said) return;
    // the first message of a live conversation needs the visitor's name, telephone and e-mail
    if (liveOn && !sessionRef.current && !contactReady()) return;
    const intent = intentOf(said, data, copy);
    // the topic only — the visitor's words are never logged
    track("assistant_text", { intent, live: liveOn });
    setText("");
    if (!liveOn) {
      void ask({ type: "text", text: said }, said);
      return;
    }
    sendLive(said);
  };

  /** a message of the live conversation: shown at once as «sending», confirmed only by the server's answer (deliver) */
  const sendLive = (said: string) => {
    const key = newClientId();
    setState((current) => ({ ...current, turns: [...current.turns, { from: "visitor" as const, text: said, at: clock(), live: { key, id: null, state: "sending" as const, channel: "site" as const } }].slice(-MAX_TURNS) }));
    void deliver(said, key);
  };

  /** A · «Начать общение»: the contacts checked; an optional comment becomes the first message (it opens the conversation on the
   *  server); without one nothing is created yet — the first message written in B opens it, with these contacts */
  const startChat = (event: FormEvent) => {
    event.preventDefault();
    if (!contactReady()) return;
    setContactDone(true);
    const said = comment.trim().slice(0, status?.maxText ?? 2000);
    setComment("");
    if (said) sendLive(said);
  };

  const attach = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !liveOn) return;
    if (!sessionRef.current && !contactReady()) return;
    setNotice(null);
    if (file.size > (status?.maxFile ?? 10 * 1024 * 1024)) return void setNotice(lv.errors.file_too_large);
    const key = newClientId();
    const image = IMAGE_TYPES.includes(file.type);
    setState((current) => ({ ...current, turns: [...current.turns, { from: "visitor" as const, text: "", live: { key, id: null, state: "sending" as const, channel: "site" as const, file: { id: null, name: file.name, mime: file.type, size: file.size, image } } }].slice(-MAX_TURNS) }));
    await pushFile(file, key);
  };

  /** Sends a file of the thread (the first time, or again after a passing failure). */
  const pushFile = async (file: File, key: string) => {
    setNotice(null);
    activity.current = clock();
    if (erasingHeld()) return void mark(key, { state: "failed" });
    try {
      let current = await held(key);
      if (!current) {
        const who = checkContact(contactNow.current);
        if (!who.ok) {
          setContactShown(true);
          setContactDone(false);
          setUnsent((files) => ({ ...files, [key]: file }));
          return void mark(key, { state: "failed" });
        }
        // a file opens the conversation like a message does (its name is the first line) — one tab at a time, as above
        const challenge = await openChallenge();
        const opened = await withLiveLock(async () => {
          const store = await bounded(liveStore());
          const again = await within((signal) => store.read(signal));
          if (again) return { kind: "reuse" as const, now: again };
          const created = await openConversation({ locale, page: pageInfo(), scenario: trail(), text: `📎 ${file.name}`.slice(0, 200), clientId: `${key}-t`, ...who.value }, challenge);
          return { kind: "opened" as const, created, ...(await persist(store, created)) };
        });
        if (opened.kind === "opened" && opened.refused) {
          unavailable();
          setUnsent((files) => ({ ...files, [key]: file }));
          return void mark(key, { state: "failed" });
        }
        if (opened.kind === "reuse") {
          adopt(opened.now);
          current = opened.now;
        } else {
          if (!opened.kept.kept || !opened.kept.value) {
            adopt(opened.kept.value);
            return void mark(key, { state: "failed" });
          }
          current = opened.kept.value;
          sync(current, { line: null, keep: key });
          setLiveState(opened.created.state);
          absorb(opened.created.messages);
          // a conversation the server registered with a file as its first message is an enquiry as well (its one-way mark only)
          track("assistant_live_open", { context: context.key, reg: registrationKey(opened.created.id) });
        }
      }
      if (current.erasing) return void mark(key, { state: "failed" });
      const sent = current;
      const result = await sendFile(sent, file, key);
      // the window let that conversation go meanwhile (its thread has left): nothing of it comes back
      if (sessionRef.current?.id === sent.id) absorb([result.message]);
      setUnsent((held) => {
        if (!(key in held)) return held;
        const next = { ...held };
        delete next[key];
        return next;
      });
      track("assistant_live_file", { image: IMAGE_TYPES.includes(file.type) });
    } catch (error) {
      mark(key, { state: "failed" });
      if (storeError(error)) {
        storeTrouble(error);
        setUnsent((files) => ({ ...files, [key]: file }));
        return;
      }
      // no network, or Telegram did not take the file for a moment: it can be sent again; a refused type or size cannot
      const passing = error instanceof LiveError && (error.status === 0 || error.status >= 500);
      setUnsent((held) => {
        const next = { ...held };
        if (passing) next[key] = file;
        else delete next[key];
        return next;
      });
      problem(error);
    }
  };

  const toTelegram = async () => {
    const current = sessionRef.current;
    if (!current) return;
    // opened at once (a browser blocks a window opened after waiting), then pointed at the one-time link
    const tab = window.open("about:blank", "_blank");
    try {
      const { url } = await telegramLink(current);
      if (tab) tab.location.href = url;
      else window.location.href = url;
      track("assistant_live_telegram");
    } catch (error) {
      tab?.close();
      problem(error);
    }
  };

  /**
   * The visitor erases the conversation — the window says only what the server confirmed (Codex acceptance of RC3 and of the
   * integration 9e20ae9e):
   *   the request is recorded in the browser's store (live-store.ts: added once, in a transaction; removed only after its 200)
   *   — the window may be closed or the page left meanwhile: when the chat opens again the check resumes (the server keeps an
   *   erasure receipt for 24 hours). A browser that keeps no site data at all is told, before the first DELETE, to wait with
   *   the window open (once the server answered 202 it completes the erase by itself);
   *   202 → «erasing…», the same DELETE repeated every 3 s (each request bounded, stopped when the window closes);
   *   200 → only now the conversation leaves this browser — the session, the thread's live turns, the draft and the files not
   *         sent — and the line says so, with the state of the copy in the managers' Telegram group;
   *   401 / 410 at once → the server does not know this conversation: the erase is NOT confirmed and nothing local is removed —
   *         the conversation keeps its marker (it is not read meanwhile, so nothing can end it without a 200), and the check is
   *         tried again when the chat opens again;
   *   no answer (offline, 5xx, a request that ran out of time) → «not confirmed yet», the request stays remembered.
   * Never «erased» without a 200 saying so, and no promised duration.
   */
  const erase = () => {
    setEraseAsk(false);
    // the conversation the visitor sees, taken now: an erase asked for is recorded even if another tab let it go meanwhile
    const target = sessionRef.current;
    if (!target || target.erasing) return;
    // added once, in one transaction — the lock, the open and the transaction within 4 s: an erase already recorded (another
    // tab's) is returned instead — followed here, never replaced. Not in time, or refused: nothing is sent — «try again» (a
    // request that still commits late is write-once: the next action reads it and follows it)
    void withStore((store, signal) => store.markErase(target, clock(), signal)).then((result) => sync(result.value), storeTrouble);
  };

  /** one line for the erase, replaced as its state changes */
  const eraseLine = (code: string) =>
    setState((thread) => ({ ...thread, turns: [...thread.turns.filter((turn) => !(turn.from === "system" && ERASE_LINES.includes(turn.code))), { from: "system" as const, id: null, code }] }));

  /**
   * Confirmed by the server: everything of this conversation leaves this browser — inside the lock. "own": the window let it go;
   * "adopted": the record holds a newer conversation another tab opened (never removed) and the window takes it over; false:
   * this window had moved on to another conversation, nothing is touched.
   */
  const finishErase = (target: LiveSession): Promise<"own" | "adopted" | false> => {
    if (sessionRef.current && sessionRef.current.id !== target.id) return Promise.resolve(false as const);
    // one bounded transaction: the erase request, the record and the mark of THIS conversation leave; a newer conversation
    // another tab opened stays (the window takes it over), and so does anything that is not this conversation's
    return withStore((store, signal) => store.finish(target.id, signal)).then(
      (left) => {
        if (sessionRef.current && sessionRef.current.id !== target.id) return false as const;
        sync(left, { line: null });
        clearErased();
        return left ? ("adopted" as const) : ("own" as const);
      },
      () => {
        // the store failed: the server has confirmed the erase, so this window lets the conversation go all the same — and the
        // local record is closed on the next open of the database (no request to the server is needed)
        rememberErased(target.id);
        if (sessionRef.current && sessionRef.current.id !== target.id) return false as const;
        sync(null, { line: null });
        clearErased();
        return "own" as const;
      },
    );
  };
  /** conversations the browser opened but does not hold (two tabs at once, without Web Locks) are erased with the visitor's erase */
  const eraseOrphans = async () => {
    try {
      const store = await liveStore();
      for (const orphan of await store.orphans()) {
        try {
          // 200 erased · 202 begun (the server completes it by itself): nothing more to do from here
          await eraseConversation({ id: orphan.id, token: orphan.token, seen: 0 });
          await store.dropOrphan(orphan.id);
        } catch (error) {
          // unknown or gone on the server: nothing to erase; no answer: it waits for the next erase
          if (error instanceof LiveError && (error.status === 401 || error.status === 410)) await store.dropOrphan(orphan.id);
        }
      }
    } catch {
      /* the store is unavailable: the orphans wait for the next erase */
    }
  };
  /**
   * What the window shows of an erased conversation leaves it (P1-W): the thread starts again from the opening greeting — no
   * visitor line of any kind (the guided choices sent with the conversation, the live lines), the cursor, the draft, the files
   * not sent, the contact fields; the «erased» line follows. The other tabs drop their stored copies (stored-thread.ts).
   */
  const clearErased = () => {
    setLiveState(null);
    cursor.current = 0;
    dropThread(null);
  };

  const followErase = async (target: LiveSession) => {
    const run = (eraseRun.current += 1);
    eraseStop.current?.abort();
    const stop = new AbortController();
    eraseStop.current = stop;
    eraseLive.current = target.id;
    try {
      await followEraseRun(target, run, stop);
    } finally {
      if (eraseRun.current === run) eraseLive.current = null;
    }
  };

  const followEraseRun = async (target: LiveSession, run: number, stop: AbortController) => {
    let finished = false;
    // an erase speaks only in its own thread: while its conversation is the window's, or once it has left this browser — never
    // after a newer conversation was opened (the following then stops without a word)
    const ours = () => {
      const current = sessionRef.current;
      return current ? current.id === target.id : finished;
    };
    const alive = () => eraseRun.current === run && !stop.signal.aborted && ours();
    const say = (code: string) => {
      if (alive()) eraseLine(code);
    };
    const started = Date.now();
    let first = true;
    let answer: EraseAnswer;
    for (;;) {
      try {
        answer = await eraseConversation(target, stop.signal);
      } catch (error) {
        if (!alive()) return;
        // the server does not know this conversation: NOT confirmed — and nothing is cleared without a 200 (the marker stays)
        if (first && error instanceof LiveError && (error.status === 401 || error.status === 410)) return void say("eraseUnconfirmed");
        // no answer, or a refusal while following: stopped here, honestly; the request stays remembered for the next opening
        return void say("eraseInterrupted");
      }
      if (!alive()) return;
      if (answer.deleted) break;
      if (first) say("erasing");
      first = false;
      if (Date.now() - started > ERASE_FOLLOW_MS) return void say("erasingSlow");
      await pause(3_000);
      if (!alive()) return;
    }
    const done = await finishErase(target);
    if (!done) return;
    finished = true;
    void eraseOrphans();
    // the copy in the managers' Telegram group is removed by its own job on the server — followed for a while, never forever
    let copy = answer.telegramCopy;
    if (done === "adopted") {
      // the record holds a newer conversation another tab opened: this thread says once that the erase happened, then goes on
      if (eraseRun.current === run && !stop.signal.aborted) eraseLine(copy === "pending" ? "erasedCopyPending" : copy === "done" ? "erasedCopyDone" : "erased");
      return;
    }
    if (copy === "pending") say("erasedCopyPending");
    while (copy === "pending" && Date.now() - started < ERASE_FOLLOW_MS) {
      await pause(5_000);
      if (!alive()) return;
      try {
        const next = await eraseConversation(target, stop.signal);
        if (!alive()) return;
        if (next.deleted) copy = next.telegramCopy;
      } catch {
        break;
      }
    }
    if (copy !== "pending") say(copy === "done" ? "erasedCopyDone" : "erased");
  };

  // an erase remembered with the conversation is followed — at once after the visitor asked, and when the chat opens again
  useEffect(() => {
    if (!session?.erasing || eraseFor.current === session.id) return;
    eraseFor.current = session.id;
    void followErase(session);
    // followErase reads the newest state through refs; it is started once per conversation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);
  /*
   * Another tab changed the browser's record (live-store.ts announces every change: BroadcastChannel, or the fallback's `storage`
   * events). This window reads it again and takes it over: a
   * marker set elsewhere closes the form, the attachments and «new conversation» here and stops this window's poll (its request
   * in flight is aborted) — and this window follows the erase too. A conversation this window is erasing is let go only by a 200
   * this window receives itself (the server keeps the receipt): when its record is gone, or holds something else, the window
   * keeps it, and starts its own check if none runs.
   */
  useEffect(() => {
    followLatest.current = followErase;
  });
  useEffect(
    () =>
      onLiveChange(() => {
        void peekSession().then(adopt, () => undefined);
      }),
    [adopt],
  );
  // the window closes or the page changes: the requests in flight are stopped (the request itself stays remembered)
  useEffect(
    () => () => {
      eraseStop.current?.abort();
      // a later mount (and React's development re-mount) follows the remembered erase again
      eraseFor.current = null;
    },
    [],
  );

  /**
   * A new conversation — only after the visitor confirmed it. The window is cleared; a talk with the managers is not erased
   * (it stays with them, in its topic) but this browser lets it go, so the next message opens a new conversation. Reopening
   * the window, a reload or another page never do this: they continue the conversation the browser holds.
   */
  const restart = async () => {
    setConfirmNew(false);
    // what the field holds when the visitor confirms: only this is cleared — text typed while the action completes stays
    const typed = textNow.current;
    // the conversation the visitor saw when asking; the one being erased stays until the server confirms it
    const expect = sessionRef.current?.id ?? null;
    if (erasingHeld()) return;
    const reply = await transport.reply({ type: "open" }, context, {}, data);
    // one bounded transaction (the lock, the open and the transaction within 4 s): refused when the record changed meanwhile
    // (an erase was recorded, another tab opened or let go a conversation) — nothing is cleared then, and the window takes the
    // record over; a store that does not answer: «try again»
    let result: { ok: boolean; value: LiveSession | null };
    try {
      result = expect === null && !hasEvidence() ? { ok: true, value: null } : await withStore((store, signal) => store.forget(expect, signal));
    } catch (error) {
      return void storeTrouble(error);
    }
    if (!result.ok) return void adopt(result.value);
    // the thread is started again right here (the text typed meanwhile stays)
    sync(null, false);
    greeting.current = reply;
    if (expect) track("assistant_live_new");
    const untouched = textNow.current === typed;
    try {
      window.sessionStorage.removeItem(threadKey(locale));
      if (untouched) window.sessionStorage.removeItem(draftKey(locale));
    } catch {
      /* storage blocked */
    }
    fromThread.current = true;
    setLiveState(null);
    setNotice(null);
    cursor.current = 0;
    setQuickPref(null);
    if (untouched) setText("");
    setState({ turns: [{ from: "assistant", reply, at: clock(), opening: true }], answers: {} });
  };
  /** nothing said and no talk with the managers: there is nothing to confirm */
  const askNew = () => (conversing() || text.trim().length > 0 ? setConfirmNew(true) : void restart());

  /* --- actions */
  const go = (action: Extract<AssistantAction, { kind: "route" }>) => (event: MouseEvent<HTMLAnchorElement>) => {
    track("assistant_action", { kind: "route", path: action.path });
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const target = action.locale ?? locale;
    const samePage = action.path === context.path && target === locale;
    // the page takes the screen; the conversation waits behind the launcher
    minimise(false);
    if (samePage) {
      if (action.hash?.length) window.setTimeout(() => openAnchor(action.hash!), 60);
      else window.scrollTo({ top: 0 });
      return;
    }
    if (action.hash?.length) {
      try {
        window.sessionStorage.setItem(GOTO_KEY, JSON.stringify({ path: action.path, hash: action.hash }));
      } catch {
        /* storage blocked: the page opens at its top */
      }
    }
    router.push(localePath(target, action.path));
  };

  const mailHref = (action: Extract<AssistantAction, { kind: "mail" }>) => `${data.contacts.emailHref}?subject=${enc(action.subject)}&body=${enc(action.body.join("\r\n"))}`;

  /** an action that points at a section of THIS page is shown only when the section exists here */
  const usable = (action: AssistantAction) => !(action.kind === "route" && action.path === context.path && (action.locale ?? locale) === locale && action.hash?.length && !anchorExists(action.hash));

  const renderAction = (action: AssistantAction, key: string, quiet = false) => {
    const tone = `mca-act${action.primary && !quiet ? " mca-act--primary" : ""}${quiet ? " mca-act--quiet" : ""}`;
    if (action.kind === "route") {
      const href = `${localePath(action.locale ?? locale, action.path)}${action.hash?.length ? `#${action.hash[0]}` : ""}`;
      return (
        <Link key={key} className={tone} data-kind="route" data-path={action.path} data-hash={action.hash?.join(" ")} href={href} hrefLang={action.locale} onClick={go(action)} prefetch={false}>
          <span>{tie(action.label)}</span>
          <Arrow />
        </Link>
      );
    }
    if (action.kind === "mail")
      return (
        <a key={key} className={tone} data-kind="mail" href={mailHref(action)} onClick={() => track("assistant_action", { kind: "mail" })}>
          <span>{tie(action.label)}</span>
          <Arrow out />
        </a>
      );
    if (action.kind === "tel")
      return (
        <a key={key} className={tone} data-kind="tel" href={action.href} onClick={() => track("assistant_action", { kind: "tel" })}>
          <span>{action.label}</span>
          <Arrow out />
        </a>
      );
    return (
      <a key={key} className={tone} data-kind="file" href={action.href} download="" onClick={() => track("assistant_action", { kind: "file" })}>
        <span>
          {tie(action.label)}
          {action.meta ? <small className="mca-act__meta"> · {action.meta}</small> : null}
        </span>
        <Arrow down />
      </a>
    );
  };

  const lastAssistant = state.turns.reduce((index, turn, i) => (turn.from === "assistant" ? i : index), -1);
  const lastIndex = state.turns.length - 1;
  const askedIndex = lastIndex > 0 && state.turns[lastIndex].from === "assistant" && state.turns[lastIndex - 1].from === "visitor" ? lastIndex - 1 : -1;
  const statusText = liveOn ? `${liveState?.open === false || (liveState === null && status?.open === false) ? lv.statusClosed : lv.status}${liveState?.manager ? ` ${lv.with(liveState.manager)}.` : ""}` : ui.status;

  /* the live messenger's step and the Visit Planner of this page's property (where it is offered); after an erase or a conversation
     the server let go, the contacts leave the window too — the contact step comes back */
  const screenA = liveOn && !session && (!contactDone || (!contact.name && !contact.phone && !contact.email));
  /** after an erase the form comes back with the server's confirmation (and the state of the Telegram copy) on top */
  const erasedTurn = screenA ? [...state.turns].reverse().find((turn) => turn.from === "system" && String(turn.code).startsWith("erased")) : undefined;
  const erasedCode = erasedTurn && erasedTurn.from === "system" ? String(erasedTurn.code) : null;
  const plannerSlug = data.planner?.slugs.find((slug) => context.path.includes(`/${slug}`)) ?? null;
  const plannerHref = plannerSlug ? `${localePath(locale, `/visit/${plannerSlug}/`)}?src=assistant` : null;

  /* the parts both layouts share (the guided assistant and the live messenger) */
  const threadView = (
        <div ref={thread} className="mca-thread" role="log" aria-label={ui.thread} aria-live="polite">
          {liveOn && !state.turns.some((turn) => turn.from !== "assistant") ? <p className="mca-invite">{tie(lv.invite)}</p> : null}
          {state.turns.map((turn, index) => {
            // the messenger shows the conversation with people only — the guided assistant's turns stay out of it
            if (liveOn && turn.from === "assistant") return null;
            const anchor = index === lastIndex ? last : index === askedIndex ? asked : undefined;
            if (turn.from === "system")
              return (
                <div key={index} ref={anchor} className="mca-sys" data-code={turn.code} tabIndex={-1}>
                  <p>{withMail(tie(lv.events[turn.code] ?? (turn.code === "sent" ? lv.sent : turn.code)))}</p>
                </div>
              );
            if (turn.from === "manager")
              return (
                <div key={index} ref={anchor} className="mca-msg mca-msg--manager" data-id={turn.id} tabIndex={-1}>
                  <p className="mca-msg__who mca-msg__meta">
                    <span>{turn.author ? `${turn.author} · MEGAPARC` : lv.manager}</span>
                    {clockTime(turn.at) ? <time> · {clockTime(turn.at)}</time> : null}
                  </p>
                  <div className="mca-bubble">
                    {turn.file && session ? <LiveFileView file={turn.file} session={session} label={lv.download} /> : null}
                    {turn.text ? <p className="mca-pre">{turn.text}</p> : null}
                  </div>
                </div>
              );
            if (turn.from === "visitor") {
              const live = turn.live;
              return (
                <div key={index} ref={anchor} className={`mca-msg mca-msg--visitor${live ? " mca-msg--live" : ""}`} data-state={live?.state} tabIndex={-1}>
                  <p className="mca-msg__meta">
                    <span>{ui.visitor}</span>
                    {clockTime(turn.at) ? <time> · {clockTime(turn.at)}</time> : null}
                  </p>
                  <div className="mca-msg__body">
                    {live?.file ? live.file.id !== null && session ? <LiveFileView file={live.file} session={session} label={lv.download} own /> : <p className="mca-file mca-file--plain">{live.file.name}</p> : null}
                    {turn.text && !(live?.file && turn.text.startsWith("📎")) ? <p className="mca-pre">{turn.text}</p> : null}
                  </div>
                  {live && (live.state !== "sent" || live.channel === "telegram") ? (
                    <p className="mca-msg__state">
                      {live.channel === "telegram" ? lv.fromTelegram : live.state === "sending" ? lv.states.sending : live.state === "pending" ? lv.states.pending : lv.states.failed}
                      {live.state === "failed" && turn.text && !live.file ? (
                        <button
                          type="button"
                          className="mca-msg__retry"
                          onClick={() => {
                            mark(live.key, { state: "sending" });
                            void deliver(turn.text, live.key);
                          }}
                        >
                          {lv.states.retry}
                        </button>
                      ) : null}
                      {live.state === "failed" && live.file && unsent[live.key] ? (
                        <button
                          type="button"
                          className="mca-msg__retry"
                          data-retry="file"
                          onClick={() => {
                            mark(live.key, { state: "sending" });
                            void pushFile(unsent[live.key], live.key);
                          }}
                        >
                          {lv.states.retry}
                        </button>
                      ) : null}
                    </p>
                  ) : null}
                </div>
              );
            }
            const reply = turn.reply;
            const current = index === lastAssistant && !state.turns.slice(index + 1).some((later) => later.from === "manager" || later.from === "visitor");
            const actions = (reply.actions ?? []).filter(usable);
            return (
              <div key={index} ref={anchor} className="mca-msg mca-msg--assistant" tabIndex={-1}>
                <p className="mca-msg__meta">
                  <span>{ui.assistant}</span>
                  {clockTime(turn.at) ? <time> · {clockTime(turn.at)}</time> : null}
                </p>
                <div className="mca-bubble">
                  {reply.text.map((line, i) => (
                    <p key={i}>{tie(line)}</p>
                  ))}
                  {liveOn && turn.opening ? <p className="mca-bubble__invite">{tie(lv.invite)}</p> : null}
                </div>
                {reply.cards?.length ? (
                  <ul className="mca-cards">
                    {reply.cards.map((card, i) => (
                      <li key={i} className="mca-card" data-tone={card.tone}>
                        <p className="mca-card__title">{card.title}</p>
                        <p className="mca-card__meta">
                          {card.tone === "now" || card.tone === "soon" ? <span className="mca-card__dot" aria-hidden="true" /> : null}
                          {card.meta}
                        </p>
                        {card.note ? <p className="mca-card__note">{tie(card.note)}</p> : null}
                        {card.action && usable(card.action) ? renderAction(card.action, `c${i}`, true) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {actions.length ? (
                  <div className="mca-acts">
                    {actions.map((action, i) => renderAction(action, `a${i}`))}
                    {actions.some((action) => action.kind === "mail") ? <p className="mca-hint">{tie(ui.mailHint)}</p> : null}
                  </div>
                ) : null}
                {reply.note ? <p className="mca-note">{tie(reply.note)}</p> : null}
                {current && reply.chips?.length ? (
                  <div className="mca-quick">
                    {/* a long set of choices can be folded away: the conversation keeps the room */}
                    {reply.chips.length >= 4 ? (
                      <div className="mca-quick__head">
                        <span className="mca-quick__label">{ui.quick}</span>
                        <button type="button" className="mca-quick__toggle" aria-expanded={!quickHidden} onClick={() => setQuickPref(!quickHidden)}>
                          <span>{quickHidden ? `${ui.quickShow} · ${reply.chips.length}` : ui.quickHide}</span>
                          <svg className="mca-quick__chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
                            <path d="m6 9.5 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    ) : null}
                    {quickHidden && reply.chips.length >= 4 ? null : (
                      <div className="mca-chips" data-layout={reply.chips.some((chip) => chip.label.length > 16) ? "list" : "wrap"}>
                        {reply.chips.map((chip, i) => (
                          <button key={i} type="button" className="mca-chip" data-node={chip.node} onClick={() => choose(chip)}>
                            <span>{chip.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
  );
  const confirmView = confirmNew ? (
        <div className="mca-confirm" role="alertdialog" aria-labelledby="mca-confirm-text">
          <p id="mca-confirm-text">{tie(session ? lv.newAsk : ui.newAsk)}</p>
          <div className="mca-confirm__acts">
            <button ref={confirmYes} type="button" className="mca-confirm__yes" data-new="yes" onClick={() => void restart()}>
              {ui.newYes}
            </button>
            <button type="button" className="mca-confirm__no" data-new="no" onClick={() => setConfirmNew(false)}>
              {ui.newNo}
            </button>
          </div>
        </div>
      ) : null;
  const alertsView = (
    <>
        {storeBroken && status?.live ? (
          <p className="mca-alert" role="status">
            {withMail(tie(lv.errors.browser_unsupported ?? lv.errors.not_connected))}
          </p>
        ) : null}

        {notice ? (
          <p className="mca-alert" role="alert">
            {tie(notice)}
          </p>
        ) : null}
    </>
  );
  const composerView = (
        <form className="mca-form" onSubmit={submit}>
          <div className="mca-form__field">
          {liveOn ? (
            <>
              <input ref={picker} className="mca-sr" type="file" tabIndex={-1} aria-hidden="true" accept={ACCEPT} disabled={Boolean(session?.erasing)} onChange={(event) => void attach(event)} />
              <button type="button" className="mca-form__attach" aria-label={lv.attach} title={lv.attach} disabled={Boolean(session?.erasing)} onClick={() => picker.current?.click()}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                  <path d="M19.5 11.5 12 19a4.6 4.6 0 0 1-6.5-6.5l8-8a3.1 3.1 0 0 1 4.4 4.4l-7.8 7.8a1.6 1.6 0 0 1-2.3-2.3l7-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          ) : null}
          <label className="mca-sr" htmlFor="mca-input">
            {liveOn ? lv.placeholder : ui.placeholder}
          </label>
          <textarea
            id="mca-input"
            ref={field}
            className="mca-form__input"
            rows={1}
            inputMode="text"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={liveOn ? (status?.maxText ?? 2000) : 400}
            placeholder={liveOn ? lv.placeholder : ui.placeholder}
            value={text}
            disabled={Boolean(session?.erasing)}
            onChange={(event) => {
              activity.current = clock();
              setText(event.target.value);
            }}
            onKeyDown={(event) => {
              // Enter sends, Shift + Enter starts a new line; never while an input method is composing a character
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }}
          />
          <button type="submit" className="mca-form__send" aria-label={ui.send} disabled={!text.trim() || Boolean(session?.erasing)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          </div>
        </form>
  );

  /* the live messenger (the managers' server answers): A · the contact form, then B · the conversation */
  if (liveOn)
    return (
      <section ref={panel} className="mca-panel mca-panel--live" role="dialog" aria-modal={sheet} aria-labelledby="mca-title" tabIndex={-1} lang={locale} data-live="">
        <header className="mca-lhead">
          <div className="mca-lhead__text">
            <p className="mca-lhead__title" id="mca-title">
              <span className="mca-sr">{brand.name} · </span>
              <span>{lv.consultant}</span>
              {TEST_MODE ? <strong className="mca-status__tag">{ui.trial}</strong> : null}
            </p>
            {/* one line under the title: the brand's own logo and the page's property — no repeated labels */}
            <p className="mca-lhead__context">
              <span className="mca-lhead__logo" aria-hidden="true" style={{ "--mca-logo": `url("${publicAsset("/brand/megaparc-logo-compact.svg")}")` } as React.CSSProperties} />
              {context.name ? <span className="mca-lhead__place">{context.name}</span> : null}
            </p>
          </div>
          <div className="mca-lhead__tools">
            <button type="button" className="mca-head__tool mca-lhead__menu" aria-label={lv.menu.label} title={lv.menu.label} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((now) => !now)}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <circle cx="6" cy="12" r="1.4" fill="currentColor" />
                <circle cx="12" cy="12" r="1.4" fill="currentColor" />
                <circle cx="18" cy="12" r="1.4" fill="currentColor" />
              </svg>
            </button>
            <button type="button" className="mca-head__tool mca-head__min" aria-label={ui.minimise} title={ui.minimise} onClick={() => minimise()}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path d="M6 17.5h12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" className="mca-head__tool mca-head__close" aria-label={ui.close} title={ui.close} onClick={shut}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {menuOpen ? (
            <div className="mca-menu" role="menu" aria-label={lv.menu.label} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setMenuOpen(false); } }}>
              <button type="button" role="menuitem" className="mca-menu__item" disabled={Boolean(session?.erasing)} onClick={() => { setMenuOpen(false); askNew(); }}>
                {lv.menu.newChat}
              </button>
              {plannerHref ? (
                <Link role="menuitem" className="mca-menu__item" href={plannerHref} prefetch={false} onClick={() => { setMenuOpen(false); track("assistant_action", { kind: "planner" }); }}>
                  {data.planner?.label}
                </Link>
              ) : null}
              {session && !session.erasing && liveState?.telegram && !liveState.linked ? (
                <button type="button" role="menuitem" className="mca-menu__item" title={lv.telegramHint} onClick={() => { setMenuOpen(false); void toTelegram(); }}>
                  {lv.telegram}
                </button>
              ) : null}
              {session && !session.erasing ? (
                <button type="button" role="menuitem" className="mca-menu__item" data-erase="ask" onClick={() => { setMenuOpen(false); setEraseAsk(true); }}>
                  {lv.privacy.erase}
                </button>
              ) : null}
              {data.privacyPage ? (
                <Link role="menuitem" className="mca-menu__item" href={data.privacyPage} target="_blank" rel="noopener" prefetch={false} onClick={() => setMenuOpen(false)}>
                  {lv.privacy.policy}
                </Link>
              ) : null}
              <a role="menuitem" className="mca-menu__item" href={data.contacts.mobileHref} onClick={() => { setMenuOpen(false); track("assistant_action", { kind: "tel" }); }}>
                {lv.menu.call} · {data.contacts.mobile}
              </a>
            </div>
          ) : null}
        </header>

        {confirmView}

        {screenA ? (
          <form className="mca-start" onSubmit={startChat} noValidate>
            <div ref={body} className="mca-body mca-start__body">
              {erasedCode ? (
                <p className="mca-start__done" data-code={erasedCode} role="status">
                  {withMail(tie(lv.events[erasedCode] ?? erasedCode))}
                </p>
              ) : null}
              <p className="mca-start__lead">{tie(lv.form.lead)}</p>
              {(["name", "phone", "email"] as const).map((field) => {
                const invalid = contactShown && !checkContact(contact).ok && (checkContact(contact) as { errors: Partial<Record<ContactField, true>> }).errors[field];
                return (
                  <label key={field} className="mca-start__row">
                    <span className="mca-start__label">{lv.contact[field]}</span>
                    <input
                      ref={(node) => {
                        contactFields.current[field] = node;
                      }}
                      className="mca-contact__input mca-start__input"
                      type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                      inputMode={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                      autoComplete={field === "name" ? "name" : field === "phone" ? "tel" : "email"}
                      maxLength={field === "name" ? 80 : field === "phone" ? 32 : 120}
                      required
                      aria-invalid={invalid ? true : undefined}
                      aria-describedby={invalid ? `mca-contact-${field}` : undefined}
                      value={contact[field]}
                      onChange={(event) => {
                        const value = event.target.value;
                        setContact((now) => ({ ...now, [field]: value }));
                      }}
                    />
                    {invalid ? (
                      <span id={`mca-contact-${field}`} className="mca-contact__error">
                        {lv.contact.errors[field]}
                      </span>
                    ) : null}
                  </label>
                );
              })}
              <label className="mca-start__row">
                <span className="mca-start__label">
                  {lv.form.comment} <span className="mca-start__optional">· {lv.form.optional}</span>
                </span>
                <textarea className="mca-contact__input mca-start__input mca-start__area" rows={3} maxLength={status?.maxText ?? 2000} placeholder={lv.form.commentHint} value={comment} onChange={(event) => setComment(event.target.value)} />
              </label>
              <div className="mca-start__privacy">
                <p className="mca-privacy__short">
                  {withMail(tie(lv.privacy.compact))}{" "}
                  <button type="button" className="mca-privacy__more" aria-expanded={privacyOpen} aria-controls="mca-privacy-full" onClick={() => setPrivacyOpen((now) => !now)}>
                    {privacyOpen ? lv.privacy.less : lv.privacy.details}
                  </button>
                  {data.privacyPage ? (
                    <>
                      {" · "}
                      <Link className="mca-privacy__more" href={data.privacyPage} target="_blank" rel="noopener" prefetch={false}>
                        {tie(lv.privacy.policy)}
                      </Link>
                    </>
                  ) : null}
                </p>
                {privacyOpen ? (
                  <p id="mca-privacy-full" className="mca-privacy__full">
                    {withMail(tie(lv.privacy.short))}
                  </p>
                ) : null}
                {TEST_MODE ? <p className="mca-privacy__test">{tie(lv.privacy.test)}</p> : null}
              </div>
              {alertsView}
            </div>
            <div className="mca-start__bar">
              <button type="submit" className="mca-start__go">
                {lv.form.start}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div ref={body} className="mca-body">
              {threadView}
            </div>
            {eraseAsk && session && !session.erasing ? (
              <div className="mca-erasebar" role="alertdialog" aria-label={lv.privacy.eraseConfirm}>
                <span>{lv.privacy.eraseConfirm}</span>
                <button type="button" data-erase="yes" onClick={() => void erase()}>
                  {lv.privacy.eraseYes}
                </button>
                <button type="button" onClick={() => setEraseAsk(false)}>
                  {lv.privacy.eraseNo}
                </button>
              </div>
            ) : null}
            {alertsView}
            {composerView}
          </>
        )}
      </section>
    );

  return (
    <section ref={panel} className="mca-panel" role="dialog" aria-modal={sheet} aria-labelledby="mca-title" tabIndex={-1} lang={locale} data-live={liveOn ? "" : undefined}>
      <header className="mca-head">
        <div className="mca-head__id">
          <span className="mca-head__logo" aria-hidden="true" style={{ "--mca-logo": `url("${publicAsset("/brand/megaparc-logo-compact.svg")}")` } as React.CSSProperties} />
          <p className="mca-head__title" id="mca-title">
            <span className="mca-sr">{brand.name} · </span>
            <span>{ui.title.replace(/\s*MEGAPARC\s*/, "") || ui.title}</span>
            {/* the test mode is named beside the title — always in view, whatever the thread shows */}
            {liveOn && !TEST_MODE ? null : <strong className="mca-status__tag">{ui.trial}</strong>}
          </p>
          <p className="mca-head__context">{context.name ? `${ui.here}: ${context.name}` : ui.kicker}</p>
        </div>
        <div className="mca-head__tools">
          <button type="button" className="mca-head__tool mca-status__restart" aria-label={ui.restart} title={ui.restart} aria-expanded={confirmNew} onClick={askNew} disabled={Boolean(session?.erasing)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M5.5 12a6.5 6.5 0 1 0 2-4.7M5.5 4.5v3.2h3.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="mca-head__tool mca-head__min" aria-label={ui.minimise} title={ui.minimise} onClick={() => minimise()}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M6 17.5h12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="mca-head__tool mca-head__close" aria-label={ui.close} title={ui.close} onClick={shut}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {confirmView}

      <div ref={body} className="mca-body">
      <div className="mca-status" role="note" aria-label={ui.statusLabel}>
        <span className="mca-status__dot" aria-hidden="true" />
        <p className="mca-status__text">{withMail(tie(statusText))}</p>
      </div>

      {threadView}

      {liveOn && !session ? (
        <fieldset className="mca-contact">
          <legend className="mca-contact__legend">{lv.contact.legend}</legend>
          {(["name", "phone", "email"] as const).map((field) => {
            const invalid = contactShown && !checkContact(contact).ok && (checkContact(contact) as { errors: Partial<Record<ContactField, true>> }).errors[field];
            return (
              <label key={field} className="mca-contact__row">
                <span className="mca-contact__label">{lv.contact[field]}</span>
                <input
                  ref={(node) => {
                    contactFields.current[field] = node;
                  }}
                  className="mca-contact__input"
                  type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                  inputMode={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                  autoComplete={field === "name" ? "name" : field === "phone" ? "tel" : "email"}
                  maxLength={field === "name" ? 80 : field === "phone" ? 32 : 120}
                  required
                  aria-invalid={invalid ? true : undefined}
                  aria-describedby={invalid ? `mca-contact-${field}` : undefined}
                  value={contact[field]}
                  onChange={(event) => {
                    const value = event.target.value;
                    setContact((now) => ({ ...now, [field]: value }));
                  }}
                />
                {invalid ? (
                  <span id={`mca-contact-${field}`} className="mca-contact__error">
                    {lv.contact.errors[field]}
                  </span>
                ) : null}
              </label>
            );
          })}
        </fieldset>
      ) : null}

      {liveOn ? (
        <div className="mca-privacy">
          {/* §1 of the privacy texts: plain text above the send button, no consent box (the legal basis is pre-contractual, not
              consent); the full policy is the site's page, opened in a new tab — linked only where that page ships (data.privacyPage:
              the production edition once the lawyer approved it, the OWNER preview always), never a dangling link */}
          {session && !data.privacyPage ? null : (
            <p className="mca-privacy__short">
              {session ? null : <>{withMail(tie(lv.privacy.compact))} </>}
              {session ? null : (
                <button type="button" className="mca-privacy__more" aria-expanded={privacyOpen} aria-controls="mca-privacy-full" onClick={() => setPrivacyOpen((now) => !now)}>
                  {privacyOpen ? lv.privacy.less : lv.privacy.details}
                </button>
              )}
              {data.privacyPage ? (
                <>
                  {session ? null : " · "}
                  <Link className="mca-privacy__more" href={data.privacyPage} target="_blank" rel="noopener" prefetch={false}>
                    {tie(session ? lv.privacy.more : lv.privacy.policy)}
                  </Link>
                </>
              ) : null}
            </p>
          )}
          {!session && privacyOpen ? (
            <p id="mca-privacy-full" className="mca-privacy__full">
              {withMail(tie(lv.privacy.short))}
            </p>
          ) : null}
          {TEST_MODE ? <p className="mca-privacy__test">{tie(lv.privacy.test)}</p> : null}
          {session && !session.erasing ? (
            eraseAsk ? (
              <p className="mca-privacy__erase">
                <span>{lv.privacy.eraseConfirm}</span>
                <button type="button" data-erase="yes" onClick={() => void erase()}>
                  {lv.privacy.eraseYes}
                </button>
                <button type="button" onClick={() => setEraseAsk(false)}>
                  {lv.privacy.eraseNo}
                </button>
              </p>
            ) : (
              <p className="mca-privacy__erase">
                <button type="button" data-erase="ask" onClick={() => setEraseAsk(true)}>
                  {lv.privacy.erase}
                </button>
              </p>
            )
          ) : null}
        </div>
      ) : null}

      </div>


      {alertsView}

      {composerView}

      <footer className="mca-foot">
        {liveOn ? null : <p className="mca-foot__note">{tie(ui.inputNote)}</p>}
        {liveOn && session && !session.erasing && liveState?.telegram && !liveState.linked ? (
          <button type="button" className="mca-foot__telegram" title={lv.telegramHint} onClick={() => void toTelegram()}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="m20.5 4.5-17 6.6 5.2 1.9 2 6 3-3.6 4.3 3.1zM8.7 13l7.3-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            <span>{lv.telegram}</span>
          </button>
        ) : null}
        <a className="mca-foot__tel" href={data.contacts.mobileHref} onClick={() => track("assistant_action", { kind: "tel" })}>
          {data.contacts.mobile}
        </a>
        <nav className="mca-foot__lang" aria-label={ui.languages}>
          {locales.map((item) =>
            item === locale ? (
              <span key={item} aria-current="true">
                {item.toUpperCase()}
              </span>
            ) : (
              <Link key={item} href={localePath(item, context.path)} hrefLang={item} lang={item} prefetch={false} aria-label={brand.languageNames[item]}>
                {item.toUpperCase()}
              </Link>
            ),
          )}
        </nav>
      </footer>
    </section>
  );
}

/**
 * A file of the live conversation. The bytes come through the assistant server with the conversation's token in a header:
 * a photograph is shown, a document is saved on request. Nothing is loaded from Telegram directly.
 */
function LiveFileView({ file, session, label, own = false }: { file: AssistantFile; session: LiveSession; label: string; own?: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const id = file.id;
  useEffect(() => {
    if (!file.image || id === null) return;
    let cancelled = false;
    let made: string | null = null;
    fetchFile(session, id).then(
      (blob) => {
        if (cancelled) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      },
      () => setFailed(true),
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file.image, id, session]);

  const save = async () => {
    if (id === null) return;
    try {
      const blob = await fetchFile(session, id);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    } catch {
      setFailed(true);
    }
  };

  if (file.image && url)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a blob of the conversation, not a site asset
      <img className="mca-photo" src={url} alt={file.name} />
    );
  return (
    <button type="button" className={`mca-file${own ? " mca-file--own" : ""}`} onClick={() => void save()} disabled={failed} data-file={file.name}>
      <Arrow down />
      <span className="mca-file__name">{file.name}</span>
      <small className="mca-file__meta">
        {formatSize(file.size)} · {label}
      </small>
    </button>
  );
}

function Arrow({ out = false, down = false }: { out?: boolean; down?: boolean }) {
  return (
    <svg className="mca-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d={down ? "M12 5v13m-6-6 6 6 6-6" : out ? "M7 17 17 7M8 7h9v9" : "M5 12h14m-7-7 7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
