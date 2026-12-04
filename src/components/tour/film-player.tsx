"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

/**
 * THE PROMO FILM PLAYER — OWNER «MOSCOVA 20 COMMERCIAL FILM» (2026-11-27). The delivered MP4 as it is (fast start, no re-encode), one file
 * for RO / RU / EN; the controls and the texts come from the page language. Poster first — a real frame of the film; nothing of the MP4 is
 * fetched before the visitor presses play (`preload="none"`, the poster is a separate image); the film never starts by itself and never
 * with sound by itself — sound comes with the visitor's own press. The site's own controls (Manrope, graphite, the red mark on the
 * progress): play / pause, the time, the seek bar (HTTP range requests on the static host), sound on / off, full screen on the whole
 * stage (so the controls stay) with the element's own full screen as the fallback where the API is missing (iPhone). The box keeps its
 * 16 : 9 at every width — no layout shift. Off-screen the film pauses. Keyboard on the stage: Space / K, M, F, ← →. Reduced motion changes
 * nothing — the film never moves by itself. Internal events only (`promo_film_*`), no vendor script.
 */

export type FilmPlayerCopy = {
  play: string; pause: string; replay: string; mute: string; unmute: string; fullscreen: string; exitFullscreen: string;
  seek: string; /** «{cur} of {total}» — the seek bar's value text */ of: string; badge: string; error: string; open: string;
};

type Phase = "idle" | "playing" | "paused" | "ended";

const fmt = (s: number) => { const t = Math.max(0, Math.floor(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

type FsVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitDisplayingFullscreen?: boolean };

export function FilmPlayer({ src, poster, posterSmall, durationSec, title, copy }: { src: string; /** the MIME type of the file (recorded with the data; the element reads it from the response) */ type: string; poster: string; posterSmall: string; durationSec: number; title: string; copy: FilmPlayerCopy }) {
  const stage = useRef<HTMLDivElement | null>(null);
  const video = useRef<FsVideo | null>(null);
  const hideTimer = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const attached = useRef(false);
  /** the quarters of the film already reported (25 · 50 · 75 %) */
  const quarters = useRef(new Set<number>());
  const [phase, setPhase] = useState<Phase>("idle");
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(durationSec);
  const [buffered, setBuffered] = useState(0);
  const [fs, setFs] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [failed, setFailed] = useState(false);
  const started = phase !== "idle";

  /* the time read once (when it stops) … */
  const sync = useCallback(() => {
    const v = video.current; if (!v) return;
    setTime(v.currentTime);
    if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
  }, []);
  /* … and every frame while it plays — the bar moves smoothly */
  useEffect(() => {
    if (phase !== "playing") return;
    const loop = () => { sync(); raf.current = requestAnimationFrame(loop); };
    raf.current = requestAnimationFrame(loop);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [phase, sync]);
  useEffect(() => () => { if (hideTimer.current) window.clearTimeout(hideTimer.current); }, []);

  /* the controls fade while the film plays untouched; any movement, touch or key brings them back */
  const wake = useCallback(() => {
    setQuiet(false);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => { const v = video.current; if (v && !v.paused && !v.ended) setQuiet(true); }, 2600);
  }, []);

  const play = useCallback(() => {
    const v = video.current; if (!v) return;
    const from = v.ended ? "ended" : v.currentTime > 0 ? "paused" : "start";
    // the file is attached only now, inside the visitor's own press: an element without `src` requests nothing — WebKit fetches a
    // `preload="none"` source anyway once it has one, so the address is withheld until the press (and set synchronously, in the gesture)
    if (!attached.current) { attached.current = true; v.src = src; v.load(); }
    if (v.ended) v.currentTime = 0;
    v.muted = muted;
    v.play().then(() => { if (from === "start" || from === "ended") track("promo_film_start", { from }); }).catch(() => { /* the browser refused — the poster stays, the visitor may press again */ });
    wake();
  }, [muted, src, wake]);
  const pause = useCallback(() => { video.current?.pause(); setQuiet(false); }, []);
  const toggle = useCallback(() => { const v = video.current; if (!v) return; if (v.paused || v.ended) play(); else pause(); }, [play, pause]);

  const toggleMute = useCallback(() => {
    const v = video.current; if (!v) return;
    v.muted = !v.muted; setMuted(v.muted); track("promo_film_sound", { on: !v.muted }); wake();
  }, [wake]);

  const seekTo = useCallback((t: number) => { const v = video.current; if (!v || !Number.isFinite(t)) return; v.currentTime = Math.min(Math.max(0, t), v.duration || durationSec); setTime(v.currentTime); wake(); }, [durationSec, wake]);

  /* full screen on the stage (the site's controls stay); where the API is missing (iPhone) the element's own full screen */
  const toggleFullscreen = useCallback(() => {
    const el = stage.current, v = video.current; if (!el || !v) return;
    if (document.fullscreenElement === el) { void document.exitFullscreen?.(); return; }
    // the element's own full screen (iPhone) may refuse while the film is not ready — never an error for the visitor
    const own = () => { try { v.webkitEnterFullscreen?.(); track("promo_film_fullscreen", { mode: "video" }); } catch { /* not available now — nothing happens */ } };
    if (el.requestFullscreen) { el.requestFullscreen({ navigationUI: "hide" }).then(() => track("promo_film_fullscreen", { mode: "stage" })).catch(own); }
    else own();
    wake();
  }, [wake]);
  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  /* off-screen the film pauses (it never plays where nobody looks) */
  useEffect(() => {
    if (phase !== "playing" || !stage.current) return;
    const io = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) video.current?.pause(); }, { threshold: 0.2 });
    io.observe(stage.current);
    return () => io.disconnect();
  }, [phase]);

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.tagName === "INPUT") return; // the seek bar handles its own keys
    if (e.key === " " || e.key.toLowerCase() === "k") { e.preventDefault(); toggle(); }
    else if (e.key.toLowerCase() === "m") { e.preventDefault(); toggleMute(); }
    else if (e.key.toLowerCase() === "f") { e.preventDefault(); toggleFullscreen(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); seekTo((video.current?.currentTime ?? 0) - 5); }
    else if (e.key === "ArrowRight") { e.preventDefault(); seekTo((video.current?.currentTime ?? 0) + 5); }
  };

  const cls = ["fp", `is-${phase}`, fs ? "is-fs" : "", quiet ? "is-quiet" : "", muted ? "is-muted" : "", failed ? "is-failed" : ""].filter(Boolean).join(" ");
  const pct = dur ? Math.min(100, (time / dur) * 100) : 0;
  const bpct = dur ? Math.min(100, (buffered / dur) * 100) : 0;

  return (
    <div className={cls} ref={stage} tabIndex={-1} onKeyDown={onKey} onPointerMove={wake} onPointerDown={wake} data-assistant-avoid="">
      <video
        ref={video}
        className="fp__video"
        preload="none"
        playsInline
        poster={poster}
        aria-label={title}
        onClick={() => { if (started) toggle(); }}
        onPlay={() => { setPhase("playing"); setFailed(false); wake(); }}
        onPause={() => { const v = video.current; setPhase(v?.ended ? "ended" : "paused"); setQuiet(false); sync(); }}
        onTimeUpdate={() => {
          const v = video.current;
          if (!v || !(v.duration > 0)) return;
          const percent = (v.currentTime / v.duration) * 100;
          for (const step of [25, 50, 75]) if (percent >= step && !quarters.current.has(step)) { quarters.current.add(step); track("promo_film_progress", { percent: step }); }
        }}
        onEnded={() => { setPhase("ended"); setQuiet(false); track("promo_film_complete"); }}
        onLoadedMetadata={() => { const v = video.current; if (v && Number.isFinite(v.duration) && v.duration > 0) setDur(v.duration); }}
        onProgress={() => { const v = video.current; if (v && v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1)); }}
        onVolumeChange={() => { const v = video.current; if (v) setMuted(v.muted); }}
        onError={() => { setFailed(true); setPhase("idle"); }}
      />
      {/* no <source> and no src before the press — the element requests nothing until the visitor's own gesture attaches the file */}

      {/* the cover: the poster frame, the play mark, the duration — until the first press; and again when the film has ended */}
      {phase === "idle" || phase === "ended" ? (
        // P2-A11Y-001: the name comes from the visible text (never an aria-label that differs from it); the film's title is added unseen
        <button type="button" className="fp__cover" onClick={play}>
          {phase === "idle" ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img className="fp__poster" src={posterSmall} srcSet={`${posterSmall} 640w, ${poster} 1280w`} sizes="(min-width: 1280px) 1200px, 100vw" alt="" decoding="async" />
          ) : null}
          <span className="fp__mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" focusable="false"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
          <span className="fp__label">{phase === "ended" ? copy.replay : copy.play}</span>
          <span className="sr-only"> — {title}</span>
          {phase === "idle" ? <span className="fp__badge">{copy.badge}</span> : null}
        </button>
      ) : null}

      {failed ? (
        <p className="fp__error" role="status">{copy.error} <a href={src}>{copy.open}</a></p>
      ) : null}

      {/* the controls — Manrope, graphite, the red progress; ≥ 44 px targets; they fade only while the film plays untouched */}
      <div className={`fp__bar${started ? "" : " is-hidden"}`} aria-hidden={!started}>
        <button type="button" className="fp__btn fp__btn--play" onClick={toggle} aria-label={phase === "playing" ? copy.pause : copy.play} tabIndex={started ? 0 : -1}>
          {phase === "playing"
            ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>}
        </button>
        <span className="fp__time"><b>{fmt(time)}</b><span aria-hidden="true"> / </span><span>{fmt(dur)}</span></span>
        <div className="fp__seek" style={{ ["--fp-p" as string]: `${pct}%`, ["--fp-b" as string]: `${bpct}%` }}>
          <input
            type="range" className="fp__range" min={0} max={dur || durationSec} step={0.1} value={Math.min(time, dur || durationSec)}
            aria-label={copy.seek} aria-valuetext={copy.of.replace("{cur}", fmt(time)).replace("{total}", fmt(dur))}
            onChange={(e) => seekTo(Number(e.currentTarget.value))} tabIndex={started ? 0 : -1}
          />
        </div>
        <button type="button" className="fp__btn fp__btn--sound" onClick={toggleMute} aria-label={muted ? copy.unmute : copy.mute} aria-pressed={muted} tabIndex={started ? 0 : -1}>
          {muted
            ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9.5l5 5m0-5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>}
        </button>
        <button type="button" className="fp__btn fp__btn--fs" onClick={toggleFullscreen} aria-label={fs ? copy.exitFullscreen : copy.fullscreen} tabIndex={started ? 0 : -1}>
          {fs
            ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </button>
      </div>
    </div>
  );
}
