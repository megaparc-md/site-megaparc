"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/commercial-desk/icons";
import { Drawer } from "@/components/commercial-desk/cards";
import { DataStatusLabel, type DataStatusView } from "@/components/commercial-desk/cards-v2";
import { deskHref, openLink, type DeskLink } from "@/components/commercial-desk/nav-state";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { setAddress, useHash, useQuery } from "@/components/visit-planner/use-store";

/**
 * COMMERCIAL DESK — the «INTERACTIVE DASHBOARD & DRILL-DOWN» mechanism of the kit (OWNER R2, 10.12.2026; docs/DESK_DESIGN_SYSTEM.md §6).
 * ONE way for every section (0b funnel · 86 partners, marketing, finance · 6f analytics · 22 content) to go from a figure to its records:
 *
 *  - quick look: `useDrill(id)` + `<DrillPanel>` — the records behind the figure in a side panel (a sheet on a phone), addressed in the
 *    query (`drill=<id>`), so «Назад» of the browser closes it and a reload keeps it; the panel's `count` must equal the figure's `total`;
 *  - full work: `linkTo(link)` — the section with its filters set; the shared filters of the page left (period · property · employee ·
 *    source) travel with it unless the link sets its own, and the section shows «Назад: <page>», which restores the earlier address,
 *    its filters and the scroll position.
 *
 * A part never calls the server: after an action inside the panel the section re-reads the server and passes `refreshing` meanwhile —
 * the panel keeps its rows (dimmed) instead of flashing empty.
 */

/** the filters a figure's page shares with the sections it leads to (nav-state common keys) */
export const CARRY_KEYS = ["days", "object", "staff", "source"] as const;
export type CarryKey = (typeof CARRY_KEYS)[number];

/** the query keys of the drill-down — cleared with the views when the employee moves to another section from the navigation */
export const DRILL_KEYS: Record<string, null> = { drill: null };

const RETURN = "cd:return";
type ReturnPoint = { to: string; hash: string; search: string; scrollY: number; label: string };

function readReturns(): ReturnPoint[] {
  try {
    const raw = window.sessionStorage.getItem(RETURN);
    const list = raw ? (JSON.parse(raw) as ReturnPoint[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
function writeReturns(list: ReturnPoint[]) {
  try {
    window.sessionStorage.setItem(RETURN, JSON.stringify(list.slice(-5)));
  } catch {
    /* a private window without storage: the return link is simply not offered */
  }
}

/** the link with the shared filters of the current address added (the link's own filters win) */
export function withCarried(link: DeskLink, carry: readonly CarryKey[] = CARRY_KEYS): DeskLink {
  if (typeof window === "undefined") return link;
  const here = new URLSearchParams(window.location.search);
  const filters: Record<string, string> = { ...(link.filters ?? {}) };
  for (const key of carry) {
    const value = here.get(key);
    if (value !== null && value !== "" && !(key in filters)) filters[key] = value;
  }
  return { section: link.section, filters };
}

/**
 * Open a section from a figure, a chart row or a drill-down row: the section with its filters, the shared filters carried, the drill-down
 * closed; `from` (the name of the page left, e.g. «Главная») makes the section offer «Назад: Главная».
 * @example linkTo({ section: "tasks", filters: { overdue: "1" } }, { from: t.nav.today })
 */
export function linkTo(link: DeskLink, options: { from?: string; carry?: readonly CarryKey[] } = {}) {
  const target = withCarried(link, options.carry);
  if (options.from) {
    const point: ReturnPoint = { to: target.section, hash: window.location.hash.replace(/^#/, ""), search: window.location.search, scrollY: window.scrollY, label: options.from };
    writeReturns([...readReturns().filter((item) => item.to !== target.section), point]);
  }
  openLink(target, DRILL_KEYS);
  window.requestAnimationFrame(() => window.scrollTo(0, 0));
}

/** the href of the same link (an <a> keeps «open in a new tab»); the click itself should call linkTo */
export function linkHref(link: DeskLink): string {
  return deskHref(withCarried(link));
}

/** the way back to the page the employee came from, when this section was opened by linkTo({ from }) */
export function useReturnPoint(): { label: string; back: () => void } | null {
  const hash = useHash().replace(/^#/, "");
  const [list, setList] = useState<ReturnPoint[]>([]);
  useEffect(() => {
    // the stack lives in this tab's sessionStorage — read after the address changes (never during the server render)
    const id = window.setTimeout(() => setList(readReturns()), 0);
    return () => window.clearTimeout(id);
  }, [hash]);
  const point = [...list].reverse().find((item) => item.to === hash) ?? null;
  const back = useCallback(() => {
    if (!point) return;
    writeReturns(readReturns().filter((item) => item !== point && !(item.to === point.to && item.label === point.label)));
    const now = new URLSearchParams(window.location.search);
    const query: Record<string, string | null> = {};
    for (const key of now.keys()) query[key] = null;
    for (const [key, value] of new URLSearchParams(point.search)) query[key] = value;
    setAddress({ hash: point.hash, query, push: true });
    // the page grows as its sections render: try the position again until it can be reached (≤ 1 s)
    let tries = 0;
    const restore = () => {
      window.scrollTo(0, point.scrollY);
      if (Math.abs(window.scrollY - point.scrollY) > 2 && tries++ < 20) window.setTimeout(restore, 50);
    };
    window.requestAnimationFrame(restore);
  }, [point]);
  return point ? { label: point.label, back } : null;
}

/** «← Назад: Главная» — rendered once at the top of a section that was opened from another page's figure */
export function ReturnLink() {
  const w = useKitR2Text().drill;
  const point = useReturnPoint();
  if (!point) return null;
  return (
    <button type="button" className="cd-return" onClick={point.back}>
      <Icon name="arrowLeft" size={16} />
      <span>{w.back(point.label)}</span>
    </button>
  );
}

/**
 * The drill-down of one figure, addressed in the query: `open` while `drill=<id>`; `show()` adds a step to the history (so «Назад»
 * closes the panel), `hide()` corrects the address in place.
 * @example const overdue = useDrill("exec.overdue"); <KpiCard … onOpen={overdue.show} />{overdue.open ? <DrillPanel … onClose={overdue.hide} /> : null}
 */
export function useDrill(id: string): { open: boolean; show: () => void; hide: () => void } {
  const query = useQuery();
  const open = useMemo(() => new URLSearchParams(query).get("drill") === id, [query, id]);
  const show = useCallback(() => setAddress({ query: { drill: id }, push: true }), [id]);
  const hide = useCallback(() => setAddress({ query: { drill: null } }), []);
  return { open, show, hide };
}

/**
 * DrillPanel — the records behind one figure, beside the page (a sheet on a phone). The head says what was opened and how many records
 * it holds: `count` = the rows shown, `total` = the figure on the card — when the employee's rights hide some records the panel says so,
 * it never shows a different number silently. `full` opens the section with the same filters (linkTo, with the way back).
 */
export function DrillPanel({ title, kicker, count, total, status, stamp, onClose, full, refreshing = false, actions, children }: {
  title: string; kicker?: string; count: number; total?: number | null; status?: DataStatusView | null; stamp?: (ms: number) => string;
  onClose: () => void; full?: { link: DeskLink; section: string; from: string }; refreshing?: boolean; actions?: ReactNode; children: ReactNode;
}) {
  const w = useKitR2Text().drill;
  const missing = typeof total === "number" && total > count ? total : null;
  return (
    <Drawer
      title={title}
      kicker={kicker}
      onClose={onClose}
      size="lg"
      head={
        <p className="cd-drill__count">
          <b>{w.records(missing ?? count)}</b>
          {status ? <DataStatusLabel status={status} stamp={stamp} compact /> : null}
        </p>
      }
    >
      <div className={`cd-drill${refreshing ? " is-refreshing" : ""}`} aria-busy={refreshing || undefined}>
        {refreshing ? <p className="cd-drill__note" role="status">{w.refreshing}</p> : null}
        {missing !== null ? <p className="cd-drill__note">{w.partial(count, missing)}</p> : null}
        {count ? children : <p className="cd-muted">{w.empty}</p>}
        {full || actions ? (
          <div className="cd-drill__foot">
            {actions}
            {full ? (
              <a
                className="cd-btn is-secondary"
                href={linkHref(full.link)}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  linkTo(full.link, { from: full.from });
                }}
              >
                <span>{w.openSection(full.section)}</span>
                <Icon name="arrowRight" size={16} />
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}

/** one record of a drill-down: what it is, who answers for it, by when, why — and what can be done now (only when the rights allow) */
export type DrillItem = {
  id: string;
  title: string;
  /** a quiet line under the title: the property, the client, the stage … */
  meta?: ReactNode;
  /** the figure of the record (a sum, an area) — bold */
  amount?: string;
  due?: { text: string; late?: boolean };
  owner?: string;
  reason?: string;
  duration?: string;
  status?: ReactNode;
  /** opens the record itself (its card) */
  onOpen?: () => void;
  /** an action allowed to this employee (Подтвердить · Назначить …) — pass it only when the server's rights allow it */
  action?: ReactNode;
};

export function DrillList({ items, label }: { items: DrillItem[]; label?: string }) {
  const w = useKitR2Text().drill;
  return (
    <ul className="cd-drill__list" aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className="cd-drill__item">
          <div className="cd-drill__main">
            {item.onOpen ? (
              <button type="button" className="cd-drill__title" onClick={item.onOpen}>{item.title}<Icon name="arrowRight" size={14} /></button>
            ) : (
              <span className="cd-drill__title">{item.title}</span>
            )}
            {item.meta ? <span className="cd-drill__meta">{item.meta}</span> : null}
            {item.owner || item.reason || item.duration ? (
              <dl className="cd-drill__facts">
                {item.owner ? <div><dt>{w.owner}</dt><dd>{item.owner}</dd></div> : null}
                {item.reason ? <div><dt>{w.reason}</dt><dd>{item.reason}</dd></div> : null}
                {item.duration ? <div><dt>{w.duration}</dt><dd>{item.duration}</dd></div> : null}
              </dl>
            ) : null}
          </div>
          <div className="cd-drill__side">
            {item.amount ? <b className="cd-drill__amount">{item.amount}</b> : null}
            {item.due ? (
              <span className={`cd-drill__due${item.due.late ? " is-late" : ""}`}>
                {item.due.late ? <Icon name="alert" size={14} /> : <Icon name="clock" size={14} />}
                <span>{item.due.text}</span>
                {item.due.late ? <span className="cd-visually-hidden">{w.late}</span> : null}
              </span>
            ) : null}
            {item.status}
            {item.action ? <span className="cd-drill__action">{item.action}</span> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
