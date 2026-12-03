import { m9Anchors, m9Isochrones, m9MapSite, m9Stops, type MapPt } from "@/data/moscova-9-map";

/**
 * MOSCOVA 9 · label placement of the area map (interactive and print). The map is drawn in metres, so a label's size is fixed in the
 * map's own units and two labels that collide collide at every zoom. A greedy pass in priority order — the building, the stops within
 * 400 m, the anchors by distance, the other stops — keeps each label on the right of its marker, moves it to the left when the right
 * side is taken (a stop's label may also shift up or down), and drops it when nothing is free (the marker stays, with its name as a tooltip). Text widths are estimated from the
 * Manrope advance (≈ .6 em bold, ≈ .55 em regular): generous by design.
 */
/** where a label sits: right or left of its marker, shifted up or down (map units) when the level line is taken */
export type Side = { x: "r" | "l"; dy: number } | null;
const SPOTS: { x: "r" | "l"; dy: number }[] = [0, -22, 22, -44, 44].flatMap((dy) => [{ x: "r" as const, dy }, { x: "l" as const, dy }]);
type Box = [number, number, number, number];
const hit = (a: Box, b: Box, pad = 8) => a[0] < b[2] + pad && a[2] + pad > b[0] && a[1] < b[3] + pad && a[3] + pad > b[1];
const width = (s: string, size: number, bold: boolean) => s.length * size * (bold ? 0.6 : 0.55);
const at = (p: MapPt, b: Box): Box => [p[0] + b[0], p[1] + b[1], p[0] + b[2], p[1] + b[3]];

export type MapLabelSizes = { route: number; name: number; anchor: number; site: number; street: number; zone: number; names: boolean };
export function layoutMapLabels(opts: { sizes: MapLabelSizes; anchors: number; stops: number; anchorText: (i: number) => string; stopName: (i: number) => string; streets?: { n: string; at: MapPt }[]; zoneLabel?: (min: number) => string }) {
  const { sizes: z } = opts;
  const anchors = m9Anchors.slice(0, opts.anchors);
  const stops = m9Stops.slice(0, opts.stops);
  // obstacles: the building, its entrances and label, every marker
  const placed: Box[] = [
    at(m9MapSite.at, [-34, -34, 34, 34]),
    at(m9MapSite.entranceA, [-17, -17, 17, 17]),
    at(m9MapSite.entranceB, [-17, -17, 17, 17]),
    at(m9MapSite.at, [46, 14 - z.site * 0.78, 46 + width("Moscova 9", z.site, true), 14 + z.site * 0.22]),
  ];
  const markers: { kind: "s" | "a"; i: number; box: Box }[] = [
    ...stops.map((s, i) => ({ kind: "s" as const, i, box: at(s.at, [-17, -17, 17, 17]) })),
    ...anchors.map((a, i) => ({ kind: "a" as const, i, box: at(a.at, [-13, -13, 13, 13]) })),
  ];
  // the walking-zone labels are fixed (zoneLabelPoint + 30 / + 14, start-anchored)
  if (opts.zoneLabel) for (const zone of m9Isochrones) { const p = zoneLabelPoint(zone.rings[0]); placed.push(at(p, [30, 14 - z.zone * 0.78, 30 + width(opts.zoneLabel(zone.min), z.zone, true), 14 + z.zone * 0.22])); }
  // the label of a stop within 400 m (the transport facts) may cover the small dot of an anchor — never another stop or the building
  const near = (self: { kind: "s" | "a"; i: number }) => self.kind === "s" && stops[self.i].walkM <= 400;
  const free = (b: Box, self: { kind: "s" | "a"; i: number }) => !placed.some((p) => hit(p, b)) && !markers.some((m) => !(m.kind === self.kind && m.i === self.i) && !(near(self) && m.kind === "a") && hit(m.box, b, 2));
  const stopBox = (i: number, side: { x: "r" | "l"; dy: number }): Box | null => {
    const s = stops[i];
    const wr = s.routes.length ? width(s.routes.join(" · "), z.route, true) : 0;
    const wn = z.names ? width(`${opts.stopName(i)}`, z.name, false) : 0;
    const w = Math.max(wr, wn);
    if (!w) return null;
    const top = s.routes.length ? -6 - z.route * 0.78 : 30 - z.name * 0.78;
    const bottom = z.names ? 30 + z.name * 0.22 : -6 + z.route * 0.22;
    return at(s.at, side.x === "r" ? [26, top + side.dy, 26 + w, bottom + side.dy] : [-26 - w, top + side.dy, -26, bottom + side.dy]);
  };
  const anchorBox = (i: number, side: { x: "r" | "l"; dy: number }): Box => {
    const w = width(opts.anchorText(i), z.anchor, true);
    return at(anchors[i].at, side.x === "r" ? [22, 10 - z.anchor * 0.78 + side.dy, 22 + w, 10 + z.anchor * 0.22 + side.dy] : [-22 - w, 10 - z.anchor * 0.78 + side.dy, -22, 10 + z.anchor * 0.22 + side.dy]);
  };
  const order = [
    ...stops.map((s, i) => ({ kind: "s" as const, i, rank: s.walkM <= 400 ? s.walkM : 10000 + s.walkM })),
    ...anchors.map((a, i) => ({ kind: "a" as const, i, rank: 1000 + a.m })),
  ].sort((a, b) => a.rank - b.rank);
  const stopSide: Side[] = stops.map(() => null);
  const anchorSide: Side[] = anchors.map(() => null);
  for (const o of order) {
    // a stop may move up or down; an anchor label stays level (only right or left)
    for (const side of o.kind === "s" ? SPOTS : SPOTS.slice(0, 2)) {
      const box = o.kind === "s" ? stopBox(o.i, side) : anchorBox(o.i, side);
      if (!box) break;
      if (free(box, o)) { placed.push(box); (o.kind === "s" ? stopSide : anchorSide)[o.i] = side; break; }
    }
  }
  // street names last (fixed positions, start-anchored, letter-spaced): shown only where nothing else is
  const streets = (opts.streets ?? []).map((l) => {
    const box = at(l.at, [0, -z.street * 0.78, width(l.n, z.street, true) * 1.1, z.street * 0.22]);
    if (placed.some((p) => hit(p, box)) || markers.some((m) => hit(m.box, box, 2))) return false;
    placed.push(box);
    return true;
  });
  return { stops: stopSide, anchors: anchorSide, streets };
}

/** The point of a walking-zone outline where its label sits: the far upper-left (the first view cuts the zones' tops, never their sides). */
export function zoneLabelPoint(ring: MapPt[]): MapPt {
  return ring.reduce((best, p) => (-0.94 * p[0] - 0.34 * p[1] > -0.94 * best[0] - 0.34 * best[1] ? p : best), ring[0]);
}
