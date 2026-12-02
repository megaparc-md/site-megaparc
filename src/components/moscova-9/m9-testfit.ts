import type { Pt } from "@/data/moscova-9-plan";

/**
 * MOSCOVA 9 · conceptual 2D test-fits drawn on the plan (PDF coordinates of the drawing, y up; see src/data/moscova-9-plan.ts).
 * Indicative only — never an approved design: gondolas sit between the column lines of the 6,40 m grid with aisles of ≈ 2 m;
 * clinic rooms are 2,9 × 4,0 m modules behind a 1,8 m corridor; B layouts keep the columns inside islands or partitions.
 * Axes x: 1 417,4 · 2 545 · 3 726,5 · 4 907,9 · 5 1089,4 · 6 1259,3 · 7 1440,7 · 8 1622,2 · 9 1803,6; rows y: А 259,2 · Б 372,7 ·
 * В 446,4 · Г 557,1 · Д 718,6 (1 pt = 0,035278 m).
 */
export type FitShape = { kind: "fixture" | "room" | "desk" | "zone"; pts: Pt[]; label?: "checkout" | "reception" | "waiting" | "bakery" | "cabinet" | "display" | "fitting" | "counter" };
const r = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function grocery(): FitShape[] {
  const out: FitShape[] = [];
  // gondolas perpendicular to the facade in bays 2–3, 3–4, 4–5 (6,40 m) and 5–6 (6,00 m): two runs per bay, aisles on the column lines
  for (const [ax, w] of [[545, 181.5], [726.5, 181.4], [907.9, 181.5], [1089.4, 169.9]] as const) {
    const a = w > 175 ? [31, 59, 121, 149] : [28, 56, 113, 141];
    out.push({ kind: "fixture", pts: r(ax + a[0], 318, ax + a[1], 540) }, { kind: "fixture", pts: r(ax + a[2], 318, ax + a[3], 540) });
  }
  // wall counters (fresh, chilled) along the shear wall on row Д between axes 2 and 5
  out.push({ kind: "fixture", pts: r(560, 690, 1080, 712) });
  // checkouts in bay 1–2 by the entrance A
  for (const x of [432, 468, 504]) out.push({ kind: "desk", pts: r(x, 300, x + 16, 352), label: "checkout" });
  return out;
}

function clinic(): FitShape[] {
  const out: FitShape[] = [];
  // 8 rooms along the facade from axis 2 (the entrance zone in bay 1–2 stays open), corridor 1,8 m behind them
  for (let k = 0; k < 8; k++) out.push({ kind: "room", pts: r(560 + k * 87, 266, 560 + k * 87 + 82, 378), label: "cabinet" });
  // 6 rooms along the shear wall on row Д between axes 2 and 5
  for (let k = 0; k < 6; k++) out.push({ kind: "room", pts: r(552 + k * 88, 606, 552 + k * 88 + 84, 714), label: "cabinet" });
  out.push({ kind: "desk", pts: r(410, 300, 520, 318), label: "reception" });
  out.push({ kind: "zone", pts: r(600, 452, 1060, 545), label: "waiting" });
  return out;
}

function retail(): FitShape[] {
  const out: FitShape[] = [];
  out.push({ kind: "fixture", pts: r(1774, 318, 1794, 700) }, { kind: "fixture", pts: r(1272, 692, 1612, 712) });
  for (const x of [1298, 1478, 1652]) for (const [y0, y1] of [[392, 430], [478, 528], [588, 640]]) out.push({ kind: "fixture", pts: r(x, y0, x + 96, y1) });
  out.push({ kind: "desk", pts: r(1560, 318, 1612, 346), label: "checkout" });
  return out;
}

function showroom(): FitShape[] {
  const out: FitShape[] = [];
  for (const [x0, x1] of [[1276, 1430], [1452, 1608]]) for (const [y0, y1] of [[404, 540], [574, 704]]) out.push({ kind: "room", pts: r(x0, y0, x1, y1), label: "display" });
  out.push({ kind: "fixture", pts: r(1276, 312, 1606, 330) });
  out.push({ kind: "desk", pts: r(1652, 330, 1760, 350), label: "reception" });
  return out;
}

function health(): FitShape[] {
  const out: FitShape[] = [];
  out.push({ kind: "desk", pts: r(1650, 326, 1780, 344), label: "counter" });
  out.push({ kind: "fixture", pts: r(1774, 360, 1794, 700) }, { kind: "fixture", pts: r(1440, 692, 1760, 712) });
  out.push({ kind: "zone", pts: r(1280, 330, 1430, 520), label: "display" });
  for (const y of [560, 630]) out.push({ kind: "room", pts: r(1280, y, 1360, y + 58), label: "fitting" });
  for (const x of [1470, 1580]) out.push({ kind: "fixture", pts: r(x, 420, x + 80, 520) });
  return out;
}

export const testFits = { grocery, clinic, retail, showroom, health } as const;
export type TestFitKind = keyof typeof testFits;
/** which block a test-fit is drawn in */
export const testFitBlock: Record<TestFitKind, "A" | "B"> = { grocery: "A", clinic: "A", retail: "B", showroom: "B", health: "B" };
