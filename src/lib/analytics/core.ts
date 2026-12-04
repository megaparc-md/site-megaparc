/**
 * ANALYTICS — THE RULES (OWNER «GOOGLE ANALYTICS 4 & COMMERCIAL INTELLIGENCE — IMPLEMENTATION MANDATE», 2026-12-02).
 *
 * Pure logic, no DOM and no imports (scripts/qa-analytics.mjs loads this file directly):
 *   — which addresses are private and are never measured (Commercial Desk, demo and print routes, a personal visit link);
 *   — what of an address may leave the browser (the path and the approved campaign labels — never a key, a fragment, a query);
 *   — the catalogue: the ONLY events and parameters that may be sent to Google Analytics. The site's internal events
 *     («megaparc:event», src/lib/track.ts) are never forwarded as they are — each one is rebuilt here from a closed list, value by
 *     value. An event or a value that is not in the list is dropped.
 *
 * Never sent: names, telephones, e-mails, texts of messages, comments, files, Telegram or request identifiers, links with keys.
 */

/** the one GA4 web stream «MEGAPARC Web Production» (property «MEGAPARC — Corporate Website») — never a second one */
export const MEASUREMENT_ID = "G-FGQ602Q1JX";
/** the hosts whose visits are measured; anything else (the OWNER preview, a local copy) is measured only by a debug build */
export const PRODUCTION_HOSTS = ["www.megaparc.md", "megaparc.md"];
export const isProductionHost = (hostname: string) => PRODUCTION_HOSTS.includes(hostname.toLowerCase());

export type Language = "ro" | "ru" | "en";
export type PageContext = { language: Language; pageType: string; propertyId: string | null };
export type Params = Record<string, string | number>;
export type GaEvent = { name: string; params: Params };
export type InternalEvent = { name: string; meta?: Record<string, string | number | boolean> };

/* ------------------------------------------------------------------ addresses */

/** the path without the deployment's base path and without the trailing slash («/ru/projects/moscova-20») */
export function sitePath(pathname: string, basePath = ""): string {
  const bare = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname;
  const path = bare.replace(/\/+$/, "");
  return path.startsWith("/") ? path : `/${path}`;
}

const neutral = (path: string): { language: Language; rest: string } => {
  const found = /^\/(ru|en)(?=\/|$)/.exec(path);
  return found ? { language: found[1] as Language, rest: path.slice(3) || "/" } : { language: "ro", rest: path || "/" };
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+){0,7}$/;
const slug = (value: unknown): string | null => (typeof value === "string" && value.length <= 48 && SLUG.test(value) ? value : null);
/** a unit's id carries its property first («moscova-20-corner» → «moscova-20»): the words up to the first number */
const propertyOfUnit = (id: string) => /^([a-z]+(?:-[a-z]+)*-\d+[a-z]?)(?:-|$)/.exec(id)?.[1] ?? id;

/** language, the kind of page and the property it belongs to — read from the address alone, so a new property needs no change here */
export function pageContext(path: string): PageContext {
  const { language, rest } = neutral(path);
  const parts = rest.split("/").filter(Boolean);
  const [first, second, third] = parts;
  if (!first) return { language, pageType: "home", propertyId: null };
  if (first === "projects") return second ? { language, pageType: "property", propertyId: slug(second) } : { language, pageType: "projects", propertyId: null };
  if (first === "leasing") {
    if (!second) return { language, pageType: "leasing", propertyId: null };
    if (third === "pack") return { language, pageType: "leasing_pack", propertyId: slug(second) };
    if (third === "tour") return { language, pageType: "tour", propertyId: slug(second) };
    const id = slug(second);
    return { language, pageType: "unit", propertyId: id ? propertyOfUnit(id) : null };
  }
  if (first === "visit") return { language, pageType: "visit_planner", propertyId: slug(second) };
  const kinds = ["about", "history", "careers", "contact", "offer", "partnership", "privacy", "producer-economics"];
  return { language, pageType: kinds.includes(first) ? first.replace(/-/g, "_") : "other", propertyId: null };
}

/** routes of the staff and of print — no banner, no tag, no event. (The retired OWNER demo is no longer published in production —
 * independent audit P2-PROD-001 — and the production gate refuses its path in any file, so it is not listed here.) */
const INTERNAL_ROUTE = /^\/(?:desk|document-print|cms-workflow|brand-system)(?:\/|$)|\/(?:dossier-print|offer-print)(?:\/|$)/;
/** a key in the address: a personal visit link («#r=…», «?r=…») or any token-like parameter */
const KEY_IN_ADDRESS = /(?:^|[?&#])(?:r|t|key|token|code|id|auth|session|sig)=/i;

/** true when nothing of this address may be measured */
export function isPrivateAddress(path: string, search: string, hash: string): boolean {
  return INTERNAL_ROUTE.test(neutral(path).rest) || KEY_IN_ADDRESS.test(search) || KEY_IN_ADDRESS.test(hash);
}
/** the staff's own routes: a browser that opened one is marked as internal and is not measured afterwards */
export const isStaffRoute = (path: string) => /^\/desk(?:\/|$)/.test(neutral(path).rest);

/* ------------------------------------------------------------------ campaign labels */

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
const LABEL = /^[a-z0-9][a-z0-9_.-]{0,59}$/;
/** a campaign label: lowercase letters, digits, «_ . -»; never an e-mail, never a telephone-like run of digits */
export function label(value: string | null | undefined): string | null {
  if (!value) return null;
  const text = value.trim().toLowerCase();
  return LABEL.test(text) && !/\d{7,}/.test(text) ? text : null;
}

export type Attribution = { source: string; medium: string | null; campaign: string | null; content: string | null };

/** printed QR codes that carry «?src=qr» instead of UTM labels (the Leasing Pack QR in the commercial documents) */
const QR_LABELS: Record<string, Attribution> = {
  leasing_pack: { source: "leasing_pack_qr", medium: "offline", campaign: null, content: null },
};

/** the labels of the arrival — exactly as the link carried them; null when the link carried none (never a guess) */
export function attributionOf(search: string, context: PageContext): Attribution | null {
  const query = new URLSearchParams(search);
  const source = label(query.get("utm_source"));
  if (source) return { source, medium: label(query.get("utm_medium")), campaign: label(query.get("utm_campaign")), content: label(query.get("utm_content")) };
  if (query.get("src") === "qr" && context.pageType === "leasing_pack") {
    const base = QR_LABELS.leasing_pack;
    return { ...base, campaign: context.propertyId ? `${context.propertyId.replace(/-/g, "")}_leasing` : null };
  }
  return null;
}

/** the query that may travel with a page address: the approved campaign labels only */
export function cleanSearch(search: string, context: PageContext): string {
  const query = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const value = label(query.get(key));
    if (value) kept.set(key, value);
  }
  if (!kept.has("utm_source")) {
    const qr = attributionOf(search, context);
    if (qr) {
      kept.set("utm_source", qr.source);
      if (qr.medium) kept.set("utm_medium", qr.medium);
      if (qr.campaign) kept.set("utm_campaign", qr.campaign);
    }
  }
  const text = kept.toString();
  return text ? `?${text}` : "";
}

/** the address sent as page_location: origin + path + approved labels; never the fragment, never another parameter */
export function cleanLocation(origin: string, pathname: string, search: string, context: PageContext): string {
  return `${origin}${pathname}${cleanSearch(search, context)}`;
}

/**
 * The arrival's labels on a page whose own address carries none (OWNER «999.MD MARKETING ATTRIBUTION», 03.12.2026). Before the
 * consent nothing is sent; a visitor who arrives by a labelled link (999.md, the facade QR …), moves to another page of the site
 * and accepts there would otherwise reach GA4 with a plain address — and the session would lose its source. The labels of the
 * arrival (already filtered by `label()`) are added to the first page view the tab sends; a page's own labels always win.
 */
export function withArrival(location: string, arrival: Attribution | null): string {
  if (!arrival) return location;
  const url = new URL(location);
  if (url.searchParams.has("utm_source")) return location;
  const labels: [string, string | null][] = [["utm_source", arrival.source], ["utm_medium", arrival.medium], ["utm_campaign", arrival.campaign], ["utm_content", arrival.content]];
  for (const [key, value] of labels) {
    const clean = label(value);
    if (clean) url.searchParams.set(key, clean);
  }
  return url.searchParams.has("utm_source") ? url.toString() : location;
}

/** the referrer sent as page_referrer: another site → its origin only; this site → the path only (nothing for a private page) */
export function cleanReferrer(referrer: string, origin: string, basePath = ""): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    if (url.origin !== origin) return `${url.origin}/`;
    return isPrivateAddress(sitePath(url.pathname, basePath), url.search, url.hash) ? "" : `${url.origin}${url.pathname}`;
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------------ the catalogue */

const oneOf = <T extends string>(list: readonly T[], value: unknown): T | null => (typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : null);
const CHANNELS = ["copy", "native", "telegram", "whatsapp", "viber", "email", "facebook", "linkedin", "messenger", "sms"] as const;
export const PLACEMENTS = ["bar", "property", "pack", "terms", "qr", "tour", "assistant", "form", "header", "footer", "page"] as const;
const ENTRY_SOURCES = ["site", "tour", "assistant", "terms"] as const;
const ERROR_CODE = /^[a-z][a-z0-9_]{0,39}$/;
const errorCode = (value: unknown) => (typeof value === "string" && ERROR_CODE.test(value) ? value : "other");
const SCENE = /^[a-z0-9_-]{1,24}$/i;

/** what the catalogue remembers: within one page view (reset by `page()`), and within the tab's session */
export type TrackerMemory = { counted: (key: string) => boolean; count: (key: string) => void; chatStarted: () => boolean; markChat: () => void };
/** the one-way mark of a server registration (src/lib/analytics/registration.ts) — the proof that the server confirmed the request */
const REGISTRATION = /^[a-f0-9]{16}$/;
const registration = (value: unknown): string | null => (typeof value === "string" && REGISTRATION.test(value) ? value : null);

export const SCROLL_STEPS = [25, 50, 75, 90] as const;
export const VIEW_EVENTS = { rental_terms: "rental_terms_view", floorplan: "floorplan_view" } as const;
export const CLICK_EVENTS = ["phone_click", "email_click", "telegram_click", "route_click"] as const;

/** a link's kind by its address — the address itself is never sent */
export function clickKind(href: string): (typeof CLICK_EVENTS)[number] | null {
  const link = href.trim().toLowerCase();
  if (link.startsWith("tel:")) return "phone_click";
  if (link.startsWith("mailto:")) return link.startsWith("mailto:?") ? null : "email_click"; // «mailto:?subject=…» is a share, not a contact
  if (link.startsWith("tg:")) return "telegram_click";
  if (/^https?:\/\/(?:t\.me|telegram\.me)\//.test(link)) return /\/share\b/.test(link) ? null : "telegram_click";
  if (/^https?:\/\/(?:www\.)?google\.[a-z.]+\/maps|^https?:\/\/maps\.(?:google|apple)\.[a-z.]+|^https?:\/\/(?:goo\.gl\/maps|maps\.app\.goo\.gl)|^https?:\/\/(?:www\.)?waze\.com|^geo:/.test(link)) return "route_click";
  return null;
}

/** a download of the commercial documents of a property (the proposal PDF, the document kit) — by the file's address, never sent */
export function leasingDownload(href: string): { fileType: "pdf" | "zip"; propertyId: string | null } | null {
  const found = /\/assets\/leasing\/([a-z0-9-]+)\/(?:offer|pack|dossier)\/[^?#]*\.(pdf|zip)(?:[?#]|$)/i.exec(href);
  return found ? { fileType: found[2].toLowerCase() as "pdf" | "zip", propertyId: slug(found[1]) } : null;
}

/**
 * The closed list. `page()` starts a page view; `map()` turns one internal event into zero, one or two Google Analytics events;
 * `once()` lets the adapter's own events (a section seen, a scroll step) count once per page view.
 */
export class Tracker {
  private seen = new Set<string>();
  private scenes = new Set<string>();
  private scenesTotal = 0;
  private memory: TrackerMemory;
  // an explicit field (no parameter property): Node loads this file as it is in scripts/qa-analytics.mjs
  constructor(memory: TrackerMemory) { this.memory = memory; }

  page() {
    this.seen.clear();
    this.scenes.clear();
    this.scenesTotal = 0;
  }
  /** true the first time a key is met in this page view */
  once(key: string): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }

  /**
   * A registration is counted once: true the first time its mark is met (and it is remembered), false for a repeated send that
   * returned the same record, a reload, another tab. Without a mark there is no confirmed registration — nothing is counted.
   */
  private first(kind: "c" | "v", mark: string | null): boolean {
    if (!mark || this.memory.counted(`${kind}:${mark}`)) return false;
    this.memory.count(`${kind}:${mark}`);
    return true;
  }
  private lead(leadType: "chat" | "visit", propertyId: string | null): GaEvent {
    return { name: "generate_lead", params: { lead_type: leadType, ...(propertyId ? { property_id: propertyId } : {}) } };
  }

  map(event: InternalEvent, context: PageContext): GaEvent[] {
    const meta = event.meta ?? {};
    const placement = oneOf(PLACEMENTS, meta.from);
    const placed: Params = placement ? { placement } : {};
    const property = slug(meta.property) ?? context.propertyId;
    const own: Params = property ? { property_id: property } : {};
    switch (event.name) {
      /* ---- commercial interest */
      case "m20_plan_open":
        return this.once("floorplan") ? [{ name: "floorplan_view", params: { view_type: "opened", ...placed } }] : [];
      case "m20_share": {
        const channel = oneOf(CHANNELS, meta.channel);
        return channel ? [{ name: "property_share", params: { channel, content_type: "property" } }] : [];
      }
      case "virtual_tour_share": {
        const channel = oneOf(CHANNELS, meta.channel);
        return channel ? [{ name: "property_share", params: { channel, content_type: "tour" } }] : [];
      }
      case "language_change": {
        const from = oneOf(["ro", "ru", "en"] as const, meta.from);
        const to = oneOf(["ro", "ru", "en"] as const, meta.to);
        return from && to && from !== to ? [{ name: "language_change", params: { from_language: from, to_language: to } }] : [];
      }
      /* ---- the film */
      case "promo_film_start":
        return [{ name: "video_start", params: { start_mode: meta.from === "ended" ? "replay" : "start" } }];
      case "promo_film_progress": {
        const step = [25, 50, 75].find((value) => value === meta.percent);
        return step && this.once(`video_${step}`) ? [{ name: `video_progress_${step}`, params: {} }] : [];
      }
      case "promo_film_complete":
        return [{ name: "video_complete", params: {} }];
      case "promo_film_sound":
        return [{ name: "video_sound", params: { sound: meta.on === true ? "on" : "off" } }];
      case "promo_film_fullscreen":
        return [{ name: "video_fullscreen", params: {} }];
      /* ---- the 360° tour */
      case "virtual_tour_start": {
        if (typeof meta.total === "number" && meta.total > 0 && meta.total <= 60) this.scenesTotal = Math.round(meta.total);
        return this.once("tour_open") ? [{ name: "tour_open", params: { start_mode: meta.auto === true ? "auto" : "manual" } }] : [];
      }
      case "virtual_tour_scene": {
        const scene = String(meta.scene ?? "");
        if (!SCENE.test(scene) || this.scenes.has(scene)) return [];
        this.scenes.add(scene);
        const out: GaEvent[] = [{ name: "tour_scene_view", params: { scene_id: scene } }];
        // the objective criterion of a completed tour: every scene of the tour was opened in this page view
        if (this.scenesTotal > 0 && this.scenes.size >= this.scenesTotal && this.once("tour_complete")) out.push({ name: "tour_complete", params: { scenes: this.scenesTotal } });
        return out;
      }
      case "virtual_tour_open_fullscreen":
        return this.once("tour_fullscreen") ? [{ name: "tour_fullscreen", params: {} }] : [];
      case "virtual_tour_viewing_cta":
        return [{ name: "tour_viewing_cta", params: {} }];
      /* ---- the commercial assistant */
      case "assistant_open":
        return this.once("chat_open") ? [{ name: "chat_open", params: {} }] : [];
      case "assistant_text":
        if (this.memory.chatStarted()) return [];
        this.memory.markChat();
        return [{ name: "chat_start", params: { chat_mode: meta.live === true ? "live" : "guide" } }];
      case "assistant_live_open":
        // the server has registered a conversation and the browser holds it: one enquiry per registered conversation — every
        // independent one counts, the same one never twice (its continuation, a repeated send, a reload)
        return this.first("c", registration(meta.reg)) ? [this.lead("chat", context.propertyId)] : [];
      case "assistant_live_error":
        return [{ name: "chat_delivery_error", params: { error_code: errorCode(meta.code) } }];
      case "assistant_live_telegram":
        return [{ name: "telegram_click", params: { placement: "assistant" } }];
      /* ---- the visit planner */
      case "visit_open":
        return this.once("visit_open") ? [{ name: "visit_planner_open", params: { ...own, entry_source: oneOf(ENTRY_SOURCES, meta.source) ?? "site" } }] : [];
      case "visit_date":
        return this.once("visit_date") ? [{ name: "visit_date_selected", params: own }] : [];
      case "visit_slot":
        return this.once("visit_slot") ? [{ name: "visit_slot_selected", params: own }] : [];
      case "visit_none":
        return this.once("visit_none") ? [{ name: "visit_no_availability", params: own }] : [];
      case "visit_request": {
        // only a request the server has confirmed; the planner without a server (a demonstration) never counts
        // (a moved visit is the same request: the planner reports it as «visit_move», which is not in this list)
        if (meta.confirmed !== true || !this.first("v", registration(meta.reg))) return [];
        const out: GaEvent = { name: "visit_request_submitted", params: { ...own, entry_source: oneOf(ENTRY_SOURCES, meta.source) ?? "site" } };
        // a request with typed contacts is a new enquiry; one made from the chat's conversation was counted when the chat began
        return meta.lead === true ? [this.lead("visit", property), out] : [out];
      }
      case "visit_error":
        return [{ name: "visit_booking_error", params: { ...own, error_code: errorCode(meta.code) } }];
      default:
        return [];
    }
  }
}

/** every event name the site may send — the catalogue's table of contents (docs/analytics/EVENT_CATALOG.md follows it) */
export const EVENT_NAMES = [
  "page_view", "property_view", "language_change", "scroll_depth",
  "rental_terms_view", "floorplan_view", "leasing_pack_download", "phone_click", "email_click", "telegram_click", "route_click", "property_share",
  "video_start", "video_progress_25", "video_progress_50", "video_progress_75", "video_complete", "video_sound", "video_fullscreen",
  "tour_open", "tour_scene_view", "tour_fullscreen", "tour_complete", "tour_viewing_cta",
  "chat_open", "chat_start", "generate_lead", "chat_delivery_error",
  "visit_planner_open", "visit_date_selected", "visit_slot_selected", "visit_no_availability", "visit_request_submitted", "visit_booking_error",
  // technical health (numbers and closed labels only)
  "web_vitals", "js_error",
] as const;
/** every parameter name the site may send */
export const PARAM_NAMES = [
  "page_location", "page_referrer", "page_title", "site_language", "page_type", "property_id",
  "from_language", "to_language", "percent", "view_type", "file_type", "placement", "channel", "content_type",
  "start_mode", "sound", "scene_id", "scenes", "chat_mode", "lead_type", "error_code", "entry_source",
  "lcp_ms", "cls_milli", "inp_ms", "error_kind", "error_origin",
] as const;
