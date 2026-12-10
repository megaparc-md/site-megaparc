import type { IconName } from "@/components/commercial-desk/icons";

/**
 * COMMERCIAL DESK — the one reader of the deadlines answer (session 86 / 4c, r5 @ 7e96b855: GET /v1/desk/deadlines[?summary=1]). Pure: no
 * React, no request. r5 shape: `tiles` (counters; `balanceLow` a flag, null without fin.read), `top` (summary, ≤ 5) or `items` (full) +
 * `channelNotices` (the channel balance notices, fin.read only) + `sync`; an item names its `object` (slug), its `responsible` people, its
 * `nextAction` code, `attention[]` codes, `verified` (true only for source "api"), money only with fin.read (`cost`, `budget` — the keys are
 * absent otherwise). The first draft's keys (`attention` counters object, `finance`, `doneAt` / `doneByName`, `nextAction.params`) are
 * still read where they cost nothing. An absent or null counter is not shown (never 0); a failed or contradictory platform reading is
 * `unconfirmed`, never «disabled».
 */
export type Category = "publicationEnding" | "promotionEnding" | "disabled" | "renewalApproval" | "topupNeeded" | "overdueAction";
export type Focus = Category | "unconfirmed" | null;

export const ORDER: Category[] = ["publicationEnding", "promotionEnding", "disabled", "renewalApproval", "topupNeeded", "overdueAction"];
/** the codes of `item.attention[]` → the Desk's categories («unconfirmed» is its own status, kept apart) */
const CODE: Record<string, Category> = {
  publication_soon: "publicationEnding", promotion_soon: "promotionEnding", disabled: "disabled",
  renewal_to_approve: "renewalApproval", balance_low: "topupNeeded", owner_overdue: "overdueAction",
};
/** the counters of the summary: r5 `tiles` or the first draft's `attention` object — the first key present wins */
const TILE: Record<Category, string[]> = {
  publicationEnding: ["publicationSoon", "publicationEnding"], promotionEnding: ["promotionSoon", "promotionEnding"], disabled: ["disabled"],
  renewalApproval: ["renewalToApprove", "renewalApproval"], topupNeeded: ["balanceLow", "topupNeeded"], overdueAction: ["ownerOverdue", "overdueAction"],
};
export const ICON: Record<Category, IconName> = {
  publicationEnding: "calendar", promotionEnding: "megaphone", disabled: "ban", renewalApproval: "flag", topupNeeded: "alert", overdueAction: "hourglass",
};

type Done = { at: number | null; by: string | null; note: string | null };
export type DlNotice = {
  id: string; channel: string | null; threshold: string; delivery: string | null; at: number | null; done: Done | null;
  /** this notice passes an earlier one up (r5 `escalates`; the draft's `escalatedBy`) */
  escalated: boolean;
  /** the time to mark it done has passed without a mark — it is passed up */
  overdue: boolean;
  audience: string | null; canDone: boolean;
};
type Amount = { minor: number | null; currency: string };
export type DlFinance = { cost: (Amount & { basis: string | null }) | null; budget: (Amount & { status: string }) | null };
export type DlItem = {
  id: string;
  kind: "publication" | "promotion";
  service: string | null;
  channel: string;
  /** the property's slug (r5 `object`) — the screen names it; `objectName` only if a server ever sends one */
  objectId: string | null;
  objectName: string | null;
  campaignName: string | null;
  extRef: string | null;
  endsAt: number | null;
  endsOn: string | null;
  /** calendar days in Chișinău; null for a closed deadline */
  daysLeft: number | null;
  state: string;
  /** platformStatus unknown or a reading that does not match the record — never «disabled» */
  unconfirmed: boolean;
  mismatch: boolean;
  /** true only when the deadline was read from the platform (source "api"); from the placement log or by hand: «не сверено с площадкой» */
  verified: boolean;
  source: string | null;
  disabledReason: string | null;
  /**
   * the STORED assignee (r5 owner_staff_id) — never by itself the person who answers: `responsible` + `ownerFallback` (r5
   * `responsibleBasis`) say who does. `owner` may be set while the basis is "object" / "admins" (the assignee is switched off or lost the
   * rights); its name may be null (not found among the staff) — `ownerSet` still says one is stored.
   */
  owner: string | null;
  ownerSet: boolean;
  /** who actually answers, computed by the server (owner → the property's managers → the administrators) */
  responsible: string[];
  /** why the `responsible` people answer: r5 `responsibleBasis` "owner" · "object" · "admins"; the draft's `ownerFallback` */
  ownerFallback: string | null;
  /** the server's code; `days` = the days left (r5: item.daysLeft; the draft: nextAction.params.days) */
  next: { code: string; days?: number };
  notices: DlNotice[];
  /** null when the server does not mark the categories of a deadline (then a category filter cannot be applied) */
  attention: Category[] | null;
  /** absent without fin.read */
  finance?: DlFinance;
};
export type DlSync = { channel: string; status: string; okAt: number | null };
/**
 * r5 `balance` (fin.read only; null otherwise): the cabinet balance of a channel from the module's last reading. `cashMinor` null = never
 * read; `neededMinor` = the known costs of the open deadlines of that channel ending within 14 days — a lower bound when `unknownCosts` > 0;
 * `low` already takes freshness into account; `fresh` false = the reading is older than 30 minutes and is not compared («устарели», never
 * «хватает»).
 */
export type DlBalance = { channel: string; cashMinor: number | null; neededMinor: number | null; currency: string; unknownCosts: number; low: boolean; readAt: number | null; fresh: boolean };
export type Board = {
  sync: DlSync[];
  counts: Partial<Record<Category, number>>;
  /** r5 `tiles.balanceLow`: true / false — null without fin.read or when the server does not say (then no row) */
  balanceLow: boolean | null;
  unconfirmed: number | null;
  top: DlItem[];
  items: DlItem[];
  /** the channel balance notices (deadlineId null) — fin.read only, an empty list otherwise */
  channelNotices: DlNotice[];
  /** the cabinet balances (fin.read only) — r5 sends one object; a list or a map by channel is read the same way */
  balances: DlBalance[];
};

type Raw = Record<string, unknown>;
const obj = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const str = (value: unknown) => (typeof value === "string" && value ? value : null);
const rows = (value: unknown) => (Array.isArray(value) ? value.map(obj).filter((item): item is Raw => item !== null) : []);
/** a person: r5 `{ id, name }`; the draft sent the name alone */
const nameOf = (value: unknown) => str(value) ?? str(obj(value)?.name);

function readNotice(raw: Raw): DlNotice {
  const done = obj(raw.done);
  const doneAt = num(raw.doneAt);
  return {
    id: String(raw.id ?? ""),
    channel: str(raw.channel),
    threshold: str(raw.threshold) ?? "",
    delivery: str(raw.delivery) ?? str(raw.state),
    at: num(raw.sentAt) ?? num(raw.at),
    done: done ? { at: num(done.at), by: nameOf(done.by) ?? str(done.byName), note: str(done.note) } : doneAt !== null ? { at: doneAt, by: nameOf(raw.doneBy) ?? str(raw.doneByName), note: null } : null,
    escalated: (raw.escalates !== null && raw.escalates !== undefined) || Boolean(raw.escalatedBy),
    overdue: raw.overdue === true,
    audience: str(raw.audience),
    canDone: raw.canDone === true,
  };
}

function readFinance(raw: Raw): DlFinance | undefined {
  if (!("finance" in raw) && !("cost" in raw) && !("budget" in raw)) return undefined;
  const finance = obj(raw.finance);
  const cost = finance ? (("costMinor" in finance || "currency" in finance) ? finance : null) : obj(raw.cost);
  const budget = obj(finance?.renewalBudget) ?? obj(raw.budget);
  return {
    cost: cost ? { minor: num(cost.costMinor) ?? num(cost.amountMinor) ?? num(cost.minor), currency: str(cost.currency) ?? "MDL", basis: str(cost.costBasis) ?? str(cost.basis) } : null,
    budget: budget ? { minor: num(budget.amountMinor) ?? num(budget.minor), currency: str(budget.currency) ?? "MDL", status: str(budget.status) ?? "proposed" } : null,
  };
}

function readItem(raw: Raw): DlItem {
  const nextRaw = obj(raw.nextAction);
  const params = obj(nextRaw?.params);
  const state = str(raw.state) ?? "active";
  const mismatch = raw.readingMismatch === true;
  const open = state === "active" || state === "disabled";
  const codes = Array.isArray(raw.attention) ? raw.attention.map(String) : null;
  const source = str(raw.source);
  const daysLeft = num(raw.daysLeft);
  return {
    id: String(raw.id ?? ""),
    kind: raw.kind === "promotion" ? "promotion" : "publication",
    service: str(raw.service),
    channel: str(raw.channel) ?? "other",
    objectId: str(raw.object),
    objectName: str(raw.objectName),
    campaignName: str(raw.campaignName),
    extRef: str(raw.extRef),
    endsAt: num(raw.endsAt),
    endsOn: str(raw.endsOn),
    daysLeft,
    state,
    // r5 marks it itself (an open term read from the platform whose status is unknown) — a log / manual term is «не сверено», never
    // «не подтверждено»; only an answer without the codes (the draft) is judged by the Desk
    unconfirmed: codes ? codes.includes("unconfirmed") : open && (raw.platformStatus === "unknown" || mismatch),
    mismatch,
    // r5 always says it; a server that does not (the draft) is not suspected of an unchecked deadline
    verified: "verified" in raw ? raw.verified === true : source ? source === "api" : true,
    source,
    disabledReason: str(raw.disabledReason),
    owner: nameOf(raw.owner),
    ownerSet: raw.owner !== null && raw.owner !== undefined && raw.owner !== "",
    responsible: rows(raw.responsible).map((person) => str(person.name)).filter((name): name is string => name !== null),
    ownerFallback: str(raw.responsibleBasis) ?? str(raw.ownerFallback),
    next: { code: str(raw.nextAction) ?? str(nextRaw?.code) ?? "none", days: num(params?.days) ?? daysLeft ?? undefined },
    notices: rows(raw.notices).map(readNotice).sort((a, b) => (a.at ?? 0) - (b.at ?? 0)),
    attention: codes ? codes.map((code) => CODE[code]).filter((code): code is Category => Boolean(code)) : null,
    finance: readFinance(raw),
  };
}

function readBalance(raw: Raw, key?: string): DlBalance | null {
  const channel = str(raw.channel) ?? key ?? null;
  if (!channel || !("cashMinor" in raw || "neededMinor" in raw || "low" in raw)) return null;
  return {
    channel,
    cashMinor: num(raw.cashMinor),
    neededMinor: num(raw.neededMinor),
    currency: str(raw.currency) ?? "MDL",
    unknownCosts: num(raw.unknownCosts) ?? 0,
    low: raw.low === true,
    readAt: num(raw.readAt),
    fresh: raw.fresh === true,
  };
}

function readBalances(value: unknown): DlBalance[] {
  if (Array.isArray(value)) return rows(value).map((entry) => readBalance(entry)).filter((entry): entry is DlBalance => entry !== null);
  const raw = obj(value);
  if (!raw) return [];
  const one = readBalance(raw);
  if (one) return [one];
  return Object.entries(raw).flatMap(([key, entry]) => { const e = obj(entry); const b = e ? readBalance(e, key) : null; return b ? [b] : []; });
}

/** the one reader of the server's answer */
export function readBoard(value: unknown): Board {
  const raw = obj(value) ?? {};
  const top = rows(raw.top).map(readItem);
  const items = rows(raw.items).map(readItem);
  const tiles = obj(raw.tiles) ?? obj(raw.attention) ?? {};
  const counts: Partial<Record<Category, number>> = {};
  const marked = items.some((item) => item.attention !== null);
  // the balance is a state of a channel, not a number of deadlines: r5 sends a flag (null without fin.read)
  const balanceKey = TILE.topupNeeded.find((name) => name in tiles);
  const balanceLow = balanceKey && typeof tiles[balanceKey] === "boolean" ? (tiles[balanceKey] as boolean) : null;
  for (const category of ORDER) {
    if (category === "topupNeeded" && balanceLow !== null) continue;
    const key = TILE[category].find((name) => name in tiles);
    // null (without fin.read) or an absent counter: the row is not shown — never drawn as 0
    const value = key ? num(tiles[key]) : marked ? items.filter((item) => item.attention?.includes(category)).length : null;
    if (value !== null) counts[category] = value;
  }
  const unconfirmed = "unconfirmed" in tiles ? num(tiles.unconfirmed) : items.length ? items.filter((item) => item.unconfirmed).length : null;
  // r5 marks an old reading with `stale: true` beside status "ok" — the Desk says «данные устарели» then
  const sync = Object.entries(obj(raw.sync) ?? {}).map(([channel, entry]) => {
    const e = obj(entry);
    const status = str(e?.status) ?? "off";
    return { channel, status: status === "ok" && e?.stale === true ? "stale" : status, okAt: num(e?.okAt) };
  });
  const channelNotices = rows(raw.channelNotices).map(readNotice).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  return { sync, counts, balanceLow, unconfirmed, top, items, channelNotices, balances: readBalances(raw.balance) };
}
