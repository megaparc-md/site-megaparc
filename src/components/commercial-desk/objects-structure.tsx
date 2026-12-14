"use client";

import { useMemo } from "react";
import { StructureBars, type StructureRow } from "@/components/commercial-desk/charts";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { useFmt } from "@/components/commercial-desk/labels";
import { useObjectsText } from "@/components/commercial-desk/objects-text";
import type { DeskPortfolio, DeskProperty } from "@/components/commercial-desk/properties";

/**
 * COMMERCIAL DESK — the portfolio's area by state (OWNER «FINAL PREMIUM DESIGN — PRODUCT EXCELLENCE», 11.12.2026, session 6f): one
 * 100 % bar for the portfolio and one per property — occupied · offered now (the published AVAILABLE_NOW area) · vacant without an
 * offer (the difference; a vacancy never becomes an offer by itself — OWNER DATA 2026-10-09). Read only from the property register the
 * band of «Главная» reads (`portfolio`); a property outside the register is «нет данных», never a zero; the portfolio row only when
 * every property has its figures. Presentation only.
 */
export function structureOf(f: DeskPortfolio | null | undefined): { occupied: number; offered: number; vacant: number } | null {
  if (!f || !(f.buildingArea > 0)) return null;
  const offered = f.free.state === "offered" ? f.free.area : 0;
  const occupied = f.free.state === "fully-let" ? f.buildingArea : f.occupied;
  // rounding of the published figures (704 − 78 − 625,7) is kept as it is, never hidden: the row adds up to the property's area
  const vacant = Math.max(0, Math.round((f.buildingArea - occupied - offered) * 100) / 100);
  return { occupied, offered, vacant };
}

export function PortfolioStructure({ properties, onOpen }: { properties: DeskProperty[]; onOpen: (slug: string) => void }) {
  const s = useObjectsText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const lang = useDeskLang();
  const area = useMemo(() => new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }), [fmt.intl]);
  const m2 = (value: number) => `${area.format(value)}\u00a0${s.m2}`;
  const shapes = properties.map((item) => ({ item, v: structureOf(item.portfolio) }));
  if (!shapes.length) return null;
  const all = shapes.every((row) => row.v);
  const sum = (key: "occupied" | "offered" | "vacant") => shapes.reduce((acc, row) => acc + (row.v?.[key] ?? 0), 0);
  const total = sum("occupied") + sum("offered") + sum("vacant");
  const rows: StructureRow[] = [
    ...(all ? [{ id: "portfolio", label: s.portfolio, sublabel: s.objects(shapes.length), values: { occupied: sum("occupied"), offered: sum("offered"), vacant: sum("vacant") } }] : []),
    ...shapes.map(({ item, v }) => ({
      id: item.slug, label: item.name, sublabel: item.place[lang],
      values: v ? { occupied: v.occupied, offered: v.offered, vacant: v.vacant } : { occupied: null, offered: null, vacant: null },
      onOpen: () => onOpen(item.slug),
    })),
  ];
  const asOf = shapes.find((row) => row.item.portfolio)?.item.portfolio?.asOf ?? null;
  return (
    <section className="cd-exec-panel cd-objs-structure">
      <StructureBars
        title={s.title}
        subtitle={all && total > 0 ? s.lead(n.pct(Math.round((sum("occupied") / total) * 1000) / 10), m2(sum("offered"))) : s.leadNone}
        segments={[{ id: "occupied", label: s.occupied }, { id: "offered", label: s.offered, tone: "pos" }, { id: "vacant", label: s.vacant, tone: "rest" }]}
        rows={rows}
        format={m2} />
      {asOf ? <p className="cd-objs-structure__source">{s.source(fmt.dayNumeric(asOf))}</p> : null}
    </section>
  );
}
