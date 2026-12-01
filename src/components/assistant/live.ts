import type { SiteLocale } from "@/lib/site-data";

/**
 * MEGAPARC COMMERCIAL ASSISTANT — the live channel (OWNER «TELEGRAM FIRST · TWO-WAY COMMUNICATION», 2026-11-24).
 *
 *   this chat window  ⇄  the assistant server (server/assistant — a Cloudflare Worker)  ⇄  the managers' Telegram group
 *
 * The site stays static. The window knows one public address — `NEXT_PUBLIC_ASSISTANT_ENDPOINT` — and nothing secret:
 * the bot's token and every key live on the server. Without the address the assistant works exactly as the guided
 * prototype did (no live chat is offered or implied).
 *
 * A conversation belongs to this browser: its id and its secret token are kept in IndexedDB (live-store.ts — with the read mark and
 * an erase still to confirm), so the dialogue is there again after a reload or the next visit; the messages shown and the draft are
 * kept in this tab's sessionStorage (stored-thread.ts) and leave every tab once the conversation is erased or gone. localStorage
 * holds only the chat's service marks (no contacts, no texts). The visitor can erase it from the server at any time.
 */
export const LIVE_ENDPOINT = (process.env.NEXT_PUBLIC_ASSISTANT_ENDPOINT ?? "").replace(/\/+$/, "");
export const liveConfigured = LIVE_ENDPOINT.length > 0;

export type LiveStatus = { live: boolean; open: boolean | null; telegram: string | null; challenge: boolean; siteKey?: string | null; maxFile: number; maxText: number; retentionDays: number };
export type LiveFile = { name: string; mime: string; size: number };
export type LiveMessage = {
  id: number;
  from: "visitor" | "manager" | "system";
  kind: "text" | "photo" | "document" | "event";
  text: string;
  file: LiveFile | null;
  author: string | null;
  channel: "site" | "telegram";
  clientId: string | null;
  delivery: "pending" | "done" | "failed";
  at: number;
};
export type LiveState = { status: "open" | "closed"; manager: string | null; open: boolean | null; telegram: string | null; linked: boolean };
/** `erasing`: when the visitor asked to erase it — the erase request of the browser's store (live-store.ts) until the server confirms it (200) */
export type LiveSession = { id: string; token: string; seen: number; erasing?: number };
export type LivePage = { path: string; name: string | null; url: string; key: string };

export class LiveError extends Error {
  constructor(
    public status: number,
    public code: string,
    /** seconds — the server's Retry-After of a temporary refusal (429 / 503), when it gave one */
    public retryAfter?: number,
  ) {
    super(code);
  }
}

/**
 * The key of one message — sent again with the message when its answer was lost, so the server stores it (and, for the first
 * message, opens the conversation) once. A random UUID where the browser has one; the server accepts it as the key of a repeat.
 */
export const newClientId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** the status answers within this, or the window goes on without it */
const STATUS_MS = 8_000;
/** opening a conversation answers within this — the browser-wide lock it is made under is never held longer */
const OPEN_MS = 20_000;
/** a message answers within this (the window then marks it «not sent» and offers it again) */
const SEND_MS = 20_000;
/** a file (sent, sent again, or downloaded) answers within this */
const FILE_MS = 60_000;
/** the one-time Telegram link and the Turnstile script answer within this */
const LINK_MS = 10_000;

async function call<T>(path: string, init: RequestInit & { token?: string; timeoutMs?: number } = {}): Promise<T> {
  const { token, timeoutMs, signal, ...rest } = init;
  // a deadline of its own (the request and its body), joined with the caller's signal
  const stop = timeoutMs ? new AbortController() : null;
  const timer = stop ? window.setTimeout(() => stop.abort(), timeoutMs) : 0;
  const relay = () => stop?.abort();
  if (stop && signal) {
    if (signal.aborted) stop.abort();
    else signal.addEventListener("abort", relay, { once: true });
  }
  try {
    let response: Response;
    try {
      response = await fetch(`${LIVE_ENDPOINT}${path}`, { ...rest, signal: stop ? stop.signal : signal, headers: { ...(rest.body && !(rest.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(rest.headers ?? {}) }, credentials: "omit" });
    } catch {
      throw new LiveError(0, "offline");
    }
    const data = (await response.json().catch(() => null)) as (T & { error?: string; retryAfter?: number }) | null;
    if (!response.ok) throw new LiveError(response.status, data?.error ?? "server", typeof data?.retryAfter === "number" ? data.retryAfter : Number(response.headers.get("Retry-After")) || undefined);
    return data as T;
  } finally {
    if (stop) {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", relay);
    }
  }
}

let statusCache: Promise<LiveStatus> | null = null;
/** Is the chat connected to the managers, and are they in working hours (null = no hours are stated). */
export function liveStatus(fresh = false): Promise<LiveStatus> {
  if (!statusCache || fresh)
    statusCache = call<LiveStatus>("/v1/status", { timeoutMs: STATUS_MS }).catch((error) => {
      statusCache = null;
      throw error;
    });
  return statusCache;
}

/* ------------------------------------------------------------------ */
/* Cloudflare Turnstile — only when the server asks for it (/v1/status: challenge + siteKey), only for the first message    */
/* ------------------------------------------------------------------ */

type TurnstileApi = { render(container: HTMLElement, options: Record<string, unknown>): string; execute(widget: string): void; remove(widget: string): void };
let turnstileScript: Promise<TurnstileApi> | null = null;

function turnstile(): Promise<TurnstileApi> {
  const ready = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;
  if (ready()) return Promise.resolve(ready()!);
  if (!turnstileScript)
    turnstileScript = new Promise<TurnstileApi>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      // the script answers within LINK_MS, or the window says the chat is temporarily unavailable (never an endless wait)
      const timer = window.setTimeout(() => reject(new LiveError(503, "challenge_unavailable")), LINK_MS);
      script.onload = () => {
        window.clearTimeout(timer);
        if (ready()) resolve(ready()!);
        else reject(new LiveError(503, "challenge_unavailable"));
      };
      script.onerror = () => {
        window.clearTimeout(timer);
        reject(new LiveError(503, "challenge_unavailable"));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      turnstileScript = null;
      throw error;
    });
  return turnstileScript;
}

/**
 * A single-use token for opening a conversation. The check runs invisibly; Cloudflare shows its small widget (above the page,
 * at the bottom centre) only when it needs the visitor to confirm — no element of the chat window changes.
 */
async function challengeToken(siteKey: string): Promise<string> {
  const api = await turnstile();
  return new Promise<string>((resolve, reject) => {
    const host = document.createElement("div");
    host.setAttribute("style", "position:fixed;z-index:2147483647;left:50%;bottom:16px;transform:translateX(-50%)");
    document.body.appendChild(host);
    let widget = "";
    let done = false;
    const finish = (token: string | null, code = "challenge_unavailable") => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      try {
        if (widget) api.remove(widget);
      } catch {
        /* already gone */
      }
      host.remove();
      if (token) resolve(token);
      else reject(new LiveError(code === "challenge_failed" ? 403 : 503, code));
    };
    const timer = window.setTimeout(() => finish(null), 60_000);
    widget = api.render(host, {
      sitekey: siteKey,
      action: "open_conversation",
      appearance: "interaction-only",
      execution: "execute",
      callback: (token: string) => finish(token),
      "error-callback": () => finish(null, "challenge_failed"),
      "expired-callback": () => finish(null, "challenge_failed"),
      "timeout-callback": () => finish(null),
    });
    api.execute(widget);
  });
}

/**
 * What opening a conversation needs first — made BEFORE the browser-wide lock (a visitor may take a while with a challenge):
 * the server's status and, when it asks for one, a Turnstile token.
 */
export async function openChallenge(): Promise<string | undefined> {
  const status = await liveStatus().catch(() => null);
  return status?.challenge && status.siteKey ? challengeToken(status.siteKey) : undefined;
}

/** opens the conversation — answered within OPEN_MS (the lock it is made under is never held longer) */
export function openConversation(input: { locale: SiteLocale; page: LivePage; scenario: string[]; text: string; clientId: string; name: string; phone: string; email: string }, challenge?: string) {
  return call<{ id: string; token: string; code: string; messages: LiveMessage[]; state: LiveState }>("/v1/conversations", { method: "POST", body: JSON.stringify({ ...input, website: "", ...(challenge ? { challenge } : {}) }), timeoutMs: OPEN_MS });
}

export const sendText = (session: LiveSession, input: { text: string; clientId: string; page: LivePage }) =>
  call<{ message: LiveMessage }>(`/v1/conversations/${session.id}/messages`, { method: "POST", token: session.token, body: JSON.stringify(input), timeoutMs: SEND_MS });

export function sendFile(session: LiveSession, file: File, clientId: string) {
  const form = new FormData();
  form.set("file", file);
  form.set("clientId", clientId);
  return call<{ message: LiveMessage }>(`/v1/conversations/${session.id}/files`, { method: "POST", token: session.token, body: form, timeoutMs: FILE_MS });
}

/** what arrived since message `after`; `signal` aborts it (the poll stops — an erase began, the window closed) */
export const fetchEvents = (session: LiveSession, after: number, signal?: AbortSignal) =>
  call<{ messages: LiveMessage[]; unsettled: { id: number; delivery: "pending" | "failed" }[]; state: LiveState }>(`/v1/conversations/${session.id}/events?after=${after}`, { token: session.token, signal });

/** A file of the conversation as a blob (the token travels in a header, never in an address). */
export async function fetchFile(session: LiveSession, messageId: number): Promise<Blob> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), FILE_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${LIVE_ENDPOINT}/v1/conversations/${session.id}/files/${messageId}`, { headers: { Authorization: `Bearer ${session.token}` }, credentials: "omit", signal: stop.signal });
    } catch {
      throw new LiveError(0, "offline");
    }
    if (!response.ok) throw new LiveError(response.status, "file_unavailable");
    return await response.blob().catch(() => {
      throw new LiveError(0, "offline");
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export const telegramLink = (session: LiveSession) => call<{ url: string }>(`/v1/conversations/${session.id}/telegram`, { method: "POST", token: session.token, timeoutMs: LINK_MS });

/**
 * The server's answer to an erase: 200 `{ deleted: true, telegramCopy }` — nothing of it is on the server any more, the copy in
 * the managers' Telegram group is «pending» (its removal job runs) · «done» · «none»; 202 `{ deleted: false, erasing: true }` —
 * begun, completed by the server itself within a bounded time. The same DELETE repeated within 24 hours answers the same.
 */
export type EraseAnswer = { deleted: true; telegramCopy: "pending" | "done" | "none" } | { deleted: false; erasing: true };

/** one erase request: aborted by `signal` (the window closes) or after ERASE_CALL_MS, whichever comes first — never hangs */
const ERASE_CALL_MS = 10_000;
export function eraseConversation(session: LiveSession, signal?: AbortSignal): Promise<EraseAnswer> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), ERASE_CALL_MS);
  const relay = () => stop.abort();
  signal?.addEventListener("abort", relay, { once: true });
  return call<EraseAnswer>(`/v1/conversations/${session.id}`, { method: "DELETE", token: session.token, signal: stop.signal }).finally(() => {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", relay);
  });
}

export const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
