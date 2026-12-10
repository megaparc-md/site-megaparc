"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { BlockPreview, EditorCard, EditorSplit, PhotoGrid, StickyActions, type PhotoOption } from "@/components/commercial-desk/editor-kit";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { journal, useLiText, type LiConnStatus, type LiFact, type LiPostStatus, type LiSection, type LiText } from "@/components/commercial-desk/linkedin-text";
import { LI_MEDIA_MAX, LI_MEDIA_SRC, LI_TEXT_MAX, liDirectMediaOk, liIsVideo, liMediaMixOk } from "@/components/commercial-desk/linkedin-rules";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import { STARTER, type StarterFacts, type StarterLang } from "@/components/commercial-desk/linkedin-starter";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { Chip, Empty, Panel, type Tone } from "@/components/commercial-desk/ui";
import { deskRequest, serverMode, type DeskAnswer } from "@/components/visit-planner/remote";
import { setAddress } from "@/components/visit-planner/use-store";
import { addDays, type LocalDate } from "@/lib/visits/engine";
import { publicAsset } from "@/lib/site-data";

/**
 * COMMERCIAL DESK — LinkedIn, the second promotion channel of «Объявления и продвижение» (OWNER «LINKEDIN × COMMERCIAL DESK INTEGRATION»
 * and «LINKEDIN INTEGRATION UPDATE», 09.12.2026). Sections beside 999.md: the overview of both channels, LinkedIn (connection, posts, the
 * manual mode), the content plan and the promotion's performance. Everything is decided by the server (server/assistant/src/visits/linkedin.ts):
 * ads.read reads; ads.manage connects, checks and enters statistics; promo.prepare · promo.approve · promo.publish are three separate rights;
 * the buttons only follow the server's «can» and the role's own right. No API call is simulated: until LinkedIn grants the API (and the
 * server's LINKEDIN_API_ENABLED is on) the channel works in the manual mode — copy the text, post it on the Page, record the post's address.
 * A post is published once, on an administrator's press; an outcome LinkedIn did not confirm is never repeated by itself. The property's
 * figures are the website's own (DeskProperty), never typed for LinkedIn; an outdated published post gets an update task, never an
 * automatic edit. Members' data from LinkedIn is never stored or moved into the CRM; a figure that does not exist is «—», never 0.
 */
type Lang = StarterLang;
type Stats = { impressions: number | null; reach: number | null; clicks: number | null; reactions: number | null; comments: number | null; reposts: number | null; at: number; source: "api" | "manual" };
type Stamp = { by: string; at: number };
type Facts = { area: number | null; monthly: number | null; rates: { level: string; rate: number }[]; availability: string | null; version: string | null };
export type LiPost = {
  id: string; object: string; campaign: string; lang: Lang; title: string; text: string; link: string | null; linkTitle: string | null;
  media: { src: string; alt: string; kind: "image" | "video" }[]; facts: Facts | null; planned: string | null; replaces: string | null; series?: string | null;
  status: LiPostStatus; createdBy: string; createdAt: number; updatedAt: number; review: Stamp | null; approval: (Stamp & { hash: string }) | null;
  rejection: (Stamp & { note: string | null }) | null; publication: (Stamp & { via: "api" | "manual" | "external"; urn: string | null; url: string | null }) | null;
  lastError: string | null; stats: Stats | null; stale: (Stamp & { fields: string[]; done: Stamp | null }) | null;
  url: string | null; utmContent: string; approvedCurrent: boolean; names?: { createdBy: string | null; approvedBy: string | null; publishedBy: string | null };
};
type Count = number | null;
export type LiState = {
  channel: {
    status: LiConnStatus; mode: "api" | "manual"; page: { url: string; vanity: string; orgId: string | null; name: string | null };
    connectedAt: number | null; connectedBy: string | null; expiresAt: number | null; refreshable: boolean; scopes: string[]; missing: string[];
    checkedAt: number | null; check: string | null; setup: { redirectUri: string | null; scopes: string[]; version: string }; comments: boolean;
  };
  links: { page: string; admin: string; inbox: string; analytics: string; posts: string; permittedServices: string };
  posts: LiPost[];
  effectiveness: { published: number; withStats: number; impressions: Count; reach: Count; clicks: Count; reactions: Count; comments: Count; reposts: Count; engagementRate: Count;
    enquiries: Count; qualified: Count; viewings: Count; negotiations: Count; contracts: Count; spend: Count; cac: Count; romi: Count };
  history: { at: number; action: string; detail: string | null; staff: string | null }[];
  can: { manage: boolean; prepare: boolean; approve: boolean; publish: boolean };
};
/** the 999.md figures the overview shows beside LinkedIn (ads.tsx passes them from its own answer) */
export type AdsSummary = { adverts: number; active: number; connected: boolean | null } | null;

const SECTIONS: LiSection[] = ["overview", "999", "linkedin", "plan", "effect"];
const LANGS: Lang[] = ["ro", "ru", "en"];
const OBJECTS = ["brand", "moscova-20"] as const;
const STATS = ["impressions", "reach", "clicks", "reactions", "comments", "reposts"] as const;
const MAX = LI_TEXT_MAX;
/** the media library: the site's own JPEGs (LinkedIn's upload takes JPEG / PNG; the server reads them from the website) */
const LIBRARY = [...new Map(STARTER.map((post) => [post.media.src, post.media])).values()];
/** the website pages a post may link to (the server adds the UTM tags) */
const PAGES: { key: string; path: string; objects: readonly string[] }[] = [
  { key: "home", path: "/", objects: ["brand"] }, { key: "about", path: "/about/", objects: ["brand"] }, { key: "offer", path: "/offer/", objects: ["brand"] },
  { key: "leasing", path: "/leasing/", objects: ["brand", "moscova-20"] }, { key: "contact", path: "/contact/", objects: ["brand", "moscova-20"] },
  { key: "m20", path: "/projects/moscova-20/", objects: ["moscova-20"] }, { key: "tour", path: "/leasing/moscova-20/tour/", objects: ["moscova-20"] },
];
const pagePath = (path: string, lang: Lang) => (lang === "ro" ? path : path === "/" ? `/${lang}/` : `/${lang}${path}`);

const STATUS_TONE: Record<LiConnStatus, [Tone, Parameters<typeof Icon>[0]["name"]]> = {
  not_configured: ["neutral", "lock"], disabled: ["info", "note"], not_connected: ["attention", "alert"], connected: ["success", "checkCircle"],
  expiring: ["attention", "hourglass"], expired: ["attention", "alert"], role_lost: ["attention", "ban"],
};
const POST_TONE: Record<LiPostStatus, [Tone, Parameters<typeof Icon>[0]["name"]]> = {
  draft: ["neutral", "note"], review: ["pending", "hourglass"], approved: ["info", "check"], publishing: ["pending", "hourglass"], published: ["success", "checkCircle"],
  unknown: ["attention", "alert"], rejected: ["attention", "xCircle"], archived: ["neutral", "ban"],
};

/** the section the page opens on: LinkedIn when the browser comes back from LinkedIn's authorization (?linkedin=…) */
export function initialPromoSection(): LiSection {
  return typeof window !== "undefined" && /[?&]linkedin=/.test(window.location.search) ? "linkedin" : "999";
}

/** the switch of the promotion sections (ads.tsx shows it under its page head) */
export function PromoSwitch({ value, onChange }: { value: LiSection; onChange: (next: LiSection) => void }) {
  const x = useLiText();
  return (
    <nav className="cd-tabs cd-tabs--scroll cd-li__sections" aria-label={x.sectionsLabel}>
      {SECTIONS.map((key) => <button key={key} type="button" aria-current={value === key ? "page" : undefined} className={value === key ? "is-current" : undefined} onClick={() => onChange(key)}>{x.sections[key]}</button>)}
    </nav>
  );
}

/* ---------------- the website's figures of the promoted unit ---------------- */
type UnitFacts = { snapshot: Facts | null; text: (lang: Lang) => StarterFacts };
function unitFacts(properties: DeskProperty[], object: string): UnitFacts {
  const property = properties.find((p) => p.slug === object);
  const space = property?.spaces.find((s) => typeof s.areaValue === "number") ?? null;
  if (!property || !space) return { snapshot: null, text: () => ({ area: null, availability: null, rates: [] }) };
  return {
    snapshot: {
      area: space.areaValue ?? null, monthly: space.monthly ?? null, rates: (space.rates ?? []).map((r) => ({ level: r.key, rate: r.rate })),
      availability: space.availability.ro || null, version: "site",
    },
    text: (lang) => ({ area: space.area?.[lang] || null, availability: space.availability[lang] || null, rates: (space.rates ?? []).map((r) => r.text[lang]) }),
  };
}
/** what of the website's figures changed since the post's snapshot */
function staleFields(post: LiPost, now: Facts | null): LiFact[] {
  const f = post.facts;
  if (!f || !now) return [];
  const rates = (list: Facts["rates"]) => JSON.stringify([...list].map((r) => [r.level, r.rate]).sort());
  const out: LiFact[] = [];
  if (f.area !== now.area) out.push("area");
  if (f.availability !== now.availability) out.push("availability");
  if (f.monthly !== now.monthly) out.push("monthly");
  if (rates(f.rates) !== rates(now.rates)) out.push("rates");
  return out.sort();
}

/* ---------------- the workspace ---------------- */
export function Promo({ section, ctx, properties, onSection, ads }: { section: Exclude<LiSection, "999">; ctx: Ctx; properties: DeskProperty[]; onSection: (next: LiSection) => void; ads: AdsSummary }) {
  const x = useLiText();
  const lang = useDeskLang();
  const fmt = useFmt();
  const [state, setState] = useState<LiState | null>(() => (serverMode ? null : demoState(properties)));
  const [problem, setProblem] = useState<string | null>(null);
  // the browser comes back from LinkedIn's authorization with ?linkedin=<outcome>: read once, the notice starts from it
  const [outcome] = useState<string | null>(() => (serverMode && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("linkedin") : null));
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(() =>
    !outcome ? null : outcome === "confirm" ? { tone: "success", text: x.conn.confirming } : { tone: "error", text: x.conn.returned[outcome] ?? x.conn.returned.error });
  const [busy, setBusy] = useState(false);

  const load = useCallback((): Promise<void> => {
    if (!serverMode) return Promise.resolve();
    return deskRequest<LiState>("GET", "/v1/desk/linkedin").then((answer) => {
      if ("data" in answer) { setState(answer.data); setProblem(null); } else setProblem(answer.error);
    });
  }, []);
  useEffect(() => { void load(); }, [load]);

  const refuse = useCallback((answer: DeskAnswer<unknown>) => {
    if ("data" in answer || answer.waiting) return false;
    setNotice({ tone: "error", text: x.failed(x.refusal[answer.error] ?? answer.error) });
    return true;
  }, [x]);
  /** one action: the server's answer decides; the state is read again after it (a step-up runs it again and reads again then) */
  const run = useCallback(async <T,>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown, done?: (data: T) => void): Promise<boolean> => {
    if (!serverMode) return false;
    setBusy(true); setNotice(null);
    const after = (answer: DeskAnswer<T>) => { if ("data" in answer) done?.(answer.data); else refuse(answer); void load(); };
    const answer = await deskRequest<T>(method, path, body, "LinkedIn", after);
    setBusy(false);
    if ("data" in answer) { done?.(answer.data); await load(); return true; }
    refuse(answer);
    if (!answer.waiting) await load();
    return false;
  }, [load, refuse]);

  // «confirm» finishes the authorization in this session; the address loses the mark at once
  const returned = useRef(false);
  useEffect(() => {
    if (!outcome || returned.current) return;
    returned.current = true;
    setAddress({ query: { linkedin: null } });
    // after this commit of the render: the action marks itself busy
    if (outcome === "confirm") void Promise.resolve().then(() => run<{ page: { name: string | null; vanity: string | null } }>("POST", "/v1/desk/linkedin/confirm", {}, (data) => setNotice({ tone: "success", text: x.conn.done(data.page.name ?? data.page.vanity ?? "MEGAPARC") })));
  }, [outcome, run, x]);

  // an outdated published post gets its update task (the server keeps one per set of fields; a closed task for the same fields stays closed)
  const m20 = useMemo(() => unitFacts(properties, "moscova-20"), [properties]);
  const flagged = useRef(new Set<string>());
  useEffect(() => {
    if (!state?.can.prepare || !ctx.may("promo.prepare")) return;
    for (const post of state.posts) {
      if (post.status !== "published" || post.object !== "moscova-20") continue;
      const fields = staleFields(post, m20.snapshot);
      const key = `${post.id}:${fields.join()}`;
      if (!fields.length || flagged.current.has(key) || (post.stale && post.stale.fields.join() === fields.join())) continue;
      flagged.current.add(key);
      void deskRequest("POST", `/v1/desk/linkedin-posts/${post.id}/stale`, { fields }).then(() => load());
    }
  }, [state, m20, ctx, load]);

  const can = {
    manage: Boolean(state?.can.manage) && ctx.may("ads.manage"), prepare: Boolean(state?.can.prepare) && ctx.may("promo.prepare"),
    approve: Boolean(state?.can.approve) && ctx.may("promo.approve"), publish: Boolean(state?.can.publish) && ctx.may("promo.publish"),
  };
  const kit: Kit = { x, fmt, ctx, lang, can, busy, run, setNotice, properties, m20, state, reload: load };

  return (
    <div className="cd-li">
      <p className="cd-muted cd-li__lead">{x.lead[section]}</p>
      {serverMode ? null : <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={16} /><span>{x.demo}</span></p>}
      {notice ? <p className={`cd-band ${notice.tone === "error" ? "cd-band--error" : "cd-band--success"}`} role={notice.tone === "error" ? "alert" : "status"}><Icon name={notice.tone === "error" ? "alert" : "checkCircle"} size={16} /><span>{notice.text}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setNotice(null)}>{x.act.close}</button></p> : null}
      {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{x.error(problem)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void load()}>{x.retry}</button></p> : null}
      {!state ? (problem ? null : <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{x.loading}</p>)
        : section === "overview" ? <Overview kit={kit} state={state} ads={ads} onSection={onSection} />
        : section === "linkedin" ? <Workspace kit={kit} state={state} />
        : section === "plan" ? <Plan kit={kit} state={state} />
        : <Effect kit={kit} state={state} />}
    </div>
  );
}

type Kit = {
  x: LiText; fmt: Fmt; ctx: Ctx; lang: Lang; can: { manage: boolean; prepare: boolean; approve: boolean; publish: boolean }; busy: boolean;
  run: <T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown, done?: (data: T) => void) => Promise<boolean>;
  setNotice: (notice: { tone: "success" | "error"; text: string } | null) => void; properties: DeskProperty[]; m20: UnitFacts; state: LiState | null; reload: () => Promise<void>;
};
const dash = (value: number | null | undefined, fmt: Fmt) => (typeof value === "number" ? fmt.number(value) : "—");
const plannedText = (planned: string | null, fmt: Fmt, none: string) => (planned ? `${fmt.dayShort(planned.slice(0, 10) as LocalDate)}${planned.length > 10 ? `, ${planned.slice(11)}` : ""}` : none);
const stamp = (kit: Kit, ms: number | null) => (ms ? kit.fmt.stamp(kit.ctx.state, ms) : "—");
const attention = (state: LiState) => ({
  review: state.posts.filter((p) => p.status === "review").length,
  approved: state.posts.filter((p) => p.status === "approved").length,
  stale: state.posts.filter((p) => p.stale && !p.stale.done).length,
  unknown: state.posts.filter((p) => p.status === "unknown" || p.status === "publishing").length,
});

/* ---------------- overview ---------------- */
function Overview({ kit, state, ads, onSection }: { kit: Kit; state: LiState; ads: AdsSummary; onSection: (next: LiSection) => void }) {
  const { x, fmt } = kit;
  const a = attention(state);
  const today = new Date().toISOString().slice(0, 10);
  const next = state.posts.filter((p) => p.planned && p.planned.slice(0, 10) >= today && !["published", "archived"].includes(p.status)).sort((p, q) => (p.planned ?? "").localeCompare(q.planned ?? ""))[0] ?? null;
  const open = state.posts.filter((p) => !["published", "archived"].includes(p.status)).length;
  const items = [
    a.review ? x.overview.review(a.review) : null, a.approved ? x.overview.approved(a.approved) : null, a.stale ? x.overview.stale(a.stale) : null,
    a.unknown ? x.overview.unknown(a.unknown) : null, state.channel.status === "expiring" ? x.overview.expiring : null,
  ].filter((item): item is string => Boolean(item));
  return (
    <>
      <div className="cd-li__channels">
        <section className="cd-li__channel">
          <header><h3>999.md</h3>{ads && ads.connected !== null ? <Chip tone={ads.connected ? "success" : "attention"} icon={ads.connected ? "checkCircle" : "alert"} label={ads.connected ? x.status.connected : x.overview.ads.off} /> : null}</header>
          <dl className="cd-li__facts"><div><dt>{x.overview.ads.adverts}</dt><dd>{dash(ads?.adverts, fmt)}</dd></div><div><dt>{x.overview.ads.active}</dt><dd>{dash(ads?.active, fmt)}</dd></div></dl>
          <button type="button" className="cd-btn is-secondary is-sm" onClick={() => onSection("999")}>{x.overview.open}<Icon name="arrowRight" size={15} /></button>
        </section>
        <section className="cd-li__channel">
          <header><h3>LinkedIn</h3><ConnChip x={x} status={state.channel.status} /></header>
          <dl className="cd-li__facts"><div><dt>{x.overview.li.published}</dt><dd>{fmt.number(state.effectiveness.published)}</dd></div><div><dt>{x.overview.li.drafts}</dt><dd>{fmt.number(open)}</dd></div><div><dt>{x.overview.next}</dt><dd>{next ? `${plannedText(next.planned, fmt, "—")} · ${next.title}` : x.overview.none}</dd></div></dl>
          <button type="button" className="cd-btn is-secondary is-sm" onClick={() => onSection("linkedin")}>{x.overview.open}<Icon name="arrowRight" size={15} /></button>
        </section>
      </div>
      <Panel title={x.overview.attention}>
        {items.length ? <ul className="cd-li__attention">{items.map((item) => <li key={item}><Icon name="alert" size={15} /><span>{item}</span></li>)}</ul> : <Empty text={x.overview.calm} icon="checkCircle" />}
      </Panel>
      <History kit={kit} state={state} limit={8} />
    </>
  );
}

function ConnChip({ x, status }: { x: LiText; status: LiConnStatus }) {
  const [tone, icon] = STATUS_TONE[status];
  return <Chip tone={tone} icon={icon} label={x.status[status]} />;
}

/* ---------------- LinkedIn: connection, links, publications ---------------- */
/** one publication of the plan = its language versions (one post a language, the series is their common key); a version is approved and published on its own */
type Unit = { key: string; series: string | null; object: string; planned: string | null; versions: Partial<Record<Lang, LiPost>>; earlier: LiPost[]; posts: LiPost[] };
function unitsOf(posts: LiPost[]): Unit[] {
  const map = new Map<string, LiPost[]>();
  for (const post of posts) {
    const key = post.series ? `s:${post.series}` : `p:${post.id}`;
    map.set(key, [...(map.get(key) ?? []), post]);
  }
  const list = [...map.entries()].map(([key, group]) => {
    const sorted = [...group].sort((a, b) => b.createdAt - a.createdAt);
    const versions: Partial<Record<Lang, LiPost>> = {};
    const earlier: LiPost[] = [];
    for (const l of LANGS) {
      const mine = sorted.filter((p) => p.lang === l);
      const current = mine.find((p) => p.status !== "archived") ?? mine[0];
      if (current) versions[l] = current;
      earlier.push(...mine.filter((p) => p !== current));
    }
    const live = group.filter((p) => p.status !== "archived");
    const planned = (live.length ? live : group).map((p) => p.planned).filter((d): d is string => Boolean(d)).sort()[0] ?? null;
    return { key, series: group[0].series ?? null, object: group[0].object, planned, versions, earlier, posts: group };
  });
  list.sort((a, b) => (a.planned ?? "9999").localeCompare(b.planned ?? "9999") || a.key.localeCompare(b.key));
  return list;
}
const unitState = (unit: Unit) => (unit.posts.every((p) => p.status === "archived") ? "archived" : unit.posts.some((p) => p.status === "published") ? "published" : "open");
/** OWNER decision 09.12.2026: Moscova 20 is promoted after the corporate test publication went through the API (the server holds the same rule) */
const brandTested = (state: LiState) => state.posts.some((p) => p.object === "brand" && p.status === "published" && p.publication?.via === "api");
const newSeries = () => `u-${Date.now().toString(36)}`;

type EditTarget = { post: LiPost | null; replaces?: LiPost; preset?: { object: string; lang: Lang; series: string | null; planned: string | null; langs: Lang[] } };

function Workspace({ kit, state }: { kit: Kit; state: LiState }) {
  const { x, can, busy, lang } = kit;
  const [filter, setFilter] = useState<"open" | "published" | "archived" | "all">("open");
  const [editing, setEditing] = useState<EditTarget | null>(null);
  const [seeding, setSeeding] = useState(false);
  const units = useMemo(() => unitsOf(state.posts), [state.posts]);
  const shown = units.filter((u) => filter === "all" || unitState(u) === filter);
  const tested = brandTested(state);

  // the starter plan: four publications, each with its RO · RU · EN versions, through the ordinary «create»; a version already in the plan
  // is refused by the server (series + language) and kept
  const seed = async () => {
    setSeeding(true); kit.setNotice(null);
    let made = 0, kept = 0, failed: string | null = null;
    for (const item of STARTER) {
      for (const l of LANGS) {
        const facts = item.object === "brand" ? null : kit.m20;
        const body = {
          object: item.object, lang: l, series: item.series, title: item.title[l], text: item.text(l, facts ? facts.text(l) : { area: null, availability: null, rates: [] }),
          link: item.link[l], media: [{ src: item.media.src, alt: item.media.alt[l] }], planned: item.planned, ...(facts?.snapshot ? { facts: facts.snapshot } : {}),
        };
        const answer = await deskRequest("POST", "/v1/desk/linkedin-posts", body, "LinkedIn");
        if ("data" in answer) made += 1;
        else if (answer.error === "series_exists") kept += 1;
        else { failed = answer.error; break; }
      }
      if (failed) break;
    }
    setSeeding(false);
    kit.setNotice(failed ? { tone: "error", text: x.failed(x.refusal[failed] ?? failed) } : { tone: "success", text: x.posts.starterDone(STARTER.length, made, kept) });
    await kit.reload();
  };

  // a missing language version of a publication: the publication without a series gets one first (no change of its words or approval)
  const addVersion = async (unit: Unit, l: Lang) => {
    let series = unit.series;
    if (!series) {
      const first = unit.posts[0];
      series = newSeries();
      if (!(await kit.run("PATCH", `/v1/desk/linkedin-posts/${first.id}`, { series }))) return;
    }
    setEditing({ post: null, preset: { object: unit.object, lang: l, series, planned: unit.planned, langs: LANGS.filter((code) => !unit.versions[code] || unit.versions[code]?.status === "archived") } });
  };

  return (
    <>
      <Connection kit={kit} state={state} />
      <Panel title={x.posts.title} count={units.filter((u) => unitState(u) !== "archived").length} action={can.prepare && serverMode ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy} onClick={() => setEditing({ post: null })}><Icon name="plus" size={16} /><span>{x.posts.create}</span></button> : undefined}>
        {can.prepare && serverMode ? <div className="cd-li__starter"><p className="cd-muted">{x.posts.starterNote}</p><button type="button" className="cd-btn is-secondary is-sm" disabled={seeding || busy} onClick={() => void seed()}><Icon name="calendar" size={15} /><span>{seeding ? x.posts.starterBusy : x.posts.starter}</span></button></div> : null}
        <p className="cd-muted cd-li__note">{x.units.rule}</p>
        <div className="cd-segment cd-li__filter" role="group" aria-label={x.posts.title}>
          {(["open", "published", "archived", "all"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={filter === key} onClick={() => setFilter(key)}>{x.posts.filter[key]}</button>)}
        </div>
        {shown.length ? <ul className="cd-li__units">{shown.map((unit) => <UnitCard key={unit.key} kit={kit} unit={unit} tested={tested} onEdit={(post) => setEditing({ post })} onUpdate={(post) => setEditing({ post: null, replaces: post })} onAdd={(l) => void addVersion(unit, l)} />)}</ul> : <Empty text={x.posts.empty} icon="megaphone" />}
      </Panel>
      <Links x={x} state={state} />
      <History kit={kit} state={state} limit={20} />
      {editing ? <Editor kit={kit} post={editing.post} replaces={editing.replaces ?? null} preset={editing.preset ?? null} lang={lang} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function Connection({ kit, state }: { kit: Kit; state: LiState }) {
  const { x, can, busy, run } = kit;
  const c = state.channel;
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const connect = () => void run<{ url: string }>("POST", "/v1/desk/linkedin/connect", {}, (data) => { kit.setNotice({ tone: "success", text: x.conn.going }); window.location.assign(data.url); });
  const live = c.status !== "not_configured" && c.status !== "disabled";
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  return (
    <Panel title={x.conn.title} action={<ConnChip x={x} status={c.status} />} className="cd-li__conn">
      <p className="cd-li__note">{x.statusNote[c.status]}</p>
      <dl className="cd-li__facts">
        <div><dt>{x.conn.modeLabel}</dt><dd>{c.mode === "api" ? x.conn.mode.api : x.conn.mode.manual}</dd></div>
        <div><dt>{x.conn.page}</dt><dd><a className="cd-link" href={state.links.page} target="_blank" rel="noopener noreferrer">{c.page.name ?? `linkedin.com/company/${c.page.vanity}`}</a></dd></div>
        {c.connectedAt ? <div><dt>{x.conn.connectedAt}</dt><dd>{stamp(kit, c.connectedAt)}{c.connectedBy ? ` · ${kit.fmt.person(c.connectedBy)}` : ""}</dd></div> : null}
        {c.expiresAt ? <div><dt>{x.conn.expires}</dt><dd>{stamp(kit, c.expiresAt)}{c.refreshable ? ` · ${x.conn.refreshable}` : ""}</dd></div> : null}
        {c.scopes.length ? <div><dt>{x.conn.scopes}</dt><dd className="cd-mono">{c.scopes.join(" · ")}</dd></div> : null}
        {c.missing.length ? <div><dt>{x.conn.missing}</dt><dd className="cd-mono">{c.missing.join(" · ")}</dd></div> : null}
        {c.checkedAt ? <div><dt>{x.conn.checked}</dt><dd>{stamp(kit, c.checkedAt)} · {c.check ? x.conn.check[c.check] ?? x.conn.checkUnread : "—"}</dd></div> : null}
      </dl>
      {can.manage && serverMode ? (
        <div className="cd-actions cd-actions--row">
          {live && c.status !== "connected" ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy} onClick={connect}><Icon name="key" size={15} /><span>{c.connectedAt ? x.conn.reconnect : x.conn.connect}</span></button> : null}
          {live && c.connectedAt ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={() => void run<{ check: string }>("POST", "/v1/desk/linkedin/check", {}, (data) => kit.setNotice({ tone: data.check === "ok" ? "success" : "error", text: data.check === "ok" ? x.conn.checkedOk : `${x.conn.checked}: ${x.conn.check[data.check] ?? x.conn.checkUnread}` }))}><Icon name="shield" size={15} /><span>{x.conn.checkNow}</span></button> : null}
          {live && c.connectedAt ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={() => void run<{ updated: number }>("POST", "/v1/desk/linkedin/stats", {}, (data) => kit.setNotice({ tone: "success", text: x.conn.statsDone(data.updated) }))}><Icon name="chart" size={15} /><span>{x.conn.statsNow}</span></button> : null}
          {c.connectedAt ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsking(true)}>{x.conn.disconnect}</button> : null}
        </div>
      ) : <p className="cd-muted cd-muted--note"><Icon name="lock" size={14} /> {x.conn.adminOnly}</p>}
      <details className="cd-li__setup">
        <summary>{x.conn.setup}</summary>
        <dl className="cd-li__facts">
          <div><dt>{x.conn.redirect}</dt><dd><code className="cd-mono">{c.setup.redirectUri ?? "—"}</code>{c.setup.redirectUri ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void copy(c.setup.redirectUri ?? "")}>{copied ? x.conn.copied : x.conn.copy}</button> : null}</dd></div>
          <div><dt>{x.conn.scopesAsked}</dt><dd className="cd-mono">{c.setup.scopes.join(" · ")}</dd></div>
          <div><dt>{x.conn.version}</dt><dd className="cd-mono">{c.setup.version}</dd></div>
        </dl>
      </details>
      {asking ? <Ask title={x.conn.disconnect} text={x.conn.disconnectAsk} x={x} busy={busy} onClose={() => setAsking(false)} onConfirm={async () => { if (await run("POST", "/v1/desk/linkedin/disconnect", {}, () => kit.setNotice({ tone: "success", text: x.conn.disconnected }))) setAsking(false); }} /> : null}
    </Panel>
  );
}

function Links({ x, state }: { x: LiText; state: LiState }) {
  const items: [string, string, Parameters<typeof Icon>[0]["name"]][] = [
    [x.links.page, state.links.page, "globe"], [x.links.admin, state.links.admin, "settings"], [x.links.inbox, state.links.inbox, "inbox"],
    [x.links.analytics, state.links.analytics, "chart"], [x.links.posts, state.links.posts, "megaphone"], [x.links.services, state.links.permittedServices, "users"],
  ];
  return (
    <Panel title={x.links.title}>
      <ul className="cd-li__links">{items.map(([label, href, icon]) => <li key={href}><a className="cd-li__ext" href={href} target="_blank" rel="noopener noreferrer"><Icon name={icon} size={16} /><span>{label}</span><Icon name="external" size={14} /></a></li>)}</ul>
      <p className="cd-muted cd-li__note">{x.links.note}</p>
    </Panel>
  );
}

/* ---------------- a publication and its language versions ---------------- */
function UnitCard({ kit, unit, tested, onEdit, onUpdate, onAdd }: { kit: Kit; unit: Unit; tested: boolean; onEdit: (post: LiPost) => void; onUpdate: (post: LiPost) => void; onAdd: (lang: Lang) => void }) {
  const { x, can, lang } = kit;
  const present = LANGS.filter((l) => unit.versions[l]);
  const [tab, setTab] = useState<Lang>(() => (unit.versions[lang] ? lang : present[0] ?? "ro"));
  const current = unit.versions[tab];
  const lead = unit.versions[lang] ?? (present[0] ? unit.versions[present[0]] : undefined);
  const gated = unit.object !== "brand" && !tested;
  const published = LANGS.filter((l) => l !== tab && unit.versions[l]?.status === "published");
  const older = unit.earlier.filter((p) => p.lang === tab);
  const tabsId = `li-${unit.key.replace(/[^a-z0-9-]/gi, "")}`;
  return (
    <li className={`cd-li__unit is-${unitState(unit)}`}>
      <header className="cd-li__unit-head">
        <div className="cd-li__unit-title">
          <b>{lead?.title || x.units.untitled}</b>
          <span className="cd-li__tags"><span>{x.objects[unit.object] ?? unit.object}</span></span>
        </div>
        <PlanDate kit={kit} unit={unit} />
      </header>
      <div className="cd-li__vtabs" role="tablist" aria-label={x.units.versions}>
        {LANGS.map((l) => {
          const v = unit.versions[l];
          return <button key={l} id={`${tabsId}-${l}`} type="button" role="tab" aria-selected={tab === l} aria-controls={`${tabsId}-panel`} className={`cd-li__vtab is-${v?.status ?? "missing"}`} onClick={() => setTab(l)}><b>{l.toUpperCase()}</b><span>{v ? x.status2[v.status] : x.units.none}</span></button>;
        })}
      </div>
      <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} className="cd-li__vpanel">
        {gated ? <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={15} /><span>{x.units.m20Wait}</span></p> : null}
        {current ? <Version kit={kit} post={current} gated={gated} otherPublished={published} onEdit={() => onEdit(current)} onUpdate={() => onUpdate(current)} />
          : <div className="cd-li__missing"><p className="cd-muted">{x.units.missing(tab.toUpperCase())}</p>{can.prepare && serverMode ? <button type="button" className="cd-btn is-secondary is-sm" disabled={kit.busy} onClick={() => onAdd(tab)}><Icon name="plus" size={15} /><span>{x.units.addVersion(tab.toUpperCase())}</span></button> : null}</div>}
        {older.length ? (
          <details className="cd-li__earlier">
            <summary>{x.units.earlier(older.length)}</summary>
            <ul>{older.map((p) => <li key={p.id}><span>{x.status2[p.status]}</span>{p.publication ? <span> · {stamp(kit, p.publication.at)}</span> : null}{p.publication?.url ? <a className="cd-link" href={p.publication.url} target="_blank" rel="noopener noreferrer"> {x.act.open}</a> : null}</li>)}</ul>
          </details>
        ) : null}
      </div>
    </li>
  );
}

/** the publication's plan date: one date for its versions (a plan, never a schedule: nothing is published by itself); a date never voids an approval */
function PlanDate({ kit, unit }: { kit: Kit; unit: Unit }) {
  const { x, fmt, can, busy } = kit;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(unit.planned?.slice(0, 10) ?? "");
  const [time, setTime] = useState(unit.planned?.slice(11, 16) ?? "");
  const editable = unit.posts.filter((p) => ["draft", "review", "approved", "rejected"].includes(p.status));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const planned = date ? (time ? `${date} ${time}` : date) : null;
    let failed: string | null = null;
    for (const post of editable) {
      if (post.planned === planned) continue;
      const answer = await deskRequest("PATCH", `/v1/desk/linkedin-posts/${post.id}`, { planned }, "LinkedIn");
      if (!("data" in answer) && !answer.waiting) { failed = answer.error; break; }
    }
    kit.setNotice(failed ? { tone: "error", text: x.failed(x.refusal[failed] ?? failed) } : { tone: "success", text: x.units.planSaved });
    setOpen(false);
    await kit.reload();
  };
  return (
    <div className="cd-li__plandate">
      <span><small>{x.units.planDate}</small><b>{plannedText(unit.planned, fmt, x.card.noPlan)}</b></span>
      {can.prepare && serverMode && editable.length ? (open ? (
        <form className="cd-li__plandate-form" onSubmit={(event) => void save(event)}>
          <input type="date" aria-label={x.editor.planned} value={date} onChange={(event) => setDate(event.target.value)} />
          <input type="time" aria-label={x.editor.time} value={time} disabled={!date} onChange={(event) => setTime(event.target.value)} />
          <button type="submit" className="cd-btn is-primary is-sm" disabled={busy}>{x.act.save}</button>
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen(false)}>{x.act.cancel}</button>
        </form>
      ) : <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen(true)}><Icon name="calendar" size={14} /><span>{x.units.planChange}</span></button>) : null}
    </div>
  );
}

/* ---------------- one language version ---------------- */
function Version({ kit, post, gated, otherPublished, onEdit, onUpdate }: { kit: Kit; post: LiPost; gated: boolean; otherPublished: Lang[]; onEdit: () => void; onUpdate: () => void }) {
  const { x, can, busy, run, fmt, state } = kit;
  const pt = usePremiumText().editor;
  const [ask, setAsk] = useState<null | "publish" | "reject" | "record" | "import" | "reset" | "remove" | "stats">(null);
  const [copied, setCopied] = useState(false);
  const [tone, icon] = POST_TONE[post.status];
  const api = state?.channel.mode === "api";
  const act = (action: string, body?: unknown) => run("POST", `/v1/desk/linkedin-posts/${post.id}/${action}`, body ?? {});
  const words = post.url && post.media.length && !post.text.includes(post.url) ? `${post.text}\n\n${post.url}` : post.text;
  const copy = async () => { try { await navigator.clipboard.writeText(words); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  const edit = ["draft", "review", "approved", "rejected"].includes(post.status);
  const unpublished = !post.publication && !["publishing", "published", "unknown"].includes(post.status);
  const reached = Boolean(post.publication) || ["published", "unknown"].includes(post.status);
  const image = post.media.find((m) => m.kind === "image");
  const extra = post.media.filter((m) => m.kind === "image").length - 1;
  /** the direct publication sends JPEG / PNG images only and never a video (linkedin-rules.ts) — otherwise the post goes by hand */
  const direct = liDirectMediaOk(post.media.map((m) => m.src));
  const fields = post.stale && !post.stale.done ? post.stale.fields.map((f) => x.facts[f as LiFact] ?? f).join(", ") : "";
  const ready = post.status === "approved" && !gated;
  return (
    <article className={`cd-li__post is-${post.status}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the media are the site's own sized files */}
      <div className="cd-li__post-media">{image ? <img src={publicAsset(image.src)} alt={image.alt} loading="lazy" decoding="async" /> : <Icon name="megaphone" size={22} />}{image && extra > 0 ? <span className="cd-li__more"><span aria-hidden="true">+{extra}</span><span className="cd-visually-hidden">{pt.li.more(extra)}</span></span> : null}</div>
      <div className="cd-li__post-body">
        <header className="cd-li__post-head">
          <b>{post.title || x.status2[post.status]}</b>
          <span className="cd-li__tags"><span className="cd-li__lang">{post.lang.toUpperCase()}</span></span>
          <Chip tone={tone} icon={icon} label={x.status2[post.status]} />
        </header>
        <p className="cd-li__text">{post.text}</p>
        <dl className="cd-li__meta">
          <div><dt>{x.card.link}</dt><dd>{post.url ? <a className="cd-link" href={post.url} target="_blank" rel="noopener noreferrer">{post.link}</a> : x.card.noLink}</dd></div>
          {post.names?.createdBy ? <div><dt>{x.card.created}</dt><dd>{fmt.person(post.names.createdBy)}</dd></div> : null}
          {post.approval ? <div><dt>{x.card.approved}</dt><dd>{post.names?.approvedBy ? fmt.person(post.names.approvedBy) : "—"} · {stamp(kit, post.approval.at)}</dd></div> : null}
          {post.publication ? <div><dt>{x.card.published}</dt><dd>{post.names?.publishedBy ? fmt.person(post.names.publishedBy) : "—"} · {stamp(kit, post.publication.at)} · {x.card.via[post.publication.via]}</dd></div> : null}
        </dl>
        {post.replaces ? <p className="cd-muted cd-muted--note">{x.card.replaces}</p> : null}
        {post.status === "approved" && !post.approvedCurrent ? <p className="cd-band cd-band--quiet" role="note"><Icon name="alert" size={15} /><span>{x.card.changedAfter}</span></p> : null}
        {post.rejection?.note && post.status === "rejected" ? <p className="cd-band cd-band--quiet" role="note"><Icon name="note" size={15} /><span>{post.rejection.note}</span></p> : null}
        {post.lastError && post.status !== "published" ? <p className="cd-band cd-band--quiet" role="note"><Icon name="alert" size={15} /><span>{x.card.lastError(post.lastError)}</span></p> : null}
        {post.status === "unknown" || post.status === "publishing" ? <p className="cd-band cd-band--error" role="note"><Icon name="alert" size={15} /><span>{x.card.unknown}</span></p> : null}
        {ready && !api && can.publish ? <p className="cd-band cd-band--quiet" role="note"><Icon name="note" size={15} /><span>{x.card.manual}</span></p> : null}
        {ready && api && can.publish && !direct ? <p className="cd-band cd-band--quiet" role="note"><Icon name="note" size={15} /><span>{sentence(post.media.some((m) => liIsVideo(m.src)) ? x.refusal.video_manual : x.refusal.image_format)}</span></p> : null}
        {ready && otherPublished.length ? <p className="cd-muted cd-muted--note">{x.units.otherPublished(otherPublished.map((l) => l.toUpperCase()).join(", "))}</p> : null}
        {fields ? <p className="cd-band cd-band--quiet" role="note"><Icon name="alert" size={15} /><span>{x.card.stale(fields)}</span></p> : post.stale?.done ? <p className="cd-muted">{x.card.staleClosed}</p> : null}
        {post.stats ? <p className="cd-li__stats">{STATS.map((k) => `${x.effect.stat[k]}: ${dash(post.stats?.[k], fmt)}`).join(" · ")} <small>({x.effect.source[post.stats.source]}, {x.effect.readAt(stamp(kit, post.stats.at))})</small></p> : null}
        {serverMode ? (
          <div className="cd-actions cd-li__actions">
            {edit && can.prepare ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={onEdit}>{x.act.edit}</button> : null}
            {(post.status === "draft" || post.status === "rejected") && can.prepare ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy || !post.text} onClick={() => void act("submit")}>{x.act.submit}</button> : null}
            {(post.status === "review" || post.status === "draft") && can.approve ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy || !post.text} onClick={() => void act("approve")}>{x.act.approve}</button> : null}
            {(post.status === "review" || post.status === "approved") && can.approve ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsk("reject")}>{x.act.reject}</button> : null}
            {ready && can.publish && api && direct ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy || !post.approvedCurrent} onClick={() => setAsk("publish")}><Icon name="megaphone" size={15} /><span>{x.act.publishLang(post.lang.toUpperCase())}</span></button> : null}
            {(ready || post.status === "unknown" || post.status === "publishing" || post.status === "published") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => void copy()}>{copied ? x.act.copied : x.act.copy}</button> : null}
            {ready && can.publish && state ? <a className="cd-btn is-secondary is-sm" href={state.links.admin} target="_blank" rel="noopener noreferrer">{x.act.openPage}<Icon name="external" size={14} /></a> : null}
            {(ready || post.status === "unknown" || post.status === "publishing") && can.publish ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={() => setAsk("record")}>{x.act.record}</button> : null}
            {(post.status === "unknown" || post.status === "publishing") && can.publish ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsk("reset")}>{x.act.reset}</button> : null}
            {unpublished && post.status !== "approved" && !gated && can.publish ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsk("import")}>{x.act.import}</button> : null}
            {post.status === "published" && post.publication?.url ? <a className="cd-btn is-secondary is-sm" href={post.publication.url} target="_blank" rel="noopener noreferrer">{x.act.open}<Icon name="external" size={14} /></a> : null}
            {post.status === "published" && can.manage ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsk("stats")}>{x.act.stats}</button> : null}
            {post.status === "published" && fields && can.prepare ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy} onClick={onUpdate}>{x.act.update}</button> : null}
            {post.status === "published" && fields && can.prepare ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => void act("stale-done")}>{x.act.staleDone}</button> : null}
            {post.status !== "archived" && post.status !== "publishing" && post.status !== "unknown" && (reached ? can.approve : can.prepare) ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => void act("archive")}>{x.act.archive}</button> : null}
            {unpublished && can.prepare ? <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => setAsk("remove")}>{x.act.remove}</button> : null}
          </div>
        ) : null}
      </div>
      {ask === "publish" ? <Ask title={x.act.publishLang(post.lang.toUpperCase())} text={`${x.act.publishAsk(post.title)}${otherPublished.length ? ` ${x.units.otherPublished(otherPublished.map((l) => l.toUpperCase()).join(", "))}` : ""}`} x={x} busy={busy} onClose={() => setAsk(null)} onConfirm={async () => { await act("publish"); setAsk(null); }} /> : null}
      {ask === "reset" ? <Ask title={x.act.reset} text={x.act.resetAsk} x={x} busy={busy} onClose={() => setAsk(null)} onConfirm={async () => { if (await act("reset")) setAsk(null); }} /> : null}
      {ask === "remove" ? <Ask title={x.act.remove} text={x.act.removeAsk} x={x} busy={busy} onClose={() => setAsk(null)} onConfirm={async () => { if (await run("DELETE", `/v1/desk/linkedin-posts/${post.id}`)) setAsk(null); }} /> : null}
      {ask === "reject" ? <Ask title={x.act.reject} x={x} busy={busy} field={{ label: x.act.rejectNote, max: 300 }} onClose={() => setAsk(null)} onConfirm={async (note) => { if (await act("reject", { note: note || null })) setAsk(null); }} /> : null}
      {ask === "record" || ask === "import" ? <Ask title={ask === "record" ? x.act.record : x.act.import} text={x.act.recordHelp} x={x} busy={busy} field={{ label: x.act.recordLabel, max: 400, placeholder: "https://www.linkedin.com/feed/update/urn:li:share:…", required: true }} onClose={() => setAsk(null)} onConfirm={async (url) => { if (await act(ask, { url })) setAsk(null); }} /> : null}
      {ask === "stats" ? <StatsAsk kit={kit} post={post} onClose={() => setAsk(null)} /> : null}
    </article>
  );
}

/** a refusal phrase of the server (lower case, no full stop) as a sentence of its own */
const sentence = (phrase: string) => `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}.`;

/** a confirmation, with one optional text field */
function Ask({ title, text, x, busy, field, onClose, onConfirm }: { title: string; text?: string; x: LiText; busy: boolean; field?: { label: string; max: number; placeholder?: string; required?: boolean }; onClose: () => void; onConfirm: (value: string) => Promise<void> | void }) {
  const [value, setValue] = useState("");
  const submit = (event: FormEvent) => { event.preventDefault(); void onConfirm(value.trim()); };
  return (
    <Drawer title={title} onClose={onClose}>
      <form className="cd-li__ask" onSubmit={submit}>
        {text ? <p>{text}</p> : null}
        {field ? <label className="cd-field"><span className="cd-field__label">{field.label}</span>{field.max > 300 ? <input value={value} maxLength={field.max} placeholder={field.placeholder} required={field.required} onChange={(event) => setValue(event.target.value)} /> : <textarea value={value} maxLength={field.max} rows={3} onChange={(event) => setValue(event.target.value)} />}</label> : null}
        <div className="cd-actions"><button type="submit" className="cd-btn is-primary" disabled={busy || Boolean(field?.required && !value.trim())}>{x.act.confirm}</button><button type="button" className="cd-btn is-tertiary" onClick={onClose}>{x.act.cancel}</button></div>
      </form>
    </Drawer>
  );
}

function StatsAsk({ kit, post, onClose }: { kit: Kit; post: LiPost; onClose: () => void }) {
  const { x, busy, run } = kit;
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(STATS.map((k) => [k, typeof post.stats?.[k] === "number" ? String(post.stats?.[k]) : ""])));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = Object.fromEntries(STATS.map((k) => [k, values[k].trim() === "" ? null : Number(values[k].replace(/\s/g, ""))]));
    if (await run("POST", `/v1/desk/linkedin-posts/${post.id}/stats`, body)) onClose();
  };
  return (
    <Drawer title={x.effect.manualTitle} kicker={post.title} onClose={onClose}>
      <form className="cd-li__ask" onSubmit={(event) => void submit(event)}>
        <p className="cd-muted">{x.effect.manualNote}</p>
        <div className="cd-li__statgrid">{STATS.map((k) => <label key={k} className="cd-field"><span className="cd-field__label">{x.effect.stat[k]}</span><input inputMode="numeric" pattern="[0-9 ]*" value={values[k]} onChange={(event) => setValues((v) => ({ ...v, [k]: event.target.value }))} /></label>)}</div>
        <div className="cd-actions"><button type="submit" className="cd-btn is-primary" disabled={busy}>{x.act.save}</button><button type="button" className="cd-btn is-tertiary" onClick={onClose}>{x.act.cancel}</button></div>
      </form>
    </Drawer>
  );
}

/* ---------------- the editor ---------------- */
/** one medium of a post, in the post's order: an image (one to nine) or one video alone — site files only (linkedin-rules.ts) */
type MediaItem = { src: string; alt: string };
const libraryAlt = (src: string, lang: Lang) => LIBRARY.find((m) => m.src === src)?.alt[lang] ?? "";

/**
 * The post editor — the Desk's editor kit (premium UI pass 2): the post as it will read on the Page on the left (it stays in view while the
 * form scrolls), the form in cards on the right, the save pinned at the bottom. What it may send is the server's (linkedin-rules.ts): up to
 * LI_MEDIA_MAX site images in order, or one video alone; the server stays the judge and refuses anything else.
 */
function Editor({ kit, post, replaces, preset, lang, onClose }: { kit: Kit; post: LiPost | null; replaces: LiPost | null; preset: EditTarget["preset"] | null; lang: Lang; onClose: () => void }) {
  const { x, busy, run } = kit;
  const pt = usePremiumText().editor;
  const base = post ?? replaces;
  const fresh = !base && !preset;
  const [object, setObject] = useState<string>(base?.object ?? preset?.object ?? "brand");
  const [postLang, setPostLang] = useState<Lang>(base?.lang ?? preset?.lang ?? lang);
  const series = base?.series ?? preset?.series ?? null;
  const [title, setTitle] = useState(base?.title ?? "");
  const [text, setText] = useState(base?.text ?? "");
  const [link, setLink] = useState<string>(base?.link ?? "");
  const [linkTitle, setLinkTitle] = useState(base?.linkTitle ?? "");
  const [items, setItems] = useState<MediaItem[]>(() => (base?.media ?? []).map((m) => ({ src: m.src, alt: m.alt })));
  const [date, setDate] = useState((base?.planned ?? preset?.planned)?.slice(0, 10) ?? "");
  const [time, setTime] = useState((base?.planned ?? preset?.planned)?.slice(11, 16) ?? "");
  const [facts, setFacts] = useState<Facts | null>(replaces ? null : base?.facts ?? null);
  const unit = object === "moscova-20" ? kit.m20 : null;
  const pages = PAGES.filter((p) => p.objects.includes(object));
  const video = items.find((m) => liIsVideo(m.src)) ?? null;
  const images = items.filter((m) => !liIsVideo(m.src));
  /** the frames on offer: the library (the site's own JPEGs) and the post's own other site images, described in the post's language */
  const options = useMemo<PhotoOption[]>(() => {
    const own = (base?.media ?? []).filter((m) => !liIsVideo(m.src) && LI_MEDIA_SRC.test(m.src) && !LIBRARY.some((l) => l.src === m.src));
    return [
      ...LIBRARY.filter((m) => LI_MEDIA_SRC.test(m.src)).map((m) => ({ id: m.src, src: publicAsset(m.src), caption: m.alt[postLang] })),
      ...own.map((m) => ({ id: m.src, src: publicAsset(m.src), caption: m.alt || undefined })),
    ];
  }, [base, postLang]);
  const choose = (srcs: string[]) => setItems((current) => srcs.map((src) => current.find((m) => m.src === src) ?? { src, alt: libraryAlt(src, postLang) || (base?.media.find((m) => m.src === src)?.alt ?? "") }));
  const setAltOf = (src: string, value: string) => setItems((current) => current.map((m) => (m.src === src ? { ...m, alt: value } : m)));
  const insertFacts = () => {
    if (!unit?.snapshot) return;
    const f = unit.text(postLang);
    const lines = [[f.area, f.availability].filter(Boolean).join(" · "), ...f.rates.map((r) => `· ${r}`)].filter(Boolean).join("\n");
    setText((current) => (current ? `${current.trimEnd()}\n\n${lines}` : lines));
    setFacts(unit.snapshot);
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!liMediaMixOk(items.map((m) => m.src))) { kit.setNotice({ tone: "error", text: x.failed(x.refusal.media_mix) }); return; }
    // every medium goes back in the post's order: the editor of live 3f00c689 sent media[0] only, so saving a multi-image post dropped every
    // image but the first (production defect, fixed by d2984948) — never send a subset of what the post carries
    const body = {
      object, lang: postLang, ...(post ? {} : { series: series ?? newSeries() }), title: title.trim(), text, link: link || null, linkTitle: linkTitle.trim() || null,
      media: items.map((m) => ({ src: m.src, alt: m.alt.trim() })), planned: date ? (time ? `${date} ${time}` : date) : null,
      ...(object === "moscova-20" ? { facts } : {}), ...(replaces && !post ? { replaces: replaces.id } : {}),
    };
    const ok = post ? await run("PATCH", `/v1/desk/linkedin-posts/${post.id}`, body) : await run("POST", "/v1/desk/linkedin-posts", body);
    if (ok) { kit.setNotice({ tone: "success", text: x.editor.saved }); onClose(); }
  };
  const status = post ? POST_TONE[post.status] : null;
  const preview = (
    <BlockPreview label={pt.previewPlain} aside={post && status ? <Chip tone={status[0]} icon={status[1]} label={x.status2[post.status]} /> : null}>
      <div className="cd-li__feed"><Preview x={x} text={text} media={items} link={link} linkTitle={linkTitle} more={pt.li.more} /></div>
    </BlockPreview>
  );
  return (
    <Drawer size="xl" title={post ? x.editor.edit : preset ? x.units.addVersion(preset.lang.toUpperCase()) : replaces ? x.act.update : x.editor.create} kicker="LinkedIn" onClose={onClose}>
      <form className="cd-li__editor" onSubmit={(event) => void save(event)}>
        <EditorSplit preview={preview}>
          <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={15} /><span>{x.editor.rule}</span></p>
          {replaces ? <p className="cd-band cd-band--quiet" role="note"><Icon name="note" size={15} /><span>{x.card.replaces}: {replaces.title}</span></p> : null}
          <EditorCard title={x.editor.object}>
            <label className="cd-field"><span className="cd-visually-hidden">{x.editor.object}</span><select className="cd-select" value={object} disabled={!fresh} onChange={(event) => { setObject(event.target.value); setLink(""); setFacts(null); }}>{OBJECTS.map((o) => <option key={o} value={o}>{x.objects[o]}</option>)}</select></label>
            <div className="cd-li__row cd-li__row--meta">
              <label className="cd-field"><span className="cd-field__label">{x.editor.lang}</span><select className="cd-select" value={postLang} disabled={Boolean(base)} onChange={(event) => setPostLang(event.target.value as Lang)}>{(preset ? preset.langs : LANGS).map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select></label>
              <label className="cd-field"><span className="cd-field__label">{x.editor.title}</span><input value={title} maxLength={200} required onChange={(event) => setTitle(event.target.value)} /></label>
            </div>
          </EditorCard>
          <EditorCard title={x.editor.text} hint={x.editor.hashtags}>
            <label className="cd-field"><span className="cd-visually-hidden">{x.editor.text}</span><textarea value={text} rows={12} maxLength={MAX} onChange={(event) => setText(event.target.value)} /><small className={`cd-muted cd-li__count${text.length > MAX - 200 ? " is-warn" : ""}`}>{x.editor.count(text.length, MAX)}</small></label>
            {object === "moscova-20" ? (
              <section className="cd-li__facts-box">
                <div><b>{x.editor.facts}</b><p className="cd-muted">{x.editor.factsNote}</p>{facts ? <p className="cd-muted">{x.editor.factsSaved([facts.area ? `${kit.fmt.number(facts.area)} m²` : null, ...facts.rates.map((r) => `${r.level} ${r.rate}`), facts.availability].filter(Boolean).join(" · "))}</p> : null}</div>
                {unit?.snapshot ? <button type="button" className="cd-btn is-secondary is-sm" onClick={insertFacts}><Icon name="arrowRight" size={15} /><span>{x.editor.insertFacts}</span></button> : <p className="cd-muted">{x.editor.noFacts}</p>}
              </section>
            ) : null}
          </EditorCard>
          <EditorCard title={pt.li.images} hint={pt.li.mediaHint}>
            {video ? (
              <div className="cd-li__video">
                <video src={publicAsset(video.src)} preload="metadata" muted playsInline aria-hidden="true" />
                <div><b>{pt.li.video}</b><p className="cd-muted">{pt.li.videoNote}</p></div>
                <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setItems([])}>{pt.photos.remove}</button>
              </div>
            ) : <PhotoGrid options={options} value={images.map((m) => m.src)} onChange={choose} max={LI_MEDIA_MAX} label={pt.li.images} disabled={busy} />}
            {images.length ? (
              <div className="cd-li__alts">
                {images.map((m, index) => <label key={m.src} className="cd-field"><span className="cd-field__label">{images.length > 1 ? `${x.editor.alt} · ${index + 1}` : x.editor.alt}</span><input value={m.alt} maxLength={300} placeholder={libraryAlt(m.src, postLang) || undefined} onChange={(event) => setAltOf(m.src, event.target.value)} /></label>)}
              </div>
            ) : null}
          </EditorCard>
          <EditorCard title={x.editor.link} hint={x.editor.utm}>
            <label className="cd-field"><span className="cd-visually-hidden">{x.editor.link}</span><select className="cd-select" value={link} onChange={(event) => setLink(event.target.value)}><option value="">{x.editor.linkNone}</option>{pages.map((p) => <option key={p.key} value={pagePath(p.path, postLang)}>{x.pages[p.key]} · {pagePath(p.path, postLang)}</option>)}{link && !pages.some((p) => pagePath(p.path, postLang) === link) ? <option value={link}>{link}</option> : null}</select></label>
            {link && !items.length ? <label className="cd-field"><span className="cd-field__label">{x.editor.linkTitle}</span><input value={linkTitle} maxLength={200} onChange={(event) => setLinkTitle(event.target.value)} /></label> : null}
          </EditorCard>
          <EditorCard title={x.editor.planned}>
            <div className="cd-li__row cd-li__row--when">
              <label className="cd-field"><span className="cd-visually-hidden">{x.editor.planned}</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-visually-hidden">{x.editor.time}</span><input type="time" value={time} disabled={!date} onChange={(event) => setTime(event.target.value)} /></label>
            </div>
          </EditorCard>
          {post && (post.status === "approved" || post.status === "review") ? <p className="cd-muted">{x.editor.approvalNote}</p> : null}
          <StickyActions>
            <button type="submit" className="cd-btn is-primary" disabled={busy || !title.trim() || text.length > MAX}>{busy ? x.act.saving : x.act.save}</button>
            <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{x.act.cancel}</button>
          </StickyActions>
        </EditorSplit>
      </form>
    </Drawer>
  );
}

/**
 * how the post reads on the Page: the company, the text, then the media in the post's order — one image, a multi-image layout of two to
 * nine (five tiles at most, the last one counts the rest), one video — or, with no media, the link card (the server appends the link to
 * the text when there is media)
 */
function Preview({ x, text, media, link, linkTitle, more }: { x: LiText; text: string; media: MediaItem[]; link: string; linkTitle: string; more: (n: number) => string }) {
  const video = media.length === 1 && liIsVideo(media[0].src) ? media[0] : null;
  const images = video ? [] : media.filter((m) => !liIsVideo(m.src));
  const shown = images.slice(0, 5);
  const rest = images.length - shown.length;
  const cardTitle = linkTitle.trim();
  return (
    <figure className="cd-li__preview" aria-label="LinkedIn">
      <header><span className="cd-li__avatar" aria-hidden="true">M</span><span><b>MEGAPARC</b><small>LinkedIn</small></span></header>
      <p className="cd-li__text">{text || "…"}{link && media.length ? `\n\nhttps://www.megaparc.md${link}?utm_source=linkedin…` : ""}</p>
      {video ? <video className="cd-li__pvideo" src={publicAsset(video.src)} preload="metadata" muted playsInline />
        : shown.length ? (
          <div className={`cd-li__pgrid is-${shown.length}`}>
            {shown.map((m, index) => (
              <span key={m.src} className="cd-li__pimg">
                {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the media are the site's own sized files */}
                <img src={publicAsset(m.src)} alt={m.alt} loading="lazy" decoding="async" />
                {rest > 0 && index === shown.length - 1 ? <b className="cd-li__pmore"><span aria-hidden="true">+{rest}</span><span className="cd-visually-hidden">{more(rest)}</span></b> : null}
              </span>
            ))}
          </div>
        ) : link ? <div className="cd-li__article"><b>{cardTitle || "www.megaparc.md"}</b><span>{cardTitle ? "www.megaparc.md" : link}</span></div> : null}
      <figcaption className="cd-visually-hidden">{x.editor.text}</figcaption>
    </figure>
  );
}

/* ---------------- the content plan ---------------- */
function Plan({ kit, state }: { kit: Kit; state: LiState }) {
  const { x, fmt } = kit;
  const groups = useMemo(() => {
    const list = unitsOf(state.posts).filter((unit) => unitState(unit) !== "archived");
    const weeks = new Map<string, typeof list>();
    for (const group of list) {
      const day = group.planned?.slice(0, 10) ?? null;
      const monday = day ? addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7)) : "none";
      weeks.set(monday, [...(weeks.get(monday) ?? []), group]);
    }
    return [...weeks.entries()];
  }, [state.posts]);
  if (!groups.length) return <Panel title={x.plan.title}><Empty text={x.plan.empty} icon="calendar" /></Panel>;
  return (
    <Panel title={x.plan.title} count={groups.reduce((n, [, list]) => n + list.length, 0)}>
      <ol className="cd-li__plan">
        {groups.map(([week, list]) => (
          <li key={week}>
            <h4>{week === "none" ? x.plan.noDate : x.plan.week(fmt.dayMonth(week))}</h4>
            <ul>{list.map((unit) => {
              const lead = unit.versions[kit.lang] ?? LANGS.map((l) => unit.versions[l]).find(Boolean) ?? unit.posts[0];
              return (
                <li key={unit.key} className="cd-li__plan-item">
                  <span className="cd-li__plan-date">{plannedText(unit.planned, fmt, "—")}</span>
                  <span className="cd-li__plan-title"><b>{lead.title}</b><small>{x.objects[unit.object] ?? unit.object}{unit.series ? ` · ${unit.series}` : ` · ${x.plan.single}`}</small></span>
                  <span className="cd-li__plan-langs" aria-label={x.plan.languages}>{LANGS.map((l) => { const p = unit.versions[l]; return p ? <span key={l} className={`cd-li__plan-lang is-${p.status}`} title={x.status2[p.status]}>{l.toUpperCase()} · {x.status2[p.status]}</span> : <span key={l} className="cd-li__plan-lang is-missing">{l.toUpperCase()} · —</span>; })}</span>
                </li>
              );
            })}</ul>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/* ---------------- performance ---------------- */
function Effect({ kit, state }: { kit: Kit; state: LiState }) {
  const { x, fmt, can, busy, run } = kit;
  const e = state.effectiveness;
  const live = state.posts.filter((p) => p.status === "published");
  const rate = typeof e.engagementRate === "number" ? `${(e.engagementRate * 100).toFixed(1).replace(".", kit.lang === "en" ? "." : ",")} %` : "—";
  const tiles: [string, string][] = [[x.effect.published, fmt.number(e.published)], [x.effect.withStats, fmt.number(e.withStats)], ...STATS.map((k) => [x.effect.stat[k], dash(e[k], fmt)] as [string, string]), [x.effect.engagement, rate]];
  const funnel = ["enquiries", "qualified", "viewings", "negotiations", "contracts", "spend", "cac", "romi"] as const;
  return (
    <>
      <Panel title={x.effect.title} action={can.manage && serverMode && state.channel.mode === "api" ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={() => void run<{ updated: number }>("POST", "/v1/desk/linkedin/stats", {}, (data) => kit.setNotice({ tone: "success", text: x.conn.statsDone(data.updated) }))}><Icon name="chart" size={15} /><span>{x.effect.refresh}</span></button> : undefined}>
        <dl className="cd-li__tiles">{tiles.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <p className="cd-muted cd-li__note">{x.effect.keep}</p>
      </Panel>
      <Panel title={x.effect.funnel}>
        <dl className="cd-li__tiles is-funnel">{funnel.map((k) => <div key={k}><dt>{x.effect.step[k]}</dt><dd>{dash(e[k], fmt)}</dd></div>)}</dl>
        <p className="cd-muted cd-li__note">{x.effect.funnelNote}</p>
      </Panel>
      <Panel title={x.effect.perPost} count={live.length}>
        {live.length ? (
          <div className="cd-scroll"><table className="cd-table cd-li__table">
            <thead><tr><th scope="col">{x.posts.title}</th>{STATS.map((k) => <th key={k} scope="col">{x.effect.stat[k]}</th>)}<th scope="col">{x.card.published}</th></tr></thead>
            <tbody>{live.map((p) => <tr key={p.id}><th scope="row">{p.title} <span className="cd-li__lang">{p.lang.toUpperCase()}</span></th>{STATS.map((k) => <td key={k} className="cd-tabular">{dash(p.stats?.[k], fmt)}</td>)}<td>{stamp(kit, p.publication?.at ?? null)}{p.stats ? <small> · {x.effect.source[p.stats.source]}</small> : null}</td></tr>)}</tbody>
          </table></div>
        ) : <Empty text={x.posts.empty} icon="chart" />}
      </Panel>
    </>
  );
}

function History({ kit, state, limit }: { kit: Kit; state: LiState; limit: number }) {
  const { x, fmt, lang } = kit;
  const rows = state.history.slice(0, limit);
  return (
    <Panel title={x.history.title}>
      {rows.length ? <ul className="cd-li__history">{rows.map((row, index) => <li key={`${row.at}-${index}`}><time>{stamp(kit, row.at)}</time><span>{journal(row.detail, lang)}</span>{row.staff ? <small>{fmt.person(row.staff)}</small> : null}</li>)}</ul> : <Empty text={x.history.empty} icon="log" />}
    </Panel>
  );
}

/* ---------------- the demonstration (owner-demo only — never a working cabinet) ---------------- */
function demoState(properties: DeskProperty[]): LiState {
  const facts = unitFacts(properties, "moscova-20");
  const posts: LiPost[] = STARTER.flatMap((item, i) => LANGS.map((l, j) => ({
    id: `li-demo${i}${j}xx`.slice(0, 11), object: item.object, campaign: item.object === "brand" ? "megaparc_brand" : "moscova20_leasing", lang: l, title: item.title[l],
    text: item.text(l, item.object === "brand" ? { area: null, availability: null, rates: [] } : facts.text(l)), link: item.link[l], linkTitle: null,
    media: [{ src: item.media.src, alt: item.media.alt[l], kind: "image" as const }], facts: item.object === "brand" ? null : facts.snapshot, planned: item.planned, replaces: null, series: item.series,
    status: "draft" as const, createdBy: "", createdAt: 0, updatedAt: 0, review: null, approval: null, rejection: null, publication: null, lastError: null, stats: null, stale: null,
    url: `https://www.megaparc.md${item.link[l]}?utm_source=linkedin&utm_medium=social`, utmContent: `li-demo-${l}`, approvedCurrent: false,
  })));
  const page = "https://www.linkedin.com/company/megaparc";
  return {
    channel: { status: "disabled", mode: "manual", page: { url: page, vanity: "megaparc", orgId: null, name: null }, connectedAt: null, connectedBy: null, expiresAt: null, refreshable: false, scopes: [], missing: [], checkedAt: null, check: null, setup: { redirectUri: "https://desk.megaparc.md/v1/linkedin/callback", scopes: ["w_organization_social", "r_organization_social", "rw_organization_admin"], version: "202611" }, comments: false },
    links: { page: `${page}/`, admin: `${page}/admin/dashboard/`, inbox: `${page}/admin/inbox/`, analytics: `${page}/admin/analytics/updates/`, posts: `${page}/admin/page-posts/published/`, permittedServices: "https://www.linkedin.com/mypreferences/d/data-sharing-for-permitted-services" },
    posts,
    effectiveness: { published: 0, withStats: 0, impressions: null, reach: null, clicks: null, reactions: null, comments: null, reposts: null, engagementRate: null, enquiries: null, qualified: null, viewings: null, negotiations: null, contracts: null, spend: null, cac: null, romi: null },
    history: [], can: { manage: false, prepare: false, approve: false, publish: false },
  };
}

