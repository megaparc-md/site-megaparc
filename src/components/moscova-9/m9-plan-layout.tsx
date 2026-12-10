import { M9_FLIP, type Pt } from "@/data/moscova-9-plan";

/**
 * MOSCOVA 9 · where the plan's labels sit (OWNER production-fix «подписи на интерактивных планах», 04.12.2026) — one layout for the
 * interactive plan (m9-plan.tsx) and the static plan of the Leasing Pack (m9-static.tsx), in the drawing's own coordinates (PDF points,
 * y up). Every position is measured on the base drawing: a label never sits on a column, a wall, the bank hatching or another mark.
 *  · the block names — centred in their halls, in the column-free band between the column rows В (446,4) and Г (557,1);
 *  · «Axis 6 · new partition» — in the free band between the shop front (А 259,2) and the column row Б (372,7), beside the partition;
 *  · the bank and its terrace — inside their zones, clear of the columns on axes 9 / 10 and of the terrace railing, in short lines;
 *  · room numbers moved off the entrance markers (2 · 37 · 39.1); the rear-exit marker stands just outside its door.
 * Geometry, rooms, zones and the data are unchanged — only where the text is drawn.
 */
export const M9_LABEL = {
  block: { A: [824, 501] as Pt, B: [1530, 501] as Pt },
  /** room-number anchors where the centroid falls on a column, a narrow arm or an entrance marker */
  rooms: { "5": [540, 1150], "16": [765, 800], "10": [640, 790], "39": [430, 900], "7": [560, 960], "2": [1668, 270], "37": [1592, 940], "39.1": [437, 1054] } as Record<string, Pt>,
  bank: { x: 1888, y: 500, lh: 26 },
  terrace: { x: 1952, y: 272, lh: 26 },
  partition: { dx: 13, y: 320 },
  street: { x: 980, y: 150 },
  /** marker offsets (drawing units) — the rear exit stands just outside its door, clear of the room number 37 */
  pinOffset: { rearTambour37: [0, 28] } as Record<string, Pt>,
};

/** A label in short lines: split on « · », then a part longer than `max` at the space nearest its middle. */
export function labelLines(text: string, max = 12): string[] {
  return text.split(" · ").flatMap((part) => {
    if (part.length <= max || !part.includes(" ")) return [part];
    const mid = part.length / 2;
    let best = -1;
    for (let i = 0; i < part.length; i += 1) if (part[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return [part.slice(0, best), part.slice(best + 1)];
  });
}

/** The width of the quiet backing under the boulevard's name (uppercase, tracked) in drawing units. */
export const streetBacking = (text: string) => Math.round(text.length * 23 + 44);

const Y = (y: number) => M9_FLIP - y;

/** A label of an excluded zone (the bank, its terrace): short lines centred on its anchor, a quiet white halo over the hatching. */
export function ExLabel({ text, at, max = 12 }: { text: string; at: { x: number; y: number; lh: number }; max?: number }) {
  const lines = labelLines(text, max);
  return (
    <text x={at.x} y={Y(at.y)} className="m9-ex__t">
      {lines.map((t, i) => <tspan key={i} x={at.x} dy={i ? at.lh : -((lines.length - 1) * at.lh) / 2}>{t}</tspan>)}
    </text>
  );
}

/** The boulevard's name on a quiet backing — the street linework of the drawing never crosses the letters. */
export function StreetLabel({ text }: { text: string }) {
  const w = streetBacking(text);
  const { x, y } = M9_LABEL.street;
  return (
    <>
      <rect className="m9-street-bg" x={x - w / 2} y={Y(y) - 34} width={w} height={46} rx={3} />
      <text x={x} y={Y(y)} className="m9-street">{text}</text>
    </>
  );
}
