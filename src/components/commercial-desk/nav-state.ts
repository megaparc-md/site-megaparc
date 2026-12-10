"use client";

import { useCallback, useMemo } from "react";
import { setAddress, useQuery } from "@/components/visit-planner/use-store";

/**
 * COMMERCIAL DESK — the address of a view (Desk v2 · V2-1, 10.12.2026). A section is the fragment (#marketing); what the employee chose
 * inside it — a tab, a view, a filter — is the query (?tab=budgets#marketing), so a link can be shared, a step back returns to it and a
 * tile of «Главная» opens the section already filtered.
 *
 * The link contract (sent to 6f for GET /v1/desk/executive, 10.12.2026): `link = { section, filters }` → `?<filters>#<section>`; a
 * filter key a section does not know is ignored; common `days=7|30|90`.
 */
export type DeskLink = { section: string; filters?: Record<string, string> };

/** the query keys of views and filters — cleared when the employee moves to another section from the navigation */
export const VIEW_KEYS: Record<string, null> = {
  // the part of a merged section (Обращения · Календарь · Команда · Каналы привлечения) and the keys of «Вакансии» (22)
  part: null, vstatus: null, approval: null, vacancy: null,
  tab: null, view: null, promo: null, days: null, scope: null, kind: null, overdue: null, status: null, age: null, stage: null, segment: null,
  owner: null, stalled: null, date: null, staff: null, object: null, channel: null, source: null, actor: null, action: null,
  sort: null,
  // «Маркетинг и финансы» (R2): the ledger's and the budgets' filters — a budget, a campaign, a currency
  currency: null, budget: null, campaign: null,
  // «Риелторы и партнёры» (R2): the referred clients by partner and by attribution
  partner: null, attribution: null,
  unit: null, area: null, category: null, reason: null, origin: null, deal: null,
  // «Активный поиск» (0b): who found the company and the list it came from
  initiator: null, list: null,
};

/** the address of a link, for an <a href> (a click with a modifier opens it in a new tab) */
export function deskHref(link: DeskLink): string {
  const query = new URLSearchParams(Object.entries(link.filters ?? {}).filter(([, value]) => value !== "")).toString();
  return `${query ? `?${query}` : "?"}#${link.section}`;
}

/** open a link: the section with its filters; the earlier view and filters are cleared, the records over the page stay closed */
export function openLink(link: DeskLink, recordKeys: Record<string, null> = {}) {
  const filters = Object.fromEntries(Object.entries(link.filters ?? {}).filter(([, value]) => value !== ""));
  setAddress({ hash: link.section, query: { ...recordKeys, ...VIEW_KEYS, ...filters }, push: true });
}

/**
 * One query key as the state of a view: its value when it is one of `allowed`, `fallback` otherwise; setting it writes the address in
 * place (a tab is not a step back), setting the fallback removes the key — the plain address stays plain.
 * @example const [tab, setTab] = useQueryParam("tab", TABS, "overview");
 */
export function useQueryParam<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (next: T) => void] {
  const query = useQuery();
  const value = useMemo(() => {
    const raw = new URLSearchParams(query).get(key);
    return raw !== null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
  }, [query, key, allowed, fallback]);
  const set = useCallback((next: T) => setAddress({ query: { [key]: next === fallback ? null : next } }), [key, fallback]);
  return [value, set];
}

/** a free-form filter of the address (a property, an employee, a date); null when absent */
export function useQueryValue(key: string): string | null {
  const query = useQuery();
  return useMemo(() => new URLSearchParams(query).get(key), [query, key]);
}
