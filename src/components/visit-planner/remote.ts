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
 */
export const VISITS_ENDPOINT = (process.env.NEXT_PUBLIC_VISITS_ENDPOINT ?? "").replace(/\/+$/, "");
export const serverMode = VISITS_ENDPOINT.length > 0;
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export class VisitsError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${VISITS_ENDPOINT}${path}`, {
      method: init.method ?? "GET", credentials: "omit", cache: "no-store",
      headers: { ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}), ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new VisitsError(0, "offline");
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok) throw new VisitsError(response.status, data?.error ?? "server");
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
export type RemoteDeskState = DeskState & { me: DeskMe };

const TOKEN_KEY = "megaparc:desk:session";
const readToken = () => { try { return window.sessionStorage.getItem(TOKEN_KEY); } catch { return null; } };
const writeToken = (token: string | null) => { try { if (token) window.sessionStorage.setItem(TOKEN_KEY, token); else window.sessionStorage.removeItem(TOKEN_KEY); } catch { /* the tab keeps it in memory */ } };

type DeskSnapshot = { state: RemoteDeskState | null; phase: "signed-out" | "loading" | "ready"; error: string; notice: string; busy: number };
let snapshot: DeskSnapshot = { state: null, phase: "signed-out", error: "", notice: "", busy: 0 };
let memoryToken: string | null = null;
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
  token: () => memoryToken ?? readToken(),
  /** the code of the bot's link (in the fragment «#code=…») becomes a session; the code leaves the address at once */
  async start(): Promise<void> {
    const code = window.location.hash.match(/(?:^#|&)code=([A-Za-z0-9_-]{20,64})/)?.[1];
    if (code) {
      const rest = window.location.hash.replace(/^#/, "").split("&").filter((part) => part && !part.startsWith("code=")).join("&");
      window.history.replaceState(null, "", window.location.pathname + window.location.search + (rest ? `#${rest}` : ""));
      emit({ phase: "loading", error: "" });
      try {
        const session = await call<{ token: string }>("/v1/desk/session", { method: "POST", body: { code } });
        memoryToken = session.token;
        writeToken(session.token);
      } catch (error) {
        const code = error instanceof VisitsError ? error.code : "";
        emit({ phase: "signed-out", error: access[code] ?? (error instanceof VisitsError && error.status === 401 ? "Ссылка для входа недействительна или уже использована. Запросите новую командой /desk у бота MEGAPARC." : "Не удалось войти. Проверьте соединение и запросите новую ссылку.") });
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
      const state = await call<RemoteDeskState>("/v1/desk/state", { token });
      emit({ state, phase: "ready" });
    } catch (error) {
      // a member without a role keeps the session: once an administrator gives the role, reloading the page opens the cabinet
      if (error instanceof VisitsError && error.status === 403 && error.code === "no_role") { emit({ phase: "signed-out", state: null, error: access.no_role }); return; }
      if (error instanceof VisitsError && error.status === 401) { memoryToken = null; writeToken(null); emit({ phase: "signed-out", state: null, error: access[error.code] ?? "Сессия закончилась или доступ отключён. Запросите новую ссылку командой /desk." }); return; }
      emit({ error: "Сервер не ответил — данные на экране могут быть неактуальны." });
    }
  },
  async signOut(): Promise<void> {
    const token = deskStore.token();
    if (token) await call("/v1/desk/session", { method: "DELETE", token }).catch(() => undefined);
    memoryToken = null;
    writeToken(null);
    emit({ phase: "signed-out", state: null, error: "" });
  },
  /** the optimistic state on the screen at once; the server's answer decides */
  optimistic(state: DeskState) { if (snapshot.state) emit({ state: { ...state, me: snapshot.state.me } }); },
  clearError() { emit({ error: "", notice: "" }); },
};

export type DeskCall = { method: "POST" | "PATCH" | "PUT" | "DELETE"; path: string; body?: unknown; label: string };

const reasons: Record<string, string> = {
  forbidden: "у вашей роли нет этого права", slot_taken: "это время уже занято", staff_busy: "сотрудник занят в это время", state: "состояние уже изменилось", not_yet: "просмотр ещё не начался",
  already_accepted: "обращение уже принял другой сотрудник", last_admin: "нельзя оставить кабинет без администратора", protected_admin: "этот администратор защищён настройками сервера", duplicate: "такой Telegram ID или e-mail уже есть",
  receiver: "выберите активного сотрудника", erased: "запись удалена", deleted: "диалог удалён", rate: "слишком много действий подряд — подождите минуту", offline: "нет соединения с сервером",
  unverified: "не удалось проверить доступ в Telegram — повторите позже", no_role: "у вас ещё нет роли",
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
    const done = await call<{ erased: boolean; conversations: number }>(`/v1/desk/clients/${clientId}/erase`, { method: "POST", body: {}, token });
    emit({ notice: done.erased ? `Данные клиента удалены; переписок удаляется: ${done.conversations}.` : "" });
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    emit({ error: `Не выполнено: удаление данных клиента — ${reasons[code] ?? code}.` });
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    await deskStore.refresh();
  }
}

/** the calls of one action, in order; then the working set is read again (on success and on failure) */
export async function sendDesk(calls: DeskCall[]): Promise<void> {
  const token = deskStore.token();
  if (!token || !calls.length) return;
  emit({ busy: snapshot.busy + 1 });
  try {
    for (const item of calls) await call(item.path, { method: item.method, body: item.body ?? (item.method === "DELETE" ? undefined : {}), token });
    emit({ error: "" });
  } catch (error) {
    const code = error instanceof VisitsError ? error.code : "server";
    emit({ error: `Не выполнено: ${calls[0].label} — ${reasons[code] ?? code}.` });
  } finally {
    emit({ busy: Math.max(0, snapshot.busy - 1) });
    await deskStore.refresh();
  }
}
