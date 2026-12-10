import { testFitBlock, testFits, type TestFitKind } from "@/components/moscova-9/m9-testfit";
import { m9Anchors, m9Isochrones, m9MapBase, m9MapSite, m9MapViewBox, m9Stops, m9WalkRoutes, type MapPt } from "@/data/moscova-9-map";
import { M9_BASE, M9_FLIP, m9Excluded, m9Partition, m9Points, m9RoomShapes, type Pt } from "@/data/moscova-9-plan";
import { m9Rooms } from "@/data/moscova-9-leasing";
import { ExLabel, M9_LABEL, StreetLabel } from "@/components/moscova-9/m9-plan-layout";
import { publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 9 · static plan and map (server components) for the Leasing Pack and any print use — the same geometry and classes as the
 * interactive plan (src/components/moscova-9/m9-plan.tsx) and map (m9-map.tsx), without zoom or state.
 */
const VIEW = { x: 180, y: 34, w: 1840, h: 1126 };
const Y = (y: number) => M9_FLIP - y;
const path = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${Y(y)}`).join("") + "Z";
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${Y(y)}`).join("");
const centroid = (pts: Pt[]): Pt => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; const f = x1 * y2 - x2 * y1; a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f; }
  return Math.abs(a) < 1e-6 ? pts[0] : [cx / (3 * a), cy / (3 * a)];
};
const ANCHOR: Record<string, Pt> = M9_LABEL.rooms;
const L = (x: Localized, locale: SiteLocale) => x[locale];

export function PlanStatic({ focus, fit, locale, numbers = true, labels }: { focus: "a" | "b" | "floor"; fit?: TestFitKind | null; locale: SiteLocale; numbers?: boolean; labels: { a: string; b: string; partition: string; entranceA: string; entranceB: string; unloading: string; rear: string; boulevard: string; bank: string } }) {
  const rooms = m9Rooms.flatMap((room) => (room.no === "1" ? (["A", "B"] as const).map((part) => ({ room, key: `1${part}`, part })) : [{ room, key: room.no, part: undefined as "A" | "B" | undefined }])).filter(({ key }) => m9RoomShapes[key]);
  const active = (block: string) => focus === "floor" || (focus === "a" ? block === "A" : block === "B");
  const shapes = fit ? testFits[fit]() : [];
  void locale;
  return (
    <span className="m9-static">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="m9-plan__base" src={publicAsset(M9_BASE.replace(".svg", "-print.jpg"))} alt="" aria-hidden="true" style={{ left: `${((30 - VIEW.x) / VIEW.w) * 100}%`, top: `${((2 - VIEW.y) / VIEW.h) * 100}%`, width: `${(2232 / VIEW.w) * 100}%` }} />
      <svg className="m9-plan__svg" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
        <defs><pattern id={`pk-hatch-${focus}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" className="m9-hatch" /></pattern></defs>
        <g className="m9-ex"><path d={path(m9Excluded.bank)} fill={`url(#pk-hatch-${focus})`} /><path d={path(m9Excluded.bankTerrace)} fill={`url(#pk-hatch-${focus})`} /><ExLabel text={labels.bank} at={M9_LABEL.bank} /></g>
        <g className="m9-rooms">
          {rooms.map(({ room, key, part }) => {
            const block = part ?? room.block;
            const cls = ["m9-room", room.block === "verify" ? "is-verify" : `is-${block.toLowerCase()}`, active(block) ? "is-on" : "is-off", fit && !active(block) ? "is-faded" : ""].join(" ");
            return <g key={key} className={cls}>{m9RoomShapes[key].shapes.map((pts, i) => <path key={i} d={path(pts)} />)}</g>;
          })}
        </g>
        {focus !== "floor" ? <g className="m9-partition"><path d={line(m9Partition)} /><text x={m9Partition[0][0] + M9_LABEL.partition.dx} y={Y(M9_LABEL.partition.y)} className="m9-partition__t">{labels.partition}</text></g> : null}
        {shapes.length ? <g className="m9-fit">{shapes.map((s, i) => <path key={i} d={path(s.pts)} className={`m9-fit__${s.kind}`} />)}</g> : null}
        {numbers ? (
          <g className="m9-labels">
            {rooms.map(({ room, key }) => {
              if (key === "1A" || key === "1B") return null;
              const [x, y] = ANCHOR[key] ?? centroid(m9RoomShapes[key].shapes[0]);
              return <g key={key} className={`m9-badge${room.block === "verify" ? " is-verify" : ""}`} transform={`translate(${x} ${Y(y)})`}><circle r="24" /><text dy="8">{room.no}</text></g>;
            })}
          </g>
        ) : null}
        <g className="m9-labels">
          {(["A", "B"] as const).map((part) => { if (shapes.length && fit && testFitBlock[fit] === part) return null; const [x, y] = M9_LABEL.block[part]; return <g key={part} className={`m9-blocklabel is-${part.toLowerCase()}${active(part) ? "" : " is-off"}`} transform={`translate(${x} ${Y(y)})`}><text className="m9-blocklabel__k" dominantBaseline="central">{part === "A" ? labels.a : labels.b}</text></g>; })}
        </g>
        <g className="m9-access">
          {([["entranceA", "A", labels.entranceA, focus !== "b"], ["entranceB", "B", labels.entranceB, focus !== "a"], ["unloading", "↧", labels.unloading, focus !== "b"], ["rearTambour37", "R", labels.rear, focus !== "a"]] as const).map(([k, g, t, on]) => {
            const [x, y] = m9Points[k];
            const [ox, oy] = M9_LABEL.pinOffset[k] ?? [0, 0];
            return <g key={k} className={`m9-pin${on ? "" : " is-off"}`} transform={`translate(${x + ox} ${Y(y + oy)})`}><circle r="24" /><text dy="9">{g}</text><text className="m9-pin__t" y={k === "entranceA" || k === "entranceB" ? 60 : -36}>{t}</text></g>;
          })}
          <StreetLabel text={labels.boulevard} />
        </g>
      </svg>
    </span>
  );
}

const mPath = (pts: MapPt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("") + "Z";
const mLine = (pts: MapPt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

/** The area map cropped around the building (5–10 minute zones fully visible), for print. */
export function MapStatic({ minutes }: { minutes: (n: number) => string }) {
  const [vx, vy, vw, vh] = m9MapViewBox;
  // crop: the 10-minute zone + margin, 16:10
  const z10 = m9Isochrones.find((z) => z.min === 10)?.rings[0] ?? [];
  let minx = 0, maxx = 0, miny = 0, maxy = 0;
  for (const [x, y] of z10) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  let w = maxx - minx + 260, h = maxy - miny + 260;
  if (w / h < 1.6) w = h * 1.6; else h = w / 1.6;
  const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
  const box = [cx - w / 2, cy - h / 2, w, h];
  const fill = ["rgba(203, 1, 2, .13)", "rgba(203, 1, 2, .08)", "rgba(203, 1, 2, .045)"];
  return (
    <span className="m9-static m9-static--map">
      <svg viewBox={box.join(" ")} aria-hidden="true" className="m9-map__svg">
        <image href={publicAsset(m9MapBase.replace(".svg", "-print.jpg"))} x={vx} y={vy} width={vw} height={vh} preserveAspectRatio="none" />
        {[...m9Isochrones].reverse().map((z, i) => <path key={z.min} d={z.rings.map(mPath).join("")} style={{ fill: fill[2 - i] }} className="m9-iso__z" />)}
        {m9Isochrones.filter((z) => z.min <= 10).map((z) => { const top = z.rings[0].reduce((a, b) => (b[1] < a[1] ? b : a)); return <text key={z.min} x={top[0]} y={top[1] + 46} className="m9-iso__t">{minutes(z.min)}</text>; })}
        <g className="m9-walk">{m9WalkRoutes.map((r) => <path key={r.from} d={mLine(r.pts)} />)}</g>
        <g className="m9-anchor-l">{m9Anchors.slice(0, 6).map((a) => <g key={a.n + a.at.join()} transform={`translate(${a.at[0]} ${a.at[1]})`}><circle r="13" className={`m9-poi__d is-${a.c}`} /></g>)}</g>
        <g className="m9-stop">{m9Stops.slice(0, 4).map((s) => <g key={s.name + s.at.join()} transform={`translate(${s.at[0]} ${s.at[1]})`}><rect x="-17" y="-17" width="34" height="34" rx="7" /><circle r="6" className="m9-stop__i" />{s.routes.length ? <text className="m9-stop__r" x="26" y="-6">{s.routes.join(" · ")}</text> : null}</g>)}</g>
        <g className="m9-site"><circle cx="0" cy="0" r="34" /><text x="46" y="14" className="m9-site__t">Moscova 9</text>
          <g transform={`translate(${m9MapSite.entranceA[0]} ${m9MapSite.entranceA[1]})`} className="m9-site__e"><circle r="17" /><text y="7">A</text></g>
          <g transform={`translate(${m9MapSite.entranceB[0]} ${m9MapSite.entranceB[1]})`} className="m9-site__e is-b"><circle r="17" /><text y="7">B</text></g>
        </g>
      </svg>
    </span>
  );
}
export { L as loc };
