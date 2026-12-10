import type { ReactNode } from "react";
import type { SegmentKey } from "@/data/moscova-9-leasing";

/**
 * MOSCOVA 9 · R4 — the page's pictograms (OWNER «MOSCOVA 9 · R4 PREMIUM VISUAL REFINEMENT», 04.12.2026 §4 «профессиональные
 * пиктограммы»). One line family with the site's utility icons: a 24 px box, a 1.6 stroke, currentColor only — never emoji, never a
 * coloured mark. A pictogram never carries meaning alone: the format's name is always written beside it, so every icon is aria-hidden.
 */

const SEGMENT: Record<SegmentKey, ReactNode> = {
  // a basket — daily grocery
  supermarket: (
    <>
      <path d="M3.5 4.5h2.1l2.1 10a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8l1.4-6.8H6.4" />
      <circle cx="9.5" cy="19" r="1.3" />
      <circle cx="16.5" cy="19" r="1.3" />
    </>
  ),
  // a shopping bag — non-food
  nonfood: (
    <>
      <path d="M5.5 8.5h13l-.9 11.2a1 1 0 0 1-1 .8H7.4a1 1 0 0 1-1-.8z" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    </>
  ),
  // a cross in a frame — medicine and diagnostics
  medical: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M12 8.2v7.6M8.2 12h7.6" />
    </>
  ),
  // a drop — health & beauty
  beauty: (
    <>
      <path d="M12 3.6c3.1 3.7 5.2 6.6 5.2 9.3a5.2 5.2 0 0 1-10.4 0c0-2.7 2.1-5.6 5.2-9.3Z" />
      <path d="M9.6 13.6a2.5 2.5 0 0 0 2.2 2.3" />
    </>
  ),
  // a capsule — pharmacy
  pharmacy: (
    <g transform="rotate(-45 12 12)">
      <rect x="3.5" y="8.6" width="17" height="6.8" rx="3.4" />
      <path d="M12 8.6v6.8" />
    </g>
  ),
  // a sofa — furniture & home showroom
  showroom: (
    <>
      <path d="M5 10.5V8.8A1.8 1.8 0 0 1 6.8 7h10.4A1.8 1.8 0 0 1 19 8.8v1.7" />
      <path d="M3.5 12a1.5 1.5 0 0 1 3 0v2.2h11V12a1.5 1.5 0 0 1 3 0v4.8h-17z" />
      <path d="M5.5 16.8v2M18.5 16.8v2" />
    </>
  ),
  // a screen — electronics & appliances
  electronics: (
    <>
      <rect x="3.5" y="5" width="17" height="11" rx="1" />
      <path d="M9 19.5h6M12 16v3.5" />
    </>
  ),
  // a tag — brands & manufacturers
  brand: (
    <>
      <path d="M3.8 12V4.8a1 1 0 0 1 1-1H12l8.2 8.2a1 1 0 0 1 0 1.4l-6.8 6.8a1 1 0 0 1-1.4 0z" />
      <circle cx="8.3" cy="8.3" r="1.3" />
    </>
  ),
  // a loaf — food retail & bakery
  food: (
    <>
      <path d="M6.2 11.2A3.6 3.6 0 0 1 7.4 4.5h9.2a3.6 3.6 0 0 1 1.2 6.7v7.8a1 1 0 0 1-1 1H7.2a1 1 0 0 1-1-1z" />
      <path d="M10 8.5l1.2 2.2M13.4 8.5l1.2 2.2" />
    </>
  ),
  // a cup — fast casual / HoReCa
  horeca: (
    <>
      <path d="M4.5 8.5h11v4.8a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M15.5 10h1.6a2.4 2.4 0 0 1 0 4.8h-1.8M8 3.8v2M11.5 3.8v2" />
    </>
  ),
  // a parcel — service & pickup
  service: (
    <>
      <path d="M4 7.6 12 3.6l8 4v8.8l-8 4-8-4z" />
      <path d="M4 7.6l8 4 8-4M12 11.6v8.8" />
    </>
  ),
  // four rooms — mixed-use operators
  mixed: (
    <>
      <rect x="4" y="4" width="7" height="7" />
      <rect x="13" y="4" width="7" height="7" />
      <rect x="4" y="13" width="7" height="7" />
      <rect x="13" y="13" width="7" height="7" />
    </>
  ),
};

const UI = {
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  down: <path d="M12 5v14m-6-6 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.4 15.4 4.6 4.6" />
    </>
  ),
  plan: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" />
      <path d="M3.5 12h7V3.5M10.5 12v8.5M10.5 15.5h10" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  phone: <path d="M6.6 3.5h2.3c.5 0 .9.3 1 .8l.8 3.3c.1.4 0 .8-.3 1.1L9 10.1a12.6 12.6 0 0 0 4.9 4.9l1.4-1.4c.3-.3.7-.4 1.1-.3l3.3.8c.5.1.8.5.8 1v2.3c0 1.2-1 2.1-2.2 2A16.5 16.5 0 0 1 4.6 5.7c-.1-1.2.8-2.2 2-2.2Z" />,
  chat: <path d="M4.5 5.5h15a1 1 0 0 1 1 1v9.2a1 1 0 0 1-1 1H10l-4.2 3.3v-3.3H4.5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z" />,
  share: (
    <>
      <circle cx="6" cy="12" r="2.3" />
      <circle cx="17" cy="6" r="2.3" />
      <circle cx="17" cy="18" r="2.3" />
      <path d="m8.1 10.9 6.8-3.8M8.1 13.1l6.8 3.8" />
    </>
  ),
  pin: (
    <>
      <path d="M12 20.8s-6.4-6-6.4-10.8a6.4 6.4 0 0 1 12.8 0c0 4.8-6.4 10.8-6.4 10.8Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </>
  ),
  download: <path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M4.5 19.5h15" />,
  up: <path d="M7 17 17 7M9 7h8v8" />,
  calc: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8 7.5h8M8.5 12h1M11.5 12h1M14.5 12h1M8.5 15.5h1M11.5 15.5h1M14.5 15.5h1" />
    </>
  ),
} satisfies Record<string, ReactNode>;
export type M9UiIconName = keyof typeof UI;

function Svg({ children, size, className }: { children: ReactNode; size: number; className: string }) {
  return (
    <svg className={`m9-ico ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function M9SegmentIcon({ k, size = 22, className = "" }: { k: SegmentKey; size?: number; className?: string }) {
  return <Svg size={size} className={className}>{SEGMENT[k]}</Svg>;
}

export function M9Icon({ name, size = 16, className = "" }: { name: M9UiIconName; size?: number; className?: string }) {
  return <Svg size={size} className={className}>{UI[name]}</Svg>;
}

/**
 * The floor in one line: the boulevard frontage drawn to scale (Block A ≈ 30,9 m · Block B ≈ 19,0 m from m9Spaces), the chosen part
 * filled. Decorative — the configuration's name and area are written beside it.
 */
export function M9FloorGlyph({ a, b, on }: { a: number; b: number; on: "a" | "b" | "floor" }) {
  const W = 120;
  const gap = 2;
  const wa = ((W - gap) * a) / (a + b);
  return (
    <svg className="m9-glyph" viewBox={`0 0 ${W} 22`} width={W} height={22} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <rect className={`m9-glyph__a${on === "a" || on === "floor" ? " is-on" : ""}`} x="0.5" y="0.5" width={wa - 1} height="15" />
      <rect className={`m9-glyph__b${on === "b" || on === "floor" ? " is-on" : ""}`} x={wa + gap + 0.5} y="0.5" width={W - wa - gap - 1} height="15" />
      <path className="m9-glyph__road" d={`M0 20.5H${W}`} />
    </svg>
  );
}

/**
 * The share of the sales floor drawn as a floor plate: 10 bays × 4 rows, filled from the boulevard side (the bottom row) — the hall
 * runs along the boulevard and the working rooms sit behind it. One cell = 2,5 % of the area; the exact figure is written beside it.
 */
export function M9ShareGrid({ share, tone }: { share: number; tone: "a" | "b" | "floor" }) {
  const cols = 10;
  const rows = 4;
  const filled = Math.round(Math.max(0, Math.min(1, share)) * cols * rows);
  const cell = 10;
  const g = 3;
  const cells: ReactNode[] = [];
  for (let i = 0; i < cols * rows; i += 1) {
    const r = rows - 1 - Math.floor(i / cols);
    const c = i % cols;
    cells.push(<rect key={i} className={i < filled ? "is-on" : undefined} x={c * (cell + g) + 0.5} y={r * (cell + g) + 0.5} width={cell} height={cell} />);
  }
  const w = cols * (cell + g) - g + 1;
  const h = rows * (cell + g) - g + 1;
  return (
    <svg className={`m9-plate is-${tone}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {cells}
    </svg>
  );
}
