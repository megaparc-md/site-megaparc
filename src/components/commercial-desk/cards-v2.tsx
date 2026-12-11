"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { useKitText, type KitText } from "@/components/commercial-desk/kit-text";
import type { SlotState } from "@/components/commercial-desk/dashboard";

/**
 * COMMERCIAL DESK — the card kit of the Desk v2 (ONE design system, 10.12.2026). The first slice, for «Маркетинг и финансы» (86):
 * DataStatusLabel · KpiCard · ExecutionBar · FinancialCard · CampaignCard, the data-status types and the number formats of the kit.
 *
 * The contract, for every module that uses the kit:
 *  · the kit SHOWS, the module DECIDES: the props are display values (formatted text, minor units + currency, the server's dataStatus) —
 *    never a module's own record type; a module maps its data onto the props and never restyles a card;
 *  · every figure carries the server's `dataStatus { status, reason, asOf }` (server/assistant/src/data-status.ts) — the kit words it
 *    from ONE dictionary (kit-text.ts) and never guesses it from the value: a missing figure is said in words, never drawn as 0 or «—»;
 *    a confirmed 0 is drawn as 0 and marked «подтверждено»; a stale figure keeps its value and says when it was read; a real but
 *    incomplete value (a qualifier: thresholded · sampled · partial · incomplete) keeps its value and says so;
 *  · a status is always icon + word, never colour alone; money is right-aligned tabular, one currency a figure, never a sum of two;
 *  · percentages come from the server (executionPct, deviationPct) — the kit never computes a percentage the server gives;
 *  · the way to the details: `onOpen` (V2-1 builds it from the link contract `{ section, filters }`).
 */

/* ------------------------------------------------------------------ */
/* the data status — the server's five values                          */
/* ------------------------------------------------------------------ */
export const DATA_STATUSES = ["confirmed", "zero", "no_data", "off", "stale"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];
/** the field every figure of the Desk carries, the same everywhere (asOf = ms UTC of the reading or the record) */
export type DataStatusView = { status: DataStatus; reason: string | null; asOf: number | null };

const isDataStatus = (value: unknown): value is DataStatus => typeof value === "string" && (DATA_STATUSES as readonly string[]).includes(value);

/** a status from the wire: an unknown value is «no_data», never «confirmed» */
export function normalizeStatus(status: DataStatusView | null | undefined): DataStatusView {
  if (!status || !isDataStatus(status.status)) return { status: "no_data", reason: status?.reason ?? null, asOf: status?.asOf ?? null };
  return status;
}

/** the status of a figure the Desk computes itself from its own record (no server status): null = no data, 0 = a confirmed zero */
export function ownStatus(value: number | null | undefined, asOf: number | null = null): DataStatusView {
  if (value === null || value === undefined || !Number.isFinite(value)) return { status: "no_data", reason: null, asOf };
  return { status: value === 0 ? "zero" : "confirmed", reason: null, asOf };
}

/** whether the figure has a value to draw (confirmed · zero · stale) */
export const carriesValue = (status: DataStatusView) => status.status === "confirmed" || status.status === "zero" || status.status === "stale";

/**
 * What a card draws for one figure — the ONE rule of the kit: the status decides, never the value.
 *  · a value with confirmed / zero / stale → the value; a zero without a formatted value → «0»;
 *  · confirmed / stale without a value (a module's slip) → no_data — never the word «Подтверждено» in the figure's place;
 *  · no_data / off → no value, even when one is given.
 * Without a server status: `raw` (a number the Desk counts itself) gives ownStatus(raw); otherwise a given value is confirmed.
 */
export function resolveFigure(value: ReactNode | null | undefined, status?: DataStatusView | null, raw?: number | null): { status: DataStatusView; shown: ReactNode | null } {
  const empty = value === null || value === undefined;
  const s = status ? normalizeStatus(status) : raw !== undefined ? ownStatus(raw) : ownStatus(empty ? null : 1);
  if (!carriesValue(s)) return { status: s, shown: null };
  if (!empty) return { status: s, shown: value };
  if (s.status === "zero") return { status: s, shown: "0" };
  return { status: { status: "no_data", reason: null, asOf: s.asOf }, shown: null };
}

/**
 * The client state of a SourceSlot from a data status — the one mapping of the Desk:
 * confirmed → ok · zero → zero · no_data → no_data · off + not_connected → not_configured · off + any other reason → disabled · stale → stale.
 * `loading` and `error` belong to the client (the request), never to the server's status.
 */
export function slotStateOf(status: DataStatusView | null | undefined): SlotState {
  const s = normalizeStatus(status);
  switch (s.status) {
    case "confirmed": return "ok";
    case "zero": return "zero";
    case "stale": return "stale";
    case "off": return s.reason === null || s.reason === "not_connected" ? "not_configured" : "disabled";
    default: return "no_data";
  }
}

/* ------------------------------------------------------------------ */
/* the number formats of the kit                                       */
/* ------------------------------------------------------------------ */
const NBSP = " ";
const MINUS = "−";

/**
 * The kit's numbers in the Desk's language: money from minor units (cents only when there are cents), percentages as the server gives
 * them (72.4 → «72,4 %»), signed variants with a real minus. Times in Europe/Chisinau — the Desk's one time zone.
 */
export function useKitNumbers() {
  const intl = useDeskText().intl;
  return useMemo(() => {
    const cents = new Intl.NumberFormat(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const whole = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 });
    const tenth = new Intl.NumberFormat(intl, { maximumFractionDigits: 1 });
    const stampFormat = new Intl.DateTimeFormat(intl, { timeZone: "Europe/Chisinau", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const amount = (minor: number) => (Math.abs(minor) % 100 === 0 ? whole.format(Math.abs(minor) / 100) : cents.format(Math.abs(minor) / 100));
    const sign = (value: number) => (value > 0 ? "+" : value < 0 ? MINUS : "");
    return {
      /** 1 250 000 MDL · 1 250 000,50 MDL (minor units in, a no-break space before the currency) */
      money: (minor: number, currency: string) => `${minor < 0 ? MINUS : ""}${amount(minor)}${NBSP}${currency}`,
      /** +12 500 MDL · −3 000 MDL · 0 MDL */
      moneySigned: (minor: number, currency: string) => `${sign(minor)}${amount(minor)}${NBSP}${currency}`,
      /** 72,4 % (the value is already in per cent) */
      pct: (value: number) => `${value < 0 ? MINUS : ""}${tenth.format(Math.abs(value))}${NBSP}%`,
      /** +4,5 % · −12 % */
      pctSigned: (value: number) => `${sign(value)}${tenth.format(Math.abs(value))}${NBSP}%`,
      number: (value: number) => `${value < 0 ? MINUS : ""}${whole.format(Math.abs(value))}`,
      /** «10.12.2026, 14:30» in Europe/Chisinau */
      stamp: (ms: number) => stampFormat.format(new Date(ms)),
    };
  }, [intl]);
}
export type KitNumbers = ReturnType<typeof useKitNumbers>;

/* ------------------------------------------------------------------ */
/* DataStatusLabel                                                     */
/* ------------------------------------------------------------------ */
type Words = { kind: "confirmed" | "qualified" | "zero" | "no_data" | "off" | "stale"; icon: IconName; word: string; detail: string | null };

/** the words of a data status: the reason's words when the kit knows the reason, the status word otherwise — never the raw code */
export function statusWords(k: KitText, raw: DataStatusView | null | undefined, stamp: (ms: number) => string): Words {
  const s = normalizeStatus(raw);
  const known = s.reason ? k.reason[s.reason] ?? null : null;
  const read = s.asOf !== null ? k.readAt(stamp(s.asOf)) : null;
  switch (s.status) {
    case "confirmed":
      // a reason on a confirmed value is a qualifier: the value is real but incomplete
      return s.reason ? { kind: "qualified", icon: "note", word: known ?? k.reason.incomplete, detail: null } : { kind: "confirmed", icon: "check", word: k.status.confirmed, detail: null };
    case "zero":
      return { kind: "zero", icon: "checkCircle", word: k.status.zero, detail: s.reason ? known ?? k.reason.incomplete : null };
    case "stale":
      return { kind: "stale", icon: "clock", word: k.status.stale, detail: read ?? (s.reason && s.reason !== "stale" ? known : null) };
    case "off":
      return { kind: "off", icon: "lock", word: known ?? k.status.off, detail: null };
    default:
      return { kind: "no_data", icon: "dot", word: known ?? k.status.no_data, detail: read };
  }
}

/**
 * DataStatusLabel — the data status of one figure in words: icon + word (+ the detail: when it was read, or the qualifier).
 *  · confirmed without a qualifier → nothing (a normal figure needs no mark), unless `always`;
 *  · `compact` → the word only (the detail stays for screen readers and in the title).
 * @example <DataStatusLabel status={figure.dataStatus} />
 * @example <DataStatusLabel status={budget.planFact.dataStatus} always />
 */
export function DataStatusLabel({ status, always, compact, stamp }: { status: DataStatusView | null | undefined; always?: boolean; compact?: boolean; stamp?: (ms: number) => string }) {
  const k = useKitText();
  const n = useKitNumbers();
  const w = statusWords(k, status, stamp ?? n.stamp);
  if (w.kind === "confirmed" && !always) return null;
  return (
    <span className={`cd-dstatus is-${w.kind}`} title={compact && w.detail ? `${w.word} · ${w.detail}` : undefined}>
      <Icon name={w.icon} size={14} />
      <span className="cd-dstatus__word">{w.word}</span>
      {w.detail ? <span className={compact ? "cd-visually-hidden" : "cd-dstatus__detail"}>{compact ? ` · ${w.detail}` : w.detail}</span> : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* ValueKind — what a figure IS (OWNER «PRODUCT EXCELLENCE» §5)        */
/* ------------------------------------------------------------------ */
/**
 * The kinds of a value, the same in every section: a confirmed fact · a contractual value · a forecast · a plan · an external estimate ·
 * no data. Orthogonal to the data status above (which says whether a figure is there and fresh): the kind says what the figure is.
 * Each kind has a word and a mark of its own shape (● fact · ■ contract · ◐ forecast · ◎ plan · globe external · – none) — never colour
 * alone. The figure itself follows the independent audit of 11.12.2026 (P0-1): a fact and a contract in #222222; a forecast and an
 * external estimate in graphite with «≈»; a plan in graphite; no data as «— нет данных», never 0 and never the weight of a value.
 * A fact needs no mark where it stands among figures (KpiCard, KpiStrip): the other kinds are marked.
 */
export const VALUE_KINDS = ["fact", "contract", "forecast", "plan", "external", "none"] as const;
export type ValueKind = (typeof VALUE_KINDS)[number];

/**
 * ValueKindTag — the kind of one value: mark + word (the explanation in the title). `compact` keeps the mark only (the word stays for
 * screen readers) — use it in dense tables, with a <ValueKindLegend> above them.
 * @example <ValueKindTag kind="forecast" />
 */
export function ValueKindTag({ kind, compact }: { kind: ValueKind; compact?: boolean }) {
  const k = useKitText();
  return (
    <span className={`cd-vkind is-${kind}${compact ? " is-compact" : ""}`} title={k.kind.note[kind]}>
      {kind === "external" ? <Icon name="globe" size={12} className="cd-vkind__mark" /> : <i className="cd-vkind__mark" aria-hidden="true" />}
      <span className={compact ? "cd-visually-hidden" : "cd-vkind__word"}>{k.kind.word[kind]}</span>
    </span>
  );
}

/**
 * KindValue — a figure with its kind, inline (a table cell, a fact row). A missing value (null / undefined or kind "none") is said in
 * words — «Нет данных» — never 0 or «—»; a real zero is a value: pass "0".
 * @example <KindValue value={n.money(rent, "EUR")} kind="contract" />
 */
export function KindValue({ value, kind, unit, compact }: { value: ReactNode | null | undefined; kind: ValueKind; unit?: string; compact?: boolean }) {
  const k = useKitText();
  const absent = value === null || value === undefined || value === "" || kind === "none";
  if (absent) return <span className="cd-kvalue is-none" title={k.kind.note.none}><span className="cd-kvalue__dash" aria-hidden="true">—</span><span>{k.kind.word.none}</span></span>;
  return (
    <span className={`cd-kvalue is-${kind}`}>
      <b className="cd-kvalue__figure">{approximate(kind) ? <span className="cd-approx" aria-hidden="true">≈</span> : null}{value}</b>
      {unit ? <span className="cd-kvalue__unit">{unit}</span> : null}
      <ValueKindTag kind={kind} compact={compact} />
    </span>
  );
}

/** a forecast and an external estimate are approximate: «≈» before the figure (the word of the kind says it to screen readers) */
const approximate = (kind: ValueKind | undefined) => kind === "forecast" || kind === "external";

/** ValueKindLegend — the marks a block uses, once, above a table with compact tags */
export function ValueKindLegend({ kinds = VALUE_KINDS }: { kinds?: readonly ValueKind[] }) {
  const k = useKitText();
  return (
    <p className="cd-vlegend">
      <span className="cd-vlegend__title">{k.kind.legend}</span>
      {kinds.map((kind) => <ValueKindTag key={kind} kind={kind} />)}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* KpiCard                                                             */
/* ------------------------------------------------------------------ */
export type KpiDelta = { text: string; tone: "up" | "down" | "flat" | "attention" };

/**
 * KpiCard — one key figure of a section or of «Главная», with its data status and the way to its details.
 * Props:
 *  · `value` — the formatted figure (text or nodes); drawn only when the status carries a value (confirmed · zero · stale) — for no_data
 *    and off the card says the status in words in the figure's place and never draws 0 or «—»;
 *  · `unit` — a unit in its own box after the figure («м²», «%») — never overlapping it;
 *  · `status` — the server's dataStatus of the main figure; omit it only for a figure the Desk counts from its own record (then
 *    `ownStatus(number)` is assumed from `raw`, or confirmed when a value is given and `raw` is not);
 *  · `note` — how it is counted / for which period, one short line; `delta` — a comparison line with its tone given, never guessed;
 *  · `loading` — a quiet skeleton while the source answers; `onOpen` — the whole card becomes the button to the details;
 *  · `tone` — "attention" when the figure breaks a threshold (a risk above zero): a red rule on the card, the words say why;
 *  · `kind` — what the figure is (fact · contract · forecast · plan · external), said under the figure (ValueKindTag).
 * One card a cell: four in a row at 1440, two at 390 (`.cd-kgrid`).
 * @example <KpiCard icon="inbox" label="Обращения · 30 дней" value={n.number(42)} status={m.dataStatus} note="Все каналы" onOpen={() => open(m.link)} />
 */
export function KpiCard({ label, icon, value, unit, raw, status, note, delta, loading, onOpen, stamp, tone, kind }: {
  label: string; icon: IconName; value: ReactNode | null; unit?: string; raw?: number | null; status?: DataStatusView | null;
  note?: ReactNode; delta?: KpiDelta | null; loading?: boolean; onOpen?: () => void; stamp?: (ms: number) => string; tone?: "attention"; kind?: ValueKind;
}) {
  const k = useKitText();
  const n = useKitNumbers();
  const { status: s, shown } = resolveFigure(value, status, raw);
  const w = statusWords(k, s, stamp ?? n.stamp);
  const drawn = !loading && shown !== null;
  // the figure's length in characters (and the unit's room beside it) — the CSS fits a long figure to the card instead of breaking it
  const approx = approximate(kind);
  const fit = typeof shown === "string" || typeof shown === "number" ? { chars: Math.max(String(shown).length + (approx ? 2 : 0), 1), unit: unit ? `${(unit.length * .55 + .3).toFixed(2)}rem` : "0rem" } : null;
  const body = (
    <>
      <span className="cd-kcard__top">
        <span className="cd-kcard__icon"><Icon name={icon} size={18} /></span>
        <span className="cd-kcard__label">{label}</span>
        {onOpen ? <span className="cd-kcard__go" aria-hidden="true"><Icon name="arrowRight" size={16} /></span> : null}
      </span>
      {loading ? (
        <span className="cd-kcard__skeleton"><span className="cd-visually-hidden">{k.status.no_data}</span></span>
      ) : drawn ? (
        <span className="cd-kcard__figure">
          <b className={`cd-kcard__value${fit ? " is-fit" : ""}`} style={fit ? ({ "--cd-fit": fit.chars, "--cd-fit-unit": fit.unit } as CSSProperties) : undefined}>{approx ? <span className="cd-approx" aria-hidden="true">≈</span> : null}{shown}</b>
          {unit ? <span className="cd-kcard__unit">{unit}</span> : null}
        </span>
      ) : (
        <span className="cd-kcard__absent"><Icon name={w.icon} size={16} /><span>{w.word}</span></span>
      )}
      {/* a drawn 0 is a confirmed zero by the kit's rule — no «0 — подтверждено» beside it (audit P1-10) */}
      {drawn && s.status !== "zero" ? <DataStatusLabel status={s} stamp={stamp} /> : !loading && !drawn && w.detail ? <span className="cd-kcard__note">{w.detail}</span> : null}
      {drawn && kind && kind !== "none" && kind !== "fact" ? <ValueKindTag kind={kind} /> : null}
      {note ? <span className="cd-kcard__note">{note}</span> : null}
      {delta && drawn ? <span className={`cd-kcard__delta is-${delta.tone}`}><Icon name={delta.tone === "attention" ? "alert" : delta.tone === "flat" ? "dot" : "arrowRight"} size={14} className={`cd-kcard__trend is-${delta.tone}`} /><span>{delta.text}</span></span> : null}
    </>
  );
  const className = `cd-kcard is-${loading ? "loading" : drawn ? w.kind : w.kind === "off" ? "off" : "no_data"}${tone && drawn ? ` is-${tone}` : ""}${kind && drawn ? ` is-kind-${kind}` : ""}`;
  return onOpen
    ? <button type="button" className={className} onClick={onOpen} aria-busy={loading || undefined}>{body}</button>
    : <div className={className} aria-busy={loading || undefined}>{body}</div>;
}

/* ------------------------------------------------------------------ */
/* KpiStrip · ZeroLine — the figures without cards (audit P0-2)        */
/* ------------------------------------------------------------------ */
export type KpiStripItem = {
  key?: string; label: string; value: ReactNode | null; unit?: string; raw?: number | null; status?: DataStatusView | null;
  kind?: ValueKind; note?: ReactNode; delta?: KpiDelta | null; onOpen?: () => void;
};

/**
 * KpiStrip — the key figures of a page in ONE band, without cards: 3–5 numbers at 40 px divided by hairlines, each with its label, its
 * note (period, how it is counted) and its kind (a fact unmarked; forecast / external with «≈» in graphite). A figure without a value says
 * so in words («— Нет данных»), never 0. A cell with `onOpen` is the button to its details — the whole cell, no arrow.
 * Use it for the figures a page is about; KpiCard stays for the signals that need an action (and only above zero).
 * @example <KpiStrip label="Сводка" items={[{ label: "Свободно сейчас", value: "625,7", unit: "м²", kind: "fact" }, { label: "Потенциал в месяц", value: "11 704", unit: "EUR", kind: "forecast" }]} />
 */
export function KpiStrip({ items, label, stamp }: { items: KpiStripItem[]; label?: string; stamp?: (ms: number) => string }) {
  const k = useKitText();
  const n = useKitNumbers();
  return (
    <section className="cd-kstrip" aria-label={label} style={{ "--cd-kstrip-n": Math.max(items.length, 1) } as CSSProperties}>
      {items.map((item, i) => {
        const { status: s, shown } = resolveFigure(item.value, item.status, item.raw);
        const w = statusWords(k, s, stamp ?? n.stamp);
        // a long figure is fitted to its cell (never broken between digits): its length in characters and the room of the unit
        const fit = typeof shown === "string" || typeof shown === "number" ? { "--cd-fit": Math.max(String(shown).length + (approximate(item.kind) ? 2 : 0), 1), "--cd-fit-unit": item.unit ? `${(item.unit.length * .55 + .5).toFixed(2)}rem` : "0rem" } as CSSProperties : undefined;
        const body = (
          <>
            <span className="cd-kstrip__label">{item.label}</span>
            {shown !== null ? (
              <span className="cd-kstrip__figure">
                <b className={`cd-kstrip__value${fit ? " is-fit" : ""}`} style={fit}>{approximate(item.kind) ? <span className="cd-approx" aria-hidden="true">≈</span> : null}{shown}</b>
                {item.unit ? <span className="cd-kstrip__unit">{item.unit}</span> : null}
              </span>
            ) : (
              <span className="cd-kstrip__absent"><span aria-hidden="true">—</span><span>{w.word}</span></span>
            )}
            {shown !== null && item.kind && item.kind !== "fact" && item.kind !== "none" ? <ValueKindTag kind={item.kind} /> : null}
            {item.note ? <span className="cd-kstrip__note">{item.note}</span> : null}
            {item.delta && shown !== null ? <span className={`cd-kstrip__delta is-${item.delta.tone}`}>{item.delta.text}</span> : null}
          </>
        );
        const className = `cd-kstrip__cell${item.kind ? ` is-${item.kind}` : ""}${shown === null ? " is-absent" : ""}`;
        return item.onOpen
          ? <button key={item.key ?? i} type="button" className={className} onClick={item.onOpen}>{body}</button>
          : <div key={item.key ?? i} className={className}>{body}</div>;
      })}
    </section>
  );
}

/**
 * ZeroLine — the signals that stand at zero, folded into one quiet line («В порядке: Просрочено 0 · Без ответа 0») instead of a row of
 * «0» tiles. Each item may open its list.
 */
export function ZeroLine({ title, items }: { title?: string; items: { key?: string; label: string; onOpen?: () => void }[] }) {
  const k = useKitText();
  if (!items.length) return null;
  return (
    <p className="cd-zeros">
      <Icon name="checkCircle" size={16} />
      <span className="cd-zeros__title">{title ?? k.zeros.title}</span>
      {items.map((item, i) => (
        <span key={item.key ?? i} className="cd-zeros__item">
          {item.onOpen ? <button type="button" className="cd-zeros__link" onClick={item.onOpen}>{item.label}</button> : <span>{item.label}</span>}
          <b>0</b>
        </span>
      ))}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* ExecutionBar                                                        */
/* ------------------------------------------------------------------ */
/**
 * ExecutionBar — how much of an approved plan is used: the fact (solid) and the open commitments (hatched) against the plan (the 100 %
 * mark). Past the plan the bar runs to its end and says «выше плана» in words. The percentage is the server's `executionPct`.
 * Without any value (fact and commitments both null) the bar is not drawn — the line says «нет данных».
 * @example <ExecutionBar plan={pf.plan} fact={pf.fact} committed={pf.committed} pct={pf.executionPct} money={(m) => n.money(m, budget.currency)} />
 */
export function ExecutionBar({ plan, fact, committed, pct, money, label }: {
  plan: number; fact: number | null; committed: number | null; pct: number | null; money: (minor: number) => string; label?: string;
}) {
  const k = useKitText();
  const n = useKitNumbers();
  const title = label ?? k.finance.execution;
  const used = (fact ?? 0) + (committed ?? 0);
  if (plan <= 0 || (fact === null && committed === null)) {
    return (
      <div className="cd-exec is-empty">
        <span className="cd-exec__head"><span className="cd-exec__label">{title}</span><span className="cd-exec__pct">{k.status.no_data}</span></span>
      </div>
    );
  }
  const over = used > plan;
  const scale = Math.max(plan, used);
  const width = (value: number) => `${Math.max(0, Math.min(100, (value / scale) * 100))}%`;
  const pctText = pct !== null ? n.pct(pct) : null;
  // with open commitments the line is fact + commitments: it says so (D4) — without them it is the fact against the plan
  const ofText = committed ? k.finance.withCommittedOf(money(used), money(plan)) : k.finance.executionOf(money(used), money(plan));
  const state = over ? k.finance.over : used === plan ? k.finance.onPlan : null;
  return (
    <div className={`cd-exec${over ? " is-over" : ""}`}>
      <span className="cd-exec__head">
        <span className="cd-exec__label">{title}</span>
        <span className="cd-exec__pct">{pctText ?? k.status.no_data}{state ? <span className="cd-exec__state">{over ? <Icon name="alert" size={14} /> : null}{state}</span> : null}</span>
      </span>
      <span
        className="cd-exec__track"
        role="meter"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={Math.max(100, pct ?? 0)}
        aria-valuenow={pct ?? undefined}
        aria-valuetext={[pctText, ofText, state].filter(Boolean).join(" · ")}
      >
        <span className="cd-exec__fact" style={{ width: width(fact ?? 0) }} />
        <span className="cd-exec__committed" style={{ width: width(committed ?? 0) }} />
        <span className="cd-exec__plan" style={{ left: width(plan) }} aria-hidden="true" />
      </span>
      <span className="cd-exec__legend">
        {fact !== null ? <span><i className="cd-exec__key is-fact" aria-hidden="true" />{k.finance.factLegend} {money(fact)}</span> : null}
        {committed ? <span><i className="cd-exec__key is-committed" aria-hidden="true" />{k.finance.committedLegend} {money(committed)}</span> : null}
        <span className="cd-exec__of">{ofText}</span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FinancialCard                                                       */
/* ------------------------------------------------------------------ */
/** the plan-fact of an APPROVED budget as the server gives it (minor units, the budget's currency; percentages in per cent) */
export type PlanFactView = {
  plan: number; fact: number | null; committed: number | null; executed: number | null; executionPct: number | null;
  forecast: number | null; deviation: number | null; deviationPct: number | null; remainder?: number | null; dataStatus: DataStatusView;
};

/**
 * FinancialCard — the plan-fact of ONE budget in its own currency: plan · fact · commitments · remaining · forecast · deviation, the
 * execution bar, the data status of the fact. `planFact: null` = a proposal is not a plan yet: the card says so and draws no figures.
 * The deviation is forecast − plan (the server's): above the plan in words with the attention mark, below or on the plan in quiet words.
 * `status` is the module's chip of the budget (proposed · approved · revoked); `onOpen` leads to the budget.
 * @example <FinancialCard title="999 · декабрь" subtitle="Moscova 20" currency={b.currency} planFact={b.planFact} status={<Chip … />} onOpen={() => openBudget(b.id)} />
 */
export function FinancialCard({ title, subtitle, currency, planFact, status, onOpen, stamp }: {
  title: string; subtitle?: string; currency: string; planFact: PlanFactView | null; status?: ReactNode; onOpen?: () => void; stamp?: (ms: number) => string;
}) {
  const k = useKitText();
  const n = useKitNumbers();
  const money = (minor: number) => n.money(minor, currency);
  const cell = (value: number | null | undefined, text?: string) => (value === null || value === undefined
    ? <span className="cd-fin__none">{k.status.no_data}</span>
    : <span className="cd-fin__num">{text ?? money(value)}</span>);
  const pf = planFact;
  const fact = pf ? statusWords(k, pf.dataStatus, stamp ?? n.stamp) : null;
  const factDrawn = pf ? carriesValue(normalizeStatus(pf.dataStatus)) && pf.fact !== null : false;
  const dev = pf?.deviation ?? null;
  const devTone = dev === null ? null : dev > 0 ? "over" : dev < 0 ? "under" : "on";
  return (
    <article className="cd-fin">
      <header className="cd-fin__head">
        <span className="cd-fin__titles">
          <h3 className="cd-fin__title">{title}</h3>
          {subtitle ? <span className="cd-fin__subtitle">{subtitle}</span> : null}
        </span>
        {status ? <span className="cd-fin__status">{status}</span> : null}
      </header>
      {!pf ? (
        <p className="cd-fin__noplan"><Icon name="hourglass" size={16} /><span>{k.finance.noPlan}</span></p>
      ) : (
        <>
          <dl className="cd-fin__rows">
            <div className="is-plan"><dt>{k.finance.plan}</dt><dd>{cell(pf.plan)}</dd></div>
            <div><dt>{k.finance.fact}</dt><dd>{factDrawn ? cell(pf.fact) : <span className="cd-fin__none">{fact?.word}</span>}</dd></div>
            <div><dt>{k.finance.committed}</dt><dd>{cell(pf.committed)}</dd></div>
            {pf.remainder !== undefined ? <div><dt>{k.finance.remainder}</dt><dd>{cell(pf.remainder)}</dd></div> : null}
            <div><dt>{k.finance.forecast}</dt><dd>{cell(pf.forecast)}</dd></div>
            <div className={devTone ? `is-${devTone}` : undefined}>
              <dt>{k.finance.deviation}</dt>
              <dd>
                {dev === null ? cell(null) : (
                  <span className="cd-fin__dev">
                    <span className="cd-fin__num">{n.moneySigned(dev, currency)}{pf.deviationPct !== null ? ` · ${n.pctSigned(pf.deviationPct)}` : ""}</span>
                    <span className="cd-fin__devword">{devTone === "over" ? <Icon name="alert" size={14} /> : null}{devTone === "over" ? k.finance.over : devTone === "under" ? k.finance.under : k.finance.onPlan}</span>
                  </span>
                )}
              </dd>
            </div>
          </dl>
          <ExecutionBar plan={pf.plan} fact={factDrawn ? pf.fact : null} committed={pf.committed} pct={pf.executionPct} money={money} />
          <DataStatusLabel status={pf.dataStatus} stamp={stamp} />
        </>
      )}
      {onOpen ? <button type="button" className="cd-btn is-tertiary is-sm cd-fin__open" onClick={onOpen}>{k.open}<Icon name="arrowRight" size={16} /></button> : null}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* CampaignCard                                                        */
/* ------------------------------------------------------------------ */
export type KitFigure = { label: string; value: ReactNode | null; status?: DataStatusView | null; unit?: string };

/** a small figure of a card: the same rule as KpiCard — a value only with a status that carries one, the words otherwise */
function SmallFigure({ figure, stamp }: { figure: KitFigure; stamp?: (ms: number) => string }) {
  const k = useKitText();
  const n = useKitNumbers();
  const { status: s, shown } = resolveFigure(figure.value, figure.status);
  const drawn = shown !== null;
  const w = statusWords(k, s, stamp ?? n.stamp);
  return (
    <div className={`cd-kfig is-${drawn ? w.kind : "absent"}`}>
      <dt className="cd-kfig__label">{figure.label}</dt>
      <dd className="cd-kfig__value">
        {drawn ? <><b>{shown}</b>{figure.unit ? <span className="cd-kfig__unit">{figure.unit}</span> : null}</> : <span className="cd-kfig__absent">{w.word}</span>}
        {drawn && w.kind !== "confirmed" ? <DataStatusLabel status={s} compact stamp={stamp} /> : null}
      </dd>
    </div>
  );
}

/**
 * CampaignCard — one campaign in a list or on a board: what it is, where, when, how much, and up to three figures, each with its own
 * data status. The module gives its chip (`status`: draft · active · paused · archived …) and its figures (leads, cost per lead,
 * views …); the card never invents a figure. The card is an article: its own actions (pause, archive) live in the section, the card
 * opens the campaign with `onOpen`.
 * @example <CampaignCard name={c.name} channel={{ label: "999.md", icon: "classified" }} object="Moscova 20" period="01.12 — 31.12"
 *   status={<Chip tone="success" icon="checkCircle" label="Активна" />} spend={{ value: n.money(c.spend, "MDL"), status: c.dataStatus }}
 *   figures={[{ label: "Обращения", value: n.number(c.leads), status: c.leadsStatus }]} onOpen={() => openCampaign(c.id)} />
 */
export function CampaignCard({ name, channel, object, period, status, spend, figures, onOpen, stamp }: {
  name: string; channel?: { label: string; icon?: IconName }; object?: string | null; period?: string; status?: ReactNode;
  spend?: (Omit<KitFigure, "label"> & { label?: string }) | null; figures?: KitFigure[]; onOpen?: () => void; stamp?: (ms: number) => string;
}) {
  const k = useKitText();
  const meta = [object, period].filter(Boolean) as string[];
  const all: KitFigure[] = [...(spend ? [{ ...spend, label: spend.label || k.campaign.spend }] : []), ...(figures ?? []).slice(0, 3)];
  return (
    <article className="cd-camp">
      <header className="cd-camp__head">
        <h3 className="cd-camp__name">{name}</h3>
        {status ? <span className="cd-camp__status">{status}</span> : null}
      </header>
      {channel || meta.length ? (
        <p className="cd-camp__meta">
          {channel ? <span className="cd-camp__channel"><Icon name={channel.icon ?? "megaphone"} size={14} />{channel.label}</span> : null}
          {meta.map((item) => <span key={item}>{item}</span>)}
        </p>
      ) : null}
      {all.length ? <dl className="cd-camp__figures">{all.map((figure) => <SmallFigure key={figure.label} figure={figure} stamp={stamp} />)}</dl> : null}
      {onOpen ? <button type="button" className="cd-btn is-tertiary is-sm cd-camp__open" onClick={onOpen}>{k.campaign.open}<Icon name="arrowRight" size={16} /></button> : null}
    </article>
  );
}
