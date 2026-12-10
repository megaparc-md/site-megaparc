"use client";

import { useSyncExternalStore } from "react";
import { deskStore, serverMode } from "@/components/visit-planner/remote";
import { loadState, onStateChange, saveState, type DeskState } from "@/components/visit-planner/store";

/**
 * The demonstration record, the clock and the page address as external stores — the planner and the cabinet render from them and
 * never copy them into component state, so a change made in another tab (an employee confirms a request) is seen at once.
 */
const KEY = "megaparc:visit-demo:v1";
let cachedRaw: string | null = null;
let cachedState: DeskState | null = null;

function readState(): DeskState | null {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { raw = null; }
  // a blocked storage reads as null: the record then lives in memory for the life of the page
  if (cachedState && (raw === cachedRaw || raw === null)) return cachedState;
  const state = loadState(Date.now());
  try { cachedRaw = window.localStorage.getItem(KEY); } catch { cachedRaw = null; }
  cachedState = state;
  return cachedState;
}

/** the record of the cabinet: the server's working set in the working mode, the browser's demonstration otherwise; null while the page is still server HTML */
export function useDeskState(): DeskState | null {
  return useSyncExternalStore(serverMode ? deskStore.subscribe : onStateChange, serverMode ? () => deskStore.get().state : readState, () => null);
}

/** the session, the error and the pending actions of the working mode */
export function useDeskRemote() {
  return useSyncExternalStore(deskStore.subscribe, deskStore.get, deskStore.get);
}

/** write a new record: storage first, then every open view is told */
export function commit(next: DeskState) {
  // the working mode: the optimistic state on the screen — the action itself was sent by actions.ts
  if (serverMode) return deskStore.optimistic(next);
  cachedState = next;
  cachedRaw = JSON.stringify(next);
  saveState(next);
}

let nowCache = 0;
const tickers = new Set<() => void>();
let timer: number | null = null;

function subscribeClock(listener: () => void) {
  tickers.add(listener);
  if (timer === null) timer = window.setInterval(() => { nowCache = Date.now(); tickers.forEach((tick) => tick()); }, 30_000);
  return () => {
    tickers.delete(listener);
    if (!tickers.size && timer !== null) { window.clearInterval(timer); timer = null; }
  };
}

/** the current instant, refreshed twice a minute (0 while the page is still server HTML) */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, () => { if (!nowCache) nowCache = Date.now(); return nowCache; }, () => 0);
}

const ADDRESS = "megaparc:visit-address";

function subscribeAddress(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener(ADDRESS, listener);
  return () => { window.removeEventListener("popstate", listener); window.removeEventListener("hashchange", listener); window.removeEventListener(ADDRESS, listener); };
}

/** the query string of the page («?r=…&src=tour»); empty in server HTML */
export function useQuery(): string {
  return useSyncExternalStore(subscribeAddress, () => window.location.search, () => "");
}

/** the fragment of the page («#calendar»); empty in server HTML */
export function useHash(): string {
  return useSyncExternalStore(subscribeAddress, () => window.location.hash, () => "");
}

/** change the query or the fragment without a navigation */
export function setAddress(update: { query?: Record<string, string | null>; hash?: string; push?: boolean }) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(update.query ?? {})) { if (value === null) url.searchParams.delete(key); else url.searchParams.set(key, value); }
  if (update.hash !== undefined) url.hash = update.hash;
  // push: a step the visitor may go back from (a section of the cabinet's navigation); otherwise the address is only corrected in place
  if (update.push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(ADDRESS));
}
