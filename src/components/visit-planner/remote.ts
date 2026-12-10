"use client";

import type { DeskState } from "@/components/visit-planner/store";

/**
 * VISIT PLANNER & COMMERCIAL DESK — the working mode: the one server of the Commercial Assistant (contract C3, module
 * feature/visit-desk-server-v2). The mode is on only when the build carries NEXT_PUBLIC_VISITS_ENDPOINT; without it the OWNER
 * preview keeps its labelled demonstration in the browser and the production edition shows what it showed before.
 *
 *   visitor   GET /v1/visits/availability · POST /v1/visits · GET / DELETE /v1/visits/:id · POST …/move · GET …/calendar.ics
 *   cabinet   POST /v1/desk/session (the code of the bot's link) · GET /v1/desk/state · the agreed routes of /v1/desk/*
 *
 * The cabinet's session token lives in this tab only (sessionStorage) and travels only in Authorization — never in a cookie or a
 * URL. A failed action shows its reason and the working set is read again: nothing stays «done» on the screen that the server
 * refused.
 *
 * Stage A (OWNER, 03.12.2026) — the cookie mode, on only when the build carries NEXT_PUBLIC_DESK_ENDPOINT (the Desk API on the company's
 * own host, e.g. https://desk.megaparc.md): the session is the server's HttpOnly cookie of that host (30 days, 12 h idle) — this code never
 * sees, stores or sends a token; every Desk request goes with credentials «include» and the header X-MP-Desk (CSRF). A critical action
 * the server answers with «step_up» asks for a fresh code from the bot, then runs again.
 */
export const VISITS_ENDPOINT = (process.env.NEXT_PUBLIC_VISITS_ENDPOINT ?? "").replace(/\/+$/, "");
export const serverMode = VISITS_ENDPOINT.length > 0;
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
/** Stage A: the Desk API on the company's own host — set = the cookie mode; unset = the bearer mode of today */
export const DESK_ENDPOINT = (process.env.NEXT_PUBLIC_DESK_ENDPOINT ?? "").replace(/\/+$/, "");
export const cookieMode = DESK_ENDPOINT.length > 0;

export class VisitsError extends Error {
  /** detail = the platform's own explanation of a refused change (999.md's error block, already stripped of values on the server);
   *  body = the refusal's own fields (e.g. 409 in_funnel names the negotiation already under way) — the server's answer, never rewritten */
  constructor(public status: number, public code: string, public detail?: string, public body?: Record<string, unknown> | null) { super(code); }
}
const detailOf = (data: { platformMessage?: unknown } | null) => (typeof data?.platformMessage === "string" && data.platformMessage.trim() ? data.platformMessage.trim().slice(0, 300) : undefined);

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const form = typeof FormData !== "undefined" && init.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${VISITS_ENDPOINT}${path}`, {
      method: init.method ?? "GET", credentials: "omit", cache: "no-store",
      headers: { ...(init.body !== undefined && !form ? { "Content-Type": "application/json" } : {}), ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
      body: init.body !== undefined ? (form ? init.body as FormData : JSON.stringify(init.body)) : undefined,
    });
  } catch {
    throw new VisitsError(0, "offline");
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string; platformMessage?: unknown }) | null;
  if (!response.ok) throw new VisitsError(response.status, data?.error ?? "server", detailOf(data), data as Record<string, unknown> | null);
  return data as T;
}

/**
 * A Desk request. The bearer mode: the token in Authorization, no cookie (as before). The cookie mode: the Desk host, the browser's cookie
 * (credentials «include»), the CSRF header — and never an Authorization header or a token in storage.
 */
async function deskCall<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  if (!cookieMode) return call<T>(path, init);
  const form = typeof FormData !== "undefined" && init.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${DESK_ENDPOINT}${path}`, {
      method: init.method ?? "GET", credentials: "include", cache: "no-store",
      headers: { ...(init.body !== undefined && !form ? { "Content-Type": "application/json" } : {}), "X-MP-Desk": "1" },
      body: init.body !== undefined ? (form ? init.body as FormData : JSON.stringify(init.body)) : undefined,
    });
  } catch {
    throw new VisitsError(0, "offline");
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string; platformMessage?: unknown }) | null;
  if (!response.ok) throw new VisitsError(response.status, data?.error ?? "server", detailOf(data), data as Record<string, unknown> | null);
  return data as T;
}

/* ------------------------------------------------------------------ */
/* The visitor                                                          */
/* ------------------------------------------------------------------ */

export type RemoteDay = { date: string; slots: { start: number; time: string; end: string }[] };
export type RemoteAvailability = { property: string; tz: string; today: string; visitMinutes: number; horizonDays: number; days: RemoteDay[] };
export type RemoteVisit = { id: string; ref: string; property: string; status: "requested" | "confirmed" | "completed" | "no_show" | "cancelled" | "declined"; confirmed: boolean; start: number; end: number; date: string; time: string; endTime: string; tz: string; message: string | null; cancelledBy: string | null; moved: boolean };
/**
 * A request. With `conversation` (the chat this browser holds — OWNER «FINAL CUSTOMER CONTACT REQUIREMENTS», 30.11) the server takes
 * the name, phone and e-mail from THAT conversation and never from this body; typed contacts are sent only when the visitor changed them.
 */
export type RemoteRequest = { property: string; start: number; name?: string; phone?: string; email?: string; company: string; note: string; locale: string; source: string; clientId: string; challenge?: string; website?: string; conversation?: { id: string; token: string } };
/** the contacts of the chat, as the server shows them back: masked, never the full values */
export type MaskedContact = { name: string; phone: string; email: string };

export const visitorApi = {
  availability: (property: string, from?: string, days = 42) => call<RemoteAvailability>(`/v1/visits/availability?property=${encodeURIComponent(property)}&days=${days}${from ? `&from=${from}` : ""}`),
  contact: (conversation: string, token: string) => call<MaskedContact>("/v1/visits/contact", { method: "POST", token, body: { conversation } }),
  request: (body: RemoteRequest) => call<{ id: string; token: string; ref: string; status: string; start: number; end: number; repeated?: boolean }>("/v1/visits", { method: "POST", body }),
  view: (id: string, token: string) => call<RemoteVisit>(`/v1/visits/${id}`, { token }),
  move: (id: string, token: string, start: number) => call<RemoteVisit>(`/v1/visits/${id}/move`, { method: "POST", token, body: { start } }),
  cancel: (id: string, token: string) => call<RemoteVisit>(`/v1/visits/${id}`, { method: "DELETE", token }),
  erase: (id: string, token: string) => call<{ ok: boolean }>(`/v1/visits/${id}?erase=1`, { method: "DELETE", token }),
  async calendar(id: string, token: string): Promise<Blob> {
    const response = await fetch(`${VISITS_ENDPOINT}/v1/visits/${id}/calendar.ics`, { headers: { Authorization: `Bearer ${token}` }, credentials: "omit", cache: "no-store" });
    if (!response.ok) throw new VisitsError(response.status, "calendar");
    return response.blob();
  },
};

/** the key of a request in the address: «?r=<id>.<token>» — the server keeps only its hash */
export const requestKey = (id: string, token: string) => `${id}.${token}`;
export const parseRequestKey = (value: string | null): { id: string; token: string } | null => {
  const match = value?.match(/^([A-Za-z0-9_-]{8,64})\.([A-Za-z0-9_-]{20,128})$/);
  return match ? { id: match[1], token: match[2] } : null;
};

/* ------------------------------------------------------------------ */
/* The challenge (Cloudflare Turnstile, the same widget as the chat)     */
/* ------------------------------------------------------------------ */

type TurnstileApi = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
let scriptLoad: Promise<TurnstileApi> | null = null;
const loadTurnstile = () =>
  (scriptLoad ??= new Promise<TurnstileApi>((resolve, reject) => {
    const existing = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => { const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile; if (api) resolve(api); else reject(new Error("turnstile")); };
    script.onerror = () => { scriptLoad = null; reject(new Error("turnstile")); };
    document.head.appendChild(script);
  }));

/** a fresh token for one request; no site key configured (a test stand) = no challenge */
export async function challenge(host: HTMLElement, locale: string): Promise<string | undefined> {
  if (!TURNSTILE_SITE_KEY) return undefined;
  const api = await loadTurnstile();
  return new Promise<string>((resolve, reject) => {
    let id = "";
    id = api.render(host, {
      sitekey: TURNSTILE_SITE_KEY, action: "visit", language: locale, appearance: "interaction-only",
      callback: (token: string) => { resolve(token); window.setTimeout(() => api.remove(id), 0); },
      "error-callback": () => { reject(new VisitsError(403, "challenge_failed")); window.setTimeout(() => api.remove(id), 0); },
      "expired-callback": () => reject(new VisitsError(403, "challenge_failed")),
    });
  });
}

/* ------------------------------------------------------------------ */
/* The cabinet: session and the working set                             */
/* ------------------------------------------------------------------ */

export type DeskMe = { id: string; name: string; roles: string[] };
type ReadyArea = { ready: boolean; reasons: string[] };
/** P2-SCALE-001 the totals behind the limits; P1-MON-001 the readiness (administrator and management only) */
export type RemoteDeskState = DeskState & {
  me: DeskMe;
  limits?: Record<string, { shown: number; total?: number; more?: boolean }>;
  readiness?: { checkedAt: number; technical: ReadyArea; chat: ReadyArea; desk: ReadyArea; planner: ReadyArea; operations: ReadyArea } | null;
};

const TOKEN_KEY = "megaparc:desk:session";
const readToken = () => { try { return window.sessionStorage.getItem(TOKEN_KEY); } catch { return null; } };
const writeToken = (token: string | null) => { try { if (token) window.sessionStorage.setItem(TOKEN_KEY, token); else window.sessionStorage.removeItem(TOKEN_KEY); } catch { /* the tab keeps it in memory */ } };

/** why the Desk is signed out (the sign-in page words it in RO / RU / EN); "" — never signed in on this tab, or signed out */
export type SignInReason = "" | "link" | "session" | "not_member" | "unverified" | "no_role" | "network";
/** Stage A — the step-up a critical action waits for: ask (offer to send the code) · sent (the code field) · checking */
export type StepUp = { phase: "ask" | "sent" | "checking"; label: string; error: string };
type DeskSnapshot = { state: RemoteDeskState | null; phase: "signed-out" | "loading" | "ready"; error: string; notice: string; busy: number; reason: SignInReason; stepUp: StepUp | null };
let snapshot: DeskSnapshot = { state: null, phase: "signed-out", error: "", notice: "", busy: 0, reason: "", stepUp: null };
const reasonOf = (code: string, status: number): SignInReason => (code === "not_member" || code === "unverified" || code === "no_role" ? code : status === 401 ? "link" : "network");

/*
 * P2-SCALE-001 — the rows the pages read (search, more, a whole card, older visits / journal / dialogues / offers, a whole dialogue), merged
 * by id with the working set (the fresh working set always wins). Codex re-audit 02.12.2026: they are never kept on trust — every page is
 * remembered by its address and READ AGAIN in the employee's scope of now (every fourth refresh, ≈ 2 minutes, and right after the
 * employee's own action); only what the server answers now stays. A card handed over, a specialist's 48 hours over, a record erased leave
 * the screen within two minutes — never only at sign-out. A page the server no longer gives (403, 404, 410 or any failure) is dropped.
 */
type Extra = Pick<DeskState, "clients" | "visits" | "events" | "offers" | "conversations" | "messages"> & { opportunities: NonNullable<DeskState["opportunities"]> };
type Loaded = { pick: (answer: never) => Partial<Extra>; part: Partial<Extra> };
/** the pages read since the sign-in, by address (the newest last); the oldest go beyond MAX_LOADED */
const loaded = new Map<string, Loaded>();
const MAX_LOADED = 30;
/** every fourth refresh of the working set (30 s each) reads the loaded pages again; an own action does it at once */
const RECHECK_EVERY = 4;
let refreshes = 0;
let recheckNow = false;
const cursors: Record<"clients" | "visits" | "events" | "conversations" | "offers", string | null | undefined> = { clients: undefined, visits: undefined, events: undefined, conversations: undefined, offers: undefined };
let base: RemoteDeskState | null = null;
const mergeBy = <T extends { id: string }>(first: T[], then: T[]): T[] => { const seen = new Set(first.map((item) => item.id)); return [...first, ...then.filter((item) => !seen.has(item.id))]; };
/** the union of the loaded pages, the newest page first for a row read twice */
function extraOf(): Extra {
  const all: Extra = { clients: [], visits: [], events: [], offers: [], conversations: [], messages: [], opportunities: [] };
  for (const { part } of [...loaded.values()].reverse()) {
    for (const key of Object.keys(all) as (keyof Extra)[]) all[key] = mergeBy(all[key] as never[], (part[key] ?? []) as never[]) as never;
  }
  return all;
}
const withExtra = (state: RemoteDeskState): RemoteDeskState => {
  const extra = extraOf();
  return {
    ...state,
    clients: mergeBy(state.clients, extra.clients), visits: mergeBy(state.visits, extra.visits), offers: mergeBy(state.offers, extra.offers),
    conversations: mergeBy(state.conversations, extra.conversations),
    // the commercial opportunities (OWNER «LOST DEALS …»): only from a server that sends them — an older one leaves them absent
    opportunities: state.opportunities ? mergeBy(state.opportunities, extra.opportunities) : undefined,
    events: mergeBy(state.events, extra.events).sort((a, b) => a.at - b.at), messages: mergeBy(state.messages, extra.messages).sort((a, b) => a.at - b.at),
  };
};
const resetExtra = () => {
  loaded.clear();
  cursors.clients = undefined; cursors.visits = undefined; cursors.events = undefined; cursors.conversations = undefined; cursors.offers = undefined;
  base = null;
  refreshes = 0;
  recheckNow = false;
};
/**
 * every loaded page asked again in the scope of now — the answer replaces what it gave before; a refused or failed page is dropped, and
 * then the «more» cursors start again from what is shown (Codex re-audit round 2: a dropped page left a gap the next «more» skipped).
 * Four requests at a time, never the whole list at once.
 */
async function recheckLoaded(token: string): Promise<void> {
  const entries = [...loaded.entries()];
  let dropped = false;
  for (let index = 0; index < entries.length; index += 4) {
    const batch = entries.slice(index, index + 4);
    const answers = await Promise.allSettled(batch.map(([path]) => deskCall<unknown>(path, { token })));
    answers.forEach((answer, offset) => {
      const [path, entry] = batch[offset];
      if (answer.status === "fulfilled" && answer.value) loaded.set(path, { ...entry, part: entry.pick(answer.value as never) });
      else { loaded.delete(path); dropped = true; }
    });
  }
  if (dropped) { cursors.clients = undefined; cursors.visits = undefined; cursors.events = undefined; cursors.conversations = undefined; cursors.offers = undefined; }
}
let memoryToken: string | null = null;
/** the cookie mode: a marker that a session MAY exist (the cookie itself is out of reach) — never a credential, never sent */
const COOKIE_MARK = "cookie-session";
let cookieLive = true;
/** the action a step-up waits for: run again once the code is confirmed (only the calls not yet done) */
let pendingStepUp: (() => Promise<void>) | null = null;
const isStepUp = (error: unknown) => error instanceof VisitsError && error.code === "step_up";
/** a critical action the server refused for want of a step-up: the prompt opens, the action waits (never shown as a failure) */
function askStepUp(label: string, retry: () => Promise<void>) {
  pendingStepUp = retry;
  emit({ stepUp: { phase: "ask", label, error: "" } });
}
/** (Codex P1-SA-004) a cookie-mode sign-out the server did not confirm — the session on this device may still be valid */
const SIGN_OUT_PENDING = "сервер не подтвердил выход — сеанс на этом устройстве ещё действует, повторите";
/** this browser's session ended (signed out here, everywhere, or by the server): nothing of it stays */
function endLocal(reason: SignInReason = "", error = "") {
  memoryToken = null;
  writeToken(null);
  cookieLive = false;
  pendingStepUp = null;
  resetExtra();
  emit({ phase: "signed-out", state: null, error, reason, stepUp: null });
}
/** OWNER «TELEGRAM OPERATOR ACCESS»: the cabinet opens to members of the managers' group; short answers, no contact, no id */
const access: Record<string, string> = {
  not_member: "Commercial Desk доступен участникам рабочей группы MEGAPARC Commercial в Telegram.",
  unverified: "Не удалось проверить доступ в Telegram. Повторите позже.",
  no_role: "Вам ещё не назначена роль. Когда администратор назначит её, обновите страницу.",
};
const listeners = new Set<() => void>();
const emit =(next: Partial<DeskSnapshot>) => { snapshot = { ...snapshot, ...next }; listeners.forEach((listener) => listener()); };

export const deskStore = {
  subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
  get: () => snapshot,
  /** the bearer mode: the tab's token; the cookie mode: a marker while a session may exist (the cookie travels by itself) */
  token: () => (cookieMode ? (cookieLive ? COOKIE_MARK : null) : memoryToken ?? readToken()),
  /** the code of the bot's link (in the fragment «#code=…») becomes a session; the code leaves the address at once */
  async start(): Promise<void> {
    // the cookie mode never keeps a token in this tab — an older tab session is removed
    if (cookieMode) writeToken(null);
    const code = window.location.hash.match(/(?:^#|&)code=([A-Za-z0-9_-]{20,64})/)?.[1];
    if (code) {
      const rest = window.location.hash.replace(/^#/, "").split("&").filter((part) => part && !part.startsWith("code=")).join("&");
      window.history.replaceState(null, "", window.location.pathname + window.location.search + (rest ? `#${rest}` : ""));
      emit({ phase: "loading", error: "", reason: "" });
      try {
        const session = await deskCall<{ token?: string }>("/v1/desk/session", { method: "POST", body: { code } });
        if (cookieMode) cookieLive = true;
        else if (session.token) { memoryToken = session.token; writeToken(session.token); }
      } catch (error) {
        const code = error instanceof VisitsError ? error.code : "";
        // the cookie mode: a stale link leaves a live cookie session alone — the cabinet opens if there is one
        if (cookieMode && error instanceof VisitsError && error.status === 401) {
          cookieLive = true;
          await deskStore.refresh();
          if (snapshot.phase === "ready") return;
        }
        emit({ phase: "signed-out", reason: reasonOf(code, error instanceof VisitsError ? error.status : 0), error: access[code] ?? (error instanceof VisitsError && error.status === 401 ? "Ссылка для входа недействительна или уже использована. Запросите новую командой /desk у бота MEGAPARC." : "Не удалось войти. Проверьте соединение и запросите новую ссылку.") });
        return;
      }
    }
    if (!deskStore.token()) { emit({ phase: "signed-out" }); return; }
    await deskStore.refresh();
  },
  async refresh(): Promise<void> {
    const token = deskStore.token();
    if (!token) return emit({ phase: "signed-out", state: null });
    try {
      const state = await deskCall<RemoteDeskState>("/v1/desk/state", { token });
      refreshes += 1;
      if (recheckNow || refreshes % RECHECK_EVERY === 0) { recheckNow = false; await recheckLoaded(token); }
      base = state;
      emit({ state: withExtra(state), phase: "ready", reason: "" });
    } catch (error) {
      // a member without a role keeps the session: once an administrator gives the role, reloading the page opens the cabinet
      if (error instanceof VisitsError && error.status === 403 && error.code === "no_role") { emit({ phase: "signed-out", state: null, reason: "no_role", error: access.no_role }); return; }
      if (error instanceof VisitsError && error.status === 401) {
        // the cookie mode, first look of this page: no session on this device yet — the plain sign-in page, not «the session ended»
        if (cookieMode && snapshot.phase !== "ready" && error.code === "unauthorised") { endLocal(); return; }
        endLocal(error.code === "not_member" || error.code === "unverified" ? error.code : "session", access[error.code] ?? "Сессия закончилась или доступ отключён. Запросите новую ссылку командой /desk.");
        return;
      }
      // (Codex P2-SITE-R6-01) before the cabinet opened, the sign-in page says the server did not answer — never an endless «checking the
      // link»; the session stays, the next refresh (every 30 s) opens the cabinet; on the open cabinet the banner as before
      if (snapshot.phase !== "ready") { emit({ phase: "signed-out", state: null, reason: "network", error: "" }); return; }
      emit({ error: "Сервер не ответил — данные на экране могут быть неактуальны." });
    }
  },
  async signOut(): Promise<void> {
    const token = deskStore.token();
    // the bearer mode: removing the tab's token IS the sign-out (the server's end of the session is a courtesy) — as before
    if (!cookieMode) {
      if (token) await deskCall("/v1/desk/session", { method: "DELETE", token }).catch(() => undefined);
      endLocal();
      return;
    }
    // (Codex P1-SA-004) the cookie mode: the HttpOnly cookie is out of this page's reach — signed out only when the server confirms it: a 2xx
    // (the session ended, the server cleared the cookie) or a 401 (no live session for this cookie any more — the server cleared it too).
    // Any other answer (offline, 5xx, 403) leaves the cabinet open with the refusal in the error band, and «Выйти» can be pressed again.
    emit({ error: "" });
    try {
      await deskCall("/v1/desk/session", { method: "DELETE" });
    } catch (error) {
      if (!(error instanceof VisitsError && error.status === 401)) {
        const code = error instanceof VisitsError ? error.code : "server";
        emit({ error: `Не выполнено: выход из Commercial Desk — ${reasons[code] ?? SIGN_OUT_PENDING}.` });
        return;
      }
    }
    endLocal();
  },
  /** «Выйти на всех устройствах» — every session of the employee (a critical action: the server may ask for the step-up first) */
  async signOutEverywhere(): Promise<void> {
    const token = deskStore.token();
    if (!token) return;
    try {
      await deskCall("/v1/desk/sessions", { method: "DELETE", token });
      endLocal();
    } catch (error) {
      if (isStepUp(error)) return askStepUp("выход на всех устройствах", () => deskStore.signOutEverywhere());
      const code = error instanceof VisitsError ? error.code : "server";
      emit({ error: `Не выполнено: выход на всех устройствах — ${code === "not_found" ? "сервер ещё не поддерживает это действие" : reasons[code] ?? code}.` });
    }
  },
  /** the employee's own sessions (devices); null — the server does not offer the list (an older version) or did not answer */
  async sessions(): Promise<DeskDevice[] | null> {
    const token = deskStore.token();
    if (!token) return null;
    try {
      return (await deskCall<{ sessions: DeskDevice[] }>("/v1/desk/sessions", { token })).sessions;
    } catch {
      return null;
    }
  },
  /** signs one own device out; the current one = this browser signs out */
  async revokeDevice(id: string): Promise<boolean> {
    const token = deskStore.token();
    if (!token) return false;
    try {
      const done = await deskCall<{ current?: boolean }>("/v1/desk/sessions/revoke", { method: "POST", body: { id }, token });
      if (done.current) endLocal();
      return true;
    } catch (error) {
      const code = error instanceof VisitsError ? error.code : "server";
      emit({ error: `Не выполнено: выход на устройстве — ${reasons[code] ?? code}.` });
      return false;
    }
  },
  /** Stage A — the bot sends a six-digit code to the employee's private chat (bound to this session) */
  async stepUpRequest(): Promise<void> {
    const current = snapshot.stepUp;
    if (!current) return;
    emit({ stepUp: { ...current, phase: "checking", error: "" } });
    try {
      await deskCall("/v1/desk/step-up", { method: "POST", body: {}, token: deskStore.token() ?? undefined });
      emit({ stepUp: { ...current, phase: "sent", error: "" } });
    } catch (error) {
      const code = error instanceof VisitsError ? error.code : "server";
      const words = code === "telegram" ? "бот не смог отправить код: откройте чат с ботом MEGAPARC, нажмите «Start» и повторите" : code === "rate" ? "слишком много кодов за час — подождите" : reasons[code] ?? code;
      if (error instanceof VisitsError && error.status === 401) return endLocal("session", "Сессия закончилась. Войдите снова.");
      emit({ stepUp: { ...current, phase: "ask", error: `Код не отправлен: ${words}.` } });
    }
  },
  /** the code typed by the employee; confirmed — the waiting action runs again */
  async stepUpConfirm(code: string): Promise<void> {
    const current = snapshot.stepUp;
    if (!current) return;
    emit({ stepUp: { ...current, phase: "checking", error: "" } });
    try {
      await deskCall("/v1/desk/step-up/confirm", { method: "POST", body: { code: code.replace(/\s+/g, "") }, token: deskStore.token() ?? undefined });
    } catch (error) {
      const failed = error instanceof VisitsError ? error : new VisitsError(0, "server");
      if (failed.status === 401 && failed.code !== "step_up_code") return endLocal(failed.code === "not_member" ? "not_member" : "session", access[failed.code] ?? "Сессия закончилась. Войдите снова.");
      const words = failed.code === "step_up_code" ? "код неверный или устарел" : failed.code === "step_up_tries" ? "слишком много попыток — запросите новый код" : reasons[failed.code] ?? failed.code;
      emit({ stepUp: { ...current, phase: failed.code === "step_up_tries" ? "ask" : "sent", error: `Не подтверждено: ${words}.` } });
      return;
    }
    const retry = pendingStepUp;
    pendingStepUp = null;
    emit({ stepUp: null });
    if (retry) await retry();
  },
  stepUpCancel() { pendingStepUp = null; emit({ stepUp: null }); },
  /** the optimistic state on the screen at once; the server's answer decides */
  optimistic(state: DeskState) { if (snapshot.state) emit({ state: { ...state, me: snapshot.state.me } }); },
  clearError() { emit({ error: "", notice: "" }); },
};

/** a page read is remembered by its address with the rule that turns its answer into rows; shown at once, read again later (see above) */
function remember<T>(path: string, pick: (answer: T) => Partial<Extra>, answer: T) {
  loaded.delete(path);
  loaded.set(path, { pick: pick as Loaded["pick"], part: pick(answer) });
  while (loaded.size > MAX_LOADED) loaded.delete(loaded.keys().next().value as string);
  if (base) emit({ state: withExtra(base) });
}

type CardAnswer = { client: DeskState["clients"][number]; visits: DeskState["visits"]; offers: DeskState["offers"]; events: DeskState["events"]; conversations: DeskState["conversations"]; opportunities?: DeskState["opportunities"] };
type TalkAnswer = { conversation: DeskState["conversations"][number]; messages: DeskState["messages"]; next?: string | null };
const pickClients = (answer: { clients: DeskState["clients"] }) => ({ clients: answer.clients });
const pickVisits = (answer: { visits: DeskState["visits"] }) => ({ visits: answer.visits });
const pickEvents = (answer: { events: DeskState["events"] }) => ({ events: answer.events });
const pickTalks = (answer: { conversations: DeskState["conversations"] }) => ({ conversations: answer.conversations });
const pickOffers = (answer: { offers: DeskState["offers"] }) => ({ offers: answer.offers });
const pickCard = (card: CardAnswer) => ({ clients: [card.client], visits: card.visits, offers: card.offers, events: card.events, conversations: card.conversations, opportunities: card.opportunities ?? [] });
const pickTalk = (talk: TalkAnswer) => ({ conversations: [talk.conversation], messages: talk.messages });
const oldestOf = <T extends { id: string }>(rows: T[], at: (row: T) => number | undefined) => [...rows].sort((a, b) => (at(a) ?? 0) - (at(b) ?? 0) || (a.id < b.id ? -1 : 1))[0];

/** one page; a server without the pages (an older version) answers 404 — then nothing more is offered, nothing breaks */
async function readPage<T>(path: string): Promise<T | null> {
  const token = deskStore.token();
  if (!token) return null;
  try {
    return await deskCall<T>(path, { token });
  } catch (error) {
    if (error instanceof VisitsError && error.status === 404) return null;
    const code = error instanceof VisitsError ? error.code : "server";
    emit({ error: `Не выполнено: загрузка записей — ${reasons[code] ?? code}.` });
    return null;
  }
}

const cursorFrom = (at: number | undefined, id: string | undefined) => (at !== undefined && id ? `${at}.${id}` : "");
const query = (params: Record<string, string>) => Object.entries(params).filter(([, value]) => value).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");

/** P2-SCALE-001 — the pages of the cabinet, always in the employee's scope (the server decides) */
export const deskPages = {
  /** there may be more rows of this kind on the server (unknown until the first page answered) */
  more: (kind: keyof typeof cursors) => cursors[kind] !== null,
  async searchClients(text: string): Promise<void> {
    const path = `/v1/desk/clients?${query({ q: text, limit: "100" })}`;
    const found = await readPage<{ clients: DeskState["clients"] }>(path);
    if (found) remember(path, pickClients, found);
  },
  async moreClients(): Promise<void> {
    if (cursors.clients === null) return;
    // the first page starts after the oldest card the working set already holds
    const oldest = oldestOf(base?.clients ?? [], (row) => row.updatedAt);
    const path = `/v1/desk/clients?${query({ limit: "100", cursor: cursors.clients ?? cursorFrom(oldest?.updatedAt, oldest?.id) })}`;
    const page = await readPage<{ clients: DeskState["clients"]; next: string | null }>(path);
    if (!page) { cursors.clients = null; return; }
    cursors.clients = page.next;
    remember(path, pickClients, page);
  },
  async card(clientId: string): Promise<void> {
    const path = `/v1/desk/clients/${encodeURIComponent(clientId)}`;
    const card = await readPage<CardAnswer>(path);
    if (!card) return;
    remember(path, pickCard, card);
    // Codex re-audit 02.12.2026: a card answers with its 200 latest offers — the older ones follow by the offer pages of this card
    let cursor: string | null = card.offers.length >= 200 ? cursorFrom(oldestOf(card.offers, (row) => row.at)?.at, oldestOf(card.offers, (row) => row.at)?.id) : null;
    for (let i = 0; cursor && i < 20; i += 1) {
      const more = `/v1/desk/offers?${query({ client: clientId, limit: "100", cursor })}`;
      const page = await readPage<{ offers: DeskState["offers"]; next: string | null }>(more);
      if (!page) break;
      remember(more, pickOffers, page);
      cursor = page.next;
    }
  },
  async moreVisits(): Promise<void> {
    if (cursors.visits === null) return;
    const oldest = oldestOf(base?.visits ?? [], (row) => row.startUtc);
    const path = `/v1/desk/visits?${query({ limit: "100", cursor: cursors.visits ?? cursorFrom(oldest?.startUtc, oldest?.id) })}`;
    const page = await readPage<{ visits: DeskState["visits"]; next: string | null }>(path);
    if (!page) { cursors.visits = null; return; }
    cursors.visits = page.next;
    remember(path, pickVisits, page);
  },
  async moreEvents(): Promise<void> {
    if (cursors.events === null) return;
    // (Codex re-audit round 3) the first page — and the first after a reset — starts from the WORKING SET, never from a loaded page:
    // a dropped middle page would otherwise be skipped for good
    const ids = (base?.events ?? []).map((event) => Number(event.id.slice(1))).filter(Number.isFinite);
    const path = `/v1/desk/events?${query({ limit: "100", cursor: cursors.events ?? (ids.length ? `${Math.min(...ids)}.a` : "") })}`;
    const page = await readPage<{ events: DeskState["events"]; next: string | null }>(path);
    if (!page) { cursors.events = null; return; }
    cursors.events = page.next;
    remember(path, pickEvents, page);
  },
  async moreConversations(): Promise<void> {
    if (cursors.conversations === null) return;
    const oldest = oldestOf(base?.conversations ?? [], (row) => row.updatedAt);
    const path = `/v1/desk/conversations?${query({ limit: "100", cursor: cursors.conversations ?? cursorFrom(oldest?.updatedAt, oldest?.id) })}`;
    const page = await readPage<{ conversations: DeskState["conversations"]; next: string | null }>(path);
    if (!page) { cursors.conversations = null; return; }
    cursors.conversations = page.next;
    remember(path, pickTalks, page);
  },
  /** Codex re-audit 02.12.2026: the offers beyond the working set's newest 500 (the analytics counts them) */
  async moreOffers(): Promise<void> {
    if (cursors.offers === null) return;
    const oldest = oldestOf(base?.offers ?? [], (row) => row.at);
    const path = `/v1/desk/offers?${query({ limit: "100", cursor: cursors.offers ?? cursorFrom(oldest?.at, oldest?.id) })}`;
    const page = await readPage<{ offers: DeskState["offers"]; next: string | null }>(path);
    if (!page) { cursors.offers = null; return; }
    cursors.offers = page.next;
    remember(path, pickOffers, page);
  },
  async conversation(id: string): Promise<void> {
    const path = `/v1/desk/conversations/${encodeURIComponent(id)}`;
    const talk = await readPage<TalkAnswer>(path);
    if (!talk) return;
    remember(path, pickTalk, talk);
    // Codex re-audit 02.12.2026: a dialogue answers with its 2 000 latest messages — the earlier ones follow (up to 10 000 in all)
    let cursor = talk.next ?? null;
    for (let i = 0; cursor && i < 4; i += 1) {
      const more = `${path}?${query({ cursor })}`;
      const page = await readPage<TalkAnswer>(more);
      if (!page) break;
      remember(more, pickTalk, page);
      cursor = page.next ?? null;
    }
  },
};

/* ------------------------------------------------------------------ */
/* «Объявления и продвижение» (OWNER «COMMERCIAL DESK — ADVERTISING      */
/* MANAGEMENT», 07.12.2026) — the section's own record, apart from the   */
/* working set: GET /v1/desk/ads (the server reads 999.md with GETs at   */
/* most once a minute; «refresh» asks it to read again, ≥ 15 s apart)    */
/* ------------------------------------------------------------------ */
/** enquiries counted from the Desk's own dialogues; null on an advert means «never collected» — never shown as zero */
export type AdsCounts = { dialogues: number; clients: number; viewings: number; lastAt: number | null };
export type AdsMapping = { object: string; name: string; unit: string | null; campaign: string | null; lang: string | null; path: string | null };
export type AdsAdvert = {
  key: string; channel: string; id: string; url: string;
  /** in the platform account: null when the platform did not answer (unknown — never «missing») */
  inAccount: boolean | null;
  state: string | null; group: "active" | "awaiting_payment" | "inactive" | null; title: string | null; posted: string | null; expire: string | null; views: number | null;
  ownership: "ours" | "not_ours" | "config" | "unconfirmed"; ownershipBy: string | null; ownershipAt: number | null;
  mapping: AdsMapping | null; intake: boolean;
  /** the hook takes its messages in (OWNER rule 07.12.2026): ownership confirmed by an administrator AND mapped AND intake on — absent on an older server */
  receiving?: boolean;
  enquiries: AdsCounts | null;
  /* PREMIUM REFINEMENT (OWNER, 07.12.2026) — absent on an older server: the section then derives what it can and never calls an advert active */
  postedAt?: number | null; expireAt?: number | null; republishedAt?: number | null;
  category?: AdsCategory | null; subcategory?: AdsCategory | null;
  /** the Desk's three categories: 999's own, or an administrator's correction («manual») */
  kind?: AdsKind | null; kindSource?: "manual" | "platform" | null;
  price?: { value: number; unit: string | null } | null; image?: string | null; area?: { value: number; unit: string } | null; blocked?: string[];
  /** the real activity, apart from the platform's state: «active» only when public + in 999's «active» tab + the end date ahead */
  activity?: AdsActivity | null; activityReason?: string | null;
  /** the administrator's relevance record — apart from ownership */
  relevance?: "current" | "archive" | null; classBy?: string | null; classAt?: number | null; archived?: boolean;
};
export type AdsKind = "realty" | "jobs" | "other";
export type AdsActivity = "active" | "ended" | "awaiting_payment" | "hidden" | "blocked" | "unverified";
export type AdsCategory = { id: string | null; title: string | null; url: string | null };
export type AdsReconcile = { total: number; listed: number; byState: Record<string, number>; publicTab: number | null; publicDateAhead: number; publicDatePassed: number; publicNoDate: number; active: number };
/** the synchronisation with 999.md (P0 09.12.2026): the status from what 999 answered — never from the presence of a key or of stored data */
export type AdsSync = {
  status: "ok" | "auth" | "busy" | "error" | "off" | "never"; httpStatus: number | null; okAt: number | null; attemptAt: number | null; stale: boolean;
  /** the key's account shares no advert with the acknowledged one: an administrator confirms it; nothing is re-bound by it */
  accountChange: { at: number; previous: number; current: number } | null; accountAt: number | null; accountBy: string | null;
};
export type AdsChannel = {
  id: string; name: string; enabled: boolean; connected: boolean; apiOk: boolean | null; balance: number | null; currency: string; fetchedAt: number | null;
  /** absent on an older server */
  sync?: AdsSync;
  webhook: "here" | "elsewhere" | "none" | null; advertsTotal: number | null; mapped: number; intakeOn: number; unconfirmed: number; calls: number;
  /** what 999 reports state by state against its «active» tab and the end dates (absent on an older server) */
  reconcile?: AdsReconcile | null;
};
/** the funnel of the 999 enquiries for a property (absent on an older server) */
export type AdsFunnel = { qualified: number; negotiations: number; won: number; lost: number };
export type AdsAnswer = {
  channels: AdsChannel[]; adverts: AdsAdvert[]; objects: { object: string; name: string | null; adverts: number; enquiries: AdsCounts; funnel?: AdsFunnel }[];
  drafts?: AdsDraft[]; paidOperations?: boolean;
  history: { at: number; staffId: string | null; staffName: string | null; action: string; detail: string | null }[]; canManage: boolean; at: number;
};
/** the section's action labels (sendDesk composes its refusal from them; server-text.ts translates them as parts) */
export const ADS_LABEL = {
  ownership: "подтверждение принадлежности объявления", mapping: "привязка объявления к объекту", intake: "приём обращений по объявлению", bulk: "классификация объявлений",
  edit: "редактирование объявления на 999.md", image: "загрузка фотографии объявления", visibility: "скрытие или показ объявления на 999.md", promotion: "управление продвижением объявления", republish: "перепубликация объявления",
  account: "подтверждение аккаунта 999.md", draftCreate: "создание черновика объявления", draftEdit: "редактирование черновика объявления", draftDelete: "удаление черновика объявления", draftPublish: "публикация черновика объявления",
} as const;
export async function readAds(refresh = false): Promise<{ data: AdsAnswer } | { error: string; status: number }> {
  const token = deskStore.token();
  if (!token) return { error: "session", status: 401 };
  try {
    return { data: await deskCall<AdsAnswer>(`/v1/desk/ads${refresh ? "?refresh=1" : ""}`, { token }) };
  } catch (error) {
    return error instanceof VisitsError ? { error: error.code, status: error.status } : { error: "server", status: 0 };
  }
}

export type AdsEditorImage = { id: string; url: string | null };
export type AdsPromotion = {
  readable: boolean; state: string | null; clickPrice: number | null; dailyLimit: number | null; period: number | null;
  dateEnd: string | null; daysLeft: number | null; totalClicks: number | null;
  budget: { overall: number | null; dailyLimit: number | null; spentToday: number | null } | null;
};
export type AdsEditor = {
  id: string; title: { ro: string; ru: string }; description: { ro: string; ru: string };
  price: { value: number; unit: string | null } | null; images: AdsEditorImage[];
  promotion: AdsPromotion; paidOperations: boolean; fetchedAt: number;
  /** the advert's own area feature (absent on an older server) */
  area?: { value: number; unit: string } | null;
  /** NEXT RELEASE 09.12.2026 (absent on an older server): 999's own state, every documented characteristic with its form, the contacts */
  state?: string | null;
  fields?: AdsField[];
  contacts?: { current: string[] | null; verified: string[] | null };
};
/** one characteristic of the advert's subcategory: its form, its value and — when set — why the Desk does not change it (the 999 cabinet does) */
export type AdsField = {
  id: string; title: { ro: string; ru: string }; kind: "select" | "check" | "number" | "text" | "contacts" | "readonly";
  options: { id: string; title: { ro: string; ru: string } }[] | null; units: string[]; unit: string | null; value: unknown; required: boolean;
  reason: "structure" | "type" | null;
};
/** an earlier version of the advert, kept by the server before each change (newest first; contacts in free text masked) */
export type AdsVersion = {
  at: number; by: string | null; ops: boolean; changed: string[]; title: { ro: string; ru: string }; description: { ro: string; ru: string };
  price: { value: number; unit: string | null } | null; area: { value: number; unit: string | null } | null; images: AdsEditorImage[];
  features: { id: string; value: unknown; unit: string | null }[];
};
export type AdsDraft = {
  id: string; templateId: string; categoryId: string | null; subcategoryId: string | null; offerType: string | null;
  title: { ro: string; ru: string }; description: { ro: string; ru: string };
  price: { value: number; unit: string | null } | null; images: AdsEditorImage[];
  status: "draft" | "publishing" | "unknown" | "published"; publishedId: string | null; lastError: string | null;
  createdAt: number; updatedAt: number; baseFeatureCount: number;
  /** the property (site slug) and offered unit the draft is for, and its area (absent on an older server) */
  object?: string | null; unit?: string | null; area?: { value: number; unit: string } | null;
};

export async function readAdsEditor(id: string): Promise<{ data: AdsEditor } | { error: string; status: number }> {
  const token = deskStore.token();
  if (!token) return { error: "session", status: 401 };
  try {
    return { data: await deskCall<AdsEditor>(`/v1/desk/ads/999-${id}/editor`, { token }) };
  } catch (error) {
    return error instanceof VisitsError ? { error: error.code, status: error.status } : { error: "server", status: 0 };
  }
}

type AdsMutationOptions<T> = { method: "POST" | "PATCH" | "DELETE"; path: string; body?: unknown; label: string; done?: (answer: T) => void; failed?: (code: string) => void };
async function mutateAd<T>(options: AdsMutationOptions<T>): Promise<void> {
  const token = deskStore.token();
  if (!token) { options.failed?.("session"); return; }
  emit({ busy: snapshot.busy + 1 });
  try {
    const answer = await deskCall<T>(options.path, { method: options.method, body: options.body, token });
    emit({ error: "" });
    options.done?.(answer);
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    if (isStepUp(error)) { askStepUp(options.label, () => mutateAd(options)); return; }
    const detail = error instanceof VisitsError && error.detail ? ` · 999.md: ${error.detail.replace(/\.+$/, "")}` : "";
    emit({ error: `Не выполнено: ${options.label} — ${reasons[code] ?? code}${detail}.` });
    options.failed?.(code);
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    recheckNow = true;
    await deskStore.refresh();
  }
}

/** the administrator confirms that the key's account is MEGAPARC's working 999.md account (bindings, clients and history are kept) */
export const confirmAdsAccount = (done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "POST", path: "/v1/desk/ads/account/confirm", body: { confirm: "new-account" }, label: ADS_LABEL.account, done, failed });

export const updateAdsAdvert = (id: string, body: Record<string, unknown>, done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "PATCH", path: `/v1/desk/ads/999-${id}`, body: { ...body, confirm: id }, label: ADS_LABEL.edit, done, failed });

export function uploadAdsImage(id: string, file: File, done: (image: AdsEditorImage) => void, failed?: (code: string) => void): Promise<void> {
  const form = new FormData();
  form.set("file", file, file.name);
  return mutateAd<AdsEditorImage>({ method: "POST", path: `/v1/desk/ads/999-${id}/image`, body: form, label: ADS_LABEL.image, done, failed });
}

export async function readAdsVersions(id: string): Promise<{ data: AdsVersion[] } | { error: string; status: number }> {
  const token = deskStore.token();
  if (!token) return { error: "session", status: 401 };
  try { return { data: (await deskCall<{ versions: AdsVersion[] }>(`/v1/desk/ads/999-${id}/versions`, { token })).versions }; }
  catch (error) { return error instanceof VisitsError ? { error: error.code, status: error.status } : { error: "server", status: 0 }; }
}

/** hide or show the advert on 999.md without deleting it (PUT access_policy — free per the official API) */
export const setAdsVisibility = (id: string, policy: "private" | "public", done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "POST", path: `/v1/desk/ads/999-${id}/visibility`, body: { confirm: id, policy }, label: ADS_LABEL.visibility, done, failed });

export const changeAdsPromotion = (id: string, body: Record<string, unknown>, done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "POST", path: `/v1/desk/ads/999-${id}/promotion`, body: { ...body, confirm: id }, label: ADS_LABEL.promotion, done, failed });

export const republishAdsAdvert = (id: string, done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "POST", path: `/v1/desk/ads/999-${id}/republish`, body: { confirm: id }, label: ADS_LABEL.republish, done, failed });

export async function readAdsDraft(id: string): Promise<{ data: { draft: AdsDraft; paidOperations: boolean } } | { error: string; status: number }> {
  const token = deskStore.token();
  if (!token) return { error: "session", status: 401 };
  try { return { data: await deskCall<{ draft: AdsDraft; paidOperations: boolean }>(`/v1/desk/ads-drafts/${encodeURIComponent(id)}`, { token }) }; }
  catch (error) { return error instanceof VisitsError ? { error: error.code, status: error.status } : { error: "server", status: 0 }; }
}
export const createAdsDraft = (templateId: string, target: { object?: string | null; unit?: string | null }, done: (draft: AdsDraft) => void, failed?: (code: string) => void) =>
  mutateAd<{ draft: AdsDraft }>({ method: "POST", path: "/v1/desk/ads-drafts", body: { templateId, ...(target.object ? { object: target.object } : {}), ...(target.unit ? { unit: target.unit } : {}) }, label: ADS_LABEL.draftCreate, done: (answer) => done(answer.draft), failed });
export const updateAdsDraft = (id: string, body: Record<string, unknown>, done: (draft: AdsDraft) => void, failed?: (code: string) => void) =>
  mutateAd<{ draft: AdsDraft }>({ method: "PATCH", path: `/v1/desk/ads-drafts/${encodeURIComponent(id)}`, body: { ...body, confirm: id }, label: ADS_LABEL.draftEdit, done: (answer) => done(answer.draft), failed });
export function uploadAdsDraftImage(id: string, file: File, done: (draft: AdsDraft) => void, failed?: (code: string) => void): Promise<void> {
  const form = new FormData(); form.set("file", file, file.name);
  return mutateAd<{ draft: AdsDraft }>({ method: "POST", path: `/v1/desk/ads-drafts/${encodeURIComponent(id)}/image`, body: form, label: ADS_LABEL.image, done: (answer) => done(answer.draft), failed });
}
export const deleteAdsDraft = (id: string, done?: () => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean }>({ method: "DELETE", path: `/v1/desk/ads-drafts/${encodeURIComponent(id)}`, label: ADS_LABEL.draftDelete, done, failed });
export const publishAdsDraft = (id: string, done?: (advertId: string) => void, failed?: (code: string) => void) =>
  mutateAd<{ ok: boolean; id: string }>({ method: "POST", path: `/v1/desk/ads-drafts/${encodeURIComponent(id)}/publish`, body: { confirm: id }, label: ADS_LABEL.draftPublish, done: (answer) => done?.(answer.id), failed });

export type DeskCall = { method: "POST" | "PATCH" | "PUT" | "DELETE"; path: string; body?: unknown; label: string };
/** Stage A — one of the employee's sessions as the server lists it (never a token) */
export type DeskDevice = { id: string | null; mode: "cookie" | "bearer"; device: string; createdAt: number; lastSeenAt: number; endsAt: number; current: boolean };

const reasons: Record<string, string> = {
  // «Объявления и продвижение» — the area and the property of an advert (08.12.2026)
  area: "площадь — положительное число м²", area_feature: "у этого объявления нет поля площади на 999.md", text_feature: "у этого объявления нет такого поля текста на 999.md", object: "выберите объект MEGAPARC",
  // the editor's characteristics, contacts and visibility (09.12.2026)
  contacts: "контакты — от одного до трёх номеров, подтверждённых в аккаунте 999.md", features: "характеристики не приняты — проверьте значения", feature: "характеристика не принята — проверьте значение",
  policy: "неизвестное действие видимости",
  // the erase of a 999.md dialogue without a card (Codex P1-999-05)
  linked: "у диалога есть карточка клиента — удалите данные через карточку", not_999: "здесь удаляется только диалог 999.md без карточки",
  forbidden: "у вашей роли нет этого права", slot_taken: "это время уже занято", staff_busy: "сотрудник занят в это время", state: "состояние уже изменилось", not_yet: "просмотр ещё не начался",
  already_accepted: "обращение уже принял другой сотрудник", last_admin: "нельзя оставить кабинет без администратора", protected_admin: "этот администратор защищён настройками сервера", duplicate: "такой Telegram ID или e-mail уже есть",
  receiver: "выберите активного сотрудника, чья роль позволяет принять эту работу", erased: "запись удалена", deleted: "диалог удалён", rate: "слишком много действий подряд — подождите минуту", offline: "нет соединения с сервером",
  unverified: "не удалось проверить доступ в Telegram — повторите позже", no_role: "у вас ещё нет роли",
  // P1-ACC-001 / P1-BIZ-001
  scope: "эта запись закреплена за другим сотрудником", known_client: "этот контакт уже есть в карточке, которую ведёт другой сотрудник: запись не создана — передайте обращение администратору или ответственному сотруднику",
  // Codex re-audit 02.12.2026
  ended: "просмотр уже прошёл — новую дату назначает сотрудник, который ведёт клиента",
  channel: "укажите канал, через который предложение передано клиенту", sent_at: "укажите, когда предложение передано клиенту (не позже текущего момента)",
  // Stage A
  step_up: "нужно подтверждение кодом из Telegram", csrf: "запрос отклонён проверкой безопасности — обновите страницу", bearer_disabled: "этот вход в кабинет отключён — откройте кабинет по новой ссылке",
  // «Объявления и продвижение»
  ownership: "сначала подтвердите, что объявление принадлежит MEGAPARC", mapped: "объявление привязано к объекту — сначала снимите привязку", not_mapped: "объявление не привязано к объекту",
  confirm: "нужно подтверждение администратора — повторите действие", unknown: "объявление не найдено на счёте площадки — обновите данные", ids: "выбрано слишком много объявлений или неверный номер", change: "не выбрано, что изменить",
  platform_busy: "999.md временно ограничил число запросов — повторите через минуту", no_change: "смены аккаунта 999.md не обнаружено", sync_failed: "999.md не ответил — синхронизируйте данные и повторите",
  owner_approval_required: "операция может списать средства и заблокирована до отдельного разрешения OWNER", platform_unavailable: "999.md сейчас не отдаёт данные объявления", platform_unknown: "999.md не подтвердил результат — автоматического повтора не будет", platform_access: "999.md отклонил доступ к объявлению", platform_rejected: "999.md отклонил изменение", platform_response: "999.md вернул неполный ответ", file: "выберите JPEG, PNG или WebP до 10 МБ", images: "проверьте список фотографий", price: "проверьте цену и валюту", titleRo: "проверьте заголовок на румынском", titleRu: "проверьте заголовок на русском", descriptionRo: "проверьте описание на румынском", descriptionRu: "проверьте описание на русском",
  template: "выберите подтверждённое объявление MEGAPARC как основу", drafts_limit: "одновременно можно хранить не более 20 черновиков", drafts_size: "черновики слишком велики — уменьшите число фотографий или полей", draft_state: "черновик уже публикуется, опубликован или требует ручной проверки результата", draft_incomplete: "для публикации заполните тексты, цену и фотографии; категория шаблона должна быть полной",
  not_found: "запись не найдена", telegram: "нужен Telegram ID из цифр, не @имя — или оставьте поле пустым: сотрудник из рабочей группы нажмёт Start у бота MEGAPARC, и карточка появится сама", session: "сеанс завершён — войдите снова",
  // (P3, 10.12.2026) an action on a record made on this screen whose creation the server refused (the band said why at the time)
  unsaved: "запись не сохранена на сервере",
};

/**
 * «Удалить данные клиента» — the administrator, on the client's request: ONE call to the server's erase (the card, its visits, the notices
 * in the group, offers, the journal's texts and the standard erase of every linked dialogue in one batch); the answer is shown as it came,
 * then the working set is read again (the card is gone from it).
 */
export async function eraseClientRemote(clientId: string): Promise<void> {
  const token = deskStore.token();
  if (!token) return;
  emit({ busy: snapshot.busy + 1, error: "", notice: "" });
  try {
    const done = await deskCall<{ erased: boolean; conversations: number }>(`/v1/desk/clients/${clientId}/erase`, { method: "POST", body: {}, token });
    emit({ notice: done.erased ? `Данные клиента удалены; переписок удаляется: ${done.conversations}.` : "" });
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    if (isStepUp(error)) askStepUp("удаление данных клиента", () => eraseClientRemote(clientId));
    else emit({ error: `Не выполнено: удаление данных клиента — ${reasons[code] ?? code}.` });
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    recheckNow = true;
    await deskStore.refresh();
  }
}

/**
 * «Удалить диалог по запросу клиента» — a 999.md client has no window to erase their dialogue themselves (Codex P1-999-05): the
 * administrator does it on their request, for a 999 dialogue without a card (one with a card is erased with its card). ONE call to the
 * server's erase (begun at once, completed by the server); the answer is shown as it came, then the working set is read again.
 */
export async function eraseConversationRemote(conversationId: string): Promise<void> {
  const token = deskStore.token();
  if (!token) return;
  emit({ busy: snapshot.busy + 1, error: "", notice: "" });
  try {
    const done = await deskCall<{ ok: boolean; erasing: boolean }>(`/v1/desk/conversations/${conversationId}/erase`, { method: "POST", body: {}, token });
    emit({ notice: done.ok ? "Диалог 999.md удаляется по запросу клиента: переписка и тема в группе будут удалены сервером." : "" });
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    // Stage A: the erase of client data is a critical action — on a cookie session it waits for the step-up, then runs again
    if (isStepUp(error)) askStepUp("удаление диалога 999.md", () => eraseConversationRemote(conversationId));
    else emit({ error: `Не выполнено: удаление диалога — ${reasons[code] ?? code}.` });
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    recheckNow = true;
    await deskStore.refresh();
  }
}

/**
 * What the calls of one action came to, for the caller that waits for them (the chat's reply): ok with the server's answers in order, or
 * the same worded line the error band shows («Не выполнено: <action> — <reason>.»); waiting — the step-up asked, the calls run after the code.
 */
export type DeskOutcome = { ok: true; answers: unknown[] } | { ok: false; error: string; waiting?: boolean };
const refusal = (label: string, code: string) => `Не выполнено: ${label} — ${reasons[code] ?? code}.`;

/** the calls of one action, in order; then the working set and the loaded pages are read again (on success and on failure) */
export async function sendDesk(calls: DeskCall[]): Promise<DeskOutcome> {
  if (!calls.length) return { ok: true, answers: [] };
  const token = deskStore.token();
  if (!token) return { ok: false, error: refusal(calls[0].label, "session") };
  emit({ busy: snapshot.busy + 1 });
  const answers: unknown[] = [];
  let outcome: DeskOutcome = { ok: true, answers };
  try {
    // (Codex re-audit 02.12.2026: a known contact of a colleague's card is refused by the server — 409 «known_client», shown as an error)
    for (const [index, item] of calls.entries()) {
      try {
        answers.push(await deskCall(item.path, { method: item.method, body: item.body ?? (item.method === "DELETE" ? undefined : {}), token }));
      } catch (error) {
        // Stage A: a critical call waits for the step-up — after the code only the calls not yet done run again
        if (isStepUp(error)) {
          askStepUp(item.label, async () => { await sendDesk(calls.slice(index)); });
          outcome = { ok: false, error: refusal(item.label, "step_up"), waiting: true };
          return outcome;
        }
        throw error;
      }
    }
    emit({ error: "" });
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    outcome = { ok: false, error: refusal(calls[0].label, code) };
    emit({ error: outcome.error });
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    recheckNow = true;
    await deskStore.refresh();
  }
  return outcome;
}

/**
 * (P3, 10.12.2026) an action the cabinet cannot send — it names a record made on this screen the server has not saved — is said in the
 * error band like a refusal of the server (never dropped in silence), and the working set is read again: the screen shows what the server holds
 */
export async function refuseDesk(label: string, code: string): Promise<DeskOutcome> {
  const outcome: DeskOutcome = { ok: false, error: refusal(label, code) };
  emit({ error: outcome.error });
  recheckNow = true;
  await deskStore.refresh();
  return outcome;
}

/* ------------------------------------------------------------------ */
/* LinkedIn — the second promotion channel (commercial-desk/linkedin.tsx) */
/* ------------------------------------------------------------------ */

/** a request of the LinkedIn workspace: the answer, or the refusal's code for the caller to word (step-up: the code is asked and the request runs again, `after` gets its answer) */
export type DeskAnswer<T> = { data: T } | { error: string; status: number; waiting?: boolean; body?: Record<string, unknown> | null };
export async function deskRequest<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown, label = "LinkedIn", after?: (answer: DeskAnswer<T>) => void): Promise<DeskAnswer<T>> {
  const token = deskStore.token();
  if (!token) return { error: "session", status: 401 };
  try {
    return { data: await deskCall<T>(path, { method, body: body ?? (method === "GET" || method === "DELETE" ? undefined : {}), token }) };
  } catch (error) {
    if (isStepUp(error)) {
      askStepUp(label, async () => { const again = await deskRequest<T>(method, path, body, label, after); after?.(again); });
      return { error: "step_up", status: 403, waiting: true };
    }
    return error instanceof VisitsError ? { error: error.code, status: error.status, body: error.body ?? null } : { error: "server", status: 0 };
  }
}
