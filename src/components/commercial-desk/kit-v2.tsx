"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { useKitV2Text } from "@/components/commercial-desk/kit-v2-text";
import { Avatar } from "@/components/commercial-desk/ui";
import { NumberInput } from "@/components/number-input";
import { fromZoned, toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — the kit's second slice (Desk v2-2, 10.12.2026; docs/DESK_DESIGN_SYSTEM.md §4). One set of parts for every section
 * the functional sessions build (0b funnel · 86 partners · 22 CMS, objects, media, offers · 6f analytics): the table, the form fields, the
 * media and page frames, the prototype mark, the empty state and the funnel board. Presentation only — a part never calls the server,
 * never words a status of its own and never invents a value: it shows what the section passes.
 */

/* ================================ the prototype mark ================================ */

/**
 * A section that is not built yet is shown as an interactive prototype on test data (RM «FINAL PREMIUM DESIGN», 10.12.2026) — always
 * marked: `tag` beside the title, `band` once at the top of the prototype. The prototype's code and data live in files the production
 * edition replaces with stubs (next.config.ts), so the mark never reaches production.
 */
export function PrototypeMark({ variant = "tag" }: { variant?: "tag" | "band" }) {
  const w = useKitV2Text().prototype;
  if (variant === "band") {
    return (
      <p className="cd-proto cd-proto--band" role="note">
        <Icon name="flag" size={16} />
        <span><b>{w.mark}</b> {w.band}</span>
      </p>
    );
  }
  return <span className="cd-proto"><Icon name="flag" size={14} /><span>{w.mark}</span></span>;
}

/* ================================ the empty state ================================ */

/** A section or a list with nothing in it: what is empty, why, and the one action that fills it — never a bare dash. */
export function EmptyState({ icon = "inbox", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="cd-emptystate">
      <span className="cd-emptystate__icon" aria-hidden="true"><Icon name={icon} size={22} /></span>
      <p className="cd-emptystate__title">{title}</p>
      {text ? <p className="cd-emptystate__text">{text}</p> : null}
      {action ? <div className="cd-emptystate__action">{action}</div> : null}
    </div>
  );
}

/* ================================ the data table ================================ */

export type DataColumn<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** a number column: right-aligned, tabular figures */
  num?: boolean;
  /** the value sorting reads; a column without it does not sort. null sorts last in both directions */
  sortValue?: (row: T) => string | number | null | undefined;
  /** the row's name: it carries the open button and leads the card on a phone */
  primary?: boolean;
  /** a secondary column hidden below 1024 px in the table (the phone card still shows it) */
  wideOnly?: boolean;
  /** a fixed width, e.g. "8rem" */
  width?: string;
};
export type DataSort = { key: string; dir: "asc" | "desc" };

/**
 * The one table of the Desk. Sorting is the section's when it passes `sort` + `onSort` (keep it in the address with useQueryParam),
 * otherwise the table keeps it. `onOpen` makes the primary cell a button and the row clickable (a click on a link, a button or a field
 * inside the row stays theirs). Below 768 px every row becomes a card — the label of each cell from its column (`stack`, on by default).
 */
export function DataTable<T>({ caption, columns, rows, rowKey, sort, onSort, defaultSort = null, onOpen, empty, dense = false, stack = true, limit, rowTone }: {
  caption: string;
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  sort?: DataSort | null;
  onSort?: (next: DataSort) => void;
  defaultSort?: DataSort | null;
  onOpen?: (row: T) => void;
  empty?: ReactNode;
  dense?: boolean;
  stack?: boolean;
  /** show this many rows first, then «Показать ещё» adds as many again */
  limit?: number;
  /** a row that needs attention (overdue, a risk): a red rule at its start and the reason in its own cell — never the colour alone */
  rowTone?: (row: T) => "attention" | null | undefined;
}) {
  const w = useKitV2Text().table;
  const intl = useDeskText().intl;
  const [ownSort, setOwnSort] = useState<DataSort | null>(defaultSort);
  const active = sort !== undefined ? sort : ownSort;
  const [shown, setShown] = useState(limit ?? Number.POSITIVE_INFINITY);

  const sorted = useMemo(() => {
    const column = active ? columns.find((c) => c.key === active.key) : undefined;
    if (!active || !column?.sortValue) return rows;
    const read = column.sortValue;
    const collator = new Intl.Collator(intl, { numeric: true, sensitivity: "base" });
    return [...rows].sort((a, b) => {
      const x = read(a);
      const y = read(b);
      const xNone = x === null || x === undefined || x === "";
      const yNone = y === null || y === undefined || y === "";
      if (xNone || yNone) return xNone === yNone ? 0 : xNone ? 1 : -1;
      const order = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
      return active.dir === "asc" ? order : -order;
    });
  }, [rows, columns, active, intl]);

  const choose = (column: DataColumn<T>) => {
    const next: DataSort = active && active.key === column.key ? { key: column.key, dir: active.dir === "asc" ? "desc" : "asc" } : { key: column.key, dir: column.num ? "desc" : "asc" };
    if (onSort) onSort(next);
    if (sort === undefined) setOwnSort(next);
  };

  const openRow = (event: MouseEvent<HTMLTableRowElement>, row: T) => {
    if (!onOpen) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, button, input, select, textarea, label, summary")) return;
    if (typeof window !== "undefined" && window.getSelection()?.toString()) return;
    onOpen(row);
  };

  const visible = Number.isFinite(shown) ? sorted.slice(0, shown) : sorted;
  const primaryKey = (columns.find((c) => c.primary) ?? columns[0])?.key;
  const className = `cd-table cd-dt${dense ? " cd-table--compact" : ""}${stack ? " cd-dt--stack" : ""}${onOpen ? " is-openable" : ""}`;

  return (
    <div className="cd-dtwrap">
      <div className="cd-scroll">
        <table className={className}>
          <caption className="cd-visually-hidden">{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const on = active?.key === column.key;
                const ariaSort = on ? (active!.dir === "asc" ? "ascending" : "descending") : column.sortValue ? "none" : undefined;
                const cls = [column.num ? "is-num" : "", column.wideOnly ? "is-wide" : ""].filter(Boolean).join(" ") || undefined;
                return (
                  <th key={column.key} scope="col" className={cls} data-col={column.key} aria-sort={ariaSort} style={column.width ? { width: column.width } : undefined}>
                    {column.sortValue ? (
                      <button type="button" className={`cd-dt__sort${on ? ` is-${active!.dir}` : ""}`} onClick={() => choose(column)} title={w.sortBy(column.label)}>
                        <span>{column.label}</span>
                        <Icon name="chevronDown" size={14} />
                        {on ? <span className="cd-visually-hidden">, {active!.dir === "asc" ? w.sortAsc : w.sortDesc}</span> : null}
                      </button>
                    ) : column.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr className="cd-dt__emptyrow"><td colSpan={columns.length}>{empty ?? null}</td></tr>
            ) : visible.map((row) => {
              const tone = rowTone?.(row);
              return (
                <tr key={rowKey(row)} className={tone ? `is-${tone}` : undefined} onClick={onOpen ? (event) => openRow(event, row) : undefined}>
                  {columns.map((column) => {
                    const cls = [column.num ? "is-num" : "", column.wideOnly ? "is-wide" : "", column.key === primaryKey ? "is-primary" : ""].filter(Boolean).join(" ") || undefined;
                    const content = column.render(row);
                    if (column.key === primaryKey) {
                      return (
                        <th key={column.key} scope="row" className={cls} data-col={column.key} data-label={column.label}>
                          {onOpen ? <button type="button" className="cd-dt__open" onClick={() => onOpen(row)}>{content}</button> : content}
                        </th>
                      );
                    }
                    return <td key={column.key} className={cls} data-col={column.key} data-label={column.label}>{content}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {limit && sorted.length > visible.length ? (
        <div className="cd-dt__more">
          <span>{w.rows(visible.length, sorted.length)}</span>
          <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setShown((n) => n + limit)}>{w.more}</button>
        </div>
      ) : null}
    </div>
  );
}

/* ================================ form fields ================================ */

export type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: true; "aria-required"?: true };

/**
 * One field: the label, the control the section renders (it receives the id and the described-by / invalid / required attributes), the
 * help line and the error. «обязательно» / «необязательно» beside the label in words; an error is said in words with an icon — never a
 * red border alone. `changed` marks a value edited since the last save (the editor kit's bar).
 */
export function Field({ label, hint, error, required = false, optional = false, changed = false, children }: {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  optional?: boolean;
  changed?: boolean;
  children: (control: ControlProps) => ReactNode;
}) {
  const w = useKitV2Text().field;
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;
  const control: ControlProps = { id, "aria-describedby": describedBy };
  if (error) control["aria-invalid"] = true;
  if (required) control["aria-required"] = true;
  return (
    <div className={`cd-field${error ? " is-error" : ""}${changed ? " is-changed" : ""}`}>
      <label className="cd-field__label" htmlFor={id}>
        {label}
        {required ? <em>{w.required}</em> : optional ? <em>{w.optional}</em> : null}
      </label>
      {children(control)}
      {hint ? <p className="cd-field__help" id={hintId}>{hint}</p> : null}
      {error ? <FieldError id={errorId} text={error} /> : null}
    </div>
  );
}

export function FieldError({ id, text }: { id?: string; text: string }) {
  const w = useKitV2Text().field;
  return (
    <p className="cd-field__error" id={id} role="alert">
      <Icon name="alert" size={14} />
      <span><span className="cd-visually-hidden">{w.errorPrefix} </span>{text}</span>
    </p>
  );
}

/**
 * A due moment the server stores as UTC milliseconds (nextDue, returnAt, dueAt), typed as a date and a time in Europe/Chisinau — the
 * engine's own conversion (fromZoned / toZoned), never the browser's zone. `onChange(null)` while the date is empty or the time does
 * not exist (the hour skipped when summer time starts).
 */
export function DueField({ label, value, onChange, hint, error, required, min, time: fixedTime }: {
  label: string;
  value: number | null;
  onChange: (ms: number | null) => void;
  hint?: string;
  error?: string | null;
  required?: boolean;
  /** the earliest moment offered (UTC ms) — the server still validates */
  min?: number;
  /** a fixed time of day instead of the time input, e.g. "10:00" */
  time?: string;
}) {
  const w = useKitV2Text().field;
  const zoned = value !== null ? toZoned(value) : null;
  const external = zoned ? `${zoned.date}T${zoned.time}` : "";
  // what is typed, and the value it stands for (basis). A value set from outside (a reset, a loaded record) differs from the basis and
  // wins over what is typed — adjusted while rendering (React's derived-state pattern), never in an effect
  const [typed, setTyped] = useState({ date: zoned?.date ?? "", time: fixedTime ?? zoned?.time ?? "10:00", basis: external });
  if (external !== typed.basis) setTyped({ date: zoned?.date ?? "", time: fixedTime ?? zoned?.time ?? typed.time, basis: external });
  const { date, time } = typed;
  const emit = (nextDate: string, nextTime: string) => {
    const ms = nextDate && /^\d{2}:\d{2}$/.test(nextTime) ? fromZoned(nextDate, nextTime) : null;
    // an incomplete or non-existent moment is sent as null and stays typed (its basis is the empty value the parent sends back)
    setTyped({ date: nextDate, time: nextTime, basis: ms !== null ? `${nextDate}T${nextTime}` : "" });
    onChange(ms);
  };
  const minDate = min !== undefined ? toZoned(min).date : undefined;
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(control) => (
        <div className="cd-duefield">
          <input {...control} type="date" value={date} min={minDate} onChange={(event) => emit(event.target.value, time)} />
          {fixedTime ? null : (
            <input type="time" aria-label={`${label} — ${w.time}`} value={time} step={300} onChange={(event) => emit(date, event.target.value)} />
          )}
        </div>
      )}
    </Field>
  );
}

/**
 * Choosing files: a secondary button with the real file input inside (screen readers and the keyboard reach the input; the button shows
 * the focus ring through :focus-within), the name of the chosen file or how many were chosen, then the section's own preview / upload.
 */
export function FileField({ label, onFiles, accept, multiple = false, chosen, hint, error, required, buttonLabel, disabled = false }: {
  label: string;
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  /** what is chosen now, as the section words it (a file name); without it the field counts what the input holds */
  chosen?: string | null;
  hint?: string;
  error?: string | null;
  required?: boolean;
  buttonLabel?: string;
  disabled?: boolean;
}) {
  const w = useKitV2Text().field;
  const [count, setCount] = useState(0);
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(control) => (
        <div className="cd-filefield">
          <label className={`cd-btn is-secondary cd-filefield__button${disabled ? " is-disabled" : ""}`}>
            <Icon name="plus" size={16} />
            <span>{buttonLabel ?? (multiple ? w.chooseMany : w.choose)}</span>
            <input {...control} type="file" className="cd-visually-hidden" accept={accept} multiple={multiple} disabled={disabled}
              onChange={(event) => { const files = Array.from(event.target.files ?? []); setCount(files.length); onFiles(files); }} />
          </label>
          <span className="cd-filefield__chosen" aria-live="polite">{chosen ?? (count ? w.chosen(count) : w.noFile)}</span>
        </div>
      )}
    </Field>
  );
}

/** a typed amount → minor units (cents / bani), or null for an empty field */
export const minorOf = (canonical: string): number | null => (canonical && canonical !== "." ? Math.round(Number(canonical) * 100) : null);
/** minor units → the canonical text NumberInput keeps */
export const canonicalOf = (minor: number | null): string => (minor === null ? "" : String(minor / 100));

/**
 * An amount with its currency. The value stays as typed (canonical text, NumberInput's grouping while typing in the Desk's language) and
 * keeps its currency — never converted here. The server receives minor units: `minorOf(value.amount)`.
 */
export function MoneyField({ label, value, onChange, currencies = ["EUR", "MDL"], hint, error, required }: {
  label: string;
  value: { amount: string; currency: string };
  onChange: (next: { amount: string; currency: string }) => void;
  currencies?: string[];
  hint?: string;
  error?: string | null;
  required?: boolean;
}) {
  const w = useKitV2Text().field;
  const lang = useDeskLang();
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(control) => (
        <div className="cd-moneyfield">
          <NumberInput id={control.id} describedBy={control["aria-describedby"]} locale={lang} format={{ group: true, decimals: 2, maxInt: 12 }} value={value.amount} onValueChange={(amount) => onChange({ ...value, amount })} />
          {currencies.length > 1 ? (
            <select className="cd-select" aria-label={w.currency} value={value.currency} onChange={(event) => onChange({ ...value, currency: event.target.value })}>
              {currencies.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          ) : <span className="cd-moneyfield__unit">{currencies[0]}</span>}
        </div>
      )}
    </Field>
  );
}

/**
 * The bottom of a form or an editor drawer: what is unsaved, the error of the last attempt, Cancel and the one primary Save (busy while
 * the request runs — the button never doubles a request).
 */
export function FormActions({ onSave, onCancel, busy = false, dirty = false, disabled = false, error, saveLabel, note, sticky = true }: {
  onSave: () => void;
  onCancel?: () => void;
  busy?: boolean;
  dirty?: boolean;
  disabled?: boolean;
  error?: string | null;
  saveLabel?: string;
  note?: ReactNode;
  sticky?: boolean;
}) {
  const w = useKitV2Text().form;
  return (
    <div className={`cd-formactions${sticky ? " is-sticky" : ""}`}>
      <div className="cd-formactions__state" aria-live="polite">
        {error ? <FieldError text={error} /> : dirty ? <span className="cd-formactions__dirty"><i aria-hidden="true" />{w.unsaved}</span> : note ?? null}
      </div>
      <div className="cd-formactions__buttons">
        {onCancel ? <button type="button" className="cd-btn is-tertiary" onClick={onCancel} disabled={busy}>{w.cancel}</button> : null}
        <button type="button" className="cd-btn is-primary" onClick={onSave} disabled={disabled || busy} aria-busy={busy || undefined}>{busy ? w.saving : saveLabel ?? w.save}</button>
      </div>
    </div>
  );
}

/**
 * Unsaved changes: the browser asks before the tab closes or reloads, and `confirmLeave()` asks before a drawer or a section closes the
 * form (call it from the close handler; it answers true when leaving is fine).
 */
export function useUnsavedGuard(dirty: boolean) {
  const w = useKitV2Text().form;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const confirmLeave = useCallback(() => !dirty || window.confirm(w.leave), [dirty, w.leave]);
  return { confirmLeave };
}

/* ================================ media and page frames ================================ */

/**
 * A photograph or a plan in a fixed proportion — the media library, the property card, the offers. Without a file: a named placeholder,
 * never a grey block; a file that does not open says so. `onZoom` opens it large (the section's own viewer).
 */
export function MediaFrame({ src, alt, ratio = "4 / 3", fit = "cover", caption, state = "ready", badge, onZoom }: {
  src?: string | null;
  alt: string;
  ratio?: string;
  fit?: "cover" | "contain";
  caption?: ReactNode;
  state?: "ready" | "processing";
  badge?: ReactNode;
  onZoom?: () => void;
}) {
  const w = useKitV2Text().media;
  // the file that did not open — a new src starts clean without an effect
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !!src && failedSrc === src;
  const missing = !src;
  const word = state === "processing" ? w.processing : failed ? w.failed : missing ? w.missing : null;
  return (
    <figure className={`cd-media is-${fit}${word ? " is-placeholder" : ""}`}>
      <div className="cd-media__box" style={{ aspectRatio: ratio }}>
        {word ? (
          <span className="cd-media__placeholder"><Icon name={failed ? "alert" : state === "processing" ? "hourglass" : "image"} size={22} /><span>{word}</span></span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- the Desk shows the files of the media library as they are stored
          <img src={src!} alt={alt} loading="lazy" decoding="async" onError={() => setFailedSrc(src ?? null)} />
        )}
        {badge ? <span className="cd-media__badge">{badge}</span> : null}
        {onZoom && !word ? <button type="button" className="cd-media__zoom" onClick={onZoom} aria-label={`${w.zoom}: ${alt}`}><Icon name="external" size={16} /></button> : null}
      </div>
      {caption ? <figcaption className="cd-media__caption">{caption}</figcaption> : null}
    </figure>
  );
}

const SHEET = { landscape: { width: 1123, height: 794 }, portrait: { width: 794, height: 1123 } };

/**
 * A page of a document (an offer, a proposal, a technical sheet) shown as an A4 sheet: the page is laid out at its own size (A4 at 96 dpi)
 * and scaled to the width it has — what the employee sees is the page, not a reflowed web layout. The PDF itself is printed elsewhere.
 */
export function PageFrame({ orientation = "landscape", page, total, label, children }: {
  orientation?: "landscape" | "portrait";
  page?: number;
  total?: number;
  label?: string;
  children: ReactNode;
}) {
  const w = useKitV2Text().page;
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const size = SHEET[orientation];
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / size.width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [size.width]);
  return (
    <figure className={`cd-page is-${orientation}`} aria-label={label ?? w.sheet}>
      <div className="cd-page__sheet" ref={box} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
        <div className="cd-page__content" style={{ width: size.width, height: size.height, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}>
          {children}
        </div>
      </div>
      {page !== undefined && total !== undefined ? <figcaption className="cd-page__number">{w.of(page, total)}</figcaption> : null}
    </figure>
  );
}

/* ================================ the funnel board ================================ */

/** One stage in the board's navigation strip — the same order as the columns. */
export type KanbanNavItem = { title: string; count: number; outcome?: KanbanOutcome };
const kanbanColumns = (board: HTMLElement | null) => [...(board?.querySelector(".cd-kanban__track")?.children ?? [])] as HTMLElement[];

/**
 * The board of the funnel: columns side by side, scrolled sideways (focusable, so the keyboard scrolls it too). With `nav` (one item a
 * column, in their order) a strip above it moves the board: ‹ › one column, a stage's label straight to its column; the first visible
 * column is marked. Without `nav` the board is exactly as before.
 */
export function KanbanBoard({ label, children, nav }: { label: string; children: ReactNode; nav?: KanbanNavItem[] }) {
  const w = useKitV2Text().board;
  const boardRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLOListElement>(null);
  const [view, setView] = useState({ current: 0, atEnd: false });
  const hasNav = Boolean(nav && nav.length);

  useEffect(() => {
    const board = boardRef.current;
    if (!board || !hasNav) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const left = board.getBoundingClientRect().left + 24;
        const index = Math.max(0, kanbanColumns(board).findIndex((column) => column.getBoundingClientRect().right > left));
        const atEnd = board.scrollLeft + board.clientWidth >= board.scrollWidth - 2;
        setView((was) => (was.current === index && was.atEnd === atEnd ? was : { current: index, atEnd }));
      });
    };
    measure();
    board.addEventListener("scroll", measure, { passive: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resize?.observe(board);
    return () => { cancelAnimationFrame(frame); board.removeEventListener("scroll", measure); resize?.disconnect(); };
  }, [hasNav]);

  // the marked stage stays visible in the strip (it scrolls by itself on a phone) — the strip only, never the page
  useEffect(() => {
    const strip = stripRef.current;
    const item = strip?.children[view.current] as HTMLElement | undefined;
    if (!strip || !item || strip.scrollWidth <= strip.clientWidth) return;
    const left = item.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + item.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: Math.max(0, left - 8) });
  }, [view]);

  const go = (index: number) => {
    const board = boardRef.current;
    const list = kanbanColumns(board);
    const column = list[Math.min(list.length - 1, Math.max(0, index))];
    if (!board || !column) return;
    const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const offset = column.getBoundingClientRect().left - board.getBoundingClientRect().left;
    board.scrollTo({ left: board.scrollLeft + offset - 4, behavior: still ? "auto" : "smooth" });
  };

  const board = (
    <div className="cd-kanban" role="region" aria-label={label} tabIndex={0} ref={boardRef}>
      <p className="cd-visually-hidden">{w.scrollHint}</p>
      <div className="cd-kanban__track">{children}</div>
    </div>
  );
  if (!nav || !hasNav) return board;
  return (
    <div className="cd-kanban-wrap">
      <nav className="cd-kanban__nav" aria-label={w.stages}>
        <button type="button" className="cd-iconbtn cd-kanban__arrow" onClick={() => go(view.current - 1)} disabled={view.current === 0} aria-label={w.prevStage}><Icon name="chevronLeft" /></button>
        <ol className="cd-kanban__steps" ref={stripRef}>
          {nav.map((item, index) => (
            <li key={`${index}-${item.title}`}>
              <button type="button" className={`cd-kanban__step${index === view.current ? " is-current" : ""}${item.outcome ? " is-outcome" : ""}`} aria-current={index === view.current ? "true" : undefined} onClick={() => go(index)}>
                {item.outcome ? <Icon name={OUTCOME_ICON[item.outcome]} size={14} /> : null}
                <span>{item.title}</span>
                <span className="cd-count">{item.count}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="cd-iconbtn cd-kanban__arrow" onClick={() => go(view.current + 1)} disabled={view.atEnd || view.current >= nav.length - 1} aria-label={w.nextStage}><Icon name="chevronRight" /></button>
      </nav>
      {board}
    </div>
  );
}

export type KanbanOutcome = "won" | "postponed" | "closed" | "disqualified";
const OUTCOME_ICON: Record<KanbanOutcome, IconName> = { won: "checkCircle", postponed: "hourglass", closed: "xCircle", disqualified: "ban" };

/**
 * One stage of the funnel. `step` (1…8, the order of the open stages in the Codex contract) sets the tone of the rule: silver at the
 * start, graphite towards the contract, the brand red only for the last open stage — the same ramp as the funnel of «Главная».
 * `outcome` makes it a terminal lane after the eight stages (contract signed · postponed · closed without a contract · disqualified):
 * a quieter column with the status colour + icon + word, never the funnel ramp.
 */
export function KanbanColumn({ title, count, step = 1, total = 8, outcome, children, footer }: {
  title: string;
  count: number;
  step?: number;
  total?: number;
  outcome?: KanbanOutcome;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const w = useKitV2Text().board;
  const ramp = Math.min(7, Math.max(1, Math.round((step / total) * 7)));
  return (
    <section className={outcome ? `cd-kcol is-outcome is-${outcome}` : `cd-kcol is-tone-${ramp}`} aria-label={`${title}: ${count}`}>
      <header className="cd-kcol__head">
        <h3 className="cd-kcol__title">{outcome ? <Icon name={OUTCOME_ICON[outcome]} size={14} /> : null}{title}</h3>
        <span className="cd-count">{count}</span>
      </header>
      <div className="cd-kcol__list">
        {count === 0 ? <p className="cd-kcol__empty">{w.empty}</p> : children}
      </div>
      {footer ? <div className="cd-kcol__foot">{footer}</div> : null}
    </section>
  );
}

/**
 * What a card of the funnel shows — already the server's values (Codex contract: ownerId → the employee's name, nextAction, nextDue,
 * outcome postponed → returnAt, needsClarification, originKind). The section's adapter maps the record; the card computes nothing but
 * «overdue» from nextDue when the server does not say it.
 */
export type OpportunityCardView = {
  id: string;
  /** the client card's name as the server gives it (the company, or the person when there is no company) */
  client: string;
  /** the contact person when the client is a company — a quieter second line */
  contact?: string | null;
  property: string;
  area?: string | null;
  owner?: string | null;
  nextAction?: string | null;
  nextDue?: number | null;
  overdue?: boolean;
  postponedUntil?: number | null;
  needsClarification?: boolean;
  origin?: "outbound" | "inbound" | "broker" | null;
  /** the forecast rent of the active offer, minor units — never revenue */
  potentialRent?: { minor: number; currency: string } | null;
  /** the source's label from the ONE source dictionary (86) — «999.md», «Сайт», a broker's company; quieter than the origin chip */
  source?: string | null;
  /** the stage's name — for the table and the clarification queue; on the board the column says it, so the board passes nothing */
  stage?: string | null;
  /** the last completed action of the opportunity (its result, one line) — muted, at most two lines */
  lastResult?: { text: string; at: number | null } | null;
};

export function OpportunityCard({ view, onOpen, now }: { view: OpportunityCardView; onOpen?: (id: string) => void; now: number }) {
  const w = useKitV2Text().board;
  const num = useKitNumbers();
  const due = view.nextDue ?? null;
  const overdue = view.overdue ?? (due !== null && due < now);
  const today = due !== null && !overdue && toZoned(due).date === toZoned(now).date;
  const dueLine = view.postponedUntil
    ? <span className="cd-oppcard__due is-postponed"><Icon name="hourglass" size={14} />{w.postponed} {num.stamp(view.postponedUntil)}</span>
    : due !== null
      ? <span className={`cd-oppcard__due${overdue ? " is-overdue" : today ? " is-today" : ""}`}><Icon name={overdue ? "alert" : "clock"} size={14} />{overdue ? w.overdue : today ? w.dueToday : w.due} · {num.stamp(due)}</span>
      : null;
  const body = (
    <>
      {view.stage ? <span className="cd-oppcard__stage"><span className="cd-visually-hidden">{w.stage}: </span>{view.stage}</span> : null}
      <span className="cd-oppcard__top">
        <b className="cd-oppcard__client">{view.client}</b>
        {view.origin ? <span className={`cd-oppcard__origin is-${view.origin}`}>{w.origin[view.origin]}</span> : null}
      </span>
      {view.contact ? <span className="cd-oppcard__contact">{view.contact}</span> : null}
      <span className="cd-oppcard__prop">{view.property}{view.area ? ` · ${view.area}` : ""}</span>
      {view.source ? <span className="cd-oppcard__src">{w.source} · {view.source}</span> : null}
      {view.lastResult ? (
        <span className="cd-oppcard__last">
          <span className="cd-visually-hidden">{w.lastResult}: </span>
          {view.lastResult.at !== null ? <time dateTime={new Date(view.lastResult.at).toISOString()}>{num.stamp(view.lastResult.at)}</time> : null}
          {view.lastResult.text}
        </span>
      ) : null}
      {view.needsClarification ? <span className="cd-oppcard__flag"><Icon name="alert" size={14} />{w.clarify}</span> : null}
      {view.nextAction ? <span className="cd-oppcard__next"><span className="cd-visually-hidden">{w.next}: </span>{view.nextAction}</span> : null}
      {view.potentialRent ? (
        <span className="cd-oppcard__money"><span className="cd-visually-hidden">{w.potential}: </span>{num.money(view.potentialRent.minor, view.potentialRent.currency)} <small>{w.perMonth}</small></span>
      ) : null}
      <span className="cd-oppcard__foot">
        {dueLine}
        {view.owner ? <span className="cd-oppcard__owner"><Avatar name={view.owner} size="sm" /><span><span className="cd-visually-hidden">{w.owner}: </span>{view.owner}</span></span> : null}
      </span>
    </>
  );
  const className = `cd-oppcard${overdue ? " is-overdue" : ""}${view.needsClarification ? " is-clarify" : ""}`;
  return onOpen
    ? <button type="button" className={className} onClick={() => onOpen(view.id)}>{body}</button>
    : <article className={className}>{body}</article>;
}

/* ------------------------------------------------------------------ */
/* Tab rails — every .cd-tabs that does not fit (OWNER «PRODUCT EXCELLENCE» A4, 11.12.2026)                                            */
/* ------------------------------------------------------------------ */
/**
 * useTabRails — called once by the Desk shell. On a phone every tab row (.cd-tabs) scrolls sideways in one line (CSS); this hook keeps
 * the selected tab in view when it changes (and when a row first appears) and marks which side still has tabs (data-more="l" · "r" ·
 * "lr") so the CSS fades that edge. It never moves the page vertically and never fights the visitor's own scrolling: a row is scrolled
 * only when its selected tab changes.
 */
export function useTabRails() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof MutationObserver === "undefined") return;
    const bound = new WeakSet<HTMLElement>();
    const lastActive = new WeakMap<HTMLElement, Element | null>();
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const mark = (row: HTMLElement) => {
      const max = row.scrollWidth - row.clientWidth;
      if (max <= 1) { row.removeAttribute("data-more"); return; }
      const side = (row.scrollLeft > 1 ? "l" : "") + (row.scrollLeft < max - 1 ? "r" : "");
      if (side) row.setAttribute("data-more", side); else row.removeAttribute("data-more");
    };
    const reveal = (row: HTMLElement, tab: Element) => {
      if (row.scrollWidth - row.clientWidth <= 1) return;
      const r = row.getBoundingClientRect();
      const a = tab.getBoundingClientRect();
      const pad = 40; // the width of the faded edge
      let left = row.scrollLeft;
      if (a.left < r.left + pad) left += a.left - r.left - pad;
      else if (a.right > r.right - pad) left += a.right - r.right + pad;
      else return;
      row.scrollTo({ left: Math.max(0, left), behavior: reduce?.matches ? "auto" : "smooth" });
    };
    const scan = () => {
      document.querySelectorAll<HTMLElement>(".cd .cd-tabs").forEach((row) => {
        if (!bound.has(row)) {
          bound.add(row);
          row.addEventListener("scroll", () => mark(row), { passive: true });
        }
        const active = row.querySelector('[aria-selected="true"], [aria-current="page"], [aria-current="true"]');
        // remembered only once the row really overflows: a row scanned before its layout settles is revealed on the next scan
        if (active && lastActive.get(row) !== active && row.scrollWidth - row.clientWidth > 1) { lastActive.set(row, active); reveal(row, active); }
        mark(row);
      });
    };
    let frame = 0;
    const later = () => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; scan(); }); };
    const observer = new MutationObserver(later);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-selected", "aria-current"] });
    window.addEventListener("resize", later);
    scan();
    // fonts and late styles change the widths after the first paint
    const settle = window.setTimeout(later, 600);
    document.fonts?.ready.then(later).catch(() => undefined);
    return () => { window.clearTimeout(settle); observer.disconnect(); window.removeEventListener("resize", later); if (frame) window.cancelAnimationFrame(frame); };
  }, []);
}
