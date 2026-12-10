"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { clientTitle, propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { sourceName, useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, BoardEmpty, Chip, Empty, Kpi, PageHead, Panel, StageChip, type Tone } from "@/components/commercial-desk/ui";
import { useCodeNames, useLostText } from "@/components/commercial-desk/lost-deals-text";
import {
  AREA_BUCKETS, BASES, CATEGORIES, CURRENCIES, LOST_OUTCOMES, NO_FILTERS, OPEN_STAGES, REASON_GROUPS, REASONS, UNQUALIFIED, VATS, aggregatedRows, closeProblem, deviationOf,
  filterOpportunities, filtersLine, insightsOf, isLost, isLive, lostStats, reactivation, reasonGroup, type CloseInput, type Finance, type Insight, type LostFilters, type Opportunity, type Outcome,
} from "@/components/commercial-desk/lost-deals";
import {
  FUNNEL_OPEN, LANES, SIGNED, filterRows, funnelRows, isOpenStage, leadersOf, matchesOf, opportunityOf,
  type ActionRow, type CompleteInput, type Disposition, type FunnelFilters, type FunnelHistory, type FunnelView, type StageRow,
} from "@/components/commercial-desk/funnel";
import { funnel, type FunnelOutcome } from "@/components/commercial-desk/funnel-adapter";
import { errorWords, saidWords, useFunnelText } from "@/components/commercial-desk/funnel-text";
import { DataStatusLabel, ownStatus, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { FunnelDemoMark } from "@/components/commercial-desk/demo-band";
import { addOpportunity, clock, closeOpportunity, editOpportunity, opportunitiesOf, reopenOpportunity, serverIdOf, type DemoClient, type DeskState } from "@/components/visit-planner/actions";
import { commit, setAddress } from "@/components/visit-planner/use-store";
import { deskStore, serverMode } from "@/components/visit-planner/remote";
import { addDays, fromZoned, toZoned, type DealStage, type LocalDate } from "@/lib/visits/engine";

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
  postponed: ["pending", "hourglass"], no_response: ["neutral", "clock"], not_target: ["neutral", "dot"], duplicate: ["neutral", "dot"],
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
  ...Object.fromEntries(NUMBER_FIELDS.map((key) => [key, finance?.[key] === undefined ? "" : String(finance[key]).replace(".", ",")])) as Record<(typeof NUMBER_FIELDS)[number], string>,
});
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

function FinanceFields({ draft, onChange, idBase }: { draft: Draft; onChange: (next: Draft) => void; idBase: string }) {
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
        {field("area", L.fArea)}{field("termMonths", L.termMonths)}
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
  const L = useLostText();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ id: string; mode: "close" | "edit" | "reopen" } | null>(null);
  if (!negotiates(ctx) || !opportunitiesReady(ctx.state)) return null;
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

export function LostDealsIntelligence({ ctx }: { ctx: Ctx }) {
  const L = useLostText();
  const A = L.a;
  const t = useDeskText();
  const fmt = useFmt();
  const names = useCodeNames();
  const n = useNumbers();
  const { state } = ctx;
  const [filters, setFilters] = useState<LostFilters>(NO_FILTERS);
  const all = opportunitiesOf(state);
  const list = useMemo(() => filterOpportunities(all, state.clients, filters, ctx.now), [all, state.clients, filters, ctx.now]);
  const stats = useMemo(() => lostStats(list), [list]);
  const insights = useMemo(() => insightsOf(stats), [stats]);
  const set = (key: keyof LostFilters) => (value: string) => setFilters({ ...filters, [key]: key === "days" ? Number(value) : value, ...(key === "property" ? { unit: "" } : {}) });
  const uniq = (values: (string | null | undefined)[]) => [...new Set(values.filter((value): value is string => Boolean(value)))].sort();
  const options = {
    property: uniq(all.map((item) => item.propertyId)),
    unit: uniq(all.filter((item) => !filters.property || item.propertyId === filters.property).map((item) => item.unit)),
    category: uniq(all.map((item) => item.category)),
    staff: uniq(all.map((item) => item.ownerId ?? state.clients.find((client) => client.id === item.clientId)?.ownerId)),
    source: uniq(all.map((item) => state.clients.find((client) => client.id === item.clientId)?.source)),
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
  const insightText = (item: Insight): string => {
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
  const compareRows = ["moscova-9", "moscova-20"].map((id) => stats.byProperty.find((row) => row.propertyId === id) ?? { propertyId: id, qualified: 0, open: 0, postponed: 0, won: 0, lost: 0, winRate: null, topReason: null, gap: null });
  const filtered = Object.entries(filters).some(([key, value]) => (key === "days" ? value !== NO_FILTERS.days : Boolean(value)));
  // (Codex LD-P2-001) the working set carries the latest 1 000 opportunities: when there are more, the figures say so — never a silent cut
  const limit = deskStore.get().state?.limits?.opportunities;
  const capped = limit?.more ? limit.shown : 0;
  return (
    <section className="cd-ld" aria-label={A.title}>
      <header className="cd-ld__head">
        <div><h2 className="cd-ld__title"><Icon name="chart" size={18} />{A.title}</h2><p className="cd-muted">{A.lead}</p></div>
        {ctx.may("analytics.export") ? <button type="button" className="cd-btn is-secondary is-sm" onClick={exportCsv}><Icon name="download" size={16} /><span>{A.export}</span></button> : null}
      </header>
      <div className="cd-ld-filters" role="group" aria-label={A.filters}>
        <label className="cd-ld-filter"><span>{A.period}</span><select className="cd-select cd-select--sm" value={filters.days} onChange={(event) => set("days")(event.target.value)}>{[30, 90, 180, 365, 0].map((days) => <option key={days} value={days}>{A.periods[days]}</option>)}</select></label>
        {select("property", A.property, options.property, propertyName)}
        {options.unit.length ? select("unit", A.unit, options.unit, (value) => value) : null}
        {select("area", A.area, [...AREA_BUCKETS], (value) => A.areas[value] ?? value)}
        {options.category.length ? select("category", A.category, options.category, names.category) : null}
        {select("staff", A.staff, options.staff, (id) => fmt.staffName(state, id))}
        {select("source", A.source, options.source, (id) => sourceName(t, id))}
        {select("stage", A.stage, [...OPEN_STAGES], (code) => t.stage[code as DealStage] ?? code)}
        {options.reason.length ? select("reason", A.reason, options.reason, names.reason) : null}
        {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setFilters(NO_FILTERS)}>{A.reset}</button> : null}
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
              <table className="cd-table">
                <thead><tr><th scope="col">{A.cols.property}</th><th scope="col" className="is-num">{A.cols.qualified}</th><th scope="col" className="is-num">{A.cols.open}</th><th scope="col" className="is-num">{A.cols.postponed}</th><th scope="col" className="is-num">{A.cols.won}</th><th scope="col" className="is-num">{A.cols.lost}</th><th scope="col" className="is-num">{A.cols.winRate}</th><th scope="col">{A.cols.top}</th><th scope="col" className="is-num">{A.cols.gap}</th></tr></thead>
                <tbody>{compareRows.map((row) => <tr key={row.propertyId}><th scope="row">{propertyName(row.propertyId)}</th><td className="is-num">{row.qualified}</td><td className="is-num">{row.open}</td><td className="is-num">{row.postponed}</td><td className="is-num">{row.won}</td><td className="is-num">{row.lost}</td><td className="is-num">{n.share(row.winRate)}</td><td>{row.topReason ? names.reason(row.topReason) : "—"}</td><td className="is-num">{row.gap && row.gap.n >= 3 ? n.signedPct(row.gap.medianPct) : "—"}</td></tr>)}</tbody>
              </table>
            </div>
          </Panel>
          <Panel title={A.insights}>
            <ul className="cd-insights">{insights.map((item, index) => <li key={index} className={item.kind === "insufficient" || item.kind === "gapFew" || item.kind === "compareFew" ? "is-warn" : ""}><Icon name={item.kind === "insufficient" || item.kind === "gapFew" || item.kind === "compareFew" ? "alert" : "arrowRight"} size={15} /><span>{insightText(item)}</span></li>)}</ul>
            <p className="cd-muted cd-muted--note"><Icon name="shield" size={14} /> {A.noRateAdvice}</p>
          </Panel>
        </>
      )}
    </section>
  );
}

/* ================================================================== */
/* ACTIVE LEASING 1.0 — the funnel (OWNER 10.12.2026; Codex contract    */
/* docs/ACTIVE_LEASING_API_CONTRACT.md). Every read and write goes      */
/* through funnel-adapter.ts; every figure the card draws comes from    */
/* ONE view (funnel.ts viewOf). The markup is the plain kit (cd-board,  */
/* cd-table, cd-panel, cd-field, cd-btn); d5's KanbanColumn ·           */
/* OpportunityCard · DataTable · Field replace it without a change of   */
/* function.                                                            */
/* ================================================================== */
const VIEWS = ["board", "table"] as const;
const FILTER_KEYS = ["object", "owner", "source", "stage"] as const;
const LANE_TONE: Record<string, [Tone, IconName]> = { contract_signed: ["success", "checkCircle"], postponed: ["pending", "hourglass"], lost: ["neutral", "xCircle"], disqualified: ["neutral", "ban"] };
const CLOSE_GROUPS: ["success" | "lost" | "excluded", Outcome[]][] = [["success", ["won"]], ["lost", ["client_declined", "megaparc_declined", "competitor", "no_response"]], ["excluded", ["not_target", "duplicate"]]];
const FINISHED_SHOWN = 30;
const QUEUE_SHOWN = 12;

export function LaneChip({ lane }: { lane: string }) {
  const F = useFunnelText();
  const [tone, icon] = LANE_TONE[lane] ?? ["info", "deals"];
  return <Chip tone={tone} icon={icon} label={F.stage[lane] ?? lane} />;
}

/** a source in words: the funnel's own codes (outbound, broker …), the Desk's channels otherwise */
function useSourceLabel() {
  const F = useFunnelText();
  const t = useDeskText();
  return useCallback((code: string) => F.source[code] ?? sourceName(t, code), [F, t]);
}
/** a sentence the server wrote, in the interface language (its Romanian wording from the funnel text; a person's own words unchanged) */
function useSaid() {
  const F = useFunnelText();
  const fmt = useFmt();
  return useCallback((text: string) => saidWords(F, text, fmt.server), [F, fmt]);
}
/** a due instant in the Desk's time zone: «сегодня, 16:00» · «12.12.2026, 10:00» */
function useDue(ctx: Ctx) {
  const fmt = useFmt();
  const tz = ctx.state.config.timezone;
  const today = dayOf(ctx.state, ctx.now);
  return useCallback((ms: number) => { const z = toZoned(ms, tz); return `${fmt.dayRelative(z.date, today)}, ${z.time}`; }, [fmt, tz, today]);
}
/** the four filters of the funnel live in the address (V2-1 nav-state): a link can be shared, a step back returns to it */
function useFunnelFilters(): [FunnelFilters, (key: keyof FunnelFilters, value: string) => void, () => void] {
  const object = useQueryValue("object") ?? "", owner = useQueryValue("owner") ?? "", source = useQueryValue("source") ?? "", stage = useQueryValue("stage") ?? "";
  const filters = useMemo(() => ({ object, owner, source, stage }), [object, owner, source, stage]);
  const set = useCallback((key: keyof FunnelFilters, value: string) => setAddress({ query: { [key]: value || null } }), []);
  const reset = useCallback(() => setAddress({ query: Object.fromEntries(FILTER_KEYS.map((key) => [key, null])) }), []);
  return [filters, set, reset];
}

/** the financial potential: the offered monthly rent of one currency (a forecast) — a missing figure is said in words, never «0» */
function Potential({ view }: { view: FunnelView }) {
  const k = useKitNumbers();
  return view.potential ? <span className="cd-mono">{k.money(view.potential.minor, view.potential.currency)}</span> : <DataStatusLabel status={ownStatus(null)} compact />;
}

function FunnelError({ code }: { code: string }) {
  const F = useFunnelText();
  return code ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{errorWords(F, code)}</span></p> : null;
}

/* ------------------------------------------------------------------ */
/* «Переговоры»: the funnel page                                        */
/* ------------------------------------------------------------------ */
export function FunnelSection({ ctx }: { ctx: Ctx }) {
  const F = useFunnelText();
  const t = useDeskText();
  const fmt = useFmt();
  const source = useSourceLabel();
  const { state } = ctx;
  const [view, setView] = useQueryParam("view", VIEWS, "board");
  const [filters, setFilter, resetFilters] = useFunnelFilters();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const rows = useMemo(() => funnelRows(state, ctx.now), [state, ctx.now]);
  const shown = useMemo(() => filterRows(rows, filters), [rows, filters]);
  const queue = shown.filter((row) => row.needsClarification);
  const uniq = (values: (string | null)[]) => [...new Set(values.filter((value): value is string => Boolean(value)))].sort();
  const options: Record<keyof FunnelFilters, string[]> = { object: uniq(rows.map((row) => row.propertyId)), owner: uniq(rows.map((row) => row.ownerId)), source: uniq(rows.map((row) => row.source)), stage: [...LANES] };
  const label: Record<keyof FunnelFilters, (value: string) => string> = { object: propertyName, owner: (id) => fmt.staffName(state, id), source, stage: (lane) => F.stage[lane] ?? lane };
  const filtered = FILTER_KEYS.some((key) => filters[key]);
  const open = openId ? rows.find((row) => row.id === openId || row.id === serverIdOf(openId)) ?? null : null;
  return (
    <>
      <PageHead eyebrow={t.nav.deals} title={F.title} lead={F.lead}>
        {ctx.may("offer.send") ? <button type="button" className="cd-btn is-primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /><span>{F.add}</span></button> : null}
      </PageHead>
      {serverMode ? null : <FunnelDemoMark />}
      <div className="cd-toolbar">
        <div className="cd-ld-filters" role="group" aria-label={F.filters.label}>
          {FILTER_KEYS.map((key) => (
            <label key={key} className="cd-ld-filter"><span>{F.filters[key]}</span>
              <select className="cd-select cd-select--sm" value={filters[key]} onChange={(event) => setFilter(key, event.target.value)}>
                <option value="">{F.filters.all}</option>
                {options[key].map((value) => <option key={value} value={value}>{label[key](value)}</option>)}
              </select>
            </label>
          ))}
          {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={resetFilters}>{F.filters.reset}</button> : null}
        </div>
        <div className="cd-segment" role="group" aria-label={F.title}>
          {VIEWS.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={view === key} onClick={() => setView(key)}>{F.views[key]}</button>)}
        </div>
      </div>
      {filtered ? <p className="cd-muted" role="status">{F.filters.shown(shown.length, rows.length)}</p> : null}
      {queue.length ? <ClarifyQueue ctx={ctx} rows={queue} onOpen={setOpenId} /> : null}
      {view === "table" ? <FunnelTable ctx={ctx} rows={shown} onOpen={setOpenId} /> : <FunnelBoard ctx={ctx} rows={shown} onOpen={setOpenId} />}
      <ReactivationPanel ctx={ctx} />
      {open ? <OpportunityDrawer key={open.id} ctx={ctx} view={open} onClose={() => setOpenId(null)} /> : null}
      {adding ? <ProspectDrawer ctx={ctx} onClose={() => setAdding(false)} onCreated={(id) => { setAdding(false); setOpenId(id); }} /> : null}
    </>
  );
}

function ClarifyQueue({ ctx, rows, onOpen }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  return (
    <Panel title={F.queue.title} count={rows.length}>
      <p className="cd-muted">{F.queue.lead}</p>
      <ul className="cd-rows cd-rows--tight">
        {rows.slice(0, QUEUE_SHOWN).map((row) => (
          <li key={row.id} className="cd-line">
            <button type="button" className="cd-row" onClick={() => onOpen(row.id)}>
              <span className="cd-row__body"><span className="cd-row__main">{row.company || row.person || "—"}</span><span className="cd-row__meta"><span>{propertyName(row.propertyId)}{row.unit ? ` · ${row.unit}` : ""}</span><span>{F.queue.reason[row.clarificationReason ?? ""] ?? F.queue.title}</span></span></span>
              {ctx.may("offer.send") ? <span className="cd-chip is-attention"><Icon name="alert" size={14} /><span>{F.queue.open}</span></span> : null}
            </button>
          </li>
        ))}
      </ul>
      {rows.length > QUEUE_SHOWN ? <p className="cd-muted">{F.more(rows.length - QUEUE_SHOWN)}</p> : null}
    </Panel>
  );
}

const byDue = (a: FunnelView, b: FunnelView) => (a.nextDue ?? Number.MAX_SAFE_INTEGER) - (b.nextDue ?? Number.MAX_SAFE_INTEGER);
const byClosed = (a: FunnelView, b: FunnelView) => (b.closedAt ?? 0) - (a.closedAt ?? 0);

/** the Kanban: nine stages, then postponed, closed without a contract and disqualified */
function FunnelBoard({ ctx, rows, onOpen }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  return (
    <div className="cd-board cd-board--opps">
      {LANES.map((lane) => {
        const finished = lane === SIGNED || lane === "lost" || lane === "disqualified";
        const items = rows.filter((row) => row.lane === lane).sort(finished ? byClosed : byDue);
        return (
          <section key={lane} className={`cd-board__col is-${lane}`} aria-label={F.stage[lane]}>
            <h2 className="cd-board__title"><span>{F.stage[lane]}</span><span className="cd-count">{items.length}</span></h2>
            {items.slice(0, finished ? FINISHED_SHOWN : undefined).map((row) => <FunnelCard key={row.id} ctx={ctx} row={row} onOpen={onOpen} />)}
            {finished && items.length > FINISHED_SHOWN ? <p className="cd-board__empty">{F.more(items.length - FINISHED_SHOWN)}</p> : null}
            {!items.length ? <BoardEmpty /> : null}
          </section>
        );
      })}
    </div>
  );
}

/** one opportunity on the board: who · object · source · potential · what next and when (or why it ended) · who answers */
function FunnelCard({ ctx, row, onOpen }: { ctx: Ctx; row: FunnelView; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  const said = useSaid();
  const fmt = useFmt();
  const names = useCodeNames();
  const source = useSourceLabel();
  const due = useDue(ctx);
  return (
    <button type="button" className="cd-deal" onClick={() => onOpen(row.id)}>
      <b>{row.company || row.person || "—"}</b>
      {row.company && row.person ? <span>{row.person}</span> : null}
      <span className="cd-prop"><Icon name="building" size={14} />{propertyName(row.propertyId)}{row.unit ? ` · ${row.unit}` : ""}</span>
      <span><span className="cd-tag">{source(row.source)}</span> <Potential view={row} /></span>
      {row.needsClarification ? <em className="is-late"><Icon name="alert" size={13} />{F.queue.reason[row.clarificationReason ?? ""] ?? F.queue.title}</em>
        : row.nextAction && row.nextDue ? <em className={row.overdue ? "is-late" : ""}>{said(row.nextAction)} · {due(row.nextDue)}</em>
          : row.outcome && row.outcome !== "won" ? <span className="cd-muted">{names.outcome(row.outcome)}{row.primaryReason ? ` · ${names.reason(row.primaryReason)}` : ""}</span> : null}
      <span className="cd-deal__foot"><span className="cd-person"><Avatar name={fmt.staffName(ctx.state, row.ownerId)} size="sm" />{fmt.staffName(ctx.state, row.ownerId)}</span></span>
    </button>
  );
}

type SortKey = "client" | "object" | "stage" | "due" | "owner" | "potential";
/** the table: sortable columns (aria-sort), a row opens the card, the totals keep each currency apart */
function FunnelTable({ ctx, rows, onOpen }: { ctx: Ctx; rows: FunnelView[]; onOpen: (id: string) => void }) {
  const F = useFunnelText();
  const said = useSaid();
  const fmt = useFmt();
  const source = useSourceLabel();
  const due = useDue(ctx);
  const k = useKitNumbers();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "due", dir: 1 });
  const value = useCallback((row: FunnelView, key: SortKey): string | number => {
    switch (key) {
      case "client": return (row.company || row.person).toLowerCase();
      case "object": return propertyName(row.propertyId);
      case "stage": return LANES.indexOf(row.lane);
      case "due": return row.nextDue ?? Number.MAX_SAFE_INTEGER;
      case "owner": return fmt.staffName(ctx.state, row.ownerId);
      case "potential": return row.potential?.minor ?? -1;
    }
  }, [fmt, ctx.state]);
  const sorted = useMemo(() => [...rows].sort((a, b) => { const x = value(a, sort.key), y = value(b, sort.key); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; }), [rows, sort, value]);
  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>();
    for (const row of rows) if (row.potential && (row.outcome === null || row.outcome === "postponed")) byCurrency.set(row.potential.currency, (byCurrency.get(row.potential.currency) ?? 0) + row.potential.minor);
    return [...byCurrency.entries()];
  }, [rows]);
  const head = (key: SortKey, label: string, numeric = false) => (
    <th scope="col" className={numeric ? "is-num" : undefined} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" className="cd-btn is-tertiary is-sm" aria-label={F.table.sortBy(label)} onClick={() => setSort(sort.key === key ? { key, dir: sort.dir === 1 ? -1 : 1 } : { key, dir: 1 })}>
        <span>{label}</span>{sort.key === key ? <Icon name={sort.dir === 1 ? "arrowRight" : "arrowLeft"} size={12} /> : null}
      </button>
    </th>
  );
  if (!rows.length) return <Panel><Empty text={F.table.empty} icon="search" /></Panel>;
  return (
    <Panel className="cd-panelbox--table">
      <div className="cd-scroll">
        <table className="cd-table">
          <thead>
            <tr>{head("client", F.table.cols.client)}{head("object", F.table.cols.object)}<th scope="col">{F.table.cols.source}</th>{head("stage", F.table.cols.stage)}<th scope="col">{F.table.cols.next}</th>{head("due", F.table.cols.due)}{head("owner", F.table.cols.owner)}{head("potential", F.table.cols.potential, true)}</tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id} onClick={() => onOpen(row.id)}>
                <th scope="row"><button type="button" className="cd-btn is-tertiary is-sm" onClick={(event) => { event.stopPropagation(); onOpen(row.id); }}>{row.company || row.person || "—"}</button></th>
                <td>{propertyName(row.propertyId)}{row.unit ? ` · ${row.unit}` : ""}</td>
                <td>{source(row.source)}</td>
                <td><LaneChip lane={row.lane} /></td>
                <td>{row.needsClarification ? <span className="is-late">{F.queue.reason[row.clarificationReason ?? ""] ?? F.queue.title}</span> : row.nextAction ? said(row.nextAction) : "—"}</td>
                <td className={row.overdue ? "is-late" : undefined}>{row.nextDue ? due(row.nextDue) : "—"}{row.overdue ? ` · ${F.card.overdue}` : ""}</td>
                <td>{fmt.staffName(ctx.state, row.ownerId)}</td>
                <td className="is-num"><Potential view={row} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={7}>{F.table.total(rows.length)}</th>
              <td className="is-num">{totals.length ? totals.map(([currency, minor]) => <span key={currency} className="cd-mono">{k.money(minor, currency)} </span>) : <DataStatusLabel status={ownStatus(null)} compact />}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="cd-muted cd-muted--note">{F.table.potential} — {F.card.potentialNote}</p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* the opportunity card                                                 */
/* ------------------------------------------------------------------ */
type CardMode = "result" | "reschedule" | "assign" | "clarify" | "reopen" | null;
function OpportunityDrawer({ ctx, view, onClose }: { ctx: Ctx; view: FunnelView; onClose: () => void }) {
  const F = useFunnelText();
  const said = useSaid();
  const fmt = useFmt();
  const names = useCodeNames();
  const source = useSourceLabel();
  const due = useDue(ctx);
  const { state } = ctx;
  const [mode, setMode] = useState<CardMode>(null);
  const [history, setHistory] = useState<FunnelOutcome<FunnelHistory> | null>(null);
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
  const button = (key: Exclude<CardMode, null>, text: string, kind: "is-primary" | "is-secondary" | "is-tertiary", icon: IconName) => (
    <button type="button" className={`cd-btn ${kind} is-sm`} aria-expanded={mode === key} onClick={() => setMode(mode === key ? null : key)}><Icon name={icon} size={14} /><span>{text}</span></button>
  );
  const done = () => setMode(null);
  return (
    <Drawer title={view.company || view.person || "—"} kicker={`${propertyName(view.propertyId)}${view.unit ? ` · ${view.unit}` : ""}`} onClose={onClose} size="lg"
      head={<div className="cd-drawer__chips"><LaneChip lane={view.lane} /><span className="cd-tag">{source(view.source)}</span>{view.overdue ? <span className="cd-chip is-attention"><Icon name="clock" size={14} /><span>{F.card.overdue}</span></span> : null}</div>}>
      {view.needsClarification ? <p className="cd-band cd-band--warn cd-band--inline" role="status"><Icon name="alert" size={16} /><span>{F.card.clarifyLead} {view.clarificationReason ? `(${F.queue.reason[view.clarificationReason] ?? view.clarificationReason})` : ""}</span></p> : null}

      <section className="cd-sec" aria-label={F.card.next}>
        <h3 className="cd-sec__title"><Icon name="clock" size={16} /><span>{F.card.next}</span></h3>
        {active && view.nextAction && view.nextDue ? (
          <p><b>{said(view.nextAction)}</b> <span className={view.overdue ? "is-late" : "cd-muted"}>· {due(view.nextDue)}{view.overdue ? ` · ${F.card.overdue}` : ""}</span></p>
        ) : !live ? (
          <p>{view.outcome ? <span className="cd-muted">{names.outcome(view.outcome)}{view.primaryReason ? ` · ${names.reason(view.primaryReason)}` : ""}</span> : null}{view.closedAt ? <span className="cd-muted"> · {F.card.closed(fmt.dayNumeric(dayOf(state, view.closedAt)))}</span> : null}</p>
        ) : <p className="cd-muted">{F.card.none}</p>}
        {view.outcome === "postponed" && view.nextContactAt ? <p className="cd-muted">{F.card.returnOn(fmt.dayNumeric(dayOf(state, view.nextContactAt)))}</p> : null}
        <div className="cd-actions">
          {view.needsClarification && live && ctx.may("offer.send") ? button("clarify", F.actions.clarify, "is-primary", "check") : null}
          {active && (ctx.may("offer.send") || ctx.may("deal.close")) ? button("result", F.actions.result, "is-primary", "checkCircle") : null}
          {active && ctx.may("offer.send") ? button("reschedule", F.actions.reschedule, "is-secondary", "clock") : null}
          {active && ctx.may("client.transfer") ? button("assign", F.actions.assign, "is-tertiary", "arrowRight") : null}
          {!live && ctx.may("deal.close") ? button("reopen", F.actions.reopen, "is-primary", "arrowLeft") : null}
        </div>
        {mode === "result" && record ? <ResultForm ctx={ctx} view={view} onDone={done} /> : null}
        {mode === "reschedule" ? <RescheduleForm ctx={ctx} view={view} onDone={done} /> : null}
        {mode === "assign" ? <AssignForm ctx={ctx} view={view} onDone={done} /> : null}
        {mode === "clarify" ? <ActivateForm ctx={ctx} view={view} kind="clarify" onDone={done} /> : null}
        {mode === "reopen" && record ? <ActivateForm ctx={ctx} view={view} kind="reopen" lostStage={record.lostStage} onDone={done} /> : null}
      </section>

      <section className="cd-sec" aria-label={F.card.done}>
        <h3 className="cd-sec__title"><Icon name="checkCircle" size={16} /><span>{F.card.done}</span></h3>
        {history === null ? <p className="cd-muted">{F.card.loading}</p> : lastDone ? (
          <p><b>{said(lastDone.result ?? "")}</b> <span className="cd-muted">· {said(lastDone.action_text)} · {lastDone.completed_at ? fmt.stamp(state, lastDone.completed_at) : ""} · {fmt.staffName(state, lastDone.completed_by)}</span></p>
        ) : <p className="cd-muted">{F.card.noHistory}</p>}
      </section>

      <section className="cd-sec" aria-label={F.card.client}>
        <dl className="cd-facts cd-facts--two">
          <div><dt>{F.card.client}</dt><dd>{view.person || "—"}{view.company && view.person ? ` · ${view.company}` : ""}</dd></div>
          <div><dt>{F.card.contact}</dt><dd>{view.masked ? F.card.hidden : contact || F.card.none}</dd></div>
          <div><dt>{F.card.source}</dt><dd>{source(view.source)}{view.sourceDetail ? ` · ${view.sourceDetail}` : ""}</dd></div>
          <div><dt>{F.card.origin}</dt><dd>{view.originKind ? F.origin[view.originKind] ?? view.originKind : F.card.none}</dd></div>
          <div><dt>{F.card.initiator}</dt><dd>{view.initiatorId ? fmt.staffName(state, view.initiatorId) : F.card.none}</dd></div>
          <div><dt>{F.card.owner}</dt><dd>{view.ownerId ? <span className="cd-person"><Avatar name={fmt.staffName(state, view.ownerId)} size="sm" />{fmt.staffName(state, view.ownerId)}</span> : F.card.none}</dd></div>
          <div><dt>{F.card.object}</dt><dd>{propertyName(view.propertyId)}{view.unit ? ` · ${view.unit}` : ""}{view.area ? ` · ${view.area} m²` : ""}</dd></div>
          <div><dt>{F.card.segment}</dt><dd>{view.segment || (view.category ? names.category(view.category) : F.card.none)}</dd></div>
          <div><dt>{F.card.stage}</dt><dd><LaneChip lane={view.lane} /></dd></div>
          <div><dt>{F.card.potential}</dt><dd><Potential view={view} />{view.potential ? <span className="cd-muted"> · {F.card.potentialNote}</span> : null}</dd></div>
        </dl>
      </section>

      <section className="cd-sec" aria-label={F.card.history}>
        <h3 className="cd-sec__title"><Icon name="clock" size={16} /><span>{F.card.history}</span></h3>
        {history === null ? <p className="cd-muted">{F.card.loading}</p> : history.ok ? <HistoryList ctx={ctx} history={history.data} /> : <FunnelError code={history.error === "not_found" ? "not_found" : history.error} />}
      </section>

      <div className="cd-actions">
        <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => { onClose(); ctx.open({ client: view.clientId }); }}><Icon name="arrowRight" size={14} /><span>{F.card.openClient}</span></button>
      </div>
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
  const actionLine = (row: ActionRow): { at: number; who: string | null; head: string; body: ReactNode } => {
    const next = row.superseded_by ? byId.get(row.superseded_by) : undefined;
    if (row.status === "rescheduled") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: F.history.status.rescheduled, body: <>{said(row.action_text)} · {F.history.moved(due(row.due_at), next ? due(next.due_at) : "—")}{row.result ? <><br /><span className="cd-muted">{F.history.reasonLabel}: </span>{row.result}</> : null}</> };
    if (row.status === "transferred") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: F.history.status.transferred, body: <>{F.history.handed(fmt.staffName(state, row.assigned_to), next ? fmt.staffName(state, next.assigned_to) : "—")}{row.result ? <><br /><span className="cd-muted">{F.history.reasonLabel}: </span>{row.result}</> : null}</> };
    if (row.status === "completed") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: `${F.history.status.completed} · ${F.history.code[row.result_code ?? ""] ?? row.result_code ?? ""}`, body: <>{said(row.action_text)}{row.result ? <><br /><span className="cd-muted">{F.history.result}: </span>{said(row.result)}</> : null}</> };
    if (row.status === "cancelled") return { at: row.completed_at ?? row.created_at, who: row.completed_by, head: `${F.history.status.cancelled}${row.result_code ? ` · ${F.history.code[row.result_code] ?? row.result_code}` : ""}`, body: <>{said(row.action_text)}{row.result ? <><br /><span className="cd-muted">{F.history.reasonLabel}: </span>{row.result}</> : null}</> };
    return { at: row.created_at, who: row.created_by, head: F.history.status.planned, body: <>{said(row.action_text)} · {F.history.due(due(row.due_at))}</> }; // a replacement row repeats the reason the superseded row already shows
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

/** a date and a time in the Desk's time zone (d5's DateField replaces it) */
function DueFields({ label, date, time, onDate, onTime, min, withTime = true }: { label: string; date: LocalDate; time: string; onDate: (value: LocalDate) => void; onTime: (value: string) => void; min: LocalDate; withTime?: boolean }) {
  const F = useFunnelText();
  return (
    <div className="cd-grid2">
      <label className="cd-field"><span className="cd-field__label">{label}</span><input type="date" value={date} min={min} max={addDays(min, 730)} onChange={(event) => onDate(event.target.value)} /></label>
      {withTime ? <label className="cd-field"><span className="cd-field__label">{F.result.time}</span><input type="time" value={time} step={900} onChange={(event) => onTime(event.target.value)} /></label> : null}
    </div>
  );
}
/** the actions of one form: the server answers, the form shows its words; nothing is marked done before the answer */
function useSubmit(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (operation: () => Promise<FunnelOutcome<unknown>>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const answer = await operation();
    setBusy(false);
    if (answer.ok) onDone();
    else if (!answer.waiting) setError(answer.error);
  }, [busy, onDone]);
  return { busy, error, setError, run };
}
function FormButtons({ busy, label, onCancel }: { busy: boolean; label: string; onCancel: () => void }) {
  const F = useFunnelText();
  return (
    <div className="cd-actions">
      <button type="submit" className="cd-btn is-primary" disabled={busy} aria-busy={busy}>{busy ? <span className="cd-spinner" aria-hidden="true" /> : <Icon name="check" size={16} />}<span>{label}</span></button>
      <button type="button" className="cd-btn is-tertiary" onClick={onCancel} disabled={busy}>{F.actions.cancel}</button>
    </div>
  );
}

/** the dialogue «result + A / B / C / D»: what was done, then exactly one of: next action · another stage · postpone · close */
function ResultForm({ ctx, view, onDone }: { ctx: Ctx; view: FunnelView; onDone: () => void }) {
  const F = useFunnelText();
  const said = useSaid();
  const L = useLostText();
  const names = useCodeNames();
  const due = useDue(ctx);
  const tz = ctx.state.config.timezone;
  const today = dayOf(ctx.state, ctx.now);
  const choices: Disposition[] = ctx.may("deal.close") ? ["next", "stage", "postpone", "close"] : ["next", "stage", "postpone"];
  const [result, setResult] = useState("");
  const [choice, setChoice] = useState<Disposition>("next");
  const [nextAction, setNextAction] = useState("");
  const [date, setDate] = useState<LocalDate>(addDays(today, 1));
  const [time, setTime] = useState("10:00");
  const [nextStage, setNextStage] = useState<string>(FUNNEL_OPEN[Math.min(FUNNEL_OPEN.indexOf(view.stage as (typeof FUNNEL_OPEN)[number]) + 1, FUNNEL_OPEN.length - 1)] ?? "initial_contact");
  const [stageReason, setStageReason] = useState("");
  const [reason, setReason] = useState("");
  const [returnDate, setReturnDate] = useState<LocalDate>(addDays(today, 30));
  const [outcome, setOutcome] = useState<string>("");
  const [primary, setPrimary] = useState("");
  const [basis, setBasis] = useState<"client" | "manager" | "">("");
  const { busy, error, setError, run } = useSubmit(onDone);
  const lost = (LOST_OUTCOMES as readonly string[]).includes(outcome);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextDue = fromZoned(date, time, tz);
    const input: CompleteInput = choice === "next" ? { disposition: "next", actionResult: result, nextAction, nextDue }
      : choice === "stage" ? { disposition: "stage", actionResult: result, nextStage, stageReason: stageReason.trim() || undefined, nextAction, nextDue }
        : choice === "postpone" ? { disposition: "postpone", actionResult: result, reason, returnAt: fromZoned(returnDate, "10:00", tz), nextAction: nextAction.trim() || undefined }
          : { disposition: "close", actionResult: result, outcome, primaryReason: lost ? primary || null : null, reasonBasis: lost && primary && primary !== "unknown" ? basis || null : null, reason: reason.trim() || undefined, note: reason.trim() || undefined };
    void run(() => funnel.complete(ctx.state, ctx.actor, view.id, input));
  };
  const pick = (code: Disposition) => { setChoice(code); setError(""); };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={F.result.title} noValidate>
      <p className="cd-panel__title"><Icon name="checkCircle" size={16} />{F.result.title}</p>
      {view.nextAction && view.nextDue ? <p className="cd-muted">{F.result.current}: <b>{said(view.nextAction)}</b> · {due(view.nextDue)}</p> : null}
      <label className="cd-field"><span className="cd-field__label">{F.result.label}</span><textarea rows={3} maxLength={1600} value={result} onChange={(event) => setResult(event.target.value)} aria-describedby={`result-help-${view.id}`} /><span className="cd-muted cd-field__help" id={`result-help-${view.id}`}>{F.result.help}</span></label>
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
          <label className="cd-field"><span className="cd-field__label">{F.result.nextStage}</span><select className="cd-select" value={nextStage} onChange={(event) => setNextStage(event.target.value)}>{FUNNEL_OPEN.filter((code) => code !== view.stage).map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</select></label>
          <label className="cd-field"><span className="cd-field__label">{F.result.stageReason} <em>· {F.result.optional}</em></span><input type="text" maxLength={600} value={stageReason} onChange={(event) => setStageReason(event.target.value)} /></label>
        </div>
      ) : null}
      {choice === "next" || choice === "stage" ? (
        <>
          <label className="cd-field"><span className="cd-field__label">{F.result.nextAction}</span><input type="text" maxLength={300} value={nextAction} onChange={(event) => setNextAction(event.target.value)} /></label>
          <DueFields label={F.card.due} date={date} time={time} onDate={setDate} onTime={setTime} min={today} />
        </>
      ) : null}
      {choice === "postpone" ? (
        <>
          <label className="cd-field"><span className="cd-field__label">{F.result.postponeReason}</span><input type="text" maxLength={600} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
          <DueFields label={F.result.returnAt} date={returnDate} time="10:00" onDate={setReturnDate} onTime={() => undefined} min={today} withTime={false} />
          <label className="cd-field"><span className="cd-field__label">{F.result.returnAction} <em>· {F.result.optional}</em></span><input type="text" maxLength={300} value={nextAction} onChange={(event) => setNextAction(event.target.value)} /></label>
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
                      <input type="radio" name={`close-${view.id}`} value={code} checked={outcome === code} onChange={() => { setOutcome(code); setError(""); }} />
                      <span className="cd-outcome__name"><Icon name={icon} size={15} />{names.outcome(code)}</span>
                      <span className="cd-outcome__hint">{L.hint[code]}</span>
                    </label>
                  ); })}
                </div>
              </div>
            ))}
          </fieldset>
          {lost ? (
            <div className="cd-grid2">
              <label className="cd-field"><span className="cd-field__label">{L.primary}</span>
                <select className="cd-select" value={primary} onChange={(event) => { setPrimary(event.target.value); setError(""); }}>
                  <option value="" disabled>{L.primaryPick}</option>
                  {REASON_GROUPS.map((group) => <optgroup key={group} label={names.group(group)}>{REASONS[group].map((code) => <option key={code} value={code}>{names.reason(code)}</option>)}</optgroup>)}
                </select>
              </label>
              {primary && primary !== "unknown" ? (
                <div className="cd-field" role="group" aria-label={L.basis}>
                  <span className="cd-field__label">{L.basis}</span>
                  <div className="cd-segment">
                    <button type="button" className="cd-segment__item" aria-pressed={basis === "client"} onClick={() => setBasis("client")}>{L.basisClient}</button>
                    <button type="button" className="cd-segment__item" aria-pressed={basis === "manager"} onClick={() => setBasis("manager")}>{L.basisManager}</button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          <label className="cd-field"><span className="cd-field__label">{F.result.closeReason}</span><textarea rows={2} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} aria-describedby={`close-help-${view.id}`} /><span className="cd-muted cd-field__help" id={`close-help-${view.id}`}>{F.result.closeReasonHelp}</span></label>
        </>
      ) : null}
      <FunnelError code={error} />
      <FormButtons busy={busy} label={F.result.submit} onCancel={onDone} />
    </form>
  );
}

/** the deadline move: a new date and its reason; the earlier date stays in the history */
function RescheduleForm({ ctx, view, onDone }: { ctx: Ctx; view: FunnelView; onDone: () => void }) {
  const F = useFunnelText();
  const due = useDue(ctx);
  const tz = ctx.state.config.timezone;
  const today = dayOf(ctx.state, ctx.now);
  const current = view.nextDue ? toZoned(view.nextDue, tz) : null;
  const [date, setDate] = useState<LocalDate>(current && current.date >= today ? addDays(current.date, 1) : addDays(today, 1));
  const [time, setTime] = useState(current?.time ?? "10:00");
  const [reason, setReason] = useState("");
  const { busy, error, run } = useSubmit(onDone);
  const submit = (event: FormEvent) => { event.preventDefault(); void run(() => funnel.reschedule(ctx.state, ctx.actor, view.id, { dueAt: fromZoned(date, time, tz), reason })); };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={F.reschedule.title} noValidate>
      <p className="cd-panel__title"><Icon name="clock" size={16} />{F.reschedule.title}{view.nextDue ? <span className="cd-muted"> — {F.reschedule.current(due(view.nextDue))}</span> : null}</p>
      <DueFields label={F.reschedule.newDue} date={date} time={time} onDate={setDate} onTime={setTime} min={today} />
      <label className="cd-field"><span className="cd-field__label">{F.reschedule.reason}</span><input type="text" maxLength={600} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      <FunnelError code={error} />
      <FormButtons busy={busy} label={F.reschedule.submit} onCancel={onDone} />
    </form>
  );
}

/** the transfer of responsibility: another administrator or manager, with the reason */
function AssignForm({ ctx, view, onDone }: { ctx: Ctx; view: FunnelView; onDone: () => void }) {
  const F = useFunnelText();
  const leaders = leadersOf(ctx.state).filter((person) => person.id !== view.ownerId);
  const [owner, setOwner] = useState(leaders[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const { busy, error, run } = useSubmit(onDone);
  const submit = (event: FormEvent) => { event.preventDefault(); void run(() => funnel.assign(ctx.state, ctx.actor, view.id, { ownerId: owner, reason })); };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={F.assign.title} noValidate>
      <p className="cd-panel__title"><Icon name="arrowRight" size={16} />{F.assign.title}</p>
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{F.assign.to}</span><select className="cd-select" value={owner} onChange={(event) => setOwner(event.target.value)}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{F.assign.reason}</span><input type="text" maxLength={600} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      </div>
      <FunnelError code={error} />
      <FormButtons busy={busy} label={F.assign.submit} onCancel={onDone} />
    </form>
  );
}

/** the whole active state at once: a quarantined record (clarify) or a finished opportunity opened again (reopen) */
function ActivateForm({ ctx, view, kind, lostStage, onDone }: { ctx: Ctx; view: FunnelView; kind: "clarify" | "reopen"; lostStage?: string | null; onDone: () => void }) {
  const F = useFunnelText();
  const tz = ctx.state.config.timezone;
  const today = dayOf(ctx.state, ctx.now);
  const leaders = leadersOf(ctx.state);
  const words = kind === "clarify" ? F.clarify : F.reopen;
  const [owner, setOwner] = useState(view.ownerId && leaders.some((person) => person.id === view.ownerId) ? view.ownerId : leaders.some((person) => person.id === ctx.actor.id) ? ctx.actor.id : "");
  const [stage, setStage] = useState<string>(isOpenStage(view.stage) ? view.stage : isOpenStage(lostStage) ? String(lostStage) : "initial_contact");
  const [nextAction, setNextAction] = useState(view.nextAction ?? "");
  const [date, setDate] = useState<LocalDate>(addDays(today, 1));
  const [time, setTime] = useState("10:00");
  const [reason, setReason] = useState("");
  const { busy, error, run } = useSubmit(onDone);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const input = { ownerId: owner, stage, nextAction, nextDue: fromZoned(date, time, tz), reason: reason.trim() || undefined };
    void run(() => (kind === "clarify" ? funnel.clarify(ctx.state, ctx.actor, view.id, input) : funnel.reopen(ctx.state, ctx.actor, view.id, input)));
  };
  return (
    <form className="cd-panel" onSubmit={submit} aria-label={words.title} noValidate>
      <p className="cd-panel__title"><Icon name={kind === "clarify" ? "check" : "arrowLeft"} size={16} />{words.title}</p>
      {kind === "clarify" ? <p className="cd-muted">{F.clarify.lead}</p> : null}
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{F.card.owner}</span><select className="cd-select" value={owner} onChange={(event) => setOwner(event.target.value)}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label className="cd-field"><span className="cd-field__label">{F.card.stage}</span><select className="cd-select" value={stage} onChange={(event) => setStage(event.target.value)}>{FUNNEL_OPEN.map((code) => <option key={code} value={code}>{F.stage[code]}</option>)}</select></label>
      </div>
      <label className="cd-field"><span className="cd-field__label">{F.result.nextAction}</span><input type="text" maxLength={300} value={nextAction} onChange={(event) => setNextAction(event.target.value)} /></label>
      <DueFields label={F.card.due} date={date} time={time} onDate={setDate} onTime={setTime} min={today} />
      <label className="cd-field"><span className="cd-field__label">{words.reason}{kind === "clarify" ? <em> · {F.result.optional}</em> : null}</span><input type="text" maxLength={600} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      <FunnelError code={error} />
      <FormButtons busy={busy} label={words.submit} onCancel={onDone} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* the registration of a prospective tenant                             */
/* ------------------------------------------------------------------ */
function ProspectDrawer({ ctx, onClose, onCreated }: { ctx: Ctx; onClose: () => void; onCreated: (opportunityId: string) => void }) {
  const F = useFunnelText();
  const source = useSourceLabel();
  const { state } = ctx;
  const tz = state.config.timezone;
  const today = dayOf(state, ctx.now);
  const leaders = leadersOf(state);
  const people = state.staff.filter((person) => person.active && person.roles.length);
  const [company, setCompany] = useState("");
  const [segment, setSegment] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [property, setProperty] = useState("moscova-20");
  const [needs, setNeeds] = useState("");
  const [sourceCode, setSourceCode] = useState<string>(F.prospect.sources[0]);
  const [sourceDetail, setSourceDetail] = useState("");
  const [initiator, setInitiator] = useState(ctx.actor.id);
  const [owner, setOwner] = useState(leaders.some((person) => person.id === ctx.actor.id) ? ctx.actor.id : "");
  const [firstAction, setFirstAction] = useState("");
  const [date, setDate] = useState<LocalDate>(addDays(today, 1));
  const [time, setTime] = useState("10:00");
  const [apartReason, setApartReason] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = useMemo(() => matchesOf(state, { phone, email, company }), [state, phone, email, company]);
  const send = async (apart: boolean) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const answer = await funnel.prospect(state, ctx.actor, {
      company, businessSegment: segment, contactName, phone, email, propertyId: property, needs, source: sourceCode, sourceDetail: sourceDetail.trim() || undefined,
      initiatorId: initiator, ownerId: owner, firstAction, firstActionDue: fromZoned(date, time, tz), ...(apart ? { duplicateDecision: "apart" as const, duplicateReason: apartReason } : {}),
    });
    setBusy(false);
    if (answer.ok) { onCreated(answer.data.opportunityId); return; }
    if (answer.waiting) return;
    if (answer.error === "duplicate_review") setReview(true);
    setError(answer.error);
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void send(false); };
  const field = (label: string, value: string, set: (value: string) => void, extra: { type?: string; max?: number; help?: string; id?: string } = {}) => (
    <label className="cd-field"><span className="cd-field__label">{label}</span><input type={extra.type ?? "text"} maxLength={extra.max ?? 160} value={value} onChange={(event) => set(event.target.value)} aria-describedby={extra.help && extra.id ? extra.id : undefined} />{extra.help ? <span className="cd-muted cd-field__help" id={extra.id}>{extra.help}</span> : null}</label>
  );
  return (
    <Drawer title={F.prospect.title} kicker={F.title} onClose={onClose} size="lg">
      <form onSubmit={submit} aria-label={F.prospect.title} noValidate>
        <p className="cd-muted">{F.prospect.lead}</p>
        <div className="cd-grid2">
          {field(F.prospect.company, company, setCompany)}
          {field(F.prospect.segment, segment, setSegment, { max: 100 })}
          {field(F.prospect.contactName, contactName, setContactName, { max: 120 })}
          {field(F.prospect.phone, phone, setPhone, { type: "tel", max: 40, help: F.prospect.contactHelp, id: "prospect-contact-help" })}
          {field(F.prospect.email, email, setEmail, { type: "email" })}
          <label className="cd-field"><span className="cd-field__label">{F.prospect.object}</span><select className="cd-select" value={property} onChange={(event) => setProperty(event.target.value)}>{Object.keys(propertyLabel).map((id) => <option key={id} value={id}>{propertyName(id)}</option>)}</select></label>
        </div>
        <label className="cd-field"><span className="cd-field__label">{F.prospect.needs}</span><textarea rows={2} maxLength={1200} value={needs} onChange={(event) => setNeeds(event.target.value)} aria-describedby="prospect-needs-help" /><span className="cd-muted cd-field__help" id="prospect-needs-help">{F.prospect.needsHelp}</span></label>
        <div className="cd-grid2">
          <label className="cd-field"><span className="cd-field__label">{F.prospect.source}</span><select className="cd-select" value={sourceCode} onChange={(event) => setSourceCode(event.target.value)}>{F.prospect.sources.map((code) => <option key={code} value={code}>{source(code)}</option>)}</select></label>
          {field(F.prospect.sourceDetail, sourceDetail, setSourceDetail, { max: 300 })}
          <label className="cd-field"><span className="cd-field__label">{F.prospect.initiator}</span><select className="cd-select" value={initiator} onChange={(event) => setInitiator(event.target.value)}>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
          <label className="cd-field"><span className="cd-field__label">{F.prospect.owner}</span><select className="cd-select" value={owner} onChange={(event) => setOwner(event.target.value)}><option value="" disabled>{F.prospect.pick}</option>{leaders.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        </div>
        {field(F.prospect.firstAction, firstAction, setFirstAction, { max: 300 })}
        <DueFields label={F.prospect.firstDue} date={date} time={time} onDate={setDate} onTime={setTime} min={today} />

        {matches.length ? (
          <div className="cd-panel" role="status">
            <p className="cd-panel__title"><Icon name="alert" size={16} />{F.prospect.matches}</p>
            <ul className="cd-rows cd-rows--tight">
              {matches.slice(0, 6).map((match) => (
                <li key={match.client.id} className="cd-line">
                  <button type="button" className="cd-row" onClick={() => { onClose(); ctx.open({ client: match.client.id }); }}>
                    <span className="cd-row__body"><span className="cd-row__main">{clientTitle(match.client)}</span><span className="cd-row__meta"><span>{match.kinds.map((kind) => F.prospect.matchKinds[kind]).join(" · ")}</span><span>{propertyName(match.client.propertyId)}</span></span></span>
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
            {field(F.prospect.apartReason, apartReason, setApartReason, { max: 600 })}
            <div className="cd-actions"><button type="button" className="cd-btn is-secondary" disabled={busy} onClick={() => void send(true)}><span>{F.prospect.apartSubmit}</span></button></div>
          </div>
        ) : null}
        <FunnelError code={error} />
        <FormButtons busy={busy} label={F.prospect.submit} onCancel={onClose} />
      </form>
    </Drawer>
  );
}
