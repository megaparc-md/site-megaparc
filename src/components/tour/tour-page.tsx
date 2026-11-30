"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { applyTourLayer, handOverLanguage, type TourLayerData } from "@/components/tour/tour-layer";

/**
 * THE TOUR ON A PAGE OF ITS OWN (OWNER «MEGAPARC 360° SIGNATURE EXPERIENCE R4», 2026-11-26 §6): the operator's package in a frame that
 * fills the window, with the same MEGAPARC layer and the page's language as on the property page — the address behind «open on its own
 * page» and the shared link. The scene comes from the page's own address (`#05`) and goes back into it when the visitor moves on, so a
 * copied address opens the scene shown. The package's files are not modified; without JavaScript the link leads to the package itself.
 */
export function TourPage({ src, lang, startScene, scenes, layer, title, fallback }: {
  /** the package document on this origin */
  src: string;
  lang: "ro" | "ru" | "en";
  startScene: string;
  /** the ids of the package's scenes */
  scenes: string[];
  layer: TourLayerData | null;
  /** the accessible name of the frame and the page's heading */
  title: string;
  /** the wording of the link shown without JavaScript */
  fallback: string;
}) {
  // the scene of the address is known in the browser only: the frame is created after the first paint, once
  const [scene, setScene] = useState<string | null>(null);
  const observer = useRef<MutationObserver | null>(null);
  useEffect(() => {
    const first = window.setTimeout(() => {
      const hash = window.location.hash.slice(1);
      setScene(scenes.includes(hash) ? hash : startScene);
    }, 0);
    return () => { window.clearTimeout(first); observer.current?.disconnect(); };
  }, [scenes, startScene]);

  const onLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    const frame = event.currentTarget;
    let win: Window | null = null;
    let doc: Document | null = null;
    try { win = frame.contentWindow; doc = win?.document ?? null; if (!win || !doc?.documentElement) return; } catch { return; }
    const inner = win, document_ = doc;
    // the scene shown goes into the page's address (the package writes it into its own on every change)
    const name = document_.getElementById("t-scene");
    if (name && typeof MutationObserver === "function") {
      observer.current?.disconnect();
      observer.current = new MutationObserver(() => {
        const id = (inner.location.hash || "").slice(1);
        if (scenes.includes(id)) try { window.history.replaceState(null, "", `#${id}`); } catch { /* the address stays */ }
      });
      observer.current.observe(name, { childList: true, characterData: true, subtree: true });
    }
    const applied = applyTourLayer(inner, document_, layer);
    handOverLanguage(inner, document_, lang, applied.written, () => {});
  };

  return (
    <main className="tour-page">
      <h1 className="sr-only">{title}</h1>
      {scene ? <iframe className="tour-page__frame" src={`${src}#${scene}`} title={title} allow="fullscreen; accelerometer; gyroscope" allowFullScreen referrerPolicy="same-origin" onLoad={onLoad} /> : null}
      <noscript><a className="tour-page__fallback" href={`${src}#${startScene}`}>{fallback}</a></noscript>
    </main>
  );
}
