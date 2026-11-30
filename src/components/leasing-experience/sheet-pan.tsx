"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * SHEET PAN — the scrollable frame of an architectural drawing on phones and
 * tablets (OWNER plan replacement pass, 2026-11-09, §2): the sheet keeps a
 * legible scale and pans sideways; on first render it is scrolled so the
 * premises (not an empty corner of the sheet) are in view. Desktop shows the
 * whole drawing and has nothing to scroll.
 *
 * OWNER «MOSCOVA 20 MOBILE EXPERIENCE R5» §8 (2026-11-30): on phones and tablets
 * the sheet carries its own small controls — zoom in / out (1× … 3× of the
 * phone scale, the sheet then pans in both directions) and full screen of the
 * whole drawing frame (the browser's own full screen; where it is missing, on
 * the iPhone, the control is not shown and «open the full plan» stays the full
 * view). The drawing itself is never stretched or cropped: the same image, a
 * larger box. Desktop (≥ 1024 px) shows no controls — the drawing fits.
 */
export function SheetPan({ start, label, zoom, children }: { start: number; label: string; zoom?: { in: string; out: string; fullscreen: string; exit: string; group: string }; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [fs, setFs] = useState(false);
  const [fsApi, setFsApi] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // a level that is not shown yet has no size: place it the first time it gets one (and once its image has loaded)
    let placed = false;
    const place = () => {
      const room = node.scrollWidth - node.clientWidth;
      if (placed || room <= 0) return;
      node.scrollLeft = Math.round(room * start);
      placed = true;
    };
    place();
    const img = node.querySelector("img");
    if (img && !img.complete) img.addEventListener("load", place, { once: true });
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => observer.disconnect();
  }, [start]);
  useEffect(() => {
    const detect = () => setFsApi(typeof document.documentElement.requestFullscreen === "function" && document.fullscreenEnabled !== false); detect();
    const onChange = () => setFs(Boolean(document.fullscreenElement) && document.fullscreenElement === ref.current?.closest(".lg-drawing"));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  /** the zoom keeps the point in the middle of the frame in the middle */
  const zoomTo = (next: number) => {
    const node = ref.current;
    const value = Math.min(3, Math.max(1, Math.round(next * 4) / 4));
    if (!node || value === scale) return;
    const cx = (node.scrollLeft + node.clientWidth / 2) / scale, cy = (node.scrollTop + node.clientHeight / 2) / scale;
    node.style.setProperty("--lg-zoom", String(value));
    setScale(value);
    requestAnimationFrame(() => { node.scrollLeft = cx * value - node.clientWidth / 2; node.scrollTop = cy * value - node.clientHeight / 2; });
  };
  const toggleFullscreen = () => {
    const frame = ref.current?.closest<HTMLElement>(".lg-drawing");
    if (!frame) return;
    if (document.fullscreenElement === frame) { void document.exitFullscreen(); return; }
    frame.requestFullscreen({ navigationUI: "hide" }).catch(() => { /* refused — the frame stays as it is */ });
  };
  return (
    <div className={`lg-drawing__pan${fs ? " is-fs" : ""}`}>
      <div ref={ref} className="lg-drawing__sheet" tabIndex={0} role="region" aria-label={label} data-zoom={scale}>
        {children}
      </div>
      {zoom ? (
        <div className="lg-drawing__tools" role="group" aria-label={zoom.group}>
          <button type="button" className="lg-drawing__tool" onClick={() => zoomTo(scale - 0.5)} disabled={scale <= 1} aria-label={zoom.out}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 12h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
          <span className="lg-drawing__zoom" aria-live="polite">{scale.toLocaleString(undefined, { maximumFractionDigits: 2 })}×</span>
          <button type="button" className="lg-drawing__tool" onClick={() => zoomTo(scale + 0.5)} disabled={scale >= 3} aria-label={zoom.in}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 12h12M12 6v12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
          {fsApi ? (
            <button type="button" className="lg-drawing__tool lg-drawing__tool--fs" onClick={toggleFullscreen} aria-label={fs ? zoom.exit : zoom.fullscreen}>
              {fs
                ? <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                : <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
