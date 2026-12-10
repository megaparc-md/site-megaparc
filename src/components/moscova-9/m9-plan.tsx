"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { ExLabel, M9_LABEL, StreetLabel } from "@/components/moscova-9/m9-plan-layout";
import { testFitBlock, testFits, type TestFitKind } from "@/components/moscova-9/m9-testfit";
import { M9_BASE, M9_FLIP, m9Excluded, m9Partition, m9Points, m9RoomShapes, m9Routes, type Pt } from "@/data/moscova-9-plan";
import { m9Rooms, roleOf, type M9Room, type Role, type Segment, type SpaceKey } from "@/data/moscova-9-leasing";
import { numberLocale, publicAsset, type SiteLocale } from "@/lib/site-data";
import { track } from "@/lib/track";

/**
 * MOSCOVA 9 · INTERACTIVE FLOOR PLAN — the base linework of the architectural PDF (an <img>, cached once for both plan instances)
 * under an inline SVG overlay in the same coordinate space: Block A / Block B on axis 6, the functional role of every room for the
 * chosen format, entrances and logistics, the excluded bank zones, the conceptual test-fit. Zoom buttons, drag to pan when zoomed,
 * a full-screen view built with CSS (works in iOS Safari, which has no element Fullscreen API on iPhone), Escape closes it.
 * Every room is a focusable button (keyboard + screen reader: number, name, area, block).
 */

const VIEW = { x: 180, y: 34, w: 1840, h: 1126 }; // SVG user space (flipped y), the building footprint with the bank context
const Y = (y: number) => M9_FLIP - y;
const path = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${Y(y)}`).join("") + "Z";
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${Y(y)}`).join("");
const centroid = (pts: Pt[]): Pt => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    const f = x1 * y2 - x2 * y1; a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
  }
  if (Math.abs(a) < 1e-6) return pts[0];
  return [cx / (3 * a), cy / (3 * a)];
};
// label anchors where the centroid falls on a column, a narrow arm or an entrance marker (one layout with the static plan)
const ANCHOR: Record<string, Pt> = M9_LABEL.rooms;
const ROLE_CLASS: Record<Role, string> = { revenue: "is-revenue", client: "is-client", operational: "is-operational", storage: "is-storage", office: "is-office", circulation: "is-circulation", technical: "is-technical" };

export type PlanLayer = "blocks" | "roles" | "access" | "fit";

type Props = {
  locale: SiteLocale;
  space: SpaceKey;
  segment: Segment | null;
  layers: PlanLayer[];
  /** the test-fit to draw when the «fit» layer is on */
  fit?: TestFitKind | null;
  /** rooms an answer lights up (keys of m9RoomShapes); the others dim */
  highlight?: string[] | null;
  id: string;
  label: string;
};

export function M9Plan({ locale, space, segment, layers, fit, highlight = null, id, label }: Props) {
  const c = m9Copy.plan;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [full, setFull] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const fmt = useMemo(() => new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 }), [locale]);

  const clampPan = useCallback((p: [number, number], z: number): [number, number] => {
    const el = frame.current;
    if (!el || z <= 1) return [0, 0];
    const maxX = (el.clientWidth * (z - 1)) / 2, maxY = (el.clientHeight * (z - 1)) / 2;
    return [Math.max(-maxX, Math.min(maxX, p[0])), Math.max(-maxY, Math.min(maxY, p[1]))];
  }, []);
  const setZoomTo = (z: number) => {
    const next = Math.max(1, Math.min(4, z));
    setZoom(next);
    setPan((p) => clampPan(p, next));
    track("m9_plan_zoom", { zoom: next, plan: id });
  };

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("m9-plan-lock");
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("m9-plan-lock"); };
  }, [full]);

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || (e.target as Element).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY, px: pan[0], py: pan[1] };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setPan(clampPan([d.px + e.clientX - d.x, d.py + e.clientY - d.y], zoom));
  };
  const onUp = () => { drag.current = null; };

  const show = (layer: PlanLayer) => layers.includes(layer);
  const activeBlock = (room: M9Room, part?: "A" | "B") => {
    if (space === "floor") return true;
    const block = part ?? room.block;
    return space === "a" ? block === "A" : block === "B";
  };

  type PlanRoom = { room: M9Room; key: string; part: "A" | "B" | undefined };
  const rooms: PlanRoom[] = m9Rooms
    .flatMap((room): PlanRoom[] => (room.no === "1" ? (["A", "B"] as const).map((part) => ({ room, key: `1${part}`, part })) : [{ room, key: room.no, part: undefined }]))
    .filter(({ key }) => Boolean(m9RoomShapes[key]));

  const pickedRoom = picked ? rooms.find((r) => r.key === picked) ?? null : null;
  const roleFor = (room: M9Room): Role | null => {
    if (!segment) return null;
    const role = roleOf(segment, room);
    return role === "hall" ? "revenue" : role;
  };
  const fitShapes = show("fit") && fit ? testFits[fit]() : [];
  const fitDim = fit ? testFitBlock[fit] : null;

  const blockLabel = (part: "A" | "B") => m9Copy.blocks[part][locale];
  const roomName = (room: M9Room) => room.name[locale];

  return (
    <figure className={`m9-plan${full ? " is-full" : ""}`} aria-labelledby={`${id}-cap`}>
      <div className="m9-plan__bar">
        <p className="m9-plan__title">{c.title[locale]}</p>
        <div className="m9-plan__tools" role="group" aria-label={label}>
          <button type="button" className="m9-tool" onClick={() => setZoomTo(zoom * 1.5)} aria-label={c.zoomIn[locale]} title={c.zoomIn[locale]}>+</button>
          <button type="button" className="m9-tool" onClick={() => setZoomTo(zoom / 1.5)} aria-label={c.zoomOut[locale]} title={c.zoomOut[locale]} disabled={zoom <= 1}>−</button>
          <button type="button" className="m9-tool m9-tool--text" onClick={() => { setZoom(1); setPan([0, 0]); }} disabled={zoom <= 1}>{c.reset[locale]}</button>
          <button type="button" className="m9-tool m9-tool--text" onClick={() => { setFull((v) => !v); track("m9_plan_fullscreen", { plan: id, on: !full }); }} aria-pressed={full}>{full ? c.exitFull[locale] : c.full[locale]}</button>
        </div>
      </div>
      <div ref={frame} className={`m9-plan__frame${zoom > 1 ? " is-zoomed" : ""}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className="m9-plan__canvas" style={{ transform: `translate(${pan[0]}px, ${pan[1]}px) scale(${zoom})` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="m9-plan__base" src={publicAsset(M9_BASE)} alt="" aria-hidden="true" width={2232} height={1300} style={{ left: `${((30 - VIEW.x) / VIEW.w) * 100}%`, top: `${((2 - VIEW.y) / VIEW.h) * 100}%`, width: `${(2232 / VIEW.w) * 100}%` }} loading="lazy" decoding="async" draggable={false} />
          <svg className="m9-plan__svg" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} role="group" aria-label={label}>
            <defs>
              <pattern id={`${id}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" className="m9-hatch" /></pattern>
            </defs>
            {/* excluded context */}
            <g className="m9-ex" aria-hidden="true">
              <path d={path(m9Excluded.bank)} fill={`url(#${id}-hatch)`} />
              <path d={path(m9Excluded.bankTerrace)} fill={`url(#${id}-hatch)`} />
              <ExLabel text={c.bank[locale]} at={M9_LABEL.bank} />
              <ExLabel text={c.terrace[locale]} at={M9_LABEL.terrace} max={8} />
            </g>
            {/* rooms */}
            <g className="m9-rooms">
              {rooms.map(({ room, key, part }) => {
                const shape = m9RoomShapes[key];
                const on = activeBlock(room, part);
                const role = show("roles") ? roleFor(room) : null;
                const blockClass = room.block === "verify" ? "is-verify" : `is-${(part ?? room.block).toLowerCase()}`;
                const cls = ["m9-room", show("blocks") || !role ? blockClass : "", role ? ROLE_CLASS[role] : "", on ? "is-on" : "is-off", picked === key ? "is-picked" : "", fitDim && show("fit") && (part ?? room.block) !== fitDim ? "is-faded" : "", highlight ? (highlight.includes(key) ? "is-hl" : "is-dim") : ""].filter(Boolean).join(" ");
                const area = key === "1A" || key === "1B" ? null : room.area;
                const aria = `${c.room[locale].replace("{no}", room.no)}${key === "1A" || key === "1B" ? ` (${blockLabel(part!)})` : ""} · ${roomName(room)} · ${area != null ? `${fmt.format(area)} m²` : c.noArea[locale]}`;
                return (
                  <g key={key} className={cls} role="button" tabIndex={0} aria-label={aria} aria-pressed={picked === key}
                    onClick={() => { setPicked((p) => (p === key ? null : key)); track("m9_plan_room", { room: key, plan: id }); }}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked((p) => (p === key ? null : key)); } }}>
                    {shape.shapes.map((pts, i) => <path key={i} d={path(pts)} />)}
                  </g>
                );
              })}
            </g>
            {/* the partition on axis 6 */}
            {space !== "floor" && show("blocks") ? (
              <g className="m9-partition" aria-hidden="true">
                <path d={line(m9Partition)} />
                <text x={m9Partition[0][0] + M9_LABEL.partition.dx} y={Y(M9_LABEL.partition.y)} className="m9-partition__t">{c.partition[locale]}</text>
              </g>
            ) : null}
            {/* test-fit */}
            {fitShapes.length ? (
              <g className="m9-fit" aria-hidden="true">
                {fitShapes.map((s, i) => <path key={i} d={path(s.pts)} className={`m9-fit__${s.kind}`} />)}
              </g>
            ) : null}
            {/* labels: room numbers and the two block figures */}
            <g className="m9-labels" aria-hidden="true">
              {rooms.map(({ room, key }) => {
                if (key === "1A" || key === "1B") return null;
                const [x, y] = ANCHOR[key] ?? centroid(m9RoomShapes[key].shapes[0]);
                return (
                  <g key={key} className={`m9-badge${room.block === "verify" ? " is-verify" : ""}`} transform={`translate(${x} ${Y(y)})`}>
                    <circle r="24" />
                    <text dy="8">{room.no}</text>
                  </g>
                );
              })}
              {space !== "floor" || show("blocks") ? (["A", "B"] as const).map((part) => {
                // the block's name stays out of a test-fit drawn in that block (the legend and the caption name it)
                if (fitShapes.length && fitDim === part) return null;
                const [x, y] = M9_LABEL.block[part];
                return (
                  <g key={part} className={`m9-blocklabel is-${part.toLowerCase()}${activeBlock(m9Rooms[0], part) ? "" : " is-off"}`} transform={`translate(${x} ${Y(y)})`}>
                    <text className="m9-blocklabel__k" dominantBaseline="central">{blockLabel(part)}</text>
                  </g>
                );
              }) : null}
            </g>
            {/* access & logistics */}
            {show("access") ? (
              <g className="m9-access" aria-hidden="true">
                <path className="m9-route" d={line(m9Routes.unloadingA)} />
                {space !== "a" ? <path className="m9-route is-b" d={line(m9Routes.deliveryB)} /> : null}
                {([
                  ["entranceA", "A", c.entranceA[locale], space !== "b"],
                  ["entranceB", "B", c.entranceB[locale], space !== "a"],
                  ["unloading", "↧", c.unloading[locale], space !== "b"],
                  ["rearTambour39", "S", c.service[locale], space !== "b"],
                  ["rearTambour37", "R", c.rear[locale], space !== "a"],
                ] as const).map(([k, glyph, text, on]) => {
                  const [x, y] = m9Points[k];
                  const [ox, oy] = M9_LABEL.pinOffset[k] ?? [0, 0];
                  return (
                    <g key={k} className={`m9-pin${on ? "" : " is-off"}`} transform={`translate(${x + ox} ${Y(y + oy)})`}>
                      <circle r="24" />
                      <text dy="9">{glyph}</text>
                      <text className="m9-pin__t" y={k === "entranceA" || k === "entranceB" ? 60 : -36}>{text}</text>
                    </g>
                  );
                })}
                <StreetLabel text={c.boulevard[locale]} />
              </g>
            ) : (
              <g aria-hidden="true"><StreetLabel text={c.boulevard[locale]} /></g>
            )}
          </svg>
        </div>
      </div>
      <div className="m9-plan__foot">
        <p className="m9-plan__picked" aria-live="polite">
          {pickedRoom ? (
            <>
              <strong>{c.room[locale].replace("{no}", pickedRoom.room.no)}{pickedRoom.part ? ` · ${blockLabel(pickedRoom.part)}` : ""}</strong>
              <span>{roomName(pickedRoom.room)}</span>
              <span>{pickedRoom.part ? null : pickedRoom.room.area != null ? `${fmt.format(pickedRoom.room.area)} m²` : c.noArea[locale]}</span>
              {pickedRoom.room.level ? <span>{c.level[locale]} {pickedRoom.room.level}</span> : null}
              {segment && show("roles") ? <span className={`m9-chip ${ROLE_CLASS[roleFor(pickedRoom.room) ?? "circulation"]}`}>{m9Copy.roles[roleFor(pickedRoom.room) ?? "circulation"][locale]}</span> : null}
              {pickedRoom.room.note ? <em>{pickedRoom.room.note[locale]}</em> : null}
            </>
          ) : (
            <span className="m9-plan__hint">{c.hint[locale]}</span>
          )}
        </p>
        <PlanLegend locale={locale} layers={layers} segment={segment} fit={Boolean(fitShapes.length)} />
        <figcaption id={`${id}-cap`} className="m9-plan__cap">{c.hatchNote[locale]} {c.caption[locale]}{fitShapes.length ? ` ${c.testFitNote[locale]}` : ""}</figcaption>
      </div>
    </figure>
  );
}

function PlanLegend({ locale, layers, segment, fit }: { locale: SiteLocale; layers: PlanLayer[]; segment: Segment | null; fit: boolean }) {
  const c = m9Copy.plan;
  const roles: Role[] = ["revenue", "client", "operational", "storage", "office", "circulation", "technical"];
  return (
    <ul className="m9-legend">
      {layers.includes("blocks") ? (
        <>
          <li><i className="m9-sw is-a" />{m9Copy.blocks.A[locale]}</li>
          <li><i className="m9-sw is-b" />{m9Copy.blocks.B[locale]}</li>
          <li><i className="m9-sw is-verify" />{c.verify[locale]}</li>
        </>
      ) : null}
      {layers.includes("roles") && segment ? roles.map((role) => <li key={role}><i className={`m9-sw ${ROLE_CLASS[role]}`} />{m9Copy.roles[role][locale]}</li>) : null}
      {fit ? <li><i className="m9-sw is-fit" />{c.layerFit[locale]}</li> : null}
      <li><i className="m9-sw is-shear" />{c.shear[locale]}</li>
      <li><i className="m9-sw is-excluded" />{c.bank[locale]}</li>
    </ul>
  );
}
