"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/commercial-desk/icons";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { useKitText } from "@/components/commercial-desk/kit-text";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { DataStatusLabel, normalizeStatus, statusWords, useKitNumbers, type DataStatusView } from "@/components/commercial-desk/cards-v2";

/**
 * COMMERCIAL DESK — the kit's charts (OWNER R2, 10.12.2026; docs/DESK_DESIGN_SYSTEM.md §7). Every chart reads on an ABSOLUTE scale that
 * starts at zero and ends at a round number above the data, with its unit on the axis — a bar of 10 % never fills the track. Presentation
 * only: a chart never fetches, never words a status of its own and never invents a value — `null` is «нет данных», never a zero.
 *
 * Colour (brand book, achromatic by design): the main series Dark Grey #4D3F46, the comparison (the previous period) a mid grey #8C8C8C
 * (ΔE 25.6 apart, both ≥ 3 : 1 on white — checked with the dataviz validator); red only marks what needs attention, always with an icon
 * and a word. Hence at most TWO series on one plot — several categories over time are small multiples on one shared `max`.
 * Every chart has its table view, a tooltip on hover and on keyboard focus, and its marks are buttons when `onOpen` is given.
 */

/* ================================ the scale ================================ */

/** a round top and its ticks: 0 · step · … · top (≥ max); `integer` keeps the step whole (counts) */
export function niceScale(max: number, { ticks = 4, integer = false }: { ticks?: number; integer?: boolean } = {}): { top: number; ticks: number[] } {
  if (!(max > 0) || !Number.isFinite(max)) return { top: 1, ticks: [0] };
  const raw = max / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  let step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  if (integer) step = Math.max(1, Math.ceil(step));
  const top = Math.ceil(max / step - 1e-9) * step;
  const list: number[] = [];
  for (let value = 0; value <= top + step / 1000; value += step) list.push(Math.round(value * 1e6) / 1e6);
  return { top, ticks: list };
}

/* ================================ the frame ================================ */

/**
 * ChartFrame — the head every chart shares: the title, a quiet subtitle, the data status with its date, a place for the section's own
 * control and the chart / table switch. A status that carries no value (no_data · off) replaces the plot with its words.
 */
export function ChartFrame({ title, subtitle, status, stamp, action, legend, table, children, className }: {
  title: string; subtitle?: ReactNode; status?: DataStatusView | null; stamp?: (ms: number) => string; action?: ReactNode;
  legend?: ReactNode; table?: ReactNode; children: ReactNode; className?: string;
}) {
  const w = useKitR2Text().chart;
  const k = useKitText();
  const n = useKitNumbers();
  const [asTable, setAsTable] = useState(false);
  const s = status ? normalizeStatus(status) : null;
  const absent = s !== null && (s.status === "no_data" || s.status === "off");
  const words = absent ? statusWords(k, s, stamp ?? n.stamp) : null;
  const headId = useId();
  return (
    <section className={`cd-chart${className ? ` ${className}` : ""}`} aria-labelledby={headId}>
      <header className="cd-chart__head">
        <div className="cd-chart__titles">
          <h3 className="cd-chart__title" id={headId}>{title}</h3>
          {subtitle ? <p className="cd-chart__sub">{subtitle}</p> : null}
        </div>
        <div className="cd-chart__tools">
          {status ? <DataStatusLabel status={status} stamp={stamp} compact /> : null}
          {action}
          {table && !absent ? (
            <button type="button" className="cd-chart__switch" aria-pressed={asTable} onClick={() => setAsTable(!asTable)} title={asTable ? w.showChart : w.showTable}>
              <Icon name={asTable ? "chart" : "checklist"} size={16} />
              <span>{asTable ? w.chart : w.table}</span>
            </button>
          ) : null}
        </div>
      </header>
      {absent && words ? (
        <p className="cd-chart__absent"><Icon name={words.icon} size={18} /><span>{words.word}</span>{words.detail ? <span className="cd-chart__absent-detail">{words.detail}</span> : null}</p>
      ) : asTable && table ? (
        <div className="cd-chart__table cd-scroll">{table}</div>
      ) : (
        <>
          {legend ? <div className="cd-chart__legend">{legend}</div> : null}
          {children}
        </>
      )}
    </section>
  );
}

function LegendItem({ role, label, kind = "line" }: { role: "main" | "compare" | "plan" | "committed"; label: string; kind?: "line" | "box" | "mark" }) {
  return <span className="cd-chart__key"><i className={`cd-chart__swatch is-${role} is-${kind}`} aria-hidden="true" />{label}</span>;
}

/** the width of an element, followed as it changes (0 before the first measure) */
function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0);
      setWidth((prev) => (prev === next ? prev : next));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/* ================================ 1 · a series over time ================================ */

export type TimePoint = { t: number; value: number | null };
export type TimeSeries = { id: string; label: string; points: TimePoint[]; role?: "main" | "compare" };

/**
 * TimeSeriesChart — dynamics by day, week or month: one main series, optionally the previous period aligned by bucket index. A line
 * (columns for counts that are better read one by one). The crosshair snaps to the nearest bucket; the tooltip lists both series and
 * the change; every bucket is a button when `onOpen` is given (arrows move between buckets).
 * @example <TimeSeriesChart title="Обращения по неделям" bucket="week" series={[{ id: "now", label: "12 недель", points }, { id: "prev", label: "Прошлые 12 недель", points: prev, role: "compare" }]} format={(v) => n.number(v)} unit="обращения" onOpen={(p) => linkTo(…)} />
 */
export function TimeSeriesChart({ title, subtitle, series, bucket, kind = "line", format, unit, status, stamp, onOpen, height = 240, max, action }: {
  title: string; subtitle?: ReactNode; series: TimeSeries[]; bucket: "day" | "week" | "month"; kind?: "line" | "columns";
  format: (value: number) => string; unit?: string; status?: DataStatusView | null; stamp?: (ms: number) => string;
  onOpen?: (point: { t: number; seriesId: string; value: number | null }) => void; height?: number; max?: number; action?: ReactNode;
}) {
  const w = useKitR2Text().chart;
  const intl = useDeskText().intl;
  const main = series.find((item) => item.role !== "compare") ?? series[0];
  const compare = series.find((item) => item.role === "compare" && item !== main) ?? null;
  const points = main?.points ?? [];
  const count = points.length;
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(Math.max(0, count - 1));
  const hitRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const integer = useMemo(() => [main, compare].every((item) => !item || item.points.every((p) => p.value === null || Number.isInteger(p.value))), [main, compare]);
  const dataMax = useMemo(() => Math.max(0, ...[main, compare].flatMap((item) => (item ? item.points.map((p) => p.value ?? 0) : []))), [main, compare]);
  const scale = useMemo(() => niceScale(Math.max(dataMax, max ?? 0), { integer }), [dataMax, max, integer]);

  const dateLabel = useMemo(() => {
    const day = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", day: "2-digit", month: "2-digit" });
    const full = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", day: "2-digit", month: "2-digit", year: "numeric" });
    const month = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", month: "short", year: "numeric" });
    return {
      axis: (t: number) => (bucket === "month" ? month.format(new Date(t)) : day.format(new Date(t))),
      tip: (t: number) => (bucket === "month" ? month.format(new Date(t)) : bucket === "week" ? w.week(full.format(new Date(t))) : full.format(new Date(t))),
    };
  }, [intl, bucket, w]);

  // geometry
  const tickLabels = scale.ticks.map((tick) => format(tick));
  const padL = Math.min(96, 12 + Math.max(...tickLabels.map((label) => label.length)) * 7.2);
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = Math.max(0, width - padL - padR);
  const plotH = Math.max(40, height - padT - padB);
  const band = count ? plotW / count : 0;
  const xAt = (i: number) => padL + band * i + band / 2;
  const yAt = (value: number) => padT + plotH - (value / scale.top) * plotH;
  const every = Math.max(1, Math.ceil((count * 54) / Math.max(1, plotW)));

  const linePath = (item: TimeSeries) => {
    let d = "";
    let pen = false;
    item.points.forEach((p, i) => {
      if (i >= count) return;
      if (p.value === null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${xAt(i).toFixed(1)},${yAt(p.value).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const areaPath = (item: TimeSeries) => {
    // the wash under the main line, per run of known values
    const runs: string[] = [];
    let run: { x: number; y: number }[] = [];
    const flush = () => {
      if (run.length > 1) runs.push(`M${run[0].x.toFixed(1)},${(padT + plotH).toFixed(1)}${run.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("")}L${run[run.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)}Z`);
      run = [];
    };
    item.points.forEach((p, i) => {
      if (i >= count) return;
      if (p.value === null) flush();
      else run.push({ x: xAt(i), y: yAt(p.value) });
    });
    flush();
    return runs.join("");
  };

  const valueText = (value: number | null) => (value === null ? w.noValue : format(value));
  const describe = (i: number) => {
    const now = points[i]?.value ?? null;
    const before = compare?.points[i]?.value ?? null;
    const parts = [dateLabel.tip(points[i].t), `${main.label}: ${valueText(now)}`];
    if (compare) parts.push(`${compare.label}: ${valueText(before)}`);
    return parts.join(" · ");
  };
  const lastIndex = (() => { for (let i = count - 1; i >= 0; i--) if (points[i].value !== null) return i; return -1; })();

  const move = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = event.key === "ArrowRight" ? Math.min(count - 1, i + 1) : event.key === "ArrowLeft" ? Math.max(0, i - 1) : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setFocusIndex(next);
    setActive(next);
    hitRefs.current[next]?.focus();
  };

  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{w.period}</th><th scope="col" className="is-num">{main?.label}</th>{compare ? <><th scope="col" className="is-num">{compare.label}</th><th scope="col" className="is-num">{w.change}</th></> : null}</tr></thead>
      <tbody>
        {points.map((p, i) => {
          const before = compare?.points[i]?.value ?? null;
          const diff = p.value !== null && before !== null ? p.value - before : null;
          return (
            <tr key={p.t}>
              <th scope="row">{dateLabel.tip(p.t)}</th>
              <td className="is-num">{valueText(p.value)}</td>
              {compare ? <><td className="is-num">{valueText(before)}</td><td className="is-num">{diff === null ? "—" : `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${format(Math.abs(diff))}`}</td></> : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const legend = compare ? <><LegendItem role="main" label={main.label} kind={kind === "columns" ? "box" : "line"} /><LegendItem role="compare" label={compare.label} kind={kind === "columns" ? "box" : "line"} /></> : null;
  const tip = active !== null && points[active] ? active : null;
  const tipLeft = tip !== null ? xAt(tip) : 0;

  return (
    <ChartFrame title={title} subtitle={subtitle ?? (unit ? w.scale(`${format(scale.top)}`) : undefined)} status={status} stamp={stamp} action={action} legend={legend} table={table}>
      <div className="cd-ts" ref={boxRef} style={{ height }}>
        {width > 0 && count > 0 && main ? (
          <>
            <svg className="cd-ts__svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}. ${w.scale(format(scale.top))}`}>
              {scale.ticks.map((tick, i) => (
                <g key={tick}>
                  <line className={`cd-ts__grid${tick === 0 ? " is-base" : ""}`} x1={padL} x2={width - padR} y1={yAt(tick)} y2={yAt(tick)} />
                  <text className="cd-ts__tick" x={padL - 8} y={yAt(tick)} dy="0.32em" textAnchor="end">{tickLabels[i]}</text>
                </g>
              ))}
              {points.map((p, i) => (i % every === 0 || i === count - 1 ? (
                <text key={p.t} className="cd-ts__tick is-x" x={xAt(i)} y={height - 8} textAnchor={i === 0 && band < 40 ? "start" : i === count - 1 && band < 40 ? "end" : "middle"}>{dateLabel.axis(p.t)}</text>
              ) : null))}
              {kind === "columns" ? (
                points.map((p, i) => {
                  const pair = Boolean(compare);
                  const barW = Math.max(2, Math.min(pair ? 16 : 24, band * (pair ? 0.34 : 0.6)));
                  const before = compare?.points[i]?.value ?? null;
                  const bar = (value: number | null, x: number, role: string) => {
                    if (value === null || value <= 0) return null;
                    const top = yAt(value);
                    const h = padT + plotH - top;
                    const r = Math.min(4, h, barW / 2);
                    return <path key={role} className={`cd-ts__bar is-${role}${tip === i ? " is-active" : ""}`} d={`M${x},${padT + plotH}V${top + r}Q${x},${top} ${x + r},${top}H${x + barW - r}Q${x + barW},${top} ${x + barW},${top + r}V${padT + plotH}Z`} />;
                  };
                  return (
                    <g key={p.t}>
                      {pair ? bar(before, xAt(i) - barW - 1, "compare") : null}
                      {bar(p.value, pair ? xAt(i) + 1 : xAt(i) - barW / 2, "main")}
                    </g>
                  );
                })
              ) : (
                <>
                  {compare ? <path className="cd-ts__line is-compare" d={linePath(compare)} /> : null}
                  <path className="cd-ts__area" d={areaPath(main)} />
                  <path className="cd-ts__line is-main" d={linePath(main)} />
                  {tip !== null && points[tip].value !== null ? <circle className="cd-ts__dot is-main" cx={xAt(tip)} cy={yAt(points[tip].value as number)} r={4.5} /> : null}
                  {tip !== null && compare && compare.points[tip]?.value != null ? <circle className="cd-ts__dot is-compare" cx={xAt(tip)} cy={yAt(compare.points[tip].value as number)} r={4.5} /> : null}
                  {lastIndex >= 0 && tip === null ? <circle className="cd-ts__dot is-main" cx={xAt(lastIndex)} cy={yAt(points[lastIndex].value as number)} r={4.5} /> : null}
                </>
              )}
              {lastIndex >= 0 && tip === null ? (
                <text className="cd-ts__end" x={xAt(lastIndex)} y={yAt(points[lastIndex].value as number) - 12} textAnchor={lastIndex > count * 0.8 ? "end" : "middle"}>{format(points[lastIndex].value as number)}</text>
              ) : null}
              {tip !== null ? <line className="cd-ts__cross" x1={xAt(tip)} x2={xAt(tip)} y1={padT} y2={padT + plotH} /> : null}
            </svg>
            <div className="cd-ts__hits" style={{ left: padL, top: padT, width: plotW, height: plotH, gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }} onMouseLeave={() => setActive(null)}>
              {points.map((p, i) => (
                <button
                  key={p.t}
                  type="button"
                  ref={(el) => { hitRefs.current[i] = el; }}
                  className={`cd-ts__hit${onOpen ? "" : " is-static"}`}
                  tabIndex={i === Math.min(focusIndex, count - 1) ? 0 : -1}
                  aria-label={describe(i)}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => { setActive(i); setFocusIndex(i); }}
                  onBlur={() => setActive(null)}
                  onKeyDown={(event) => move(event, i)}
                  onClick={onOpen ? () => onOpen({ t: p.t, seriesId: main.id, value: p.value }) : undefined}
                />
              ))}
            </div>
            {tip !== null ? (
              <div className={`cd-ts__tip${tipLeft > width * 0.6 ? " is-left" : ""}`} style={{ left: tipLeft }} aria-hidden="true">
                <span className="cd-ts__tipdate">{dateLabel.tip(points[tip].t)}</span>
                <span className="cd-ts__tiprow"><i className="cd-chart__swatch is-main is-line" /><b>{valueText(points[tip].value)}</b><span>{main.label}</span></span>
                {compare ? (
                  <>
                    <span className="cd-ts__tiprow"><i className="cd-chart__swatch is-compare is-line" /><b>{valueText(compare.points[tip]?.value ?? null)}</b><span>{compare.label}</span></span>
                    {points[tip].value !== null && compare.points[tip]?.value != null ? (() => {
                      const diff = (points[tip].value as number) - (compare.points[tip].value as number);
                      return <span className="cd-ts__tipdiff">{w.change}: {diff > 0 ? "+" : diff < 0 ? "−" : ""}{format(Math.abs(diff))}</span>;
                    })() : null}
                  </>
                ) : null}
                {onOpen ? <span className="cd-ts__tiphint">{w.open}</span> : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </ChartFrame>
  );
}

/* ================================ 2 · bars by category ================================ */

/** `previous` — the same figure in the previous period: a grey mark on the track, «было N» under the value (period comparison) */
export type BarRow = { id: string; label: string; sublabel?: string; value: number | null; previous?: number | null; status?: DataStatusView | null; tone?: "attention"; onOpen?: () => void };

/** the axis row of a bar chart: the ticks of the scale over the track column */
function BarAxis({ ticks, top, format, caption }: { ticks: number[]; top: number; format: (value: number) => string; caption?: string }) {
  return (
    <div className="cd-bars__axis" aria-hidden="true">
      <span className="cd-bars__axiscap">{caption}</span>
      <span className="cd-bars__ticks">
        {ticks.map((tick) => <span key={tick} className="cd-bars__tick" style={{ left: `${(tick / top) * 100}%` }}>{format(tick)}</span>)}
      </span>
      <span />
    </div>
  );
}

/**
 * BarList — categories on one absolute scale: employees, sources, reasons, stages. `kind="share"` reads per cent on 0–100 % exactly;
 * other kinds run from 0 to a round top above the largest row (or `max`, to share a scale between charts). A row is a button with
 * `onOpen`; a row without data says so and draws no bar.
 * @example <BarList title="Обращения по источникам" rows={rows} format={(v) => n.number(v)} onOpen={(row) => linkTo(…)} />
 */
export function BarList({ title, subtitle, rows, kind = "count", format, max, sort = "value", onOpen, status, stamp, action, caption }: {
  title: string; subtitle?: ReactNode; rows: BarRow[]; kind?: "count" | "money" | "share"; format: (value: number) => string; max?: number;
  sort?: "value" | "given"; onOpen?: (row: BarRow) => void; status?: DataStatusView | null; stamp?: (ms: number) => string; action?: ReactNode; caption?: string;
}) {
  const w = useKitR2Text().chart;
  const list = useMemo(() => (sort === "value" ? [...rows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1)) : rows), [rows, sort]);
  const scale = useMemo(() => {
    if (kind === "share") return { top: 100, ticks: [0, 25, 50, 75, 100] };
    const integer = rows.every((row) => row.value === null || Number.isInteger(row.value));
    return niceScale(Math.max(0, max ?? 0, ...rows.map((row) => Math.max(row.value ?? 0, row.previous ?? 0))), { integer });
  }, [rows, kind, max]);
  const hasPrevious = rows.some((row) => typeof row.previous === "number");
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{hasPrevious ? w.current : w.value}</th>{hasPrevious ? <th scope="col" className="is-num">{w.compare}</th> : null}</tr></thead>
      <tbody>{list.map((row) => <tr key={row.id}><th scope="row">{row.label}{row.sublabel ? ` · ${row.sublabel}` : ""}</th><td className="is-num">{row.value === null ? w.noValue : format(row.value)}</td>{hasPrevious ? <td className="is-num">{typeof row.previous === "number" ? format(row.previous) : w.noValue}</td> : null}</tr>)}</tbody>
    </table>
  );
  const legend = hasPrevious ? <><LegendItem role="main" kind="box" label={w.current} /><LegendItem role="compare" kind="mark" label={w.compare} /></> : undefined;
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table} legend={legend}>
      <div className={`cd-bars is-${kind}`}>
        <BarAxis ticks={scale.ticks} top={scale.top} format={format} caption={caption} />
        <ul className="cd-bars__list">
          {list.map((row) => {
            const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
            const pct = row.value === null ? 0 : Math.max(0, Math.min(100, (row.value / scale.top) * 100));
            const body = (
              <>
                <span className="cd-bars__label"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}</span>
                <span className="cd-bars__track">{scale.ticks.slice(1).map((tick) => <i key={tick} className="cd-bars__grid" style={{ left: `${(tick / scale.top) * 100}%` }} />)}{row.value !== null && row.value > 0 ? <span className={`cd-bars__bar${row.tone ? ` is-${row.tone}` : ""}`} style={{ width: `${pct}%` }} /> : null}{typeof row.previous === "number" ? <span className="cd-bars__prev" style={{ left: `${Math.max(0, Math.min(100, (row.previous / scale.top) * 100))}%` }} aria-hidden="true" /> : null}</span>
                <span className={`cd-bars__value${row.value === null ? " is-none" : ""}`}>{row.tone === "attention" ? <Icon name="alert" size={14} /> : null}{row.value === null ? w.noValue : format(row.value)}{typeof row.previous === "number" ? <span className="cd-bars__was">{w.was(format(row.previous))}</span> : null}{row.status ? <DataStatusLabel status={row.status} compact /> : null}{open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}</span>
              </>
            );
            return <li key={row.id}>{open ? <button type="button" className="cd-bars__row is-open" onClick={open}>{body}</button> : <div className="cd-bars__row">{body}</div>}</li>;
          })}
        </ul>
      </div>
    </ChartFrame>
  );
}

/* ================================ 3 · the funnel ================================ */

export type FunnelStage = { id: string; label: string; value: number | null; onOpen?: () => void };

/**
 * FunnelChart — the stages on one scale from the first stage; between two stages the step «→ 42 %» (from the previous stage), beside each
 * stage its share of the first. A stage without data breaks the steps around it (never a zero). Each stage is a button with `onOpen`.
 * The steps and the shares are a conversion: they show only for a cumulative funnel. `steps={false}` (stages that are separate figures, each
 * counted on its own) — or any stage above the one before it or above the first — leaves the stages on one scale with their values, never
 * «→ 157 %» (pass7 r2, «Главная»).
 */
export function FunnelChart({ title, subtitle, stages, format, status, stamp, onOpen, action, steps = true }: {
  title: string; subtitle?: ReactNode; stages: FunnelStage[]; format: (value: number) => string; status?: DataStatusView | null;
  stamp?: (ms: number) => string; onOpen?: (stage: FunnelStage) => void; action?: ReactNode; steps?: boolean;
}) {
  const w = useKitR2Text().chart;
  const n = useKitNumbers();
  const first = stages[0]?.value ?? null;
  const top = useMemo(() => Math.max(1, ...stages.map((stage) => stage.value ?? 0)), [stages]);
  const pctOf = (part: number | null, whole: number | null) => (part === null || whole === null || whole <= 0 ? null : (part / whole) * 100);
  // a conversion exists only when no stage holds more than the one before it and than the first
  const conversion = steps && stages.every((stage, i) => !i || stage.value === null
    || ((stages[i - 1].value === null || stage.value <= (stages[i - 1].value as number)) && (first === null || stage.value <= first)));
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{w.stage}</th><th scope="col" className="is-num">{w.count}</th>{conversion ? <><th scope="col" className="is-num">{w.stepLabel}</th><th scope="col" className="is-num">{w.ofFirstShort}</th></> : null}</tr></thead>
      <tbody>{stages.map((stage, i) => {
        const step = i ? pctOf(stage.value, stages[i - 1].value) : null;
        const share = pctOf(stage.value, first);
        return <tr key={stage.id}><th scope="row">{stage.label}</th><td className="is-num">{stage.value === null ? w.noValue : format(stage.value)}</td>{conversion ? <><td className="is-num">{step === null ? "—" : n.pct(step)}</td><td className="is-num">{share === null ? "—" : n.pct(share)}</td></> : null}</tr>;
      })}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table}>
      <ol className="cd-funnel">
        {stages.map((stage, i) => {
          const open = stage.onOpen ?? (onOpen ? () => onOpen(stage) : undefined);
          const step = i ? pctOf(stage.value, stages[i - 1].value) : null;
          const share = pctOf(stage.value, first);
          const body = (
            <>
              <span className="cd-funnel__label"><span className="cd-funnel__no">{i + 1}</span><span className="cd-funnel__name">{stage.label}</span></span>
              <span className="cd-funnel__track">{stage.value !== null && stage.value > 0 ? <span className="cd-funnel__bar" style={{ width: `${Math.max(0.5, (stage.value / top) * 100)}%` }} /> : null}</span>
              <span className="cd-funnel__value"><b>{stage.value === null ? w.noValue : format(stage.value)}</b>{conversion && share !== null && i ? <span>{w.ofFirst(n.pct(share))}</span> : null}{open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}</span>
            </>
          );
          return (
            <li key={stage.id} className="cd-funnel__stage">
              {conversion && i ? <span className="cd-funnel__step" title={w.stepLabel}>{step === null ? "—" : w.step(n.pct(step))}<span className="cd-visually-hidden"> {w.stepLabel}</span></span> : null}
              {open ? <button type="button" className="cd-funnel__row is-open" onClick={open}>{body}</button> : <div className="cd-funnel__row">{body}</div>}
            </li>
          );
        })}
      </ol>
    </ChartFrame>
  );
}

/* ================================ 4 · plan · actual · commitments ================================ */

export type CompareRow = { id: string; label: string; sublabel?: string; plan: number | null; fact: number | null; committed: number | null; status?: DataStatusView | null; onOpen?: () => void };

/**
 * CompareBars — budgets or channels on ONE money scale in ONE currency (minor units): the actual as a solid bar, the open commitments
 * hatched after it, the plan as a mark with its value. Above the plan: the attention mark and the words «выше плана», never a red field.
 * A currency never mixes on one scale — one chart per currency.
 * @example <CompareBars title="Бюджеты · декабрь" currency="MDL" rows={rows} onOpen={(row) => linkTo(…)} />
 */
export function CompareBars({ title, subtitle, currency, rows, status, stamp, onOpen, action }: {
  title: string; subtitle?: ReactNode; currency: string; rows: CompareRow[]; status?: DataStatusView | null; stamp?: (ms: number) => string;
  onOpen?: (row: CompareRow) => void; action?: ReactNode;
}) {
  const w = useKitR2Text().chart;
  const n = useKitNumbers();
  const scale = useMemo(() => niceScale(Math.max(0, ...rows.flatMap((row) => [row.plan ?? 0, (row.fact ?? 0) + (row.committed ?? 0)]))), [rows]);
  const money = (minor: number) => n.money(minor, currency);
  const axis = (minor: number) => n.number(Math.round(minor / 100));
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{w.plan}</th><th scope="col" className="is-num">{w.fact}</th><th scope="col" className="is-num">{w.committed}</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}><th scope="row">{row.label}</th><td className="is-num">{row.plan === null ? w.noPlan : money(row.plan)}</td><td className="is-num">{row.fact === null ? w.noValue : money(row.fact)}</td><td className="is-num">{row.committed === null ? "—" : money(row.committed)}</td></tr>)}</tbody>
    </table>
  );
  const pct = (minor: number) => `${Math.max(0, Math.min(100, (minor / scale.top) * 100))}%`;
  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      status={status}
      stamp={stamp}
      action={action}
      table={table}
      legend={<><LegendItem role="main" label={w.fact} kind="box" /><LegendItem role="committed" label={w.committed} kind="box" /><LegendItem role="plan" label={w.plan} /></>}
    >
      <div className="cd-bars is-money">
        <BarAxis ticks={scale.ticks} top={scale.top} format={axis} caption={currency} />
        <ul className="cd-bars__list">
          {rows.map((row) => {
            const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
            const used = (row.fact ?? 0) + (row.committed ?? 0);
            const over = row.plan !== null && row.plan > 0 && used > row.plan;
            const body = (
              <>
                <span className="cd-bars__label"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}</span>
                <span className="cd-bars__track">
                  {scale.ticks.slice(1).map((tick) => <i key={tick} className="cd-bars__grid" style={{ left: pct(tick) }} />)}
                  {row.fact !== null && row.fact > 0 ? <span className="cd-bars__bar" style={{ width: pct(row.fact) }} /> : null}
                  {row.committed ? <span className="cd-bars__bar is-committed" style={{ left: pct(row.fact ?? 0), width: pct(row.committed) }} /> : null}
                  {row.plan !== null && row.plan > 0 ? <span className="cd-bars__plan" style={{ left: pct(row.plan) }} title={`${w.plan}: ${money(row.plan)}`} /> : null}
                </span>
                <span className={`cd-bars__value${row.fact === null ? " is-none" : ""}`}>
                  {over ? <Icon name="alert" size={14} /> : null}
                  <span>{row.fact === null ? w.noValue : row.plan !== null ? w.factOfPlan(money(row.fact), money(row.plan)) : money(row.fact)}</span>
                  {over ? <span className="cd-bars__over">{w.over}</span> : null}
                  {row.status ? <DataStatusLabel status={row.status} compact /> : null}
                  {open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}
                </span>
              </>
            );
            return <li key={row.id}>{open ? <button type="button" className="cd-bars__row is-open" onClick={open}>{body}</button> : <div className="cd-bars__row">{body}</div>}</li>;
          })}
        </ul>
      </div>
    </ChartFrame>
  );
}
