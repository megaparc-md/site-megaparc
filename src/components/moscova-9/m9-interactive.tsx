"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { M9Plan } from "@/components/moscova-9/m9-plan";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { M9FloorGlyph, M9Icon, M9SegmentIcon } from "@/components/moscova-9/m9-icons";
import { NumberInput, numberOf } from "@/components/number-input";
import { StickyCta } from "@/components/leasing-experience/sticky-cta";
import { viewingCta, visitUrl } from "@/components/visit-planner/href";
import { bestSpace, categoryAreas, fitRank, fitView, fitZones, m9Segments, m9Spaces, m9Terms, monthlyCost, priceCategories, segmentByKey, spaceFromHash, spaceHash, spaceRooms, spaceTotals, type PriceCategory, type RoomKind, type Segment, type SegmentKey, type SpaceKey, type ZoneKey } from "@/data/moscova-9-leasing";
import { m9Objections, objectionAnswer, objectionGroups, objectionLimit, type ObjectionKey } from "@/data/moscova-9-objections";
import { numberLocale, type Localized, type SiteLocale } from "@/lib/site-data";
import { track } from "@/lib/track";

/**
 * MOSCOVA 9 · the interactive core — Space Selector, Business Fit, the objection answers and the public calculators share one state:
 * the chosen space (#space-a · #space-b · #entire-floor, kept in the address), the chosen business format (?format=…), the rooms an
 * answer lights up on the plan and the calculator tab an answer opens. No MEGAPARC rate exists here: the calculators take the visitor's
 * own base rent (OWNER R1.1 §9, R1.3, R2 §4 / §6); the income tax is the 12 % withheld by a legal-entity tenant, grossed up.
 */

type CalcTab = "cost" | "turnover" | "forecast" | "efficiency";
type State = {
  mailto: string;
  space: SpaceKey; setSpace: (s: SpaceKey, from: string) => void;
  segment: SegmentKey | null; setSegment: (s: SegmentKey | null, from: string) => void;
  cost: number | null; setCost: (n: number | null) => void;
  highlight: string[] | null; setHighlight: (h: string[] | null) => void;
  calcTab: CalcTab; setCalcTab: (t: CalcTab) => void;
};
const Ctx = createContext<State | null>(null);
const useM9 = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("M9 provider missing");
  return v;
};

/** `mailto` — the OWNER-confirmed address, passed from the server page (the client bundle never imports the demo register). */
export function M9Provider({ children, mailto }: { children: ReactNode; mailto: string }) {
  const [space, setSpaceState] = useState<SpaceKey>("floor");
  const [segment, setSegmentState] = useState<SegmentKey | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<string[] | null>(null);
  const [calcTab, setCalcTab] = useState<CalcTab>("cost");
  const ready = useRef(false);

  useEffect(() => {
    const read = () => {
      const s = spaceFromHash(window.location.hash);
      if (s) setSpaceState(s);
      const f = new URLSearchParams(window.location.search).get("format");
      if (f && segmentByKey(f)) setSegmentState(f as SegmentKey);
    };
    read();
    ready.current = true;
    const onHash = () => { const s = spaceFromHash(window.location.hash); if (s) setSpaceState(s); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const setSpace = useCallback((s: SpaceKey, from: string) => {
    setSpaceState(s);
    track("m9_space_select", { space: s, from });
    if (ready.current) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${spaceHash[s]}`);
  }, []);
  const setSegment = useCallback((s: SegmentKey | null, from: string) => {
    setSegmentState(s);
    if (s) track("m9_fit_select", { segment: s, from });
    if (ready.current) {
      const url = new URL(window.location.href);
      if (s) url.searchParams.set("format", s); else url.searchParams.delete("format");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);
  const value = useMemo(() => ({ mailto, space, setSpace, segment, setSegment, cost, setCost, highlight, setHighlight, calcTab, setCalcTab }), [mailto, space, setSpace, segment, setSegment, cost, highlight, calcTab]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ------------------------------------------------------------------ */
/* helpers                                                              */
/* ------------------------------------------------------------------ */

const fmtArea = (locale: SiteLocale, v: number) => `${new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} m²`;
const fmtNum = (locale: SiteLocale, v: number) => new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
const fmtEur = (locale: SiteLocale, v: number) => `${new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0 }).format(Math.round(v))} €`;
const fmtEur2 = (locale: SiteLocale, v: number) => `${new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} €`;
const fmtPct = (locale: SiteLocale, v: number) => `${new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0 }).format(v * 100)} %`;
const fill = (text: string, map: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? "");
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Bold({ text }: { text: string }) {
  const parts = text.split("**");
  return <>{parts.map((p, i) => (i % 2 ? <strong key={i} className="t-accent">{p}</strong> : p))}</>;
}

export function mailHref(mailto: string, locale: SiteLocale, kind: "viewing" | "offer", space: SpaceKey | null, segment: Segment | null) {
  const m = m9Copy.mail;
  const spaceName = space ? `${m9Spaces[space].label[locale]} — ${m9Spaces[space].product[locale]}` : m.any[locale];
  const segName = segment ? segment.name[locale] : m.any[locale];
  const subject = fill((kind === "viewing" ? m.viewingSubject : m.offerSubject)[locale], { space: m9Spaces[space ?? "floor"].label[locale], segment: segName });
  const body = fill(m.body[locale], { space: spaceName, segment: segName });
  return `${mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function openChat(from: string, meta: Record<string, string>) {
  track("m9_assistant_open", { from, ...meta });
  document.querySelector<HTMLButtonElement>(".mca-launch")?.click();
}

function Tabs<K extends string>({ items, value, onChange, label, className = "" }: { items: { key: K; label: ReactNode }[]; value: K; onChange: (k: K) => void; label: string; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = items.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : null;
    if (next == null) return;
    e.preventDefault();
    onChange(items[next].key);
    refs.current[next]?.focus();
  };
  return (
    <div className={`m9-tabs ${className}`.trim()} role="tablist" aria-label={label}>
      {items.map((it, i) => (
        <button key={it.key} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" aria-selected={value === it.key} tabIndex={value === it.key ? 0 : -1} className={`m9-tab${value === it.key ? " is-on" : ""}`} onClick={() => onChange(it.key)} onKeyDown={(e) => onKey(e, i)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

const KIND_LABEL: Record<RoomKind, Localized> = {
  hall: { ro: "Săli comerciale", ru: "Торговые залы", en: "Sales halls" },
  production: { ro: "Producție", ru: "Производство", en: "Production" },
  unloading: { ro: "Descărcare", ru: "Разгрузка", en: "Unloading" },
  storage: { ro: "Depozitare", ru: "Кладовые", en: "Storerooms" },
  office: { ro: "Birouri și personal", ru: "Офисы и персонал", en: "Offices and staff" },
  corridor: { ro: "Coridoare", ru: "Коридоры", en: "Corridors" },
  stair: { ro: "Scară", ru: "Лестница", en: "Stair" },
  entrance: { ro: "Tamburi", ru: "Тамбуры", en: "Vestibules" },
  security: { ro: "Pază", ru: "Охрана", en: "Security" },
  server: { ro: "Server", ru: "Серверная", en: "Server room" },
};
const KIND_ORDER: RoomKind[] = ["hall", "production", "unloading", "storage", "office", "corridor", "stair", "entrance", "security", "server"];

/* ------------------------------------------------------------------ */
/* 04 + 05 · Space Selector and the plan                                */
/* ------------------------------------------------------------------ */

export function M9SpaceSection({ locale }: { locale: SiteLocale }) {
  const { mailto, space, setSpace, segment, setSegment } = useM9();
  const c = m9Copy.space;
  const totals = spaceTotals(space);
  const sp = m9Spaces[space];
  const seg = segmentByKey(segment);
  const items = (["a", "b", "floor"] as const).map((k) => {
    const t = spaceTotals(k);
    // R4: the configuration card — its name, the area as the main figure (figure and unit set apart), the product, and the floor in one
    // line (the boulevard frontage to scale, the chosen part filled)
    return { key: k, label: (<><span className="m9-tab__k">{m9Spaces[k].label[locale]}</span><span className="m9-tab__v"><b>{fmtNum(locale, t.total)}</b> <small>m²</small></span><span className="m9-tab__s">{m9Spaces[k].product[locale]}</span><M9FloorGlyph a={m9Spaces.a.frontage} b={m9Spaces.b.frontage} on={k} /></>) };
  });
  return (
    <div className="m9-space">
      <span id="space-a" className="m9-anchor" aria-hidden="true" />
      <span id="space-b" className="m9-anchor" aria-hidden="true" />
      <span id="entire-floor" className="m9-anchor" aria-hidden="true" />
      <Tabs items={items} value={space} onChange={(k) => setSpace(k, "tabs")} label={c.tabsLabel[locale]} className="m9-tabs--space" />
      <div className="m9-space__grid" role="tabpanel">
        <M9Plan locale={locale} space={space} segment={null} layers={["blocks", "access"]} id="m9-plan-space" label={m9Copy.plan.title[locale]} />
        <div className="m9-space__facts">
          <p className="m9-space__product">{sp.product[locale]}</p>
          <p className="m9-space__lead">{sp.lead[locale]}</p>
          <dl className="m9-kpis">
            <div><dt>{c.total[locale]}</dt><dd>{fmtArea(locale, totals.total)}</dd></div>
            <div><dt>{c.trading[locale]}</dt><dd>{fmtArea(locale, totals.trading)} <small>{fmtPct(locale, totals.trading / totals.total)} · {c.share[locale]}</small></dd></div>
            <div><dt>{c.support[locale]}</dt><dd>{fmtArea(locale, totals.support)}</dd></div>
            <div><dt>{c.frontage[locale]}</dt><dd>≈&nbsp;{new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 1 }).format(sp.frontage)}&nbsp;m</dd></div>
          </dl>
          {space === "floor" ? <p className="m9-note">{fill(c.verify[locale], { area: fmtArea(locale, totals.verify) })}</p> : null}
          <dl className="m9-rows">
            <div><dt>{c.entrances[locale]}</dt><dd>{sp.entrances.map((e) => <span key={e.ro}>{e[locale]}</span>)}</dd></div>
            <div><dt>{c.delivery[locale]}</dt><dd>{sp.delivery[locale]}</dd></div>
            <div><dt>{c.exits[locale]}</dt><dd>{sp.exits[locale]}</dd></div>
            <div><dt>{c.rate[locale]}</dt><dd>{m9Terms.rates[space] != null ? `${m9Terms.rates[space]} € / m²` : c.onRequest[locale]}</dd></div>
          </dl>
          <details className="m9-roomlist">
            <summary>{c.rooms[locale]}</summary>
            <table>
              <tbody>
                {KIND_ORDER.filter((k) => totals.byKind[k] > 0).map((k) => (
                  <tr key={k}><th scope="row">{KIND_LABEL[k][locale]}</th><td>{fmtArea(locale, totals.byKind[k])}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
          <div className="m9-formats">
            <p className="m9-formats__k">{c.formats[locale]}</p>
            <ul>
              {sp.formats.map((key) => {
                const s = segmentByKey(key);
                if (!s) return null;
                return <li key={key}><button type="button" className={`m9-chip m9-chip--btn m9-chip--ico${segment === key ? " is-on" : ""}`} onClick={() => { setSegment(s.key, "space"); scrollTo("fit"); }}><M9SegmentIcon k={s.key} size={18} /><span>{s.name[locale]}</span></button></li>;
              })}
            </ul>
          </div>
          <p className="m9-note m9-note--method">{c.method[locale]} <span className="m9-flag">{m9Copy.provisional[locale]}</span></p>
          <a className="btn m9-space__cta" href={mailHref(mailto, locale, "offer", space, seg)} onClick={() => track("m9_terms_request", { space, from: "space" })}><M9Icon name="mail" /><span>{fill(c.ask[locale], { space: sp.label[locale] })}</span></a>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 06 / 07 · Business Fit + objection answers                           */
/* ------------------------------------------------------------------ */

/** the plan's colour of each zone (the halls carry the sales colour on the plan) */
const ZONE_SW: Record<ZoneKey, string> = { hall: "is-revenue", revenue: "is-revenue", client: "is-client", operational: "is-operational", storage: "is-storage", office: "is-office", auxiliary: "is-circulation" };

/**
 * OWNER «MOSCOVA 9 · EVERGREEN» §4–§5 (2026-12-04): Business Fit shows the value of the whole configuration — the recommended
 * configuration, the functional zoning of its own rooms, how the space works for the format, the questions and the requirements to
 * confirm with the technical team — only the items of the chosen configuration (fitView), never the planning estimates (customer area,
 * efficiency, back-of-house beyond the need), which stay in the data for the internal analysis. A configuration that suits the format
 * less says so and offers the one that suits it.
 */
export function M9FitSection({ locale }: { locale: SiteLocale }) {
  const { mailto, space, setSpace, segment, setSegment, highlight } = useM9();
  const c = m9Copy.fit;
  const seg = segmentByKey(segment) ?? m9Segments[0];
  const view = fitView(seg, space);
  const zones = fitZones(seg, space);
  const fit = seg.testFit && (seg.testFit === "grocery" || seg.testFit === "clinic" ? space !== "b" : space !== "a") ? seg.testFit : null;
  const better = view.recommended.filter((k) => k !== space && fitRank(seg.fit[k]) > fitRank(seg.fit[space]));
  const limit = view.limit ?? (better.length ? { ro: c.better.ro.replace("{space}", better.map((k) => m9Spaces[k].label.ro).join(" · ")), ru: c.better.ru.replace("{space}", better.map((k) => m9Spaces[k].label.ru).join(" · ")), en: c.better.en.replace("{space}", better.map((k) => m9Spaces[k].label.en).join(" · ")) } : null);
  return (
    <div className="m9-fit">
      <div className="m9-fit__pick" role="radiogroup" aria-label={c.pick[locale]}>
        {m9Segments.map((s) => (
          <button key={s.key} type="button" role="radio" aria-checked={seg.key === s.key} className={`m9-seg${seg.key === s.key ? " is-on" : ""}`} onClick={() => { setSegment(s.key, "fit"); if (s.fit[space] === "limited") setSpace(bestSpace(s), "fit"); }}>
            <M9SegmentIcon k={s.key} className="m9-seg__i" />
            <span className="m9-seg__n">{s.name[locale]}</span>
            <span className="m9-seg__l">{s.line[locale]}</span>
          </button>
        ))}
      </div>
      <div className="m9-fit__body">
        <div className="m9-fit__head">
          <div className="m9-fit__title">
            <h3 className="m9-fit__name">{seg.name[locale]}</h3>
            <p className="m9-fit__rec"><span>{c.recommendedFor[locale]}</span><b>{view.recommended.map((k) => m9Spaces[k].label[locale]).join(" · ")}</b></p>
          </div>
          <ul className="m9-fitbadges" aria-label={c.recommended[locale]}>
            {(["a", "b", "floor"] as const).map((k) => (
              <li key={k}>
                <button type="button" className={`m9-fitbadge is-${seg.fit[k]}${space === k ? " is-on" : ""}`} onClick={() => setSpace(k, "fit")} aria-pressed={space === k}>
                  <span>{m9Spaces[k].label[locale]}</span><b>{c.fitLabel[seg.fit[k]][locale]}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {limit ? (
          <div className="m9-fit__limit" role="note">
            <p className="m9-fit__limit-k">{c.limit[locale]} · {m9Spaces[space].label[locale]}</p>
            <p className="m9-fit__limit-t">{limit[locale]}</p>
            <p className="m9-fit__limit-go">
              {(better.length ? better : view.recommended.filter((k) => k !== space)).map((k) => (
                <button key={k} type="button" className="pm-link m9-linkbtn" onClick={() => setSpace(k, "fit-limit")}><span>{c.switchTo[locale].replace("{space}", m9Spaces[k].label[locale])}</span><M9Icon name="arrow" /></button>
              ))}
            </p>
          </div>
        ) : null}
        <div className="m9-fit__grid" id="fit-plan">
          <M9Plan locale={locale} space={space} segment={seg} layers={["roles", "fit"]} fit={fit} highlight={highlight} id="m9-plan-fit" label={`${m9Copy.plan.title[locale]} · ${seg.name[locale]}`} />
          <div className="m9-fit__text">
            {/* R6: the main commercial argument of this format in this configuration leads */}
            {view.argue.length ? <p className="m9-fit__thesis">{view.argue[0][locale]}</p> : null}
            <h4 className="m9-fit__k">{c.zones[locale]} · {m9Spaces[space].label[locale]}</h4>
            <ul className="m9-zones">
              {zones.map((z) => (
                <li key={z.zone}>
                  <i className={`m9-sw ${ZONE_SW[z.zone]}`} aria-hidden="true" />
                  <span className="m9-zones__n">{c.zone[z.zone][locale]}<small>№ {z.rooms.join(", ")}</small></span>
                  <span className="m9-zones__a">{fmtArea(locale, z.area)}</span>
                </li>
              ))}
            </ul>
            <p className="m9-note">{c.zonesNote[locale]}</p>
            {view.argue.length > 1 ? (
              <>
                <h4 className="m9-fit__k">{c.argue[locale]}</h4>
                <ul className="m9-list">{view.argue.slice(1).map((a) => <li key={a.ro}>{a[locale]}</li>)}</ul>
              </>
            ) : null}
            {view.objections.length ? (
              <>
                <h4 className="m9-fit__k">{c.questions[locale]}</h4>
                <div className="m9-qa">
                  {view.objections.map((o) => (
                    <details key={o.q.ro} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) track("m9_fit_question", { segment: seg.key }); }}>
                      <summary>{o.q[locale]}</summary>
                      <p>{o.a[locale]}</p>
                    </details>
                  ))}
                </div>
              </>
            ) : null}
            {view.needs.length ? (
              <>
                <h4 className="m9-fit__k">{c.needs[locale]}</h4>
                <ul className="m9-list m9-list--quiet">{view.needs.map((a) => <li key={a.ro}>{a[locale]}</li>)}</ul>
              </>
            ) : null}
            <div className="m9-actions">
              <a className="btn" href={mailHref(mailto, locale, "offer", space, seg)} onClick={() => track("m9_terms_request", { space, segment: seg.key, from: "fit" })}><M9Icon name="mail" /><span>{fill(c.discuss[locale], { segment: seg.name[locale] })}</span></a>
              <button type="button" className="pm-link m9-linkbtn" onClick={() => openChat("fit", { space, segment: seg.key })}><M9Icon name="chat" /><span>{m9Copy.final.chat[locale]}</span></button>
            </div>
          </div>
        </div>
        <M9Objections locale={locale} />
      </div>
    </div>
  );
}

/**
 * What matters for your business (OWNER «PREMIUM EDITORIAL & COMMERCIAL REFINEMENT» §4, 04.12.2026) — fourteen topics in four groups,
 * numbered; the answer for the chosen configuration as an editorial block: the topic, the main thesis, the feature with its conditions,
 * the honest limit, and the actions — the conversation, the rooms on the plan above, the calculation. The plan, the chosen block and the
 * calculator stay linked.
 */
const objectionOrder = objectionGroups.flatMap((g) => m9Objections.filter((x) => x.group === g).map((x) => x.key));
function M9Objections({ locale }: { locale: SiteLocale }) {
  const { mailto, space, segment, setHighlight, highlight, setCalcTab } = useM9();
  const c = m9Copy.objections;
  const [key, setKey] = useState<ObjectionKey>("expensive");
  const o = m9Objections.find((x) => x.key === key) ?? m9Objections[0];
  const answer = objectionAnswer(o, space);
  const limit = objectionLimit(o, space);
  const seg = segmentByKey(segment);
  const no = (k: ObjectionKey) => String(objectionOrder.indexOf(k) + 1).padStart(2, "0");
  return (
    <div className="m9-obj" id="objections">
      <div className="m9-obj__head">
        <p className="pm-kicker">{c.kicker[locale]}</p>
        <h3 className="m9-obj__title"><Bold text={c.title[locale]} /></h3>
        <p className="m9-obj__intro">{c.lead[locale]}</p>
      </div>
      <div className="m9-obj__grid">
        <nav className="m9-obj__nav" aria-label={c.kicker[locale]}>
          {objectionGroups.map((g) => (
            <div key={g} className="m9-obj__group">
              <p className="m9-obj__gk">{c.groups[g][locale]}</p>
              <ul>
                {m9Objections.filter((x) => x.group === g).map((x) => (
                  <li key={x.key}>
                    <button type="button" data-key={x.key} aria-pressed={x.key === key} className={`m9-objq${x.key === key ? " is-on" : ""}`} onClick={() => { setKey(x.key); setHighlight(null); track("m9_objection", { key: x.key, space }); if (window.matchMedia("(max-width: 1100px)").matches) window.setTimeout(() => scrollTo("objection-answer"), 60); }}>
                      <span className="m9-objq__no">{no(x.key)}</span>
                      <span className="m9-objq__t">{x.q[locale]}</span>
                      <M9Icon name="arrow" className="m9-objq__go" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <article className="m9-obj__answer" id="objection-answer" aria-live="polite">
          <p className="m9-obj__space"><span>{no(o.key)}</span>{m9Spaces[space].label[locale]} · {m9Spaces[space].product[locale]}</p>
          <h4 className="m9-obj__q">{o.q[locale]}</h4>
          {answer ? (
            <>
              <p className="m9-obj__lead">{answer.lead[locale]}</p>
              <p className="m9-obj__a">{answer.text[locale]}</p>
            </>
          ) : null}
          {limit ? <p className="m9-obj__limit"><b>{c.limit[locale]}</b><span>{limit[locale]}</span></p> : null}
          <div className="m9-obj__actions">
            <a className="btn" href={mailHref(mailto, locale, "offer", space, seg)} onClick={() => track("m9_terms_request", { space, from: `topic-${o.key}` })}><M9Icon name="mail" /><span>{c.cta[locale]}</span></a>
            {o.rooms ? (
              highlight ? (
                <button type="button" className="pm-link m9-linkbtn" onClick={() => setHighlight(null)}><M9Icon name="plan" /><span>{c.clear[locale]}</span></button>
              ) : (
                <button type="button" className="pm-link m9-linkbtn" onClick={() => { setHighlight(o.rooms ?? null); scrollTo("fit-plan"); track("m9_objection_plan", { key: o.key }); }}><M9Icon name="plan" /><span>{c.show[locale]}</span></button>
              )
            ) : null}
            {o.calc ? <button type="button" className="pm-link m9-linkbtn" onClick={() => { setCalcTab(o.calc!); scrollTo("calculators"); track("m9_objection_calc", { key: o.key, calc: o.calc! }); }}><M9Icon name="calc" /><span>{c.calc[locale]}</span></button> : null}
          </div>
        </article>
      </div>
    </div>
  );
}

/** Concept cards and the products scene: select a format / space and scroll. */
export function M9ConceptButton({ locale, segment, space, label }: { locale: SiteLocale; segment: SegmentKey; space: SpaceKey; label: string }) {
  const { setSegment, setSpace } = useM9();
  void locale;
  return (
    <button type="button" className="pm-link m9-linkbtn" onClick={() => { setSegment(segment, "concept"); setSpace(space, "concept"); scrollTo("fit"); }}>
      <M9Icon name="plan" /><span>{label}</span>
    </button>
  );
}
export function M9CompareButton({ label, space, describedBy, light = true }: { label: string; space: SpaceKey; describedBy?: string; light?: boolean }) {
  const { setCalcTab, setSpace } = useM9();
  return (
    <button type="button" className={`pm-link${light ? " pm-link--light" : ""} m9-linkbtn`} aria-describedby={describedBy} onClick={() => { setSpace(space, "products"); setCalcTab("efficiency"); scrollTo("calculators"); }}>
      <span>{label}</span><M9Icon name="arrow" />
    </button>
  );
}
/** R4 · the products scene: a block's plan — selects the space and brings the plan into view. */
export function M9SpaceButton({ label, space, className, describedBy }: { label: string; space: SpaceKey; className: string; describedBy?: string }) {
  const { setSpace } = useM9();
  return (
    <button type="button" className={className} aria-describedby={describedBy} onClick={() => { setSpace(space, "products"); scrollTo("space"); }}>
      <M9Icon name="plan" /><span>{label}</span>
    </button>
  );
}
/** R4 · «who it suits»: a format category opens Business Fit with this format in this space. */
export function M9FormatButton({ segment, space, name, line }: { segment: SegmentKey; space: SpaceKey; name: string; line: string }) {
  const { setSegment, setSpace } = useM9();
  return (
    <button type="button" className="m9-who__item" onClick={() => { setSegment(segment, "products"); setSpace(space, "products"); scrollTo("fit"); }}>
      <span className="m9-who__ico"><M9SegmentIcon k={segment} /></span>
      <span className="m9-who__t"><b>{name}</b><small>{line}</small></span>
      <M9Icon name="arrow" className="m9-who__go" />
    </button>
  );
}
/** R4 · the terms section's own action: the request carries the chosen space and format. */
export function M9TermsAction({ locale }: { locale: SiteLocale }) {
  const { mailto, space, segment } = useM9();
  const seg = segmentByKey(segment);
  return (
    <div className="m9-actions m9-terms__actions">
      <a className="btn" href={mailHref(mailto, locale, "offer", space, seg)} onClick={() => track("m9_terms_request", { space, from: "terms" })}><M9Icon name="mail" /><span>{m9Copy.terms.ask[locale]}</span></a>
      <span className="m9-terms__space">{m9Spaces[space].label[locale]} · {m9Spaces[space].product[locale]}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 18 · Calculators                                                     */
/* ------------------------------------------------------------------ */

function Field({ id, label, hint, value, onChange, locale, group = false, decimals = 2 }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; locale: SiteLocale; group?: boolean; decimals?: number }) {
  return (
    <label className="m9-field" htmlFor={id}>
      <span className="m9-field__l">{label}</span>
      <NumberInput id={id} value={value} onValueChange={onChange} locale={locale} format={{ group, decimals }} className="m9-field__i" describedBy={hint ? `${id}-h` : undefined} />
      {hint ? <span className="m9-field__h" id={`${id}-h`}>{hint}</span> : null}
    </label>
  );
}

const CAT_COPY: Record<PriceCategory, "rateTrading" | "rateStorage" | "rateOperational" | "rateTechnical"> = { trading: "rateTrading", storage: "rateStorage", operational: "rateOperational", technical: "rateTechnical" };

export function M9CalcSection({ locale }: { locale: SiteLocale }) {
  const { space, setSpace, setCost, calcTab: tab, setCalcTab: setTab } = useM9();
  const c = m9Copy.calc;
  const e = m9Copy.ecac;
  const [started, setStarted] = useState(false);
  const total = spaceTotals(space).total;
  // the area follows the chosen space until the visitor types their own (kept per space)
  const [areaEdit, setAreaEdit] = useState<{ space: SpaceKey; value: string } | null>(null);
  const area = areaEdit?.space === space ? areaEdit.value : String(total);
  const setArea = (value: string) => setAreaEdit({ space, value });
  const [rate, setRate] = useState("");
  const [split, setSplit] = useState(false);
  const [catRates, setCatRates] = useState<Record<PriceCategory, string>>({ trading: "", storage: "", operational: "", technical: "" });
  const [util, setUtil] = useState("");
  // OWNER R2 §4: a legal-entity tenant withholds 12 % (art. 90¹ (3)); the visitor may change it for another structure
  const [tax, setTax] = useState(String(Math.round(m9Terms.incomeTax.rate * 1000) / 10));
  const begin = (calc: string) => { if (!started) { setStarted(true); track("m9_calc_start", { calc, space }); } };

  const baseFor = useCallback((s: SpaceKey, areaOverride?: number) => {
    if (split) { const cat = categoryAreas(s); return priceCategories.reduce((sum, k) => sum + (numberOf(catRates[k]) ?? 0) * cat[k], 0); }
    return (numberOf(rate) ?? 0) * (areaOverride ?? spaceTotals(s).total);
  }, [split, catRates, rate]);
  const areaN = numberOf(area) ?? 0;
  const taxRate = numberOf(tax) != null ? (numberOf(tax) as number) / 100 : null;
  const utilN = numberOf(util) ?? 0;
  const base = split ? baseFor(space) : (numberOf(rate) ?? 0) * areaN;
  const cost = monthlyCost({ base, utilities: utilN, taxRate });
  const hasCost = base > 0;
  useEffect(() => { setCost(hasCost ? cost.total : null); }, [hasCost, cost.total, setCost]);
  const effArea = split ? total : areaN;

  // turnover
  const [occ, setOcc] = useState("");
  const [share, setShare] = useState("10");
  const [ticket, setTicket] = useState("");
  const [days, setDays] = useState("30");
  const occN = numberOf(occ) ?? (hasCost ? cost.total : 0);
  const turnoverMonth = (numberOf(share) ?? 0) > 0 ? occN / ((numberOf(share) as number) / 100) : 0;
  const perDay = (numberOf(ticket) ?? 0) > 0 && (numberOf(days) ?? 0) > 0 ? turnoverMonth / (numberOf(ticket) as number) / (numberOf(days) as number) : 0;

  // forecast
  const [idx, setIdx] = useState("");
  const [years, setYears] = useState<3 | 5 | 10>(5);
  const idxN = (numberOf(idx) ?? 0) / 100;
  const rows = Array.from({ length: years }, (_, i) => {
    const monthly = (hasCost ? cost.total : 0) * Math.pow(1 + idxN, i);
    return { year: i + 1, monthly, annual: monthly * 12 };
  });
  let run = 0;
  const cumul = rows.map((r) => (run += r.annual));

  // the configuration comparison (OWNER «EVERGREEN» §4): total area, sales halls per the explication, total cost — never an estimated need
  const [sales, setSales] = useState("");
  const compare = (["a", "b", "floor"] as const).map((s) => {
    const t = spaceTotals(s);
    const cst = monthlyCost({ base: baseFor(s), utilities: total > 0 ? (utilN * t.total) / total : 0, taxRate });
    return { s, t, cost: cst };
  });
  const tradingArea = spaceTotals(space).trading;
  const catLabel = (k: PriceCategory) => { const l = c[CAT_COPY[k]][locale]; const i = l.lastIndexOf(", €"); return i > 0 ? l.slice(0, i) : l; };

  const tabs = (Object.keys(c.tabs) as CalcTab[]).map((k) => ({ key: k, label: c.tabs[k][locale] }));
  const spaces = (["a", "b", "floor"] as const).map((k) => ({ key: k, label: m9Spaces[k].label[locale] }));
  const cat = categoryAreas(space);

  return (
    <div className="m9-calc" onFocusCapture={() => begin(tab)}>
      <Tabs items={tabs} value={tab} onChange={(k) => { setTab(k); track("m9_calc_tab", { calc: k }); }} label={c.kicker[locale]} className="m9-tabs--calc" />
      <div className="m9-calc__space">
        <span>{c.space[locale]}</span>
        <Tabs items={spaces} value={space} onChange={(k) => setSpace(k, "calc")} label={c.space[locale]} className="m9-tabs--mini" />
      </div>
      {tab === "cost" ? (
        <div className="m9-calc__grid" role="tabpanel">
          <div className="m9-calc__in">
            {!split ? (
              <>
                <Field id="m9-area" label={c.area[locale]} value={area} onChange={setArea} locale={locale} />
                <Field id="m9-rate" label={c.rate[locale]} hint={c.rateHint[locale]} value={rate} onChange={setRate} locale={locale} />
              </>
            ) : (
              priceCategories.map((k) => (
                <Field key={k} id={`m9-r-${k}`} label={`${c[CAT_COPY[k]][locale]} · ${fmtArea(locale, cat[k])}`} value={catRates[k]} onChange={(v) => setCatRates((r) => ({ ...r, [k]: v }))} locale={locale} />
              ))
            )}
            <label className="m9-check"><input type="checkbox" checked={split} onChange={(ev) => setSplit(ev.target.checked)} /> <span>{c.split[locale]}</span></label>
            <Field id="m9-util" label={c.utilities[locale]} value={util} onChange={setUtil} locale={locale} group />
            <Field id="m9-tax" label={c.tax[locale]} hint={c.taxHint[locale]} value={tax} onChange={setTax} locale={locale} decimals={1} />
          </div>
          <div className="m9-calc__out" aria-live="polite">
            {hasCost ? (
              <>
                <dl className="m9-sum">
                  <div><dt>{c.out.base[locale]}</dt><dd>{fmtEur(locale, cost.base)}</dd></div>
                  <div><dt>{c.out.tax[locale]}</dt><dd>{fmtEur(locale, cost.tax)}</dd></div>
                  <div className="is-sub"><dt>{c.out.gross[locale]}</dt><dd>{fmtEur(locale, cost.gross)}</dd></div>
                  <div><dt>{c.out.utilities[locale]}</dt><dd>{fmtEur(locale, cost.utilities)}</dd></div>
                  <div><dt>{c.out.engineering[locale]}</dt><dd>{fmtEur(locale, cost.engineering)}</dd></div>
                  <div className="is-total"><dt>{c.out.total[locale]}</dt><dd>{fmtEur(locale, cost.total)}</dd></div>
                </dl>
                <dl className="m9-sum m9-sum--quiet">
                  <div><dt>{c.out.year[locale]}</dt><dd>{fmtEur(locale, cost.total * 12)}</dd></div>
                  <div><dt>{c.out.perM2[locale]}</dt><dd>{effArea > 0 ? fmtEur2(locale, cost.total / effArea) : "—"}</dd></div>
                </dl>
              </>
            ) : <p className="m9-empty">{c.empty[locale]}</p>}
            <p className="m9-note">{c.formula[locale]}</p>
            <p className="m9-note m9-note--method">{c.provisional[locale]}</p>
          </div>
        </div>
      ) : null}
      {tab === "turnover" ? (
        <div className="m9-calc__grid" role="tabpanel">
          <div className="m9-calc__in">
            <Field id="m9-occ" label={c.turnover.cost[locale]} hint={hasCost && !occ ? `${c.turnover.fromCost[locale]}: ${fmtEur(locale, cost.total)}` : undefined} value={occ} onChange={setOcc} locale={locale} group />
            <Field id="m9-share" label={c.turnover.share[locale]} value={share} onChange={setShare} locale={locale} decimals={1} />
            <Field id="m9-ticket" label={c.turnover.ticket[locale]} value={ticket} onChange={setTicket} locale={locale} />
            <Field id="m9-days" label={c.turnover.days[locale]} value={days} onChange={setDays} locale={locale} decimals={0} />
          </div>
          <div className="m9-calc__out" aria-live="polite">
            {occN > 0 && turnoverMonth > 0 ? (
              <dl className="m9-sum">
                <div className="is-total"><dt>{c.turnover.month[locale]}</dt><dd>{fmtEur(locale, turnoverMonth)}</dd></div>
                <div><dt>{c.turnover.year[locale]}</dt><dd>{fmtEur(locale, turnoverMonth * 12)}</dd></div>
                <div><dt>{c.turnover.perDay[locale]}</dt><dd>{perDay > 0 ? new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0 }).format(Math.ceil(perDay)) : "—"}</dd></div>
              </dl>
            ) : <p className="m9-empty">{c.eff.needCost[locale]}</p>}
            <p className="m9-note">{c.turnover.note[locale]}</p>
          </div>
        </div>
      ) : null}
      {tab === "forecast" ? (
        <div className="m9-calc__grid" role="tabpanel">
          <div className="m9-calc__in">
            <Field id="m9-idx" label={c.forecast.index[locale]} value={idx} onChange={setIdx} locale={locale} decimals={1} />
            <div className="m9-years" role="radiogroup" aria-label={c.forecast.year[locale]}>
              {([3, 5, 10] as const).map((y) => <button key={y} type="button" role="radio" aria-checked={years === y} className={`m9-chip m9-chip--btn${years === y ? " is-on" : ""}`} onClick={() => setYears(y)}>{fill(c.forecast.total[locale], { n: String(y) }).replace(/^\S+\s\S+\s/, "")}</button>)}
            </div>
          </div>
          <div className="m9-calc__out" aria-live="polite">
            {hasCost ? (
              <>
                <table className="m9-table">
                  <thead><tr><th scope="col">{c.forecast.year[locale]}</th><th scope="col">{c.forecast.monthly[locale]}</th><th scope="col">{c.forecast.annual[locale]}</th><th scope="col">{c.forecast.cumulative[locale]}</th></tr></thead>
                  <tbody>{rows.map((r, i) => <tr key={r.year}><th scope="row">{r.year}</th><td>{fmtEur(locale, r.monthly)}</td><td>{fmtEur(locale, r.annual)}</td><td>{fmtEur(locale, cumul[i])}</td></tr>)}</tbody>
                </table>
                <p className="m9-sum__line"><span>{fill(c.forecast.total[locale], { n: String(years) })}</span><strong>{fmtEur(locale, cumul[cumul.length - 1])}</strong></p>
              </>
            ) : <p className="m9-empty">{c.eff.needCost[locale]}</p>}
            <p className="m9-note">{c.forecast.note[locale]}</p>
          </div>
        </div>
      ) : null}
      {tab === "efficiency" ? (
        <div role="tabpanel">
          <div className="m9-calc__grid">
            <div className="m9-calc__in">
              <p className="m9-calc__h">{e.composition[locale]} · {m9Spaces[space].label[locale]}</p>
              <dl className="m9-areas">
                {priceCategories.filter((k) => cat[k] > 0).map((k) => (
                  <div key={k} className={k === "trading" ? "is-customer" : undefined}><dt>{catLabel(k)}</dt><dd>{fmtArea(locale, cat[k])}</dd></div>
                ))}
                <div className="is-use"><dt>{e.total[locale]}</dt><dd>{fmtArea(locale, total)}</dd></div>
              </dl>
              <Field id="m9-sales" label={c.eff.sales[locale]} value={sales} onChange={setSales} locale={locale} group />
            </div>
            <div className="m9-calc__out" aria-live="polite">
              <p className="m9-calc__h">{e.title[locale]}</p>
              {hasCost ? (
                <dl className="m9-sum">
                  <div><dt>{c.out.total[locale]}</dt><dd>{fmtEur(locale, cost.total)}</dd></div>
                  <div><dt>{e.perM2[locale]}</dt><dd>{effArea > 0 ? fmtEur2(locale, cost.total / effArea) : "—"}</dd></div>
                  <div className="is-total"><dt>{e.perTrading[locale]}</dt><dd>{tradingArea > 0 ? fmtEur2(locale, cost.total / tradingArea) : "—"}</dd></div>
                  {(numberOf(sales) ?? 0) > 0 ? <div><dt>{c.eff.load[locale]}</dt><dd>{fmtPct(locale, cost.total / (numberOf(sales) as number))}</dd></div> : null}
                </dl>
              ) : <p className="m9-empty">{c.eff.needCost[locale]}</p>}
              <p className="m9-note">{e.formula[locale]}</p>
            </div>
          </div>
          <div className="m9-compare">
            <p className="m9-calc__h">{e.compareTitle[locale]}</p>
            {split || (numberOf(rate) ?? 0) > 0 ? (
              <div className="m9-scroll">
                <table className="m9-table m9-table--compare">
                  <thead><tr><th scope="col">{e.space[locale]}</th><th scope="col">{e.total[locale]}</th><th scope="col">{e.trading[locale]}</th><th scope="col">{c.out.total[locale]}</th><th scope="col">{e.perM2[locale]}</th><th scope="col">{e.perTrading[locale]}</th></tr></thead>
                  <tbody>{compare.map((r) => (
                    <tr key={r.s} className={r.s === space ? "is-on" : undefined}>
                      <th scope="row">{m9Spaces[r.s].label[locale]}</th>
                      <td>{fmtArea(locale, r.t.total)}</td>
                      <td>{fmtArea(locale, r.t.trading)}</td>
                      <td>{fmtEur(locale, r.cost.total)}</td>
                      <td>{fmtEur2(locale, r.cost.total / r.t.total)}</td>
                      <td>{fmtEur2(locale, r.cost.total / r.t.trading)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="m9-empty">{e.needRate[locale]}</p>}
            <p className="m9-note m9-note--method">{c.provisional[locale]}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Final actions that know the chosen space and format. */
/**
 * OWNER «MOSCOVA 9 — ONLINE BOOKING» (04.12.2026): the viewing opens the existing calendar of MEGAPARC (the same planner as Moscova 20)
 * with the configuration the visitor is looking at (?space=floor|a|b — the planner preselects it, the visitor may change it or ask for a
 * consultation); null where the planner is not offered (the edition without the booking server, or the unit not open for viewings) —
 * then the page keeps its own way (the final section and the e-mail).
 */
export function m9VisitHref(locale: SiteLocale, space: SpaceKey): string | null {
  const base = visitUrl(locale, "moscova-9", "site");
  return base ? `${base}&space=${space}` : null;
}

/** a viewing link of the page (the hero): the calendar with the chosen configuration, otherwise the final section */
export function M9VisitLink({ locale, className, fallback, children }: { locale: SiteLocale; className: string; fallback: string; children?: ReactNode }) {
  const { space } = useM9();
  const href = m9VisitHref(locale, space);
  return (
    <a className={className} href={href ?? "#final"} data-visit-planner={href ? "" : undefined} data-intent="viewing" onClick={href ? () => track("m9_viewing_request", { space, segment: "none" }) : undefined}>
      <span>{viewingCta(locale, "moscova-9", fallback)}</span>{children}
    </a>
  );
}

/** the sticky action of the page with the same address */
export function M9StickyVisit({ locale, name, meta, fallback }: { locale: SiteLocale; name: string; meta: string; fallback: string }) {
  const { space } = useM9();
  return <StickyCta name={name} meta={meta} label={viewingCta(locale, "moscova-9", fallback)} href={m9VisitHref(locale, space) ?? "#final"} />;
}

export function M9FinalActions({ locale, pageUrl }: { locale: SiteLocale; pageUrl: string }) {
  const { mailto, space, segment } = useM9();
  const c = m9Copy.final;
  const seg = segmentByKey(segment);
  const planner = m9VisitHref(locale, space);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    track("m9_share", { space });
    const url = `${pageUrl}#${spaceHash[space]}`;
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: "Moscova 9 · MEGAPARC", url }); return; } catch { /* closed */ }
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2400); } catch { /* blocked */ }
  };
  return (
    <div className="m9-final__actions">
      <div className="m9-final__primary">
        {planner ? (
          <a className="btn" href={planner} data-visit-planner="" data-intent="viewing" onClick={() => track("m9_viewing_request", { space, segment: seg?.key ?? "none" })}><M9Icon name="calendar" /><span>{viewingCta(locale, "moscova-9", c.viewing[locale])}</span></a>
        ) : (
          <a className="btn" href={mailHref(mailto, locale, "viewing", space, seg)} onClick={() => track("m9_viewing_request", { space, segment: seg?.key ?? "none" })}><M9Icon name="mail" /><span>{c.viewing[locale]}</span></a>
        )}
        <a className="btn btn--ghost" href={mailHref(mailto, locale, "offer", space, seg)} onClick={() => track("m9_terms_request", { space, from: "final" })}><M9Icon name="mail" /><span>{c.offer[locale]}</span></a>
      </div>
      <div className="m9-final__secondary">
        <button type="button" className="pm-link m9-linkbtn" onClick={() => openChat("final", { space, segment: seg?.key ?? "none" })}><M9Icon name="chat" /><span>{c.chat[locale]}</span></button>
        <button type="button" className="pm-link m9-linkbtn" onClick={share} aria-live="polite"><M9Icon name={copied ? "check" : "share"} /><span>{copied ? c.copied[locale] : c.share[locale]}</span></button>
      </div>
      <p className="m9-final__space"><b>{m9Copy.calc.space[locale]}:</b> {m9Spaces[space].label[locale]} · {m9Spaces[space].product[locale]}{seg ? ` · ${seg.name[locale]}` : ""}</p>
    </div>
  );
}

/** rooms helper for the server page (room matrix rows of a space) */
export const roomsOf = (space: SpaceKey) => spaceRooms(space).rooms;
