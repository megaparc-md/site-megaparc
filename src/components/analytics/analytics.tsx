"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { consentCopy as copy } from "@/components/analytics/consent-copy";
import {
  OPEN_SETTINGS, arrivalForPageView, arrivalLabels, captureArrival, choice, currentContext, decide, guardPrivacy, measurable, onPrivatePage, openSettings, readInternalSwitch,
  resume, running, send, sessionMemory, setPage, subscribeChoice, type Choice,
} from "@/lib/analytics/browser";
import { PLACEMENTS, SCROLL_STEPS, Tracker, cleanLocation, cleanReferrer, clickKind, leasingDownload, withArrival, type InternalEvent, type Params } from "@/lib/analytics/core";
import { errorOrigin, watchVitals } from "@/lib/analytics/vitals";
import { showSitePrivacy, sitePrivacyPath } from "@/lib/site-privacy";
import type { SiteLocale } from "@/lib/site-data";

/**
 * ANALYTICS ON THE PAGE (OWNER «GOOGLE ANALYTICS 4 & COMMERCIAL INTELLIGENCE», 2026-12-02) — one component in the root document:
 *
 *   1. the cookie choice — a compact card (accept · decline · settings), shown until the visitor decides; never on the Commercial
 *      Desk, a demo or print route, a personal visit link, an employee's browser or a host that is not measured;
 *   2. the adapter — after the consent only: one page_view per page (the address cleaned), and the site's internal events
 *      («megaparc:event») rebuilt through the closed catalogue of src/lib/analytics/core.ts. Nothing is forwarded as it is.
 *
 * Without the consent no listener of the adapter exists and nothing of Google is on the page.
 */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** sections whose view is an event, by the markup they already have */
const VIEWED: { key: string; event: string; selector: string }[] = [
  { key: "rental_terms", event: "rental_terms_view", selector: "section.ct, section#terms.m9-sec" },
  { key: "floorplan", event: "floorplan_view", selector: "section.lg-plans, .lp-plans, section#space.m9-sec" },
];
const placementOf = (target: Element): (typeof PLACEMENTS)[number] => {
  if (target.closest("[class*='mca-']")) return "assistant";
  if (target.closest(".lp-bar, .lg-sticky")) return "bar";
  if (target.closest("section.ct, section#terms.m9-sec")) return "terms";
  if (target.closest(".lp-actions")) return "pack";
  if (target.closest("[class*='imt-']")) return "tour";
  if (target.closest("header")) return "header";
  if (target.closest("footer")) return "footer";
  return "page";
};

const useChoice = (): Choice | "server" => useSyncExternalStore(subscribeChoice, choice, () => "server" as const);
const never = () => () => {};
/** false in the server HTML and during hydration, true in the browser afterwards */
const useBrowser = () => useSyncExternalStore(never, () => true, () => false);

export function Analytics({ locale }: { locale: SiteLocale }) {
  const pathname = usePathname();
  const state = useChoice();
  const ready = useBrowser();
  const tracker = useRef<Tracker | null>(null);
  const previous = useRef<string | null>(null);
  const counted = useRef<string | null>(null);
  /** reports the Core Web Vitals of the loaded document — once, while the page they belong to is still the current one */
  const reportVitals = useRef<() => void>(() => {});

  // once per document: the employee's switch, the arrival's labels, a choice made earlier — and the adapter's listeners. They are
  // attached here, in the first commit and before the page's own effects, so an event a page reports while it mounts (the visit
  // planner opened) is heard; every handler asks `running()` first — without the consent, or on a private page, it does nothing.
  useEffect(() => {
    readInternalSwitch();
    captureArrival();
    resume();
    const book = (tracker.current ??= new Tracker(sessionMemory));
    const common = (): Params => {
      const context = currentContext();
      return { site_language: context.language, page_type: context.pageType, ...(context.propertyId ? { property_id: context.propertyId } : {}) };
    };
    const emit = (name: string, params: Params) => { guardPrivacy(); send(name, { ...common(), ...params }); };

    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<InternalEvent>).detail;
      if (!running() || !detail || typeof detail.name !== "string") return;
      for (const out of book.map({ name: detail.name, meta: detail.meta }, currentContext())) emit(out.name, out.params);
      // an address may become private right after an event (a booked visit puts its key into the fragment)
      window.setTimeout(guardPrivacy, 0);
    };
    const onClick = (event: MouseEvent) => {
      if (!running()) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      const kind = clickKind(href);
      if (kind) return emit(kind, { placement: placementOf(link) });
      const file = link.hasAttribute("download") ? leasingDownload(href) : null;
      if (file) emit("leasing_pack_download", { file_type: file.fileType, placement: placementOf(link), ...(file.propertyId ? { property_id: file.propertyId } : {}) });
    };
    let waiting = false;
    const onScroll = () => {
      if (waiting) return;
      waiting = true;
      window.requestAnimationFrame(() => {
        waiting = false;
        if (!running()) return;
        const height = document.documentElement.scrollHeight;
        if (height <= 0) return;
        const percent = ((window.scrollY + window.innerHeight) / height) * 100;
        for (const step of SCROLL_STEPS) if (percent >= step && book.once(`scroll_${step}`)) emit("scroll_depth", { percent: step });
      });
    };
    const onAddress = () => guardPrivacy();

    // technical health: the Core Web Vitals of the loaded document (once — when the page is hidden or left) and the fact of a
    // script error (at most three per document; never its message or its file)
    const vitals = watchVitals();
    const landing = common();
    let vitalsSent = false;
    reportVitals.current = () => {
      if (vitalsSent || !running()) return;
      const value = vitals.read();
      if (value.lcp === undefined) return;
      vitalsSent = true;
      guardPrivacy();
      send("web_vitals", { ...landing, lcp_ms: value.lcp, ...(value.cls !== undefined ? { cls_milli: value.cls } : {}), ...(value.inp !== undefined ? { inp_ms: value.inp } : {}) });
    };
    const onHidden = () => { if (document.visibilityState === "hidden") reportVitals.current(); };
    const onLeave = () => reportVitals.current();
    let errors = 0;
    const onError = (event: ErrorEvent) => {
      if (!running() || errors >= 3) return;
      errors += 1;
      emit("js_error", { error_kind: "error", error_origin: errorOrigin(event.filename, window.location.origin) });
    };
    const onRejection = () => {
      if (!running() || errors >= 3) return;
      errors += 1;
      emit("js_error", { error_kind: "rejection", error_origin: "unknown" });
    };
    // in the capture phase: before the tag's own listener sends its batch for a page being hidden
    document.addEventListener("visibilitychange", onHidden, true);
    window.addEventListener("pagehide", onLeave, true);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    window.addEventListener("megaparc:event", onEvent);
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onAddress);
    window.addEventListener("popstate", onAddress);
    window.addEventListener("megaparc:visit-address", onAddress);
    return () => {
      window.removeEventListener("megaparc:event", onEvent);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onAddress);
      window.removeEventListener("popstate", onAddress);
      window.removeEventListener("megaparc:visit-address", onAddress);
      document.removeEventListener("visibilitychange", onHidden, true);
      window.removeEventListener("pagehide", onLeave, true);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      vitals.stop();
    };
  }, []);

  const on = ready && state === "granted";

  // the page: its cleaned address for every following event, then one page_view (and property_view on a property's page)
  useEffect(() => {
    if (!on) return;
    // the tag starts on the first PUBLIC page (a visit that began on a private page requested nothing of Google there)
    resume();
    guardPrivacy();
    if (!running()) return;
    const key = `${pathname}|${window.location.search}`;
    if (counted.current === key) return;
    counted.current = key;
    const context = currentContext();
    const common: Params = { site_language: context.language, page_type: context.pageType, ...(context.propertyId ? { property_id: context.propertyId } : {}) };
    (tracker.current ??= new Tracker(sessionMemory)).page();
    const own = cleanLocation(window.location.origin, window.location.pathname, window.location.search, context);
    // the first page view of the tab carries the arrival's labels when its own address has none (a navigation made before the consent)
    const location = withArrival(own, arrivalForPageView(own.includes("utm_source=")));
    // a navigation without a reload: the loaded document's vitals are reported before the address changes
    if (previous.current !== null) reportVitals.current();
    const referrer = previous.current ?? cleanReferrer(document.referrer, window.location.origin, BASE_PATH);
    previous.current = location.split("?")[0];
    setPage(location, referrer);
    // the title of the new page is in the document a moment after the navigation
    const timer = window.setTimeout(() => {
      send("page_view", { page_location: location, page_referrer: referrer, page_title: document.title.slice(0, 120), ...common });
      if (context.pageType === "property" && context.propertyId) send("property_view", common);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [on, pathname]);

  // sections seen (the commercial terms, the plans): once per page view, when a quarter of the section is on the screen
  useEffect(() => {
    if (!on || typeof IntersectionObserver === "undefined") return;
    const book = (tracker.current ??= new Tracker(sessionMemory));
    const watched = new Map<Element, (typeof VIEWED)[number]>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const item = watched.get(entry.target);
        if (!item || !entry.isIntersecting || onPrivatePage()) continue;
        observer.unobserve(entry.target);
        if (!book.once(item.key)) continue;
        const context = currentContext();
        guardPrivacy();
        send(item.event, { site_language: context.language, page_type: context.pageType, ...(context.propertyId ? { property_id: context.propertyId } : {}), ...(item.key === "floorplan" ? { view_type: "section" } : {}) });
      }
    }, { threshold: [0, 0.25] });
    const timer = window.setTimeout(() => {
      for (const item of VIEWED) for (const node of document.querySelectorAll(item.selector)) { watched.set(node, item); observer.observe(node); }
    }, 300);
    return () => { window.clearTimeout(timer); observer.disconnect(); };
  }, [on, pathname]);

  return <ConsentCard locale={locale} state={state} ready={ready} pathname={pathname} />;
}

/** The card of the cookie choice and its settings. */
function ConsentCard({ locale, state, ready, pathname }: { locale: SiteLocale; state: Choice | "server"; ready: boolean; pathname: string }) {
  const [panel, setPanel] = useState<"closed" | "settings">("closed");
  const [wanted, setWanted] = useState(false);
  const titleId = useId();
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const open = () => {
      setWanted(choice() === "granted");
      setPanel("settings");
      window.requestAnimationFrame(() => head.current?.focus());
    };
    window.addEventListener(OPEN_SETTINGS, open);
    return () => window.removeEventListener(OPEN_SETTINGS, open);
  }, []);

  const asking = state === "unset";
  if (!ready || state === "server" || (!asking && panel === "closed")) return null;
  // where the card may appear: a measured host, a public page (`pathname` re-renders it on a navigation), not an employee's browser
  if (!pathname || !measurable() || onPrivatePage()) return null;
  const done = (analytics: boolean) => { decide(analytics); setPanel("closed"); };
  // while the card is on the screen the page knows its height: on a phone the assistant's button rises above it (analytics.css)
  const measure = (node: HTMLElement | null) => {
    if (!node) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty("--ck-h", `${Math.round(node.getBoundingClientRect().height)}px`);
    set();
    root.classList.add("ck-on");
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    observer?.observe(node);
    return () => { observer?.disconnect(); root.classList.remove("ck-on"); root.style.removeProperty("--ck-h"); };
  };
  const close = () => setPanel("closed");

  return (
    <section
      ref={measure}
      className={`ck${panel === "settings" ? " ck--settings" : ""}`}
      aria-labelledby={titleId}
      lang={locale}
      onKeyDown={(event) => { if (event.key === "Escape" && !asking) close(); }}
    >
      {panel === "settings" ? (
        <>
          <h2 className="ck__title" id={titleId} ref={head} tabIndex={-1}>{copy.settingsTitle[locale]}</h2>
          <ul className="ck__rows">
            <li className="ck__row">
              <div>
                <p className="ck__name">{copy.necessary[locale]}</p>
                <p className="ck__note">{copy.necessaryText[locale]}</p>
              </div>
              <span className="ck__always">{copy.always[locale]}</span>
            </li>
            <li className="ck__row">
              <div>
                <p className="ck__name" id={`${titleId}-a`}>{copy.analytics[locale]}</p>
                <p className="ck__note">{copy.analyticsText[locale]}</p>
              </div>
              <button type="button" role="switch" aria-checked={wanted} aria-labelledby={`${titleId}-a`} className="ck__switch" onClick={() => setWanted((value) => !value)}>
                <span className="ck__knob" aria-hidden="true" />
                <span className="ck__state">{wanted ? copy.on[locale] : copy.off[locale]}</span>
              </button>
            </li>
          </ul>
          <div className="ck__actions">
            <button type="button" className="ck__btn ck__btn--solid" onClick={() => done(wanted)}>{copy.save[locale]}</button>
            <button type="button" className="ck__link" onClick={asking ? () => setPanel("closed") : close}>{asking ? copy.back[locale] : copy.close[locale]}</button>
          </div>
        </>
      ) : (
        <>
          <h2 className="ck__title" id={titleId}>{copy.title[locale]}</h2>
          <p className="ck__text">
            {copy.text[locale]}{" "}
            {showSitePrivacy ? <Link className="ck__policy" href={sitePrivacyPath(locale)}>{copy.policy[locale]}</Link> : null}
          </p>
          <div className="ck__actions">
            <button type="button" className="ck__btn ck__btn--solid" onClick={() => done(true)}>{copy.accept[locale]}</button>
            <button type="button" className="ck__btn" onClick={() => done(false)}>{copy.decline[locale]}</button>
            <button type="button" className="ck__link" onClick={() => { setWanted(false); setPanel("settings"); window.requestAnimationFrame(() => head.current?.focus()); }}>{copy.settings[locale]}</button>
          </div>
        </>
      )}
    </section>
  );
}

/** The footer's «Настройки cookies»: opens the settings at any time; renders nothing where the site is not measured. */
export function CookieSettingsLink({ locale }: { locale: SiteLocale }) {
  const ready = useBrowser();
  if (!ready || !measurable() || onPrivatePage()) return null;
  return <button type="button" className="ck-open" onClick={openSettings}>{copy.footer[locale]}</button>;
}

/** the labels of the arrival for a request the visitor sends (the chat, the visit planner) — null when the link carried none */
export const requestAttribution = () => arrivalLabels();
