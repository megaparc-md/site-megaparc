"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { layoutMapLabels, zoneLabelPoint } from "@/components/moscova-9/m9-map-labels";
import { m9Anchors, m9Isochrones, m9MapBase, m9MapSite, m9MapViewBox, m9Pois, m9StreetLabels, m9Stops, m9WalkRoutes, type MapPt } from "@/data/moscova-9-map";
import { numberLocale, publicAsset, type SiteLocale } from "@/lib/site-data";
import { track } from "@/lib/track";

/**
 * MOSCOVA 9 · AREA MAP (OWNER «DIRECTIVE R2» §9) — a light OpenStreetMap base (roads, buildings, green, water; ODbL) under an inline
 * overlay in metres from the building: walking catchment 5 / 10 / 15 min (OSRM model), the stops with the routes confirmed by two
 * sources, the walking route from the two nearest stops, the nearby anchors and the commercial ecosystem by category. Every layer
 * switches from the legend; zoom, drag and a CSS full-screen view as on the floor plan. No traffic figure, no population claim.
 */
const CATS = ["grocery", "pharmacy", "medical", "beauty", "bank", "education", "food", "optics", "sport"] as const;
type Cat = (typeof CATS)[number];
type Layer = "iso" | "stops" | "walk" | "anchors" | "poi";
const path = (pts: MapPt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("") + "Z";
const line = (pts: MapPt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
/** a long OSM name on the map keeps its first part («Creșa-grădiniță nr. 137 „Paradisul Copilăriei“» → «Creșa-grădiniță nr. 137»); the tooltip keeps the full name */
const shortName = (n: string) => n.split(" „")[0];

export function M9Map({ locale }: { locale: SiteLocale }) {
  const c = m9Copy.map;
  const p = m9Copy.plan;
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ iso: true, stops: true, walk: true, anchors: true, poi: false });
  const [cats, setCats] = useState<Record<Cat, boolean>>(Object.fromEntries(CATS.map((k) => [k, true])) as Record<Cat, boolean>);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [full, setFull] = useState(false);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const [vx, vy, vw, vh] = m9MapViewBox;

  const clampPan = useCallback((pp: [number, number], z: number): [number, number] => {
    const el = frame.current;
    if (!el || z <= 1) return [0, 0];
    const mx = (el.clientWidth * (z - 1)) / 2, my = (el.clientHeight * (z - 1)) / 2;
    return [Math.max(-mx, Math.min(mx, pp[0])), Math.max(-my, Math.min(my, pp[1]))];
  }, []);
  const setZoomTo = (z: number) => { const n = Math.max(1, Math.min(4, z)); setZoom(n); setPan((pp) => clampPan(pp, n)); track("m9_map_zoom", { zoom: n }); };
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("m9-plan-lock");
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("m9-plan-lock"); };
  }, [full]);
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => { if (zoom <= 1) return; drag.current = { x: e.clientX, y: e.clientY, px: pan[0], py: pan[1] }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => { const d = drag.current; if (d) setPan(clampPan([d.px + e.clientX - d.x, d.py + e.clientY - d.y], zoom)); };
  const onUp = () => { drag.current = null; };
  // the first view: the building and the 5–10 minute zones (the whole 15-minute extent is one press of «Весь план» away)
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const z = 1.8;
    const fx = (0 - vx) / vw, fy = (0 - vy) / vh;
    setZoom(z);
    setPan(clampPan([(0.5 - fx) * el.clientWidth * z, (0.5 - fy) * el.clientHeight * z], z));
  }, [clampPan, vx, vy, vw, vh]);
  const toggle = (k: Layer) => { setLayers((l) => ({ ...l, [k]: !l[k] })); track("m9_map_layer", { layer: k }); };
  const nf = useMemo(() => new Intl.NumberFormat(numberLocale(locale)), [locale]);
  // labels that never overlap (the map is in metres — a collision holds at every zoom); the marker of a dropped label keeps a tooltip
  const lab = useMemo(() => layoutMapLabels({ sizes: { route: 40, name: 32, anchor: 34, site: 58, street: 34, zone: 40, names: true }, anchors: 9, stops: m9Stops.length, anchorText: (i) => `${shortName(m9Anchors[i].n)} · ${nf.format(m9Anchors[i].m)} m`, stopName: (i) => `${m9Stops[i].name} · ${nf.format(m9Stops[i].walkM)} m`, streets: m9StreetLabels, zoneLabel: (n) => c.minutes[locale].replace("{n}", String(n)) }), [nf, c, locale]);
  const isoFill = ["rgba(203, 1, 2, .13)", "rgba(203, 1, 2, .08)", "rgba(203, 1, 2, .045)"];

  return (
    <figure className={`m9-map${full ? " is-full" : ""}`} aria-labelledby="m9-map-cap">
      <div className="m9-plan__bar">
        <p className="m9-plan__title">{c.title[locale]}</p>
        <div className="m9-plan__tools" role="group" aria-label={c.title[locale]}>
          <button type="button" className="m9-tool" onClick={() => setZoomTo(zoom * 1.5)} aria-label={p.zoomIn[locale]} title={p.zoomIn[locale]}>+</button>
          <button type="button" className="m9-tool" onClick={() => setZoomTo(zoom / 1.5)} aria-label={p.zoomOut[locale]} title={p.zoomOut[locale]} disabled={zoom <= 1}>−</button>
          <button type="button" className="m9-tool m9-tool--text" onClick={() => { setZoom(1); setPan([0, 0]); }} disabled={zoom <= 1}>{p.reset[locale]}</button>
          <button type="button" className="m9-tool m9-tool--text" onClick={() => { setFull((v) => !v); track("m9_map_fullscreen", { on: !full }); }} aria-pressed={full}>{full ? p.exitFull[locale] : p.full[locale]}</button>
        </div>
      </div>
      <div className="m9-map__body">
        <div ref={frame} className={`m9-map__frame${zoom > 1 ? " is-zoomed" : ""}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="m9-plan__canvas" style={{ transform: `translate(${pan[0]}px, ${pan[1]}px) scale(${zoom})` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="m9-map__base" src={publicAsset(m9MapBase)} alt="" aria-hidden="true" width={vw} height={vh} loading="lazy" decoding="async" draggable={false} />
            <svg className="m9-plan__svg m9-map__svg" preserveAspectRatio="xMidYMid slice" viewBox={`${vx} ${vy} ${vw} ${vh}`} role="img" aria-label={c.title[locale]}>
              {layers.iso ? (
                <g className="m9-iso">
                  {[...m9Isochrones].reverse().map((z, i) => <path key={z.min} d={z.rings.map(path).join("")} style={{ fill: isoFill[2 - i] }} className="m9-iso__z" />)}
                  {m9Isochrones.map((z) => {
                    const p = zoneLabelPoint(z.rings[0]);
                    return <text key={z.min} x={p[0] + 30} y={p[1] + 14} className="m9-iso__t m9-iso__t--side">{c.minutes[locale].replace("{n}", String(z.min))}</text>;
                  })}
                </g>
              ) : null}
              <g className="m9-streets" aria-hidden="true">{m9StreetLabels.map((l, i) => (lab.streets[i] ? <text key={l.n} x={l.at[0]} y={l.at[1]} className="m9-street-l">{l.n}</text> : null))}</g>
              {layers.poi ? (
                <g className="m9-poi">{m9Pois.filter((q) => cats[q.c as Cat]).map((q, i) => <circle key={i} cx={q.at[0]} cy={q.at[1]} r="15" className={`m9-poi__d is-${q.c}`}><title>{q.n}</title></circle>)}</g>
              ) : null}
              {layers.walk ? <g className="m9-walk">{m9WalkRoutes.map((r) => <path key={r.from} d={line(r.pts)} />)}</g> : null}
              {layers.anchors ? (
                <g className="m9-anchor-l">
                  {m9Anchors.slice(0, 9).map((a, i) => (
                    <g key={a.n + a.at.join()} transform={`translate(${a.at[0]} ${a.at[1]})`}>
                      <circle r="13" className={`m9-poi__d is-${a.c}`}><title>{`${a.n} · ${nf.format(a.m)} m`}</title></circle>
                      {lab.anchors[i] ? <text x={lab.anchors[i]?.x === "l" ? -22 : 22} y={10 + (lab.anchors[i]?.dy ?? 0)} textAnchor={lab.anchors[i]?.x === "l" ? "end" : "start"}>{shortName(a.n)} · {nf.format(a.m)} m</text> : null}
                    </g>
                  ))}
                </g>
              ) : null}
              {layers.stops ? (
                <g className="m9-stop">
                  {m9Stops.map((s, i) => {
                    const side = lab.stops[i];
                    const tx = side?.x === "l" ? -26 : 26, anchor = side?.x === "l" ? "end" : "start", dy = side?.dy ?? 0;
                    return (
                      <g key={s.name + s.at.join()} transform={`translate(${s.at[0]} ${s.at[1]})`}>
                        <rect x="-17" y="-17" width="34" height="34" rx="7"><title>{`${s.name} · ${nf.format(s.walkM)} m${s.routes.length ? ` · ${s.routes.join(" · ")}` : ""}`}</title></rect>
                        <circle r="6" className="m9-stop__i" />
                        {side && s.routes.length ? <text className="m9-stop__r" x={tx} y={-6 + dy} textAnchor={anchor}>{s.routes.join(" · ")}</text> : null}
                        {side ? <text className="m9-stop__n" x={tx} y={30 + dy} textAnchor={anchor}>{s.name} · {nf.format(s.walkM)} m</text> : null}
                      </g>
                    );
                  })}
                </g>
              ) : null}
              <g className="m9-site">
                <circle cx={m9MapSite.at[0]} cy={m9MapSite.at[1]} r="34" />
                <text x={m9MapSite.at[0] + 46} y={m9MapSite.at[1] + 14} className="m9-site__t">Moscova 9</text>
                <g transform={`translate(${m9MapSite.entranceA[0]} ${m9MapSite.entranceA[1]})`} className="m9-site__e"><circle r="17" /><text y="7">A</text></g>
                <g transform={`translate(${m9MapSite.entranceB[0]} ${m9MapSite.entranceB[1]})`} className="m9-site__e is-b"><circle r="17" /><text y="7">B</text></g>
              </g>
            </svg>
          </div>
        </div>
        <div className="m9-map__legend">
          <p className="m9-formats__k">{c.layers[locale]}</p>
          <ul className="m9-layers">
            {([["iso", c.iso], ["stops", c.stops], ["walk", c.walk], ["anchors", c.anchors], ["poi", c.poi]] as const).map(([k, label]) => (
              <li key={k}>
                <label className="m9-check"><input type="checkbox" checked={layers[k]} onChange={() => toggle(k)} /> <i className={`m9-sw is-map-${k}`} /> <span>{label[locale]}</span></label>
              </li>
            ))}
          </ul>
          {layers.poi ? (
            <ul className="m9-layers m9-layers--cats">
              {CATS.map((k) => (
                <li key={k}><label className="m9-check"><input type="checkbox" checked={cats[k]} onChange={() => setCats((x) => ({ ...x, [k]: !x[k] }))} /> <i className={`m9-dot is-${k}`} /> <span>{c.cats[k][locale]}</span></label></li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <figcaption id="m9-map-cap" className="m9-plan__cap m9-map__cap">{c.credit[locale]}</figcaption>
    </figure>
  );
}
