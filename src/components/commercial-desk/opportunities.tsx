"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { clientTitle, propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, BoardEmpty, Chip, Empty, Kpi, PageHead, Panel, StageChip, type Tone } from "@/components/commercial-desk/ui";
import { useCodeNames, useLostText } from "@/components/commercial-desk/lost-deals-text";
import {
  AREA_BUCKETS, BASES, CATEGORIES, CURRENCIES, LOST_DAYS, LOST_KEYS, LOST_OUTCOMES, NO_FILTERS, OPEN_STAGES, REASON_GROUPS, REASONS, UNQUALIFIED, VATS, aggregatedRows, closeProblem, deviationOf,
  filterOpportunities, filtersLine, insightsOf, isLost, isLive, lostDealsLink, lostStats, reactivation, reasonGroup, type CloseInput, type Finance, type Insight, type LostFilters, type Opportunity, type Outcome,
} from "@/components/commercial-desk/lost-deals";
import {
  FUNNEL_OPEN, INQUIRY_STAGES, LANES, ORIGINS, SIGNED, carrierOf, filterRows, funnelRows, inFunnelOf, inquirySubject, sourceKey, isOpenStage, leadersOf, matchesOf, normalize, opportunityOf, originOfCode, sourceOfClient, twinOf,
  type InFunnel, type InquiryKind, type ActionRow, type CompleteInput, type Disposition, type EditInput, type FunnelFilters, type FunnelHistory, type FunnelView, type StageRow,
} from "@/components/commercial-desk/funnel";
import { funnel, funnelMode, type FunnelOutcome } from "@/components/commercial-desk/funnel-adapter";
import { errorWords, saidWords, useFunnelText } from "@/components/commercial-desk/funnel-text";
import { DataStatusLabel, ownStatus, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { LeasingSummary } from "@/components/commercial-desk/leasing-summary";
import { openLink, useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { SOURCES, SOURCE_GROUPS, SOURCE_GROUP_LABEL, isSourceCode, sourceLabel, type SourceLang } from "@/lib/visits/sources";
import { DataTable, DueField, EmptyState, Field, FieldError, FormActions, KanbanBoard, KanbanColumn, OpportunityCard, type KanbanNavItem, PrototypeMark, useUnsavedGuard, type ControlProps, type DataColumn, type DataSort, type KanbanOutcome, type OpportunityCardView } from "@/components/commercial-desk/kit-v2";
import { addOpportunity, clock, closeOpportunity, editOpportunity, opportunitiesOf, reopenOpportunity, serverIdOf, type DemoClient, type DeskState } from "@/components/visit-planner/actions";
import { commit, setAddress, useQuery } from "@/components/visit-planner/use-store";
import { deskStore, serverMode } from "@/components/visit-planner/remote";
import { addDays, fromZoned, toZoned, type DealStage, type LocalDate } from "@/lib/visits/engine";
// «Согласования» tab of the opportunity card (prototype, OWNER 11.12.2026) — only through prototypes.tsx; the production edition's stub shows no tab
import { DealApprovalsTab, PROTOTYPES_ON, useApprovalsTabLabels } from "@/components/commercial-desk/prototypes";

/**
 * COMMERCIAL DESK — commercial opportunities and Lost Deals Intelligence (OWNER «LOST DEALS MANAGEMENT & COMMERCIAL INTELLIGENCE»,
 * 04.12.2026). In the client card: every opportunity of the client (one property and block each) with its stage or structured outcome,
 * the premium close form, reopening and changes; on «Переговоры»: the board by opportunities and the reactivation list; in «Аналитика»:
 * the intelligence block. Closing never deletes; reopening and a changed result are journal lines. The server enforces the rights
 * (offer.send to add / edit, deal.close to close / reopen, the card in full); the cabinet only offers what the role may do.
 */

/** the roles the server sends opportunities to (the negotiating rights and management) */
export const negotiates = (ctx: Ctx) => ctx.may("offer.send") || ctx.may("analytics.read");
/** the record carries opportunities: the demonstration always; the working mode only from a server that sends them */
export const opportunitiesReady = (state: DeskState) => !serverMode || Array.isArray(state.opportunities);

const OUTCOME_TONE: Record<Outcome, [Tone, IconName]> = {
  won: ["success", "checkCircle"], client_declined: ["neutral", "xCircle"], megaparc_declined: ["neutral", "ban"], competitor: ["attention", "flag"],
  postponed: ["pending", "hourglass"], no_response: ["neutral", "clock"], not_target: ["neutral", "ban"], duplicate: ["neutral", "users"],
};
export function OutcomeChip({ outcome }: { outcome: Outcome }) {
  const names = useCodeNames();
  const [tone, icon] = OUTCOME_TONE[outcome];
  return <Chip tone={tone} icon={icon} label={names.outcome(outcome)} />;
}
const OUTCOME_GROUPS: ["success" | "lost" | "pause" | "excluded", Outcome[]][] = [["success", ["won"]], ["lost", ["client_declined", "megaparc_declined", "competitor", "no_response"]], ["pause", ["postponed"]], ["excluded", ["not_target", "duplicate"]]];

const LOCALE = { ro: "ro-MD", ru: "ru-RU", en: "en-GB" } as const;
function useNumbers() {
  const lang = useDeskLang();
  return useMemo(() => {
    const plain = new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 2 });
    const one = new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 1 });
    return {
      money: (value: number, currency?: string) => { try { return currency ? new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value) : plain.format(value); } catch { return plain.format(value); } },
      signedPct: (pct: number) => `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${one.format(Math.abs(pct))} %`,
      share: (ratio: number | null) => (ratio === null ? "—" : `${one.format(ratio * 100)} %`),
      plain: (value: number) => plain.format(value),
    };
  }, [lang]);
}
const dayOf = (state: DeskState, ms: number): LocalDate => toZoned(ms, state.config.timezone).date;

/* ------------------------------------------------------------------ */
/* The figures: a draft of strings while typing                          */
/* ------------------------------------------------------------------ */
type Draft = Record<"currency" | "vat" | "basis" | "offeredRate" | "clientRate" | "area" | "offeredMonthly" | "clientBudgetMonthly" | "termMonths" | "investment" | "rentFreeMonths" | "competitor", string>;
const NUMBER_FIELDS = ["offeredRate", "clientRate", "area", "offeredMonthly", "clientBudgetMonthly", "termMonths", "investment", "rentFreeMonths"] as const;
const draftOf = (finance: Finance | null | undefined): Draft => ({
  currency: finance?.currency ?? "EUR", vat: finance?.vat ?? "excluded", basis: finance?.basis ?? "m2_month", competitor: finance?.competitor ?? "",
  ...Object.fromEntries(NUMBER_FIELDS.map((key) => [key, finance?.[key] === undefined ? "" : draftNumber(key, finance[key] as number)])) as Record<(typeof NUMBER_FIELDS)[number], string>,
});
/** the money fields of the forecast: grouped by thousands, two decimals when there are cents (d5 pass4); parseNumber reads them back */
const MONEY_FIELDS: ReadonlySet<string> = new Set(["offeredRate", "clientRate", "offeredMonthly", "clientBudgetMonthly", "investment"]);
function draftNumber(key: string, value: number): string {
  if (!MONEY_FIELDS.has(key)) return String(value).replace(".", ",");
  const [whole, cents] = (Number.isInteger(value) ? String(value) : value.toFixed(2)).split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (cents ? `,${cents}` : "");
}
/** «1 250,5» / «1,250.5» / «1250.5» → 1250.5; an unreadable value stays NaN (the check then names the field) */
const parseNumber = (text: string): number | undefined => {
  const compact = text.replace(/[\s  ]/g, "");
  if (!compact) return undefined;
  const normal = /,\d{1,2}$/.test(compact) ? compact.replace(/\./g, "").replace(",", ".") : compact.replace(/,/g, "");
  const value = Number(normal);
  return Number.isFinite(value) ? value : Number.NaN;
};
const financeOfDraft = (draft: Draft): Finance | null => {
  const out: Finance = { currency: draft.currency, vat: draft.vat, basis: draft.basis };
  let any = false;
  for (const key of NUMBER_FIELDS) { const value = parseNumber(draft[key]); if (value !== undefined) { out[key] = value; any = true; } }
  if (draft.competitor.trim()) { out.competitor = draft.competitor.trim(); any = true; }
  return any ? out : null;
};

function FinanceFields({ draft, onChange, idBase, withArea = true }: { draft: Draft; onChange: (next: Draft) => void; idBase: string; withArea?: boolean }) {
  const L = useLostText();
  const n = useNumbers();
  const set = (key: keyof Draft) => (value: string) => onChange({ ...draft, [key]: value });
  const deviation = deviationOf(financeOfDraft(draft));
  const field = (key: (typeof NUMBER_FIELDS)[number], label: string) => (
    <label className="cd-field" htmlFor={`${idBase}-${key}`}><span className="cd-field__label">{label}</span><input id={`${idBase}-${key}`} type="text" inputMode="decimal" autoComplete="off" value={draft[key]} onChange={(event) => set(key)(event.target.value)} /></label>
  );
  return (
    <div className="cd-finance">
      <div className="cd-grid3">
        <label className="cd-field"><span className="cd-field__label">{L.currency}</span><select className="cd-select" value={draft.currency} onChange={(event) => set("currency")(event.target.value)}>{CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.vat}</span><select className="cd-select" value={draft.vat} onChange={(event) => set("vat")(event.target.value)}>{VATS.map((code) => <option key={code} value={code}>{code === "excluded" ? L.vatExcluded : L.vatIncluded}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.rateBasis}</span><select className="cd-select" value={draft.basis} onChange={(event) => set("basis")(event.target.value)}>{BASES.map((code) => <option key={code} value={code}>{code === "m2_month" ? L.perM2 : L.perMonth}</option>)}</select></label>
      </div>
      <div className="cd-grid2">
        {field("offeredRate", L.offeredRate)}{field("clientRate", L.clientRate)}
        {field("offeredMonthly", L.offeredMonthly)}{field("clientBudgetMonthly", L.clientBudgetMonthly)}
        {withArea ? field("area", L.fArea) : null}{field("termMonths", L.termMonths)}
        {field("investment", L.investment)}{field("rentFreeMonths", L.rentFreeMonths)}
      </div>
      <label className="cd-field"><span className="cd-field__label">{L.competitor}</span><input type="text" value={draft.competitor} maxLength={300} onChange={(event) => set("competitor")(event.target.value)} placeholder={L.competitorPlaceholder} /></label>
      {deviation ? (
        <p className={`cd-gap${deviation.abs < 0 ? " is-below" : ""}`} role="status">
          <Icon name="chart" size={16} />
          <span><b>{deviation.abs === 0 ? L.deviationEqual : L.deviation(n.money(Math.abs(deviation.abs), deviation.currency || undefined), n.signedPct(deviation.pct), deviation.abs < 0)}</b><small>{L.deviationNote}</small></span>
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The client card: the opportunities                                    */
/* ------------------------------------------------------------------ */
export function OpportunitiesSection({ ctx, client }: { ctx: Ctx; client: DemoClient }) {
  if (!negotiates(ctx) || !opportunitiesReady(ctx.state)) return null;
  // Active Leasing (the demonstration, or a server that sends the contract's fields): add · edit · result · close · reopen on the contract
  return funnelMode(ctx.state) === "off" ? <EarlierOpportunities ctx={ctx} client={client} /> : <ClientOpportunities ctx={ctx} client={client} />;
}

/** the earlier section (an older server without the Active Leasing fields): its own add, close, edit and reopen */
function EarlierOpportunities({ ctx, client }: { ctx: Ctx; client: DemoClient }) {
  const L = useLostText();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ id: string; mode: "close" | "edit" | "reopen" } | null>(null);
  const list = opportunitiesOf(ctx.state).filter((item) => item.clientId === client.id).sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || b.updatedAt - a.updatedAt);
  const full = !client.masked && !client.minimal;
  const canEdit = ctx.may("offer.send") && full;
  const canClose = ctx.may("deal.close") && full;
  return (
    <section className="cd-sec" aria-label={L.section}>
      <h3 className="cd-sec__title"><Icon name="deals" size={16} /><span>{L.section}</span>{canEdit ? <span className="cd-sec__aside"><button type="button" className="cd-btn is-tertiary is-sm" aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" size={14} /><span>{L.add}</span></button></span> : null}</h3>
      <p className="cd-muted cd-opps__lead">{L.sectionLead}</p>
      {adding ? <AddOpportunity ctx={ctx} client={client} onDone={() => setAdding(false)} /> : null}
      {list.length ? (
        <ul className="cd-opps">
          {list.map((item) => <OpportunityItem key={item.id} ctx={ctx} client={client} o={item} canEdit={canEdit} canClose={canClose} mode={open?.id === item.id ? open.mode : null} setMode={(mode) => setOpen(mode ? { id: item.id, mode } : null)} />)}
        </ul>
      ) : <p className="cd-muted">{L.empty}</p>}
    </section>
  );
}

function OpportunityItem({ ctx, client, o, canEdit, canClose, mode, setMode }: { ctx: Ctx; client: DemoClient; o: Opportunity; canEdit: boolean; canClose: boolean; mode: "close" | "edit" | "reopen" | null; setMode: (mode: "close" | "edit" | "reopen" | null) => void }) {
  const L = useLostText();
  const t = useDeskText();
  const fmt = useFmt();
  const names = useCodeNames();
  const n = useNumbers();
  const { state } = ctx;
  const today = dayOf(state, ctx.now);
  const deviation = deviationOf(o.finance);
  const area = o.area ?? o.finance?.area ?? null;
  const live = isLive(o);
  const tone = o.outcome === null ? "" : isLost(o) ? " is-lost" : ` is-${o.outcome}`;
  return (
    <li className={`cd-opp${tone}`}>
      <div className="cd-opp__head">
        <span className="cd-opp__place"><Icon name="building" size={15} /><b>{propertyName(o.propertyId)}</b>{o.unit ? <span>· {o.unit}</span> : null}</span>
        {o.outcome ? <OutcomeChip outcome={o.outcome} /> : <StageChip stage={(o.stage as DealStage) ?? "new"} />}
      </div>
      <dl className="cd-opp__facts">
        {o.outcome && o.outcome !== "postponed" ? null : <div><dt>{L.stage}</dt><dd>{t.stage[o.stage as DealStage] ?? o.stage}</dd></div>}
        {o.category ? <div><dt>{L.category}</dt><dd>{names.category(o.category)}</dd></div> : null}
        {area ? <div><dt>{L.area}</dt><dd className="cd-mono">{n.plain(area)} m²</dd></div> : null}
        {o.closedAt && o.outcome ? <div><dt>{L.closedOn(fmt.dayNumeric(dayOf(state, o.closedAt)))}</dt><dd>{o.closedBy ? L.by(fmt.staffName(state, o.closedBy)) : "—"}</dd></div> : null}
        {o.ownerId ? <div><dt>{L.owner}</dt><dd><span className="cd-person"><Avatar name={fmt.staffName(state, o.ownerId)} size="sm" />{fmt.staffName(state, o.ownerId)}</span></dd></div> : null}
      </dl>
      {o.primaryReason ? (
        <p className="cd-opp__reason">
          <span className="cd-opp__why"><Icon name="flag" size={14} /><b>{names.reason(o.primaryReason)}</b></span>
          <span className="cd-muted">{names.group(reasonGroup(o.primaryReason))}{o.primaryReason !== "unknown" ? ` · ${o.reasonBasis === "client" ? L.stated : L.assumed}` : ""}</span>
        </p>
      ) : null}
      {o.secondaryReasons.length ? <p className="cd-opp__tags">{o.secondaryReasons.map((code) => <span key={code} className="cd-tag">{names.reason(code)}</span>)}</p> : null}
      {o.outcome === "postponed" && o.nextContactAt ? <p className={`cd-opp__next${dayOf(state, o.nextContactAt) < today ? " is-late" : ""}`}><Icon name="clock" size={14} />{L.nextContact(fmt.dayRelative(dayOf(state, o.nextContactAt), today))}</p> : null}
      {deviation ? <p className={`cd-opp__gap${deviation.abs < 0 ? " is-below" : ""}`}><Icon name="chart" size={14} />{deviation.abs === 0 ? L.deviationEqual : L.deviation(n.money(Math.abs(deviation.abs), deviation.currency || undefined), n.signedPct(deviation.pct), deviation.abs < 0)}</p> : null}
      {o.finance?.competitor ? <p className="cd-opp__line"><span className="cd-muted">{L.competitor}:</span> {o.finance.competitor}</p> : null}
      {o.note ? <p className="cd-opp__note"><Icon name="lock" size={12} /><span>{o.note}</span></p> : null}
      {o.reopenCount ? <p className="cd-opp__meta">{L.reopenCount(o.reopenCount)}</p> : null}
      {mode === null && (canClose || (canEdit && live)) ? (
        <div className="cd-actions cd-opp__actions">
          {canClose ? <button type="button" className={`cd-btn ${live ? "is-primary" : "is-secondary"} is-sm`} onClick={() => setMode("close")}><Icon name="checkCircle" size={14} /><span>{live ? L.record : L.change}</span></button> : null}
          {canEdit && live ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setMode("edit")}><span>{L.edit}</span></button> : null}
          {canClose && !live ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setMode("reopen")}><Icon name="arrowLeft" size={14} /><span>{L.reopen}</span></button> : null}
          {canClose && o.outcome === "postponed" ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setMode("reopen")}><Icon name="arrowLeft" size={14} /><span>{L.reopen}</span></button> : null}
        </div>
      ) : null}
      {mode === "close" ? <OutcomeForm ctx={ctx} client={client} o={o} onDone={() => setMode(null)} /> : null}
      {mode === "edit" ? <EditOpportunity ctx={ctx} o={o} onDone={() => setMode(null)} /> : null}
      {mode === "reopen" ? <ReopenForm ctx={ctx} o={o} onDone={() => setMode(null)} /> : null}
    </li>
  );
}

function FormError({ code }: { code: string }) {
  const L = useLostText();
  return code ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{L.errors[code] ?? code}</span></p> : null;
}

function OutcomeForm({ ctx, client, o, onDone }: { ctx: Ctx; client: DemoClient; o: Opportunity; onDone: () => void }) {
  const L = useLostText();
  const names = useCodeNames();
  const { state, actor } = ctx;
  const tz = state.config.timezone;
  const today = dayOf(state, ctx.now);
  const [outcome, setOutcome] = useState<string>(o.outcome ?? "");
  const [primary, setPrimary] = useState(o.primaryReason ?? "");
  const [secondary, setSecondary] = useState<string[]>(o.secondaryReasons);
  const [basis, setBasis] = useState<"client" | "manager" | "">(o.reasonBasis ?? "");
  const [note, setNote] = useState(o.note);
  const [nextDate, setNextDate] = useState<LocalDate>(o.nextContactAt ? dayOf(state, o.nextContactAt) : addDays(today, 30));
  const [closedDate, setClosedDate] = useState<LocalDate>(today);
  const [showFinance, setShowFinance] = useState(Boolean(o.finance));
  const [draft, setDraft] = useState<Draft>(() => draftOf(o.finance ?? (o.area ? { area: o.area } : null)));
  const [error, setError] = useState("");
  const lost = (["client_declined", "megaparc_declined", "competitor", "no_response"] as string[]).includes(outcome);
  const needsNote = primary === "other" || secondary.includes("other");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const at = clock();
    const input: CloseInput = {
      outcome, primaryReason: lost ? primary || null : null, secondaryReasons: lost ? secondary.filter((code) => code !== primary) : [], reasonBasis: lost && primary && primary !== "unknown" ? basis || null : null,
      note: note.trim(), finance: showFinance ? financeOfDraft(draft) : null, nextContactAt: outcome === "postponed" ? fromZoned(nextDate, "10:00", tz) : null,
      closedAt: closedDate === today ? at : Math.max(o.createdAt, Math.min(at, fromZoned(closedDate, "12:00", tz) ?? at)),
    };
    const problem = closeProblem(input, at, o.createdAt);
    if (problem) { setError(problem); return; }
    const result = closeOpportunity(state, o.id, input, actor.id, at);
    if (!result.ok) { setError(result.error ?? "state"); return; }
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel cd-outcome-form" onSubmit={submit} aria-label={L.formTitle} noValidate>
      <p className="cd-panel__title"><Icon name="checkCircle" size={16} />{L.formTitle} · {propertyName(o.propertyId)}{o.unit ? ` · ${o.unit}` : ""}<span className="cd-muted"> — {clientTitle(client)}</span></p>
      <fieldset className="cd-outcomes">
        <legend className="cd-visually-hidden">{L.outcome}</legend>
        {OUTCOME_GROUPS.map(([group, codes]) => (
          <div key={group} className="cd-outcomes__group">
            <p className="cd-outcomes__label">{L.groups[group]}</p>
            <div className="cd-outcomes__list">
              {codes.map((code) => { const [tone, icon] = OUTCOME_TONE[code]; return (
                <label key={code} className={`cd-outcome is-${tone}${outcome === code ? " is-on" : ""}`}>
                  <input type="radio" name={`outcome-${o.id}`} value={code} checked={outcome === code} onChange={() => { setOutcome(code); setError(""); }} />
                  <span className="cd-outcome__name"><Icon name={icon} size={15} />{names.outcome(code)}</span>
                  <span className="cd-outcome__hint">{L.hint[code]}</span>
                </label>
              ); })}
            </div>
          </div>
        ))}
      </fieldset>

      {lost ? (
        <div className="cd-outcome-form__reasons">
          <label className="cd-field"><span className="cd-field__label">{L.primary}</span>
            <select className="cd-select" value={primary} onChange={(event) => { setPrimary(event.target.value); setSecondary(secondary.filter((code) => code !== event.target.value)); setError(""); }} aria-describedby={`primary-help-${o.id}`}>
              <option value="" disabled>{L.primaryPick}</option>
              {REASON_GROUPS.map((group) => <optgroup key={group} label={names.group(group)}>{REASONS[group].map((code) => <option key={code} value={code}>{names.reason(code)}</option>)}</optgroup>)}
            </select>
            <span className="cd-muted cd-field__help" id={`primary-help-${o.id}`}>{L.primaryHelp}</span>
          </label>
          {primary && primary !== "unknown" ? (
            <div className="cd-field" role="group" aria-label={L.basis}>
              <span className="cd-field__label">{L.basis}</span>
              <div className="cd-segment">
                <button type="button" className="cd-segment__item" aria-pressed={basis === "client"} onClick={() => { setBasis("client"); setError(""); }}>{L.basisClient}</button>
                <button type="button" className="cd-segment__item" aria-pressed={basis === "manager"} onClick={() => { setBasis("manager"); setError(""); }}>{L.basisManager}</button>
              </div>
            </div>
          ) : null}
          <details className="cd-disclosure" open={secondary.length > 0}>
            <summary>{L.secondary(secondary.length)}</summary>
            <div className="cd-reason-groups">
              {REASON_GROUPS.map((group) => { const codes = REASONS[group].filter((code) => code !== "unknown" && code !== primary); return codes.length ? (
                <fieldset key={group} className="cd-reason-group"><legend>{names.group(group)}</legend>
                  {codes.map((code) => <label key={code} className="cd-check"><input type="checkbox" checked={secondary.includes(code)} onChange={(event) => setSecondary(event.target.checked ? [...secondary, code] : secondary.filter((item) => item !== code))} /><span>{names.reason(code)}</span></label>)}
                </fieldset>
              ) : null; })}
            </div>
          </details>
        </div>
      ) : null}

      <div className="cd-grid2">
        {outcome === "postponed" ? <label className="cd-field"><span className="cd-field__label">{L.nextContactLabel}</span><input type="date" value={nextDate} min={today} max={addDays(today, 730)} onChange={(event) => setNextDate(event.target.value)} /></label> : null}
        <label className="cd-field"><span className="cd-field__label">{L.closedAtLabel}</span><input type="date" value={closedDate} min={dayOf(state, o.createdAt)} max={today} onChange={(event) => setClosedDate(event.target.value || today)} /></label>
      </div>
      <label className="cd-field"><span className="cd-field__label">{L.note}{needsNote ? <em>· {L.noteRequired}</em> : null} <em><Icon name="lock" size={12} /></em></span><textarea rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder={L.notePlaceholder} /></label>

      <details className="cd-disclosure" open={showFinance} onToggle={(event) => setShowFinance((event.currentTarget as HTMLDetailsElement).open)}>
        <summary>{L.finance} <span className="cd-muted">· {L.financeOptional}</span></summary>
        {showFinance ? <FinanceFields draft={draft} onChange={setDraft} idBase={`close-${o.id}`} /> : null}
      </details>

      <FormError code={error} />
      <div className="cd-actions">
        <button type="submit" className="cd-btn is-primary" disabled={!outcome}><Icon name="check" size={16} /><span>{L.record}</span></button>
        <button type="button" className="cd-btn is-tertiary" onClick={onDone}>{L.cancel}</button>
      </div>
    </form>
  );
}

function AddOpportunity({ ctx, client, onDone }: { ctx: Ctx; client: DemoClient; onDone: () => void }) {
  const L = useLostText();
  const names = useCodeNames();
  const [property, setProperty] = useState(Object.keys(propertyLabel).find((id) => id !== client.propertyId) ?? "moscova-20");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseNumber(area);
    if (parsed !== undefined && (!Number.isFinite(parsed) || parsed <= 0)) { setError("area"); return; }
    const result = addOpportunity(ctx.state, client.id, { propertyId: property, unit: unit.trim(), category, area: parsed ?? null }, ctx.actor.id, clock());
    if (!result.ok) { setError(result.error ?? "state"); return; }
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={L.addTitle} noValidate>
      <p className="cd-panel__title"><Icon name="plus" size={16} />{L.addTitle}</p>
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{L.property}</span><select className="cd-select" value={property} onChange={(event) => setProperty(event.target.value)}>{Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.unit}</span><input type="text" maxLength={40} value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={L.unitPlaceholder} /></label>
        <label className="cd-field"><span className="cd-field__label">{L.category}</span><select className="cd-select" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{L.pick}</option>{CATEGORIES.map((code) => <option key={code} value={code}>{names.category(code)}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.area}</span><input type="text" inputMode="decimal" value={area} onChange={(event) => setArea(event.target.value)} /></label>
      </div>
      <FormError code={error} />
      <div className="cd-actions"><button type="submit" className="cd-btn is-primary"><span>{L.addSubmit}</span></button><button type="button" className="cd-btn is-tertiary" onClick={onDone}>{L.cancel}</button></div>
    </form>
  );
}

function EditOpportunity({ ctx, o, onDone }: { ctx: Ctx; o: Opportunity; onDone: () => void }) {
  const L = useLostText();
  const t = useDeskText();
  const names = useCodeNames();
  const [stage, setStage] = useState(o.stage);
  const [unit, setUnit] = useState(o.unit);
  const [category, setCategory] = useState(o.category);
  const [area, setArea] = useState(o.area === null ? "" : String(o.area).replace(".", ","));
  const [draft, setDraft] = useState<Draft>(() => draftOf(o.finance));
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsedArea = parseNumber(area);
    if (parsedArea !== undefined && (!Number.isFinite(parsedArea) || parsedArea <= 0)) { setError("area"); return; }
    const finance = financeOfDraft(draft);
    if (finance && Object.values(finance).some((value) => typeof value === "number" && (!Number.isFinite(value) || value < 0))) { setError("finance"); return; }
    const patch: { stage?: string; unit?: string; category?: string; area?: number | null; finance?: Finance | null } = {};
    if (stage !== o.stage) patch.stage = stage;
    if (unit.trim() !== o.unit) patch.unit = unit.trim();
    if (category !== o.category) patch.category = category;
    if ((parsedArea ?? null) !== o.area) patch.area = parsedArea ?? null;
    if (JSON.stringify(finance) !== JSON.stringify(financeOfDraft(draftOf(o.finance)))) patch.finance = finance;
    if (!Object.keys(patch).length) { onDone(); return; }
    const result = editOpportunity(ctx.state, o.id, patch, ctx.actor.id, clock());
    if (!result.ok) { setError(result.error ?? "state"); return; }
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={L.edit} noValidate>
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{L.stage}</span><select className="cd-select" value={stage} onChange={(event) => setStage(event.target.value)}>{OPEN_STAGES.map((code) => <option key={code} value={code}>{t.stage[code]}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.unit}</span><input type="text" maxLength={40} value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={L.unitPlaceholder} /></label>
        <label className="cd-field"><span className="cd-field__label">{L.category}</span><select className="cd-select" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{L.pick}</option>{CATEGORIES.map((code) => <option key={code} value={code}>{names.category(code)}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{L.area}</span><input type="text" inputMode="decimal" value={area} onChange={(event) => setArea(event.target.value)} /></label>
      </div>
      <p className="cd-outcomes__label">{L.finance} <span className="cd-muted">· {L.financeOptional}</span></p>
      <FinanceFields draft={draft} onChange={setDraft} idBase={`edit-${o.id}`} />
      <FormError code={error} />
      <div className="cd-actions"><button type="submit" className="cd-btn is-primary"><span>{L.save}</span></button><button type="button" className="cd-btn is-tertiary" onClick={onDone}>{L.cancel}</button></div>
    </form>
  );
}

function ReopenForm({ ctx, o, onDone }: { ctx: Ctx; o: Opportunity; onDone: () => void }) {
  const L = useLostText();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = reopenOpportunity(ctx.state, o.id, note.trim(), ctx.actor.id, clock());
    if (!result.ok) { setError(result.error ?? "state"); return; }
    commit(result.state);
    onDone();
  };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={L.reopen}>
      <label className="cd-field"><span className="cd-field__label">{L.reopenNote} <em><Icon name="lock" size={12} /></em></span><textarea rows={2} maxLength={600} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <FormError code={error} />
      <div className="cd-actions"><button type="submit" className="cd-btn is-primary"><Icon name="arrowLeft" size={16} /><span>{L.reopen}</span></button><button type="button" className="cd-btn is-tertiary" onClick={onDone}>{L.cancel}</button></div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* «Переговоры»: the board by opportunities and the reactivation list    */
/* ------------------------------------------------------------------ */
const CLOSED_SHOWN = 40;
export function OpportunityBoard({ ctx }: { ctx: Ctx }) {
  const L = useLostText();
  const t = useDeskText();
  const fmt = useFmt();
  const names = useCodeNames();
  const { state } = ctx;
  const today = dayOf(state, ctx.now);
  const list = opportunitiesOf(state);
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  const byClosed = (a: Opportunity, b: Opportunity) => (b.closedAt ?? 0) - (a.closedAt ?? 0);
  const columns: { key: string; label: string; items: Opportunity[]; closed?: boolean }[] = [
    ...OPEN_STAGES.map((stage) => ({ key: stage, label: t.stage[stage], items: list.filter((item) => item.outcome === null && item.stage === stage).sort((a, b) => b.updatedAt - a.updatedAt) })),
    { key: "postponed", label: L.board.postponed, items: list.filter((item) => item.outcome === "postponed").sort((a, b) => (a.nextContactAt ?? 0) - (b.nextContactAt ?? 0)) },
    { key: "won", label: L.board.won, items: list.filter((item) => item.outcome === "won").sort(byClosed), closed: true },
    { key: "lost", label: L.board.lost, items: list.filter(isLost).sort(byClosed), closed: true },
  ];
  const excluded = list.filter((item) => item.outcome !== null && UNQUALIFIED.includes(item.outcome)).length;
  return (
    <>
      <div className="cd-board cd-board--opps">
        {columns.map((column) => (
          <section key={column.key} className={`cd-board__col is-${column.key}`} aria-label={column.label}>
            <h2 className="cd-board__title"><span>{column.label}</span><span className="cd-count">{column.items.length}</span></h2>
            {column.items.slice(0, column.closed ? CLOSED_SHOWN : undefined).map((item) => {
              const client = clients.get(item.clientId);
              const owner = item.ownerId ?? client?.ownerId ?? null;
              const next = item.outcome === "postponed" ? item.nextContactAt : item.outcome === null ? client?.nextAction?.dueUtc ?? null : null;
              return (
                <button key={item.id} type="button" className="cd-deal" onClick={() => client && ctx.open({ client: client.id })} disabled={!client}>
                  <b>{client ? client.company || client.name : "—"}</b>
                  <span className="cd-prop"><Icon name="building" size={14} />{propertyName(item.propertyId)}{item.unit ? ` · ${item.unit}` : ""}</span>
                  {item.primaryReason ? <span className="cd-deal__reason"><Icon name="flag" size={13} />{names.reason(item.primaryReason)}</span> : null}
                  {item.outcome && isLost(item) ? <span className="cd-muted">{names.outcome(item.outcome)}</span> : null}
                  <span className="cd-deal__foot"><span className="cd-person"><Avatar name={fmt.staffName(state, owner)} size="sm" />{fmt.staffName(state, owner)}</span></span>
                  {next ? <em className={dayOf(state, next) < today ? "is-late" : ""}>{item.outcome === "postponed" ? L.nextContact(fmt.dayRelative(dayOf(state, next), today)) : client?.nextAction ? t.deals.next(fmt.server(client.nextAction.text), fmt.dayRelative(dayOf(state, next), today)) : null}</em> : null}
                </button>
              );
            })}
            {column.closed && column.items.length > CLOSED_SHOWN ? <p className="cd-board__empty">+{column.items.length - CLOSED_SHOWN}</p> : null}
            {!column.items.length ? <BoardEmpty /> : null}
          </section>
        ))}
      </div>
      {excluded ? <p className="cd-muted cd-muted--note">{L.board.excluded(excluded)}</p> : null}
    </>
  );
}

export function ReactivationPanel({ ctx }: { ctx: Ctx }) {
  const L = useLostText();
  const fmt = useFmt();
  const names = useCodeNames();
  const { state } = ctx;
  const today = dayOf(state, ctx.now);
  const { due, candidates } = useMemo(() => reactivation(opportunitiesOf(state), ctx.now), [state, ctx.now]);
  const clients = new Map(state.clients.map((client) => [client.id, client]));
  const row = (item: Opportunity, aside: ReactNode) => {
    const client = clients.get(item.clientId);
    return (
      <li key={item.id} className="cd-line">
        <button type="button" className="cd-row" onClick={() => client && ctx.open({ client: client.id })} disabled={!client}>
          <span className="cd-row__body"><span className="cd-row__main">{client ? clientTitle(client) : "—"}</span><span className="cd-row__meta"><span>{propertyName(item.propertyId)}{item.unit ? ` · ${item.unit}` : ""}</span>{item.primaryReason ? <span>{names.reason(item.primaryReason)}</span> : null}</span></span>
          {aside}
        </button>
      </li>
    );
  };
  return (
    <Panel title={L.reactivation.title} count={due.length + candidates.length}>
      <p className="cd-muted">{L.reactivation.lead}</p>
      {due.length || candidates.length ? (
        <div className="cd-grid-half cd-react">
          <div>
            <p className="cd-outcomes__label">{L.reactivation.due}</p>
            {due.length ? <ul className="cd-rows cd-rows--tight">{due.slice(0, 12).map((item) => { const day = dayOf(state, item.nextContactAt ?? ctx.now); return row(item, <span className={`cd-chip ${day < today ? "is-attention" : "is-pending"}`}><Icon name="clock" size={14} /><span>{day < today ? `${L.reactivation.overdue} · ` : ""}{fmt.dayRelative(day, today)}</span></span>); })}</ul> : <Empty text={L.reactivation.empty} icon="check" />}
          </div>
          <div>
            <p className="cd-outcomes__label">{L.reactivation.candidates}</p>
            {candidates.length ? <ul className="cd-rows cd-rows--tight">{candidates.slice(0, 12).map((item) => row(item, <span className="cd-muted cd-mono">{L.reactivation.closed(fmt.dayNumeric(dayOf(state, item.closedAt ?? ctx.now)))}</span>))}</ul> : <Empty text={L.reactivation.empty} icon="check" />}
          </div>
        </div>
      ) : <Empty text={L.reactivation.empty} icon="check" />}
      <p className="cd-muted cd-muted--note"><Icon name="shield" size={14} /> {L.reactivation.legal}</p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* «Аналитика»: Lost Deals Intelligence                                  */
/* ------------------------------------------------------------------ */
function Bars({ rows, total }: { rows: { key: string; label: ReactNode; value: number; note?: ReactNode }[]; total: number }) {
  const n = useNumbers();
  const top = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="cd-bars">
      {rows.map((row) => (
        <li key={row.key}>
          <span className="cd-bars__name">{row.label}</span>
          <span className="cd-bars__track" aria-hidden="true"><i style={{ width: `${(row.value / top) * 100}%` }} /></span>
          <span className="cd-bars__figures"><b>{row.value}</b>{total ? ` · ${n.share(row.value / total)}` : ""}{row.note ? <> · {row.note}</> : null}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * the filters of «Потерянные сделки» live in the address (OWNER R2 drill-down): «Аналитика» and «Главная» open the block filtered
 * (lostDealsLink — ?view=lost&reason=…#analytics), a step back returns to the same choice; a value the section cannot read is «all»
 */
function useLostFilters(): [LostFilters, (key: keyof LostFilters, value: string) => void, () => void] {
  const query = useQuery();
  const filters = useMemo<LostFilters>(() => {
    const params = new URLSearchParams(query);
    const get = (key: keyof LostFilters) => params.get(LOST_KEYS[key]) ?? "";
    const days = Number(get("days") || NO_FILTERS.days);
    return {
      property: get("property"), unit: get("unit"), area: (AREA_BUCKETS as readonly string[]).includes(get("area")) ? get("area") : "", category: get("category"),
      days: (LOST_DAYS as readonly number[]).includes(days) ? days : NO_FILTERS.days, staff: get("staff"), source: get("source"), stage: get("stage"), reason: get("reason"),
    };
  }, [query]);
  const set = useCallback((key: keyof LostFilters, value: string) => setAddress({ query: {
    [LOST_KEYS[key]]: key === "days" ? (Number(value) === NO_FILTERS.days ? null : value) : value || null, ...(key === "property" ? { unit: null } : {}),
  } }), []);
  const reset = useCallback(() => setAddress({ query: Object.fromEntries(Object.values(LOST_KEYS).map((key) => [key, null])) }), []);
  return [filters, set, reset];
}

/** the findings of the lost-deals analysis in words — one place for the panel at the top of «Аналитика» */
function useInsightText() {
  const L = useLostText();
  const t = useDeskText();
  const names = useCodeNames();
  const n = useNumbers();
  return (item: Insight): string => {
    const I = L.insight;
    switch (item.kind) {
      case "insufficient": return I.insufficient(item.closed, item.need);
      case "topReason": return I.topReason(names.reason(item.reason), item.n, item.of, n.share(item.share));
      case "topGroup": return I.topGroup(names.group(item.group), n.share(item.share));
      case "assumed": return I.assumed(n.share(item.share));
      case "unknown": return I.unknown(n.share(item.share));
      case "stage": return I.stage(t.stage[item.stage as DealStage] ?? item.stage, item.n, item.of);
      case "gap": return I.gap(n.signedPct(item.gap.medianPct), `${item.gap.currency} · ${item.gap.vat === "included" ? L.vatIncluded : L.vatExcluded} · ${item.gap.kind === "monthly" || item.gap.basis === "month" ? L.perMonth : L.perM2}`, item.gap.n);
      case "gapFew": return I.gapFew(item.n, item.need);
      case "competitor": return I.competitor(item.n, item.of);
      case "compare": return I.compare(propertyName(item.a.propertyId), n.share(item.a.winRate), propertyName(item.b.propertyId), n.share(item.b.winRate));
      case "compareFew": return I.compareFew(propertyName(item.a), propertyName(item.b), item.need);
    }
  };
}

/**
 * «Выводы для руководства» — PRODUCT EXCELLENCE (OWNER 11.12, audit 2.18; 6f): the conclusion first, the evidence below. The findings of the
 * lost-deals analysis stand at the top of «Аналитика», counted from the same opportunities with the same filters as the analysis further
 * down (useLostFilters) — one count, never a second one; the period of the count is said beside the title.
 */
export function LostDealsInsights({ ctx, onMore }: { ctx: Ctx; onMore?: () => void }) {
  const L = useLostText();
  const A = L.a;
  const lang = useDeskLang();
  const t = useDeskText();
  const names = useCodeNames();
  const n = useNumbers();
  const { state } = ctx;
  const [filters] = useLostFilters();
  const words = useInsightText();
  const all = opportunitiesOf(state);
  const list = useMemo(() => filterOpportunities(all, state.clients, filters, ctx.now), [all, state.clients, filters, ctx.now]);
  const insights = useMemo(() => insightsOf(lostStats(list)), [list]);
  if (!list.length || !insights.length) return null;
  const warn = (item: Insight) => item.kind === "insufficient" || item.kind === "gapFew" || item.kind === "compareFew";
  const copy = {
    ru: {
      title: {
        insufficient: "Данных пока недостаточно", topReason: "Главная причина потерь", topGroup: "Системная группа причин",
        assumed: "Качество фиксации причины", unknown: "Неизвестные причины", stage: "Этап потери",
        gap: "Разрыв по бюджету", gapFew: "Разрыв по бюджету", competitor: "Конкурентные потери",
        compare: "Сравнение объектов", compareFew: "Сравнение объектов",
      },
      meaning: "Коммерческое значение", action: "Необходимое действие", details: "К деталям",
      impact: {
        insufficient: "Рано считать отдельные причины устойчивой закономерностью.", topReason: "Этот фактор чаще других останавливает путь к договору.",
        topGroup: "Несколько причин указывают на одну системную точку потерь.", assumed: "Решения опираются на предположение сотрудника, а не на подтверждённый ответ клиента.",
        unknown: "Часть потерь нельзя связать с ценой, продуктом или процессом.", stage: "Максимальная потеря ценности происходит до следующего коммерческого шага.",
        gap: "Разница показывает ожидание клиента, но не является рекомендацией автоматически менять ставку.", gapFew: "Сопоставимых финансовых данных пока недостаточно для вывода.",
        competitor: "Клиенты сравнивают не только цену, но и целостность предложения объекта.", compare: "Разница конверсии помогает отделить свойства объекта от качества процесса.",
        compareFew: "Объекты пока нельзя корректно сравнивать по результату переговоров.",
      },
      next: {
        insufficient: "Фиксировать структурированную причину при каждом закрытии.", topReason: "Разобрать предложение и сценарий переговоров по этой причине.",
        topGroup: "Назначить владельца корректирующего действия и срок проверки.", assumed: "Подтверждать причину со слов клиента перед закрытием.",
        unknown: "Уточнить обязательные поля и качество завершающего контакта.", stage: "Проверить контрольные действия перед переходом на этот этап.",
        gap: "Проверить ценность предложения и структуру аргументации.", gapFew: "Продолжить собирать сопоставимые финансовые параметры.",
        competitor: "Собирать факторы выбора конкурента в карточке сделки.", compare: "Разобрать различия объектов и перенести сильные практики.",
        compareFew: "Накопить сопоставимую выборку по каждому объекту.",
      },
    },
    ro: {
      title: {
        insufficient: "Date încă insuficiente", topReason: "Motivul principal al pierderilor", topGroup: "Grup sistemic de motive",
        assumed: "Calitatea consemnării motivului", unknown: "Motive necunoscute", stage: "Etapa pierderii",
        gap: "Diferența față de buget", gapFew: "Diferența față de buget", competitor: "Pierderi în fața concurenței",
        compare: "Comparația proprietăților", compareFew: "Comparația proprietăților",
      },
      meaning: "Semnificație comercială", action: "Acțiune necesară", details: "Detalii",
      impact: {
        insufficient: "Este prea devreme pentru a considera motivele individuale drept un tipar stabil.", topReason: "Acest factor oprește cel mai des drumul spre contract.",
        topGroup: "Mai multe motive indică același punct sistemic de pierdere.", assumed: "Deciziile se bazează pe presupunerea angajatului, nu pe răspunsul confirmat al clientului.",
        unknown: "O parte a pierderilor nu poate fi legată de preț, produs sau proces.", stage: "Cea mai mare pierdere de valoare apare înaintea următorului pas comercial.",
        gap: "Diferența arată așteptarea clientului, nu recomandarea de a modifica automat tariful.", gapFew: "Nu există încă suficiente date financiare comparabile.",
        competitor: "Clienții compară nu doar prețul, ci oferta completă a proprietății.", compare: "Diferența de conversie separă efectul proprietății de calitatea procesului.",
        compareFew: "Rezultatul negocierilor nu permite încă o comparație corectă.",
      },
      next: {
        insufficient: "Consemnați un motiv structurat la fiecare închidere.", topReason: "Analizați oferta și scenariul de negociere pentru acest motiv.",
        topGroup: "Numiți responsabilul acțiunii corective și termenul verificării.", assumed: "Confirmați motivul cu clientul înainte de închidere.",
        unknown: "Verificați câmpurile obligatorii și contactul final.", stage: "Verificați acțiunile de control înainte de această etapă.",
        gap: "Verificați valoarea ofertei și structura argumentării.", gapFew: "Continuați colectarea parametrilor financiari comparabili.",
        competitor: "Consemnați factorii alegerii concurentului în fișa negocierii.", compare: "Analizați diferențele și transferați practicile eficiente.",
        compareFew: "Acumulați un eșantion comparabil pentru fiecare proprietate.",
      },
    },
    en: {
      title: {
        insufficient: "Not enough evidence yet", topReason: "Leading loss reason", topGroup: "Systemic reason group",
        assumed: "Reason data quality", unknown: "Unknown reasons", stage: "Loss stage",
        gap: "Budget gap", gapFew: "Budget gap", competitor: "Competitive losses",
        compare: "Property comparison", compareFew: "Property comparison",
      },
      meaning: "Commercial meaning", action: "Required action", details: "View detail",
      impact: {
        insufficient: "It is too early to treat individual reasons as a stable pattern.", topReason: "This factor stops the path to contract more often than any other.",
        topGroup: "Several reasons point to one systemic loss point.", assumed: "Decisions rely on an employee assumption rather than a confirmed client answer.",
        unknown: "Some losses cannot be connected to price, product or process.", stage: "The greatest value loss happens before the next commercial step.",
        gap: "The difference shows client expectation, not a recommendation to change the rate automatically.", gapFew: "There is not enough comparable financial evidence yet.",
        competitor: "Clients compare the complete property offer, not price alone.", compare: "The conversion difference helps separate property effects from process quality.",
        compareFew: "Negotiation outcomes do not yet support a fair comparison.",
      },
      next: {
        insufficient: "Record a structured reason whenever a deal closes.", topReason: "Review the offer and negotiation scenario for this reason.",
        topGroup: "Assign an owner and review date for corrective action.", assumed: "Confirm the reason with the client before closing.",
        unknown: "Review mandatory fields and the quality of the closing contact.", stage: "Review control actions before the deal reaches this stage.",
        gap: "Review the offer value and the structure of the argument.", gapFew: "Continue collecting comparable financial parameters.",
        competitor: "Capture competitor-choice factors in the deal card.", compare: "Review property differences and transfer effective practices.",
        compareFew: "Build a comparable sample for each property.",
      },
    },
  }[lang];
  const metric = (item: Insight): string => {
    switch (item.kind) {
      case "insufficient": return `${item.closed} / ${item.need}`;
      case "topReason": case "topGroup": case "assumed": case "unknown": return n.share(item.share);
      case "stage": case "competitor": return `${item.n} / ${item.of}`;
      case "gap": return n.signedPct(item.gap.medianPct);
      case "gapFew": return `${item.n} / ${item.need}`;
      case "compare": return `${n.share(item.a.winRate)} / ${n.share(item.b.winRate)}`;
      case "compareFew": return `2 × ${item.need}`;
    }
  };
  const title = (item: Insight): string => {
    if (item.kind === "topReason") return `${copy.title.topReason}: ${names.reason(item.reason)}`;
    if (item.kind === "topGroup") return `${copy.title.topGroup}: ${names.group(item.group)}`;
    if (item.kind === "stage") return `${copy.title.stage}: ${t.stage[item.stage as DealStage] ?? item.stage}`;
    return copy.title[item.kind];
  };
  const detail = (item: Insight) => lostDealsLink({
    days: filters.days, object: filters.property, unit: filters.unit, area: filters.area, category: filters.category,
    staff: filters.staff, source: filters.source,
    stage: item.kind === "stage" ? item.stage : filters.stage,
    reason: item.kind === "topReason" ? item.reason : filters.reason,
  });
  return (
    <section className="cd-ca__insights" aria-label={A.insights}>
      <header className="cd-ca__insights-head">
        <div><p className="cd-eyebrow">Executive intelligence</p><h2>{A.insights}</h2></div>
        <span>{A.period}: {A.periods[filters.days]}</span>
      </header>
      <div className="cd-insights">{insights.map((item, index) => (
        <article key={index} className={`cd-insight${warn(item) ? " is-warn" : ""}`}>
          <div className="cd-insight__top"><Icon name={warn(item) ? "alert" : "chart"} size={18} /><span className="cd-insight__metric">{metric(item)}</span></div>
          <h3>{title(item)}</h3>
          <p className="cd-insight__evidence">{words(item)}</p>
          <dl className="cd-insight__reading">
            <div><dt>{copy.meaning}</dt><dd>{copy.impact[item.kind]}</dd></div>
            <div><dt>{copy.action}</dt><dd>{copy.next[item.kind]}</dd></div>
          </dl>
          <button type="button" className="cd-insight__link" onClick={() => openLink(detail(item))}>{copy.details}<Icon name="arrowRight" size={15} /></button>
        </article>
      ))}</div>
      <footer className="cd-ca__insights-foot">
        <p className="cd-muted cd-muted--note"><Icon name="shield" size={14} /> {A.noRateAdvice}</p>
        {onMore ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={onMore}><span>{A.title}</span><Icon name="arrowRight" size={14} /></button> : null}
      </footer>
    </section>
  );
}

export function LostDealsIntelligence({ ctx }: { ctx: Ctx }) {
  const L = useLostText();
  const A = L.a;
  const t = useDeskText();
  const fmt = useFmt();
  const names = useCodeNames();
  const n = useNumbers();
  const { state } = ctx;
  const [filters, setFilter, resetFilters] = useLostFilters();
  // a link with view=lost (lostDealsLink) brings the block into view under the figures of «Аналитика»
  const lostView = useQueryValue("view") === "lost";
  const block = useRef<HTMLElement>(null);
  useEffect(() => { if (lostView) block.current?.scrollIntoView({ block: "start" }); }, [lostView]);
  const all = opportunitiesOf(state);
  const list = useMemo(() => filterOpportunities(all, state.clients, filters, ctx.now), [all, state.clients, filters, ctx.now]);
  const stats = useMemo(() => lostStats(list), [list]);
  const set = (key: keyof LostFilters) => (value: string) => setFilter(key, value);
  const uniq = (values: (string | null | undefined)[]) => [...new Set(values.filter((value): value is string => Boolean(value)))].sort();
  const options = {
    property: uniq(all.map((item) => item.propertyId)),
    unit: uniq(all.filter((item) => !filters.property || item.propertyId === filters.property).map((item) => item.unit)),
    category: uniq(all.map((item) => item.category)),
    staff: uniq(all.map((item) => item.ownerId ?? state.clients.find((client) => client.id === item.clientId)?.ownerId)),
    source: uniq(all.map((item) => state.clients.find((client) => client.id === item.clientId)?.source)).map(sourceKey),
    reason: uniq(all.flatMap((item) => [item.primaryReason, ...item.secondaryReasons])),
  };
  const select = (key: keyof LostFilters, label: string, values: string[], name: (value: string) => string) => (
    <label className="cd-ld-filter"><span>{label}</span><select className="cd-select cd-select--sm" value={String(filters[key])} onChange={(event) => set(key)(event.target.value)}><option value="">{A.all}</option>{values.map((value) => <option key={value} value={value}>{name(value)}</option>)}</select></label>
  );
  const exportCsv = () => {
    const rows: (string | number)[][] = [
      [serverMode ? L.csv.title : L.csv.titleDemo], [L.csv.made, fmt.stamp(state, clock())], [L.csv.period, filters.days || "all"],
      [L.csv.filters, filtersLine(filters)], ...(capped ? [[L.a.capped(capped)]] : []), [],
      ...aggregatedRows(stats),
    ];
    const text = String.fromCharCode(0xfeff) + rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `MEGAPARC-lost-deals${serverMode ? "" : "-DEMO"}-${fmt.dayNumeric(dayOf(state, ctx.now))}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const compareRows = ["moscova-9", "moscova-20"].map((id) => stats.byProperty.find((row) => row.propertyId === id) ?? { propertyId: id, qualified: 0, open: 0, postponed: 0, won: 0, lost: 0, winRate: null, topReason: null, gap: null });
  const filtered = Object.entries(filters).some(([key, value]) => (key === "days" ? value !== NO_FILTERS.days : Boolean(value)));
  // (Codex LD-P2-001) the working set carries the latest 1 000 opportunities: when there are more, the figures say so — never a silent cut
  const limit = deskStore.get().state?.limits?.opportunities;
  const capped = limit?.more ? limit.shown : 0;
  return (
    <section className="cd-ld" aria-label={A.title} ref={block}>
      <header className="cd-ld__head">
        <div><h2 className="cd-ld__title"><Icon name="chart" size={18} />{A.title}</h2><p className="cd-muted">{A.lead}</p></div>
        {ctx.may("analytics.export") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={exportCsv}><Icon name="download" size={16} /><span>{A.export}</span></button> : null}
      </header>
      <div className="cd-ld-filters" role="group" aria-label={A.filters}>
        <label className="cd-ld-filter"><span>{A.period}</span><select className="cd-select cd-select--sm" value={filters.days} onChange={(event) => set("days")(event.target.value)}>{LOST_DAYS.map((days) => <option key={days} value={days}>{A.periods[days]}</option>)}</select></label>
        {select("property", A.property, options.property, propertyName)}
        {options.unit.length ? select("unit", A.unit, options.unit, (value) => value) : null}
        {select("area", A.area, [...AREA_BUCKETS], (value) => A.areas[value] ?? value)}
        {options.category.length ? select("category", A.category, options.category, names.category) : null}
        {select("staff", A.staff, options.staff, (id) => fmt.staffName(state, id))}
        <label className="cd-ld-filter"><span>{A.source}</span><select className="cd-select cd-select--sm" value={filters.source} onChange={(event) => set("source")(event.target.value)}><option value="">{A.all}</option><SourceOptions present={options.source} current={filters.source} /></select></label>
        {select("stage", A.stage, [...OPEN_STAGES], (code) => t.stage[code as DealStage] ?? code)}
        {options.reason.length ? select("reason", A.reason, options.reason, names.reason) : null}
        {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={resetFilters}>{A.reset}</button> : null}
      </div>
      {capped ? <p className="cd-band cd-band--warn cd-band--inline" role="status"><Icon name="alert" size={16} /><span>{A.capped(capped)}</span></p> : null}
      {!list.length ? <Panel><Empty text={A.empty} icon="chart" /></Panel> : (
        <>
          <div className="cd-kpis">
            <Kpi icon="deals" label={A.kpi.qualified} value={fmt.number(stats.qualified)} note={`${A.kpi.open}: ${stats.open}`} />
            <Kpi icon="checkCircle" label={A.kpi.won} value={fmt.number(stats.won)} tone={stats.won ? "success" : undefined} />
            <Kpi icon="xCircle" label={A.kpi.lost} value={fmt.number(stats.lost)} />
            <Kpi icon="hourglass" label={A.kpi.postponed} value={fmt.number(stats.postponed)} tone="pending" />
            <Kpi icon="chart" label={A.kpi.winRate} value={n.share(stats.winRate)} note={A.kpi.winRateNote} tone="info" />
            <Kpi icon="flag" label={A.kpi.competitor} value={fmt.number(stats.competitor)} tone={stats.competitor ? "attention" : undefined} />
          </div>
          <div className="cd-grid-half">
            <Panel title={A.outcomes}>
              <Bars total={stats.total} rows={(["won", "client_declined", "megaparc_declined", "competitor", "no_response", "postponed", "not_target", "duplicate"] as Outcome[]).filter((code) => stats.byOutcome[code]).map((code) => ({ key: code, label: <OutcomeChip outcome={code} />, value: stats.byOutcome[code] ?? 0, note: UNQUALIFIED.includes(code) ? L.groups.excluded.toLowerCase() : undefined }))} />
            </Panel>
            <Panel title={A.reasons}>
              {stats.lost ? (
                <>
                  <p className="cd-muted">{A.reasonsNote(stats.lost)}</p>
                  <Bars total={stats.lost} rows={Object.entries(stats.byReason).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([code, value]) => ({ key: code, label: <><Icon name="flag" size={14} />{names.reason(code)}<span className="cd-tag">{names.group(reasonGroup(code))}</span></>, value }))} />
                  {Object.keys(stats.secondary).length ? <p className="cd-opp__tags"><span className="cd-muted">{A.secondary}:</span>{Object.entries(stats.secondary).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([code, value]) => <span key={code} className="cd-tag">{names.reason(code)} · {value}</span>)}</p> : null}
                </>
              ) : <Empty text={A.empty} icon="check" />}
            </Panel>
          </div>
          <div className="cd-grid-half">
            <Panel title={A.basis}>
              <Bars total={stats.lost} rows={[{ key: "stated", label: A.basisRows.stated, value: stats.stated }, { key: "assumed", label: A.basisRows.assumed, value: stats.assumed }, { key: "unknown", label: A.basisRows.unknown, value: stats.unknown }]} />
            </Panel>
            <Panel title={A.stages}>
              {Object.keys(stats.byStage).length ? <Bars total={stats.lost} rows={OPEN_STAGES.filter((code) => stats.byStage[code]).map((code) => ({ key: code, label: t.stage[code], value: stats.byStage[code] ?? 0 }))} /> : <Empty text={A.empty} icon="check" />}
            </Panel>
          </div>
          <div className="cd-grid-half">
            <Panel title={A.gap}>
              {stats.gap ? (
                <div className="cd-ld-gap">
                  <p className="cd-ld-gap__value">{n.signedPct(stats.gap.medianPct)}</p>
                  <p>{A.gapLine(n.signedPct(stats.gap.medianPct), n.money(stats.gap.medianAbs, stats.gap.currency || undefined), stats.gap.n)}</p>
                  <p className="cd-muted">{A.gapBasis(stats.gap.currency, stats.gap.vat === "included" ? L.vatIncluded : L.vatExcluded, stats.gap.kind === "monthly" || stats.gap.basis === "month" ? L.perMonth : L.perM2)}{stats.gap.excluded ? ` · ${A.gapExcluded(stats.gap.excluded)}` : ""}</p>
                  <p className="cd-muted cd-muted--note">{L.deviationNote}</p>
                </div>
              ) : <Empty text={A.gapNone} icon="chart" />}
            </Panel>
            <Panel title={A.days}>
              <dl className="cd-facts cd-facts--two">
                <div><dt>{A.daysWin}</dt><dd className="cd-ld-num">{stats.daysToWin === null ? "—" : A.daysValue(Math.round(stats.daysToWin))}</dd></div>
                <div><dt>{A.daysLose}</dt><dd className="cd-ld-num">{stats.daysToLose === null ? "—" : A.daysValue(Math.round(stats.daysToLose))}</dd></div>
              </dl>
            </Panel>
          </div>
          <Panel title={A.compare} className="cd-panelbox--table">
            <div className="cd-scroll">
              {/* the two properties side by side: a metric per row, a property per column — it fits a half column and a phone */}
              <table className="cd-table cd-ld-compare">
                <thead><tr><td />{compareRows.map((row) => <th key={row.propertyId} scope="col" className="is-num">{propertyName(row.propertyId)}</th>)}</tr></thead>
                <tbody>
                  {([
                    [A.cols.qualified, (row) => row.qualified, true],
                    [A.cols.open, (row) => row.open, true],
                    [A.cols.postponed, (row) => row.postponed, true],
                    [A.cols.won, (row) => row.won, true],
                    [A.cols.lost, (row) => row.lost, true],
                    [A.cols.winRate, (row) => n.share(row.winRate), true],
                    [A.cols.top, (row) => (row.topReason ? names.reason(row.topReason) : "—"), false],
                    [A.cols.gap, (row) => (row.gap && row.gap.n >= 3 ? n.signedPct(row.gap.medianPct) : "—"), true],
                  ] as [string, (row: (typeof compareRows)[number]) => ReactNode, boolean][]).map(([label, value, num]) => (
                    <tr key={label}><th scope="row">{label}</th>{compareRows.map((row) => <td key={row.propertyId} className={num ? "is-num" : "cd-ld-compare__text"}>{value(row)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </section>
  );
}

/* ================================================================== */
/* ACTIVE LEASING 1.0 — the funnel (OWNER 10.12.2026; Codex contract    */
/* docs/ACTIVE_LEASING_API_CONTRACT.md). Every read and write goes      */
/* through funnel-adapter.ts; every figure comes from ONE view          */
/* (funnel.ts viewOf), mapped once for the kit's card (useCardView).    */
/* The parts are d5's kit v2-2 (kit-v2.tsx): KanbanBoard · KanbanColumn */
/* · OpportunityCard · DataTable · Field · DueField · FormActions ·     */
/* useUnsavedGuard · PrototypeMark.                                     */
/* ================================================================== */
const VIEWS = ["board", "table"] as const;
const FILTER_KEYS = ["object", "owner", "source", "stage", "origin"] as const;
const SORT_KEYS = ["due", "client", "object", "stage", "owner", "potential"] as const;
/** the table's sorting as one address value (VIEW_KEYS keeps «sort» only): a column, «-desc» for the reverse order */
const SORT_VALUES = SORT_KEYS.flatMap((key) => [key, `${key}-desc`] as const);
type SortValue = (typeof SORT_VALUES)[number];
const LANE_TONE: Record<string, [Tone, IconName]> = { contract_signed: ["success", "checkCircle"], postponed: ["pending", "hourglass"], lost: ["neutral", "xCircle"], disqualified: ["neutral", "ban"] };
/** the board's terminal lanes in the kit's order: signed · postponed · closed without a contract · disqualified */
const TERMINAL: [string, KanbanOutcome][] = [[SIGNED, "won"], ["postponed", "postponed"], ["lost", "closed"], ["disqualified", "disqualified"]];
const CLOSE_GROUPS: ["success" | "lost" | "excluded", Outcome[]][] = [["success", ["won"]], ["lost", ["client_declined", "megaparc_declined", "competitor", "no_response"]], ["excluded", ["not_target", "duplicate"]]];
const FINISHED_SHOWN = 30;
const QUEUE_SHOWN = 12;
/** a prospect found by an employee: the dictionary's own-search codes (86, 10.12) — who found the client is the initiator, apart from the code */
const OWN_SEARCH = SOURCES.filter((entry) => entry.origin === "outbound").map((entry) => entry.code);

/** the move form's «Обращение» line: a call reads «Звонок», a dialogue «Диалог · Сайт» — a word is never said twice («Заявка на просмотр») */
const inquiryWords = (from: string, channel: string, call: boolean) => (call || from === channel ? channel : `${from} · ${channel}`);

export function LaneChip({ lane }: { lane: string }) {
  const F = useFunnelText();
  const [tone, icon] = LANE_TONE[lane] ?? ["info", "deals"];
  return <Chip tone={tone} icon={icon} label={F.stage[lane] ?? lane} />;
}

/** a source in words — the ONE dictionary (src/lib/visits/sources.ts) reads a code and every value stored before it, RO / RU */
function useSourceLabel() {
  const lang = useDeskLang();
  return useCallback((raw: string) => sourceLabel(raw, lang), [lang]);
}
const useSourceLang = (): SourceLang => (useDeskLang() === "ru" ? "ru" : "ro");
/** the source of a known client's next opportunity: the dictionary in its groups without the partners' codes (the referral registration's), or none */
function AddSourceSelect({ value, onChange, control }: { value: string; onChange: (code: string) => void; control: ControlProps }) {
  const lang = useSourceLang();
  return (
    <select {...control} className="cd-select" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{sourceLabel(null, lang)}</option>
      {SOURCE_GROUPS.map((group) => {
        const entries = SOURCES.filter((entry) => entry.group === group && entry.origin !== "broker");
        return entries.length ? <optgroup key={group} label={SOURCE_GROUP_LABEL[group][lang]}>{entries.map((entry) => <option key={entry.code} value={entry.code}>{entry.label[lang]}</option>)}</optgroup> : null;
      })}
    </select>
  );
}
/**
 * the source filter as 86's SourceSelect (partners.tsx): the ONE dictionary in its groups; a value the dictionary does not know — stored on an
 * older record, or arriving in a link (outbound, telegram …) — its own option in words, so the select never shows an empty choice
 */
function SourceOptions({ present, current }: { present: string[]; current: string }) {
  const lang = useSourceLang();
  const extra = [...new Set([...present, current])].filter((value) => value && !isSourceCode(value)).sort();
  return (
    <>
      {SOURCE_GROUPS.map((group) => (
        <optgroup key={group} label={SOURCE_GROUP_LABEL[group][lang]}>
          {SOURCES.filter((entry) => entry.group === group).map((entry) => <option key={entry.code} value={entry.code}>{entry.label[lang]}</option>)}
        </optgroup>
      ))}
      {extra.map((value) => <option key={value} value={value}>{sourceLabel(value, lang)}</option>)}
    </>
  );
}
/** a sentence the server wrote, in the interface language (its Romanian wording from the funnel text; a person's own words unchanged) */
export function useSaid() {
  const F = useFunnelText();
  const fmt = useFmt();
  return useCallback((text: string) => saidWords(F, text, fmt.server), [F, fmt]);
}
/** a due instant in the Desk's time zone: «сегодня, 16:00» · «12 дек., 10:00» */
export function useDue(ctx: Ctx) {
  const fmt = useFmt();
  const tz = ctx.state.config.timezone;
  const today = dayOf(ctx.state, ctx.now);
  return useCallback((ms: number) => { const z = toZoned(ms, tz); return `${fmt.dayRelative(z.date, today)}, ${z.time}`; }, [fmt, tz, today]);
}
export const placeOf = (row: Pick<FunnelView, "propertyId" | "unit">) => `${propertyName(row.propertyId)}${row.unit ? ` · ${row.unit}` : ""}`;
/** the four filters of the funnel live in the address (V2-1 nav-state): a link can be shared, a step back returns to it */
function useFunnelFilters(): [FunnelFilters, (key: keyof FunnelFilters, value: string) => void, () => void] {
  const object = useQueryValue("object") ?? "", owner = useQueryValue("owner") ?? "", source = useQueryValue("source") ?? "", stage = useQueryValue("stage") ?? "", origin = useQueryValue("origin") ?? "";
  const filters = useMemo(() => ({ object, owner, source, stage, origin }), [object, owner, source, stage, origin]);
  const set = useCallback((key: keyof FunnelFilters, value: string) => setAddress({ query: { [key]: value || null } }), []);
  const reset = useCallback(() => setAddress({ query: Object.fromEntries(FILTER_KEYS.map((key) => [key, null])) }), []);
  return [filters, set, reset];
}

/** the financial potential: the offered monthly rent of one currency (a forecast) — a missing figure is said in words, never «0» */
function Potential({ view }: { view: FunnelView }) {
  const k = useKitNumbers();
  return view.potential ? <span className="cd-mono">{k.money(view.potential.minor, view.potential.currency)}</span> : <DataStatusLabel status={ownStatus(null)} compact />;
}

/* ------------------------------------------------------------------ */
/* the forms: a refusal is said in words beside its field, otherwise in  */
/* the form's actions; nothing is marked done before the answer         */
/* ------------------------------------------------------------------ */
const FIELD_OF: Record<string, string> = {
  result_required: "result", next_action_required: "nextAction", next_due: "due", same_due: "due", return_at: "returnAt", reason_required: "reason", note_required: "reason", stage: "stage",
  outcome: "outcome", reason: "primary", basis_required: "basis", responsible: "owner", same_responsible: "owner", company: "company", business_segment: "segment", contact: "phone",
  email: "email", property: "property", needs: "needs", source: "source", initiator: "initiator", duplicate_reason: "apartReason",
  area: "area", category: "category", client: "name",
};
function useSubmit(onDone: () => void) {
  const F = useFunnelText();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const run = useCallback(async <T,>(operation: () => Promise<FunnelOutcome<T>>): Promise<FunnelOutcome<T> | null> => {
    if (busy) return null;
    setBusy(true);
    setCode("");
    const answer = await operation();
    setBusy(false);
    if (answer.ok) onDone();
    else if (!answer.waiting) setCode(answer.error);
    return answer;
  }, [busy, onDone]);
  const field = FIELD_OF[code];
  return {
    busy, code, setCode, run,
    /** the refusal of this field, in words */
    at: (key: string) => (code && field === key ? errorWords(F, code) : null),
    /** a refusal that belongs to no field */
    form: code && !field ? errorWords(F, code) : null,
  };
}
/** what was typed differs from what the form opened with — the drawer then asks before it closes (useUnsavedGuard) */
function useDirty(values: unknown, onDirty: (dirty: boolean) => void) {
  const [initial] = useState(() => JSON.stringify(values));
  const dirty = JSON.stringify(values) !== initial;
  useEffect(() => { onDirty(dirty); }, [dirty, onDirty]);
  useEffect(() => () => onDirty(false), [onDirty]);
  return dirty;
}
function TextField({ label, value, onChange, error, hint, optional, max = 300, type = "text", rows }: { label: string; value: string; onChange: (value: string) => void; error?: string | null; hint?: string; optional?: boolean; max?: number; type?: string; rows?: number }) {
  return (
    <Field label={label} hint={hint} error={error} required={!optional} optional={optional}>
      {(control) => (rows ? <textarea {...control} rows={rows} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} /> : <input {...control} type={type} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} />)}
    </Field>
  );
}
function SelectField({ label, value, onChange, error, children }: { label: string; value: string; onChange: (value: string) => void; error?: string | null; children: ReactNode }) {
  return <Field label={label} error={error} required>{(control) => <select {...control} className="cd-select" value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>}</Field>;
}
/** the next morning, 10:00 in the Desk's time zone — the first value a due field offers */
const tomorrowAt10 = (ctx: Ctx, days = 1) => fromZoned(addDays(dayOf(ctx.state, ctx.now), days), "10:00", ctx.state.config.timezone);

/* ------------------------------------------------------------------ */
/* «Переговоры»: the funnel page                                        */
/* ------------------------------------------------------------------ */
export function FunnelSection({ ctx }: { ctx: Ctx }) {
  const F = useFunnelText();
  const t = useDeskText();
  const fmt = useFmt();
  const { state } = ctx;
  const [view, setView] = useQueryParam("view", VIEWS, "board");
  const [filters, setFilter, resetFilters] = useFunnelFilters();
  // the open opportunity is part of the address (?deal=…): a link from a dialogue, a request or the analytics opens its card
  const openId = useQueryValue("deal");
  const setOpenId = useCallback((id: string | null) => setAddress({ query: { deal: id } }), []);
  const [adding, setAdding] = useState(false);
  const rows = useMemo(() => funnelRows(state, ctx.now), [state, ctx.now]);
  const shown = useMemo(() => filterRows(rows, filters), [rows, filters]);
  const queue = shown.filter((row) => row.needsClarification);
  const uniq = (values: (string | null)[]) => [...new Set(values.filter((value): value is string => Boolean(value)))].sort();
  const options: Record<keyof FunnelFilters, string[]> = { object: uniq(rows.map((row) => row.propertyId)), owner: uniq(rows.map((row) => row.ownerId)), source: uniq(rows.map((row) => sourceKey(row.source))), stage: [...LANES], origin: [...ORIGINS] };
  const label: Record<Exclude<keyof FunnelFilters, "source">, (value: string) => string> = { object: propertyName, owner: (id) => fmt.staffName(state, id), stage: (lane) => F.stage[lane] ?? lane, origin: (key) => F.origin[key] ?? key };
  const filtered = FILTER_KEYS.some((key) => filters[key]);
  const canAdd = ctx.may("offer.send");
  const open = openId ? rows.find((row) => row.id === openId || row.id === serverIdOf(openId)) ?? null : null;
  return (
    <>
      <PageHead eyebrow={t.nav.deals} title={F.title} lead={F.lead}>
        {canAdd ? <button type="button" className="cd-btn is-primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /><span>{F.add}</span></button> : null}
      </PageHead>
      {serverMode ? null : <PrototypeMark variant="band" />}
      {/* the summary (OWNER «PRODUCT EXCELLENCE», RM 11.12 «одно понятие — одно число»): THE figures of «Главная» — same answer, same
          period, same words (leasing-summary.tsx); a figure opens the same list as there */}
      <LeasingSummary ctx={ctx} from={t.nav.deals} label={F.summary.label} keys={["negotiations", "overdueDeals", "rent", "contracts"]} className="cd-funnel__kpis" />
      <div className="cd-toolbar">
        <div className="cd-ld-filters" role="group" aria-label={F.filters.label}>
          {FILTER_KEYS.map((key) => (
            <label key={key} className="cd-ld-filter"><span>{F.filters[key]}</span>
              <select className="cd-select cd-select--sm" value={filters[key]} onChange={(event) => setFilter(key, event.target.value)}>
                <option value="">{F.filters.all}</option>
                {key === "source" ? <SourceOptions present={options.source} current={filters.source} /> : options[key].map((value) => <option key={value} value={value}>{label[key](value)}</option>)}
              </select>
            </label>
          ))}
          {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={resetFilters}>{F.filters.reset}</button> : null}
        </div>
        <span className="cd-segment" role="group" aria-label={F.views.label}>
          {VIEWS.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={view === key} onClick={() => setView(key)}>{F.views[key]}</button>)}
        </span>
      </div>
      {filtered ? <p className="cd-muted" role="status">{F.filters.shown(shown.length, rows.length)}</p> : null}
      {queue.length ? <ClarifyQueue ctx={ctx} rows={queue} onOpen={setOpenId} /> : null}
      {view === "table" ? <FunnelTable ctx={ctx} rows={shown} onOpen={setOpenId} /> : <FunnelBoard ctx={ctx} rows={shown} onOpen={setOpenId} onAdd={canAdd ? () => setAdding(true) : undefined} />}
      <ReactivationPanel ctx={ctx} />
      {open ? <OpportunityDrawer key={open.id} ctx={ctx} view={open} onClose={() => setOpenId(null)} /> : null}
      {adding ? <ProspectDrawer ctx={ctx} onClose={() => setAdding(false)} onCreated={(id) => { setAdding(false); setOpenId(id); }} /> : null}
    </>
  );
}

/**
 * «Требуют уточнения» — compact (R2): one line with the count and the reasons; the records unfold on demand (open by itself while there
 * are three or fewer). A record leaves the queue only when its owner, next action and due date are filled in the opportunity card.
 */
function ClarifyQueue({ ctx, rows, onOpen }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  const [open, setOpen] = useState(rows.length <= 3);
  const tally = new Map<string, number>();
  for (const row of rows) tally.set(row.clarificationReason ?? "", (tally.get(row.clarificationReason ?? "") ?? 0) + 1);
  const reasons = [...tally].map(([code, n]) => `${F.queue.reason[code] ?? F.queue.title} · ${n}`).join(" · ");
  return (
    <details className="cd-disclosure cd-clarify" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><Icon name="alert" size={16} /><span>{F.queue.title}</span><span className="cd-count">{rows.length}</span><span className="cd-muted">{reasons}</span></summary>
      <div>
      <p className="cd-muted">{F.queue.lead}</p>
      <ul className="cd-rows cd-rows--tight">
        {rows.slice(0, QUEUE_SHOWN).map((row) => (
          <li key={row.id} className="cd-line">
            <button type="button" className="cd-row" onClick={() => onOpen(row.id)}>
              <span className="cd-row__body"><span className="cd-row__main">{row.company || row.person || "—"}</span><span className="cd-row__meta"><span>{placeOf(row)}</span><span>{F.queue.reason[row.clarificationReason ?? ""] ?? F.queue.title}</span></span></span>
              {ctx.may("offer.send") ? <span className="cd-chip is-attention"><Icon name="alert" size={14} /><span>{F.queue.open}</span></span> : null}
            </button>
          </li>
        ))}
      </ul>
      {rows.length > QUEUE_SHOWN ? <p className="cd-muted">{F.more(rows.length - QUEUE_SHOWN)}</p> : null}
      </div>
    </details>
  );
}

const byDue = (a: FunnelView, b: FunnelView) => (a.nextDue ?? Number.MAX_SAFE_INTEGER) - (b.nextDue ?? Number.MAX_SAFE_INTEGER);
const byClosed = (a: FunnelView, b: FunnelView) => (b.closedAt ?? b.updatedAt) - (a.closedAt ?? a.updatedAt);

/** the ONE mapping of a funnel row to the kit's card (d5 kit v2-2): the server's values only; «overdue» is the funnel's, in the Desk's zone */
/**
 * R2 card (d5 kit 5b12b4d2): the source from the ONE dictionary, the last result (the latest completed action of the opportunity, its own
 * words) and the stage — the stage only where no column says it (the client card's list); the board passes none.
 */
function useCardView(ctx: Ctx, { withStage = false, board = false }: { withStage?: boolean; board?: boolean } = {}) {
  const F = useFunnelText();
  const fmt = useFmt();
  const said = useSaid();
  const source = useSourceLabel();
  return useCallback((row: FunnelView): OpportunityCardView => ({
    id: row.id,
    client: row.company || row.person || "—",
    contact: row.company && row.person ? row.person : null,
    property: placeOf(row),
    area: row.area ? `${fmt.number(row.area)} m²` : null,
    owner: row.ownerId ? fmt.staffName(ctx.state, row.ownerId) : null,
    nextAction: row.nextAction ? said(row.nextAction) : null,
    nextDue: row.nextDue,
    overdue: row.overdue,
    postponedUntil: row.lane === "postponed" ? row.nextContactAt : null,
    needsClarification: row.needsClarification,
    // an older record (0019 «legacy») has no known origin — the card then names none rather than guess
    origin: row.originKind === "outbound" || row.originKind === "inbound" || row.originKind === "broker" ? row.originKind : null,
    potentialRent: row.potential,
    // on the board the source is said by the filter and the table — one quieter line less on every card (OWNER «PRODUCT EXCELLENCE», 11.12)
    source: !board && row.source && row.source !== "legacy" ? source(row.source) : null,
    stage: withStage ? F.stage[row.lane] ?? row.lane : null,
    lastResult: row.lastResult?.result ? { text: said(row.lastResult.result), at: row.lastResult.completedAt } : null,
  }), [F, fmt, said, source, ctx.state, withStage, board]);
}

/** the Kanban: the eight open stages of the contract (the funnel's ramp), then signed · postponed · closed · disqualified */
function FunnelBoard({ ctx, rows, onOpen, onAdd }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void; onAdd?: () => void }) {
  const F = useFunnelText();
  const card = useCardView(ctx, { board: true });
  // R2: the strip over the twelve columns (d5 kit f6f09209) — the stages in their order with their counts, then the terminal lanes
  const nav: KanbanNavItem[] = [
    ...FUNNEL_OPEN.map((stage) => ({ title: F.stage[stage], count: rows.filter((row) => row.lane === stage).length })),
    ...TERMINAL.map(([lane, outcome]) => ({ title: F.stage[lane], count: rows.filter((row) => row.lane === lane).length, outcome })),
  ];
  return (
    <KanbanBoard label={F.title} nav={nav}>
      {FUNNEL_OPEN.map((stage, index) => {
        const items = rows.filter((row) => row.lane === stage).sort(byDue);
        return (
          <KanbanColumn key={stage} title={F.stage[stage]} count={items.length} step={index + 1}
            footer={stage === "prospect" && onAdd ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={onAdd}><Icon name="plus" size={14} /><span>{F.addShort}</span></button> : undefined}>
            {items.map((row) => <OpportunityCard key={row.id} view={card(row)} now={ctx.now} onOpen={onOpen} />)}
          </KanbanColumn>
        );
      })}
      {TERMINAL.map(([lane, outcome]) => {
        const items = rows.filter((row) => row.lane === lane).sort(lane === "postponed" ? byDue : byClosed);
        return (
          <KanbanColumn key={lane} title={F.stage[lane]} count={items.length} outcome={outcome}>
            {items.slice(0, FINISHED_SHOWN).map((row) => <OpportunityCard key={row.id} view={card(row)} now={ctx.now} onOpen={onOpen} />)}
            {items.length > FINISHED_SHOWN ? <p className="cd-kcol__empty">{F.more(items.length - FINISHED_SHOWN)}</p> : null}
          </KanbanColumn>
        );
      })}
    </KanbanBoard>
  );
}

/** the table (d5 DataTable): sorting kept in the address, a row opens the card, the totals keep each currency apart */
function FunnelTable({ ctx, rows, onOpen }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  const fmt = useFmt();
  const said = useSaid();
  const source = useSourceLabel();
  const due = useDue(ctx);
  const k = useKitNumbers();
  const [sortValue, setSort] = useQueryParam<SortValue>("sort", SORT_VALUES, "due");
  const sortDir = sortValue.endsWith("-desc") ? "desc" : "asc";
  const sortKey = sortValue.replace(/-desc$/, "");
  const owner = useCallback((row: FunnelView) => (row.ownerId ? fmt.staffName(ctx.state, row.ownerId) : ""), [fmt, ctx.state]);
  const columns: DataColumn<FunnelView>[] = [
    { key: "client", label: F.table.cols.client, primary: true, render: (row) => <><b className="cd-cx-one" title={row.company || row.person || ""}>{row.company || row.person || "—"}</b><span className="cd-cx-sub">{[row.company ? row.person : "", source(row.source)].filter(Boolean).join(" · ")}</span></>, sortValue: (row) => row.company || row.person },
    // the source rides under the client (it is not a sort key); the place takes two lines at most — the row fits 1440 in RU
    { key: "object", label: F.table.cols.object, render: (row) => <span className="cd-cx-one is-short" title={placeOf(row)}>{placeOf(row)}</span>, sortValue: placeOf },
    { key: "stage", label: F.table.cols.stage, render: (row) => <LaneChip lane={row.lane} />, sortValue: (row) => LANES.indexOf(row.lane) },
    {
      key: "due", label: F.table.cols.next, sortValue: (row) => row.nextDue,
      render: (row) => (row.needsClarification ? <span className="cd-cx-text is-late">{F.queue.reason[row.clarificationReason ?? ""] ?? F.queue.title}</span> : (
        <>
          <span className="cd-cx-text" title={row.nextAction ? said(row.nextAction) : undefined}>{row.nextAction ? said(row.nextAction) : "—"}</span>
          {row.nextDue ? <span className={`cd-cx-due${row.overdue ? " is-late" : ""}`}>{due(row.nextDue)}{row.overdue ? ` · ${F.card.overdue}` : ""}</span> : null}
        </>
      )),
    },
    { key: "owner", label: F.table.cols.owner, wideOnly: true, render: (row) => (owner(row) ? <span className="cd-cx-one is-short" title={owner(row)}>{owner(row)}</span> : "—"), sortValue: owner },
    { key: "potential", label: F.table.cols.potential, num: true, render: (row) => <Potential view={row} />, sortValue: (row) => row.potential?.minor ?? null },
  ];
  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>();
    for (const row of rows) if (row.potential && (row.outcome === null || row.outcome === "postponed")) byCurrency.set(row.potential.currency, (byCurrency.get(row.potential.currency) ?? 0) + row.potential.minor);
    return [...byCurrency.entries()];
  }, [rows]);
  const onSort = (next: DataSort) => { const value = `${next.key}${next.dir === "desc" ? "-desc" : ""}`; if ((SORT_VALUES as readonly string[]).includes(value)) setSort(value as SortValue); };
  return (
    <Panel className="cd-panelbox--table">
      <DataTable<FunnelView> caption={F.title} columns={columns} rows={rows} rowKey={(row) => row.id} sort={{ key: sortKey, dir: sortDir }} onSort={onSort}
        onOpen={(row) => onOpen(row.id)} rowTone={(row) => (row.overdue || row.needsClarification ? "attention" : null)} empty={<EmptyState icon="search" title={F.table.empty} />} />
      <p className="cd-muted cd-muted--note">
        {F.table.total(rows.length)} · {F.table.potential}: {totals.length ? totals.map(([currency, minor]) => k.money(minor, currency)).join(" · ") : <DataStatusLabel status={ownStatus(null)} compact />} — {F.card.potentialNote}
      </p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* the opportunity card                                                 */
/* ------------------------------------------------------------------ */
type CardMode = "result" | "reschedule" | "assign" | "clarify" | "reopen" | "edit" | null;
/** the opportunity card — from the funnel, or on top of the client card (inClient: the way back to the client is the card underneath) */
export function OpportunityDrawer({ ctx, view, onClose, inClient = false }: { ctx: Ctx; view: FunnelView; onClose: () => void; inClient?: boolean }) {
  const F = useFunnelText();
  const said = useSaid();
  const fmt = useFmt();
  const names = useCodeNames();
  const source = useSourceLabel();
  const due = useDue(ctx);
  const { state } = ctx;
  const [mode, setMode] = useState<CardMode>(null);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedGuard(dirty);
  const [history, setHistory] = useState<FunnelOutcome<FunnelHistory> | null>(null);
  // «Согласования» tab (prototype, OWNER 11.12.2026): «Карточка» = the card as it is, «Согласования» = DealApprovalsTab
  const [cardTab, setCardTab] = useState<"card" | "approvals">("card");
  const approvalsTab = useApprovalsTabLabels();
  const client = state.clients.find((item) => item.id === view.clientId);
  const record = opportunityOf(state, view.id);
  // the demonstration reads its own record; the server's history does not depend on the working set — it is read again when the opportunity changes
  const historyState = serverMode ? null : state;
  useEffect(() => {
    let alive = true;
    void funnel.history(historyState, view.id).then((answer) => { if (alive) setHistory(answer); });
    return () => { alive = false; };
  }, [view.id, view.updatedAt, historyState]);
  const live = view.outcome === null || view.outcome === "postponed";
  const active = live && !view.needsClarification && Boolean(view.nextAction && view.nextDue && view.ownerId);
  const lastDone = history?.ok ? [...history.data.actions].filter((row) => row.status === "completed").sort((a, b) => (b.completed_at ?? 0) - (a.completed_at ?? 0))[0] ?? null : null;
  const contact = client && !client.masked ? [client.phone, client.email].filter(Boolean).join(" · ") : null;
  const close = () => { if (guard.confirmLeave()) onClose(); };
  const choose = (next: CardMode) => { if (mode && mode !== next && !guard.confirmLeave()) return; setMode(mode === next ? null : next); };
  // one primary action on the screen: while a form is open its «Сохранить» is the primary
  const button = (key: Exclude<CardMode, null>, text: string, primary: boolean, icon: IconName) => (
    <button type="button" className={`cd-btn ${primary && !mode ? "is-primary" : primary ? "is-secondary" : "is-tertiary"} is-sm`} aria-expanded={mode === key} onClick={() => choose(key)}><Icon name={icon} size={14} /><span>{text}</span></button>
  );
  const done = useCallback(() => setMode(null), []);
  return (
    <Drawer title={view.company || view.person || "—"} kicker={placeOf(view)} onClose={close} size="lg"
      head={<div className="cd-drawer__chips"><LaneChip lane={view.lane} /><span className="cd-tag">{source(view.source)}</span>{view.overdue ? <span className="cd-chip is-attention"><Icon name="clock" size={14} /><span>{F.card.overdue}</span></span> : null}</div>}>
      {view.needsClarification ? <p className="cd-band cd-band--warn cd-band--inline" role="status"><Icon name="alert" size={16} /><span>{F.card.clarifyLead}{view.clarificationReason ? ` (${F.queue.reason[view.clarificationReason] ?? view.clarificationReason})` : ""}</span></p> : null}
      {/* «Согласования» tab (prototype, OWNER 11.12.2026): only in the demonstration (PROTOTYPES_ON); the card's own markup below is unchanged */}
      {PROTOTYPES_ON ? (
        <div className="cd-tabs" role="tablist" aria-label={`${approvalsTab.card} · ${approvalsTab.approvals}`}>
          <button type="button" role="tab" aria-selected={cardTab === "card"} onClick={() => setCardTab("card")}>{approvalsTab.card}</button>
          <button type="button" role="tab" aria-selected={cardTab === "approvals"} onClick={() => setCardTab("approvals")}><Icon name="checklist" size={16} />{approvalsTab.approvals}</button>
        </div>
      ) : null}
      {PROTOTYPES_ON && cardTab === "approvals" ? <DealApprovalsTab ctx={ctx} opportunityId={view.id} /> : <>

      <section className="cd-sec" aria-label={F.card.next}>
        <h3 className="cd-sec__title"><Icon name="clock" size={16} /><span>{F.card.next}</span></h3>
        {active && view.nextAction && view.nextDue ? (
          <p><b>{said(view.nextAction)}</b> <span className={view.overdue ? "is-late" : "cd-muted"}>· {due(view.nextDue)}{view.overdue ? ` · ${F.card.overdue}` : ""}</span></p>
        ) : !live ? (
          <p className="cd-muted">{view.outcome ? names.outcome(view.outcome) : ""}{view.primaryReason ? ` · ${names.reason(view.primaryReason)}` : ""}{view.closedAt ? ` · ${F.card.closed(fmt.dayNumeric(dayOf(state, view.closedAt)))}` : ""}</p>
        ) : <p className="cd-muted">{F.card.none}</p>}
        {view.outcome === "postponed" && view.nextContactAt ? <p className="cd-muted">{F.card.returnOn(fmt.dayNumeric(dayOf(state, view.nextContactAt)))}</p> : null}
        <div className="cd-actions">
          {view.needsClarification && live && ctx.may("offer.send") ? button("clarify", F.actions.clarify, true, "check") : null}
          {active && (ctx.may("offer.send") || ctx.may("deal.close")) ? button("result", F.actions.result, true, "checkCircle") : null}
          {active && ctx.may("offer.send") ? button("reschedule", F.actions.reschedule, false, "clock") : null}
          {active && ctx.may("client.transfer") ? button("assign", F.actions.assign, false, "arrowRight") : null}
          {!live && ctx.may("deal.close") ? button("reopen", F.actions.reopen, true, "arrowLeft") : null}
          {live && !view.masked && record && ctx.may("offer.send") ? button("edit", F.client.edit, false, "note") : null}
        </div>
        {mode === "result" && record ? <ResultForm ctx={ctx} view={view} onDone={done} onDirty={setDirty} /> : null}
        {mode === "reschedule" ? <RescheduleForm ctx={ctx} view={view} onDone={done} onDirty={setDirty} /> : null}
        {mode === "assign" ? <AssignForm ctx={ctx} view={view} onDone={done} onDirty={setDirty} /> : null}
        {mode === "clarify" ? <ActivateForm ctx={ctx} view={view} kind="clarify" onDone={done} onDirty={setDirty} /> : null}
        {mode === "reopen" && record ? <ActivateForm ctx={ctx} view={view} kind="reopen" lostStage={record.lostStage} onDone={done} onDirty={setDirty} /> : null}
        {mode === "edit" && record ? <EditForm ctx={ctx} view={view} record={record} onDone={done} onDirty={setDirty} /> : null}
      </section>

      <section className="cd-sec" aria-label={F.card.done}>
        <h3 className="cd-sec__title"><Icon name="checkCircle" size={16} /><span>{F.card.done}</span></h3>
        {history === null ? <p className="cd-muted">{F.card.loading}</p> : lastDone ? (
          <p><b>{said(lastDone.result ?? "")}</b> <span className="cd-muted">· {said(lastDone.action_text)} · {lastDone.completed_at ? fmt.stamp(state, lastDone.completed_at) : ""} · {fmt.staffName(state, lastDone.completed_by)}</span></p>
        ) : <p className="cd-muted">{F.card.noHistory}</p>}
      </section>

      <section className="cd-sec" aria-label={F.card.client}>
        <dl className="cd-facts cd-facts--two">
          <div><dt>{F.card.client}</dt><dd>{view.company || view.person || "—"}{view.company && view.person ? <><br /><span className="cd-muted">{view.person}</span></> : null}</dd></div>
          <div><dt>{F.card.contact}</dt><dd>{view.masked ? F.card.hidden : contact || F.card.none}</dd></div>
          <div><dt>{F.card.source}</dt><dd>{source(view.source)}{view.sourceDetail ? ` · ${view.sourceDetail}` : ""}</dd></div>
          <div><dt>{F.card.origin}</dt><dd>{view.originKind ? F.origin[view.originKind] ?? view.originKind : F.card.none}</dd></div>
          <div><dt>{F.card.initiator}</dt><dd>{view.initiatorId ? fmt.staffName(state, view.initiatorId) : F.card.none}</dd></div>
          <div><dt>{F.card.owner}</dt><dd>{view.ownerId ? <span className="cd-person"><Avatar name={fmt.staffName(state, view.ownerId)} size="sm" />{fmt.staffName(state, view.ownerId)}</span> : F.card.none}</dd></div>
          <div><dt>{F.card.object}</dt><dd>{placeOf(view)}{view.area ? ` · ${fmt.number(view.area)} m²` : ""}</dd></div>
          <div><dt>{F.card.segment}</dt><dd>{view.segment || (view.category ? names.category(view.category) : F.card.none)}</dd></div>
          <div><dt>{F.card.stage}</dt><dd><LaneChip lane={view.lane} /></dd></div>
          <div><dt>{F.card.potential}</dt><dd><Potential view={view} />{view.potential ? <span className="cd-muted"> · {F.card.potentialNote}</span> : null}</dd></div>
          {view.inquiries.length ? <div><dt>{F.inquiry.inquiries(view.inquiries.length)}</dt><dd>{view.inquiries.map((item) => <span key={`${item.kind}-${item.refId}`}>{F.inquiry.channel[item.channel] ?? item.channel} · {F.inquiry.mode[item.mode] ?? item.mode} · <span className="cd-muted">{fmt.stamp(state, item.linkedAt)}</span><br /></span>)}</dd></div> : null}
        </dl>
      </section>

      <section className="cd-sec" aria-label={F.card.history}>
        <h3 className="cd-sec__title"><Icon name="clock" size={16} /><span>{F.card.history}</span></h3>
        {history === null ? <p className="cd-muted">{F.card.loading}</p> : history.ok ? <HistoryList ctx={ctx} history={history.data} /> : <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{history.error === "not_found" ? F.card.historyError : errorWords(F, history.error)}</span></p>}
      </section>
      </>}{/* end of the «Карточка» tab (prototype tabs, OWNER 11.12.2026) */}

      {inClient ? null : (
        <div className="cd-actions">
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => { if (!guard.confirmLeave()) return; onClose(); ctx.open({ client: view.clientId }); }}><Icon name="arrowRight" size={14} /><span>{F.card.openClient}</span></button>
        </div>
      )}
    </Drawer>
  );
}

/** the journals as one line of events, newest first — an action's result, a moved due date, a transfer, a change of stage */
function HistoryList({ ctx, history }: { ctx: Ctx; history: FunnelHistory }) {
  const F = useFunnelText();
  const said = useSaid();
  const fmt = useFmt();
  const due = useDue(ctx);
  const { state } = ctx;
  const stageName = (code: string) => F.stage[code] ?? code;
  const byId = new Map(history.actions.map((row) => [row.id, row]));
  const reasonLine = (text: string | null) => (text ? <><br /><span className="cd-muted">{F.history.reasonLabel}: </span>{text}</> : null);
  const actionLine = (row: ActionRow): { at: number; who: string | null; head: string; body: ReactNode } => {
    const next = row.superseded_by ? byId.get(row.superseded_by) : undefined;
    if (row.status === "rescheduled") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: F.history.status.rescheduled, body: <>{said(row.action_text)} · {F.history.moved(due(row.due_at), next ? due(next.due_at) : "—")}{reasonLine(row.result)}</> };
    if (row.status === "transferred") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: F.history.status.transferred, body: <>{F.history.handed(fmt.staffName(state, row.assigned_to), next ? fmt.staffName(state, next.assigned_to) : "—")}{reasonLine(row.result)}</> };
    if (row.status === "completed") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: `${F.history.status.completed} · ${F.history.code[row.result_code ?? ""] ?? row.result_code ?? ""}`, body: <>{said(row.action_text)}{row.result ? <><br /><span className="cd-muted">{F.history.result}: </span>{said(row.result)}</> : null}</> };
    if (row.status === "cancelled") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: `${F.history.status.cancelled}${row.result_code ? ` · ${F.history.code[row.result_code] ?? row.result_code}` : ""}`, body: <>{said(row.action_text)}{reasonLine(row.result)}</> };
    // a replacement row repeats the reason the superseded row already shows
    return { at: row.created_at, who: row.created_by, head: F.history.status.planned, body: <>{said(row.action_text)} · {F.history.due(due(row.due_at))}</> };
  };
  const stageLine = (row: StageRow) => ({
    at: row.changed_at, who: row.changed_by, head: row.from_stage ? F.history.stage(stageName(row.from_stage), stageName(row.to_stage)) : F.history.opened(stageName(row.to_stage)),
    body: row.reason ? <span className="cd-muted">{F.history.reason[row.reason] ?? said(row.reason)}</span> : null,
  });
  const lines = [
    ...history.actions.map((row) => ({ key: `a-${row.id}`, ...actionLine(row) })),
    ...history.stages.map((row) => ({ key: `s-${row.id}`, ...stageLine(row) })),
  ].sort((a, b) => b.at - a.at);
  if (!lines.length) return <p className="cd-muted">{F.card.noHistory}</p>;
  return (
    <ol className="cd-timeline">
      {lines.map((line) => (
        <li key={line.key}>
          <p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(state, line.at)}</span>{line.who ? ` · ${fmt.staffName(state, line.who)}` : ""} · {line.head}</p>
          {line.body ? <p className="cd-timeline__text">{line.body}</p> : null}
        </li>
      ))}
    </ol>
  );
}

type FormProps = { ctx: Ctx; view: FunnelView; onDone: () => void; onDirty: (dirty: boolean) => void };

/** the dialogue «result + A / B / C / D»: what was done, then exactly one of: next action · another stage · postpone · close */
function ResultForm({ ctx, view, onDone, onDirty }: FormProps) {
  const F = useFunnelText();
  const said = useSaid();
  const L = useLostText();
  const names = useCodeNames();
  const due = useDue(ctx);
  const choices: Disposition[] = ctx.may("deal.close") ? ["next", "stage", "postpone", "close"] : ["next", "stage", "postpone"];
  const [result, setResult] = useState("");
  const [choice, setChoice] = useState<Disposition>("next");
  const [nextAction, setNextAction] = useState("");
  const [nextDue, setNextDue] = useState<number | null>(() => tomorrowAt10(ctx));
  const [nextStage, setNextStage] = useState<string>(FUNNEL_OPEN[Math.min(FUNNEL_OPEN.indexOf(view.stage as (typeof FUNNEL_OPEN)[number]) + 1, FUNNEL_OPEN.length - 1)] ?? "initial_contact");
  const [stageReason, setStageReason] = useState("");
  const [reason, setReason] = useState("");
  const [returnAt, setReturnAt] = useState<number | null>(() => tomorrowAt10(ctx, 30));
  const [outcome, setOutcome] = useState("");
  const [primary, setPrimary] = useState("");
  const [basis, setBasis] = useState<"client" | "manager" | "">("");
  const dirty = useDirty({ result, choice, nextAction, nextDue, nextStage, stageReason, reason, returnAt, outcome, primary, basis }, onDirty);
  const submit = useSubmit(onDone);
  const lost = (LOST_OUTCOMES as readonly string[]).includes(outcome);
  const save = () => {
    const input: CompleteInput = choice === "next" ? { disposition: "next", actionResult: result, nextAction, nextDue }
      : choice === "stage" ? { disposition: "stage", actionResult: result, nextStage, stageReason: stageReason.trim() || undefined, nextAction, nextDue }
        : choice === "postpone" ? { disposition: "postpone", actionResult: result, reason, returnAt, nextAction: nextAction.trim() || undefined }
          : { disposition: "close", actionResult: result, outcome, primaryReason: lost ? primary || null : null, reasonBasis: lost && primary && primary !== "unknown" ? basis || null : null, reason: reason.trim() || undefined, note: reason.trim() || undefined };
    void submit.run(() => funnel.complete(ctx.state, ctx.actor, view.id, input));
  };
  const pick = (code: Disposition) => { setChoice(code); submit.setCode(""); };
  return (
    <div className="cd-panel" role="group" aria-label={F.result.title}>
      <p className="cd-panel__title"><Icon name="checkCircle" size={16} />{F.result.title}</p>
      {view.nextAction && view.nextDue ? <p className="cd-muted">{F.result.current}: <b>{said(view.nextAction)}</b> · {due(view.nextDue)}</p> : null}
      <TextField label={F.result.label} hint={F.result.help} value={result} onChange={setResult} rows={3} max={1600} error={submit.at("result")} />
      <fieldset className="cd-outcomes">
        <legend className="cd-outcomes__label">{F.result.next}</legend>
        <div className="cd-outcomes__list">
          {choices.map((code) => (
            <label key={code} className={`cd-outcome is-neutral${choice === code ? " is-on" : ""}`}>
              <input type="radio" name={`disposition-${view.id}`} value={code} checked={choice === code} onChange={() => pick(code)} />
              <span className="cd-outcome__name">{F.result.choice[code][0]}</span>
              <span className="cd-outcome__hint">{F.result.choice[code][1]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {choice === "stage" ? (
        <div className="cd-grid2">
          <SelectField label={F.result.nextStage} value={nextStage} onChange={setNextStage} error={submit.at("stage")}>{FUNNEL_OPEN.filter((code) => code !== view.stage).map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</SelectField>
          <TextField label={F.result.stageReason} value={stageReason} onChange={setStageReason} optional max={600} />
        </div>
      ) : null}
      {choice === "next" || choice === "stage" ? (
        <>
          <TextField label={F.result.nextAction} value={nextAction} onChange={setNextAction} error={submit.at("nextAction")} />
          <DueField label={F.card.due} value={nextDue} onChange={setNextDue} min={ctx.now} required error={submit.at("due")} />
        </>
      ) : null}
      {choice === "postpone" ? (
        <>
          <TextField label={F.result.postponeReason} value={reason} onChange={setReason} max={600} error={submit.at("reason")} />
          <DueField label={F.result.returnAt} value={returnAt} onChange={setReturnAt} min={ctx.now} time="10:00" required error={submit.at("returnAt")} />
          <TextField label={F.result.returnAction} value={nextAction} onChange={setNextAction} optional />
        </>
      ) : null}
      {choice === "close" ? (
        <>
          <fieldset className="cd-outcomes">
            <legend className="cd-visually-hidden">{F.result.outcome}</legend>
            {CLOSE_GROUPS.map(([group, codes]) => (
              <div key={group} className="cd-outcomes__group">
                <p className="cd-outcomes__label">{F.result.groups[group]}</p>
                <div className="cd-outcomes__list">
                  {codes.map((code) => { const [tone, icon] = OUTCOME_TONE[code]; return (
                    <label key={code} className={`cd-outcome is-${tone}${outcome === code ? " is-on" : ""}`}>
                      <input type="radio" name={`close-${view.id}`} value={code} checked={outcome === code} onChange={() => { setOutcome(code); submit.setCode(""); }} />
                      <span className="cd-outcome__name"><Icon name={icon} size={15} />{names.outcome(code)}</span>
                      <span className="cd-outcome__hint">{L.hint[code]}</span>
                    </label>
                  ); })}
                </div>
              </div>
            ))}
            {submit.at("outcome") ? <FieldError text={submit.at("outcome") ?? ""} /> : null}
          </fieldset>
          {lost ? (
            <div className="cd-grid2">
              <SelectField label={L.primary} value={primary} onChange={(value) => { setPrimary(value); submit.setCode(""); }} error={submit.at("primary")}>
                <option value="" disabled>{L.primaryPick}</option>
                {REASON_GROUPS.map((group) => <optgroup key={group} label={names.group(group)}>{REASONS[group].map((code) => <option key={code} value={code}>{names.reason(code)}</option>)}</optgroup>)}
              </SelectField>
              {primary && primary !== "unknown" ? (
                <div className="cd-field" role="group" aria-label={L.basis}>
                  <span className="cd-field__label">{L.basis}</span>
                  <div className="cd-segment">
                    <button type="button" className="cd-segment__item" aria-pressed={basis === "client"} onClick={() => setBasis("client")}>{L.basisClient}</button>
                    <button type="button" className="cd-segment__item" aria-pressed={basis === "manager"} onClick={() => setBasis("manager")}>{L.basisManager}</button>
                  </div>
                  {submit.at("basis") ? <FieldError text={submit.at("basis") ?? ""} /> : null}
                </div>
              ) : null}
            </div>
          ) : null}
          <TextField label={F.result.closeReason} hint={F.result.closeReasonHelp} value={reason} onChange={setReason} rows={2} max={1000} optional={outcome === "won"} error={submit.at("reason")} />
        </>
      ) : null}
      <FormActions sticky={false} onSave={save} onCancel={onDone} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.result.submit} />
    </div>
  );
}

/** the deadline move: a new date and its reason; the earlier date stays in the history */
function RescheduleForm({ ctx, view, onDone, onDirty }: FormProps) {
  const F = useFunnelText();
  const due = useDue(ctx);
  const [dueAt, setDueAt] = useState<number | null>(() => (view.nextDue && view.nextDue > ctx.now ? view.nextDue + 86_400_000 : tomorrowAt10(ctx)));
  const [reason, setReason] = useState("");
  const dirty = useDirty({ dueAt, reason }, onDirty);
  const submit = useSubmit(onDone);
  return (
    <div className="cd-panel" role="group" aria-label={F.reschedule.title}>
      <p className="cd-panel__title"><Icon name="clock" size={16} />{F.reschedule.title}{view.nextDue ? <span className="cd-muted"> — {F.reschedule.current(due(view.nextDue))}</span> : null}</p>
      <DueField label={F.reschedule.newDue} value={dueAt} onChange={setDueAt} min={ctx.now} required error={submit.at("due")} />
      <TextField label={F.reschedule.reason} value={reason} onChange={setReason} max={600} error={submit.at("reason")} />
      <FormActions sticky={false} onSave={() => void submit.run(() => funnel.reschedule(ctx.state, ctx.actor, view.id, { dueAt, reason }))} onCancel={onDone} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.reschedule.submit} />
    </div>
  );
}

/** the transfer of responsibility: another administrator or manager, with the reason */
function AssignForm({ ctx, view, onDone, onDirty }: FormProps) {
  const F = useFunnelText();
  const leaders = leadersOf(ctx.state).filter((person) => person.id !== view.ownerId);
  const [owner, setOwner] = useState(leaders[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const dirty = useDirty({ owner, reason }, onDirty);
  const submit = useSubmit(onDone);
  return (
    <div className="cd-panel" role="group" aria-label={F.assign.title}>
      <p className="cd-panel__title"><Icon name="arrowRight" size={16} />{F.assign.title}</p>
      <div className="cd-grid2">
        <SelectField label={F.assign.to} value={owner} onChange={setOwner} error={submit.at("owner")}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
        <TextField label={F.assign.reason} value={reason} onChange={setReason} max={600} error={submit.at("reason")} />
      </div>
      <FormActions sticky={false} onSave={() => void submit.run(() => funnel.assign(ctx.state, ctx.actor, view.id, { ownerId: owner, reason }))} onCancel={onDone} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.assign.submit} />
    </div>
  );
}

/** the whole active state at once: a quarantined record (clarify) or a finished opportunity opened again (reopen) */
function ActivateForm({ ctx, view, kind, lostStage, onDone, onDirty }: FormProps & { kind: "clarify" | "reopen"; lostStage?: string | null }) {
  const F = useFunnelText();
  const leaders = leadersOf(ctx.state);
  const words = kind === "clarify" ? F.clarify : F.reopen;
  const [owner, setOwner] = useState(view.ownerId && leaders.some((person) => person.id === view.ownerId) ? view.ownerId : leaders.some((person) => person.id === ctx.actor.id) ? ctx.actor.id : "");
  const [stage, setStage] = useState<string>(isOpenStage(view.stage) ? view.stage : isOpenStage(lostStage) ? String(lostStage) : "initial_contact");
  const [nextAction, setNextAction] = useState(view.nextAction ?? "");
  const [nextDue, setNextDue] = useState<number | null>(() => tomorrowAt10(ctx));
  const [reason, setReason] = useState("");
  const dirty = useDirty({ owner, stage, nextAction, nextDue, reason }, onDirty);
  const submit = useSubmit(onDone);
  const save = () => {
    const input = { ownerId: owner, stage, nextAction, nextDue, reason: reason.trim() || undefined };
    void submit.run(() => (kind === "clarify" ? funnel.clarify(ctx.state, ctx.actor, view.id, input) : funnel.reopen(ctx.state, ctx.actor, view.id, input)));
  };
  return (
    <div className="cd-panel" role="group" aria-label={words.title}>
      <p className="cd-panel__title"><Icon name={kind === "clarify" ? "check" : "arrowLeft"} size={16} />{words.title}</p>
      {kind === "clarify" ? <p className="cd-muted">{F.clarify.lead}</p> : null}
      <div className="cd-grid2">
        <SelectField label={F.card.owner} value={owner} onChange={setOwner} error={submit.at("owner")}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
        <SelectField label={F.card.stage} value={stage} onChange={setStage} error={submit.at("stage")}>{FUNNEL_OPEN.map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</SelectField>
      </div>
      <TextField label={F.result.nextAction} value={nextAction} onChange={setNextAction} error={submit.at("nextAction")} />
      <DueField label={F.card.due} value={nextDue} onChange={setNextDue} min={ctx.now} required error={submit.at("due")} />
      <TextField label={words.reason} value={reason} onChange={setReason} max={600} optional={kind === "clarify"} error={submit.at("reason")} />
      <FormActions sticky={false} onSave={save} onCancel={onDone} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={words.submit} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* the registration of a prospective tenant                             */
/* ------------------------------------------------------------------ */
export function ProspectDrawer({ ctx, onClose, onCreated }: { ctx: Ctx; onClose: () => void; onCreated: (opportunityId: string) => void }) {
  const F = useFunnelText();
  const source = useSourceLabel();
  const { state } = ctx;
  const leaders = leadersOf(state);
  const people = state.staff.filter((person) => person.active && person.roles.length);
  const [company, setCompany] = useState("");
  const [segment, setSegment] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [property, setProperty] = useState("moscova-20");
  const [needs, setNeeds] = useState("");
  const [sourceCode, setSourceCode] = useState<string>("manager_search");
  const [sourceDetail, setSourceDetail] = useState("");
  const [initiator, setInitiator] = useState(ctx.actor.id);
  const [owner, setOwner] = useState(leaders.some((person) => person.id === ctx.actor.id) ? ctx.actor.id : "");
  const [firstAction, setFirstAction] = useState("");
  const [firstDue, setFirstDue] = useState<number | null>(() => tomorrowAt10(ctx));
  const [apartReason, setApartReason] = useState("");
  const [review, setReview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedGuard(dirty);
  useDirty({ company, segment, contactName, phone, email, property, needs, sourceCode, sourceDetail, initiator, owner, firstAction, firstDue, apartReason }, setDirty);
  const submit = useSubmit(useCallback(() => setDirty(false), []));
  const matches = useMemo(() => matchesOf(state, { phone, email, company }), [state, phone, email, company]);
  const send = async (apart: boolean) => {
    const answer = await submit.run(() => funnel.prospect(state, ctx.actor, {
      company, businessSegment: segment, contactName, phone, email, propertyId: property, needs, source: sourceCode, sourceDetail: sourceDetail.trim() || undefined,
      initiatorId: initiator, ownerId: owner, firstAction, firstActionDue: firstDue, ...(apart ? { duplicateDecision: "apart" as const, duplicateReason: apartReason } : {}),
    }));
    if (answer?.ok) onCreated(answer.data.opportunityId);
    else if (answer && !answer.ok && answer.error === "duplicate_review") setReview(true);
  };
  const close = () => { if (guard.confirmLeave()) onClose(); };
  return (
    <Drawer title={F.prospect.title} kicker={F.title} onClose={close} size="lg">
      <p className="cd-muted">{F.prospect.lead}</p>
      <div className="cd-grid2">
        <TextField label={F.prospect.company} value={company} onChange={setCompany} max={160} error={submit.at("company")} />
        <TextField label={F.prospect.segment} value={segment} onChange={setSegment} max={100} error={submit.at("segment")} />
        <TextField label={F.prospect.contactName} value={contactName} onChange={setContactName} max={120} />
        <TextField label={F.prospect.phone} hint={F.prospect.contactHelp} value={phone} onChange={setPhone} type="tel" max={40} error={submit.at("phone")} />
        <TextField label={F.prospect.email} value={email} onChange={setEmail} type="email" max={160} optional error={submit.at("email")} />
        <SelectField label={F.prospect.object} value={property} onChange={setProperty} error={submit.at("property")}>{Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}</SelectField>
      </div>
      <TextField label={F.prospect.needs} hint={F.prospect.needsHelp} value={needs} onChange={setNeeds} rows={2} max={1200} error={submit.at("needs")} />
      <div className="cd-grid2">
        <SelectField label={F.prospect.source} value={sourceCode} onChange={setSourceCode} error={submit.at("source")}>{OWN_SEARCH.map((code) => <option key={code} value={code}>{source(code)}</option>)}</SelectField>
        <TextField label={F.prospect.sourceDetail} value={sourceDetail} onChange={setSourceDetail} max={300} optional />
        <SelectField label={F.prospect.initiator} value={initiator} onChange={setInitiator} error={submit.at("initiator")}>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
        <SelectField label={F.prospect.owner} value={owner} onChange={setOwner} error={submit.at("owner")}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
      </div>
      <TextField label={F.prospect.firstAction} value={firstAction} onChange={setFirstAction} error={submit.at("nextAction")} />
      <DueField label={F.prospect.firstDue} value={firstDue} onChange={setFirstDue} min={ctx.now} required error={submit.at("due")} />

      {matches.length ? (
        <div className="cd-panel" role="status">
          <p className="cd-panel__title"><Icon name="alert" size={16} />{F.prospect.matches}</p>
          <ul className="cd-rows cd-rows--tight">
            {matches.slice(0, 6).map((match) => (
              <li key={match.client.id} className="cd-line">
                <button type="button" className="cd-row" onClick={() => { if (!guard.confirmLeave()) return; onClose(); ctx.open({ client: match.client.id }); }}>
                  <span className="cd-row__body"><span className="cd-row__main">{clientTitle(match.client)}</span><span className="cd-row__meta"><span>{F.prospect.matchLine(match.kinds.map((kind) => F.prospect.matchKinds[kind] ?? kind))}</span><span>{propertyName(match.client.propertyId)}</span></span></span>
                  <span className="cd-muted">{F.prospect.openClient}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {review ? (
        <div className="cd-panel">
          <p className="cd-muted">{F.prospect.review}</p>
          <TextField label={F.prospect.apartReason} value={apartReason} onChange={setApartReason} max={600} error={submit.at("apartReason")} />
          <div className="cd-actions"><button type="button" className="cd-btn is-secondary" disabled={submit.busy} onClick={() => void send(true)}><span>{F.prospect.apartSubmit}</span></button></div>
        </div>
      ) : null}
      <FormActions onSave={() => void send(false)} onCancel={close} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.prospect.submit} />
    </Drawer>
  );
}

/** the descriptive fields and the forecast (PATCH) — never the stage: it moves only through an action's result */
function EditForm({ ctx, view, record, onDone, onDirty }: FormProps & { record: Opportunity }) {
  const F = useFunnelText();
  const L = useLostText();
  const names = useCodeNames();
  const [unit, setUnit] = useState(record.unit || "");
  const [category, setCategory] = useState(record.category || "");
  // the one area the card shows (funnelRows: the opportunity's, else the forecast's) — changed here, it becomes the opportunity's own
  const initialArea = record.area ?? record.finance?.area ?? null;
  const [area, setArea] = useState(initialArea === null ? "" : String(initialArea).replace(".", ","));
  const [draft, setDraft] = useState<Draft>(() => draftOf(record.finance));
  const dirty = useDirty({ unit, category, area, draft }, onDirty);
  const submit = useSubmit(onDone);
  const save = () => {
    const parsedArea = parseNumber(area);
    if (parsedArea !== undefined && (!Number.isFinite(parsedArea) || parsedArea <= 0)) { submit.setCode("area"); return; }
    const finance = financeOfDraft(draft);
    if (finance && Object.values(finance).some((value) => typeof value === "number" && (!Number.isFinite(value) || value < 0))) { submit.setCode("finance"); return; }
    const input: EditInput = {};
    if (unit.trim() !== (record.unit || "")) input.unit = unit.trim();
    if (category !== (record.category || "")) input.category = category;
    if ((parsedArea ?? null) !== initialArea) input.area = parsedArea ?? null;
    if (JSON.stringify(finance) !== JSON.stringify(financeOfDraft(draftOf(record.finance)))) input.finance = finance;
    if (!Object.keys(input).length) { onDone(); return; }
    void submit.run(() => funnel.edit(ctx.state, ctx.actor, view.id, input));
  };
  return (
    <div className="cd-panel" role="group" aria-label={F.client.edit}>
      <p className="cd-panel__title"><Icon name="note" size={16} />{F.client.edit}</p>
      <p className="cd-muted">{F.client.editLead}</p>
      <div className="cd-grid3">
        <TextField label={F.card.unit} value={unit} onChange={setUnit} max={40} optional />
        <Field label={L.category} optional error={submit.at("category")}>
          {(control) => <select {...control} className="cd-select" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{L.pick}</option>{CATEGORIES.map((code) => <option key={code} value={code}>{names.category(code)}</option>)}</select>}
        </Field>
        <Field label={F.card.area} optional error={submit.at("area")}>{(control) => <input {...control} type="text" inputMode="decimal" autoComplete="off" value={area} onChange={(event) => setArea(event.target.value)} />}</Field>
      </div>
      <p className="cd-outcomes__label">{L.finance} <span className="cd-muted">· {L.financeOptional}</span></p>
      <FinanceFields draft={draft} onChange={setDraft} idBase={`edit-${view.id}`} withArea={false} />
      <FormActions sticky={false} onSave={save} onCancel={onDone} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.client.save} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* the client card: the client's opportunities on the contract          */
/* ------------------------------------------------------------------ */
const isLiveRow = (row: FunnelView) => row.outcome === null || row.outcome === "postponed";
/**
 * the client card's opportunities (Active Leasing): the kit's cards of the ONE mapping, open ones first by due date; the add with its
 * responsible employee, first action and due date; the result, the deadline, the transfer, the edit, the close and the reopening — in the
 * opportunity card, opened on top of the client card (the same card as on the funnel)
 */
function ClientOpportunities({ ctx, client }: { ctx: Ctx; client: DemoClient }) {
  const L = useLostText();
  const card = useCardView(ctx, { withStage: true });
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => funnelRows(ctx.state, ctx.now).filter((row) => row.clientId === client.id)
    .sort((a, b) => Number(isLiveRow(b)) - Number(isLiveRow(a)) || (isLiveRow(a) ? byDue(a, b) : byClosed(a, b))), [ctx.state, ctx.now, client.id]);
  const canAdd = ctx.may("offer.send") && !client.masked && !client.minimal;
  const open = openId ? rows.find((row) => row.id === openId || row.id === serverIdOf(openId)) ?? null : null;
  return (
    <section className="cd-sec" aria-label={L.section}>
      <h3 className="cd-sec__title"><Icon name="deals" size={16} /><span>{L.section}</span>{canAdd && !adding ? <span className="cd-sec__aside"><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAdding(true)}><Icon name="plus" size={14} /><span>{L.add}</span></button></span> : null}</h3>
      <p className="cd-muted cd-opps__lead">{L.sectionLead}</p>
      {adding ? <ClientAddForm ctx={ctx} client={client} onClose={() => setAdding(false)} /> : null}
      {rows.length ? (
        <ul className="cd-opps">
          {rows.map((row) => <li key={row.id}><OpportunityCard view={card(row)} now={ctx.now} onOpen={setOpenId} /></li>)}
        </ul>
      ) : <><p className="cd-muted">{L.empty}</p>{canAdd ? <div className="cd-actions"><InquiryFunnelAction ctx={ctx} kind="client" refId={client.id} size="sm" /></div> : null}</>}
      {open ? <OpportunityDrawer key={open.id} ctx={ctx} view={open} onClose={() => setOpenId(null)} inClient /> : null}
    </section>
  );
}

/**
 * the client card's «next action» while the funnel runs: read only — the nearest action of the client's live opportunities (the one the
 * server's primaryCard copies onto the card), with the way into that opportunity; it changes only through an action's result there (the
 * server refuses a card's own next action: 409 use_opportunity_action)
 */
export function ClientNextAction({ ctx, client }: { ctx: Ctx; client: DemoClient }) {
  const F = useFunnelText();
  const said = useSaid();
  const due = useDue(ctx);
  const [openId, setOpenId] = useState<string | null>(null);
  const all = useMemo(() => funnelRows(ctx.state, ctx.now).filter((row) => row.clientId === client.id), [ctx.state, ctx.now, client.id]);
  const live = all.filter(isLiveRow);
  const main = live.filter((row) => !row.needsClarification && row.nextAction && row.nextDue).sort(byDue)[0] ?? live.find((row) => row.needsClarification) ?? null;
  const open = openId ? all.find((row) => row.id === openId || row.id === serverIdOf(openId)) ?? null : null;
  return (
    <>
      {main ? (
        <p>
          {main.needsClarification || !main.nextAction || !main.nextDue
            ? <span className="is-late">{F.queue.title}</span>
            : <><b>{said(main.nextAction)}</b> <span className={main.overdue ? "is-late" : "cd-muted"}>· {due(main.nextDue)}{main.overdue ? ` · ${F.card.overdue}` : ""}</span></>}
          <span className="cd-muted"> · {placeOf(main)}</span>
        </p>
      ) : <p className="cd-muted">{F.card.none}</p>}
      <p className="cd-muted">{F.client.nextLead}</p>
      {main && negotiates(ctx) ? <div className="cd-actions"><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpenId(main.id)}><Icon name="arrowRight" size={14} /><span>{F.client.open}</span></button></div> : null}
      {open ? <OpportunityDrawer key={open.id} ctx={ctx} view={open} onClose={() => setOpenId(null)} inClient /> : null}
    </>
  );
}

/** another property or block of this client: the contract asks the responsible employee, the opening stage, the first action and its due date at once */
function ClientAddForm({ ctx, client, onClose }: { ctx: Ctx; client: DemoClient; onClose: () => void }) {
  const F = useFunnelText();
  const L = useLostText();
  const names = useCodeNames();
  const leaders = leadersOf(ctx.state);
  const [property, setProperty] = useState(() => Object.keys(propertyLabel).find((id) => id !== client.propertyId) ?? "moscova-20");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [owner, setOwner] = useState(() => [client.negotiatorId, client.ownerId, ctx.actor.id].find((id) => id && leaders.some((person) => person.id === id)) ?? "");
  const [stage, setStage] = useState<string>("prospect");
  const [nextAction, setNextAction] = useState("");
  const [nextDue, setNextDue] = useState<number | null>(() => tomorrowAt10(ctx));
  const [sourceCode, setSourceCode] = useState(() => sourceOfClient(ctx.state, client));
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedGuard(dirty);
  useDirty({ property, unit, category, area, owner, stage, nextAction, nextDue, sourceCode }, setDirty);
  const submit = useSubmit(onClose);
  const save = () => {
    const parsed = parseNumber(area);
    if (parsed !== undefined && (!Number.isFinite(parsed) || parsed <= 0)) { submit.setCode("area"); return; }
    // the source is the employee's choice of a dictionary code (86's default: the first opportunity — the client's code, later ones — «repeat»); none → the server's «desk»
    void submit.run(() => funnel.add(ctx.state, ctx.actor, client.id, {
      propertyId: property, unit: unit.trim() || undefined, category: category || undefined, area: parsed ?? undefined, ownerId: owner, stage, nextAction, nextDue, ...originOfCode(sourceCode),
    }));
  };
  const cancel = () => { if (guard.confirmLeave()) onClose(); };
  return (
    <div className="cd-panel" role="group" aria-label={F.client.add}>
      <p className="cd-panel__title"><Icon name="plus" size={16} />{F.client.add}</p>
      <p className="cd-muted">{F.client.addLead}</p>
      <div className="cd-grid2">
        <SelectField label={F.card.object} value={property} onChange={setProperty} error={submit.at("property")}>{Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}</SelectField>
        <TextField label={F.card.unit} value={unit} onChange={setUnit} max={40} optional />
        <Field label={L.category} optional error={submit.at("category")}>
          {(control) => <select {...control} className="cd-select" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{L.pick}</option>{CATEGORIES.map((code) => <option key={code} value={code}>{names.category(code)}</option>)}</select>}
        </Field>
        <Field label={F.card.area} optional error={submit.at("area")}>{(control) => <input {...control} type="text" inputMode="decimal" autoComplete="off" value={area} onChange={(event) => setArea(event.target.value)} />}</Field>
        <SelectField label={F.card.owner} value={owner} onChange={setOwner} error={submit.at("owner")}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
        <SelectField label={F.client.stage} value={stage} onChange={setStage} error={submit.at("stage")}>{FUNNEL_OPEN.map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</SelectField>
        <Field label={F.prospect.source} optional error={submit.at("source")}>{(control) => <AddSourceSelect value={sourceCode} onChange={setSourceCode} control={control} />}</Field>
      </div>
      <TextField label={F.prospect.firstAction} value={nextAction} onChange={setNextAction} error={submit.at("nextAction")} />
      <DueField label={F.prospect.firstDue} value={nextDue} onChange={setNextDue} min={ctx.now} required error={submit.at("due")} />
      <FormActions sticky={false} onSave={save} onCancel={cancel} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.client.submit} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* «В коммерческую воронку»: an inquiry becomes an opportunity          */
/* ------------------------------------------------------------------ */
/** open the funnel on one opportunity (?deal=…) — the dialogue or the request the employee came from stays as it is */
const toDeal = (opportunityId: string) => openLink({ section: "deals", filters: { deal: opportunityId } });
/**
 * the action of a dialogue, a viewing request or a card's own inquiry (OWNER «INQUIRY TO ACTIVE LEASING», 10.12): nothing moves by itself
 * (0021 removed the automatic opening) — the employee states the result, the stage, the responsible employee and the next action with its
 * due date; a live negotiation for the same property is linked instead of doubled; the dialogue is never closed. An inquiry already moved
 * shows the way to its negotiation.
 */
export function InquiryFunnelAction({ ctx, kind, refId, size = "md", extra = "" }: { ctx: Ctx; kind: InquiryKind; refId: string; size?: "sm" | "md"; extra?: string }) {
  const F = useFunnelText();
  const [open, setOpen] = useState(false);
  if (!ctx.may("offer.send") || !opportunitiesReady(ctx.state) || funnelMode(ctx.state) === "off") return null;
  const carrier = carrierOf(ctx.state, kind, refId);
  const sm = `${size === "sm" ? " is-sm" : ""}${extra ? ` ${extra}` : ""}`;
  if (carrier && !open) {
    return <button type="button" className={`cd-btn is-secondary${sm}`} onClick={() => toDeal(carrier.id)} title={F.inquiry.carried}><Icon name="deals" size={16} /><span>{F.inquiry.toDeal}</span></button>;
  }
  if (!inquirySubject(ctx.state, kind, refId)) return null;
  return (
    <>
      <button type="button" className={`cd-btn is-primary${sm}`} onClick={() => setOpen(true)}><Icon name="deals" size={16} /><span>{F.inquiry.action}</span></button>
      {open ? <InquiryDrawer ctx={ctx} kind={kind} refId={refId} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function InquiryDrawer({ ctx, kind, refId, onClose }: { ctx: Ctx; kind: InquiryKind; refId: string; onClose: () => void }) {
  const F = useFunnelText();
  const t = useDeskText();
  const L = useLostText();
  const fmt = useFmt();
  const said = useSaid();
  const due = useDue(ctx);
  const source = useSourceLabel();
  const { state } = ctx;
  // what the inquiry was when the form opened: after the save the dialogue may carry a new card, the form keeps its own picture
  const [subject] = useState(() => inquirySubject(state, kind, refId));
  const card = subject?.clientId ? state.clients.find((item) => item.id === subject.clientId) ?? null : null;
  const leaders = leadersOf(state);
  const initialOwner = [card?.negotiatorId, card?.ownerId, ctx.actor.id].find((id) => id && leaders.some((person) => person.id === id)) ?? "";
  const initialSource = subject && isSourceCode(sourceKey(subject.source)) ? sourceKey(subject.source) : "";
  const [name, setName] = useState(subject?.contact?.name ?? "");
  const [phone, setPhone] = useState(subject?.contact?.phone ?? "");
  const [email, setEmail] = useState(subject?.contact?.email ?? "");
  const [company, setCompany] = useState("");
  const [property, setProperty] = useState(subject?.propertyId ?? "moscova-20");
  const [result, setResult] = useState("");
  const [stage, setStage] = useState("");
  const [owner, setOwner] = useState(initialOwner);
  const [nextAction, setNextAction] = useState("");
  const [nextDue, setNextDue] = useState<number | null>(() => tomorrowAt10(ctx));
  const [sourceCode, setSourceCode] = useState(initialSource);
  const [segment, setSegment] = useState("");
  const [needs, setNeeds] = useState("");
  const [area, setArea] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [rent, setRent] = useState("");
  const [budget, setBudget] = useState("");
  const [linkResult, setLinkResult] = useState("");
  const [answeredTwin, setAnsweredTwin] = useState<InFunnel | null>(null);
  const [done, setDone] = useState<{ mode: "created" | "linked"; opportunityId: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedGuard(dirty && !done);
  useDirty({ name, phone, email, company, property, result, stage, owner, nextAction, nextDue, sourceCode, segment, needs, area, currency, rent, budget, linkResult }, setDirty);
  const submit = useSubmit(useCallback(() => setDirty(false), []));
  // the client's live negotiation for the chosen property — known before the save when the card exists, otherwise from the server's 409
  const known = useMemo(() => {
    if (!subject?.clientId) return null;
    const found = twinOf(state, subject.clientId, property, null);
    // the board's reading of the record (normalize): the funnel stage, the responsible and the next action the card carries — never the older record's own «new»
    const twin = found ? normalize(found, state.clients.find((client) => client.id === found.clientId)) : null;
    return twin ? { opportunityId: twin.id, stage: twin.stage, ownerId: twin.ownerId, nextAction: twin.nextAction ?? null, nextDue: twin.nextDue ?? null } : null;
  }, [state, subject, property]);
  const twin = known ?? (answeredTwin && answeredTwin.opportunityId ? answeredTwin : null);
  if (!subject) return null;
  const close = () => { if (guard.confirmLeave()) onClose(); };

  const create = async () => {
    const parsedArea = parseNumber(area);
    if (parsedArea !== undefined && (!Number.isFinite(parsedArea) || parsedArea <= 0)) { submit.setCode("area"); return; }
    const offered = parseNumber(rent), client = parseNumber(budget);
    if ([offered, client].some((value) => value !== undefined && (!Number.isFinite(value) || value < 0))) { submit.setCode("finance"); return; }
    // unknown money is never asked: the forecast travels only when a figure was typed
    const finance = offered !== undefined || client !== undefined
      ? { currency, vat: "excluded", basis: "month", ...(offered !== undefined ? { offeredMonthly: offered } : {}), ...(client !== undefined ? { clientBudgetMonthly: client } : {}) }
      : undefined;
    const answer = await submit.run(() => funnel.inquiry(state, ctx.actor, kind, refId, {
      propertyId: property, stage, inquiryResult: result, ownerId: owner, nextAction, nextDue,
      ...(sourceCode ? { initialSource: sourceCode } : {}), ...(segment.trim() ? { businessSegment: segment.trim() } : {}), ...(needs.trim() ? { needs: needs.trim() } : {}),
      ...(parsedArea !== undefined ? { area: parsedArea } : {}), ...(finance ? { finance } : {}),
      ...(subject.clientId ? {} : { client: { name: name.trim(), phone: phone.trim(), email: email.trim(), company: company.trim() } }),
    }));
    if (answer?.ok) setDone({ mode: answer.data.mode, opportunityId: answer.data.opportunityId });
    else if (answer && !answer.ok && answer.error === "in_funnel") { setAnsweredTwin(inFunnelOf(answer.details)); submit.setCode(""); }
  };
  const link = async (target: InFunnel) => {
    const answer = await submit.run(() => funnel.inquiry(state, ctx.actor, kind, refId, { mode: "link", opportunityId: target.opportunityId, ...(linkResult.trim() ? { inquiryResult: linkResult.trim() } : {}) }));
    if (answer?.ok) setDone({ mode: answer.data.mode, opportunityId: answer.data.opportunityId });
  };
  /** another property: a new opportunity in the same card — the first property without a live negotiation of this client */
  const otherProperty = () => {
    const free = Object.keys(propertyLabel).find((id) => id !== property && !(subject.clientId && twinOf(state, subject.clientId, id, null)));
    setAnsweredTwin(null);
    if (free) setProperty(free);
  };

  const summary = (
    <dl className="cd-facts cd-facts--two">
      <div><dt>{F.inquiry.fromLabel}</dt><dd>{inquiryWords(F.inquiry.from[kind], F.inquiry.channel[subject.channel] ?? subject.channel, kind === "client" && subject.channel === "call")}</dd></div>
      <div><dt>{F.inquiry.client}</dt><dd>{card ? clientTitle(card) : F.inquiry.newClient}</dd></div>
      {card ? <div><dt>{F.card.contact}</dt><dd>{card.masked ? F.card.hidden : [card.phone, card.email].filter(Boolean).join(" · ") || F.card.none}</dd></div> : null}
      <div><dt>{F.inquiry.source}</dt><dd>{initialSource ? source(initialSource) : source(subject.source)}</dd></div>
    </dl>
  );

  if (done) {
    return (
      <Drawer title={F.inquiry.title} kicker={F.title} onClose={onClose} size="lg">
        <div className="cd-panel" role="status">
          <p className="cd-panel__title"><Icon name="checkCircle" size={16} />{done.mode === "linked" ? F.inquiry.doneLinked : F.inquiry.doneCreated}</p>
          {kind === "conversation" ? <p className="cd-muted">{F.inquiry.dialogueStays}</p> : null}
          <div className="cd-actions">
            <button type="button" className="cd-btn is-primary" onClick={() => { onClose(); toDeal(done.opportunityId); }}><Icon name="arrowRight" size={16} /><span>{F.inquiry.toDeal}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={onClose}><span>{t.common.close}</span></button>
          </div>
        </div>
        {summary}
      </Drawer>
    );
  }

  return (
    <Drawer title={F.inquiry.title} kicker={F.title} onClose={close} size="lg">
      <p className="cd-muted">{F.inquiry.lead}</p>
      {summary}
      {kind === "visit" ? <p className="cd-muted" role="note">{F.inquiry.viewingNote}</p> : null}
      {subject.clientId ? null : (
        <div className="cd-grid2">
          <TextField label={F.inquiry.name} value={name} onChange={setName} max={120} error={submit.at("name")} />
          <TextField label={F.inquiry.phone} hint={F.inquiry.contactHelp} value={phone} onChange={setPhone} type="tel" max={40} error={submit.at("phone")} />
          <TextField label={F.inquiry.email} value={email} onChange={setEmail} type="email" max={160} optional error={submit.at("email")} />
          <TextField label={F.inquiry.company} value={company} onChange={setCompany} max={160} optional />
        </div>
      )}
      <SelectField label={F.card.object} value={property} onChange={(next) => { setAnsweredTwin(null); setProperty(next); }} error={submit.at("property")}>{Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}</SelectField>

      {twin ? (
        <div className="cd-panel" role="group" aria-label={F.inquiry.exists}>
          <p className="cd-panel__title"><Icon name="deals" size={16} />{F.inquiry.exists}</p>
          <p className="cd-muted">{F.inquiry.existsLead}</p>
          <dl className="cd-facts cd-facts--two">
            <div><dt>{F.card.stage}</dt><dd><LaneChip lane={twin.stage} /></dd></div>
            <div><dt>{F.card.owner}</dt><dd>{twin.ownerId ? fmt.staffName(state, twin.ownerId) : F.card.none}</dd></div>
            <div><dt>{F.card.next}</dt><dd>{twin.nextAction ? said(twin.nextAction) : F.card.none}{twin.nextDue ? <span className="cd-muted"> · {due(twin.nextDue)}</span> : null}</dd></div>
          </dl>
          <TextField label={F.inquiry.linkResult} hint={F.inquiry.resultHelp} value={linkResult} onChange={setLinkResult} rows={2} max={1600} optional error={submit.at("result")} />
          {submit.form ? <FieldError text={submit.form} /> : null}
          <div className="cd-actions">
            <button type="button" className="cd-btn is-primary" disabled={submit.busy} onClick={() => void link(twin)}><Icon name="deals" size={16} /><span>{F.inquiry.linkSubmit}</span></button>
            <button type="button" className="cd-btn is-tertiary" disabled={submit.busy} onClick={otherProperty}><span>{F.inquiry.otherProperty}</span></button>
            <button type="button" className="cd-btn is-tertiary" onClick={close}><span>{t.common.close}</span></button>
          </div>
        </div>
      ) : (
        <>
          <TextField label={F.inquiry.result} hint={F.inquiry.resultHelp} value={result} onChange={setResult} rows={3} max={1600} error={submit.at("result")} />
          <div className="cd-grid2">
            <SelectField label={F.inquiry.stage} value={stage} onChange={setStage} error={submit.at("stage")}><option value="" disabled>{F.prospect.pick}</option>{INQUIRY_STAGES.map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</SelectField>
            <SelectField label={F.inquiry.owner} value={owner} onChange={setOwner} error={submit.at("owner")}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</SelectField>
          </div>
          <TextField label={F.inquiry.next} value={nextAction} onChange={setNextAction} error={submit.at("nextAction")} />
          <DueField label={F.inquiry.due} value={nextDue} onChange={setNextDue} min={ctx.now} required error={submit.at("due")} />
          <details className="cd-disclosure">
            <summary>{F.inquiry.optional}</summary>
            <div className="cd-grid2">
              <Field label={F.inquiry.source} optional error={submit.at("source")}>{(control) => <AddSourceSelect value={sourceCode} onChange={setSourceCode} control={control} />}</Field>
              <TextField label={F.inquiry.segment} value={segment} onChange={setSegment} max={100} optional error={submit.at("segment")} />
              <Field label={F.inquiry.area} optional error={submit.at("area")}>{(control) => <input {...control} type="text" inputMode="decimal" autoComplete="off" value={area} onChange={(event) => setArea(event.target.value)} />}</Field>
              <label className="cd-field"><span className="cd-field__label">{F.inquiry.currency}</span><select className="cd-select" value={currency} onChange={(event) => setCurrency(event.target.value)}>{CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}</select></label>
              <Field label={F.inquiry.rent} hint={F.inquiry.moneyHelp} optional error={submit.at("finance")}>{(control) => <input {...control} type="text" inputMode="decimal" autoComplete="off" value={rent} onChange={(event) => setRent(event.target.value)} />}</Field>
              <Field label={L.clientBudgetMonthly} optional>{(control) => <input {...control} type="text" inputMode="decimal" autoComplete="off" value={budget} onChange={(event) => setBudget(event.target.value)} />}</Field>
            </div>
            <TextField label={F.inquiry.needs} value={needs} onChange={setNeeds} rows={2} max={1200} optional error={submit.at("needs")} />
          </details>
          <FormActions onSave={() => void create()} onCancel={close} busy={submit.busy} dirty={dirty} error={submit.form} saveLabel={F.inquiry.submit} />
        </>
      )}
    </Drawer>
  );
}
