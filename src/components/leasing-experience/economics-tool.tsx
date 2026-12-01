"use client";

import { useId, useMemo, useState, type MouseEvent } from "react";
import { economicsCopy, type PresetKey } from "@/components/leasing-experience/economics-copy";
import { calcEconomics } from "@/components/leasing-experience/economics-math";
import type { EconomicsHandoff } from "@/components/leasing-experience/viewing-form";
import { precheckCopy } from "@/components/leasing-toolkit/precheck-copy";
import { NumberInput, numberOf, type NumberFormat } from "@/components/number-input";
import { isProductionEdition, type SiteLocale, numberLocale } from "@/lib/site-data";
import { CurrencyBar, currencyCopy, currencyRateLine, useFx } from "@/components/currency-bar";
import { amountIn, convert, shown, type Currency } from "@/lib/currency";

/**
 * «ПРОВЕРИТЬ ЭКОНОМИКУ ТОЧКИ» — a reverse calculation, never a profit forecast (OWNER addendum "TENANT ECONOMICS &
 * DECISION TOOL", 2026-11-06), rebuilt as a two-level decision instrument (OWNER UX correction «REBUILD POINT
 * ECONOMICS CALCULATOR», 2026-11-10):
 *   LEVEL 1 · quick check — four fields, every one of which changes the quick result (ticket · revenue · conversion ·
 *            working days — the gross margin moved to level 2, OWNER 2026-11-11), the visitors a day the model needs as
 *            the one large number, sales per month / day beside it, the 5 · 10 · 15 · 20 % sensitivity, the plain
 *            conclusion, «Сравнить с локацией», the viewing action;
 *   LEVEL 2 · «Расширенный расчёт» behind a disclosure — gross margin, rent (the visitor's own assumption — never a
 *            published term), fixed costs and launch CAPEX → break-even revenue · break-even visitors · operating
 *            result · simple CAPEX payback in whole months (≈, no decimal — a user-input model).
 * «Сбросить сценарий» restores everything: every input, the format, the example flag, the comparison and the disclosure;
 * «Пример расчёта» starts one coherent scenario (the advanced inputs are emptied).
 * Arithmetic in economics-math.ts. No account, nothing stored, nothing sent.
 */

export type TrafficSummary = { status: "MODELLED" | "MEASURED" | "VERIFIED"; pedestrians: string | null; vehicles: string | null; date: string | null } | null;
type Example = { ticket: number; revenue: number; conversion: number; days: number };

const presets: PresetKey[] = ["retail", "showroom", "services", "center"];
// OWNER R9 addendum (2026-11-13): money in MDL is grouped live in the field (1 200 000 · 1,200,000), cents allowed; percent and days are not
const money: NumberFormat = { group: true, decimals: 2 };
const percent: NumberFormat = { group: false, decimals: 2, maxInt: 3 };
const wholeDays: NumberFormat = { group: false, decimals: 0, maxInt: 2 };
/** the field state is canonical («1200000.5») — read as the number the visitor sees; percentages above 100 are not a percentage */
const amount = (s: string) => numberOf(s);
const pct = (s: string) => { const n = numberOf(s); return n !== null && n <= 100 ? n : null; };
const fixedKeys = ["rent", "opex", "payroll", "utilities", "marketing", "other"] as const;
type Key = "ticket" | "revenue" | "margin" | "conversion" | "days" | (typeof fixedKeys)[number] | "capex";
/** the money fields (OWNER «CALCULATOR CURRENCY R1»): converted by the currency switch; margin, conversion and days never are */
const MONEY = new Set<Key>(["ticket", "revenue", "rent", "opex", "payroll", "utilities", "marketing", "other", "capex"]);

export function EconomicsTool({ locale, property, example, rates, traffic, visitLabel, visitHref = null, precheck = false, currencySwitch = false }: { /** the Visit Planner where it is offered */ visitHref?: string | null; locale: SiteLocale; property: string; example: Example; rates: number[]; traffic: TrafficSummary; /** the status of the unit decides the visit action (a RESERVED unit → the waitlist) */ visitLabel?: string; /** the property page carries the technical pre-check drawer (Digital Leasing Toolkit — Moscova 20 only) */ precheck?: boolean; /** the MDL / EUR switch (OWNER «CALCULATOR CURRENCY R1» — Moscova 20 only) */ currencySwitch?: boolean }) {
  const t = economicsCopy[locale];
  const uid = useId();
  const nf = useMemo(() => new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0 }), [locale]);
  const f = (n: number) => nf.format(Math.round(n));

  const [preset, setPreset] = useState<PresetKey>("retail");
  const [isExample, setIsExample] = useState(false);
  const blank = (): Record<Key, string> => ({ ticket: "", revenue: "", margin: "", conversion: "", days: String(example.days), rent: "", opex: "", payroll: "", utilities: "", marketing: "", other: "", capex: "" });
  const [v, setV] = useState<Record<Key, string>>(blank);
  const [compare, setCompare] = useState(false);
  const [advOpen, setAdvOpen] = useState(false);
  const p = t.presets[preset];
  // currency (OWNER «CALCULATOR CURRENCY R1»): the model computes in MDL; each money field keeps the value as typed and its currency
  // (src/lib/currency.ts) — switching only re-expresses, MDL → EUR → MDL never drifts; default MDL; without the switch everything is MDL
  const [currency, setCurrency] = useState<Currency>("MDL");
  const [cur, setCur] = useState<Partial<Record<Key, Currency>>>({});
  // the rate (OWNER «AUTOMATIC NBM FX», 2026-11-16): the official NBM record read when the page loads — the same as the producer
  // calculator — or the visitor's scenario rate; once a calculation has started a newer NBM record is offered, never applied silently
  const [started, setStarted] = useState(false);
  const fx = useFx(started);
  const rate = fx.rate;
  const curOf = (k: Key): Currency => cur[k] ?? "MDL";
  const toDisplay = (x: number) => convert(x, "MDL", currency, rate);
  const unit = (text: string) => (currency === "MDL" ? text : text.replace("MDL", "EUR"));

  const update = (key: Key) => (next: string) => {
    setV((old) => ({ ...old, [key]: next }));
    if (MONEY.has(key)) setCur((old) => ({ ...old, [key]: currency }));
    setIsExample(false);
    setStarted(true);
  };
  const loadExample = () => {
    // canonical digits — the field shows them grouped in the visitor's locale (1 200 000 · 1,200,000)
    // one coherent scenario: the example replaces the quick inputs and empties the advanced ones (no stale margin, costs or CAPEX)
    setV({ ...blank(), ticket: String(example.ticket), revenue: String(example.revenue), conversion: String(example.conversion), days: String(example.days) });
    setCur({}); // the example is in MDL
    setIsExample(true);
    setStarted(true);
    setCompare(false);
  };
  const reset = () => {
    // «Сбросить сценарий» — nothing survives: inputs (quick + advanced), format, example flag, comparison, disclosure
    setV(blank());
    setCur({});
    setCurrency("MDL");
    fx.restore();
    setStarted(false);
    setPreset("retail");
    setIsExample(false);
    setCompare(false);
    setAdvOpen(false);
  };

  const mdl = (key: Key) => { const x = amountIn({ v: v[key], c: curOf(key) }, "MDL", rate); return x !== null && x > 0 ? x : null; };
  const r = calcEconomics(
    {
      ticket: mdl("ticket"),
      revenue: mdl("revenue"),
      margin: pct(v.margin),
      conversion: pct(v.conversion),
      days: amount(v.days) ?? example.days,
      fixed: fixedKeys.map((key) => mdl(key)),
      capex: mdl("capex"),
    },
    rates,
  );
  const conversion = pct(v.conversion);
  const days = amount(v.days) ?? example.days;

  const handoff = (event: MouseEvent<HTMLButtonElement>) => {
    const revenue = mdl("revenue") !== null ? toDisplay(mdl("revenue") as number) : null;
    const ticket = mdl("ticket") !== null ? toDisplay(mdl("ticket") as number) : null;
    const detail: EconomicsHandoff = {
      business: p.label,
      lines: [
        ...(revenue ? [{ label: t.lines.revenue, value: `${f(revenue)} ${unit(t.units.mdl)}` }] : []),
        ...(ticket ? [{ label: t.lines.ticket, value: `${f(ticket)} ${unit(t.units.mdl)}` }] : []),
        ...(conversion ? [{ label: t.lines.conversion, value: `${conversion} ${t.units.pct}` }] : []),
        ...(r.visitors ? [{ label: t.lines.visitors, value: `${t.approx} ${f(r.visitors)} · ${p.focal(r.visitors)}` }] : []),
        // the rate and its source travel with the figures (the NBM with its date, or a manual scenario)
        ...(currencySwitch && (revenue || ticket) ? [currencyRateLine(locale, fx)] : []),
      ],
    };
    window.dispatchEvent(new CustomEvent("lg:economics", { detail }));
    (event.currentTarget.closest("dialog") as HTMLDialogElement | null)?.close();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => document.getElementById("lg-form")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };

  // a value typed in the other currency stays in it: the hint names the original
  const typedAs = (key: Key) => {
    if (!MONEY.has(key) || curOf(key) === currency || !v[key]) return null;
    const x = Number(v[key]);
    return currencyCopy[locale].typed(`${nf.format(Math.round(x))}\u00a0${curOf(key)}`);
  };
  const field = (key: Key, label: string, unitText: string, hint0?: string) => {
    const hint = [hint0, typedAs(key)].filter(Boolean).join(" · ") || undefined;
    return (
      <div className="lg-calc__field">
        <label className="lg-calc__label" htmlFor={`${uid}-${key}`}>{label}</label>
        <span className="lg-calc__control">
          <NumberInput className="lg-calc__input" id={`${uid}-${key}`} value={MONEY.has(key) ? shown({ v: v[key], c: curOf(key) }, currency, rate) : v[key]} onValueChange={update(key)} locale={locale} format={key === "margin" || key === "conversion" ? percent : key === "days" ? wholeDays : money} describedBy={hint ? `${uid}-${key}-hint` : undefined} />
          <span className="lg-calc__unit" aria-hidden="true">{MONEY.has(key) ? unit(unitText) : unitText}</span>
        </span>
        {hint ? <span className="lg-calc__hint" id={`${uid}-${key}-hint`}>{hint}</span> : null}
      </div>
    );
  };

  return (
    <div className="lg-calc">
      <header className="lg-calc__head">
        <h3 className="lg-calc__title">{t.title}</h3>
        <p className="lg-calc__principle">{t.principle}</p>
      </header>

      <div className="lg-calc__bar">
        <div className="lg-calc__presets" role="group" aria-label={t.presetsLabel}>
          {presets.map((key) => (
            <button key={key} type="button" aria-pressed={preset === key} className={preset === key ? "is-on" : undefined} onClick={() => setPreset(key)}>
              {t.presets[key].label}
            </button>
          ))}
        </div>
        <div className="lg-calc__tools">
          <button type="button" className="lg-calc__link" onClick={loadExample}>{t.example}</button>
          <button type="button" className="lg-calc__link is-quiet" onClick={reset}>{t.clear}</button>
        </div>
      </div>
      {currencySwitch ? <CurrencyBar locale={locale} currency={currency} onCurrency={setCurrency} fx={fx} className="is-lg" /> : null}
      {isExample ? <p className="lg-calc__example">{t.exampleNote.replace("Moscova 20", property)}</p> : null}

      {/* LEVEL 1 — quick check */}
      <div className="lg-calc__fields">
        {field("ticket", t.inputs.ticket, t.units.mdl, p.ticket)}
        {field("revenue", t.inputs.revenue, t.units.mdl)}
        {field("conversion", t.inputs.conversion, t.units.pct, p.conversion)}
        {field("days", t.adv.days, t.units.days)}
      </div>

      <div className={`lg-calc__result${r.visitors ? " is-ready" : ""}`} aria-live="polite">
        <div className="lg-calc__focalblock">
          <p className="lg-calc__focal">
            {r.visitors ? <span className="lg-calc__approx">{t.approx}</span> : null}
            <span className="lg-calc__focalnum">{r.visitors ? f(r.visitors) : "—"}</span>
          </p>
          <p className="lg-calc__focallabel">{p.focal(r.visitors ?? 0)}</p>
        </div>
        <dl className="lg-calc__secondary">
          <div>
            <dt>{t.outputs.perMonth}</dt>
            <dd className="lg-calc__month">{r.perMonth ? f(r.perMonth) : "—"}</dd>
          </div>
          <div>
            <dt>{t.outputs.perDay}</dt>
            <dd className="lg-calc__day">{r.perDay ? `${t.approx} ${f(r.perDay)}` : "—"}</dd>
          </div>
        </dl>
        <p className="lg-calc__days">{r.perMonth ? t.daysNote(days) : t.empty}</p>
      </div>

      {r.perDay ? (
        <div className="lg-calc__sens">
          <p className="lg-calc__senslabel">{t.sensitivity}</p>
          <ol>
            {r.sensitivity.map((item) => (
              <li key={item.rate} className={conversion === item.rate ? "is-on" : undefined}>
                <span className="lg-calc__rate">{item.rate} {t.units.pct}</span>
                <strong>{item.visitors ? `${t.approx} ${f(item.visitors)}` : "—"}</strong>
              </li>
            ))}
          </ol>
          <p className="lg-calc__sensunit">{t.sensitivityUnit}</p>
        </div>
      ) : null}

      {r.visitors ? (
        <div className="lg-calc__conclusion">
          <p className="lg-calc__need">{t.need(r.visitors, f(r.visitors))}</p>
          {!compare ? (
            <button type="button" className="lg-calc__link is-arrow" onClick={() => setCompare(true)} aria-expanded={false}>{t.compare} →</button>
          ) : (
            <div className="lg-calc__location">
              {traffic && (traffic.pedestrians || traffic.vehicles) ? (
                <>
                  <p className="lg-calc__locstatus">{t.status[traffic.status]}{traffic.date ? ` · ${traffic.date}` : ""}</p>
                  <p className="lg-calc__ranges">
                    {traffic.pedestrians ? <span><strong>{traffic.pedestrians}</strong> {t.figures.pedestrians}</span> : null}
                    {traffic.vehicles ? <span><strong>{traffic.vehicles}</strong> {t.figures.vehicles}</span> : null}
                  </p>
                  <p>{t.compareText(f(r.visitors))}</p>
                </>
              ) : (
                <p>{t.compareNone}</p>
              )}
              <a className="pm-link" href={visitHref ?? "#lg-form"} data-intent="viewing"><span>{t.discuss}</span></a>
            </div>
          )}
        </div>
      ) : null}

      {/* the viewing action right after the result — never lost after a long form */}
      <div className="lg-calc__actions">
        <a className="btn" href={visitHref ?? "#lg-form"} data-intent="viewing"><span>{visitLabel ?? t.visit(property)}</span></a>
        {/* production has no form backend (DirectContact): the calculation is not handed to a form there */}
        {isProductionEdition ? null : <button type="button" className="btn btn--ghost" onClick={handoff}><span>{t.handoff}</span></button>}
        {/* Digital Leasing Toolkit (OWNER 2026-11-11 §28): contextual navigation only — the formulas above are unchanged */}
        {precheck ? <a className="pm-link lg-calc__precheck" href="#precheck" data-drawer="precheck" aria-haspopup="dialog"><span>{precheckCopy.action[locale]}</span></a> : null}
      </div>

      {/* LEVEL 2 — advanced economics */}
      <details className="lg-calc__adv" open={advOpen} onToggle={(event) => setAdvOpen(event.currentTarget.open)}>
        <summary>
          <span className="lg-calc__advtitle">{t.advanced} →</span>
          <span className="lg-calc__advlead">{t.advLead}</span>
        </summary>
        <div className="lg-calc__fields is-adv">
          {field("margin", t.inputs.margin, t.units.pct, t.marginHint)}
          {field("rent", t.adv.rent, t.units.mdl, t.rentHint)}
          {field("opex", t.adv.opex, t.units.mdlMonth)}
          {field("payroll", t.adv.payroll, t.units.mdlMonth)}
          {field("utilities", t.adv.utilities, t.units.mdlMonth)}
          {field("marketing", t.adv.marketing, t.units.mdlMonth)}
          {field("other", t.adv.other, t.units.mdlMonth)}
          {field("capex", t.adv.capex, t.units.mdl)}
        </div>
        <div className="lg-calc__advresult" aria-live="polite">
          {r.advanced === "need-margin" ? (
            <p className="lg-calc__advnote">{t.needMargin}</p>
          ) : r.advanced === "need-fixed" ? (
            <p className="lg-calc__advnote">{t.needFixed}</p>
          ) : (
            <dl className="lg-calc__advout">
              <div>
                <dt>{t.advOut.beRevenue}</dt>
                <dd>{r.beRevenue ? f(toDisplay(r.beRevenue)) : "—"}<span>{unit(t.units.mdlMonth)}</span></dd>
              </div>
              <div>
                <dt>{t.advOut.beVisitors}</dt>
                <dd>{r.beVisitors ? `${t.approx} ${f(r.beVisitors)}` : "—"}<span>{t.perDayShort}</span></dd>
              </div>
              <div>
                <dt>{t.advOut.result}</dt>
                <dd className={r.result !== null && r.result < 0 ? "is-negative" : undefined}>{r.result !== null ? `${r.result < 0 ? "−" : ""}${f(Math.abs(toDisplay(r.result)))}` : "—"}<span>{unit(t.units.mdlMonth)}</span></dd>
              </div>
              <div>
                <dt>{t.advOut.payback}</dt>
                {r.paybackBlocked ? (
                  <dd className="is-note">{t.noPayback}</dd>
                ) : (
                  <dd>{r.payback ? (r.payback < 1 ? "< 1" : `${t.approx} ${f(r.payback)}`) : "—"}<span>{t.units.months}</span></dd>
                )}
              </div>
            </dl>
          )}
          {r.advanced === "ready" ? <p className="lg-calc__advscope">{t.paybackScope}</p> : null}
        </div>
      </details>

      <footer className="lg-calc__foot">
        <p className="lg-calc__closing">{t.closing}</p>
        {t.disclaimer.map((line) => (
          <p key={line} className="lg-calc__disclaimer">{line}</p>
        ))}
      </footer>
    </div>
  );
}
