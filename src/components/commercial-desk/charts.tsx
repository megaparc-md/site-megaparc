"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/commercial-desk/icons";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { useKitText } from "@/components/commercial-desk/kit-text";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { DataStatusLabel, normalizeStatus, statusWords, useKitNumbers, type DataStatusView } from "@/components/commercial-desk/cards-v2";
import { useChartsText } from "@/components/commercial-desk/charts-text";
import "@/components/commercial-desk/charts-forms.css";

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
export function TimeSeriesChart({ title, subtitle, series, bucket, kind = "line", format, unit, status, stamp, onOpen, height = 240, max, action, nullWord }: {
  title: string; subtitle?: ReactNode; series: TimeSeries[]; bucket: "day" | "week" | "month"; kind?: "line" | "columns";
  /** how an empty point reads (a share with no events that day: «нет событий», never 0 %) — «нет данных» by default */
  nullWord?: string;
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
  // a label every N buckets, N from the longest label actually drawn (≈ 6,6 px a character at 12 px + a gap) — month labels («нояб. 2026 г.»)
  // are wider than day ones; counted back from the latest bucket, so the newest date always shows and no two labels touch
  const labelW = Math.max(40, ...points.map((p) => dateLabel.axis(p.t).length * 6.6 + 14));
  const every = Math.max(1, Math.ceil((count * labelW) / Math.max(1, plotW)));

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

  const valueText = (value: number | null) => (value === null ? nullWord ?? w.noValue : format(value));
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
              {points.map((p, i) => ((count - 1 - i) % every === 0 ? (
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
/** `tone`: «attention» — a flagged row (red bar + alert icon, never alone); «self» — the subject among its peers (MEGAPARC among the market:
 *  a #222 bar and a bold name, the others in graphite) — never red, red would read as «плохо» (RM audit 11.12) */
export type BarRow = { id: string; label: string; sublabel?: string; value: number | null; previous?: number | null; status?: DataStatusView | null; tone?: "attention" | "self"; onOpen?: () => void };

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
            return <li key={row.id} className={row.tone === "self" ? "is-self" : undefined}>{open ? <button type="button" className="cd-bars__row is-open" onClick={open}>{body}</button> : <div className="cd-bars__row">{body}</div>}</li>;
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
export function FunnelChart({ title, subtitle, stages, format, status, stamp, onOpen, action, steps = true, after }: {
  title: string; subtitle?: ReactNode; stages: FunnelStage[]; format: (value: number) => string; status?: DataStatusView | null;
  stamp?: (ms: number) => string; onOpen?: (stage: FunnelStage) => void; action?: ReactNode; steps?: boolean;
  /** a line under the stages inside the frame (e.g. a figure that is «now», not an event of the period) */
  after?: ReactNode;
}) {
  const w = useKitR2Text().chart;
  const n = useKitNumbers();
  const first = stages[0]?.value ?? null;
  const top = useMemo(() => Math.max(1, ...stages.map((stage) => stage.value ?? 0)), [stages]);
  // PRODUCT EXCELLENCE (6f, 11.12): a range of 100× and more («4 860 → 3») left the small stages invisible on a linear scale — the bars then
  // follow a logarithmic scale and the frame says so in words; the figures beside the bars are always the real counts
  const low = Math.min(...stages.map((stage) => (stage.value && stage.value > 0 ? stage.value : Infinity)));
  const log = Number.isFinite(low) && top / low >= 100;
  const widthOf = (value: number) => Math.max(0.5, (log ? Math.log10(value + 1) / Math.log10(top + 1) : value / top) * 100);
  const c = useChartsText();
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
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table} legend={log ? <p className="cd-chart__lognote">{c.logNote}</p> : undefined}>
      <ol className="cd-funnel">
        {stages.map((stage, i) => {
          const open = stage.onOpen ?? (onOpen ? () => onOpen(stage) : undefined);
          const step = i ? pctOf(stage.value, stages[i - 1].value) : null;
          const share = pctOf(stage.value, first);
          const body = (
            <>
              <span className="cd-funnel__label"><span className="cd-funnel__no">{i + 1}</span><span className="cd-funnel__name">{stage.label}</span></span>
              <span className="cd-funnel__track">{stage.value !== null && stage.value > 0 ? <span className="cd-funnel__bar" style={{ width: `${widthOf(stage.value)}%` }} /> : null}</span>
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
      {after}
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

/* ================================ 5 · plan and actual over time (combined: columns + the plan on ONE axis) ================================ */

/** `forecast` — a bucket not closed yet: its figure is an expectation, drawn hatched and named «Прогноз», never as an actual */
export type PlanFactPoint = { t: number; fact: number | null; plan: number | null; forecast?: boolean };

/** a signed figure: «+12» · «−3» · «0» (the true minus sign) */
function signed(value: number, format: (value: number) => string): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${format(Math.abs(value))}`;
}

/**
 * PlanFactChart — the actual of each bucket as a column and the plan of the same bucket as a mark across it, on one absolute scale from
 * zero (one unit, never a second axis). The subtitle sums the closed buckets: «Итого: 46 из 60 по плану · 76,7 %». A bucket without a plan
 * shows its column alone; without an actual, its plan alone — never a zero. Hover or focus a bucket for the actual, the plan, the
 * deviation and the share of the plan; a bucket is a button with `onOpen`.
 * @example <PlanFactChart title="Подписанная аренда по месяцам" bucket="month" points={points} format={(v) => n.number(v)} onOpen={(p) => linkTo(…)} />
 */
export function PlanFactChart({ title, subtitle, points, bucket, format, status, stamp, onOpen, action, height = 220 }: {
  title: string; subtitle?: ReactNode; points: PlanFactPoint[]; bucket: "day" | "week" | "month"; format: (value: number) => string;
  status?: DataStatusView | null; stamp?: (ms: number) => string; onOpen?: (point: PlanFactPoint) => void; action?: ReactNode; height?: number;
}) {
  const t = useChartsText();
  const w = useKitR2Text().chart;
  const n = useKitNumbers();
  const intl = useDeskText().intl;
  const integer = points.every((p) => (p.fact === null || Number.isInteger(p.fact)) && (p.plan === null || Number.isInteger(p.plan)));
  const scale = niceScale(Math.max(0, ...points.flatMap((p) => [p.fact ?? 0, p.plan ?? 0])), { integer });
  const pctOf = (value: number) => `${Math.max(0, Math.min(100, (value / scale.top) * 100))}%`;
  const day = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", day: "2-digit", month: "2-digit" });
  const month = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", month: "short" });
  const monthFull = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", month: "long", year: "numeric" });
  const axisDate = (ms: number) => (bucket === "month" ? month.format(new Date(ms)) : day.format(new Date(ms)));
  const tipDate = (ms: number) => (bucket === "month" ? monthFull.format(new Date(ms)) : bucket === "week" ? w.week(day.format(new Date(ms))) : day.format(new Date(ms)));
  // the total compares like with like: the closed buckets that have both an actual and a plan (a forecast is never summed as an actual)
  const closed = points.filter((p) => !p.forecast && p.fact !== null);
  const planned = closed.filter((p) => p.plan !== null);
  const sumPlan = planned.reduce((sum, p) => sum + (p.plan as number), 0);
  const sumMatched = planned.reduce((sum, p) => sum + (p.fact as number), 0);
  const total = closed.length === 0 ? null
    : planned.length && sumPlan > 0 ? t.totalLine(format(sumMatched), format(sumPlan), t.ofPlan(n.pct((sumMatched / sumPlan) * 100)))
    : t.totalNoPlan(format(closed.reduce((sum, p) => sum + (p.fact as number), 0)));
  const describe = (p: PlanFactPoint) => {
    const parts = [tipDate(p.t), `${p.forecast ? t.forecast : t.fact}: ${p.fact === null ? w.noValue : format(p.fact)}`, `${t.plan}: ${p.plan === null ? w.noPlan : format(p.plan)}`];
    if (p.fact !== null && p.plan !== null) parts.push(`${t.deviation}: ${signed(p.fact - p.plan, format)}`);
    if (p.fact !== null && p.plan !== null && p.plan > 0) parts.push(t.ofPlan(n.pct((p.fact / p.plan) * 100)));
    return parts.join(" · ");
  };
  const hasForecast = points.some((p) => p.forecast);
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{w.period}</th><th scope="col" className="is-num">{t.fact}</th><th scope="col" className="is-num">{t.plan}</th><th scope="col" className="is-num">{t.deviation}</th><th scope="col" className="is-num">%</th></tr></thead>
      <tbody>{points.map((p) => (
        <tr key={p.t}>
          <th scope="row">{tipDate(p.t)}{p.forecast ? ` · ${t.forecast}` : ""}</th>
          <td className="is-num">{p.fact === null ? w.noValue : format(p.fact)}</td>
          <td className="is-num">{p.plan === null ? w.noPlan : format(p.plan)}</td>
          <td className="is-num">{p.fact !== null && p.plan !== null ? signed(p.fact - p.plan, format) : "—"}</td>
          <td className="is-num">{p.fact !== null && p.plan !== null && p.plan > 0 ? n.pct((p.fact / p.plan) * 100) : "—"}</td>
        </tr>
      ))}</tbody>
    </table>
  );
  const legend = <><LegendItem role="main" kind="box" label={t.fact} />{hasForecast ? <span className="cd-chart__key"><i className="cd-chart__swatch is-forecast is-box" aria-hidden="true" />{t.forecast}</span> : null}<LegendItem role="plan" label={t.plan} /></>;
  return (
    <ChartFrame title={title} subtitle={subtitle ?? total ?? undefined} status={status} stamp={stamp} action={action} legend={legend} table={table} className="cd-chart--pf">
      <div className="cd-pf" style={{ height }}>
        <div className="cd-pf__y" aria-hidden="true">{scale.ticks.map((tick) => <span key={tick} style={{ bottom: pctOf(tick) }}>{format(tick)}</span>)}</div>
        <div className="cd-pf__plot">
          {scale.ticks.map((tick) => <i key={tick} className={`cd-pf__grid${tick === 0 ? " is-base" : ""}`} style={{ bottom: pctOf(tick) }} aria-hidden="true" />)}
          <ol className="cd-pf__cols" style={{ gridTemplateColumns: `repeat(${Math.max(1, points.length)}, minmax(0, 1fr))` }}>
            {points.map((p) => {
              const open = onOpen ? () => onOpen(p) : undefined;
              const under = p.fact !== null && p.plan !== null && p.fact < p.plan;
              const marks = (
                <>
                  {p.fact !== null && p.fact > 0 ? <span className={`cd-pf__bar${p.forecast ? " is-forecast" : ""}`} style={{ height: pctOf(p.fact) }} /> : null}
                  {p.plan !== null ? <span className="cd-pf__plan" style={{ bottom: pctOf(p.plan) }} /> : null}
                </>
              );
              return (
                <li key={p.t} className={`cd-pf__col${under ? " is-under" : ""}`}>
                  {open ? <button type="button" className="cd-pf__hit" aria-label={describe(p)} onClick={open}>{marks}</button> : <span className="cd-pf__hit" role="img" aria-label={describe(p)}>{marks}</span>}
                  <span className="cd-pf__tip" aria-hidden="true">
                    <b>{tipDate(p.t)}</b>
                    <span><i className={`cd-chart__swatch is-box ${p.forecast ? "is-forecast" : "is-main"}`} />{p.forecast ? t.forecast : t.fact}: <b>{p.fact === null ? w.noValue : format(p.fact)}</b></span>
                    <span><i className="cd-chart__swatch is-plan" />{t.plan}: <b>{p.plan === null ? w.noPlan : format(p.plan)}</b></span>
                    {p.fact !== null && p.plan !== null ? <span>{t.deviation}: <b>{signed(p.fact - p.plan, format)}</b>{p.plan > 0 ? ` · ${t.ofPlan(n.pct((p.fact / p.plan) * 100))}` : ""}</span> : null}
                    {open ? <span className="cd-pf__hint">{t.open}</span> : null}
                  </span>
                  <span className="cd-pf__x" aria-hidden="true">{axisDate(p.t)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </ChartFrame>
  );
}

/* ================================ 6 · deviations around a base (diverging) ================================ */

export type VarianceRow = { id: string; label: string; sublabel?: string; value: number | null; note?: string; tone?: "attention"; onOpen?: () => void };

/**
 * VarianceBars — how far each category stands from its base (the plan, the previous period, the market): to the right above, to the left
 * below, on one SYMMETRIC scale around zero, so a −10 and a +10 have the same length. Above is the main colour, below the same colour
 * hatched and always with its minus sign — never green / red; red marks only a row the section flags (`tone`), with the icon. A row without
 * data draws nothing and says so.
 * @example <VarianceBars title="Факт против плана по объектам" rows={rows} format={(v) => n.number(v)} labels={{ above: "Выше плана", below: "Ниже плана" }} />
 */
export function VarianceBars({ title, subtitle, rows, format, labels, sort = "value", status, stamp, onOpen, action }: {
  title: string; subtitle?: ReactNode; rows: VarianceRow[]; format: (value: number) => string; labels?: { above: string; below: string };
  sort?: "value" | "given"; status?: DataStatusView | null; stamp?: (ms: number) => string; onOpen?: (row: VarianceRow) => void; action?: ReactNode;
}) {
  const t = useChartsText();
  const w = useKitR2Text().chart;
  const list = useMemo(() => (sort === "value" ? [...rows].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity)) : rows), [rows, sort]);
  const integer = rows.every((row) => row.value === null || Number.isInteger(row.value));
  const scale = niceScale(Math.max(0, ...rows.map((row) => Math.abs(row.value ?? 0))), { integer, ticks: 2 });
  const half = (value: number) => `${Math.max(0, Math.min(50, (Math.abs(value) / scale.top) * 50))}%`;
  const words = labels ?? { above: t.aboveBase, below: t.belowBase };
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{t.deviation}</th></tr></thead>
      <tbody>{list.map((row) => <tr key={row.id}><th scope="row">{row.label}{row.sublabel ? ` · ${row.sublabel}` : ""}</th><td className="is-num">{row.value === null ? w.noValue : signed(row.value, format)}{row.note ? ` · ${row.note}` : ""}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle ?? t.symNote(format(scale.top))} status={status} stamp={stamp} action={action} table={table}
      legend={<><LegendItem role="main" kind="box" label={words.above} /><span className="cd-chart__key"><i className="cd-chart__swatch is-below is-box" aria-hidden="true" />{words.below}</span></>}>
      <div className="cd-var">
        <div className="cd-var__axis" aria-hidden="true"><span /><span className="cd-var__ticks"><span style={{ left: "0%" }}>−{format(scale.top)}</span><span style={{ left: "50%" }}>0</span><span style={{ left: "100%" }}>+{format(scale.top)}</span></span><span /></div>
        <ul className="cd-var__list">
          {list.map((row) => {
            const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
            const v = row.value;
            const body = (
              <>
                <span className="cd-bars__label"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}</span>
                <span className="cd-var__track">
                  <i className="cd-var__zero" aria-hidden="true" />
                  {v !== null && v !== 0 ? <span className={`cd-var__bar ${v > 0 ? "is-above" : "is-below"}${row.tone ? ` is-${row.tone}` : ""}`} style={v > 0 ? { left: "50%", width: half(v) } : { right: "50%", width: half(v) }} /> : null}
                </span>
                <span className={`cd-var__value${v === null ? " is-none" : ""}`}>
                  {row.tone === "attention" ? <Icon name="alert" size={14} /> : null}
                  <b>{v === null ? w.noValue : signed(v, format)}</b>
                  {open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}
                  {row.note ? <span className="cd-var__note">{row.note}</span> : null}
                </span>
              </>
            );
            return <li key={row.id}>{open ? <button type="button" className="cd-var__row is-open" onClick={open}>{body}</button> : <div className="cd-var__row">{body}</div>}</li>;
          })}
        </ul>
      </div>
    </ChartFrame>
  );
}

/* ================================ 7 · structure (100 % stacked) ================================ */

/** tone: a part with a fixed meaning keeps its colour on every page — «pos» the functional «on track» teal (e.g. space offered now), «rest» the
 *  quiet silver (e.g. not occupied and not offered); without a tone a part takes the series colour of its place */
export type StructureSegment = { id: string; label: string; tone?: "pos" | "rest" };
export type StructureRow = { id: string; label: string; sublabel?: string; values: Record<string, number | null>; onOpen?: () => void };

/** whole per cents that add up to exactly 100 (the largest remainders get the rounding), of the known parts only */
export function sharesOf(values: (number | null)[]): (number | null)[] {
  const known = values.map((value) => (value !== null && value > 0 ? value : 0));
  const sum = known.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return values.map((value) => (value === null ? null : 0));
  const raw = known.map((value) => (value / sum) * 100);
  const floor = raw.map(Math.floor);
  let rest = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((value, i) => ({ i, r: value - floor[i] })).sort((a, b) => b.r - a.r);
  for (const { i } of order) { if (rest <= 0) break; if (known[i] > 0) { floor[i] += 1; rest -= 1; } }
  return values.map((value, i) => (value === null ? null : floor[i]));
}

/**
 * StructureBars — what a whole is made of: each row one bar of 100 %, its parts in a fixed achromatic order (at most four; the caller folds
 * the rest into «Прочее»), separated by a 2 px gap, the share written inside when it fits and always in the legend, the table and the
 * tooltip. Shares are whole per cents that add up to 100. A part without data is left out of the shares and the row says so.
 * @example <StructureBars title="Площадь по статусу" segments={[{ id: "leased", label: "Сдано" }, …]} rows={[{ id: "m20", label: "Moscova 20", values: { leased: 78, free: 625.7 } }]} format={(v) => `${n.number(v)} м²`} />
 */
export function StructureBars({ title, subtitle, segments, rows, format, status, stamp, onOpen, action }: {
  title: string; subtitle?: ReactNode; segments: StructureSegment[]; rows: StructureRow[]; format: (value: number) => string;
  status?: DataStatusView | null; stamp?: (ms: number) => string; onOpen?: (row: StructureRow) => void; action?: ReactNode;
}) {
  const t = useChartsText();
  const w = useKitR2Text().chart;
  const parts = segments.slice(0, 4);
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th>{parts.map((segment) => <th key={segment.id} scope="col" className="is-num">{segment.label}</th>)}<th scope="col" className="is-num">{t.total}</th></tr></thead>
      <tbody>{rows.map((row) => {
        const values = parts.map((segment) => row.values[segment.id] ?? null);
        const shares = sharesOf(values);
        const sum = values.reduce<number>((a, b) => a + (b ?? 0), 0);
        return <tr key={row.id}><th scope="row">{row.label}</th>{values.map((value, i) => <td key={parts[i].id} className="is-num">{value === null ? w.noValue : `${format(value)} · ${shares[i]} %`}</td>)}<td className="is-num">{values.every((value) => value === null) ? w.noValue : format(sum)}</td></tr>;
      })}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table}
      legend={<>{parts.map((segment, i) => <span key={segment.id} className="cd-chart__key"><i className={`cd-chart__swatch is-box is-s${i + 1}${segment.tone ? ` is-tone-${segment.tone}` : ""}`} aria-hidden="true" />{segment.label}</span>)}</>}>
      <ul className="cd-struct">
        {rows.map((row) => {
          const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
          const values = parts.map((segment) => row.values[segment.id] ?? null);
          const shares = sharesOf(values);
          const none = values.every((value) => value === null) || values.every((value) => !value);
          const partial = !none && values.some((value) => value === null);
          const sum = values.reduce<number>((a, b) => a + (b ?? 0), 0);
          const body = (
            <>
              <span className="cd-struct__head"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}<b className={`cd-struct__total${none ? " is-none" : ""}`}>{none ? w.noValue : format(sum)}</b>{open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}</span>
              <span className={`cd-struct__bar${none ? " is-none" : ""}`}>
                {none ? <span className="cd-struct__empty">{t.none}</span> : values.map((value, i) => (value && value > 0 ? (
                  <span key={parts[i].id} className={`cd-struct__seg is-s${i + 1}${parts[i].tone ? ` is-tone-${parts[i].tone}` : ""}`} style={{ flexGrow: value }} title={`${parts[i].label}: ${format(value)} · ${shares[i]} %`}>
                    {(shares[i] ?? 0) >= 12 ? <span className="cd-struct__pct">{shares[i]} %</span> : null}
                  </span>
                ) : null))}
              </span>
              {partial ? <span className="cd-struct__partial">{t.partial}</span> : null}
            </>
          );
          return <li key={row.id}>{open ? <button type="button" className="cd-struct__row is-open" onClick={open}>{body}</button> : <div className="cd-struct__row">{body}</div>}</li>;
        })}
      </ul>
    </ChartFrame>
  );
}

/* ================================ 8 · two periods side by side (dumbbell) ================================ */

export type PeriodRow = { id: string; label: string; sublabel?: string; now: number | null; before: number | null; onOpen?: () => void };

/**
 * PeriodDumbbell — the same figure in two periods for each category: the earlier one a hollow grey point, the current one a solid point,
 * joined by a line, on one absolute scale from zero (`kind="share"`: 0–100 %). The value column gives the current figure and the change
 * («+4 · было 9»). The quickest way to see what grew and what fell across many categories without two bars per row.
 * @example <PeriodDumbbell title="Обращения по источникам · 30 дней к прошлым 30" rows={rows} format={(v) => n.number(v)} labels={{ now: "30 дней", before: "Прошлые 30" }} />
 */
export function PeriodDumbbell({ title, subtitle, rows, format, labels, kind = "count", sort = "value", status, stamp, onOpen, action }: {
  title: string; subtitle?: ReactNode; rows: PeriodRow[]; format: (value: number) => string; labels?: { now: string; before: string };
  kind?: "count" | "money" | "share"; sort?: "value" | "given"; status?: DataStatusView | null; stamp?: (ms: number) => string;
  onOpen?: (row: PeriodRow) => void; action?: ReactNode;
}) {
  const t = useChartsText();
  const w = useKitR2Text().chart;
  const words = labels ?? { now: t.now, before: t.before };
  const list = useMemo(() => (sort === "value" ? [...rows].sort((a, b) => (b.now ?? -1) - (a.now ?? -1)) : rows), [rows, sort]);
  const scale = kind === "share" ? { top: 100, ticks: [0, 25, 50, 75, 100] }
    : niceScale(Math.max(0, ...rows.flatMap((row) => [row.now ?? 0, row.before ?? 0])), { integer: rows.every((row) => (row.now === null || Number.isInteger(row.now)) && (row.before === null || Number.isInteger(row.before))) });
  const at = (value: number) => Math.max(0, Math.min(100, (value / scale.top) * 100));
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{words.now}</th><th scope="col" className="is-num">{words.before}</th><th scope="col" className="is-num">{t.change}</th></tr></thead>
      <tbody>{list.map((row) => <tr key={row.id}><th scope="row">{row.label}</th><td className="is-num">{row.now === null ? w.noValue : format(row.now)}</td><td className="is-num">{row.before === null ? w.noValue : format(row.before)}</td><td className="is-num">{row.now !== null && row.before !== null ? signed(row.now - row.before, format) : "—"}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table}
      legend={<><span className="cd-chart__key"><i className="cd-chart__swatch is-dot is-now" aria-hidden="true" />{words.now}</span><span className="cd-chart__key"><i className="cd-chart__swatch is-dot is-before" aria-hidden="true" />{words.before}</span></>}>
      <div className="cd-bars cd-dumb">
        <BarAxis ticks={scale.ticks} top={scale.top} format={format} />
        <ul className="cd-bars__list">
          {list.map((row) => {
            const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
            const both = row.now !== null && row.before !== null;
            const from = both ? Math.min(at(row.now as number), at(row.before as number)) : 0;
            const to = both ? Math.max(at(row.now as number), at(row.before as number)) : 0;
            const body = (
              <>
                <span className="cd-bars__label"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}</span>
                <span className="cd-bars__track cd-dumb__track">
                  {scale.ticks.slice(1).map((tick) => <i key={tick} className="cd-bars__grid" style={{ left: `${(tick / scale.top) * 100}%` }} />)}
                  {both ? <span className="cd-dumb__link" style={{ left: `${from}%`, width: `${to - from}%` }} /> : null}
                  {row.before !== null ? <span className="cd-dumb__dot is-before" style={{ left: `${at(row.before)}%` }} title={`${words.before}: ${format(row.before)}`} /> : null}
                  {row.now !== null ? <span className="cd-dumb__dot is-now" style={{ left: `${at(row.now)}%` }} title={`${words.now}: ${format(row.now)}`} /> : null}
                </span>
                <span className={`cd-bars__value${row.now === null ? " is-none" : ""}`}>
                  {row.now === null ? w.noValue : format(row.now)}
                  {both ? <span className="cd-bars__was">{signed((row.now as number) - (row.before as number), format)} · {w.was(format(row.before as number))}</span> : row.before !== null ? <span className="cd-bars__was">{w.was(format(row.before))}</span> : null}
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

/* ================================ 9 · ranges (from – to) ================================ */

export type RangeRow = { id: string; label: string; sublabel?: string; from: number | null; to: number | null; onOpen?: () => void };

/**
 * RangeBars — a span from the lowest to the highest value of each category on one absolute scale from zero: a rate range, an area range.
 * The bar runs from `from` to `to` with a cap at each end; the value column writes the range («9–14»). Never the upper bound alone as a
 * bar (RM audit 11.12, «Диапазон ставок»). A row without both ends says «нет данных».
 * @example <RangeBars title="Диапазон ставок" rows={[{ id: "a", label: "Объект A", from: 14, to: 22 }]} format={(v) => n.number(v)} unit="€/м²" />
 */
export function RangeBars({ title, subtitle, rows, format, unit, sort = "given", status, stamp, onOpen, action }: {
  title: string; subtitle?: ReactNode; rows: RangeRow[]; format: (value: number) => string; unit?: string; sort?: "to" | "given";
  status?: DataStatusView | null; stamp?: (ms: number) => string; onOpen?: (row: RangeRow) => void; action?: ReactNode;
}) {
  const t = useChartsText();
  const w = useKitR2Text().chart;
  const list = useMemo(() => (sort === "to" ? [...rows].sort((a, b) => (b.to ?? -1) - (a.to ?? -1)) : rows), [rows, sort]);
  const scale = niceScale(Math.max(0, ...rows.map((row) => row.to ?? 0)), { integer: rows.every((row) => (row.from === null || Number.isInteger(row.from)) && (row.to === null || Number.isInteger(row.to))) });
  const at = (value: number) => Math.max(0, Math.min(100, (value / scale.top) * 100));
  const range = (row: RangeRow) => (row.from === null || row.to === null ? w.noValue : `${format(row.from)}–${format(row.to)}${unit ? ` ${unit}` : ""}`);
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{t.rangeFrom}</th><th scope="col" className="is-num">{t.rangeTo}</th></tr></thead>
      <tbody>{list.map((row) => <tr key={row.id}><th scope="row">{row.label}</th><td className="is-num">{row.from === null ? w.noValue : format(row.from)}</td><td className="is-num">{row.to === null ? w.noValue : format(row.to)}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table}>
      <div className="cd-bars cd-range">
        <BarAxis ticks={scale.ticks} top={scale.top} format={format} caption={unit} />
        <ul className="cd-bars__list">
          {list.map((row) => {
            const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
            const both = row.from !== null && row.to !== null;
            const from = both ? at(Math.min(row.from as number, row.to as number)) : 0;
            const to = both ? at(Math.max(row.from as number, row.to as number)) : 0;
            const body = (
              <>
                <span className="cd-bars__label"><span className="cd-bars__name">{row.label}</span>{row.sublabel ? <span className="cd-bars__sub">{row.sublabel}</span> : null}</span>
                <span className="cd-bars__track cd-range__track">
                  {scale.ticks.slice(1).map((tick) => <i key={tick} className="cd-bars__grid" style={{ left: `${(tick / scale.top) * 100}%` }} />)}
                  {both ? <span className="cd-range__bar" style={{ left: `${from}%`, width: `${Math.max(1.5, to - from)}%` }} title={range(row)} /> : null}
                </span>
                <span className={`cd-bars__value${both ? "" : " is-none"}`}>{range(row)}{open ? <Icon name="arrowRight" size={14} className="cd-bars__go" /> : null}</span>
              </>
            );
            return <li key={row.id}>{open ? <button type="button" className="cd-bars__row is-open" onClick={open}>{body}</button> : <div className="cd-bars__row">{body}</div>}</li>;
          })}
        </ul>
      </div>
    </ChartFrame>
  );
}

/* ------------------------------------------------------------------ */
/* §10 Sparkline                                                       */
/* ------------------------------------------------------------------ */
/**
 * Sparkline — a figure's own trend beside it (NEXT LEVEL, OWNER 11.12): the REAL points of a series as small columns in the series colour,
 * the latest one full, the earlier ones lighter; an empty point stays empty (a gap, never a zero column); a zero is a base tick. It never
 * invents a point, a forecast or a starting value. Beside its figure only — the figure and its note carry the meaning; the label names the
 * series for a screen reader.
 * @example <Sparkline points={weeks} label="Обращения по неделям" />
 */
export function Sparkline({ points, label, height = 28 }: { points: { t: number; value: number | null }[]; label: string; height?: number }) {
  if (points.length < 2) return null;
  const max = Math.max(0, ...points.map((p) => p.value ?? 0));
  return (
    <span className="cd-spark" role="img" aria-label={label} title={label} style={{ height }}>
      {points.map((p, i) => (
        <i key={p.t} className={`${p.value === null ? "is-none" : p.value === 0 ? "is-zero" : ""}${i === points.length - 1 ? " is-last" : ""}`}
          style={p.value === null || p.value === 0 || max === 0 ? undefined : { height: `${Math.max(12, (p.value / max) * 100)}%` }} />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* §11 ColumnChart                                                     */
/* ------------------------------------------------------------------ */
export type ColumnRow = { id: string; label: string; value: number | null; onOpen?: () => void };

/**
 * ColumnChart — independent figures of one period side by side (NEXT LEVEL, OWNER 11.12: «события периода — не воронка»): one column a
 * figure on one linear scale from zero, the value on top of its column, the label under it; no step, no conversion, no order implied beyond
 * the given one. An unknown figure keeps its place with the word for «нет данных» (never a zero column); a zero is a base tick. Each column
 * opens its list. On a phone the columns turn into rows (the same scale, horizontal). A table view always.
 * @example <ColumnChart title="События периода" rows={[{ id: "enquiries", label: "Обращения", value: 17 }]} format={(v) => n.number(v)} />
 */
export function ColumnChart({ title, subtitle, rows, format, status, stamp, onOpen, action, after }: {
  title: string; subtitle?: ReactNode; rows: ColumnRow[]; format: (value: number) => string; status?: DataStatusView | null;
  stamp?: (ms: number) => string; onOpen?: (row: ColumnRow) => void; action?: ReactNode;
  /** a line under the columns inside the frame (e.g. a figure that is «now», not an event of the period) */
  after?: ReactNode;
}) {
  const w = useKitR2Text().chart;
  const top = Math.max(0, ...rows.map((row) => row.value ?? 0));
  const table = (
    <table className="cd-table">
      <thead><tr><th scope="col">{title}</th><th scope="col" className="is-num">{w.count}</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}><th scope="row">{row.label}</th><td className="is-num">{row.value === null ? w.noValue : format(row.value)}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartFrame title={title} subtitle={subtitle} status={status} stamp={stamp} action={action} table={table}>
      <ol className="cd-cols" style={{ ["--n" as string]: rows.length }}>
        {rows.map((row) => {
          const open = row.onOpen ?? (onOpen ? () => onOpen(row) : undefined);
          const v = row.value === null || top === 0 ? 0 : (row.value / top) * 100;
          const body = (
            <>
              <span className="cd-cols__value">{row.value === null ? <span className="cd-cols__none">{w.noValue}</span> : <b>{format(row.value)}</b>}</span>
              <span className="cd-cols__plot"><span className={`cd-cols__bar${row.value === 0 ? " is-zero" : row.value === null ? " is-none" : ""}`} /></span>
              <span className="cd-cols__label">{row.label}{open ? <Icon name="arrowRight" size={14} className="cd-cols__go" /> : null}</span>
            </>
          );
          return (
            <li key={row.id} className="cd-cols__item" style={{ ["--v" as string]: Math.max(row.value ? 2 : 0, v) }}>
              {open ? <button type="button" className="cd-cols__col is-open" onClick={open}>{body}</button> : <div className="cd-cols__col">{body}</div>}
            </li>
          );
        })}
      </ol>
      {after}
    </ChartFrame>
  );
}
