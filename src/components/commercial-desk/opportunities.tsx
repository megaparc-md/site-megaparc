"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { clientTitle, propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { sourceName, useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { Avatar, BoardEmpty, Chip, Empty, Kpi, Panel, StageChip, type Tone } from "@/components/commercial-desk/ui";
import { useCodeNames, useLostText } from "@/components/commercial-desk/lost-deals-text";
import {
  AREA_BUCKETS, BASES, CATEGORIES, CURRENCIES, NO_FILTERS, OPEN_STAGES, REASON_GROUPS, REASONS, UNQUALIFIED, VATS, aggregatedRows, closeProblem, deviationOf,
  filterOpportunities, filtersLine, insightsOf, isLost, isLive, lostStats, reactivation, reasonGroup, type CloseInput, type Finance, type Insight, type LostFilters, type Opportunity, type Outcome,
} from "@/components/commercial-desk/lost-deals";
import { addOpportunity, clock, closeOpportunity, editOpportunity, opportunitiesOf, reopenOpportunity, type DemoClient, type DeskState } from "@/components/visit-planner/actions";
import { commit } from "@/components/visit-planner/use-store";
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

