"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { CampaignCard, FinancialCard, KpiCard, useKitNumbers, type DataStatusView, type KitFigure, type PlanFactView } from "@/components/commercial-desk/cards-v2";
import { BarList, CompareBars, FunnelChart, type BarRow, type CompareRow, type FunnelStage } from "@/components/commercial-desk/charts";
import { DrillList, DrillPanel, linkHref, linkTo, type DrillItem } from "@/components/commercial-desk/drill";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { clientTitle, propertyLabel, propertyName, useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { funnelOf, type Budget, type Campaign, type ChannelRow, type Currency, type Deal, type DealFigure, type Entry, type Figure, type Finance, type Funnel, type MktState, type Money } from "@/components/commercial-desk/marketing-data";
import { marketingDemo } from "@/components/commercial-desk/marketing-demo";
import { useMktText, type MktAttrChannel, type MktCampaignStatus, type MktChannel, type MktLedgerKind, type MktMeasure, type MktMode, type MktTab, type MktText } from "@/components/commercial-desk/marketing-text";
import { Chip, Empty, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { useQueryParam, useQueryValue, type DeskLink } from "@/components/commercial-desk/nav-state";
import { deskRequest, serverMode, type DeskAnswer } from "@/components/visit-planner/remote";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { ACQUISITION_LABEL } from "@/lib/visits/sources";
import { setAddress } from "@/components/visit-planner/use-store";

/** the tabs of the section — the tab lives in the address (?tab=budgets#marketing, Desk v2 · V2-1); a hidden tab falls back to the overview */
const MKT_TABS: readonly MktTab[] = ["overview", "campaigns", "funnel", "budgets", "ledger", "results", "journal"];
/** the filters of the tabs (and the open panel): cleared when the tab changes, so a filter never travels to a tab that does not know it */
const FILTERS: Record<string, null> = { kind: null, channel: null, campaign: null, budget: null, currency: null, status: null, object: null, drill: null };

/**
 * COMMERCIAL DESK — «Маркетинг и финансы» (OWNER directive 09.12.2026 «MARKETING MANAGEMENT + FINANCIAL CONTROL», the OWNER's answers
 * O1–O7; R2 10.12.2026: informative cards and the drill-down standard). One registry of every advertising channel with its REAL mode, the
 * campaigns tied to the properties, the attribution of the period's enquiries with their funnel and, only for the roles with fin.read, the
 * money: the plan-fact of the approved budgets ONE CURRENCY A CARD, the spend, the open commitments, the top-ups, the append-only ledger and
 * the results of won deals. Everything is decided by the server (server/assistant/src/visits/marketing.ts) — the cabinet only shows its
 * answer and offers the actions its «can» allows; the server checks the same rights on every request.
 *
 * R2 (OWNER via RM, 10.12.2026) — the kit of d5 only (cards-v2 · charts · drill · kit-v2): every card is clickable as a whole; the quick look
 * is a side panel addressed in the query (`drill=…`: «Назад» of the browser closes it), the full work is the tab with its filters in the
 * address (linkTo, with «Назад: …»). The map: a spend / commitments / top-ups card → its operations; a budget → its operations (the
 * server's entryIds — the Desk never repeats the server's rule); a campaign → its results, budgets and operations; a channel → its money,
 * campaigns and enquiries. MDL and EUR are never added on a card or a chart: one card and one chart a currency.
 *
 * Rules kept on screen: a figure the server does not know is said in words with its reason, never 0; an ad view is never a viewing of the
 * premises; a balance is not permission to spend; an approved budget permits no paid operation; nothing here pays, renews or calls a
 * platform. The demonstration (no server) reads marketing-demo.ts — the same shape, marked as test data, nothing can be written; the
 * production edition stubs it out.
 */
const CHANNELS: MktChannel[] = ["999", "linkedin", "google_ads", "facebook", "instagram", "site", "organic", "email", "outdoor", "other"];
/** the values of a client's source: the channels and «direct» / «unknown» (an employee's own choice — no campaign, no spend) */
const ATTR_CHANNELS: MktAttrChannel[] = [...CHANNELS, "direct", "unknown"];
const STATUSES: MktCampaignStatus[] = ["draft", "planned", "active", "paused", "finished", "cancelled"];
const KINDS: Exclude<MktLedgerKind, "reversal">[] = ["spend", "topup", "commitment", "release", "refund", "balance"];
/** the movements of money that need the OWNER's decision above zero (r4) — an approved budget never stands in for it */
const GO_KINDS: ReadonlySet<MktLedgerKind> = new Set(["spend", "topup", "commitment"]);
const MEASURES: MktMeasure[] = ["contract_rent_12m", "forecast_margin", "actual_revenue", "actual_margin"];
const FUNNEL: (keyof Funnel)[] = ["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won", "lost"];
type CostKey = keyof Finance["totals"]["costs"];
type ResultKey = Exclude<keyof Finance["totals"]["results"], "deals">;
const COSTS: CostKey[] = ["perEnquiry", "perQualified", "perViewingScheduled", "perViewingHeld", "perNegotiation", "cac"];
const RESULTS: ResultKey[] = ["contractRent12m", "forecastMargin", "actualRevenue", "actualMargin", "marketingCosts", "resultAfterMarketing", "marketingCostRatio", "cac", "romiForecast", "romiActual", "paybackMonths"];
const RATIOS: ReadonlySet<ResultKey> = new Set(["marketingCostRatio", "romiForecast", "romiActual"]);
const OBJECTS = ["brand", ...Object.keys(propertyLabel)];
const CURRENCIES: readonly Currency[] = ["MDL", "EUR"];
/**
 * the groups of the ledger as the server counts them (marketing.ts addRow): the spend is net of the refunds, the open commitments net of
 * the releases, and a reversal takes its row back — a card's operations and the ledger's filter read the same group
 */
const MONEY_GROUPS = { spend: ["spend", "refund"], commitment: ["commitment", "release"], topup: ["topup"], balance: ["balance"] } as const satisfies Record<string, readonly Exclude<MktLedgerKind, "reversal">[]>;
type MoneyGroup = keyof typeof MONEY_GROUPS;
const GROUPS = Object.keys(MONEY_GROUPS) as MoneyGroup[];
const MODE_TONE: Record<MktMode, [Tone, IconName]> = { api: ["success", "checkCircle"], api_error: ["attention", "alert"], unverified: ["pending", "hourglass"], manual: ["info", "note"], off: ["neutral", "ban"] };
const BUDGET_TONE: Record<Budget["status"], [Tone, IconName]> = { proposed: ["pending", "hourglass"], approved: ["success", "checkCircle"], revoked: ["neutral", "xCircle"] };
const CAMPAIGN_TONE: Record<MktCampaignStatus, [Tone, IconName]> = {
  draft: ["pending", "note"], planned: ["info", "calendar"], active: ["success", "checkCircle"], paused: ["pending", "hourglass"], finished: ["done", "check"], cancelled: ["neutral", "xCircle"],
};
const CHANNEL_ICON: Record<MktAttrChannel, IconName> = {
  "999": "classified", linkedin: "briefcase", google_ads: "search", facebook: "users", instagram: "image", site: "globe", organic: "search", email: "mail", outdoor: "map", other: "megaphone",
  direct: "phone", unknown: "dot",
};
const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

/** the number formats of the section: the kit's money and counts (one format with the cards), the percentages, the NBM rate */
function useNumbers(fmt: Fmt) {
  const kit = useKitNumbers();
  return useMemo(() => {
    const percent = new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 2 });
    const rate = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    const tenth = new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 1 });
    return {
      ...kit,
      percent: (value: number) => percent.format(value),
      rate: (e4: number) => rate.format(e4 / 10000),
      tenth: (value: number) => tenth.format(value),
    };
  }, [fmt.intl, kit]);
}
type Numbers = ReturnType<typeof useNumbers>;

type Range = { from: string; to: string };
type Open =
  | { kind: "campaign"; campaign: Campaign | null } | { kind: "archive"; campaign: Campaign } | { kind: "attribution" }
  | { kind: "budget" } | { kind: "approve"; budget: Budget } | { kind: "revoke"; budget: Budget }
  | { kind: "ledger" } | { kind: "reverse"; entry: Entry } | { kind: "figure"; deal: Deal | null };

export function Marketing({ ctx }: { ctx: Ctx }) {
  const x = useMktText();
  const fmt = useFmt();
  const n = useNumbers(fmt);
  const [remote, setRemote] = useState<MktState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [applied, setApplied] = useState<Range | null>(null);
  const [draft, setDraft] = useState<Range | null>(null);
  const [tab] = useQueryParam<MktTab>("tab", MKT_TABS, "overview");
  const drill = useQueryValue("drill");
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // the demonstration's answer (OWNER preview without a server): counted again when the cabinet's clock moves; null in the production edition
  const demo = useMemo(() => (serverMode ? null : marketingDemo(ctx.now)), [ctx.now]);
  const data = serverMode ? remote : demo;

  // the state is set only by the answer (.then — never synchronously in the effect; react-hooks/set-state-in-effect reads an async body as such)
  const load = useCallback(() => {
    if (!serverMode) return Promise.resolve();
    const query = applied ? `?from=${applied.from}&to=${applied.to}` : "";
    return deskRequest<MktState>("GET", `/v1/desk/marketing${query}`, undefined, x.stepUp).then((answer) => {
      if ("data" in answer) { setRemote(answer.data); setProblem(null); setDraft((current) => current ?? { from: answer.data.period.from, to: answer.data.period.to }); }
      else if (!answer.waiting) setProblem(answer.error);
    });
  }, [applied, x.stepUp]);
  useEffect(() => { void load(); }, [load]);

  const finish = useCallback((answer: DeskAnswer<unknown>, ok: string) => {
    setBusy(false);
    if ("data" in answer) { setOpen(null); setFormError(null); setNotice(ok); void load(); return; }
    if (answer.waiting) return; // the step-up dialog asks for the code; its answer comes back here
    if (answer.error === "state") void load();
    setFormError(answer.error);
  }, [load]);
  const write = useCallback((method: "POST" | "PATCH", path: string, body: unknown, ok: string) => {
    if (!serverMode) return; // the demonstration writes nothing (its «can» offers no action either)
    setBusy(true); setFormError(null); setNotice(null);
    void deskRequest<unknown>(method, path, body, x.stepUp, (again) => finish(again, ok)).then((answer) => finish(answer, ok));
  }, [finish, x.stepUp]);
  const close = useCallback(() => { setOpen(null); setFormError(null); }, []);
  // the side panel lives in the address: a step of the history to open (so «Назад» closes it), corrected in place to close
  const show = useCallback((id: string) => setAddress({ query: { drill: id }, push: true }), []);
  const hide = useCallback(() => setAddress({ query: { drill: null } }), []);
  // an editor opened from a panel replaces it: never two drawers over the page
  const act = useCallback((next: Open) => { setAddress({ query: { drill: null } }); setOpen(next); }, []);

  if (!data) {
    if (!serverMode) return <><PageHead title={x.title} lead={x.leadNoFinance} /><Empty text={x.demoOnly} icon="lock" /></>;
    return (
      <>
        <PageHead title={x.title} lead={x.leadNoFinance} />
        {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{x.error(problem)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void load()}>{x.retry}</button></p>
          : <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{x.loading}</p>}
      </>
    );
  }

  const finance = data.can.finance ? data.finance ?? null : null;
  const tabs: MktTab[] = ["overview", "campaigns", "funnel", ...(finance ? (["budgets", "ledger", "results"] as MktTab[]) : []), "journal"];
  const current = tabs.includes(tab) ? tab : "overview";
  const campaignName = (id: string | null) => (id ? data.campaigns.find((c) => c.id === id)?.name ?? "—" : null);
  const objectName = (object: string | null) => (object === null ? x.attribution.noObject : object === "brand" ? x.objects.brand : propertyName(object));
  const fail = (code: string) => x.fail[code] ?? x.error(code);
  const goTab = (next: MktTab) => setAddress({ query: { ...FILTERS, tab: next === "overview" ? null : next } });
  const view: View = { x, fmt, n, ctx, data, finance, campaignName, objectName, setOpen: act, show, here: `${x.title} · ${x.tabs[current]}` };

  return (
    <>
      <PageHead title={x.title} lead={finance ? x.lead : x.leadNoFinance}>
        {serverMode ? (
          <form className="cd-mkt__period" onSubmit={(event) => { event.preventDefault(); if (draft) setApplied({ ...draft }); }}>
            <label className="cd-field"><span className="cd-field__label">{x.period.from}</span><input type="date" value={draft?.from ?? ""} max={draft?.to} required onChange={(event) => setDraft((d) => ({ from: event.target.value, to: d?.to ?? data.period.to }))} /></label>
            <label className="cd-field"><span className="cd-field__label">{x.period.to}</span><input type="date" value={draft?.to ?? ""} min={draft?.from} required onChange={(event) => setDraft((d) => ({ from: d?.from ?? data.period.from, to: event.target.value }))} /></label>
            <button type="submit" className="cd-btn is-sm">{x.period.apply}</button>
            <button type="button" className="cd-iconbtn" onClick={() => void load()} aria-label={x.refresh} title={x.refresh}><Icon name="clock" size={18} /></button>
          </form>
        ) : null}
      </PageHead>
      {data.demo ? <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={16} /><span><b>{x.r2.demo}.</b> {x.r2.demoNote}</span></p> : null}
      {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{x.error(problem)}</span></p> : null}
      {notice ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{notice}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setNotice(null)}>×</button></p> : null}
      <nav className="cd-tabs cd-tabs--scroll" aria-label={x.tabsLabel}>
        {tabs.map((key) => <button key={key} type="button" aria-current={current === key ? "page" : undefined} className={current === key ? "is-current" : undefined} onClick={() => goTab(key)}>{x.tabs[key]}</button>)}
      </nav>
      <p className="cd-muted">{fmt.dayNumeric(data.period.from)} — {fmt.dayNumeric(data.period.to)} · {x.period.days(data.period.days)}</p>

      {current === "overview" ? <Overview v={view} />
        : current === "campaigns" ? <Campaigns v={view} />
        : current === "funnel" ? <FunnelTab v={view} />
        : current === "budgets" && finance ? <Budgets v={view} finance={finance} />
        : current === "ledger" && finance ? <Ledger v={view} finance={finance} />
        : current === "results" && finance ? <ResultsTab v={view} finance={finance} />
        : <Journal v={view} />}

      {drill ? <Drill v={view} id={drill} onClose={hide} /> : null}

      {open?.kind === "campaign" ? <CampaignDrawer v={view} campaign={open.campaign} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => (open.campaign ? write("PATCH", `/v1/desk/mkt-campaigns/${open.campaign.id}`, { ...body, version: open.campaign.version }, x.campaigns.saved) : write("POST", "/v1/desk/mkt-campaigns", body, x.campaigns.created))} /> : null}
      {open?.kind === "archive" ? <Confirm title={x.campaigns.archive} text={x.campaigns.archiveAsk(open.campaign.name)} x={x} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onConfirm={() => write("POST", `/v1/desk/mkt-campaigns/${open.campaign.id}/archive`, { version: open.campaign.version }, x.campaigns.archivedDone)} /> : null}
      {open?.kind === "attribution" ? <AttributionDrawer v={view} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => write("POST", "/v1/desk/mkt-attribution", body, x.attribution.saved)} /> : null}
      {open?.kind === "budget" ? <BudgetDrawer v={view} busy={busy} error={formError ? fail(formError) : null} onClose={close} onSubmit={(body) => write("POST", "/v1/desk/mkt-budgets", body, x.budgets.proposed)} /> : null}
      {open?.kind === "approve" ? <ApproveDrawer v={view} budget={open.budget} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => write("POST", `/v1/desk/mkt-budgets/${open.budget.id}/approve`, body, x.budgets.approvedDone)} /> : null}
      {open?.kind === "revoke" ? <RevokeDrawer v={view} budget={open.budget} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => write("POST", `/v1/desk/mkt-budgets/${open.budget.id}/revoke`, body, x.budgets.revokedDone)} /> : null}
      {open?.kind === "ledger" ? <LedgerDrawer v={view} busy={busy} error={formError ? fail(formError) : null} onClose={close} onSubmit={(body) => write("POST", "/v1/desk/mkt-ledger", body, x.ledger.recorded)} /> : null}
      {open?.kind === "reverse" ? <ReverseDrawer v={view} entry={open.entry} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => write("POST", `/v1/desk/mkt-ledger/${open.entry.id}/reverse`, body, x.ledger.reversedDone)} /> : null}
      {open?.kind === "figure" && finance ? <FigureDrawer v={view} deals={finance.deals} preset={open.deal} busy={busy} error={formError ? fail(formError) : null} onClose={close}
        onSubmit={(body) => write("POST", "/v1/desk/mkt-deals", body, x.results.saved)} /> : null}
    </>
  );
}

type View = {
  x: MktText; fmt: Fmt; n: Numbers; ctx: Ctx; data: MktState; finance: Finance | null;
  campaignName: (id: string | null) => string | null; objectName: (object: string | null) => string; setOpen: (open: Open) => void;
  /** open a side panel (drill=<id>): money:<group>:<currency> · budget:<id> · campaign:<id> · channel:<id> · planfact:<currency> */
  show: (id: string) => void;
  /** the name of this view for «Назад: …» after a full link */
  here: string;
};

/* ---------------- figures and money ---------------- */
/** the data status of a server figure: its own dataStatus (R2), otherwise read from the value — a null is «no data» with the server's reason */
function statusOf(f: Figure | null | undefined): DataStatusView {
  if (f?.dataStatus) return f.dataStatus;
  if (f && f.value !== null) return { status: f.value === 0 ? "zero" : "confirmed", reason: null, asOf: null };
  return { status: "no_data", reason: f?.reason ?? null, asOf: null };
}
/** a figure the server computed: money or a ratio, null while the server does not know it (the card says the reason in words) */
const figureValue = (n: Numbers, f: Figure | null | undefined, ratio = false): string | null => (!f || f.value === null ? null : ratio ? n.percent(f.value) : n.money(f.value, f.currency ?? "MDL"));
const figureNote = (x: MktText, f: Figure, extra?: string) => {
  const why = f.value === null ? (f.reason === "insufficient_data" && f.of ? x.insufficient(f.have ?? 0, f.of) : f.reason ? x.reason[f.reason] ?? f.reason : "") : f.basis === "nbm" ? x.basisNbm : "";
  return [extra, why].filter(Boolean).join(" · ") || undefined;
};
/** a figure in a table cell: the value and its note, or the reason in words — never «0» or a bare dash for a figure the server does not know */
function FigureCell({ v, f, ratio = false }: { v: View; f: Figure | null | undefined; ratio?: boolean }) {
  const none = useKitR2Text().chart.noValue;
  const value = figureValue(v.n, f, ratio);
  const note = f ? figureNote(v.x, f) : undefined;
  return (
    <span className="cd-mkt__lines">
      {value !== null ? <span className="cd-mkt__num">{value}</span> : null}
      {note ? <span className="cd-mkt__sub">{note}</span> : value === null ? <span className="cd-mkt__sub">{none}</span> : null}
    </span>
  );
}
/** one currency of a money view (null: the server has no row of that currency) */
const amountOf = (money: Money, currency: Currency): number | null => money?.byCurrency.find((row) => row.currency === currency)?.amountMinor ?? null;
function MoneyCell({ v, money }: { v: View; money: Money }) {
  if (!money) return <span className="cd-mkt__sub">{v.x.reason.no_spend}</span>;
  return (
    <span className="cd-mkt__lines">
      {money.byCurrency.map((item) => <span key={item.currency} className="cd-mkt__num">{v.n.money(item.amountMinor, item.currency)}</span>)}
      {money.byCurrency.length > 1 ? <span className="cd-mkt__sub">{money.consolidatedMdl !== null ? v.x.ledger.consolidated(v.n.money(money.consolidatedMdl, "MDL")) : v.x.ledger.missingRate(money.missingRate)}</span> : null}
    </span>
  );
}
function Band({ icon = "note", tone, children }: { icon?: IconName; tone?: "warn"; children: ReactNode }) {
  return <p className={`cd-band${tone ? ` cd-band--${tone}` : " cd-band--quiet"}`}><Icon name={icon} size={16} /><span>{children}</span></p>;
}
/**
 * the plan-fact of a budget: the server's (R2); from an older server an approved budget is read from its own fields, without the
 * percentages and the deviation the kit never computes; a proposal or a revoked budget has no plan
 */
function planFactOf(b: Budget): PlanFactView | null {
  if (b.planFact !== undefined) return b.planFact;
  if (b.status !== "approved") return null;
  return {
    plan: b.amountMinor, fact: b.spent, committed: b.committed, executed: null, executionPct: null, forecast: b.forecast, deviation: null, deviationPct: null, remainder: b.remainder,
    dataStatus: b.spent === null ? { status: "no_data", reason: b.otherCurrency ? "other_currency" : "no_spend", asOf: null } : { status: b.spent === 0 ? "zero" : "confirmed", reason: null, asOf: null },
  };
}
/** the open-section link of a quick look: an <a> (a click with a modifier opens a new tab), the click itself goes through linkTo with «Назад» */
function FullLink({ link, section, from }: { link: DeskLink; section: string; from: string }) {
  const w = useKitR2Text().drill;
  return (
    <a className="cd-btn is-secondary" href={linkHref(link)}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        linkTo(link, { from });
      }}>
      <span>{w.openSection(section)}</span><Icon name="arrowRight" size={16} />
    </a>
  );
}
const marketingLink = (filters: Record<string, string>): DeskLink => ({ section: "marketing", filters });

/* ---------------- the ledger as the server counts it ---------------- */
/** the kind an entry counts as: a reversal counts as the kind it takes back */
const countedKind = (e: Entry, byId: ReadonlyMap<string, Entry>): MktLedgerKind => (e.kind === "reversal" ? byId.get(e.reversesId ?? "")?.kind ?? "reversal" : e.kind);
const inGroup = (e: Entry, group: MoneyGroup, byId: ReadonlyMap<string, Entry>) => (MONEY_GROUPS[group] as readonly MktLedgerKind[]).includes(countedKind(e, byId));
const groupLabel = (x: MktText, group: MoneyGroup) => MONEY_GROUPS[group].map((kind) => x.ledger.kind[kind]).join(" · ");
/** one operation as a row of a side panel: what, on which channel, when, for which campaign, who recorded it and on whose decision */
function entryItem(v: View, e: Entry, byId: ReadonlyMap<string, Entry>): DrillItem {
  const { x, fmt, n } = v;
  const reversed = e.kind === "reversal" ? byId.get(e.reversesId ?? "") : undefined;
  return {
    id: e.id,
    title: `${x.ledger.kind[e.kind]} · ${x.channel[e.channel] ?? e.channel}`,
    meta: [
      fmt.dayNumeric(e.occurredOn), v.campaignName(e.campaignId), reversed ? x.ledger.reverses(fmt.dayNumeric(reversed.occurredOn)) : null, e.reversedBy ? x.ledger.reversed : null,
      e.goOn ? x.ledger.goLine(fmt.dayNumeric(e.goOn), e.goBasis ?? "") : null, e.byName ? `${x.ledger.by}: ${fmt.person(e.byName)}` : null, e.note,
    ].filter(Boolean).join(" · "),
    amount: n.money(e.kind === "reversal" ? -e.amountMinor : e.amountMinor, e.currency),
  };
}
const ledgerIndex = (finance: Finance): ReadonlyMap<string, Entry> => new Map(finance.ledger.map((e) => [e.id, e]));

/* ---------------- overview ---------------- */
function Overview({ v }: { v: View }) {
  const { x, n, data, finance } = v;
  const all = funnelOf(data.attribution.byChannel);
  const stages: FunnelStage[] = (["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won"] as (keyof Funnel)[]).map((key) => ({ id: key, label: x.funnel[key], value: all[key] }));
  return (
    <div className="cd-stack">
      <div className="cd-mkt__bands">
        <Band icon="shield">{x.fixed}</Band>
        {finance ? <Band icon="note">{x.moneyApart}</Band> : null}
      </div>
      {finance ? <MoneyOverview v={v} finance={finance} /> : null}
      <FunnelChart title={x.funnelTitle} subtitle={x.r2.lost(n.number(all.lost))} stages={stages} format={(value) => n.number(value)} status={data.attribution.dataStatus}
        onOpen={() => linkTo(marketingLink({ tab: "funnel" }), { from: v.here })} />
      {!finance ? <OwnPanel v={v} /> : null}
      <ChannelsTable v={v} />
    </div>
  );
}

/** the money of the period: the plan-fact one currency a card, the budgets on one money scale a currency, the spend, the commitments, the top-ups, the efficiency */
function MoneyOverview({ v, finance }: { v: View; finance: Finance }) {
  const { x, n, show } = v;
  const planFact = finance.planFactByCurrency ?? [];
  const approved = finance.budgets.filter((b) => b.status === "approved");
  const currencies = CURRENCIES.filter((cur) => [finance.totals.spend, finance.totals.commitmentsOpen, finance.totals.topups].some((money) => amountOf(money, cur) !== null));
  const efficiency: { key: CostKey | "romiActual"; icon: IconName; f: Figure; ratio?: boolean }[] = [
    { key: "perEnquiry", icon: "requests", f: finance.totals.costs.perEnquiry },
    { key: "perViewingHeld", icon: "calendar", f: finance.totals.costs.perViewingHeld },
    { key: "cac", icon: "deals", f: finance.totals.costs.cac },
    { key: "romiActual", icon: "chart", f: finance.totals.results.romiActual, ratio: true },
  ];
  return (
    <>
      <Panel title={x.r2.budgets}>
        <p className="cd-muted cd-muted--top">{x.r2.budgetsNote}</p>
        {planFact.length ? (
          <div className="cd-kgrid cd-kgrid--cards">
            {planFact.map((row) => <FinancialCard key={row.currency} title={x.r2.pfTitle(row.currency)} subtitle={x.r2.pfSub(row.budgets, row.known)} currency={row.currency} planFact={row} onOpen={() => show(`planfact:${row.currency}`)} />)}
          </div>
        ) : <EmptyState icon="wallet" title={x.r2.pfNone} action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => linkTo(marketingLink({ tab: "budgets" }), { from: v.here })}>{x.tabs.budgets}</button>} />}
      </Panel>
      {CURRENCIES.map((cur) => {
        const rows: CompareRow[] = approved.filter((b) => b.currency === cur).map((b) => {
          const pf = planFactOf(b);
          return { id: b.id, label: b.name, sublabel: budgetScope(v, b), plan: pf?.plan ?? b.amountMinor, fact: pf?.fact ?? null, committed: pf?.committed ?? null, status: pf?.dataStatus ?? null };
        });
        return rows.length ? <CompareBars key={cur} title={x.r2.compare(cur)} subtitle={x.r2.compareNote} currency={cur} rows={rows} onOpen={(row) => show(`budget:${row.id}`)} /> : null;
      })}
      <Panel title={x.r2.money}>
        <div className="cd-kgrid">
          {currencies.length ? currencies.flatMap((cur) => {
            const spend = amountOf(finance.totals.spend, cur);
            const committed = amountOf(finance.totals.commitmentsOpen, cur);
            const topups = amountOf(finance.totals.topups, cur);
            return [
              <KpiCard key={`s-${cur}`} icon="chart" label={x.r2.spendCur(cur)} value={spend === null ? null : n.money(spend, cur)} raw={spend} status={spend === null ? { status: "no_data", reason: "no_spend", asOf: null } : finance.totals.dataStatus ?? undefined} note={x.r2.spendNote} onOpen={() => show(`money:spend:${cur}`)} />,
              <KpiCard key={`c-${cur}`} icon="hourglass" label={x.r2.commitCur(cur)} value={committed === null ? null : n.money(committed, cur)} raw={committed} onOpen={() => show(`money:commitment:${cur}`)} />,
              <KpiCard key={`t-${cur}`} icon="plus" label={x.r2.topupCur(cur)} value={topups === null ? null : n.money(topups, cur)} raw={topups} note={x.ledger.kindHint.topup} onOpen={() => show(`money:topup:${cur}`)} />,
            ];
          }) : <KpiCard icon="chart" label={x.r2.spend} value={null} status={{ status: "no_data", reason: "no_spend", asOf: null }} onOpen={() => linkTo(marketingLink({ tab: "ledger" }), { from: v.here })} />}
        </div>
      </Panel>
      {CURRENCIES.map((cur) => {
        const rows: BarRow[] = finance.channels.filter((c) => amountOf(c.spend, cur) !== null).map((c) => ({ id: c.channel, label: x.channel[c.channel], value: amountOf(c.spend, cur), status: c.dataStatus ?? null }));
        return rows.length ? <BarList key={cur} title={x.r2.byChannel(cur)} rows={rows} kind="money" format={(value) => n.money(value, cur)} caption={cur} onOpen={(row) => show(`channel:${row.id}`)} /> : null;
      })}
      <Panel title={x.r2.efficiency}>
        <p className="cd-muted cd-muted--top">{x.r2.efficiencyNote}</p>
        <div className="cd-kgrid">
          {efficiency.map(({ key, icon, f, ratio }) => (
            <KpiCard key={key} icon={icon} label={key === "romiActual" ? x.results.result.romiActual : x.results.cost[key]} value={figureValue(n, f, ratio)} status={statusOf(f)} note={figureNote(x, f)}
              onOpen={() => linkTo(marketingLink({ tab: "results" }), { from: v.here })} />
          ))}
        </div>
      </Panel>
    </>
  );
}

function OwnPanel({ v }: { v: View }) {
  const { x, n, data } = v;
  return (
    <Panel title={x.own.title}>
      <p className="cd-muted cd-muted--top">{x.own.note}</p>
      <div className="cd-kgrid">
        {(["leads", "viewingsScheduled", "viewingsHeld", "negotiations", "won", "lost"] as (keyof Funnel)[]).map((key) => (
          <KpiCard key={key} icon={key === "won" ? "checkCircle" : key === "lost" ? "xCircle" : key.startsWith("viewings") ? "calendar" : "inbox"} label={x.funnel[key]} value={n.number(data.own[key])} raw={data.own[key]} />
        ))}
      </div>
    </Panel>
  );
}

/** the registry of channels: the real mode, where the enquiries come from, campaigns, enquiries and (fin.read) money — a row opens the channel */
function ChannelsTable({ v }: { v: View }) {
  const { x, fmt, n, data, finance, ctx, show } = v;
  const leadsOf = (channel: MktChannel) => data.attribution.byChannel.find((row) => row.channel === channel)?.leads ?? 0;
  const detailOf = (row: ChannelRow): string[] => {
    if (row.id === "999") return [row.detail.okAt ? x.detail.read999(fmt.stamp(ctx.state, row.detail.okAt)) : x.detail.never999, row.detail.paidWrites ? x.detail.paidOn : x.detail.paidOff];
    if (row.id === "linkedin") return [row.mode === "api" ? x.detail.liApi : x.detail.liManual];
    if (row.id === "site") return [x.detail.ga4, x.detail.utm[row.detail.utm ?? "privacy_check"] ?? ""];
    return [];
  };
  const moneyOf = (id: MktChannel) => finance?.channels.find((c) => c.channel === id) ?? null;
  const columns: DataColumn<ChannelRow>[] = [
    { key: "channel", label: x.col.channel, primary: true, render: (row) => <span className="cd-mkt__lines"><span>{x.channel[row.id]}</span>{detailOf(row).filter(Boolean).map((line) => <span key={line} className="cd-mkt__sub">{line}</span>)}</span>, sortValue: (row) => x.channel[row.id] },
    { key: "mode", label: x.col.mode, render: (row) => { const [tone, icon] = MODE_TONE[row.mode]; return <span className="cd-mkt__lines"><Chip tone={tone} icon={icon} label={x.mode[row.mode]} /><span className="cd-mkt__sub">{x.modeNote[row.mode]}</span></span>; }, sortValue: (row) => row.mode },
    { key: "source", label: x.col.source, wideOnly: true, render: (row) => <span className="cd-mkt__lines"><span>{x.leadsFrom[row.leadsFrom]}</span>{row.utmPending ? <span className="cd-mkt__sub">{x.detail.utmPending}</span> : null}</span> },
    { key: "campaigns", label: x.col.campaigns, num: true, render: (row) => n.number(row.campaigns), sortValue: (row) => row.campaigns },
    { key: "leads", label: x.col.leads, num: true, render: (row) => n.number(leadsOf(row.id)), sortValue: (row) => leadsOf(row.id) },
    ...(finance ? [
      { key: "spend", label: x.col.spend, num: true, render: (row: ChannelRow) => <MoneyCell v={v} money={moneyOf(row.id)?.spend ?? null} />, sortValue: (row: ChannelRow) => moneyOf(row.id)?.spend?.consolidatedMdl ?? null },
      { key: "balance", label: x.col.balance, num: true, wideOnly: true, render: (row: ChannelRow) => {
        const balance = moneyOf(row.id)?.balance;
        return balance ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{n.money(balance.amountMinor, balance.currency)}</span><span className="cd-mkt__sub">{balance.source === "api" ? x.balanceFrom.api : x.balanceFrom.manual(balance.on ? fmt.dayNumeric(balance.on) : "—")}</span></span> : <span className="cd-mkt__sub">—</span>;
      } },
    ] as DataColumn<ChannelRow>[] : []),
  ];
  return (
    <Panel title={x.r2.channels} count={data.channels.length} className="cd-panelbox--flush">
      <DataTable caption={x.r2.channels} columns={columns} rows={data.channels} rowKey={(row) => row.id} onOpen={(row) => show(`channel:${row.id}`)} />
    </Panel>
  );
}

/* ---------------- the side panels (quick look) ---------------- */
function Drill({ v, id, onClose }: { v: View; id: string; onClose: () => void }) {
  const cut = id.indexOf(":");
  const kind = cut < 0 ? id : id.slice(0, cut);
  const rest = cut < 0 ? "" : id.slice(cut + 1);
  const { finance, data } = v;
  if (kind === "money" && finance) {
    const [group, currency] = rest.split(":") as [MoneyGroup, Currency];
    return GROUPS.includes(group) && CURRENCIES.includes(currency) ? <MoneyDrill v={v} finance={finance} group={group} currency={currency} onClose={onClose} /> : null;
  }
  if (kind === "planfact" && finance) {
    const row = finance.planFactByCurrency?.find((r) => r.currency === rest);
    return row ? <PlanFactDrill v={v} finance={finance} currency={row.currency} onClose={onClose} /> : null;
  }
  if (kind === "budget" && finance) {
    const budget = finance.budgets.find((b) => b.id === rest);
    return budget ? <BudgetPanel v={v} finance={finance} budget={budget} onClose={onClose} /> : null;
  }
  if (kind === "campaign") {
    const campaign = data.campaigns.find((c) => c.id === rest);
    return campaign ? <CampaignPanel v={v} campaign={campaign} onClose={onClose} /> : null;
  }
  if (kind === "channel") {
    const channel = data.channels.find((c) => c.id === rest);
    return channel ? <ChannelPanel v={v} channel={channel} onClose={onClose} /> : null;
  }
  return null;
}

/** a spend / commitments / top-ups card → the operations it counts (one currency), the full work in the ledger with the same filter */
function MoneyDrill({ v, finance, group, currency, onClose }: { v: View; finance: Finance; group: MoneyGroup; currency: Currency; onClose: () => void }) {
  const { x, n } = v;
  const byId = ledgerIndex(finance);
  const rows = finance.ledger.filter((e) => e.currency === currency && inGroup(e, group, byId));
  const title = group === "spend" ? x.r2.spendCur(currency) : group === "commitment" ? x.r2.commitCur(currency) : group === "topup" ? x.r2.topupCur(currency) : `${x.ledger.kind.balance} · ${currency}`;
  const money = group === "spend" ? finance.totals.spend : group === "commitment" ? finance.totals.commitmentsOpen : group === "topup" ? finance.totals.topups : null;
  const amount = money ? amountOf(money, currency) : null;
  return (
    <DrillPanel title={title} kicker={x.title} count={rows.length} onClose={onClose} full={{ link: marketingLink({ tab: "ledger", kind: group, currency }), section: x.tabs.ledger, from: v.here }}>
      {amount !== null ? <p className="cd-drill__note"><b>{n.money(amount, currency)}</b> · {groupLabel(x, group)}</p> : null}
      {finance.ledgerTruncated ? <p className="cd-drill__note">{x.r2.ledgerCut}</p> : null}
      <DrillList items={rows.map((e) => entryItem(v, e, byId))} label={title} />
    </DrillPanel>
  );
}

/** the approved budgets of one currency → each budget (its own panel), the full work in «Бюджеты» filtered by the currency */
function PlanFactDrill({ v, finance, currency, onClose }: { v: View; finance: Finance; currency: Currency; onClose: () => void }) {
  const { x, n, show } = v;
  const row = finance.planFactByCurrency?.find((r) => r.currency === currency);
  const ids = new Set(row?.budgetIds ?? []);
  const budgets = finance.budgets.filter((b) => ids.size ? ids.has(b.id) : b.status === "approved" && b.currency === currency);
  const items: DrillItem[] = budgets.map((b) => {
    const pf = planFactOf(b);
    return {
      id: b.id, title: b.name, meta: `${budgetScope(v, b)} · ${v.fmt.dayNumeric(b.periodFrom)} — ${v.fmt.dayNumeric(b.periodTo)}`,
      amount: pf && pf.fact !== null ? `${n.money(pf.fact, b.currency)} / ${n.money(pf.plan, b.currency)}` : n.money(b.amountMinor, b.currency),
      status: pf?.executionPct !== null && pf?.executionPct !== undefined ? <span className="cd-mkt__num">{n.pct(pf.executionPct)}</span> : undefined,
      onOpen: () => show(`budget:${b.id}`),
    };
  });
  return (
    <DrillPanel title={x.r2.pfTitle(currency)} kicker={x.title} count={items.length} total={row?.budgets ?? null} status={row?.dataStatus} onClose={onClose}
      full={{ link: marketingLink({ tab: "budgets", currency, status: "approved" }), section: x.tabs.budgets, from: v.here }}>
      {row ? <FinancialCard title={x.r2.pfTitle(currency)} subtitle={x.r2.pfSub(row.budgets, row.known)} currency={currency} planFact={row} /> : null}
      <DrillList items={items} label={x.r2.pfTitle(currency)} />
    </DrillPanel>
  );
}

const budgetScope = (v: View, b: Budget) => [b.channel ? v.x.channel[b.channel] : v.x.budgets.channelAll, v.campaignName(b.campaignId), b.object ? v.objectName(b.object) : null].filter(Boolean).join(" · ");

/** a budget → its plan-fact, its facts and decisions, ITS operations (the server's entryIds), the actions the role allows */
function BudgetPanel({ v, finance, budget: b, onClose }: { v: View; finance: Finance; budget: Budget; onClose: () => void }) {
  const { x, fmt, data, ctx, setOpen } = v;
  const byId = ledgerIndex(finance);
  const ids = b.entryIds;
  const rows = ids ? ids.map((id) => byId.get(id)).filter((e): e is Entry => Boolean(e)) : [];
  const total = b.entryCount ?? ids?.length ?? 0;
  const [tone, icon] = BUDGET_TONE[b.status];
  const actions = (
    <>
      {b.status === "proposed" && data.can.approve ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "approve", budget: b })}>{x.budgets.approve}</button> : null}
      {b.status === "proposed" && (data.can.record || data.can.approve) ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "revoke", budget: b })}>{x.budgets.revokeProposal}</button> : null}
      {b.status === "approved" && data.can.approve ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "revoke", budget: b })}>{x.budgets.revokeApproved}</button> : null}
    </>
  );
  return (
    <Drawer title={b.name} kicker={x.tabs.budgets} onClose={onClose} size="lg">
      <div className="cd-stack">
        <FinancialCard title={b.name} subtitle={`${budgetScope(v, b)} · ${fmt.dayNumeric(b.periodFrom)} — ${fmt.dayNumeric(b.periodTo)}`} currency={b.currency} planFact={planFactOf(b)} status={<Chip tone={tone} icon={icon} label={x.budgets.status2[b.status]} />} />
        {b.over ? <Band icon="alert" tone="warn">{x.budgets.over}</Band> : b.forecastOver ? <Band icon="alert" tone="warn">{x.budgets.forecastOver}</Band> : null}
        {b.otherCurrency ? <Band icon="alert" tone="warn">{x.budgets.otherCurrency}</Band> : null}
        <section>
          <h3 className="cd-chart__title">{x.r2.facts}</h3>
          <dl className="cd-facts cd-mkt__facts">
            <div><dt>{x.budgets.amount}</dt><dd className="cd-mkt__num">{v.n.money(b.amountMinor, b.currency)}</dd></div>
            <div><dt>{x.budgets.period}</dt><dd>{fmt.dayNumeric(b.periodFrom)} — {fmt.dayNumeric(b.periodTo)}<span className="cd-mkt__sub">{x.budgets.days(b.days.elapsed, b.days.total)}</span></dd></div>
            <div><dt>{x.budgets.scope}</dt><dd>{budgetScope(v, b)}</dd></div>
          </dl>
          <p className="cd-muted">
            {x.budgets.proposedBy(b.proposedName ? fmt.person(b.proposedName) : "—", fmt.stamp(ctx.state, b.proposedAt))}
            {b.decisionBy && b.decisionOn ? <><br />{x.budgets.decision(b.decisionBy, fmt.dayNumeric(b.decisionOn), b.decisionBasis ?? "—")}</> : null}
            {b.status === "revoked" && b.revokeOn ? <><br />{x.budgets.revoked(fmt.dayNumeric(b.revokeOn), b.revokeNote ?? "")}</> : null}
            {b.rules?.turboWeek1 ? <><br />{x.budgets.turbo}. {x.budgets.turboHint}</> : null}
            <br />{x.budgets.autoRenew}.{b.rules?.note ? ` ${b.rules.note}` : ""}
          </p>
        </section>
        <section>
          <h3 className="cd-chart__title">{x.r2.budgetOps}</h3>
          {!ids ? <p className="cd-drill__note">{x.r2.noIds}</p> : null}
          {ids && total > rows.length ? <p className="cd-drill__note">{x.r2.shownOf(rows.length, total)}</p> : null}
          {rows.length ? <DrillList items={rows.map((e) => entryItem(v, e, byId))} label={x.r2.budgetOps} /> : ids ? <p className="cd-muted">{x.ledger.empty}</p> : null}
        </section>
        <div className="cd-drill__foot">
          {actions}
          <FullLink link={marketingLink({ tab: "ledger", budget: b.id })} section={x.tabs.ledger} from={v.here} />
        </div>
      </div>
    </Drawer>
  );
}

/** the funnel of a campaign from the attribution's rows (counts only, never money) */
const campaignFunnel = (data: MktState, id: string) => funnelOf(data.attribution.rows.filter((row) => row.campaignId === id));

/** a campaign → its results (the funnel of its enquiries, the money and the platform's figures), its budgets, its operations, its actions */
function CampaignPanel({ v, campaign: c, onClose }: { v: View; campaign: Campaign; onClose: () => void }) {
  const { x, fmt, n, data, finance, objectName, setOpen, show } = v;
  const f = campaignFunnel(data, c.id);
  const cost = finance?.campaigns.find((row) => row.campaignId === c.id) ?? null;
  const byId = finance ? ledgerIndex(finance) : new Map<string, Entry>();
  const ops = finance ? finance.ledger.filter((e) => e.campaignId === c.id) : [];
  const budgets = finance ? finance.budgets.filter((b) => b.campaignId === c.id) : [];
  const admin = data.can.prepare;
  const mayEdit = c.archivedAt === null && (admin || (Boolean(data.can.draft) && c.status === "draft" && c.createdBy === v.ctx.actor.id));
  const [tone, icon] = c.archivedAt !== null ? (["neutral", "ban"] as [Tone, IconName]) : CAMPAIGN_TONE[c.status];
  const stages: FunnelStage[] = (["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won"] as (keyof Funnel)[]).map((key) => ({ id: key, label: x.funnel[key], value: f[key] }));
  return (
    <Drawer title={c.name} kicker={x.tabs.campaigns} onClose={onClose} size="lg">
      <div className="cd-stack">
        <dl className="cd-facts cd-mkt__facts">
          <div><dt>{x.campaigns.status}</dt><dd><Chip tone={tone} icon={icon} label={c.archivedAt !== null ? x.campaigns.archived : x.campaigns.status2[c.status]} /></dd></div>
          <div><dt>{x.campaigns.channel}</dt><dd>{x.channel[c.channel] ?? c.channel}</dd></div>
          <div><dt>{x.campaigns.object}</dt><dd>{objectName(c.object)}</dd></div>
          <div><dt>{x.campaigns.period}</dt><dd className="cd-mkt__num">{campaignPeriod(fmt, c)}</dd></div>
          <div><dt>{x.campaigns.code}</dt><dd className="cd-mkt__num">{c.externalRef ?? "—"}</dd></div>
        </dl>
        {c.status === "draft" ? <Band icon="note">{x.campaigns.draftNote}</Band> : null}
        {c.note ? <p className="cd-muted">{c.note}</p> : null}
        <FunnelChart title={x.r2.campaignResults} subtitle={x.r2.lost(n.number(f.lost))} stages={stages} format={(value) => n.number(value)} status={data.attribution.dataStatus}
          onOpen={() => linkTo(marketingLink({ tab: "funnel", campaign: c.id }), { from: v.here })} />
        {finance && c.status !== "draft" ? (
          <div className="cd-kgrid">
            {(cost?.spend?.byCurrency.length ? cost.spend.byCurrency : [null]).map((item) => (
              <KpiCard key={item?.currency ?? "none"} icon="chart" label={item ? x.r2.spendCur(item.currency) : x.r2.spend} value={item ? n.money(item.amountMinor, item.currency) : null} raw={item?.amountMinor ?? null}
                status={item ? cost?.dataStatus ?? undefined : { status: "no_data", reason: "no_spend", asOf: null }} onOpen={ops.length ? () => linkTo(marketingLink({ tab: "ledger", campaign: c.id }), { from: v.here }) : undefined} />
            ))}
            <KpiCard icon="eye" label={x.campaigns.adViews} value={cost?.adViews ? n.number(cost.adViews.count) : null} raw={cost?.adViews?.count ?? null} status={cost?.adViews?.dataStatus ?? (cost?.adViews ? undefined : { status: "no_data", reason: "no_views", asOf: null })} note={c.channel === "999" ? x.campaigns.adViewsNote : undefined} />
            <KpiCard icon="wallet" label={x.campaigns.perAdView} value={figureValue(n, cost?.perAdView)} status={statusOf(cost?.perAdView)} note={cost ? figureNote(x, cost.perAdView) : undefined} />
            {typeof cost?.clicks === "number" ? <KpiCard icon="pulse" label={x.campaigns.clicks} value={n.number(cost.clicks)} raw={cost.clicks} note={x.campaigns.impressions(n.number(cost.impressions ?? 0))} /> : null}
            {cost?.perClick ? <KpiCard icon="wallet" label={x.campaigns.perClick} value={figureValue(n, cost.perClick)} status={statusOf(cost.perClick)} note={figureNote(x, cost.perClick)} /> : null}
            {cost?.perMille ? <KpiCard icon="wallet" label={x.campaigns.perMille} value={figureValue(n, cost.perMille)} status={statusOf(cost.perMille)} note={figureNote(x, cost.perMille)} /> : null}
          </div>
        ) : null}
        {finance ? (
          <section>
            <h3 className="cd-chart__title">{x.r2.campaignBudgets}</h3>
            {budgets.length ? <DrillList label={x.r2.campaignBudgets} items={budgets.map((b) => ({ id: b.id, title: b.name, meta: `${x.budgets.status2[b.status]} · ${fmt.dayNumeric(b.periodFrom)} — ${fmt.dayNumeric(b.periodTo)}`, amount: n.money(b.amountMinor, b.currency), onOpen: () => show(`budget:${b.id}`) }))} />
              : <p className="cd-muted">{x.r2.noBudgets}</p>}
          </section>
        ) : null}
        {finance ? (
          <section>
            <h3 className="cd-chart__title">{x.r2.campaignOps}</h3>
            {ops.length ? <DrillList label={x.r2.campaignOps} items={ops.slice(0, 8).map((e) => entryItem(v, e, byId))} /> : <p className="cd-muted">{x.ledger.empty}</p>}
            {ops.length > 8 ? <p className="cd-drill__note">{x.r2.shownOf(8, ops.length)}</p> : null}
          </section>
        ) : null}
        <div className="cd-drill__foot">
          {mayEdit ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "campaign", campaign: c })}>{admin && c.status === "draft" ? x.campaigns.review : x.campaigns.edit}</button> : null}
          {mayEdit && admin ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "archive", campaign: c })}>{x.campaigns.archive}</button> : null}
          {finance ? <FullLink link={marketingLink({ tab: "ledger", campaign: c.id })} section={x.tabs.ledger} from={v.here} />
            : <FullLink link={marketingLink({ tab: "funnel", campaign: c.id })} section={x.tabs.funnel} from={v.here} />}
        </div>
      </div>
    </Drawer>
  );
}

/** a channel → its mode, its enquiries, its campaigns and (fin.read) its money; the full work in the ledger filtered by the channel */
function ChannelPanel({ v, channel: row, onClose }: { v: View; channel: ChannelRow; onClose: () => void }) {
  const { x, n, fmt, data, finance, show, objectName } = v;
  const [tone, icon] = MODE_TONE[row.mode];
  const f = data.attribution.byChannel.find((r) => r.channel === row.id) ?? null;
  const money = finance?.channels.find((c) => c.channel === row.id) ?? null;
  const campaigns = data.campaigns.filter((c) => c.channel === row.id && c.archivedAt === null);
  const stages: FunnelStage[] = (["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won"] as (keyof Funnel)[]).map((key) => ({ id: key, label: x.funnel[key], value: f ? f[key] : 0 }));
  return (
    <Drawer title={x.channel[row.id]} kicker={x.r2.channels} onClose={onClose} size="lg">
      <div className="cd-stack">
        <p className="cd-mkt__lines"><Chip tone={tone} icon={icon} label={x.mode[row.mode]} /><span className="cd-mkt__sub">{x.modeNote[row.mode]}</span><span className="cd-mkt__sub">{x.leadsFrom[row.leadsFrom]}</span></p>
        <FunnelChart title={x.attribution.title} subtitle={x.r2.lost(n.number(f?.lost ?? 0))} stages={stages} format={(value) => n.number(value)} status={row.dataStatus ?? data.attribution.dataStatus}
          onOpen={() => linkTo(marketingLink({ tab: "funnel", channel: row.id }), { from: v.here })} />
        {money ? (
          <section>
            <h3 className="cd-chart__title">{x.r2.channelMoney}</h3>
            <dl className="cd-facts cd-mkt__facts">
              <div><dt>{x.col.spend}</dt><dd><MoneyCell v={v} money={money.spend} /></dd></div>
              <div><dt>{x.col.commitments}</dt><dd>{money.commitmentsOpen ? <MoneyCell v={v} money={money.commitmentsOpen} /> : "—"}</dd></div>
              <div><dt>{x.col.topups}</dt><dd>{money.topups ? <MoneyCell v={v} money={money.topups} /> : "—"}</dd></div>
              <div><dt>{x.col.balance}</dt><dd>{money.balance ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{n.money(money.balance.amountMinor, money.balance.currency)}</span><span className="cd-mkt__sub">{money.balance.source === "api" ? x.balanceFrom.api : x.balanceFrom.manual(money.balance.on ? fmt.dayNumeric(money.balance.on) : "—")}</span></span> : "—"}</dd></div>
              <div><dt>{x.results.cost.perEnquiry}</dt><dd><FigureCell v={v} f={money.costs.perEnquiry} /></dd></div>
              <div><dt>{x.results.cost.cac}</dt><dd><FigureCell v={v} f={money.costs.cac} /></dd></div>
            </dl>
          </section>
        ) : null}
        <section>
          <h3 className="cd-chart__title">{x.r2.channelCampaigns}</h3>
          {campaigns.length ? <DrillList label={x.r2.channelCampaigns} items={campaigns.map((c) => ({ id: c.id, title: c.name, meta: `${objectName(c.object)} · ${x.campaigns.status2[c.status]} · ${campaignPeriod(fmt, c)}`, onOpen: () => show(`campaign:${c.id}`) }))} />
            : <p className="cd-muted">{x.r2.noCampaigns}</p>}
        </section>
        <div className="cd-drill__foot">
          {finance ? <FullLink link={marketingLink({ tab: "ledger", channel: row.id })} section={x.tabs.ledger} from={v.here} />
            : <FullLink link={marketingLink({ tab: "funnel", channel: row.id })} section={x.tabs.funnel} from={v.here} />}
        </div>
      </div>
    </Drawer>
  );
}

/* ---------------- campaigns ---------------- */
const campaignPeriod = (fmt: Fmt, c: Campaign) => (c.startsOn || c.endsOn ? `${c.startsOn ? fmt.dayNumeric(c.startsOn) : "…"} — ${c.endsOn ? fmt.dayNumeric(c.endsOn) : "…"}` : "—");

/** a quiet choice of the address (one value of a filter): «Все» and the values, the chosen one pressed */
function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T | null; options: { value: T; label: string }[]; onChange: (next: T | null) => void }) {
  const all = useMktText().r2.filter.all;
  return (
    <span className="cd-segment" role="group" aria-label={label}>
      <button type="button" className="cd-segment__item" aria-pressed={value === null} onClick={() => onChange(null)}>{all}</button>
      {options.map((option) => <button key={option.value} type="button" className="cd-segment__item" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}
    </span>
  );
}
/** a select of the address (a longer list: a channel, a campaign, an operation) */
function Pick({ label, value, options, onChange }: { label: string; value: string | null; options: { value: string; label: string }[]; onChange: (next: string | null) => void }) {
  const all = useMktText().r2.filter.all;
  return (
    <label className="cd-field"><span className="cd-field__label">{label}</span>
      <select className="cd-select" value={value ?? ""} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">{all}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
/** the filter keys of the address: read one, set one (in place — a filter is not a step back) */
const setFilter = (key: string, value: string | null) => setAddress({ query: { [key]: value } });

function Campaigns({ v }: { v: View }) {
  const { x, fmt, n, data, finance, objectName, setOpen, show } = v;
  const channel = useQueryValue("channel");
  const statusRaw = useQueryValue("status");
  const status = STATUSES.includes(statusRaw as MktCampaignStatus) ? (statusRaw as MktCampaignStatus) : null;
  const [archive, setArchive] = useState(false);
  const list = data.campaigns.filter((c) => (archive || c.archivedAt === null) && (!channel || c.channel === channel) && (!status || c.status === status));
  const admin = data.can.prepare;
  const mayCreate = admin || Boolean(data.can.draft);
  const drafts = data.campaigns.filter((c) => c.archivedAt === null && c.status === "draft").length;
  const used = CHANNELS.filter((id) => data.campaigns.some((c) => c.channel === id));
  return (
    <>
      {drafts && admin ? <div className="cd-mkt__bands"><Band icon="hourglass">{x.campaigns.draftsWaiting(drafts)}</Band></div> : null}
      {!admin && data.can.draft ? <div className="cd-mkt__bands"><Band icon="shield">{x.campaigns.draftRule}</Band></div> : null}
      <Panel title={x.campaigns.title} count={data.campaigns.filter((c) => c.archivedAt === null).length}
        action={<div className="cd-toolbar">
          {data.campaigns.some((c) => c.archivedAt !== null) ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setArchive(!archive)}>{archive ? x.campaigns.hideArchive : x.campaigns.showArchive}</button> : null}
          {mayCreate ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "campaign", campaign: null })}><Icon name="plus" size={16} /><span>{admin ? x.campaigns.create : x.campaigns.createDraft}</span></button> : null}
        </div>}>
        <div className="cd-toolbar">
          {used.length > 1 ? <Pick label={x.r2.filter.channel} value={channel} options={used.map((id) => ({ value: id, label: x.channel[id] }))} onChange={(next) => setFilter("channel", next)} /> : null}
          <Choice label={x.r2.filter.status} value={status} options={STATUSES.filter((s) => data.campaigns.some((c) => c.status === s)).map((s) => ({ value: s, label: x.campaigns.status2[s] }))} onChange={(next) => setFilter("status", next)} />
        </div>
        {!data.campaigns.length ? <EmptyState icon="flag" title={x.campaigns.empty} />
          : !list.length ? <EmptyState icon="search" title={x.r2.noMatch} action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { channel: null, status: null } })}>{x.r2.filter.reset}</button>} />
          : (
            <div className="cd-kgrid cd-kgrid--cards">
              {list.map((c) => {
                const cost = finance?.campaigns.find((row) => row.campaignId === c.id) ?? null;
                const f = campaignFunnel(data, c.id);
                const [tone, icon] = c.archivedAt !== null ? (["neutral", "ban"] as [Tone, IconName]) : CAMPAIGN_TONE[c.status];
                const spendRow = cost?.spend?.byCurrency[0] ?? null;
                const figures: KitFigure[] = [
                  { label: x.funnel.leads, value: n.number(f.leads), status: data.attribution.dataStatus ?? null },
                  { label: x.funnel.viewingsHeld, value: n.number(f.viewingsHeld), status: data.attribution.dataStatus ?? null },
                  ...(finance ? [c.channel === "linkedin" && cost?.perClick
                    ? { label: x.campaigns.perClick, value: figureValue(n, cost.perClick), status: statusOf(cost.perClick) }
                    : { label: x.campaigns.perAdView, value: figureValue(n, cost?.perAdView), status: statusOf(cost?.perAdView) }] : []),
                ];
                return (
                  <CampaignCard key={c.id} name={c.name} channel={{ label: x.channel[c.channel] ?? c.channel, icon: CHANNEL_ICON[c.channel] }} object={objectName(c.object)} period={campaignPeriod(fmt, c)}
                    status={<Chip tone={tone} icon={icon} label={c.archivedAt !== null ? x.campaigns.archived : x.campaigns.status2[c.status]} />}
                    spend={finance && c.status !== "draft" ? { value: spendRow ? n.money(spendRow.amountMinor, spendRow.currency) : null, status: spendRow ? cost?.dataStatus ?? null : { status: "no_data", reason: "no_spend", asOf: null } } : null}
                    figures={figures} onOpen={() => show(`campaign:${c.id}`)} />
                );
              })}
            </div>
          )}
      </Panel>
    </>
  );
}

/* ---------------- enquiries by channel ---------------- */
type FunnelRow = Funnel & { key: string; label: ReactNode; sort: string };
function FunnelTable({ v, rows, head }: { v: View; rows: FunnelRow[]; head: string }) {
  const { x, n } = v;
  const columns: DataColumn<FunnelRow>[] = [
    { key: "label", label: head, primary: true, render: (row) => row.label, sortValue: (row) => row.sort },
    ...FUNNEL.map((key): DataColumn<FunnelRow> => ({ key, label: x.funnelShort[key], num: true, render: (row) => n.number(row[key]), sortValue: (row) => row[key] })),
  ];
  return <DataTable caption={head} columns={columns} rows={rows} rowKey={(row) => row.key} defaultSort={{ key: "leads", dir: "desc" }} />;
}
function FunnelTab({ v }: { v: View }) {
  const { x, n, data, campaignName, objectName, setOpen } = v;
  const channel = useQueryValue("channel");
  const campaign = useQueryValue("campaign");
  const byChannel: FunnelRow[] = data.attribution.byChannel.filter((row) => row.leads > 0 && (!channel || row.channel === channel)).map((row) => ({ ...row, key: row.channel, label: x.channel[row.channel], sort: x.channel[row.channel] }));
  const rows: FunnelRow[] = data.attribution.rows.filter((row) => (!channel || row.channel === channel) && (!campaign || row.campaignId === campaign)).map((row) => ({
    ...row, key: `${row.channel}|${row.object ?? ""}|${row.campaignId ?? ""}`, sort: `${x.channel[row.channel]} ${objectName(row.object)}`,
    label: <span className="cd-mkt__lines"><span>{x.channel[row.channel]}</span><span className="cd-mkt__sub">{objectName(row.object)} · {campaignName(row.campaignId) ?? x.attribution.noCampaign}</span></span>,
  }));
  const filtered = Boolean(channel || campaign);
  return (
    <>
      <div className="cd-mkt__bands">
        {!data.attribution.utm ? <Band icon="shield">{x.attribution.utmOff}</Band> : null}
        {data.attribution.truncated ? <Band icon="alert" tone="warn">{x.attribution.truncated}</Band> : null}
        {filtered ? (
          <p className="cd-band cd-band--quiet"><Icon name="search" size={16} />
            <span>{[channel ? `${x.r2.filter.channel}: ${x.channel[channel as MktAttrChannel] ?? channel}` : null, campaign ? x.r2.campaignFilter(campaignName(campaign) ?? "—") : null].filter(Boolean).join(" · ")}</span>
            <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { channel: null, campaign: null } })}>{x.r2.filter.reset}</button>
          </p>
        ) : null}
      </div>
      <Panel title={x.bases.title} action={data.can.prepare || data.can.attribute ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "attribution" })}>{x.attribution.set}</button> : undefined}>
        <div className="cd-kgrid">
          <KpiCard icon="user" label={x.bases.manual} value={n.number(data.attribution.bases.manual)} raw={data.attribution.bases.manual} />
          <KpiCard icon="globe" label={x.bases.utm} value={data.attribution.utm ? n.number(data.attribution.bases.utm) : null} raw={data.attribution.utm ? data.attribution.bases.utm : null}
            status={data.attribution.utm ? undefined : { status: "off", reason: "not_connected", asOf: null }} note={data.attribution.utm ? undefined : x.detail.utm.privacy_check} />
          <KpiCard icon="inbox" label={x.bases.auto} value={n.number(data.attribution.bases.auto)} raw={data.attribution.bases.auto} />
          {typeof data.attribution.corrected === "number" ? <KpiCard icon="log" label={x.bases.corrected} value={n.number(data.attribution.corrected)} raw={data.attribution.corrected} note={x.bases.correctedNote} /> : null}
        </div>
      </Panel>
      {!campaign ? (
        <Panel title={x.attribution.title} className="cd-panelbox--flush">
          {byChannel.length ? <FunnelTable v={v} rows={byChannel} head={x.col.channel} /> : <Empty text={x.reason.no_events} icon="inbox" />}
        </Panel>
      ) : null}
      {rows.length ? <Panel title={x.attribution.rows} className="cd-panelbox--flush"><FunnelTable v={v} rows={rows} head={x.attribution.rows} /></Panel>
        : filtered ? <EmptyState icon="search" title={x.r2.noMatch} /> : null}
      {!filtered ? <OwnPanel v={v} /> : null}
    </>
  );
}

/* ---------------- budgets ---------------- */
function Budgets({ v, finance }: { v: View; finance: Finance }) {
  const { x, data, show } = v;
  const currencyRaw = useQueryValue("currency");
  const currency = CURRENCIES.includes(currencyRaw as Currency) ? (currencyRaw as Currency) : null;
  const statusRaw = useQueryValue("status");
  const status = (["proposed", "approved", "revoked"] as const).find((s) => s === statusRaw) ?? null;
  const list = finance.budgets.filter((b) => (!currency || b.currency === currency) && (!status || b.status === status));
  return (
    <>
      <div className="cd-mkt__bands"><Band icon="shield">{x.budgets.rule}</Band></div>
      <Panel title={x.budgets.title} count={finance.budgets.length} action={data.can.record ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => v.setOpen({ kind: "budget" })}><Icon name="plus" size={16} /><span>{x.budgets.create}</span></button> : undefined}>
        <div className="cd-toolbar">
          <Choice label={x.r2.filter.currency} value={currency} options={CURRENCIES.map((cur) => ({ value: cur, label: cur }))} onChange={(next) => setFilter("currency", next)} />
          <Choice label={x.r2.filter.status} value={status} options={(["proposed", "approved", "revoked"] as const).map((s) => ({ value: s, label: x.budgets.status2[s] }))} onChange={(next) => setFilter("status", next)} />
        </div>
        {!finance.budgets.length ? <EmptyState icon="wallet" title={x.budgets.empty} />
          : !list.length ? <EmptyState icon="search" title={x.r2.noMatch} action={<button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { currency: null, status: null } })}>{x.r2.filter.reset}</button>} />
          : (
            <div className="cd-kgrid cd-kgrid--cards">
              {list.map((b) => {
                const [tone, icon] = BUDGET_TONE[b.status];
                return <FinancialCard key={b.id} title={b.name} subtitle={`${budgetScope(v, b)} · ${v.fmt.dayNumeric(b.periodFrom)} — ${v.fmt.dayNumeric(b.periodTo)}`} currency={b.currency} planFact={planFactOf(b)}
                  status={<Chip tone={tone} icon={icon} label={x.budgets.status2[b.status]} />} onOpen={() => show(`budget:${b.id}`)} />;
              })}
            </div>
          )}
      </Panel>
      {CURRENCIES.filter((cur) => !currency || cur === currency).map((cur) => {
        const rows: CompareRow[] = list.filter((b) => b.status === "approved" && b.currency === cur).map((b) => {
          const pf = planFactOf(b);
          return { id: b.id, label: b.name, sublabel: budgetScope(v, b), plan: pf?.plan ?? b.amountMinor, fact: pf?.fact ?? null, committed: pf?.committed ?? null, status: pf?.dataStatus ?? null };
        });
        return rows.length ? <CompareBars key={cur} title={x.r2.compare(cur)} subtitle={x.r2.compareNote} currency={cur} rows={rows} onOpen={(row) => show(`budget:${row.id}`)} /> : null;
      })}
    </>
  );
}

/* ---------------- the ledger ---------------- */
function Ledger({ v, finance }: { v: View; finance: Finance }) {
  const { x, fmt, n, data, campaignName, setOpen } = v;
  const byId = useMemo(() => ledgerIndex(finance), [finance]);
  const groupRaw = useQueryValue("kind");
  const group = GROUPS.includes(groupRaw as MoneyGroup) ? (groupRaw as MoneyGroup) : null;
  const channel = useQueryValue("channel");
  const campaign = useQueryValue("campaign");
  const budgetId = useQueryValue("budget");
  const currencyRaw = useQueryValue("currency");
  const currency = CURRENCIES.includes(currencyRaw as Currency) ? (currencyRaw as Currency) : null;
  const budget = budgetId ? finance.budgets.find((b) => b.id === budgetId) ?? null : null;
  const inBudget = budget?.entryIds ? new Set(budget.entryIds) : null;
  const rows = finance.ledger.filter((e) => (!group || inGroup(e, group, byId)) && (!channel || e.channel === channel) && (!campaign || e.campaignId === campaign)
    && (!currency || e.currency === currency) && (!inBudget || inBudget.has(e.id)));
  const filtered = Boolean(group || channel || campaign || currency || budgetId);
  const channels = CHANNELS.filter((id) => finance.ledger.some((e) => e.channel === id));
  const campaigns = data.campaigns.filter((c) => finance.ledger.some((e) => e.campaignId === c.id));
  const columns: DataColumn<Entry>[] = [
    { key: "date", label: x.ledger.date, render: (e) => <span className="cd-mkt__num">{fmt.dayNumeric(e.occurredOn)}</span>, sortValue: (e) => `${e.occurredOn}|${String(e.createdAt).padStart(15, "0")}`, width: "7rem" },
    { key: "operation", label: x.ledger.operation, primary: true, render: (e) => {
      const reversed = e.kind === "reversal" ? byId.get(e.reversesId ?? "") : undefined;
      return (
        <span className="cd-mkt__lines">
          <span>{x.ledger.kind[e.kind]}</span>
          {e.reversedBy ? <span className="cd-mkt__sub">{x.ledger.reversed}</span> : null}
          {e.kind === "reversal" ? <span className="cd-mkt__sub">{x.ledger.reverses(reversed ? fmt.dayNumeric(reversed.occurredOn) : "—")}</span> : null}
          {e.goOn ? <span className="cd-mkt__sub">{x.ledger.goLine(fmt.dayNumeric(e.goOn), e.goBasis ?? "")}</span> : null}
        </span>
      );
    }, sortValue: (e) => x.ledger.kind[e.kind] },
    { key: "channel", label: x.col.channel, render: (e) => x.channel[e.channel] ?? e.channel, sortValue: (e) => x.channel[e.channel] ?? e.channel },
    { key: "campaign", label: x.ledger.campaign, render: (e) => campaignName(e.campaignId) ?? "—", sortValue: (e) => campaignName(e.campaignId) },
    { key: "amount", label: x.ledger.amount, num: true, render: (e) => <span className="cd-mkt__num">{n.money(e.kind === "reversal" ? -e.amountMinor : e.amountMinor, e.currency)}</span>, sortValue: (e) => (e.kind === "reversal" ? -e.amountMinor : e.amountMinor) },
    { key: "rate", label: x.ledger.rate, num: true, wideOnly: true, render: (e) => (e.fxRateE4 !== null ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{n.rate(e.fxRateE4)}</span>{e.fxOn ? <span className="cd-mkt__sub">{fmt.dayNumeric(e.fxOn)}</span> : null}</span> : "—") },
    { key: "key", label: x.ledger.key, wideOnly: true, render: (e) => [e.extKey, e.ref].filter(Boolean).join(" · ") || "—" },
    { key: "note", label: x.ledger.note, wideOnly: true, render: (e) => e.note ?? "—" },
    { key: "by", label: x.ledger.by, wideOnly: true, render: (e) => <span className="cd-mkt__lines"><span>{e.byName ? fmt.person(e.byName) : "—"}</span><span className="cd-mkt__sub">{fmt.stamp(v.ctx.state, e.createdAt)}</span></span> },
    ...(data.can.record ? [{ key: "reverse", label: x.ledger.reverse, render: (e: Entry) => (e.kind !== "reversal" && !e.reversedBy ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "reverse", entry: e })}>{x.ledger.reverse}</button> : null) }] : []),
  ];
  return (
    <>
      <div className="cd-mkt__bands">
        <Band icon="lock">{x.ledger.rule}</Band>
        {finance.ledgerTruncated || finance.ledger.length >= 300 ? <Band icon="alert" tone="warn">{x.ledger.truncated}</Band> : null}
        {budget && !budget.entryIds ? <Band icon="alert" tone="warn">{x.r2.noIds}</Band> : null}
      </div>
      <Panel title={x.ledger.title} count={rows.length} className="cd-panelbox--flush" action={data.can.record ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "ledger" })}><Icon name="plus" size={16} /><span>{x.ledger.record}</span></button> : undefined}>
        <div className="cd-toolbar cd-mkt__pad">
          <Pick label={x.r2.filter.kind} value={group} options={GROUPS.map((g) => ({ value: g, label: groupLabel(x, g) }))} onChange={(next) => setFilter("kind", next)} />
          {channels.length > 1 ? <Pick label={x.r2.filter.channel} value={channel} options={channels.map((id) => ({ value: id, label: x.channel[id] }))} onChange={(next) => setFilter("channel", next)} /> : null}
          {campaigns.length ? <Pick label={x.r2.filter.campaign} value={campaign} options={campaigns.map((c) => ({ value: c.id, label: c.name }))} onChange={(next) => setFilter("campaign", next)} /> : null}
          <Choice label={x.r2.filter.currency} value={currency} options={CURRENCIES.map((cur) => ({ value: cur, label: cur }))} onChange={(next) => setFilter("currency", next)} />
          {budget ? <span className="cd-segment"><Chip tone="info" icon="wallet" label={x.r2.budgetFilter(budget.name)} /><button type="button" className="cd-iconbtn" aria-label={x.r2.filter.reset} title={x.r2.filter.reset} onClick={() => setFilter("budget", null)}><Icon name="close" size={16} /></button></span> : null}
          {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { kind: null, channel: null, campaign: null, currency: null, budget: null } })}>{x.r2.filter.reset}</button> : null}
        </div>
        <DataTable caption={x.ledger.title} columns={columns} rows={rows} rowKey={(e) => e.id} defaultSort={{ key: "date", dir: "desc" }} limit={50}
          empty={finance.ledger.length ? <EmptyState icon="search" title={x.r2.noMatch} /> : <EmptyState icon="log" title={x.ledger.empty} />} />
      </Panel>
    </>
  );
}

/* ---------------- deal results ---------------- */
function ResultsTab({ v, finance }: { v: View; finance: Finance }) {
  const { x, fmt, n, data, ctx, setOpen, show } = v;
  const lang = useDeskLang() === "ru" ? "ru" : "ro";
  const channels = finance.channels.filter((c) => c.spend || (data.attribution.byChannel.find((row) => row.channel === c.channel)?.leads ?? 0) > 0);
  const dealName = (d: Deal) => {
    const client = ctx.state.clients.find((c) => c.id === d.clientId);
    return <span className="cd-mkt__lines"><span>{propertyName(d.property)}{d.unit ? ` · ${d.unit}` : ""}</span>{client ? <span className="cd-mkt__sub">{clientTitle(client)}</span> : null}</span>;
  };
  const figureCell = (f: DealFigure) => (f ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{n.money(f.amountMinor, f.currency)}</span><span className="cd-mkt__sub">{fmt.dayNumeric(f.asOf)}{f.fxRateE4 !== null ? ` · ${n.rate(f.fxRateE4)}` : ""}</span></span> : "—");
  const channelColumns: DataColumn<(typeof channels)[number]>[] = [
    { key: "channel", label: x.col.channel, primary: true, render: (c) => x.channel[c.channel], sortValue: (c) => x.channel[c.channel] },
    { key: "spend", label: x.col.spend, num: true, render: (c) => <MoneyCell v={v} money={c.spend} />, sortValue: (c) => c.spend?.consolidatedMdl ?? null },
    { key: "perEnquiry", label: x.results.cost.perEnquiry, num: true, render: (c) => <FigureCell v={v} f={c.costs.perEnquiry} />, sortValue: (c) => c.costs.perEnquiry.value },
    { key: "perViewingHeld", label: x.results.cost.perViewingHeld, num: true, render: (c) => <FigureCell v={v} f={c.costs.perViewingHeld} />, sortValue: (c) => c.costs.perViewingHeld.value },
    { key: "cac", label: x.results.result.cac, num: true, render: (c) => <FigureCell v={v} f={c.results.cac} />, sortValue: (c) => c.results.cac.value },
    { key: "romi", label: x.results.result.romiActual, num: true, render: (c) => <FigureCell v={v} f={c.results.romiActual} ratio />, sortValue: (c) => c.results.romiActual.value },
  ];
  const dealColumns: DataColumn<Deal>[] = [
    { key: "deal", label: x.results.deal, primary: true, render: dealName, sortValue: (d) => propertyName(d.property) },
    { key: "closed", label: x.results.closed, render: (d) => <span className="cd-mkt__num">{d.closedAt ? fmt.stamp(ctx.state, d.closedAt) : "—"}</span>, sortValue: (d) => d.closedAt },
    // a B / C / D deal (no marketing attribution): its acquisition group from the ONE dictionary, never a channel
    { key: "channel", label: x.col.channel, render: (d) => (d.channel
      ? <span className="cd-mkt__lines"><span>{x.channel[d.channel]}</span>{d.campaignId ? <span className="cd-mkt__sub">{v.campaignName(d.campaignId)}</span> : null}</span>
      : <span className="cd-mkt__lines"><span>{d.acquisition ? ACQUISITION_LABEL[d.acquisition][lang] : "—"}</span><span className="cd-mkt__sub">{x.results.outside}</span></span>) },
    { key: "basis", label: x.results.basis, wideOnly: true, render: (d) => <span className="cd-mkt__lines"><span>{d.basis ? x.results.attr[d.basis] : "—"}</span>{d.corrections ? <span className="cd-mkt__sub">{x.results.corrections(d.corrections)}</span> : null}</span> },
    ...MEASURES.map((m): DataColumn<Deal> => ({ key: m, label: x.results.measure[m], num: true, render: (d) => figureCell(d.figures[m]), sortValue: (d) => d.figures[m]?.amountMinor ?? null })),
    ...(data.can.record ? [{ key: "add", label: x.results.add, render: (d: Deal) => <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "figure", deal: d })}>{x.results.add}</button> }] : []),
  ];
  return (
    <>
      <div className="cd-mkt__bands"><Band icon="note">{x.results.cohort}</Band></div>
      <Panel title={x.results.costs}>
        <p className="cd-muted cd-muted--top">{x.results.costsNote}</p>
        <div className="cd-kgrid">
          {COSTS.map((key) => <KpiCard key={key} icon={key === "cac" ? "deals" : key.startsWith("perViewing") ? "calendar" : "requests"} label={x.results.cost[key]} value={figureValue(n, finance.totals.costs[key])} status={statusOf(finance.totals.costs[key])} note={figureNote(x, finance.totals.costs[key])} />)}
        </div>
      </Panel>
      <Panel title={x.results.measures}>
        <div className="cd-kgrid">
          {RESULTS.map((key) => {
            const f = finance.totals.results[key];
            // the payback is a count of months of contract rent, never money or a percentage; the API carries the exact value
            // (OWNER 10.12) and only this display rounds it UP to a tenth — a positive cost never reads «0», a short payback never looks shorter
            const value = key === "paybackMonths" ? (f && f.value !== null ? x.results.months(n.tenth(Math.max(0, Math.ceil(f.value * 10 - 1e-9) / 10))) : null) : figureValue(n, f, RATIOS.has(key));
            return <KpiCard key={key} icon={key === "paybackMonths" ? "hourglass" : RATIOS.has(key) ? "chart" : "deals"} label={x.results.result[key]} value={value} status={statusOf(f)} note={f ? figureNote(x, f, x.results.resultNote[key]) : undefined} />;
          })}
        </div>
      </Panel>
      {channels.length ? (
        <Panel title={x.results.byChannel} className="cd-panelbox--flush">
          <DataTable caption={x.results.byChannel} columns={channelColumns} rows={channels} rowKey={(c) => c.channel} onOpen={(c) => show(`channel:${c.channel}`)} />
        </Panel>
      ) : null}
      <Panel title={x.results.deals} count={finance.deals.length} className="cd-panelbox--flush" action={data.can.record && finance.deals.length ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "figure", deal: null })}><Icon name="plus" size={16} /><span>{x.results.add}</span></button> : undefined}>
        <DataTable caption={x.results.deals} columns={dealColumns} rows={finance.deals} rowKey={(d) => d.opportunityId} defaultSort={{ key: "closed", dir: "desc" }} empty={<EmptyState icon="deals" title={x.results.dealsEmpty} />} />
      </Panel>
    </>
  );
}

/* ---------------- the journal ---------------- */
type JournalRow = MktState["journal"][number] & { i: number };
function Journal({ v }: { v: View }) {
  const { x, fmt, data, finance, ctx } = v;
  const rows: JournalRow[] = data.journal.map((row, i) => ({ ...row, i }));
  const columns: DataColumn<JournalRow>[] = [
    { key: "at", label: x.ledger.date, render: (row) => <span className="cd-mkt__num">{fmt.stamp(ctx.state, row.at)}</span>, sortValue: (row) => row.at, width: "10rem" },
    { key: "who", label: x.ledger.by, render: (row) => (row.staffName ? fmt.person(row.staffName) : "—"), sortValue: (row) => row.staffName },
    { key: "detail", label: x.journal.title, primary: true, render: (row) => row.detail },
  ];
  return (
    <Panel title={x.journal.title} count={data.journal.length} className="cd-panelbox--flush">
      {!finance ? <p className="cd-muted cd-mkt__pad">{x.journal.note}</p> : null}
      <DataTable caption={x.journal.title} columns={columns} rows={rows} rowKey={(row) => `${row.at}-${row.i}`} defaultSort={{ key: "at", dir: "desc" }} limit={50} empty={<EmptyState icon="log" title={x.journal.empty} />} />
    </Panel>
  );
}


/* ---------------- the editors ---------------- */
type EditorProps = { v: View; busy: boolean; error: string | null; onClose: () => void };
function Field({ label, hint, optional, children }: { label: string; hint?: string; optional?: string; children: ReactNode }) {
  return <label className="cd-field"><span className="cd-field__label">{label}{optional ? <em>{optional}</em> : null}</span>{children}{hint ? <span className="cd-mkt__hint">{hint}</span> : null}</label>;
}
function Problem({ text }: { text: string | null }) {
  return text ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{text}</span></p> : null;
}
function Actions({ x, busy, label, onClose, disabled }: { x: MktText; busy: boolean; label: string; onClose: () => void; disabled?: boolean }) {
  return <div className="cd-actions cd-actions--sticky"><button type="submit" className="cd-btn is-primary" disabled={busy || disabled}>{label}</button><button type="button" className="cd-btn is-tertiary" onClick={onClose}>{x.form.cancel}</button></div>;
}
const submitting = (handler: () => void) => (event: FormEvent) => { event.preventDefault(); handler(); };
function ChannelSelect({ x, value, onChange, all, exclude }: { x: MktText; value: string; onChange: (next: string) => void; all?: string; exclude?: MktChannel[] }) {
  return <select className="cd-select" value={value} onChange={(event) => onChange(event.target.value)}>{all ? <option value="">{all}</option> : null}{CHANNELS.filter((c) => !exclude?.includes(c)).map((c) => <option key={c} value={c}>{x.channel[c]}</option>)}</select>;
}
function CampaignSelect({ v, channel, object, value, onChange, none }: { v: View; channel: string; object?: string; value: string; onChange: (next: string) => void; none: string }) {
  const live = v.data.campaigns.filter((c) => c.archivedAt === null && c.channel === channel && (!object || c.object === object));
  return <select className="cd-select" value={value} onChange={(event) => onChange(event.target.value)} disabled={!channel}><option value="">{none}</option>{live.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>;
}
function CurrencyFields({ v, currency, setCurrency, amount, setAmount, signed, disabled }: { v: View; currency: Currency; setCurrency: (c: Currency) => void; amount: string; setAmount: (a: string) => void; signed?: boolean; disabled?: boolean }) {
  return (
    <div className="cd-mkt__row">
      <Field label={v.x.form.amount}><input inputMode="decimal" value={amount} disabled={disabled} required={!disabled} pattern={signed ? "[-−]?[0-9  .,]+" : "[0-9  .,]+"} onChange={(event) => setAmount(event.target.value)} /></Field>
      <Field label={v.x.form.currency}><select className="cd-select" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}><option value="MDL">MDL</option><option value="EUR">EUR</option></select></Field>
    </div>
  );
}
function FxFields({ v, fxRate, setFxRate, fxOn, setFxOn, max }: { v: View; fxRate: string; setFxRate: (s: string) => void; fxOn: string; setFxOn: (s: string) => void; max: string }) {
  return (
    <>
      <div className="cd-mkt__row">
        <Field label={v.x.ledger.fxRate} optional={v.x.form.optional}><input inputMode="decimal" value={fxRate} placeholder="19,8512" onChange={(event) => setFxRate(event.target.value)} /></Field>
        <Field label={v.x.ledger.fxOn} optional={v.x.form.optional}><input type="date" value={fxOn} max={max} required={Boolean(fxRate.trim())} onChange={(event) => setFxOn(event.target.value)} /></Field>
      </div>
      <p className="cd-mkt__hint">{v.x.ledger.fxHint}</p>
    </>
  );
}
const fxBody = (currency: Currency, fxRate: string, fxOn: string) => (currency === "EUR" && fxRate.trim() ? { fxRate: fxRate.trim(), fxOn } : {});

function CampaignDrawer({ v, campaign, busy, error, onClose, onSubmit }: EditorProps & { campaign: Campaign | null; onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, objectName, data, ctx } = v;
  // a manager with mkt.draft (no mkt.prepare): a draft only, only for the objects assigned to them, no advert code — the administrator
  // reviews, adds the code and activates (OWNER approval model 09.12.2026); the server refuses anything else with its own code
  const drafter = !data.can.prepare;
  const objects = drafter ? OBJECTS.filter((o) => ctx.actor.properties.includes(o)) : OBJECTS;
  const [channel, setChannel] = useState<MktChannel>(campaign?.channel ?? "999");
  const [object, setObject] = useState(campaign?.object ?? (drafter ? objects[0] ?? "" : "moscova-20"));
  const [name, setName] = useState(campaign?.name ?? "");
  const [status, setStatus] = useState<MktCampaignStatus>(campaign?.status ?? (drafter ? "draft" : "planned"));
  const [startsOn, setStartsOn] = useState(campaign?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(campaign?.endsOn ?? "");
  const [ref, setRef] = useState(campaign?.externalRef ?? "");
  const [note, setNote] = useState(campaign?.note ?? "");
  const body = drafter
    ? { name: name.trim(), status: "draft", startsOn: startsOn || null, endsOn: endsOn || null, note: note.trim() }
    : { name: name.trim(), status, startsOn: startsOn || null, endsOn: endsOn || null, externalRef: ref.trim() || null, note: note.trim() };
  if (drafter && !campaign && !objects.length) return <Drawer title={x.campaigns.createDraft} kicker={x.campaigns.title} onClose={onClose}><Empty text={x.campaigns.noObjects} icon="lock" /></Drawer>;
  return (
    <Drawer title={campaign ? campaign.name : drafter ? x.campaigns.createDraft : x.campaigns.create} kicker={x.campaigns.title} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit(campaign ? body : { ...body, channel, object }))}>
        <Problem text={error} />
        {drafter ? <Band icon="shield">{x.campaigns.draftRule}</Band> : null}
        <div className="cd-mkt__row">
          <Field label={x.campaigns.channel}><select className="cd-select" value={channel} disabled={Boolean(campaign)} onChange={(event) => setChannel(event.target.value as MktChannel)}>{CHANNELS.map((c) => <option key={c} value={c}>{x.channel[c]}</option>)}</select></Field>
          <Field label={x.campaigns.object}><select className="cd-select" value={object} disabled={Boolean(campaign)} onChange={(event) => setObject(event.target.value)}>{(campaign ? [campaign.object] : objects).map((o) => <option key={o} value={o}>{objectName(o)}</option>)}</select></Field>
        </div>
        {campaign ? <p className="cd-mkt__hint">{x.campaigns.fixed}</p> : null}
        <Field label={x.campaigns.name}><input value={name} maxLength={120} required onChange={(event) => setName(event.target.value)} /></Field>
        <Field label={x.campaigns.status} hint={drafter ? x.campaigns.draftNote : campaign?.status === "draft" ? x.campaigns.activateHint : undefined}>
          <select className="cd-select" value={drafter ? "draft" : status} disabled={drafter} onChange={(event) => setStatus(event.target.value as MktCampaignStatus)}>{(drafter ? (["draft"] as MktCampaignStatus[]) : STATUSES).map((s) => <option key={s} value={s}>{x.campaigns.status2[s]}</option>)}</select>
        </Field>
        <div className="cd-mkt__row">
          <Field label={x.campaigns.startsOn} optional={x.form.optional}><input type="date" value={startsOn} max={endsOn || undefined} onChange={(event) => setStartsOn(event.target.value)} /></Field>
          <Field label={x.campaigns.endsOn} optional={x.form.optional}><input type="date" value={endsOn} min={startsOn || undefined} onChange={(event) => setEndsOn(event.target.value)} /></Field>
        </div>
        {drafter ? null : <Field label={x.campaigns.code} optional={x.form.optional} hint={channel === "999" ? x.campaigns.codeHint999 : x.campaigns.codeHint}><input value={ref} maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{0,59}" onChange={(event) => setRef(event.target.value)} /></Field>}
        <Field label={x.campaigns.note} optional={x.form.optional}><textarea value={note} maxLength={300} rows={2} onChange={(event) => setNote(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={campaign ? x.form.save : x.form.create} onClose={onClose} disabled={!name.trim()} />
      </form>
    </Drawer>
  );
}

function Confirm({ title, text, x, busy, error, onClose, onConfirm }: { title: string; text: string; x: MktText; busy: boolean; error: string | null; onClose: () => void; onConfirm: () => void }) {
  return (
    <Drawer title={title} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(onConfirm)}>
        <Problem text={error} />
        <p className="cd-muted cd-muted--top">{text}</p>
        <Actions x={x} busy={busy} label={x.form.confirm} onClose={onClose} />
      </form>
    </Drawer>
  );
}

function AttributionDrawer({ v, busy, error, onClose, onSubmit }: EditorProps & { onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, ctx } = v;
  const clients = useMemo(() => [...ctx.state.clients].sort((a, b) => clientTitle(a).localeCompare(clientTitle(b))), [ctx.state.clients]);
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [channel, setChannel] = useState<MktAttrChannel>("linkedin");
  const [campaignId, setCampaignId] = useState("");
  const [reason, setReason] = useState("");
  const ownChannel = channel === "direct" || channel === "unknown";
  if (!clients.length) return <Drawer title={x.attribution.drawer} onClose={onClose}><Empty text={x.attribution.noClients} icon="users" /></Drawer>;
  return (
    <Drawer title={x.attribution.drawer} kicker={x.attribution.title} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ clientId, channel, campaignId: ownChannel ? null : campaignId || null, ...(reason.trim() ? { reason: reason.trim() } : {}) }))}>
        <Problem text={error} />
        <p className="cd-muted cd-muted--top">{x.attribution.note}</p>
        <Field label={x.attribution.client}><select className="cd-select" value={clientId} onChange={(event) => setClientId(event.target.value)}>{clients.map((c) => <option key={c.id} value={c.id}>{clientTitle(c)}</option>)}</select></Field>
        <div className="cd-mkt__row">
          <Field label={x.attribution.channel}><select className="cd-select" value={channel} onChange={(event) => { setChannel(event.target.value as MktAttrChannel); setCampaignId(""); }}>{ATTR_CHANNELS.map((c) => <option key={c} value={c}>{x.channel[c]}</option>)}</select></Field>
          {ownChannel ? null : <Field label={x.attribution.campaign} optional={x.form.optional}><CampaignSelect v={v} channel={channel} value={campaignId} onChange={setCampaignId} none={x.attribution.campaignNone} /></Field>}
        </div>
        <Field label={x.attribution.reason} hint={x.attribution.reasonHint} optional={x.form.optional}><textarea value={reason} maxLength={300} rows={2} onChange={(event) => setReason(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.form.save} onClose={onClose} disabled={!clientId} />
      </form>
    </Drawer>
  );
}

function BudgetDrawer({ v, busy, error, onClose, onSubmit }: EditorProps & { onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, data, objectName } = v;
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [object, setObject] = useState("");
  const [currency, setCurrency] = useState<Currency>("MDL");
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState(data.period.today);
  const [to, setTo] = useState("");
  const [turbo, setTurbo] = useState(false);
  const [note, setNote] = useState("");
  const rules = { autoRenew: false, ...(turbo ? { turboWeek1: true } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
  return (
    <Drawer title={x.budgets.create} kicker={x.budgets.title} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ name: name.trim(), channel: channel || null, campaignId: campaignId || null, object: object || null, currency, amount, periodFrom: from, periodTo: to, rules }))}>
        <Problem text={error} />
        <p className="cd-mkt__hint">{x.budgets.rule}</p>
        <Field label={x.budgets.name}><input value={name} maxLength={120} required onChange={(event) => setName(event.target.value)} /></Field>
        <div className="cd-mkt__row">
          <Field label={x.form.channel}><ChannelSelect x={x} value={channel} all={x.budgets.channelAll} onChange={(next) => { setChannel(next); setCampaignId(""); }} /></Field>
          <Field label={x.form.object}><select className="cd-select" value={object} onChange={(event) => { setObject(event.target.value); setCampaignId(""); }}><option value="">{x.budgets.objectAll}</option>{OBJECTS.map((o) => <option key={o} value={o}>{objectName(o)}</option>)}</select></Field>
        </div>
        <Field label={x.form.campaign} optional={x.form.optional}><CampaignSelect v={v} channel={channel} object={object || undefined} value={campaignId} onChange={setCampaignId} none={x.budgets.campaignAll} /></Field>
        <CurrencyFields v={v} currency={currency} setCurrency={setCurrency} amount={amount} setAmount={setAmount} />
        <div className="cd-mkt__row">
          <Field label={x.budgets.from}><input type="date" value={from} max={to || undefined} required onChange={(event) => setFrom(event.target.value)} /></Field>
          <Field label={x.budgets.to}><input type="date" value={to} min={from || undefined} required onChange={(event) => setTo(event.target.value)} /></Field>
        </div>
        <label className="cd-switch cd-switch--inline">
          <input type="checkbox" checked={turbo} onChange={(event) => setTurbo(event.target.checked)} />
          <span className="cd-switch__track" aria-hidden="true"><span /></span>
          <span className="cd-switch__text"><b>{x.budgets.turbo}</b><span>{x.budgets.turboHint}</span></span>
        </label>
        <p className="cd-mkt__hint"><Icon name="lock" size={14} /> {x.budgets.autoRenew}.</p>
        <Field label={x.budgets.rulesNote} optional={x.form.optional}><textarea value={note} maxLength={300} rows={2} onChange={(event) => setNote(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.budgets.create} onClose={onClose} disabled={!name.trim() || !amount.trim() || !from || !to} />
      </form>
    </Drawer>
  );
}

function ApproveDrawer({ v, budget, busy, error, onClose, onSubmit }: EditorProps & { budget: Budget; onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, n, fmt, data } = v;
  const [decidedBy, setDecidedBy] = useState("OWNER");
  const [decidedOn, setDecidedOn] = useState(data.period.today);
  const [basis, setBasis] = useState("");
  const amount = n.money(budget.amountMinor, budget.currency);
  return (
    <Drawer title={x.budgets.approve} kicker={budget.name} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ version: budget.version, confirm: budget.amountMinor, decidedBy: decidedBy.trim(), decidedOn, basis: basis.trim() }))}>
        <Problem text={error} />
        <p className="cd-mkt__amount">{amount}</p>
        <p className="cd-muted cd-muted--top">{fmt.dayNumeric(budget.periodFrom)} — {fmt.dayNumeric(budget.periodTo)} · {x.budgets.confirm(amount)}</p>
        <Band icon="shield">{x.budgets.noPay}</Band>
        <div className="cd-mkt__row">
          <Field label={x.budgets.decidedBy}><input value={decidedBy} maxLength={80} required onChange={(event) => setDecidedBy(event.target.value)} /></Field>
          <Field label={x.budgets.decidedOn}><input type="date" value={decidedOn} max={data.period.today} required onChange={(event) => setDecidedOn(event.target.value)} /></Field>
        </div>
        <Field label={x.budgets.basis}><textarea value={basis} maxLength={300} rows={2} required onChange={(event) => setBasis(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.budgets.approve} onClose={onClose} disabled={!decidedBy.trim() || !basis.trim() || !decidedOn} />
      </form>
    </Drawer>
  );
}

function RevokeDrawer({ v, budget, busy, error, onClose, onSubmit }: EditorProps & { budget: Budget; onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, data } = v;
  const approved = budget.status === "approved";
  const [note, setNote] = useState("");
  const [decidedOn, setDecidedOn] = useState(data.period.today);
  const title = approved ? x.budgets.revokeApproved : x.budgets.revokeProposal;
  return (
    <Drawer title={title} kicker={budget.name} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ version: budget.version, note: note.trim(), ...(approved ? { decidedOn } : {}) }))}>
        <Problem text={error} />
        {approved ? <Field label={x.budgets.decidedOn}><input type="date" value={decidedOn} max={data.period.today} required onChange={(event) => setDecidedOn(event.target.value)} /></Field> : null}
        <Field label={x.budgets.reason}><textarea value={note} maxLength={300} rows={2} required onChange={(event) => setNote(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={title} onClose={onClose} disabled={!note.trim()} />
      </form>
    </Drawer>
  );
}

function LedgerDrawer({ v, busy, error, onClose, onSubmit }: EditorProps & { onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, data } = v;
  const [requestKey] = useState(newKey);
  const [kind, setKind] = useState<Exclude<MktLedgerKind, "reversal">>("spend");
  const [channel, setChannel] = useState<MktChannel>("999");
  const [campaignId, setCampaignId] = useState("");
  const [currency, setCurrency] = useState<Currency>("MDL");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(data.period.today);
  const [fxRate, setFxRate] = useState("");
  const [fxOn, setFxOn] = useState(data.period.today);
  const [extKey, setExtKey] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [goOn, setGoOn] = useState("");
  const [goBasis, setGoBasis] = useState("");
  // a top-up, a commitment and a spend above zero rest on the OWNER's GO (date + basis); zero spend and the other kinds need none
  const goKind = GO_KINDS.has(kind);
  const zero = /^[0\s.,]+$/.test(amount.trim());
  const goNeeded = goKind && !zero;
  const goGiven = goKind && Boolean(goOn || goBasis.trim());
  const goMax = occurredOn && occurredOn < data.period.today ? occurredOn : data.period.today;
  const noCampaign = kind === "balance" || kind === "topup";
  // the 999.md balance is the 999 module's own reading — never typed (the server refuses it as well)
  const exclude: MktChannel[] = kind === "balance" ? ["999"] : [];
  const pick = (next: Exclude<MktLedgerKind, "reversal">) => { setKind(next); setCampaignId(""); if (next === "balance" && channel === "999") setChannel("linkedin"); };
  const body = {
    kind, channel, ...(noCampaign || !campaignId ? {} : { campaignId }), currency, amount, occurredOn, ...fxBody(currency, fxRate, fxOn),
    ...(extKey.trim() ? { extKey: extKey.trim() } : {}), ...(ref.trim() ? { ref: ref.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}), requestKey,
    ...(goGiven ? { goOn, goBasis: goBasis.trim() } : {}),
  };
  return (
    <Drawer title={x.ledger.record} kicker={x.ledger.title} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit(body))}>
        <Problem text={error} />
        <Field label={x.ledger.operation} hint={x.ledger.kindHint[kind]}><select className="cd-select" value={kind} onChange={(event) => pick(event.target.value as Exclude<MktLedgerKind, "reversal">)}>{KINDS.map((k) => <option key={k} value={k}>{x.ledger.kind[k]}</option>)}</select></Field>
        <div className="cd-mkt__row">
          <Field label={x.form.channel}><ChannelSelect x={x} value={channel} exclude={exclude} onChange={(next) => { setChannel(next as MktChannel); setCampaignId(""); }} /></Field>
          {noCampaign ? null : <Field label={x.form.campaign} optional={x.form.optional}><CampaignSelect v={v} channel={channel} value={campaignId} onChange={setCampaignId} none={x.ledger.campaignNone} /></Field>}
        </div>
        <CurrencyFields v={v} currency={currency} setCurrency={setCurrency} amount={amount} setAmount={setAmount} />
        <Field label={x.ledger.occurredOn}><input type="date" value={occurredOn} required onChange={(event) => setOccurredOn(event.target.value)} /></Field>
        {currency === "EUR" ? <FxFields v={v} fxRate={fxRate} setFxRate={setFxRate} fxOn={fxOn} setFxOn={setFxOn} max={occurredOn} /> : null}
        {goKind ? (
          <>
            <div className="cd-mkt__row">
              <Field label={x.ledger.goOn} optional={goNeeded ? undefined : x.form.optional}><input type="date" value={goOn} max={goMax} required={goNeeded || goGiven} onChange={(event) => setGoOn(event.target.value)} /></Field>
              <Field label={x.ledger.goBasis} optional={goNeeded ? undefined : x.form.optional}><input value={goBasis} maxLength={300} minLength={3} required={goNeeded || goGiven} onChange={(event) => setGoBasis(event.target.value)} /></Field>
            </div>
            <p className="cd-mkt__hint">{x.ledger.goHint}</p>
          </>
        ) : null}
        <div className="cd-mkt__row">
          <Field label={x.ledger.extKey} optional={x.form.optional} hint={x.ledger.extKeyHint}><input value={extKey} maxLength={100} onChange={(event) => setExtKey(event.target.value)} /></Field>
          <Field label={x.ledger.ref} optional={x.form.optional}><input value={ref} maxLength={80} onChange={(event) => setRef(event.target.value)} /></Field>
        </div>
        <Field label={x.ledger.note} optional={x.form.optional}><textarea value={note} maxLength={300} rows={2} onChange={(event) => setNote(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.form.record} onClose={onClose} disabled={!amount.trim() || !occurredOn || ((goNeeded || goGiven) && (!goOn || goBasis.trim().length < 3))} />
      </form>
    </Drawer>
  );
}

function ReverseDrawer({ v, entry, busy, error, onClose, onSubmit }: EditorProps & { entry: Entry; onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, n, fmt } = v;
  const [note, setNote] = useState("");
  const what = `${x.ledger.kind[entry.kind]} · ${x.channel[entry.channel]} · ${n.money(entry.amountMinor, entry.currency)} · ${fmt.dayNumeric(entry.occurredOn)}`;
  return (
    <Drawer title={x.ledger.reverseTitle} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ confirm: entry.id, note: note.trim() }))}>
        <Problem text={error} />
        <p className="cd-muted cd-muted--top">{x.ledger.reverseAsk(what)}</p>
        <Field label={x.ledger.reverseNote}><textarea value={note} maxLength={300} rows={2} required onChange={(event) => setNote(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.ledger.reverse} onClose={onClose} disabled={!note.trim()} />
      </form>
    </Drawer>
  );
}

function FigureDrawer({ v, deals, preset, busy, error, onClose, onSubmit }: EditorProps & { deals: Deal[]; preset: Deal | null; onSubmit: (body: Record<string, unknown>) => void }) {
  const { x, data, ctx } = v;
  const [requestKey] = useState(newKey);
  const [dealId, setDealId] = useState(preset?.opportunityId ?? deals[0]?.opportunityId ?? "");
  const [measure, setMeasure] = useState<MktMeasure>("contract_rent_12m");
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [amount, setAmount] = useState("");
  const [missing, setMissing] = useState(false);
  const [asOf, setAsOf] = useState(data.period.today);
  const [fxRate, setFxRate] = useState("");
  const [fxOn, setFxOn] = useState(data.period.today);
  const [basis, setBasis] = useState("");
  const signed = measure === "forecast_margin" || measure === "actual_margin";
  const label = (d: Deal) => {
    const client = ctx.state.clients.find((c) => c.id === d.clientId);
    return `${propertyName(d.property)}${d.unit ? ` · ${d.unit}` : ""}${client ? ` · ${clientTitle(client)}` : ""}`;
  };
  return (
    <Drawer title={x.results.drawer} kicker={x.results.deals} onClose={onClose}>
      <form className="cd-form" onSubmit={submitting(() => onSubmit({ opportunityId: dealId, measure, currency, amount: missing ? null : amount, asOf, ...(missing ? {} : fxBody(currency, fxRate, fxOn)), basis: basis.trim(), requestKey }))}>
        <Problem text={error} />
        <Field label={x.results.deal}><select className="cd-select" value={dealId} onChange={(event) => setDealId(event.target.value)}>{deals.map((d) => <option key={d.opportunityId} value={d.opportunityId}>{label(d)}</option>)}</select></Field>
        <Field label={x.results.measures} hint={signed ? x.results.signedHint : undefined}><select className="cd-select" value={measure} onChange={(event) => setMeasure(event.target.value as MktMeasure)}>{MEASURES.map((m) => <option key={m} value={m}>{x.results.measure[m]}</option>)}</select></Field>
        <label className="cd-switch cd-switch--inline">
          <input type="checkbox" checked={missing} onChange={(event) => setMissing(event.target.checked)} />
          <span className="cd-switch__track" aria-hidden="true"><span /></span>
          <span className="cd-switch__text"><b>{x.results.noData}</b></span>
        </label>
        <CurrencyFields v={v} currency={currency} setCurrency={setCurrency} amount={amount} setAmount={setAmount} signed={signed} disabled={missing} />
        <Field label={x.results.asOf}><input type="date" value={asOf} required onChange={(event) => setAsOf(event.target.value)} /></Field>
        {currency === "EUR" && !missing ? <FxFields v={v} fxRate={fxRate} setFxRate={setFxRate} fxOn={fxOn} setFxOn={setFxOn} max={asOf} /> : null}
        <Field label={x.results.basisField}><textarea value={basis} maxLength={300} rows={2} required onChange={(event) => setBasis(event.target.value)} /></Field>
        <Actions x={x} busy={busy} label={x.form.record} onClose={onClose} disabled={!dealId || !basis.trim() || (!missing && !amount.trim())} />
      </form>
    </Drawer>
  );
}
