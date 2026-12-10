import type { DataStatusView, PlanFactView } from "@/components/commercial-desk/cards-v2";
import type { Budget, Campaign, ChannelMoney, ChannelRow, CostKey, Currency, Entry, Figure, Funnel, Money, MktState, PlanFactRow, Results } from "@/components/commercial-desk/marketing-data";
import type { MktAttrChannel, MktChannel } from "@/components/commercial-desk/marketing-text";

/**
 * THE DEMONSTRATION'S «МАРКЕТИНГ И ФИНАНСЫ» (OWNER R2, RM 10.12.2026: the section must be seen in the demonstration) — the SAME shape as
 * GET /v1/desk/marketing (marketing-data.ts), so the screen the OWNER reviews is the screen the working cabinet draws. Every campaign,
 * operation, budget and figure is invented, named «DEMO» and marked on the screen as test data; the answer carries `demo: true` and allows
 * no write (every `can` but the financial reading is false). The budgets' plan-fact is counted here from the demonstration's own operations
 * by the server's published rule (the spend, refunds, commitments and releases of the budget's period, channel and campaign), so the
 * figures agree with each other — the working cabinet never reads this file.
 *
 * next.config.ts replaces this file in the production edition (src/editions/production/desk-marketing-demo.ts → false / null): no invented
 * figure ever ships.
 */
export const MARKETING_DEMO = true;

const DAY = 86_400_000;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const confirmed = (asOf: number | null, qualifier: string | null = null): DataStatusView => ({ status: "confirmed", reason: qualifier, asOf });
const none = (reason: string): DataStatusView => ({ status: "no_data", reason, asOf: null });
const off = (): DataStatusView => ({ status: "off", reason: "not_connected", asOf: null });
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);
const funnel = (leads: number, qualified: number, viewingsScheduled: number, viewingsHeld: number, negotiations: number, won: number, lost: number): Funnel =>
  ({ leads, qualified, viewingsScheduled, viewingsHeld, negotiations, won, lost });
const ZERO = funnel(0, 0, 0, 0, 0, 0, 0);
const fig = (value: number, currency: Currency | null, basis: "original" | "nbm" = "original", extra: Partial<Figure> = {}): Figure =>
  ({ value, currency, basis, reason: null, ...extra, dataStatus: confirmed(null) });
const noFig = (reason: string, extra: Partial<Figure> = {}): Figure => ({ value: null, currency: null, basis: null, reason, ...extra, dataStatus: none(reason) });
const money = (rows: [Currency, number][], mdlRate: Record<Currency, number> = { MDL: 1, EUR: 19.85 }): Money => {
  const byCurrency = rows.filter(([, amount]) => amount !== 0).map(([currency, amountMinor]) => ({ currency, amountMinor }));
  if (!byCurrency.length) return null;
  return { byCurrency, consolidatedMdl: Math.round(byCurrency.reduce((sum, row) => sum + row.amountMinor * mdlRate[row.currency], 0)), missingRate: 0 };
};

export function marketingDemo(now: number): MktState | null {
  const today = day(now);
  const at = (days: number, hours = 10) => now - days * DAY - (now % DAY) + hours * 3_600_000;
  const on = (days: number) => day(now - days * DAY);
  const admin = "Администратор · демо";
  const go = { goOn: null as string | null, goBasis: null as string | null };
  const decided = (days: number) => ({ goOn: on(days), goBasis: "DEMO · решение OWNER (тестовая запись)" });

  /* ---------- campaigns ---------- */
  const campaign = (id: string, channel: MktChannel, object: string, name: string, status: Campaign["status"], starts: number | null, ends: number | null, externalRef: string | null, created: number): Campaign => ({
    id, channel, object, name, status, startsOn: starts === null ? null : on(starts), endsOn: ends === null ? null : on(ends), externalRef,
    viewsBase: channel === "999" ? 400 : null, viewsBaseAt: channel === "999" ? at(starts ?? 0) : null, note: null, version: 1, createdBy: "s-admin",
    createdAt: at(created), updatedAt: at(Math.max(0, created - 2)), archivedAt: null,
  });
  const campaigns: Campaign[] = [
    campaign("mc-demo-999", "999", "moscova-20", "DEMO · 999.md · Moscova 20 · 28 дней", "active", 20, -8, "DEMO-999-0001", 21),
    campaign("mc-demo-li", "linkedin", "moscova-9", "DEMO · LinkedIn · Moscova 9 · публикации", "active", 14, -16, "demo-m9-posts", 15),
    campaign("mc-demo-site", "site", "dacia-31", "DEMO · Сайт · Dacia 31 · страница для офисов", "planned", -3, -33, null, 4),
    campaign("mc-demo-out", "outdoor", "moscova-20", "DEMO · Баннер на фасаде Moscova 20", "draft", null, null, null, 2),
  ];

  /* ---------- the ledger (newest first, as the server sends it) ---------- */
  const entry = (id: string, kind: Entry["kind"], channel: MktChannel, campaignId: string | null, currency: Currency, amountMinor: number, days: number, extra: Partial<Entry> = {}): Entry => ({
    id, kind, channel, campaignId, currency, amountMinor, occurredOn: on(days), fxRateE4: null, fxOn: null, source: "desk", extKey: null, ref: null, note: null,
    reversesId: null, reversedBy: null, byName: admin, createdAt: at(days, 12), ...go, ...extra,
  });
  const ledger: Entry[] = [
    entry("ml-demo-11", "commitment", "site", "mc-demo-site", "MDL", 80_000, 2, { note: "DEMO · запуск страницы для офисов", ...decided(3) }),
    entry("ml-demo-04", "commitment", "999", "mc-demo-999", "MDL", 30_000, 1, { note: "DEMO · следующая республикация", ...decided(2) }),
    entry("ml-demo-08", "spend", "linkedin", "mc-demo-li", "EUR", 4_550, 5, { fxRateE4: 197_980, fxOn: on(6), note: "DEMO · продвижение публикации", ...decided(6) }),
    entry("ml-demo-10b", "reversal", "site", null, "MDL", 12_000, 7, { reversesId: "ml-demo-10a", note: "DEMO · сторно ошибочной записи" }),
    entry("ml-demo-10a", "spend", "site", null, "MDL", 12_000, 7, { reversedBy: "ml-demo-10b", note: "DEMO · ошибочная запись", ...decided(8) }),
    entry("ml-demo-09", "spend", "site", null, "MDL", 120_000, 8, { note: "DEMO · дизайн страницы", ...decided(9) }),
    entry("ml-demo-03", "spend", "999", "mc-demo-999", "MDL", 15_000, 10, { extKey: "DEMO-turbo-1", note: "DEMO · Turbo на 7 дней", ...decided(11) }),
    entry("ml-demo-07", "spend", "linkedin", "mc-demo-li", "EUR", 6_000, 12, { fxRateE4: 198_512, fxOn: on(13), note: "DEMO · продвижение публикации", ...decided(13) }),
    entry("ml-demo-06", "topup", "linkedin", null, "EUR", 20_000, 15, { fxRateE4: 198_500, fxOn: on(16), note: "DEMO · пополнение рекламного счёта", ...decided(16) }),
    entry("ml-demo-02", "spend", "999", "mc-demo-999", "MDL", 30_000, 20, { extKey: "DEMO-republish-1", note: "DEMO · республикация 28 дней", ...decided(21) }),
    entry("ml-demo-01", "topup", "999", null, "MDL", 200_000, 21, { note: "DEMO · пополнение счёта 999.md", ...decided(22) }),
  ];
  const byId = new Map(ledger.map((e) => [e.id, e]));

  /* ---------- the budgets: the server's rule over the operations above ---------- */
  const budget = (id: string, name: string, channel: MktChannel | null, campaignId: string | null, object: string | null, currency: Currency, amountMinor: number, from: number, to: number, status: Budget["status"], extra: Partial<Budget> = {}): Budget => {
    const periodFrom = on(from), periodTo = on(to);
    const counted = ledger.filter((e) => {
      const kind = e.kind === "reversal" ? byId.get(e.reversesId ?? "")?.kind : e.kind;
      return (kind === "spend" || kind === "refund" || kind === "commitment" || kind === "release") && e.occurredOn >= periodFrom && e.occurredOn <= periodTo
        && (channel === null || e.channel === channel) && (campaignId === null || e.campaignId === campaignId)
        && (object === null || (e.campaignId !== null && campaigns.find((c) => c.id === e.campaignId)?.object === object));
    });
    let spent: number | null = null, committed: number | null = null, spendAt: number | null = null;
    for (const e of counted) {
      const kind = e.kind === "reversal" ? byId.get(e.reversesId ?? "")!.kind : e.kind;
      const sign = e.kind === "reversal" ? -1 : 1;
      if (kind === "spend" || kind === "refund") { spent = (spent ?? 0) + (kind === "spend" ? 1 : -1) * sign * e.amountMinor; spendAt = Math.max(spendAt ?? 0, e.createdAt); }
      else committed = (committed ?? 0) + (kind === "commitment" ? 1 : -1) * sign * e.amountMinor;
    }
    const total = from - to + 1, elapsed = Math.max(0, Math.min(total, from + 1));
    const approved = status === "approved";
    const remainder = approved ? amountMinor - (spent ?? 0) - (committed ?? 0) : null;
    const forecast = approved && spent !== null && elapsed > 0 ? Math.round((spent / elapsed) * total) : null;
    const executed = spent === null && committed === null ? null : (spent ?? 0) + (committed ?? 0);
    const deviation = forecast !== null ? forecast - amountMinor : null;
    const planFact: PlanFactView | null = approved ? {
      plan: amountMinor, fact: spent, committed, executed, executionPct: executed !== null ? pct(executed, amountMinor) : null,
      forecast, deviation, deviationPct: deviation !== null ? pct(deviation, amountMinor) : null, remainder,
      dataStatus: spent === null ? none("no_spend") : confirmed(spendAt),
    } : null;
    return {
      id, name, channel, campaignId, object, currency, amountMinor, periodFrom, periodTo, rules: null, status, version: 1,
      proposedName: admin, proposedAt: at(from + 2), decisionBy: approved ? "OWNER" : null, decisionOn: approved ? on(from + 1) : null,
      decisionBasis: approved ? "DEMO · решение OWNER (тестовая запись)" : null, revokeNote: null, revokeOn: null,
      spent: approved ? spent : null, committed: approved ? committed : null, remainder, forecast, days: { total, elapsed }, otherCurrency: false,
      over: remainder !== null && remainder < 0, forecastOver: forecast !== null && forecast > amountMinor,
      planFact, entryIds: counted.map((e) => e.id), entryCount: counted.length, ...extra,
    };
  };
  const budgets: Budget[] = [
    budget("mb-demo-999", "DEMO · 999.md · Moscova 20 · лимит кампании", "999", "mc-demo-999", "moscova-20", "MDL", 150_000, 20, -8, "approved"),
    budget("mb-demo-site", "DEMO · Сайт · страница для офисов", "site", null, null, "MDL", 300_000, 10, -20, "approved"),
    budget("mb-demo-li", "DEMO · LinkedIn · Moscova 9", "linkedin", "mc-demo-li", "moscova-9", "EUR", 15_000, 14, -15, "approved"),
    budget("mb-demo-turbo", "DEMO · 999.md · Turbo на первую неделю", "999", "mc-demo-999", "moscova-20", "MDL", 45_000, -9, -15, "proposed", { rules: { turboWeek1: true } }),
  ];
  const from = on(29);
  const planFactByCurrency: PlanFactRow[] = (["MDL", "EUR"] as Currency[]).flatMap((currency) => {
    const rows = budgets.filter((b) => b.currency === currency && b.planFact && b.periodFrom <= today && b.periodTo >= from);
    if (!rows.length) return [];
    const sum = (pick: (pf: PlanFactView) => number | null | undefined) => {
      const values = rows.map((b) => pick(b.planFact!)).filter((v): v is number => v !== null && v !== undefined);
      return values.length ? values.reduce((a, v) => a + v, 0) : null;
    };
    const plan = rows.reduce((n, b) => n + b.amountMinor, 0);
    const fact = sum((pf) => pf.fact), committed = sum((pf) => pf.committed);
    const executed = fact === null && committed === null ? null : (fact ?? 0) + (committed ?? 0);
    const forecast = rows.every((b) => b.planFact!.forecast !== null) ? sum((pf) => pf.forecast) : null;
    const deviation = forecast !== null ? forecast - plan : null;
    const asOf = rows.reduce<number | null>((latest, b) => Math.max(latest ?? 0, b.planFact!.dataStatus.asOf ?? 0) || latest, null);
    return [{
      currency, budgets: rows.length, known: rows.length, budgetIds: rows.map((b) => b.id), plan, fact, committed, executed,
      executionPct: executed !== null ? pct(executed, plan) : null, remainder: sum((pf) => pf.remainder), forecast, deviation,
      deviationPct: deviation !== null ? pct(deviation, plan) : null, dataStatus: fact === null ? none("no_spend") : confirmed(asOf),
    }];
  });

  /* ---------- channels, the attribution and the money by channel ---------- */
  const funnels: Partial<Record<MktAttrChannel, Funnel>> = {
    "999": funnel(14, 6, 5, 4, 2, 0, 2), linkedin: funnel(5, 3, 2, 2, 1, 0, 0), site: funnel(9, 4, 3, 2, 1, 1, 1), organic: funnel(3, 2, 1, 1, 1, 0, 0), direct: funnel(2, 1, 1, 1, 0, 0, 0),
    other: funnel(1, 1, 1, 1, 1, 1, 0),
  };
  const CHANNELS: MktChannel[] = ["999", "linkedin", "google_ads", "facebook", "instagram", "site", "organic", "email", "outdoor", "other"];
  const read999 = now - 12 * 60_000;
  const channelRow = (id: MktChannel): ChannelRow => {
    const live = campaigns.filter((c) => c.channel === id && c.status !== "cancelled").length;
    if (id === "999") return { id, mode: "api", leadsFrom: "auto", utmPending: false, campaigns: live, detail: { okAt: read999, paidWrites: false }, dataStatus: confirmed(read999) };
    if (id === "linkedin") return { id, mode: "manual", leadsFrom: "manual", utmPending: true, campaigns: live, detail: { status: "manual" }, dataStatus: confirmed(at(5), "manual") };
    if (id === "site") return { id, mode: "manual", leadsFrom: "manual", utmPending: true, campaigns: live, detail: { ga4: "on", utm: "privacy_check" }, dataStatus: confirmed(at(7), "manual") };
    if (id === "organic") return { id, mode: "manual", leadsFrom: "manual", utmPending: false, campaigns: live, detail: {}, dataStatus: confirmed(at(3), "manual") };
    if (id === "outdoor") return { id, mode: "manual", leadsFrom: "manual", utmPending: false, campaigns: live, detail: {}, dataStatus: none("no_records") };
    return { id, mode: "off", leadsFrom: "manual", utmPending: false, campaigns: live, detail: {}, dataStatus: off() };
  };
  const channels = CHANNELS.map(channelRow);

  const spendOf = (channel: MktChannel | null): [Currency, number][] => {
    const sums: Record<Currency, number> = { MDL: 0, EUR: 0 };
    for (const e of ledger) {
      if (channel !== null && e.channel !== channel) continue;
      const kind = e.kind === "reversal" ? byId.get(e.reversesId ?? "")?.kind : e.kind;
      if (kind === "spend") sums[e.currency] += (e.kind === "reversal" ? -1 : 1) * e.amountMinor;
    }
    return [["MDL", sums.MDL], ["EUR", sums.EUR]];
  };
  const kindOf = (kind: "topup" | "commitment", channel: MktChannel | null): [Currency, number][] => {
    const sums: Record<Currency, number> = { MDL: 0, EUR: 0 };
    for (const e of ledger) if (e.kind === kind && (channel === null || e.channel === channel)) sums[e.currency] += e.amountMinor;
    return [["MDL", sums.MDL], ["EUR", sums.EUR]];
  };
  const costs = (spend: Money, f: Funnel): Record<CostKey, Figure> => {
    const per = (count: number): Figure => {
      if (!spend) return noFig("no_spend");
      if (count <= 0) return noFig("no_events");
      if (spend.byCurrency.length === 1) return fig(Math.round(spend.byCurrency[0].amountMinor / count), spend.byCurrency[0].currency);
      return fig(Math.round((spend.consolidatedMdl ?? 0) / count), "MDL", "nbm");
    };
    return { perEnquiry: per(f.leads), perQualified: per(f.qualified), perViewingScheduled: per(f.viewingsScheduled), perViewingHeld: per(f.viewingsHeld), perNegotiation: per(f.negotiations), cac: per(f.won) };
  };
  const results = (spend: Money, deals: number, rents: [Currency, number][]): Results => {
    const cost = spend ? (spend.byCurrency.length === 1 ? spend.byCurrency[0].amountMinor : spend.consolidatedMdl ?? 0) : 0;
    const costCurrency: Currency = spend && spend.byCurrency.length === 1 ? spend.byCurrency[0].currency : "MDL";
    const basis = spend && spend.byCurrency.length > 1 ? "nbm" : "original";
    const lacking = (have: number) => noFig(deals ? "insufficient_data" : "no_deals", { have, of: deals });
    const rent = money(rents);
    const rentOne = rent && rent.byCurrency.length === 1 ? rent.byCurrency[0] : null;
    // the payback: the cost against a month of rent in one currency — the original when both share it, else both in MDL at the NBM rate
    const same = rentOne !== null && costCurrency === rentOne.currency && basis === "original";
    const monthly = rent ? (same ? rentOne!.amountMinor : rent.consolidatedMdl ?? 0) / 12 : 0;
    const costFor = same ? cost : spend ? spend.consolidatedMdl ?? 0 : 0;
    return {
      deals,
      contractRent12m: rent ? (rentOne ? fig(rentOne.amountMinor, rentOne.currency, "original", { have: deals, of: deals }) : fig(rent.consolidatedMdl ?? 0, "MDL", "nbm", { have: deals, of: deals })) : lacking(0),
      forecastMargin: lacking(deals ? 1 : 0), actualRevenue: lacking(0), actualMargin: lacking(0),
      marketingCosts: spend ? fig(cost, costCurrency, basis) : noFig("no_spend"),
      resultAfterMarketing: lacking(0), marketingCostRatio: lacking(0),
      cac: spend && deals ? fig(Math.round(cost / deals), costCurrency, basis) : noFig(spend ? "no_events" : "no_spend"),
      romiForecast: lacking(deals ? 1 : 0), romiActual: lacking(0),
      paybackMonths: spend && rent && monthly > 0 ? fig(costFor / monthly, null, same ? "original" : "nbm") : lacking(0),
    };
  };
  const channelMoney = (channel: MktChannel): ChannelMoney => {
    const spend = money(spendOf(channel));
    const f = funnels[channel] ?? ZERO;
    const balance = channel === "999" ? { amountMinor: 155_000, currency: "MDL" as Currency, at: read999, on: today, source: "api" as const }
      : channel === "linkedin" ? { amountMinor: 9_450, currency: "EUR" as Currency, at: at(1), on: on(1), source: "manual" as const } : null;
    const wonRent: [Currency, number][] = channel === "site" ? [["EUR", 4_405_500]] : channel === "other" ? [["MDL", 36_000_000]] : [];
    return {
      channel, spend, topups: money(kindOf("topup", channel)), commitmentsOpen: money(kindOf("commitment", channel)), balance,
      costs: costs(spend, f), results: results(spend, f.won, wonRent),
      dataStatus: spend ? confirmed(at(2)) : none("no_spend"), balanceStatus: balance ? confirmed(balance.at) : none("no_balance"),
    };
  };
  const totalFunnel = Object.values(funnels).reduce<Funnel>((sum, f) => { for (const k of Object.keys(sum) as (keyof Funnel)[]) sum[k] += f![k]; return sum; }, { ...ZERO });
  const totalSpend = money(spendOf(null));

  const rows = [
    { channel: "999" as MktAttrChannel, object: "moscova-20", campaignId: "mc-demo-999", ...funnels["999"]! },
    { channel: "linkedin" as MktAttrChannel, object: "moscova-9", campaignId: "mc-demo-li", ...funnels.linkedin! },
    { channel: "site" as MktAttrChannel, object: "dacia-31", campaignId: null, ...funnels.site! },
    { channel: "organic" as MktAttrChannel, object: "moscova-20", campaignId: null, ...funnels.organic! },
    { channel: "direct" as MktAttrChannel, object: null, campaignId: null, ...funnels.direct! },
    { channel: "other" as MktAttrChannel, object: "dacia-31", campaignId: null, ...funnels.other! },
  ];
  const ATTR: MktAttrChannel[] = [...CHANNELS, "direct", "unknown"];

  return {
    period: { from, to: today, days: 30, today },
    can: { prepare: false, draft: false, attribute: false, finance: true, record: false, approve: false },
    channels,
    campaigns,
    attribution: {
      rows, byChannel: ATTR.map((channel) => ({ channel, ...(funnels[channel] ?? ZERO) })), bases: { manual: 20, utm: 0, auto: 14 }, corrected: 1, utm: false, truncated: false,
      dataStatus: confirmed(now),
    },
    own: funnel(8, 4, 3, 3, 1, 1, 1),
    journal: [
      { at: at(1, 12), action: "ledger.commitment", detail: "DEMO · 999.md · обязательство 300 MDL", staffName: admin },
      { at: at(5, 12), action: "ledger.spend", detail: "DEMO · LinkedIn · расход 45,50 EUR", staffName: admin },
      { at: at(7, 12), action: "ledger.reversal", detail: "DEMO · Сайт · сторно 120 MDL", staffName: admin },
      { at: at(10, 9), action: "budget.approve", detail: "DEMO · Сайт · страница для офисов · 3 000 MDL", staffName: admin },
      { at: at(20, 9), action: "campaign.create", detail: "DEMO · 999.md · Moscova 20 · 28 дней", staffName: admin },
    ],
    finance: {
      channels: CHANNELS.map(channelMoney),
      campaigns: campaigns.map((c) => {
        const spend = money(spendOf(c.channel).map(([currency]) => [currency, ledger.filter((e) => e.campaignId === c.id && e.kind === "spend" && e.currency === currency && !e.reversedBy).reduce((n, e) => n + e.amountMinor, 0)] as [Currency, number]));
        const views = c.channel === "999" ? 620 - 400 : null;
        return {
          campaignId: c.id, spend, dataStatus: spend ? confirmed(at(2)) : none("no_spend"),
          adViews: views !== null ? { count: views, from: c.viewsBaseAt, to: read999, dataStatus: confirmed(read999) } : null,
          perAdView: views && spend ? fig(Math.round(spend.byCurrency[0].amountMinor / views), spend.byCurrency[0].currency) : noFig(c.channel === "999" ? "no_views" : "not_available"),
          ...(c.channel === "linkedin" ? { impressions: 4_200, clicks: 63, perClick: spend ? fig(Math.round(spend.byCurrency[0].amountMinor / 63), "EUR") : noFig("no_spend"), perMille: spend ? fig(Math.round((spend.byCurrency[0].amountMinor * 1000) / 4_200), "EUR") : noFig("no_spend") } : {}),
        };
      }),
      totals: {
        spend: totalSpend, topups: money(kindOf("topup", null)), commitmentsOpen: money(kindOf("commitment", null)),
        costs: costs(totalSpend, totalFunnel), results: results(totalSpend, totalFunnel.won, [["EUR", 4_405_500], ["MDL", 36_000_000]]), dataStatus: confirmed(at(2)),
      },
      deals: [
        // 22's seed: op-c-7 · Moscova 20 · Нижний уровень · 293,7 m² × 12,50 €/m² = 3 671,25 EUR / month → 44 055,00 EUR for 12 months (source «site», A)
        { opportunityId: "op-c-7", clientId: "c-7", property: "moscova-20", unit: "Нижний уровень", closedAt: at(12), channel: "site", campaignId: null, basis: "auto", corrections: 0,
          figures: { contract_rent_12m: { amountMinor: 4_405_500, currency: "EUR", asOf: on(12), fxRateE4: null, fxOn: null, basis: "DEMO · договор (тест)", at: at(12) }, forecast_margin: { amountMinor: 3_524_400, currency: "EUR", asOf: on(12), fxRateE4: null, fxOn: null, basis: "DEMO · расчёт (тест)", at: at(12) }, actual_revenue: null, actual_margin: null } },
        // op-c-17 · Dacia 31 · Офис · 30 000 MDL / month → 360 000 MDL for 12 months; source «manager_search» (B, active search) — the attribution has
        // no channel for it (the channels are marketing's own + «direct» / «unknown»), so it is recorded by hand as «other»
        { opportunityId: "op-c-17", clientId: "c-17", property: "dacia-31", unit: "Офис", closedAt: at(4), channel: "other", campaignId: null, basis: "manual", corrections: 0,
          figures: { contract_rent_12m: { amountMinor: 36_000_000, currency: "MDL", asOf: on(4), fxRateE4: null, fxOn: null, basis: "DEMO · договор (тест)", at: at(4) }, forecast_margin: null, actual_revenue: null, actual_margin: null } },
      ],
      budgets,
      ledger,
      ledgerTruncated: false,
      planFactByCurrency,
    },
    demo: true,
  };
}
