"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { ClientCard, NewVisit, VisitCard, type Ctx } from "@/components/commercial-desk/cards";
import { Chat } from "@/components/commercial-desk/chat";
import { StaffSection } from "@/components/commercial-desk/staff";
import { Clients, Deals, History, Offers, Requests, Schedule, Today, Visits, WeekCalendar, sectionCount, type SectionKey } from "@/components/commercial-desk/sections";
import { Properties, type DeskProperty } from "@/components/commercial-desk/properties";
import { CommercialAnalytics } from "@/components/commercial-desk/commercial-analytics-view";
import { Ads } from "@/components/commercial-desk/ads";
import { SiteContent } from "@/components/commercial-desk/cms";
import type { CmsEditorData } from "@/components/commercial-desk/cms-remote";
import { Marketing } from "@/components/commercial-desk/marketing";
import { MARKETING_DEMO } from "@/components/commercial-desk/marketing-demo";
import { Partners } from "@/components/commercial-desk/partners";
import { partnersModuleOn, partnersRead } from "@/components/commercial-desk/partners-adapter";
import { Settings, readinessLines, type Readiness } from "@/components/commercial-desk/settings";
import { Tasks } from "@/components/commercial-desk/tasks";
import { VIEW_KEYS } from "@/components/commercial-desk/nav-state";
import { DRILL_KEYS, ReturnLink } from "@/components/commercial-desk/drill";
import { DemoBand } from "@/components/commercial-desk/demo-band";
import { ActiveSearchPrototype, ChannelsPrototype, ContentPlanPrototype, ContractsPrototype, MediaLibraryPrototype, OfferPrototype, PROTOTYPES_ON, SearchIntelPrototype, useIntelPartLabels, VacanciesPrototype } from "@/components/commercial-desk/prototypes";
import { GoogleSection } from "@/components/commercial-desk/google-analytics";
import { SectionShell } from "@/components/commercial-desk/section-shell";
import { useTabRails } from "@/components/commercial-desk/kit-v2";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { SignIn, deskPayload } from "@/components/commercial-desk/sign-in";
import { DevicesDrawer, StepUpDialog } from "@/components/commercial-desk/session-controls";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, setCompact, useCompact } from "@/components/commercial-desk/ui";
import { chooseDeskLang, DESK_LANGS, useDeskLang, useDeskText, type DeskText } from "@/components/commercial-desk/i18n";
import { useFmt } from "@/components/commercial-desk/labels";
import { deskPages, deskStore, serverMode } from "@/components/visit-planner/remote";
import { serverIdOf } from "@/components/visit-planner/actions";
import { setAddress, useDeskRemote, useDeskState, useHash, useNow, useQuery } from "@/components/visit-planner/use-store";
import { can, type Permission } from "@/lib/visits/engine";
import { publicAsset } from "@/lib/site-data";

/** the approved logo file as the mask of .cd-logo — with the base path of the build (the OWNER preview lives under one) */
const LOGO = { "--cd-logo-url": `url("${publicAsset("/brand/megaparc-logo-compact.svg")}")` } as CSSProperties;

/**
 * COMMERCIAL DESK — the workspace of the MEGAPARC commercial department (OWNER «COMMERCIAL DESK · PREMIUM REAL ESTATE WORKSPACE»,
 * 04.12.2026, on top of «VISIT PLANNER & COMMERCIAL DESK» V1 / V2 and «FINALIZATION FOR PRODUCTION»). A persistent graphite sidebar
 * groups the sections in five (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026): Управление · Коммерческое развитие · Маркетинг и финансы ·
 * Управление контентом · Администрирование; phones get their own bottom bar and a «more» sheet. The former duplicates are parts of one
 * section — «Заявки и звонки» of «Обращения», «Просмотры» of «Календарь», «Расписание» of «Команда», «Объявления» and the site · Google of
 * «Каналы привлечения» — and their old addresses open the new place (ALIASES). A tab, a view or a filter inside a section lives in the query (nav-state.ts). Every
 * section shows only what the signed-in employee's roles allow — the server enforces the same table on every request; nothing here
 * widens a right. In the OWNER preview (no endpoint) the same cabinet runs on the browser's own demonstration record.
 */
type Group = "work" | "commerce" | "market" | "content" | "admin";
/** a place of the navigation: a section of the record (sections.tsx) or a new section of the five-group structure */
type NavKey = SectionKey | "search" | "contracts" | "channels" | "contentPlan" | "vacancies";
type NavItem = { key: NavKey; icon: IconName; group: Group; needs?: Permission };
const NAV: NavItem[] = [
  // УПРАВЛЕНИЕ — the day of the department
  { key: "today", icon: "home", group: "work" },
  // «Задачи» — a view of the record (the Release Manager's decision 10.12.2026), no server of its own
  { key: "tasks", icon: "checklist", group: "work" },
  // «Календарь» — the week and, as a part, the list of viewings (the former «Просмотры»)
  { key: "calendar", icon: "calendar", group: "work" },
  { key: "properties", icon: "building", group: "work" },
  // КОММЕРЧЕСКОЕ РАЗВИТИЕ — from the enquiry to the lease
  // «Обращения» — the dialogues (chat.read) and, as a part, the requests and calls (the former «Заявки и звонки», everyone)
  { key: "chat", icon: "inbox", group: "commerce" },
  { key: "clients", icon: "users", group: "commerce", needs: "client.read" },
  // «Активный поиск» (0b) — a prototype place until its view arrives (demonstration only)
  { key: "search", icon: "search", group: "commerce", needs: "client.read" },
  { key: "deals", icon: "deals", group: "commerce" },
  // «Партнёры» (RM 10.12.2026): offer.send | analytics.read; the demonstration always, the working mode while the server has the module
  // (state.modules.brokers — partners-adapter.ts)
  { key: "partners", icon: "briefcase", group: "commerce" },
  { key: "offers", icon: "offer", group: "commerce", needs: "client.read" },
  // «Договоры» (0b) — a prototype place until its view arrives (demonstration only)
  { key: "contracts", icon: "note", group: "commerce", needs: "client.read" },
  // МАРКЕТИНГ И ФИНАНСЫ
  // «Каналы привлечения» (86): all channels (prototype), the adverts 999 · LinkedIn (the former «Объявления», ads.read), the site · Google
  // (formerly at the end of «Аналитика», analytics.read) — shown to whoever may read one of its parts
  { key: "channels", icon: "megaphone", group: "market" },
  // «Контент-план» (86) — a prototype place (demonstration only)
  { key: "contentPlan", icon: "clock", group: "market", needs: "mkt.read" },
  // «Бюджеты и расходы» (OWNER O1–O7, 09.12.2026): mkt.read — the administrator, the manager (no money: fin.read), management; shown only
  // while the server has the module on (state.modules.marketing) — with it off the server's routes answer 404
  { key: "marketing", icon: "wallet", group: "market", needs: "mkt.read" },
  { key: "analytics", icon: "chart", group: "market", needs: "analytics.read" },
  // УПРАВЛЕНИЕ КОНТЕНТОМ
  // «Сайт» (CMS stage 1, RM review of CMS v1): the texts and photographs of the Moscova 20 / Moscova 9 pages — cms.read; in the working mode
  // shown only while the server has the module for this session (state.modules.cms: CMS_ENABLED "true", or "owner" and the OWNER signed in)
  { key: "site", icon: "globe", group: "content", needs: "cms.read" },
  // «Медиатека» (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026) and «Вакансии» (22, the CMS object «careers»): PROTOTYPES —
  // the demonstration cabinet only (PROTOTYPES_ON; stubs in the production edition)
  { key: "media", icon: "image", group: "content", needs: "cms.read" },
  { key: "vacancies", icon: "user", group: "content", needs: "cms.read" },
  // АДМИНИСТРИРОВАНИЕ
  // «Команда» — the employees (staff.read) and, as a part, the schedule (the former «Расписание», everyone)
  { key: "staff", icon: "team", group: "admin" },
  { key: "settings", icon: "settings", group: "admin" },
  { key: "history", icon: "log", group: "admin" },
];
/** the former sections — their addresses keep working (links already sent, Telegram notices, the QA tools): each opens its new place */
const ALIASES: Record<string, { section: NavKey; part: string }> = {
  requests: { section: "chat", part: "requests" },
  visits: { section: "calendar", part: "list" },
  schedule: { section: "staff", part: "schedule" },
  ads: { section: "channels", part: "ads" },
};
const GROUPS: Group[] = ["work", "commerce", "market", "content", "admin"];
/** the transport's notice when a refresh failed (remote.ts) — cleared by the next refresh that succeeds */
const SERVER_LOST = "Сервер не ответил — данные на экране могут быть неактуальны.";
/** the phone's bottom bar: the four places of daily work, then «more» */
const TABS: SectionKey[] = ["today", "chat", "calendar", "clients"];

/** P2-SCALE-001 — the server says how many rows exist behind its limits: never a silent cut */
type Limits = Record<string, { shown: number; total?: number; more?: boolean }>;
function LimitsBand({ limits, t }: { limits: Limits | null; t: DeskText }) {
  if (!limits) return null;
  const cut = Object.entries(limits).filter(([, item]) => (item.total !== undefined && item.total > item.shown) || item.more);
  if (!cut.length) return null;
  const name = (key: string) => t.limits.names[key] ?? key;
  return <p className="cd-band cd-band--quiet" role="status"><Icon name="log" size={16} /><span>{t.limits.sentence(cut.map(([key, item]) => (item.total !== undefined ? t.limits.shownOf(name(key), item.shown, item.total) : t.limits.latest(name(key), item.shown))).join("; "))}</span></p>;
}

function ReadinessBand({ readiness, t, onOpen }: { readiness: Readiness | null; t: DeskText; onOpen: () => void }) {
  const lines = readinessLines(readiness, t);
  if (!lines.length) return null;
  return (
    <section className="cd-band cd-band--warn" role="status" aria-label={t.readiness.label}>
      <Icon name="alert" size={18} />
      <div>
        <b>{t.readiness.title}</b>
        <ul>{lines.map((line) => <li key={line.key}>{line.label}: {line.text}.</li>)}</ul>
      </div>
      <button type="button" className="cd-btn is-tertiary is-sm" onClick={onOpen}>{t.nav.settings}</button>
    </section>
  );
}

function LangSwitch({ className }: { className?: string }) {
  const lang = useDeskLang();
  const t = useDeskText();
  return (
    <div className={className ? `cd-lang ${className}` : "cd-lang"} role="group" aria-label={t.shell.language}>
      {DESK_LANGS.map((code) => <button key={code} type="button" aria-pressed={lang === code} onClick={() => chooseDeskLang(code)}>{code.toUpperCase()}</button>)}
    </div>
  );
}

/** the address keys that name a record over a section — cleared when the employee moves to a section from the navigation */
const RECORD_KEYS: Record<string, null> = { visit: null, client: null, create: null, chat: null, property: null, ptab: null, deadlines: null, media: null };

export function CommercialDesk({ plannerHref, siteHref, properties = [], signInImage = null, cms = {}, cmsPreviewHref = "" }: { plannerHref: string; siteHref: string; properties?: DeskProperty[]; signInImage?: string | null; cms?: CmsEditorData; cmsPreviewHref?: string }) {
  const state = useDeskState();
  const now = useNow();
  const hash = useHash();
  const query = useQuery();
  const lang = useDeskLang();
  const t = useDeskText();
  const w = useKitR2Text().nav;
  const intelParts = useIntelPartLabels();
  const fmt = useFmt();
  const compact = useCompact();
  const [actorId, setActorId] = useState("s-m1");
  const [sheet, setSheet] = useState(false);
  const [devices, setDevices] = useState(false);
  const closeDevices = useCallback(() => setDevices(false), []);
  const remote = useDeskRemote();
  useTabRails(); // OWNER «PRODUCT EXCELLENCE» A4: on a phone a tab row scrolls in one line, the selected tab kept in view
  // the working mode: the code of the bot's link becomes a session; the working set is read again every half minute
  useEffect(() => {
    if (!serverMode) return;
    void deskStore.start();
    // a new link of the bot opened in a tab that already shows the cabinet changes only the fragment — read its code too
    const onHash = () => { if (/(?:^#|&)code=/.test(window.location.hash)) void deskStore.start(); };
    window.addEventListener("hashchange", onHash);
    const timer = window.setInterval(() => { if (!document.hidden) void deskStore.refresh(); }, 30_000);
    return () => { window.clearInterval(timer); window.removeEventListener("hashchange", onHash); };
  }, []);
  // «the server did not answer» clears itself once a later refresh has brought the working set again (stand check, 04.12.2026: it stayed until
  // «Скрыть» after the connection returned) — the transport's own notice, matched by its text; any other error stays for the employee to read
  const lostAt = useRef<unknown>(null);
  useEffect(() => {
    if (!serverMode) return;
    if (remote.error !== SERVER_LOST) { lostAt.current = null; return; }
    if (lostAt.current === null) { lostAt.current = remote.state; return; }
    if (remote.state !== lostAt.current) { lostAt.current = null; deskStore.clearError(); }
  }, [remote.error, remote.state]);
  const me = serverMode ? remote.state?.me ?? null : null;
  const params = useMemo(() => new URLSearchParams(query), [query]);
  // a card over the page (a visit, a client, a new visit) or a dialogue of the chat section — the address carries it, so a link can be shared
  const open = useCallback((target: { visit?: string; client?: string; create?: string; chat?: string } | null) => {
    if (target?.chat) return setAddress({ query: { visit: null, client: null, create: null, chat: target.chat, part: null }, hash: "chat" }); // part off: a dialogue opened from «Заявки и звонки» shows «Диалоги», not the list it came from (RM e2e D3)
    setAddress({ query: { visit: target?.visit ?? null, client: target?.client ?? null, create: target?.create ?? null } });
  }, []);

  // the working mode: the signed-in employee — never a choice; the demonstration: a role to try
  const actor = serverMode ? state?.staff.find((person) => person.id === me?.id) ?? null : state?.staff.find((person) => person.id === actorId) ?? state?.staff[0] ?? null;
  // the working mode: while the server has the module on; the demonstration: its test answer (marketing-demo.ts — false in the production edition)
  const marketingOn = serverMode ? Boolean((remote.state as { modules?: { marketing?: boolean } } | null)?.modules?.marketing) : MARKETING_DEMO;
  // the demonstration keeps «Сайт» (its editor works on the tab's own copy); the working mode asks the server, per session
  const cmsOn = !serverMode || Boolean((remote.state as { modules?: { cms?: boolean } } | null)?.modules?.cms);
  const partnersOn = partnersModuleOn(remote.state);
  const may = (permission: Permission) => Boolean(actor && can(actor.roles, permission));
  const shown = (item: NavItem): boolean => {
    if (item.needs && !may(item.needs)) return false;
    switch (item.key) {
      case "marketing": return marketingOn;
      case "site": return cmsOn;
      case "media": case "vacancies": case "search": case "contracts": case "contentPlan": return PROTOTYPES_ON;
      case "partners": return Boolean(partnersOn && actor && partnersRead((permission) => can(actor.roles, permission)));
      case "channels": return may("ads.read") || may("analytics.read") || (PROTOTYPES_ON && may("mkt.read"));
      default: return true;
    }
  };
  const nav = NAV.filter(shown);
  const legacy = hash.replace(/^#/, "");
  const alias = ALIASES[legacy] ?? null;
  const section: NavKey = nav.find((item) => item.key === (alias?.section ?? legacy))?.key ?? "today";
  // the parts of a merged section, each under the right its former section had
  const partsOf = (key: NavKey): { key: string; label: string }[] => {
    if (key === "chat") return [...(may("chat.read") ? [{ key: "dialogues", label: w.parts.dialogues }] : []), { key: "requests", label: w.parts.requests }];
    if (key === "calendar") return [{ key: "week", label: w.parts.week }, { key: "list", label: w.parts.list }];
    // «Аналитика» (OWNER 11.12.2026): the report + the «Search & Market Intelligence» prototype — the demonstration only
    if (key === "analytics") return PROTOTYPES_ON ? [{ key: "report", label: intelParts.report }, { key: "intel", label: intelParts.intel }] : [];
    if (key === "staff") return [...(may("staff.read") ? [{ key: "people", label: w.parts.people }] : []), { key: "schedule", label: w.parts.schedule }];
    if (key === "channels") return [...(PROTOTYPES_ON && may("mkt.read") ? [{ key: "all", label: w.parts.all }] : []), ...(may("ads.read") ? [{ key: "ads", label: w.parts.ads }] : []), ...(may("analytics.read") ? [{ key: "google", label: w.parts.google }] : [])];
    return [];
  };
  const parts = partsOf(section);
  const asked = params.get("part") ?? alias?.part ?? null;
  const part = parts.find((item) => item.key === asked)?.key ?? parts[0]?.key ?? null;
  // the class of the page keeps the former section's name for its part (its styles: .cd-main.is-ads, .is-visits …)
  const pageKey = section === "chat" && part === "requests" ? "requests" : section === "calendar" && part === "list" ? "visits" : section === "staff" && part === "schedule" ? "schedule" : section === "channels" ? (part === "ads" ? "ads" : part === "google" ? "google" : "channels") : section;
  // a former address becomes the new one in place (no new history entry) once the cabinet is open — the sign-in keeps the address it was given
  const ready = !serverMode || remote.phase === "ready";
  useEffect(() => {
    const to = ALIASES[legacy];
    if (to && ready) setAddress({ hash: to.section, query: { part: to.part } });
  }, [legacy, ready]);
  const ctx: Ctx | null = state && now && actor ? { state, now, actor, may: (permission) => can(actor.roles, permission), open } : null;
  // (P3, 10.12.2026) a card or a visit opened right after it was made carries the store's local id; once the server answers, the same card
  // stays open on the server's record (serverIdOf) — never a drawer that vanishes in silence
  const pick = <T extends { id: string }>(rows: T[], id: string | null) => (id ? rows.find((item) => item.id === id || item.id === serverIdOf(id)) ?? null : null);
  const visit = ctx ? pick(ctx.state.visits, params.get("visit")) : null;
  const client = ctx ? pick(ctx.state.clients, params.get("client")) : null;
  const create = ctx?.may("visit.create") ? params.get("create") : null;
  // OWNER «Commercial Desk — Quick Access» (04.12.2026): a link from a Telegram notice names a record that may lie beyond the working set — its
  // page is read once (the server applies the employee's scope); a refusal (no right, erased) is said, never a silent empty screen
  // «?create=<dialogue>» (a viewing from a Telegram notice) reads the dialogue too — the form takes its client, channel and property from it
  const createId = create && create !== "new" ? create.split(":")[0] : null;
  const wantedKey = serverMode && remote.phase === "ready" ? (params.get("client") ? `client:${params.get("client")}` : params.get("chat") ? `chat:${params.get("chat")}` : params.get("visit") ? `visit:${params.get("visit")}` : createId ? `create:${createId}` : null) : null;
  const [missing, setMissing] = useState<string | null>(null);
  const tried = useRef<string | null>(null);
  useEffect(() => {
    if (!wantedKey || tried.current === wantedKey) return;
    tried.current = wantedKey;
    const [kind, id] = [wantedKey.slice(0, wantedKey.indexOf(":")), wantedKey.slice(wantedKey.indexOf(":") + 1)];
    const present = () => {
      const now = deskStore.get().state;
      if (kind === "create") return Boolean(now?.conversations.some((item) => item.id === id) || now?.enquiries.some((item) => item.id === id) || now?.clients.some((item) => item.id === id));
      return kind === "client" ? Boolean(now?.clients.some((item) => item.id === id)) : kind === "chat" ? Boolean(now?.conversations.some((item) => item.id === id)) : Boolean(now?.visits.some((item) => item.id === id));
    };
    if (present()) return;
    void (async () => {
      if (kind === "client") await deskPages.card(id);
      if (kind === "chat") await deskPages.conversation(id);
      if (kind === "create") { await deskPages.conversation(id); if (!present()) await deskPages.card(id); }
      if (!present()) setMissing(wantedKey);
    })();
  }, [wantedKey]);
  // the refusal is said for the record the address still names
  const missingShown = Boolean(missing) && missing === wantedKey;
  const current = nav.find((item) => item.key === section);
  const readiness = (remote.state?.readiness ?? null) as Readiness | null;
  const goSettings = () => setAddress({ hash: "settings" });

  if (serverMode && remote.phase !== "ready") {
    return (
      <div className="cd cd--signin" lang={lang} style={LOGO}>
        <SignIn reason={remote.reason} loading={remote.phase === "loading"} payload={deskPayload(params, hash, [...NAV.map((item) => item.key), ...Object.keys(ALIASES)])} siteHref={siteHref} image={signInImage} />
      </div>
    );
  }

  // a section of the navigation opens the section itself: the record the address named (a card, a dialogue, a new visit, the property card)
  // stays behind — OWNER «TELEGRAM COMMERCIAL WORKSPACE» §3 (09.12.2026: «?chat=<id>#analytics»); a step back returns to it. A click with a
  // modifier keeps the browser's own behaviour (a new tab, a new window)
  const toSection = (key: string, after?: () => void) => (event: MouseEvent<HTMLAnchorElement>) => {
    after?.();
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setAddress({ hash: key, query: { ...RECORD_KEYS, ...VIEW_KEYS, ...DRILL_KEYS }, push: true });
  };
  // «Обращения» counts the dialogues waiting (for whoever reads them) and the requests and calls to handle
  const navCount = (key: NavKey) => (!state ? 0 : key === "chat" ? (may("chat.read") ? sectionCount(state, "chat") : 0) + sectionCount(state, "requests") : sectionCount(state, key as SectionKey));
  const link = (item: NavItem, onClick?: () => void) => {
    const count = navCount(item.key);
    return (
      <a key={item.key} href={`#${item.key}`} className="cd-nav__item" aria-current={item.key === section ? "page" : undefined} title={compact ? t.nav[item.key] : undefined} onClick={toSection(item.key, onClick)}>
        <Icon name={item.icon} />
        <span className="cd-nav__label">{t.nav[item.key]}</span>
        {count ? <b className="cd-nav__count" aria-label={`${count}`}>{count}</b> : null}
      </a>
    );
  };

  return (
    <div className={`cd${compact ? " is-compact" : ""}${section === "chat" && part === "dialogues" && params.get("chat") ? " in-talk" : ""}`} lang={lang} style={LOGO}>
      <div className="cd-app">
        {/* ---------- the sidebar (≥ 768 px) ---------- */}
        <aside className="cd-side" aria-label={t.shell.sections}>
          <div className="cd-side__inner">
          <div className="cd-side__brand">
            <span className="cd-logo" aria-hidden="true" />
            <span className="cd-side__product">{t.brand.product}</span>
            <span className="cd-visually-hidden">MEGAPARC</span>
          </div>
          <nav className="cd-nav" aria-label={t.shell.sections}>
            {GROUPS.map((group) => {
              const items = nav.filter((item) => item.group === group);
              if (!items.length) return null;
              return (
                <div key={group} className="cd-nav__group">
                  <p className="cd-nav__heading">{t.groups[group]}</p>
                  {items.map((item) => link(item))}
                </div>
              );
            })}
          </nav>
          <div className="cd-side__foot">
            {serverMode ? null : <Link className="cd-side__link" href={plannerHref} title={compact ? t.shell.planner : undefined}><Icon name="external" size={18} /><span className="cd-nav__label">{t.shell.planner}</span></Link>}
            <Link className="cd-side__link" href={siteHref} title={compact ? t.shell.site : undefined}><Icon name="globe" size={18} /><span className="cd-nav__label">{t.shell.site}</span></Link>
          </div>
          </div>
        </aside>

        <div className="cd-work">
          {/* the demonstration band over the work column only — above .cd-app it pushed the sticky 100dvh sidebar 37 px under the fold (pass7 r2) */}
          {serverMode ? null : <DemoBand />}
          {/* ---------- the top bar ---------- */}
          <header className="cd-bar">
            <div className="cd-bar__where">
              <button type="button" className="cd-iconbtn cd-bar__collapse" onClick={() => setCompact(!compact)} aria-pressed={compact} aria-label={compact ? t.shell.expand : t.shell.collapse} title={compact ? t.shell.expand : t.shell.collapse}><Icon name="sidebar" size={18} /></button>
              <span className="cd-bar__mark" aria-hidden="true"><span className="cd-logo" /></span>
              <span className="cd-bar__group">{current ? t.groups[current.group] : ""}</span>
              <Icon name="chevronRight" size={14} className="cd-bar__sep" />
              <span className="cd-bar__section">{t.nav[section]}</span>
            </div>
            <div className="cd-bar__tools">
              <LangSwitch className="cd-bar__lang" />
              {ctx?.may("visit.create") ? <button type="button" className="cd-btn is-secondary is-sm cd-bar__new" onClick={() => open({ create: "new" })}><Icon name="plus" size={16} /><span>{t.shell.newVisit}</span></button> : null}
              {serverMode ? (
                actor ? (
                  <div className="cd-me">
                    <Avatar name={actor.name} size="sm" />
                    <span className="cd-me__text"><b>{actor.name}</b><span>{fmt.rolesLabel(actor.roles)}</span></span>
                    <button type="button" className="cd-iconbtn" onClick={() => setDevices(true)} aria-label={t.session.devices} title={t.session.devices}><Icon name="shield" size={18} /></button>
                    <button type="button" className="cd-iconbtn" onClick={() => void deskStore.signOut()} aria-label={t.shell.signOut} title={t.shell.signOut}><Icon name="logout" size={18} /></button>
                  </div>
                ) : null
              ) : (
                <label className="cd-me cd-me--demo" title={actor ? `${fmt.person(actor.name)} — ${fmt.rolesLabel(actor.roles)}` : undefined}>
                  {/* OWNER «PRODUCT EXCELLENCE» A5: the name is never cut — the person and «Роль в демонстрации» are drawn as text; the
                      native list lies over them, transparent, and stays the control (keyboard, screen readers, the phone's picker) */}
                  <Avatar name={actor?.name ?? "·"} size="sm" />
                  <span className="cd-me__text" aria-hidden="true"><b>{actor ? fmt.person(actor.name) : "·"}</b><span>{t.shell.demoAs}</span></span>
                  <Icon name="chevronDown" size={16} className="cd-me__chev" />
                  <select className="cd-select cd-select--bare cd-me__select" value={actor?.id ?? actorId} onChange={(event) => setActorId(event.target.value)} aria-label={t.shell.demoAs}>
                    {(state?.staff ?? []).map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)} — {fmt.rolesLabel(person.roles)}</option>)}
                  </select>
                </label>
              )}
              <button type="button" className="cd-iconbtn cd-bar__menu" onClick={() => setSheet(true)} aria-label={t.shell.menu} aria-expanded={sheet}><Icon name="menu" /></button>
            </div>
          </header>

          {serverMode && remote.notice ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{fmt.server(remote.notice)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => deskStore.clearError()}>{t.common.hide}</button></p> : null}
          {serverMode && missingShown ? <p className="cd-band cd-band--warn" role="status"><Icon name="lock" size={18} /><span>{t.shell.missingRecord}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => { setMissing(null); setAddress({ query: { visit: null, client: null, chat: null, create: null } }); }}>{t.common.close}</button></p> : null}
          {serverMode && remote.error ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{fmt.server(remote.error)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => deskStore.clearError()}>{t.common.hide}</button></p> : null}
          {serverMode && section !== "settings" ? <ReadinessBand readiness={readiness} t={t} onOpen={goSettings} /> : null}
          {serverMode ? <LimitsBand limits={(remote.state?.limits ?? null) as Limits | null} t={t} /> : null}

          <main className={`cd-main is-${pageKey}`} id="cd-main">
            <ReturnLink />
            {ctx && parts.length > 1 ? <PartsBar parts={parts} part={part} label={t.nav[section]} /> : null}
            {!ctx ? <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{t.common.loading}</p>
              : section === "today" ? <Today ctx={ctx} properties={properties} />
              : section === "tasks" ? <Tasks ctx={ctx} />
              : section === "chat" ? (part === "requests" ? <Requests ctx={ctx} /> : <Chat ctx={ctx} selected={params.get("chat")} onSelect={(id) => setAddress({ query: { chat: id } })} />)
              : section === "calendar" ? (part === "list" ? <Visits ctx={ctx} /> : <WeekCalendar ctx={ctx} />)
              : section === "properties" ? <Properties ctx={ctx} properties={properties} />
              : section === "clients" ? <Clients ctx={ctx} />
              : section === "search" ? <ActiveSearchPrototype ctx={ctx} />
              : section === "deals" ? <Deals ctx={ctx} />
              : section === "partners" ? <Partners ctx={ctx} marketing={marketingOn && ctx.may("mkt.read")} />
              : section === "offers" ? <Offers ctx={ctx} extra={PROTOTYPES_ON ? <OfferPrototype ctx={ctx} properties={properties} /> : null} />
              : section === "contracts" ? (PROTOTYPES_ON ? <ContractsPrototype ctx={ctx} /> : <SectionShell kind="contracts" title={t.nav.contracts} related={[{ label: t.nav.deals, link: { section: "deals" } }, { label: t.nav.offers, link: { section: "offers" } }]} />)
              : section === "channels" ? (part === "ads" ? <Ads ctx={ctx} properties={properties} /> : part === "google" ? <GoogleSection ctx={ctx} />
                : PROTOTYPES_ON ? <ChannelsPrototype ctx={ctx} properties={properties} title={t.nav.channels} />
                : <SectionShell kind="channels" title={t.nav.channels} related={[
                  ...(may("ads.read") ? [{ label: w.parts.ads, link: { section: "channels", filters: { part: "ads" } } }] : []),
                  ...(may("analytics.read") ? [{ label: w.parts.google, link: { section: "channels", filters: { part: "google" } } }, { label: t.nav.analytics, link: { section: "analytics" } }] : []),
                ]} />)
              : section === "contentPlan" ? PROTOTYPES_ON ? <ContentPlanPrototype ctx={ctx} properties={properties} title={t.nav.contentPlan} /> : <SectionShell kind="contentPlan" title={t.nav.contentPlan} related={[
                  ...(may("ads.read") ? [{ label: w.parts.ads, link: { section: "channels", filters: { part: "ads" } } }] : []),
                  ...(cmsOn && may("cms.read") ? [{ label: t.nav.site, link: { section: "site" } }] : []),
                ]} />
              : section === "marketing" ? <Marketing ctx={ctx} />
              : section === "analytics" ? (part === "intel" ? <SearchIntelPrototype ctx={ctx} /> : <CommercialAnalytics ctx={ctx} properties={properties} />)
              : section === "site" ? <SiteContent ctx={ctx} data={cms} previewHref={cmsPreviewHref} />
              : section === "media" ? <MediaLibraryPrototype ctx={ctx} />
              : section === "vacancies" ? <VacanciesPrototype ctx={ctx} />
              : section === "staff" ? (part === "schedule" ? <Schedule ctx={ctx} /> : <StaffSection ctx={ctx} />)
              : section === "settings" ? <Settings ctx={ctx} readiness={readiness} />
              : <History ctx={ctx} />}
          </main>
        </div>
      </div>

      {/* ---------- phones: the bottom bar ---------- */}
      <nav className="cd-tabs-bar" aria-label={t.shell.sections}>
        {TABS.map((key) => nav.find((item) => item.key === key)).filter((item): item is NavItem => Boolean(item)).map((item) => {
          const count = navCount(item.key);
          return <a key={item.key} href={`#${item.key}`} className="cd-tabs-bar__item" aria-current={item.key === section ? "page" : undefined} onClick={toSection(item.key)}><span className="cd-tabs-bar__icon"><Icon name={item.icon} />{count ? <b>{count}</b> : null}</span><span>{t.navTab[item.key] ?? t.nav[item.key]}</span></a>;
        })}
        <button type="button" className="cd-tabs-bar__item" onClick={() => setSheet(true)} aria-expanded={sheet}><span className="cd-tabs-bar__icon"><Icon name="more" /></span><span>{t.shell.more}</span></button>
      </nav>
      {sheet ? <MoreSheet onClose={() => setSheet(false)} nav={nav} link={link} t={t} actor={actor} siteHref={siteHref} plannerHref={plannerHref} roles={actor ? fmt.rolesLabel(actor.roles) : ""} onDevices={() => { setSheet(false); setDevices(true); }} /> : null}
      {serverMode && devices ? <DevicesDrawer onClose={closeDevices} /> : null}
      {serverMode ? <StepUpDialog /> : null}

      {ctx && create ? <NewVisit key={`n-${create}-${createId && (ctx.state.conversations.some((item) => item.id === createId) || ctx.state.enquiries.some((item) => item.id === createId) || ctx.state.clients.some((item) => item.id === createId)) ? "known" : "open"}`} ctx={ctx} preset={create} /> : ctx && visit ? <VisitCard key={visit.id} ctx={ctx} visit={visit} /> : ctx && client ? <ClientCard key={client.id} ctx={ctx} client={client} /> : null}
    </div>
  );
}

/** the parts of a merged section (Обращения · Календарь · Команда · Каналы привлечения): the part lives in the address (?part=…); the record
 * open over the page stays, the views and filters of the former part are cleared */
function PartsBar({ parts, part, label }: { parts: { key: string; label: string }[]; part: string | null; label: string }) {
  return (
    <div className="cd-tabs cd-parts" role="tablist" aria-label={label}>
      {parts.map((item) => (
        <button key={item.key} type="button" role="tab" aria-selected={item.key === part}
          onClick={() => setAddress({ query: { ...VIEW_KEYS, ...DRILL_KEYS, part: item.key }, push: true })}>{item.label}</button>
      ))}
    </div>
  );
}

/** phones and tablets: every section, the language and the account in one sheet */
function MoreSheet({ onClose, nav, link, t, actor, siteHref, plannerHref, roles, onDevices }: { onClose: () => void; nav: NavItem[]; link: (item: NavItem, onClick?: () => void) => ReactNode; t: DeskText; actor: { name: string } | null; siteHref: string; plannerHref: string; roles: string; onDevices: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("cd-locked");
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("cd-locked"); previous?.focus?.(); };
  }, [onClose]);
  return (
    <div className="cd-sheet" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="cd-sheet__panel" role="dialog" aria-modal="true" aria-label={t.shell.menu} tabIndex={-1} ref={ref}>
        <header className="cd-sheet__head">
          {actor ? <span className="cd-sheet__me"><Avatar name={actor.name} /><span><b>{actor.name}</b><span>{roles}</span></span></span> : <span />}
          <button type="button" className="cd-iconbtn" onClick={onClose} aria-label={t.common.close}><Icon name="close" /></button>
        </header>
        <LangSwitch className="cd-sheet__lang" />
        <nav className="cd-nav cd-nav--sheet" aria-label={t.shell.sections}>
          {GROUPS.map((group) => {
            const items = nav.filter((item) => item.group === group);
            if (!items.length) return null;
            return <div key={group} className="cd-nav__group"><p className="cd-nav__heading">{t.groups[group]}</p>{items.map((item) => link(item, onClose))}</div>;
          })}
        </nav>
        <div className="cd-sheet__foot">
          {serverMode ? null : <Link className="cd-side__link" href={plannerHref}><Icon name="external" size={18} /><span>{t.shell.planner}</span></Link>}
          <Link className="cd-side__link" href={siteHref}><Icon name="globe" size={18} /><span>{t.shell.site}</span></Link>
          {serverMode && actor ? <button type="button" className="cd-side__link" onClick={onDevices}><Icon name="shield" size={18} /><span>{t.session.devices}</span></button> : null}
          {/* (Codex P2-SA-005) the sheet closes as the sign-out starts: a refused sign-out (cookie mode) shows its band on the cabinet — the page
              is brought to the top where the band is — never behind the sheet; «Выйти» stays one tap away in the sheet for a retry */}
          {serverMode && actor ? <button type="button" className="cd-side__link" onClick={() => { onClose(); void deskStore.signOut().then(() => { const now = deskStore.get(); if (now.phase === "ready" && now.error) window.scrollTo(0, 0); }); }}><Icon name="logout" size={18} /><span>{t.shell.signOut}</span></button> : null}
        </div>
      </div>
    </div>
  );
}
