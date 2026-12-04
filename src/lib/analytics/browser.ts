import { isProductionEdition } from "@/lib/site-data";
import { MEASUREMENT_ID, attributionOf, cleanLocation, cleanReferrer, isPrivateAddress, isProductionHost, isStaffRoute, pageContext, sitePath, type Attribution, type Params } from "@/lib/analytics/core";

/**
 * ANALYTICS — THE BROWSER SIDE (OWNER mandate, 2026-12-02): the visitor's choice, the Google tag and the sending.
 *
 * Google Consent Mode v2 — BASIC: nothing of Google is loaded and nothing is sent until the visitor accepts the analytics
 * cookies. A refusal keeps the whole site working (the chat, the tour, the visit planner use no analytics). The choice can be
 * changed at any time («Настройки cookies» in the footer): a withdrawal stops every request at once and removes Google's cookies.
 * Advertising storage is always denied — no advertising cookie, no pixel.
 */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const CONSENT_KEY = "megaparc.consent.v1";
const INTERNAL_KEY = "megaparc.internal";
const ATTRIBUTION_KEY = "megaparc.arrival";
/** the arrival's labels have reached GA4 in this tab (only under the consent) */
const ARRIVAL_SENT_KEY = "megaparc.arrival.sent";
const SESSION_KEY = "megaparc.measure";
const COUNTED_KEY = "megaparc.measured";
/** the choice is asked again after a year */
const CONSENT_TERM = 365 * 24 * 60 * 60 * 1000;
const CHANGED = "megaparc:consent";
export const OPEN_SETTINGS = "megaparc:consent-open";

type Stored = { analytics: boolean; at: number };
export type Choice = "granted" | "denied" | "unset";

declare global {
  interface Window {
    dataLayer?: unknown[];
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const read = <T,>(storage: () => Storage, key: string): T | null => {
  try {
    const text = storage().getItem(key);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
};
const write = (storage: () => Storage, key: string, value: unknown) => {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
  } catch {
    /* storage refused (a private window): the choice lives for this page only */
  }
};
const local = () => window.localStorage;
const session = () => window.sessionStorage;

/* ------------------------------------------------------------------ where the site is */

export const currentPath = () => sitePath(window.location.pathname, BASE_PATH);
export const currentContext = () => pageContext(currentPath());
export const onPrivatePage = () => isPrivateAddress(currentPath(), window.location.search, window.location.hash);

/** «?mp_internal=1» marks this browser as internal (an employee's device), «?mp_internal=0» clears it; the Commercial Desk marks it too */
export function readInternalSwitch() {
  const value = new URLSearchParams(window.location.search).get("mp_internal");
  if (value === "1" || isStaffRoute(currentPath())) write(local, INTERNAL_KEY, 1);
  else if (value === "0") write(local, INTERNAL_KEY, null);
}
const internal = () => read<number>(local, INTERNAL_KEY) === 1;

/** measured at all: the production site (or a debug build), never an employee's browser */
// no switch can widen this: the OWNER preview, a local copy and any other host are never measured and can send nothing to the property
export const measurable = () => isProductionEdition && isProductionHost(window.location.hostname) && !internal();

/* ------------------------------------------------------------------ the visitor's choice */

/** the stored choice, read once (handlers ask it on every scroll frame); `undefined` = not read yet */
let memory: Stored | null | undefined;
export function choice(): Choice {
  if (memory === undefined) memory = read<Stored>(local, CONSENT_KEY);
  if (memory && (typeof memory.at !== "number" || Date.now() - memory.at > CONSENT_TERM)) {
    // a year has passed (or the record is unreadable): the choice is forgotten together with the analytics' marks — the marks
    // never outlive the choice (the privacy policy: «до 12 месяцев»), and the visitor is asked again
    memory = null;
    write(local, CONSENT_KEY, null);
    write(local, COUNTED_KEY, null);
  }
  if (!memory) return "unset";
  return memory.analytics ? "granted" : "denied";
}
export function decide(analytics: boolean) {
  memory = { analytics, at: Date.now() };
  write(local, CONSENT_KEY, memory);
  if (analytics) start();
  else stop();
  window.dispatchEvent(new Event(CHANGED));
}
export function subscribeChoice(listener: () => void) {
  // another tab changed the choice: read it again, and apply it here too
  const other = (event: StorageEvent) => {
    if (event.key !== null && event.key !== CONSENT_KEY) return;
    memory = undefined;
    if (choice() === "granted") start();
    else if (started) stop();
    listener();
  };
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", other);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", other);
  };
}
export const openSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS));

/* ------------------------------------------------------------------ the arrival's labels */

let arrival: Attribution | null = null;
/**
 * The campaign labels of the link the visitor arrived by (first touch of the tab's session). Kept in memory; written to the
 * session storage only after the analytics consent, so a page reload does not lose it. Null when the link carried no label.
 */
export function captureArrival() {
  if (arrival) return;
  const found = onPrivatePage() ? null : attributionOf(window.location.search, currentContext());
  arrival = found ?? (choice() === "granted" ? read<Attribution>(session, ATTRIBUTION_KEY) : null);
  if (found && choice() === "granted") write(session, ATTRIBUTION_KEY, found);
}
export const arrivalLabels = () => arrival;
/**
 * The labels to add to the address of the page view being sent: the arrival's, once per tab, and only while they have not reached
 * GA4 yet (a page whose own address carries labels counts as having sent them). Null when nothing is to be added.
 */
export function arrivalForPageView(ownLabels: boolean): Attribution | null {
  if (read<number>(session, ARRIVAL_SENT_KEY) === 1) return null;
  write(session, ARRIVAL_SENT_KEY, 1);
  return ownLabels ? null : arrival;
}

/* ------------------------------------------------------------------ the session's memory of the catalogue */

type Marks = { chat?: 1 };
const marks = () => read<Marks>(session, SESSION_KEY) ?? {};
/** the marks of the registrations already counted (one-way marks, never an identifier) — kept across visits, only under the consent */
const countedMarks = (): string[] => {
  const list = read<string[]>(local, COUNTED_KEY);
  return Array.isArray(list) ? list : [];
};
export const sessionMemory = {
  counted: (key: string) => countedMarks().includes(key),
  count: (key: string) => write(local, COUNTED_KEY, [...countedMarks().filter((item) => item !== key), key].slice(-200)),
  chatStarted: () => marks().chat === 1,
  markChat: () => write(session, SESSION_KEY, { ...marks(), chat: 1 }),
};

/* ------------------------------------------------------------------ the Google tag */

let started = false;
// the Google tag reads the `arguments` object itself — an array is ignored
function gtag(...args: unknown[]) {
  void args;
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}
const disable = (off: boolean) => { window[`ga-disable-${MEASUREMENT_ID}`] = off; };

/** called on every change of the address: a private page silences the tag completely (its own automatic events included) */
export function guardPrivacy() {
  if (started) disable(onPrivatePage() || choice() !== "granted");
}

function start() {
  // never on a private page: not even the tag's own file is requested there
  if (!measurable() || onPrivatePage()) return;
  if (arrival) write(session, ATTRIBUTION_KEY, arrival);
  if (started) {
    gtag("consent", "update", { analytics_storage: "granted" });
    disable(onPrivatePage());
    return;
  }
  started = true;
  disable(onPrivatePage());
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  gtag("consent", "update", { analytics_storage: "granted" });
  // BEFORE the configuration, for every destination: no page_view of the tag's own, and the cleaned address for anything the tag
  // sends by itself. Measured on this stream (02.12.2026): `send_page_view: false` inside `config` alone is NOT honoured — the tag
  // sent its own page_view with the raw address (every query parameter); set globally first, it sends nothing.
  const context = currentContext();
  gtag("set", {
    send_page_view: false,
    page_location: cleanLocation(window.location.origin, window.location.pathname, window.location.search, context),
    page_referrer: cleanReferrer(document.referrer, window.location.origin, BASE_PATH),
  });
  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, {
    // the site sends its own page_view (one per page, the address cleaned) — the tag never does
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_flags: "SameSite=Lax;Secure",
    cookie_expires: 395 * 24 * 60 * 60,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

function stop() {
  write(session, ATTRIBUTION_KEY, null);
  write(session, ARRIVAL_SENT_KEY, null);
  write(session, SESSION_KEY, null);
  write(local, COUNTED_KEY, null);
  if (started) {
    disable(true);
    gtag("consent", "update", { analytics_storage: "denied" });
  }
  // Google's own cookies of this property leave the browser
  const names = document.cookie.split(";").map((item) => item.split("=")[0].trim()).filter((name) => name === "_ga" || name.startsWith("_ga_"));
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const name of names) for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
}

/** on load: a choice already made is applied; without one nothing of Google exists on the page */
export function resume() {
  if (choice() === "granted") start();
}
export const running = () => started && choice() === "granted" && !onPrivatePage();

/** the page's address for every following event (the tag's own automatic events too): cleaned, never the fragment */
export function setPage(location: string, referrer: string) {
  if (!running()) return;
  gtag("set", { page_location: location, page_referrer: referrer });
}

export function send(name: string, params: Params) {
  if (!running()) return;
  gtag("event", name, params);
}
