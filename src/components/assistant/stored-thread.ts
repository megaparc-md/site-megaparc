import { StoreUnavailable, erasedHere, readWithin, withStore } from "@/components/assistant/live-store";
import type { AssistantAnswers, AssistantTurn } from "@/components/assistant/types";
import { locales, type SiteLocale } from "@/lib/site-data";

/**
 * MEGAPARC COMMERCIAL ASSISTANT — the thread this browser tab keeps between pages (sessionStorage, per language), and the rule
 * that no tab keeps the texts of a conversation the browser no longer holds (P1-W of the site integration B, 30.11).
 *
 * A stored thread records the conversation it belongs to (`conv`): its live lines and the guided choices sent with it. A thread
 * of a conversation is dropped from every tab — the thread, the unsent text and the «continue the chat» mark — as soon as:
 *   1. the visitor's erase is confirmed (the record of that conversation leaves the browser's store);
 *   2. the browser no longer holds that conversation for any other reason (another tab started a new one, or let it go);
 *   3. the server answers that the conversation no longer exists (401 / 410: its term ran out, an administrator erased the
 *      client, a manual cleanup) — `letGo`.
 * Tabs whose window is closed are swept by the launcher on every page and on every change another tab announces; an open window
 * clears its own thread (assistant-panel.tsx). A thread without a conversation (the guided assistant only) is never dropped.
 */

export type StoredThread = { path: string; turns: AssistantTurn[]; answers: AssistantAnswers; conv: string | null };

export const threadKey = (locale: SiteLocale) => `mca:v1:${locale}`;
/** the text typed and not sent: kept while the window is minimised (this browser tab only) */
export const draftKey = (locale: SiteLocale) => `mca:v1:draft:${locale}`;
/** the window was minimised with a conversation in it (this browser tab, per language) */
export const minKey = (locale: SiteLocale) => `mca:v1:min:${locale}`;

/** the lines of a talk with the managers: what the visitor sent, what an employee answered, the system lines */
export const liveTurn = (turn: AssistantTurn) => turn.from === "manager" || turn.from === "system" || (turn.from === "visitor" && Boolean(turn.live));

/** a thread written by the earlier build (no `conv`) that holds live lines: its conversation is unknown, so it is dropped */
const LEGACY = Symbol("legacy");

function parse(locale: SiteLocale): Partial<StoredThread> | null {
  try {
    const raw = window.sessionStorage.getItem(threadKey(locale));
    return raw ? (JSON.parse(raw) as Partial<StoredThread>) : null;
  } catch {
    return null;
  }
}

/** the conversation a stored thread belongs to: an id, null (none), LEGACY, or undefined (no stored thread) */
function boundOf(locale: SiteLocale): string | null | typeof LEGACY | undefined {
  const value = parse(locale);
  if (!value || !Array.isArray(value.turns)) return undefined;
  if (typeof value.conv === "string" && value.conv) return value.conv;
  if (value.conv === null) return null;
  return value.turns.some(liveTurn) ? LEGACY : null;
}

/** the stored thread of this language, if it can be shown (a thread of the earlier build with live lines is dropped here) */
export function readThread(locale: SiteLocale): StoredThread | null {
  const value = parse(locale);
  if (!value || !Array.isArray(value.turns) || !value.turns.length) return null;
  if (boundOf(locale) === LEGACY) {
    drop(locale);
    return null;
  }
  return { path: String(value.path ?? ""), turns: value.turns, answers: value.answers ?? {}, conv: typeof value.conv === "string" ? value.conv : null };
}

function drop(locale: SiteLocale): void {
  try {
    window.sessionStorage.removeItem(threadKey(locale));
    window.sessionStorage.removeItem(draftKey(locale));
    window.sessionStorage.removeItem(minKey(locale));
  } catch {
    /* storage blocked: nothing is stored either */
  }
}

/** drops every stored thread of `id` in this tab; returns the languages dropped */
export function dropThreadsOf(id: string): SiteLocale[] {
  const dropped = locales.filter((locale) => boundOf(locale) === id);
  dropped.forEach(drop);
  return dropped;
}

/**
 * Drops the stored threads of conversations this browser no longer holds (1 and 2 above). The record is read once, bounded:
 * a store that does not answer in time decides nothing (the next sweep tries again); a browser where IndexedDB cannot be used
 * holds no conversation. Returns the languages dropped.
 */
export async function dropGoneThreads(): Promise<SiteLocale[]> {
  const bound = locales.map((locale) => [locale, boundOf(locale)] as const).filter((entry): entry is readonly [SiteLocale, string | typeof LEGACY] => Boolean(entry[1]));
  if (!bound.length) return [];
  let held: string | null;
  try {
    held = (await readWithin())?.id ?? null;
  } catch (error) {
    if (!(error instanceof StoreUnavailable)) return [];
    held = null;
  }
  const dropped: SiteLocale[] = [];
  for (const [locale, conv] of bound) {
    // read again: the window of this tab may have written a newer thread meanwhile — only the thread that was judged leaves
    if (boundOf(locale) !== conv) continue;
    if (conv === LEGACY || conv !== held || erasedHere(conv)) {
      drop(locale);
      dropped.push(locale);
    }
  }
  return dropped;
}

/**
 * The server answered that the conversation no longer exists (3 above): this browser lets it go — its record (refused while an
 * erase is recorded: the window that follows the erase decides) and every stored thread of it in this tab. The other tabs follow
 * the change of the record; their threads are dropped even if the store cannot be changed now. Returns the languages dropped.
 */
export async function letGo(id: string): Promise<SiteLocale[]> {
  const now = await readWithin().catch(() => undefined);
  // an erase recorded meanwhile (another tab asked for it): a 410 is its own answer — the erase decides, not this
  if (now?.id === id && now.erasing) return [];
  await withStore((store, signal) => store.forget(id, signal)).catch(() => null);
  return dropThreadsOf(id);
}
