"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { clientTitle, propertyLabel, propertyName, useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { useMktText, type MktAttrChannel, type MktCampaignStatus, type MktChannel, type MktLedgerKind, type MktMeasure, type MktMode, type MktTab, type MktText } from "@/components/commercial-desk/marketing-text";
import { Chip, Empty, Kpi, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { deskRequest, serverMode, type DeskAnswer } from "@/components/visit-planner/remote";
import { useQueryParam } from "@/components/commercial-desk/nav-state";

/** the tabs of the section — the tab lives in the address (?tab=budgets#marketing, Desk v2 · V2-1); a hidden tab falls back to the overview */
const MKT_TABS: readonly MktTab[] = ["overview", "campaigns", "funnel", "budgets", "ledger", "results", "journal"];

/**
 * COMMERCIAL DESK — «Маркетинг и финансы» (OWNER directive 09.12.2026 «MARKETING MANAGEMENT + FINANCIAL CONTROL», the OWNER's answers
 * O1–O7). One registry of every advertising channel with its REAL mode, the campaigns tied to the properties, the attribution of the
 * period's enquiries with their funnel and, only for the roles with fin.read, the money: balances, top-ups, spend, commitments, budgets,
 * the append-only ledger and the results of won deals. Everything is decided by the server (server/assistant/src/visits/marketing.ts) — the
 * cabinet only shows its answer and offers the actions its «can» allows; the server checks the same rights on every request.
 * Rules kept on screen: a figure the server does not know is «—» with its reason, never 0; MDL and EUR are shown apart, a total only at the
 * NBM rate recorded with each EUR transaction; an ad view is never a viewing of the premises; a balance is not permission to spend; an
 * approved budget permits no paid operation; nothing here pays, renews or calls a platform. The demonstration shows no figures (no seed):
 * the section works only with the server and the module switched on.
 */
type Currency = "MDL" | "EUR";
type Basis = "manual" | "utm" | "auto";
type Funnel = { leads: number; qualified: number; viewingsScheduled: number; viewingsHeld: number; negotiations: number; won: number; lost: number };
type Figure = { value: number | null; currency: Currency | null; basis: "original" | "nbm" | null; reason: string | null; have?: number; of?: number };
type Money = { byCurrency: { currency: Currency; amountMinor: number }[]; consolidatedMdl: number | null; missingRate: number } | null;
type Campaign = {
  id: string; channel: MktChannel; object: string; name: string; status: MktCampaignStatus; startsOn: string | null; endsOn: string | null; externalRef: string | null;
  viewsBase: number | null; viewsBaseAt: number | null; note: string | null; version: number; createdBy: string; createdAt: number; updatedAt: number; archivedAt: number | null;
};
type ChannelRow = {
  id: MktChannel; mode: MktMode; leadsFrom: "auto" | "utm" | "manual"; utmPending: boolean; campaigns: number;
  detail: { okAt?: number | null; paidWrites?: boolean; status?: string; ga4?: string; utm?: string };
};
type CostKey = "perEnquiry" | "perQualified" | "perViewingScheduled" | "perViewingHeld" | "perNegotiation" | "cac";
type ResultKey = "contractRent12m" | "forecastMargin" | "actualRevenue" | "actualMargin" | "marketingCosts" | "resultAfterMarketing" | "marketingCostRatio" | "cac" | "romiForecast" | "romiActual" | "paybackMonths";
type Results = Record<ResultKey, Figure> & { deals: number };
type Budget = {
  id: string; name: string; channel: MktChannel | null; campaignId: string | null; object: string | null; currency: Currency; amountMinor: number; periodFrom: string; periodTo: string;
  rules: { turboWeek1?: boolean; autoRenew?: false; note?: string } | null; status: "proposed" | "approved" | "revoked"; version: number;
  proposedName: string | null; proposedAt: number; decisionBy: string | null; decisionOn: string | null; decisionBasis: string | null; revokeNote: string | null; revokeOn: string | null;
  spent: number | null; committed: number | null; remainder: number | null; forecast: number | null; days: { total: number; elapsed: number }; otherCurrency: boolean; over: boolean; forecastOver: boolean;
};
type Entry = {
  id: string; kind: MktLedgerKind; channel: MktChannel; campaignId: string | null; currency: Currency; amountMinor: number; occurredOn: string; fxRateE4: number | null; fxOn: string | null;
  source: string; extKey: string | null; ref: string | null; note: string | null; reversesId: string | null; reversedBy: string | null; byName: string | null; createdAt: number;
  /** the OWNER's GO that the movement rests on (required for a top-up, a commitment and a spend above zero) */
  goOn?: string | null; goBasis?: string | null;
};
type DealFigure = { amountMinor: number; currency: Currency; asOf: string; fxRateE4: number | null; fxOn: string | null; basis: string; at: number } | null;
type Deal = { opportunityId: string; clientId: string; property: string; unit: string | null; closedAt: number | null; channel: MktAttrChannel; campaignId: string | null; basis: Basis; figures: Record<MktMeasure, DealFigure>; corrections: number };
type Finance = {
  channels: { channel: MktChannel; spend: Money; topups: Money; commitmentsOpen: Money; balance: { amountMinor: number; currency: Currency; at: number | null; on: string | null; source: "api" | "manual" } | null; costs: Record<CostKey, Figure>; results: Results }[];
  campaigns: {
    campaignId: string; spend: Money; adViews: { count: number; from: number | null; to: number | null } | null; perAdView: Figure;
    /** LinkedIn only: the Page's impressions and clicks for the campaign key, and the spend per click and per thousand impressions */
    impressions?: number | null; clicks?: number | null; perClick?: Figure; perMille?: Figure;
  }[];
  totals: { spend: Money; topups: Money; commitmentsOpen: Money; costs: Record<CostKey, Figure>; results: Results };
  deals: Deal[]; budgets: Budget[]; ledger: Entry[]; ledgerTruncated: boolean;
};
type MktState = {
  period: { from: string; to: string; days: number; today: string };
  /** prepare = the administrator's campaigns; draft = a manager's own drafts for the assigned objects; attribute = the source of a card held in full */
  can: { prepare: boolean; draft?: boolean; attribute?: boolean; finance: boolean; record: boolean; approve: boolean };
  channels: ChannelRow[];
  campaigns: Campaign[];
  attribution: { rows: (Funnel & { channel: MktAttrChannel; object: string | null; campaignId: string | null })[]; byChannel: (Funnel & { channel: MktAttrChannel })[]; bases: Record<Basis, number>; corrected?: number; utm: boolean; truncated: boolean };
  own: Funnel;
  journal: { at: number; action: string; detail: string; staffName: string | null }[];
  finance?: Finance;
};
type Range = { from: string; to: string };
type Open =
  | { kind: "campaign"; campaign: Campaign | null } | { kind: "archive"; campaign: Campaign } | { kind: "attribution" }
  | { kind: "budget" } | { kind: "approve"; budget: Budget } | { kind: "revoke"; budget: Budget }
  | { kind: "ledger" } | { kind: "reverse"; entry: Entry } | { kind: "figure"; deal: Deal | null };

const CHANNELS: MktChannel[] = ["999", "linkedin", "google_ads", "facebook", "instagram", "site", "organic", "email", "outdoor", "other"];
/** the values of a client's source: the channels and «direct» / «unknown» (an employee's own choice — no campaign, no spend) */
const ATTR_CHANNELS: MktAttrChannel[] = [...CHANNELS, "direct", "unknown"];
const STATUSES: MktCampaignStatus[] = ["draft", "planned", "active", "paused", "finished", "cancelled"];
const KINDS: Exclude<MktLedgerKind, "reversal">[] = ["spend", "topup", "commitment", "release", "refund", "balance"];
/** the movements of money that need the OWNER's GO above zero (r4) — an approved budget never stands in for it */
const GO_KINDS: ReadonlySet<MktLedgerKind> = new Set(["spend", "topup", "commitment"]);
const MEASURES: MktMeasure[] = ["contract_rent_12m", "forecast_margin", "actual_revenue", "actual_margin"];
const FUNNEL: (keyof Funnel)[] = ["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won", "lost"];
const COSTS: CostKey[] = ["perEnquiry", "perQualified", "perViewingScheduled", "perViewingHeld", "perNegotiation", "cac"];
const RESULTS: ResultKey[] = ["contractRent12m", "forecastMargin", "actualRevenue", "actualMargin", "marketingCosts", "resultAfterMarketing", "marketingCostRatio", "cac", "romiForecast", "romiActual", "paybackMonths"];
const RATIOS: ReadonlySet<ResultKey> = new Set(["marketingCostRatio", "romiForecast", "romiActual"]);
const OBJECTS = ["brand", ...Object.keys(propertyLabel)];
const MODE_TONE: Record<MktMode, [Tone, IconName]> = { api: ["success", "checkCircle"], api_error: ["attention", "alert"], unverified: ["pending", "hourglass"], manual: ["info", "note"], off: ["neutral", "ban"] };
const BUDGET_TONE: Record<Budget["status"], [Tone, IconName]> = { proposed: ["pending", "hourglass"], approved: ["success", "checkCircle"], revoked: ["neutral", "xCircle"] };
const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

/** the number formats of the section in the Desk's language: money from minor units, percentages, the NBM rate */
function useNumbers(fmt: Fmt) {
  return useMemo(() => {
    const amount = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const percent = new Intl.NumberFormat(fmt.intl, { style: "percent", maximumFractionDigits: 2 });
    const rate = new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    const tenth = new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 1 });
    return {
      money: (minor: number, currency: string) => `${amount.format(minor / 100)} ${currency}`,
      percent: (value: number) => percent.format(value),
      rate: (e4: number) => rate.format(e4 / 10000),
      tenth: (value: number) => tenth.format(value),
    };
  }, [fmt.intl]);
}
type Numbers = ReturnType<typeof useNumbers>;

export function Marketing({ ctx }: { ctx: Ctx }) {
  const x = useMktText();
  const fmt = useFmt();
  const n = useNumbers(fmt);
  const [data, setData] = useState<MktState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [applied, setApplied] = useState<Range | null>(null);
  const [draft, setDraft] = useState<Range | null>(null);
  const [tab, setTab] = useQueryParam<MktTab>("tab", MKT_TABS, "overview");
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // the state is set only by the answer (.then — never synchronously in the effect; react-hooks/set-state-in-effect reads an async body as such)
  const load = useCallback(() => {
    if (!serverMode) return Promise.resolve();
    const query = applied ? `?from=${applied.from}&to=${applied.to}` : "";
    return deskRequest<MktState>("GET", `/v1/desk/marketing${query}`, undefined, x.stepUp).then((answer) => {
      if ("data" in answer) { setData(answer.data); setProblem(null); setDraft((current) => current ?? { from: answer.data.period.from, to: answer.data.period.to }); }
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
    setBusy(true); setFormError(null); setNotice(null);
    void deskRequest<unknown>(method, path, body, x.stepUp, (again) => finish(again, ok)).then((answer) => finish(answer, ok));
  }, [finish, x.stepUp]);
  const close = useCallback(() => { setOpen(null); setFormError(null); }, []);

  if (!serverMode) return <><PageHead title={x.title} lead={x.leadNoFinance} /><Empty text={x.demoOnly} icon="lock" /></>;
  if (!data) {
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
  const view: View = { x, fmt, n, ctx, data, finance, campaignName, objectName, setOpen };

  return (
    <>
      <PageHead title={x.title} lead={finance ? x.lead : x.leadNoFinance}>
        <form className="cd-mkt__period" onSubmit={(event) => { event.preventDefault(); if (draft) setApplied({ ...draft }); }}>
          <label className="cd-field"><span className="cd-field__label">{x.period.from}</span><input type="date" value={draft?.from ?? ""} max={draft?.to} required onChange={(event) => setDraft((d) => ({ from: event.target.value, to: d?.to ?? data.period.to }))} /></label>
          <label className="cd-field"><span className="cd-field__label">{x.period.to}</span><input type="date" value={draft?.to ?? ""} min={draft?.from} required onChange={(event) => setDraft((d) => ({ from: d?.from ?? data.period.from, to: event.target.value }))} /></label>
          <button type="submit" className="cd-btn is-sm">{x.period.apply}</button>
          <button type="button" className="cd-iconbtn" onClick={() => void load()} aria-label={x.refresh} title={x.refresh}><Icon name="clock" size={18} /></button>
        </form>
      </PageHead>
      {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{x.error(problem)}</span></p> : null}
      {notice ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{notice}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setNotice(null)}>×</button></p> : null}
      <nav className="cd-tabs cd-tabs--scroll" aria-label={x.tabsLabel}>
        {tabs.map((key) => <button key={key} type="button" aria-current={current === key ? "page" : undefined} className={current === key ? "is-current" : undefined} onClick={() => setTab(key)}>{x.tabs[key]}</button>)}
      </nav>
      <p className="cd-muted">{fmt.dayNumeric(data.period.from)} — {fmt.dayNumeric(data.period.to)} · {x.period.days(data.period.days)}</p>

      {current === "overview" ? <Overview v={view} />
        : current === "campaigns" ? <Campaigns v={view} />
        : current === "funnel" ? <FunnelTab v={view} />
        : current === "budgets" && finance ? <Budgets v={view} finance={finance} />
        : current === "ledger" && finance ? <Ledger v={view} finance={finance} />
        : current === "results" && finance ? <ResultsTab v={view} finance={finance} />
        : <Journal v={view} />}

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
};

/* ---------------- figures and money ---------------- */
/** a figure the server computed: «—» while it is null (its reason goes to the note), money or a ratio otherwise */
const figureText = (n: Numbers, f: Figure, ratio = false) => (f.value === null ? "—" : ratio ? n.percent(f.value) : n.money(f.value, f.currency ?? "MDL"));
const figureNote = (x: MktText, f: Figure, extra?: string) => {
  const why = f.value === null ? (f.reason === "insufficient_data" && f.of ? x.insufficient(f.have ?? 0, f.of) : f.reason ? x.reason[f.reason] ?? f.reason : "") : f.basis === "nbm" ? x.basisNbm : "";
  return [extra, why].filter(Boolean).join(" · ") || undefined;
};
function MoneyCell({ v, money }: { v: View; money: Money }) {
  if (!money) return <span className="cd-mkt__num" aria-label={v.x.reason.no_spend}>—</span>;
  return (
    <span className="cd-mkt__lines">
      {money.byCurrency.map((item) => <span key={item.currency} className="cd-mkt__num">{v.n.money(item.amountMinor, item.currency)}</span>)}
      {money.byCurrency.length > 1 ? <span className="cd-mkt__sub">{money.consolidatedMdl !== null ? v.x.ledger.consolidated(v.n.money(money.consolidatedMdl, "MDL")) : v.x.ledger.missingRate(money.missingRate)}</span> : null}
    </span>
  );
}
/** a single money total for a Kpi: one currency as it is, several as the NBM consolidation (or «—» without the rate) */
const moneyKpi = (n: Numbers, money: Money) => {
  if (!money) return "—";
  if (money.byCurrency.length === 1) return n.money(money.byCurrency[0].amountMinor, money.byCurrency[0].currency);
  return money.consolidatedMdl === null ? "—" : n.money(money.consolidatedMdl, "MDL");
};
function Band({ icon = "note", tone, children }: { icon?: IconName; tone?: "warn"; children: ReactNode }) {
  return <p className={`cd-band${tone ? ` cd-band--${tone}` : " cd-band--quiet"}`}><Icon name={icon} size={16} /><span>{children}</span></p>;
}

/* ---------------- overview ---------------- */
function Overview({ v }: { v: View }) {
  const { x, fmt, n, data, finance, ctx } = v;
  const all = data.attribution.byChannel.reduce<Funnel>((sum, row) => { for (const k of FUNNEL) sum[k] += row[k]; return sum; }, { leads: 0, qualified: 0, viewingsScheduled: 0, viewingsHeld: 0, negotiations: 0, won: 0, lost: 0 });
  const leadsOf = (channel: MktChannel) => data.attribution.byChannel.find((row) => row.channel === channel)?.leads ?? 0;
  const detailOf = (row: ChannelRow): string[] => {
    if (row.id === "999") return [row.detail.okAt ? x.detail.read999(fmt.stamp(ctx.state, row.detail.okAt)) : x.detail.never999, row.detail.paidWrites ? x.detail.paidOn : x.detail.paidOff];
    if (row.id === "linkedin") return [row.mode === "api" ? x.detail.liApi : x.detail.liManual];
    if (row.id === "site") return [x.detail.ga4, x.detail.utm[row.detail.utm ?? "privacy_check"] ?? ""];
    return [];
  };
  return (
    <>
      <div className="cd-mkt__bands">
        <Band icon="shield">{x.fixed}</Band>
        {finance ? <Band icon="note">{x.moneyApart}</Band> : null}
      </div>
      {finance ? (
        <div className="cd-kpis cd-kpis--three">
          <Kpi icon="chart" label={x.col.spend} value={moneyKpi(n, finance.totals.spend)} note={finance.totals.spend ? undefined : x.reason.no_spend} />
          <Kpi icon="plus" label={x.col.topups} value={moneyKpi(n, finance.totals.topups)} note={x.ledger.kindHint.topup} />
          <Kpi icon="hourglass" label={x.col.commitments} value={moneyKpi(n, finance.totals.commitmentsOpen)} />
          <Kpi icon="requests" label={x.results.cost.perEnquiry} value={figureText(n, finance.totals.costs.perEnquiry)} note={figureNote(x, finance.totals.costs.perEnquiry)} />
          <Kpi icon="calendar" label={x.results.cost.perViewingHeld} value={figureText(n, finance.totals.costs.perViewingHeld)} note={figureNote(x, finance.totals.costs.perViewingHeld)} />
          <Kpi icon="deals" label={x.results.cost.cac} value={figureText(n, finance.totals.costs.cac)} note={figureNote(x, finance.totals.costs.cac)} />
        </div>
      ) : null}
      <Panel title={x.funnelTitle}>
        <div className="cd-kpis cd-kpis--three">
          {FUNNEL.map((key) => <Kpi key={key} icon={key === "leads" ? "inbox" : key === "won" ? "checkCircle" : key === "lost" ? "xCircle" : key.startsWith("viewings") ? "calendar" : "deals"} label={x.funnel[key]} value={fmt.number(all[key])} />)}
        </div>
      </Panel>
      {!finance ? <OwnPanel v={v} /> : null}
      <Panel title={x.col.channel} className="cd-panelbox--flush">
        <div className="cd-scroll">
          <table className="cd-table">
            <thead><tr><th>{x.col.channel}</th><th>{x.col.mode}</th><th>{x.col.source}</th><th>{x.col.campaigns}</th><th>{x.col.leads}</th>{finance ? <><th>{x.col.spend}</th><th>{x.col.balance}</th></> : null}</tr></thead>
            <tbody>
              {data.channels.map((row) => {
                const [tone, icon] = MODE_TONE[row.mode];
                const money = finance?.channels.find((c) => c.channel === row.id) ?? null;
                return (
                  <tr key={row.id}>
                    <th scope="row">{x.channel[row.id]}</th>
                    <td><Chip tone={tone} icon={icon} label={x.mode[row.mode]} /><span className="cd-mkt__sub">{x.modeNote[row.mode]}</span>{detailOf(row).filter(Boolean).map((line) => <span key={line} className="cd-mkt__sub">{line}</span>)}</td>
                    <td>{x.leadsFrom[row.leadsFrom]}{row.utmPending ? <span className="cd-mkt__sub">{x.detail.utmPending}</span> : null}</td>
                    <td className="cd-mkt__num">{fmt.number(row.campaigns)}</td>
                    <td className="cd-mkt__num">{fmt.number(leadsOf(row.id))}</td>
                    {finance ? (
                      <>
                        <td><MoneyCell v={v} money={money?.spend ?? null} /></td>
                        <td>{money?.balance ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{n.money(money.balance.amountMinor, money.balance.currency)}</span><span className="cd-mkt__sub">{money.balance.source === "api" ? x.balanceFrom.api : x.balanceFrom.manual(money.balance.on ? fmt.dayNumeric(money.balance.on) : "—")}</span></span> : <span className="cd-mkt__num">—</span>}</td>
                      </>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

function OwnPanel({ v }: { v: View }) {
  const { x, fmt, data } = v;
  return (
    <Panel title={x.own.title}>
      <p className="cd-muted cd-muted--top">{x.own.note}</p>
      <div className="cd-kpis cd-kpis--three">
        {(["leads", "viewingsScheduled", "viewingsHeld", "negotiations", "won", "lost"] as (keyof Funnel)[]).map((key) => <Kpi key={key} icon={key === "won" ? "checkCircle" : key === "lost" ? "xCircle" : key.startsWith("viewings") ? "calendar" : "inbox"} label={x.funnel[key]} value={fmt.number(data.own[key])} />)}
      </div>
    </Panel>
  );
}

/* ---------------- campaigns ---------------- */
function Campaigns({ v }: { v: View }) {
  const { x, fmt, n, data, finance, objectName, setOpen } = v;
  const [archive, setArchive] = useState(false);
  const list = data.campaigns.filter((c) => archive || c.archivedAt === null);
  const costOf = (id: string) => finance?.campaigns.find((c) => c.campaignId === id) ?? null;
  const period = (c: Campaign) => (c.startsOn || c.endsOn ? `${c.startsOn ? fmt.dayNumeric(c.startsOn) : "…"} — ${c.endsOn ? fmt.dayNumeric(c.endsOn) : "…"}` : "—");
  // the administrator edits and archives every campaign; a manager with mkt.draft edits only their own drafts (the server checks the same)
  const admin = data.can.prepare;
  const mayCreate = admin || Boolean(data.can.draft);
  const mayEdit = (c: Campaign) => c.archivedAt === null && (admin || (Boolean(data.can.draft) && c.status === "draft" && c.createdBy === v.ctx.actor.id));
  const actions = admin || list.some(mayEdit);
  const cell = (f: Figure | undefined) => (f ? <span className="cd-mkt__lines"><span className="cd-mkt__num">{figureText(n, f)}</span>{figureNote(x, f) ? <span className="cd-mkt__sub">{figureNote(x, f)}</span> : null}</span> : "—");
  const drafts = data.campaigns.filter((c) => c.archivedAt === null && c.status === "draft").length;
  return (
    <>
      {drafts && admin ? <div className="cd-mkt__bands"><Band icon="hourglass">{x.campaigns.draftsWaiting(drafts)}</Band></div> : null}
      {!admin && data.can.draft ? <div className="cd-mkt__bands"><Band icon="shield">{x.campaigns.draftRule}</Band></div> : null}
      <Panel title={x.campaigns.title} count={data.campaigns.filter((c) => c.archivedAt === null).length} className="cd-panelbox--flush"
        action={<div className="cd-toolbar">
          {data.campaigns.some((c) => c.archivedAt !== null) ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setArchive(!archive)}>{archive ? x.campaigns.hideArchive : x.campaigns.showArchive}</button> : null}
          {mayCreate ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "campaign", campaign: null })}><Icon name="plus" size={16} /><span>{admin ? x.campaigns.create : x.campaigns.createDraft}</span></button> : null}
        </div>}>
        {!list.length ? <Empty text={x.campaigns.empty} icon="flag" /> : (
          <div className="cd-scroll">
            <table className="cd-table">
              <thead><tr>
                <th>{x.campaigns.name}</th><th>{x.campaigns.channel}</th><th>{x.campaigns.object}</th><th>{x.campaigns.status}</th><th>{x.campaigns.period}</th><th>{x.campaigns.code}</th>
                {finance ? <><th>{x.col.spend}</th><th>{x.campaigns.adViews}</th><th>{x.campaigns.perAdView}</th><th>{x.campaigns.clicks}</th><th>{x.campaigns.perClick}</th><th>{x.campaigns.perMille}</th></> : null}
                {actions ? <th><span className="cd-visually-hidden">{x.campaigns.edit}</span></th> : null}
              </tr></thead>
              <tbody>
                {list.map((c) => {
                  const cost = costOf(c.id);
                  return (
                    <tr key={c.id}>
                      <th scope="row">{c.name}{c.note ? <span className="cd-mkt__sub">{c.note}</span> : null}</th>
                      <td>{x.channel[c.channel] ?? c.channel}</td>
                      <td>{objectName(c.object)}</td>
                      <td>{c.archivedAt !== null ? <Chip tone="neutral" icon="ban" label={x.campaigns.archived} />
                        : c.status === "draft" ? <><Chip tone="pending" icon="note" label={x.campaigns.status2.draft} /><span className="cd-mkt__sub">{x.campaigns.draftNote}</span></>
                        : x.campaigns.status2[c.status]}</td>
                      <td className="cd-mkt__num">{period(c)}</td>
                      <td className="cd-mkt__num">{c.externalRef ?? "—"}</td>
                      {finance ? (
                        <>
                          <td>{c.status === "draft" ? <span className="cd-mkt__num">—</span> : <MoneyCell v={v} money={cost?.spend ?? null} />}</td>
                          <td className="cd-mkt__num">{cost?.adViews ? fmt.number(cost.adViews.count) : "—"}{c.channel === "999" ? <span className="cd-mkt__sub">{x.campaigns.adViewsNote}</span> : null}</td>
                          <td>{cost ? cell(cost.perAdView) : "—"}</td>
                          <td className="cd-mkt__num">{typeof cost?.clicks === "number" ? <>{fmt.number(cost.clicks)}<span className="cd-mkt__sub">{x.campaigns.impressions(fmt.number(cost.impressions ?? 0))}</span></> : "—"}</td>
                          <td>{cost ? cell(cost.perClick) : "—"}</td>
                          <td>{cost ? cell(cost.perMille) : "—"}</td>
                        </>
                      ) : null}
                      {actions ? (
                        <td>{mayEdit(c) ? <div className="cd-toolbar">
                          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "campaign", campaign: c })}>{admin && c.status === "draft" ? x.campaigns.review : x.campaigns.edit}</button>
                          {admin ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "archive", campaign: c })}>{x.campaigns.archive}</button> : null}
                        </div> : null}</td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

/* ---------------- enquiries by channel ---------------- */
function FunnelRows({ v, rows, head }: { v: View; rows: (Funnel & { label: ReactNode; key: string })[]; head: string }) {
  const { x, fmt } = v;
  return (
    <div className="cd-scroll">
      <table className="cd-table">
        <thead><tr><th>{head}</th>{FUNNEL.map((key) => <th key={key}>{x.funnelShort[key]}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.key}><th scope="row">{row.label}</th>{FUNNEL.map((key) => <td key={key} className="cd-mkt__num">{fmt.number(row[key])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function FunnelTab({ v }: { v: View }) {
  const { x, fmt, data, campaignName, objectName, setOpen } = v;
  const byChannel = data.attribution.byChannel.filter((row) => row.leads > 0).map((row) => ({ ...row, key: row.channel, label: x.channel[row.channel] }));
  const rows = [...data.attribution.rows].sort((a, b) => b.leads - a.leads).map((row) => ({
    ...row, key: `${row.channel}|${row.object ?? ""}|${row.campaignId ?? ""}`,
    label: <>{x.channel[row.channel]}<span className="cd-mkt__sub">{objectName(row.object)} · {campaignName(row.campaignId) ?? x.attribution.noCampaign}</span></>,
  }));
  return (
    <>
      <div className="cd-mkt__bands">
        {!data.attribution.utm ? <Band icon="shield">{x.attribution.utmOff}</Band> : null}
        {data.attribution.truncated ? <Band icon="alert" tone="warn">{x.attribution.truncated}</Band> : null}
      </div>
      <Panel title={x.bases.title} action={data.can.prepare || data.can.attribute ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "attribution" })}>{x.attribution.set}</button> : undefined}>
        <div className="cd-kpis cd-kpis--three">
          <Kpi icon="user" label={x.bases.manual} value={fmt.number(data.attribution.bases.manual)} />
          <Kpi icon="globe" label={x.bases.utm} value={data.attribution.utm ? fmt.number(data.attribution.bases.utm) : "—"} note={data.attribution.utm ? undefined : x.detail.utm.privacy_check} />
          <Kpi icon="inbox" label={x.bases.auto} value={fmt.number(data.attribution.bases.auto)} />
          {typeof data.attribution.corrected === "number" ? <Kpi icon="log" label={x.bases.corrected} value={fmt.number(data.attribution.corrected)} note={x.bases.correctedNote} /> : null}
        </div>
      </Panel>
      <Panel title={x.attribution.title} className="cd-panelbox--flush">
        {byChannel.length ? <FunnelRows v={v} rows={byChannel} head={x.col.channel} /> : <Empty text={x.reason.no_events} icon="inbox" />}
      </Panel>
      {rows.length ? <Panel title={x.attribution.rows} className="cd-panelbox--flush"><FunnelRows v={v} rows={rows} head={x.attribution.rows} /></Panel> : null}
      <OwnPanel v={v} />
    </>
  );
}

/* ---------------- budgets ---------------- */
function Budgets({ v, finance }: { v: View; finance: Finance }) {
  const { x, fmt, n, data, campaignName, objectName, setOpen } = v;
  const scope = (b: Budget) => [b.channel ? x.channel[b.channel] : x.budgets.channelAll, campaignName(b.campaignId), b.object ? objectName(b.object) : null].filter(Boolean).join(" · ");
  const amount = (b: Budget, minor: number | null) => (minor === null ? "—" : n.money(minor, b.currency));
  return (
    <>
      <div className="cd-mkt__bands"><Band icon="shield">{x.budgets.rule}</Band></div>
      <Panel title={x.budgets.title} count={finance.budgets.length} action={data.can.record ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "budget" })}><Icon name="plus" size={16} /><span>{x.budgets.create}</span></button> : undefined}>
        {!finance.budgets.length ? <Empty text={x.budgets.empty} icon="note" /> : finance.budgets.map((b) => {
          const [tone, icon] = BUDGET_TONE[b.status];
          return (
            <article key={b.id} className="cd-mkt__budget">
              <header className="cd-mkt__budget-head">
                <div><b>{b.name}</b><span className="cd-mkt__sub">{scope(b)} · {fmt.dayNumeric(b.periodFrom)} — {fmt.dayNumeric(b.periodTo)}</span></div>
                <Chip tone={tone} icon={icon} label={x.budgets.status2[b.status]} />
              </header>
              <dl className="cd-facts cd-mkt__facts">
                <div><dt>{x.budgets.amount}</dt><dd className="cd-mkt__num">{n.money(b.amountMinor, b.currency)}</dd></div>
                {b.status === "approved" ? (
                  <>
                    <div><dt>{x.budgets.spent}</dt><dd className="cd-mkt__num">{amount(b, b.spent)}</dd></div>
                    <div><dt>{x.budgets.committed}</dt><dd className="cd-mkt__num">{amount(b, b.committed)}</dd></div>
                    <div><dt>{x.budgets.remainder}</dt><dd className="cd-mkt__num">{amount(b, b.remainder)}</dd></div>
                    <div><dt>{x.budgets.forecast}</dt><dd className="cd-mkt__num">{amount(b, b.forecast)}<span className="cd-mkt__sub">{x.budgets.days(b.days.elapsed, b.days.total)}</span></dd></div>
                  </>
                ) : null}
              </dl>
              {b.over ? <Band icon="alert" tone="warn">{x.budgets.over}</Band> : b.forecastOver ? <Band icon="alert" tone="warn">{x.budgets.forecastOver}</Band> : null}
              {b.otherCurrency ? <Band icon="alert" tone="warn">{x.budgets.otherCurrency}</Band> : null}
              <p className="cd-muted">
                {x.budgets.proposedBy(b.proposedName ? fmt.person(b.proposedName) : "—", fmt.stamp(v.ctx.state, b.proposedAt))}
                {b.decisionBy && b.decisionOn ? <><br />{x.budgets.decision(b.decisionBy, fmt.dayNumeric(b.decisionOn), b.decisionBasis ?? "—")}</> : null}
                {b.status === "revoked" && b.revokeOn ? <><br />{x.budgets.revoked(fmt.dayNumeric(b.revokeOn), b.revokeNote ?? "")}</> : null}
                {b.rules?.turboWeek1 ? <><br />{x.budgets.turbo}. {x.budgets.turboHint}</> : null}
                <br />{x.budgets.autoRenew}.{b.rules?.note ? ` ${b.rules.note}` : ""}
              </p>
              <div className="cd-actions">
                {b.status === "proposed" && data.can.approve ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "approve", budget: b })}>{x.budgets.approve}</button> : null}
                {b.status === "proposed" && (data.can.record || data.can.approve) ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "revoke", budget: b })}>{x.budgets.revokeProposal}</button> : null}
                {b.status === "approved" && data.can.approve ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "revoke", budget: b })}>{x.budgets.revokeApproved}</button> : null}
              </div>
            </article>
          );
        })}
      </Panel>
    </>
  );
}

/* ---------------- the ledger ---------------- */
function Ledger({ v, finance }: { v: View; finance: Finance }) {
  const { x, fmt, n, data, campaignName, setOpen } = v;
  const dateOf = (id: string) => finance.ledger.find((e) => e.id === id)?.occurredOn ?? null;
  return (
    <>
      <div className="cd-mkt__bands">
        <Band icon="lock">{x.ledger.rule}</Band>
        {finance.ledgerTruncated || finance.ledger.length >= 300 ? <Band icon="alert" tone="warn">{x.ledger.truncated}</Band> : null}
      </div>
      <Panel title={x.ledger.title} count={finance.ledger.length} className="cd-panelbox--flush" action={data.can.record ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "ledger" })}><Icon name="plus" size={16} /><span>{x.ledger.record}</span></button> : undefined}>
        {!finance.ledger.length ? <Empty text={x.ledger.empty} icon="log" /> : (
          <div className="cd-scroll">
            <table className="cd-table">
              <thead><tr><th>{x.ledger.date}</th><th>{x.ledger.operation}</th><th>{x.col.channel}</th><th>{x.ledger.campaign}</th><th>{x.ledger.amount}</th><th>{x.ledger.rate}</th><th>{x.ledger.key}</th><th>{x.ledger.note}</th><th>{x.ledger.by}</th>{data.can.record ? <th><span className="cd-visually-hidden">{x.ledger.reverse}</span></th> : null}</tr></thead>
              <tbody>
                {finance.ledger.map((e) => {
                  const reversedDate = e.reversesId ? dateOf(e.reversesId) : null;
                  return (
                    <tr key={e.id}>
                      <td className="cd-mkt__num">{fmt.dayNumeric(e.occurredOn)}</td>
                      <td>{x.ledger.kind[e.kind]}{e.reversedBy ? <span className="cd-mkt__sub">{x.ledger.reversed}</span> : null}{e.kind === "reversal" ? <span className="cd-mkt__sub">{x.ledger.reverses(reversedDate ? fmt.dayNumeric(reversedDate) : "—")}</span> : null}{e.goOn ? <span className="cd-mkt__sub">{x.ledger.goLine(fmt.dayNumeric(e.goOn), e.goBasis ?? "")}</span> : null}</td>
                      <td>{x.channel[e.channel] ?? e.channel}</td>
                      <td>{campaignName(e.campaignId) ?? "—"}</td>
                      <td className="cd-mkt__num">{e.kind === "reversal" ? "−" : ""}{n.money(e.amountMinor, e.currency)}</td>
                      <td className="cd-mkt__num">{e.fxRateE4 !== null ? <>{n.rate(e.fxRateE4)}<span className="cd-mkt__sub">{e.fxOn ? fmt.dayNumeric(e.fxOn) : ""}</span></> : "—"}</td>
                      <td>{[e.extKey, e.ref].filter(Boolean).join(" · ") || "—"}</td>
                      <td>{e.note ?? "—"}</td>
                      <td>{e.byName ? fmt.person(e.byName) : "—"}<span className="cd-mkt__sub">{fmt.stamp(v.ctx.state, e.createdAt)}</span></td>
                      {data.can.record ? <td>{e.kind !== "reversal" && !e.reversedBy ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "reverse", entry: e })}>{x.ledger.reverse}</button> : null}</td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

/* ---------------- deal results ---------------- */
function ResultsTab({ v, finance }: { v: View; finance: Finance }) {
  const { x, fmt, n, data, ctx, setOpen } = v;
  const channels = finance.channels.filter((c) => c.spend || (data.attribution.byChannel.find((row) => row.channel === c.channel)?.leads ?? 0) > 0);
  const dealName = (d: Deal) => {
    const client = ctx.state.clients.find((c) => c.id === d.clientId);
    return <>{propertyName(d.property)}{d.unit ? ` · ${d.unit}` : ""}{client ? <span className="cd-mkt__sub">{clientTitle(client)}</span> : null}</>;
  };
  const figureCell = (f: DealFigure) => (f ? <>{n.money(f.amountMinor, f.currency)}<span className="cd-mkt__sub">{fmt.dayNumeric(f.asOf)}{f.fxRateE4 !== null ? ` · ${n.rate(f.fxRateE4)}` : ""}</span></> : "—");
  return (
    <>
      <div className="cd-mkt__bands"><Band icon="note">{x.results.cohort}</Band></div>
      <Panel title={x.results.costs}>
        <p className="cd-muted cd-muted--top">{x.results.costsNote}</p>
        <div className="cd-kpis cd-kpis--three">
          {COSTS.map((key) => <Kpi key={key} icon={key === "cac" ? "deals" : key.startsWith("perViewing") ? "calendar" : "requests"} label={x.results.cost[key]} value={figureText(n, finance.totals.costs[key])} note={figureNote(x, finance.totals.costs[key])} />)}
        </div>
      </Panel>
      <Panel title={x.results.measures}>
        <div className="cd-kpis cd-kpis--three">
          {RESULTS.map((key) => {
            const f = finance.totals.results[key];
            // the payback is a count of months of contract rent, never money or a percentage; the API carries the exact value
            // (OWNER 10.12) and only this display rounds it UP to a tenth — a positive cost never reads «0», a short payback never looks shorter
            const value = key === "paybackMonths" ? (f ? (f.value === null ? "—" : x.results.months(n.tenth(Math.max(0, Math.ceil(f.value * 10 - 1e-9) / 10)))) : "—") : figureText(n, f, RATIOS.has(key));
            return <Kpi key={key} icon={key === "paybackMonths" ? "hourglass" : RATIOS.has(key) ? "chart" : "deals"} label={x.results.result[key]} value={value} note={f ? figureNote(x, f, x.results.resultNote[key]) : undefined} />;
          })}
        </div>
      </Panel>
      {channels.length ? (
        <Panel title={x.results.byChannel} className="cd-panelbox--flush">
          <div className="cd-scroll">
            <table className="cd-table">
              <thead><tr><th>{x.col.channel}</th><th>{x.col.spend}</th><th>{x.results.cost.perEnquiry}</th><th>{x.results.cost.perViewingHeld}</th><th>{x.results.result.cac}</th><th>{x.results.result.romiActual}</th></tr></thead>
              <tbody>
                {channels.map((c) => (
                  <tr key={c.channel}>
                    <th scope="row">{x.channel[c.channel]}</th>
                    <td><MoneyCell v={v} money={c.spend} /></td>
                    {[c.costs.perEnquiry, c.costs.perViewingHeld, c.results.cac].map((f, i) => <td key={i}><span className="cd-mkt__lines"><span className="cd-mkt__num">{figureText(n, f)}</span>{figureNote(x, f) ? <span className="cd-mkt__sub">{figureNote(x, f)}</span> : null}</span></td>)}
                    <td><span className="cd-mkt__lines"><span className="cd-mkt__num">{figureText(n, c.results.romiActual, true)}</span>{figureNote(x, c.results.romiActual) ? <span className="cd-mkt__sub">{figureNote(x, c.results.romiActual)}</span> : null}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
      <Panel title={x.results.deals} count={finance.deals.length} className="cd-panelbox--flush" action={data.can.record && finance.deals.length ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => setOpen({ kind: "figure", deal: null })}><Icon name="plus" size={16} /><span>{x.results.add}</span></button> : undefined}>
        {!finance.deals.length ? <Empty text={x.results.dealsEmpty} icon="deals" /> : (
          <div className="cd-scroll">
            <table className="cd-table">
              <thead><tr><th>{x.results.deal}</th><th>{x.results.closed}</th><th>{x.col.channel}</th><th>{x.results.basis}</th>{MEASURES.map((m) => <th key={m}>{x.results.measure[m]}</th>)}{data.can.record ? <th><span className="cd-visually-hidden">{x.results.add}</span></th> : null}</tr></thead>
              <tbody>
                {finance.deals.map((d) => (
                  <tr key={d.opportunityId}>
                    <th scope="row">{dealName(d)}</th>
                    <td className="cd-mkt__num">{d.closedAt ? fmt.stamp(ctx.state, d.closedAt) : "—"}</td>
                    <td>{x.channel[d.channel]}{d.campaignId ? <span className="cd-mkt__sub">{v.campaignName(d.campaignId)}</span> : null}</td>
                    <td>{x.results.attr[d.basis]}{d.corrections ? <span className="cd-mkt__sub">{x.results.corrections(d.corrections)}</span> : null}</td>
                    {MEASURES.map((m) => <td key={m} className="cd-mkt__num">{figureCell(d.figures[m])}</td>)}
                    {data.can.record ? <td><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen({ kind: "figure", deal: d })}>{x.results.add}</button></td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

/* ---------------- the journal ---------------- */
function Journal({ v }: { v: View }) {
  const { x, fmt, data, finance, ctx } = v;
  return (
    <Panel title={x.journal.title} count={data.journal.length} className="cd-panelbox--flush">
      {!finance ? <p className="cd-muted cd-mkt__pad">{x.journal.note}</p> : null}
      {!data.journal.length ? <Empty text={x.journal.empty} icon="log" /> : (
        <div className="cd-scroll">
          <table className="cd-table">
            <tbody>{data.journal.map((row, i) => <tr key={`${row.at}-${i}`}><td className="cd-mkt__num">{fmt.stamp(ctx.state, row.at)}</td><td>{row.staffName ? fmt.person(row.staffName) : "—"}</td><td>{row.detail}</td></tr>)}</tbody>
          </table>
        </div>
      )}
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
