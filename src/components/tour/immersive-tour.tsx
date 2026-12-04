"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { shareBrands, type ShareBrandMark } from "@/components/leasing-toolkit/share-brands";
import { applyTourLayer, handOverLanguage, keepScrollInside, type TourLayerData } from "@/components/tour/tour-layer";
import { Icon } from "@/components/ui";
import { UtilityIcon } from "@/components/utility-icons";
import { track } from "@/lib/track";

/**
 * THE IMMERSIVE TOUR OF MOSCOVA 20 (OWNER «MOSCOVA 20 IMMERSIVE EXPERIENCE R1», 2026-11-26; «PREMIUM TOUR R2»; «PREMIUM 360° NAVIGATION
 * R3» + «AUTOMATIC 360° EXPERIENCE» + «DEFAULT 360° SCENE», 2026-11-26) — the photographer's interactive 360° package, served from this
 * origin as an immutable vendor module, presented as a visit of the property and not as a widget. The vendor files are never modified:
 * every use of the package's surface below is feature-detected and falls back to the package's own behaviour.
 *
 * - AUTOMATIC START: the package's document (and with it the first scene, ≈ 10 MB in HD) is requested when the visitor comes within
 *   400 px of the stage (IntersectionObserver), at once when the page is opened at #tour, and at a scene with #tour-NN. Never at page load
 *   far from the section; never twice (the frame is created once and stays); not with the data saver on or on a 2G connection, and not
 *   without IntersectionObserver — there the cover keeps its manual «start» action, which works everywhere.
 * - ONE STAGE, NO LAYOUT SHIFT, NO FLICKER: the real photograph of the cover, the loading state and the running tour share one box of a
 *   fixed aspect ratio (16 : 9 wide, 4 : 3 tablets, 3 : 4 phones); the photograph stays over the package's blank start and fades out only
 *   when its first scene is built.
 * - A TOUR STARTED BY ITSELF DOES NOT TAKE THE PAGE'S SCROLL: until the visitor's first action it runs under a transparent layer (the
 *   wheel and the finger keep scrolling the page); the layer carries the «start» action, and one click or tap hands the tour over.
 * - THE START SCENE AND ITS SLOW ROTATION: the tour opens on the scene the page names (`startScene` — «Вид на район») through the
 *   package's own `#NN` address, at the package's own view of that scene; a very slow rotation shows that the picture is interactive
 *   (Pannellum's public `startAutoRotate`) and stops for good at the visitor's first action (`stopAutoRotate`) — no rotation at all
 *   under prefers-reduced-motion. The package keeps its viewer in a script-scoped binding, so it is read in the package's own realm.
 * - LANGUAGE: the page's language is handed to the package through its public `setLang` (tour-layer.ts → handOverLanguage) — event-driven,
 *   the package's own RO · RU · EN switch keeps working; cross-origin or a changed package → the tour simply keeps its own language.
 * - SCENE NAVIGATION under the stage: the nine scenes of the package with its own thumbnails, names and order, grouped by where they
 *   stand (outside · ground floor · lower ground · courtyard). A card starts the tour at its scene, or moves the running tour with the
 *   package's public `go` (no reload of the frame; a request made while the package is busy is repeated when it is free), brings the
 *   stage into view when it is mostly off screen, and is marked while its scene is shown. The current scene is read from the package's
 *   title element (a MutationObserver — the package writes `#NN` into its own location on every change), so a scene chosen inside the
 *   tour marks the same card.
 * - MEGAPARC 360° SIGNATURE (src/components/tour/tour-layer.ts; R4 + the terminology of 2026-11-26): the points inside the tour in the
 *   MEGAPARC style — a sign by the purpose of each navigation point, the name of the place it leads to, the label of the property on the
 *   outdoor scenes, the site's words for the lower level — applied to the running document only: here, in full screen and on the tour's
 *   own page (src/components/tour/tour-page.tsx). The operator's files stay the original.
 * - FULL SCREEN: the stage itself goes full screen (the tour fills it under a slim MEGAPARC bar with the scene counter and the exit); where
 *   the Fullscreen API is unavailable (iPhone Safari) the tour opens on its own page instead. Focus returns to the control afterwards.
 * - THE ACTION PANEL: the two ways to open the tour (full screen · its own page), the share row (Telegram and WhatsApp as their original
 *   brand marks from share-brands.ts, e‑mail built on click, «copy link» answering inline) and the next step (the plan · the commercial
 *   terms · the viewing). The panel carries `data-assistant-avoid`: the site's floating assistant never lies over it.
 * - SHARE: the direct HTTPS link of the tour at the scene shown, never a price.
 * - EVENTS: internal only (src/lib/track.ts) — virtual_tour_start · virtual_tour_scene · virtual_tour_open_fullscreen · virtual_tour_share ·
 *   virtual_tour_viewing_cta.
 */

export type TourSceneView = { id: string; title: string; level: string; thumb: string };
export type TourCopy = {
  start: string; fullscreen: string; exitFullscreen: string; after: string; loading: string; openPage: string; scenes: string;
  share: string; shareText: string; copy: string; copied: string; email: string; next: string; plans: string; terms: string;
  region: string; frame: string; sceneOf: string;
};
export type TourCtas = { viewing: string; plans: string; terms: string };

type Phase = "idle" | "loading" | "on";
/** the part of Pannellum's public viewer API this page uses */
type TourViewer = { startAutoRotate?: (speed?: number) => unknown; stopAutoRotate?: () => unknown; isLoaded?: () => boolean; on?: (event: string, listener: () => void) => unknown };
/** the package's public surface this page relies on — feature-detected on every use */
type TourWindow = Window & { go?: (scene: string) => unknown; eval?: (code: string) => unknown };

/** degrees per second — a full turn takes about five minutes */
const ROTATION = -1.2;
const reducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** one line family for the panel's own actions (24 px box, stroke 1.6, round joins — the family of utility-icons.tsx) */
const line = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: false } as const;
const FullscreenGlyph = () => <svg {...line}><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>;
const PageGlyph = () => <svg {...line}><path d="M13 4h7v7M20 4l-8.5 8.5M18 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4.5" /></svg>;
/** the original brand mark of a channel (share-brands.ts — never a redrawn stand-in) */
function BrandMark({ mark }: { mark: ShareBrandMark }) {
  return (
    <span className={`imt-mark is-${mark.kind}`} style={mark.color ? { background: mark.color } : undefined} aria-hidden="true">
      <svg viewBox={mark.viewBox} focusable="false">{mark.layers.map((layer, i) => <path key={i} d={layer.d} fill={layer.fill} />)}</svg>
    </span>
  );
}

export function ImmersiveTour({ src, directUrl, lang, scenes, levels, thumb, startScene, cover, copy, ctas, name, layer = null }: {
  /** the package document on this origin (base path included) */
  src: string;
  /** the shareable HTTPS address of the tour */
  directUrl: string;
  lang: "ro" | "ru" | "en";
  /** the package's scenes in its own order, each with its own thumbnail */
  scenes: TourSceneView[];
  /** the groups of the scene navigation, in the order of the package */
  levels: { key: string; label: string }[];
  /** the size of the package's thumbnails */
  thumb: { width: number; height: number };
  startScene: string;
  /** the real photograph of the cover, rendered by the server */
  cover: ReactNode;
  copy: TourCopy;
  ctas: TourCtas;
  name: string;
  /** MEGAPARC 360° Signature: the words, the signs and the label written into the running package (tour-layer.ts) */
  layer?: TourLayerData | null;
}) {
  /** how many scenes the tour has — the analytics' criterion of a tour seen to the end */
  const sceneCount = scenes.length;
  const [phase, setPhase] = useState<Phase>("idle");
  const [openAt, setOpenAt] = useState(startScene);
  const [current, setCurrent] = useState(startScene);
  /** the scene asked for in the navigation and not shown yet */
  const [wanted, setWanted] = useState<string | null>(null);
  /** the visitor has taken the tour over (always true after a manual start) */
  const [engaged, setEngaged] = useState(false);
  /** a new document of the package (only when its `go` is missing) */
  const [generation, setGeneration] = useState(0);
  const [fs, setFs] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const fsButtonRef = useRef<HTMLButtonElement>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const timerRef = useRef<number | null>(null);
  const wantedTimer = useRef<number | null>(null);
  const lastTracked = useRef<string | null>(null);
  const valid = useRef(new Set(scenes.map((scene) => scene.id)));
  const phaseRef = useRef<Phase>("idle");
  const wantedRef = useRef<string | null>(null);
  /** the rotation is over for good: the visitor acted, or motion is reduced */
  const calmRef = useRef(false);
  const calmed = useRef<TourViewer | null>(null);

  useEffect(() => () => {
    observerRef.current?.disconnect();
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (wantedTimer.current) window.clearTimeout(wantedTimer.current);
  }, []);

  /** the package's viewer, read in the package's own realm (a script-scoped binding there) — null when it cannot be reached */
  const viewerOf = useCallback((): TourViewer | null => {
    try {
      const w = frameRef.current?.contentWindow as TourWindow | null;
      const viewer = typeof w?.eval === "function" ? w.eval("typeof viewer === 'object' && viewer ? viewer : null") : null;
      return viewer && typeof viewer === "object" ? (viewer as TourViewer) : null;
    } catch { return null; }
  }, []);
  /** the rotation stops and stays stopped — on this viewer and on every scene it loads later */
  const calm = useCallback(() => {
    calmRef.current = true;
    const viewer = viewerOf();
    if (!viewer) return;
    try {
      viewer.stopAutoRotate?.();
      if (calmed.current !== viewer && typeof viewer.on === "function") {
        calmed.current = viewer;
        viewer.on("load", () => { try { viewer.stopAutoRotate?.(); } catch { /* the package changed: its own behaviour stays */ } });
      }
    } catch { /* the package changed: its own behaviour stays */ }
  }, [viewerOf]);
  /** the very slow rotation of the first scene — not once the visitor acted, never under reduced motion */
  const spin = useCallback(() => {
    if (reducedMotion()) { calm(); return; }
    if (calmRef.current) return;
    const viewer = viewerOf();
    if (!viewer || typeof viewer.startAutoRotate !== "function") return;
    const run = () => { if (!calmRef.current) try { viewer.startAutoRotate?.(ROTATION); } catch { /* the package's own behaviour stays */ } };
    try { if (viewer.isLoaded?.()) run(); else viewer.on?.("load", run); } catch { /* the package's own behaviour stays */ }
  }, [calm, viewerOf]);
  /** the visitor takes the tour over: the layer over an automatically started tour goes, the rotation stops */
  const engage = useCallback(() => { setEngaged(true); calm(); }, [calm]);

  const start = useCallback((scene?: string, auto = false) => {
    if (phaseRef.current !== "idle") return;
    const at = scene && valid.current.has(scene) ? scene : startScene;
    phaseRef.current = "loading";
    setOpenAt(at);
    setCurrent(at);
    setPhase("loading");
    if (!auto) setEngaged(true);
    track("virtual_tour_start", { scene: at, auto, total: sceneCount });
  }, [startScene, sceneCount]);

  /* the automatic start: near the section, at #tour, at #tour-NN — the manual action of the cover stays where this cannot run */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
    const byHash = () => {
      const match = /^#tour(?:-(\d\d))?$/.exec(window.location.hash);
      if (!match) return;
      if (match[1] && valid.current.has(match[1])) { stage.scrollIntoView({ block: "start" }); start(match[1], true); } else start(undefined, true);
    };
    const first = window.setTimeout(byHash, 0);
    window.addEventListener("hashchange", byHash);
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer?.disconnect();
        start(undefined, true);
      }, { rootMargin: "400px 0px" });
      observer.observe(stage);
    }
    return () => { window.clearTimeout(first); window.removeEventListener("hashchange", byHash); observer?.disconnect(); };
  }, [start]);

  const settle = useCallback((id: string | null) => {
    wantedRef.current = id;
    setWanted(id);
    if (wantedTimer.current) window.clearTimeout(wantedTimer.current);
    // a request the package never answers does not keep its card marked
    if (id) wantedTimer.current = window.setTimeout(() => { wantedRef.current = null; setWanted(null); }, 15000);
  }, []);
  /** ask the running package for a scene through its public `go`; false when the package has no such function */
  const ask = useCallback((id: string) => {
    try {
      const w = frameRef.current?.contentWindow as TourWindow | null;
      if (w && typeof w.go === "function") { void w.go(id); return true; }
    } catch { /* cross-origin */ }
    return false;
  }, []);

  /* while the package starts: its document gets the «scroll inside the frame only» rule as soon as it exists — before the package's
     first paint, which in Safari pulled the page back to the tour (keepScrollInside); `load` applies it again with the layer */
  useEffect(() => {
    if (phase !== "loading") return;
    let frameId = 0;
    const until = performance.now() + 10000;
    const tick = () => {
      let done = false;
      try { const w = frameRef.current?.contentWindow; done = Boolean(w && keepScrollInside(w)); } catch { done = true; /* cross-origin: nothing to do */ }
      // ends with the first success, ten seconds at most — `load` applies the rule again in any case
      if (!done && performance.now() < until) frameId = window.requestAnimationFrame(tick);
    };
    tick();
    return () => window.cancelAnimationFrame(frameId);
  }, [phase, generation]);

  /** the package document has loaded: language sync, the scene observer, the end of the loading state (same origin only) */
  const onLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    const frame = event.currentTarget;
    let w: TourWindow | null = null;
    let doc: Document | null = null;
    const show = () => { phaseRef.current = "on"; setPhase("on"); };
    try { w = frame.contentWindow as TourWindow | null; doc = w?.document ?? null; if (!doc?.documentElement) throw new Error("no document"); } catch { show(); return; }
    const win = w!, document_ = doc!;
    const ready = () => {
      show();
      // a scene chosen while the package was starting
      const at = (win.location.hash || "").slice(1);
      if (wantedRef.current && wantedRef.current !== at) ask(wantedRef.current); else settle(null);
      spin();
    };
    // the visitor's first action inside the tour ends the rotation for good
    const inside = () => calm();
    for (const type of ["pointerdown", "touchstart", "wheel", "keydown"]) document_.addEventListener(type, inside, { capture: true, passive: true });
    // the current scene, read from the package's own title element whenever it changes
    const title = document_.getElementById("t-scene");
    if (title && typeof MutationObserver === "function") {
      observerRef.current?.disconnect();
      const observer = new MutationObserver(() => {
        const id = (win.location.hash || "").slice(1);
        if (!valid.current.has(id)) return;
        setCurrent(id);
        // the scene asked for is shown — or the package was busy with another one and is free now
        if (wantedRef.current === id) settle(null); else if (wantedRef.current) ask(wantedRef.current);
        if (calmRef.current) calm();
        if (lastTracked.current !== id) { lastTracked.current = id; track("virtual_tour_scene", { scene: id }); }
      });
      observer.observe(title, { childList: true, characterData: true, subtree: true });
      observerRef.current = observer;
    }
    // MEGAPARC 360° Signature — before the package builds its strip and points — then the page's language
    const applied = applyTourLayer(win, document_, layer);
    handOverLanguage(win, document_, lang, applied.written, ready);
  };

  /**
   * The stage comes into view, just under the header, when most of it is off screen. The page is moved by a short animation of its own:
   * the browser's smooth scroll is cut short in Safari when the scene changes inside the frame, and the place is read again on every
   * frame, so content above that is still loading does not leave the stage under the header. Any action of the visitor ends it.
   */
  const reveal = () => {
    const stage = stageRef.current;
    if (!stage) return;
    /** how far the stage stands from its place under the header */
    const off = () => stage.getBoundingClientRect().top - (document.querySelector(".hdr")?.getBoundingClientRect().bottom ?? 0) - 12;
    const box = stage.getBoundingClientRect();
    const visible = Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, box.top - off() - 12));
    if (visible >= box.height * 0.6) return;
    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });
    if (reducedMotion()) { jump(window.scrollY + off()); return; }
    const from = window.scrollY, duration = 650;
    let over = false, began = 0;
    const end = () => { over = true; for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(type, end); };
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(type, end, { passive: true });
    const step = (now: number) => {
      if (over) return;
      if (!began) began = now;
      const k = Math.min(1, (now - began) / duration);
      jump(from + (window.scrollY + off() - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) { requestAnimationFrame(step); return; }
      // once more when late content above has settled
      window.setTimeout(() => { if (!over && Math.abs(off()) > 4) jump(window.scrollY + off()); end(); }, 500);
    };
    requestAnimationFrame(step);
  };
  /** a card of the scene navigation */
  const openScene = (id: string) => {
    if (!valid.current.has(id)) return;
    reveal();
    if (phaseRef.current === "idle") { start(id); return; }
    engage();
    if (phaseRef.current === "loading") { settle(id); return; }
    if (id === current && !wantedRef.current) return;
    settle(id);
    if (ask(id)) return;
    // the package has no `go` any more: its document is opened again at the scene — the one case of a reload
    settle(null);
    phaseRef.current = "loading";
    setOpenAt(id);
    setCurrent(id);
    setPhase("loading");
    setGeneration((n) => n + 1);
  };

  const openPage = (mode: "page" | "fallback") => {
    track("virtual_tour_open_fullscreen", { mode });
    window.open(`${directUrl}#${current}`, "_blank", "noopener");
  };
  const enterFullscreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (phaseRef.current === "idle") start(); else engage();
    if (typeof stage.requestFullscreen !== "function") { openPage("fallback"); return; }
    stage.requestFullscreen({ navigationUI: "hide" }).then(() => track("virtual_tour_open_fullscreen", { mode: "native" })).catch(() => openPage("fallback"));
  };
  const exitFullscreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); };
  useEffect(() => {
    const onChange = () => {
      const on = document.fullscreenElement === stageRef.current;
      setFs(on);
      if (!on && document.fullscreenElement === null) fsButtonRef.current?.focus();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  /** the card marked in the navigation: the scene asked for, else the scene shown (the start scene before the tour runs) */
  const marked = wanted ?? current;
  /* a strip that scrolls sideways keeps the marked card in view — the strip only, never the page */
  useEffect(() => {
    const strip = navRef.current;
    if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return;
    const card = strip.querySelector<HTMLElement>(`[data-scene="${marked}"]`);
    if (!card) return;
    const from = strip.getBoundingClientRect(), box = card.getBoundingClientRect();
    strip.scrollTo({ left: strip.scrollLeft + box.left - from.left - (strip.clientWidth - box.width) / 2, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [marked]);

  const shareUrl = `${directUrl}#${current}`;
  const confirm = (message: string, ok: boolean) => {
    setStatus(message); setCopied(ok);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => { setStatus(""); setCopied(false); }, 2600);
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); confirm(copy.copied, true); track("virtual_tour_share", { channel: "copy" }); }
    catch { confirm(shareUrl, false); }
  };
  const shareWeb = (href: string, channel: string, label: string, icon: ReactNode) => (
    <a className="imt-ch" href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} onClick={() => track("virtual_tour_share", { channel })}>{icon}</a>
  );
  const text = `${copy.shareText} ${shareUrl}`;
  const index = Math.max(0, scenes.findIndex((scene) => scene.id === current)) + 1;
  const sceneOf = copy.sceneOf.replace("{n}", String(index));

  return (
    <div className={`imt is-${phase}`}>
      <div ref={stageRef} className={`imt-stage${fs ? " is-fs" : ""}`} role="region" aria-label={copy.region} aria-busy={phase === "loading"}>
        {fs ? (
          <div className="imt-fsbar">
            <span className="imt-fsbar__brand">MEGAPARC · {name}</span>
            <span className="imt-fsbar__scene">{sceneOf}</span>
            <button type="button" className="imt-fsbar__exit" onClick={exitFullscreen}>
              <span>{copy.exitFullscreen}</span>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
        ) : null}
        {phase !== "idle" ? (
          <div className={`imt-frame${phase === "on" ? " is-ready" : ""}`}>
            {/* data-assistant-avoid: the site's floating assistant launcher steps aside from (or hides over) the running viewer — its controls live
                inside the frame, which the launcher's own probe cannot see otherwise */}
            <iframe key={generation} ref={frameRef} src={`${src}#${openAt}`} title={copy.frame} allow="fullscreen; accelerometer; gyroscope" allowFullScreen referrerPolicy="same-origin" data-assistant-avoid="" onLoad={onLoad} />
          </div>
        ) : null}
        {/* the photograph of the cover: one node from the first paint to the first scene (it never remounts), then it fades out over the tour */}
        <div className="imt-cover" aria-hidden="true">
          {cover}
          <span className="imt-cover__shade" />
        </div>
        {phase === "idle" ? (
          <>
            {/* P2-A11Y-001: the name comes from the visible text; the place is added unseen (no aria-label that differs from what is shown) */}
            <button type="button" className="imt-start" onClick={() => start()}>
              <span className="imt-360" aria-hidden="true"><i /><b>360°</b></span>
              <span className="imt-cover__cta"><Icon /> {copy.start}<span className="sr-only"> — {copy.region}</span></span>
            </button>
            <noscript><a className="imt-noscript" href={`${src}#${startScene}`}>{copy.openPage}</a></noscript>
          </>
        ) : null}
        {phase === "loading" ? (
          <div className="imt-loading" role="status">
            <span className="imt-360 is-spin" aria-hidden="true"><i /><b>360°</b></span>
            <span>{copy.loading}</span>
          </div>
        ) : null}
        {/* a tour that started by itself runs under this layer until the visitor acts: the page keeps its scroll, one click hands the tour over;
            the action stands in the middle of the stage, clear of the package's own controls along its edges */}
        {phase === "on" && !engaged ? (
          <button type="button" className="imt-start imt-start--live" onClick={engage}>
            <span className="imt-cover__cta"><Icon /> {copy.start}<span className="sr-only"> — {copy.region}</span></span>
          </button>
        ) : null}
      </div>

      {/* the scene navigation: the package's nine scenes, its own thumbnails, names and order */}
      <nav className="imt-nav" aria-label={copy.scenes}>
        <div ref={navRef} className="imt-nav__strip">
          {levels.map((level) => {
            const own = scenes.filter((scene) => scene.level === level.key);
            return own.length ? (
              <div key={level.key} className="imt-nav__group" role="group" aria-label={level.label} style={{ "--n": own.length } as React.CSSProperties}>
                <p className="imt-nav__label">{level.label}</p>
                <div className="imt-nav__cards">
                  {own.map((scene) => {
                    const on = marked === scene.id;
                    return (
                      <button key={scene.id} type="button" className={`imt-card${on ? " is-on" : ""}`} data-scene={scene.id} aria-current={on ? "true" : undefined} onClick={() => openScene(scene.id)}>
                        <span className="imt-card__media">
                          {/* the package's own file, at its own size — a static export, no image optimiser */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={scene.thumb} alt="" width={thumb.width} height={thumb.height} loading="lazy" decoding="async" />
                        </span>
                        <span className="imt-card__name">{scene.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null;
          })}
        </div>
      </nav>

      {/* the action panel: open · share · the next step */}
      <div className="imt-panel" data-assistant-avoid="">
        <div className="imt-panel__top">
          <div className="imt-open">
            <button ref={fsButtonRef} type="button" className="imt-act imt-act--primary" onClick={enterFullscreen}>
              <FullscreenGlyph />
              <span>{copy.fullscreen}</span>
            </button>
            <a className="imt-act" href={shareUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("virtual_tour_open_fullscreen", { mode: "page" })}>
              <PageGlyph />
              <span>{copy.openPage}</span>
            </a>
          </div>
          <div className="imt-share" role="group" aria-label={copy.share}>
            <span className="imt-panel__label">{copy.share}</span>
            <div className="imt-share__row">
              {shareWeb(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(copy.shareText)}`, "telegram", "Telegram", <BrandMark mark={shareBrands.telegram} />)}
              {shareWeb(`https://wa.me/?text=${encodeURIComponent(text)}`, "whatsapp", "WhatsApp", <BrandMark mark={shareBrands.whatsapp} />)}
              {/* the e-mail share opens the visitor's own mail client with no address: built on click, never a published mailto */}
              <button type="button" className="imt-ch" aria-label={copy.email} title={copy.email} onClick={() => { track("virtual_tour_share", { channel: "email" }); window.location.assign(`mailto:?subject=${encodeURIComponent(copy.shareText)}&body=${encodeURIComponent(text)}`); }}><UtilityIcon name="mail" size={20} /></button>
              {/* both wordings share one cell, so the confirmation never changes the width of the control */}
              <button type="button" className={`imt-ch imt-copy${copied ? " is-done" : ""}`} onClick={copyLink} aria-label={copy.copy}>
                <span className="imt-copy__icon" aria-hidden="true"><UtilityIcon name="link" size={18} /><UtilityIcon name="check" size={18} /></span>
                <span className="imt-copy__text" aria-hidden="true"><span>{copy.copy}</span><span>{copy.copied}</span></span>
              </button>
              <span className="sr-only" role="status" aria-live="polite">{status}</span>
            </div>
          </div>
        </div>
        <nav className="imt-next" aria-label={copy.next}>
          <span className="imt-panel__label">{copy.next}</span>
          <a className="imt-go" href={ctas.plans}><span>{copy.plans}</span><Icon /></a>
          <a className="imt-go" href={ctas.terms}><span>{copy.terms}</span><Icon /></a>
          <a className="imt-go imt-go--primary" href={ctas.viewing} data-intent="viewing" onClick={() => track("virtual_tour_viewing_cta", { scene: current })}><span>{copy.after}</span><Icon /></a>
        </nav>
      </div>
    </div>
  );
}
