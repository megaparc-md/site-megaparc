import type { DataStatusView } from "@/components/commercial-desk/cards-v2";
import { FUNNEL_OPEN, laneOf, SIGNED } from "@/components/commercial-desk/funnel";
import type { LaDrill, LaFunnel, LaPoint, LaSlice, LeasingAnalytics } from "@/components/commercial-desk/leasing-analytics-data";
import { LOST_OUTCOMES, reasonGroup, UNQUALIFIED, type Opportunity } from "@/components/commercial-desk/lost-deals";
import { marketingDemo } from "@/components/commercial-desk/marketing-demo";
import type { DeskState } from "@/components/visit-planner/store";
import { ACQUISITION_LETTER, ACQUISITIONS, normalizeSource, sourceAcquisition, sourceLabel } from "@/lib/visits/sources";
import { addDays, toZoned } from "@/lib/visits/engine";

/**
 * TEST DATA — «Аналитика» R2 in the demonstration: the answer of GET /v1/desk/leasing/analytics in the SAME contract shape, counted from
 * the demonstration's own records (so a drill-down lists the demonstration's own opportunities). Marked «Тестовые данные» on the page.
 * The production edition aliases this file to an empty stub (next.config.ts) — no test figure ever ships; the working cabinet reads
 * the server. The demonstration's money: the forecast from the offered rents; the contract and the actual from finance's records of the
 * deals in the demonstration's «Маркетинг и финансы» answer (86 marketing-demo.ts — the figures the section shows), read only with
 * mkt.read and fin.read, as on the server.
 */
const DAY = 86_400_000;
const STAGES = [...FUNNEL_OPEN, SIGNED] as const;
const FUNNEL_STAGES = STAGES.slice(STAGES.indexOf("initial_contact"));
const index = (stage: string) => (STAGES as readonly string[]).indexOf(stage);
const ok = (value: number, asOf: number): DataStatusView => ({ status: value ? "confirmed" : "zero", reason: null, asOf });
const none = (reason: string, asOf: number | null = null): DataStatusView => ({ status: "no_data", reason, asOf });
const ratio = (a: number, b: number) => (b > 0 ? { value: Math.round((a / b) * 10_000) / 10_000, reason: null } : { value: null, reason: "no_base" });
const drill = (list: Opportunity[]): LaDrill => ({ opportunities: list.slice(0, 200).map((o) => o.id), more: Math.max(0, list.length - 200) });
const isLostO = (o: Opportunity) => o.outcome !== null && LOST_OUTCOMES.includes(o.outcome);
const isWon = (o: Opportunity) => o.outcome === "won";
const reached = (o: Opportunity) => (isWon(o) ? index(SIGNED) : index(o.stage));
const pair = (o: Opportunity) => `${o.clientId}|${o.propertyId}`;
const uniq = (list: string[]) => new Set(list).size;

function funnelOf(list: Opportunity[], link: (stage: string) => { section: string; filters: Record<string, string> }): LaFunnel {
  const potential = uniq(list.map((o) => o.clientId));
  let previous = potential;
  const stages = FUNNEL_STAGES.map((stage) => {
    const count = uniq(list.filter((o) => (stage === SIGNED ? isWon(o) : reached(o) >= index(stage) && !(index(stage) >= index("qualification") && o.outcome !== null && UNQUALIFIED.includes(o.outcome)))).map((o) => o.clientId));
    const step = { stage, count, conversion: ratio(count, previous), link: link(stage === SIGNED ? "won" : stage) };
    previous = count;
    return step;
  });
  const won = list.filter(isWon);
  const cycle = won.filter((o) => o.closedAt !== null && o.closedAt >= o.createdAt).map((o) => ((o.closedAt as number) - o.createdAt) / DAY);
  return {
    potential, opportunities: list.length, inboundClients: uniq(list.filter((o) => (o.originKind ?? "inbound") === "inbound").map((o) => o.clientId)), stages,
    contracts: uniq(won.map(pair)), lost: list.filter(isLostO).length, disqualified: list.filter((o) => o.outcome !== null && UNQUALIFIED.includes(o.outcome)).length,
    conversion: { potentialToContract: ratio(stages[stages.length - 1].count, potential) },
    cycleDays: cycle.length ? Math.round((cycle.reduce((a, b) => a + b, 0) / cycle.length) * 10) / 10 : null,
  };
}

export function leasingAnalyticsDemo(state: DeskState, now: number, days: number, slice: LaSlice, rights: { money: boolean }): LeasingAnalytics | null {
  const to = toZoned(now).date, from = addDays(to, -(days - 1));
  const start = now - days * DAY;
  // the demonstration's older records still carry the stage codes before 0019 (new · visit_planned · visited · offer_sent): read in the
  // nine-stage funnel by the migration's own mapping (funnel.ts laneOf), as the server holds them — never a raw code, never left out
  const stageOf = (code: string) => laneOf({ outcome: null, stage: code });
  const all = (state.opportunities ?? []).map((o) => ({ ...o, stage: stageOf(o.stage), lostStage: o.lostStage === null ? null : stageOf(o.lostStage) })).filter((o) => (!slice.property || o.propertyId === slice.property) && (!slice.source || normalizeSource(o.initialSource ?? null) === slice.source));
  const mine = (o: Opportunity) => !slice.staff || o.ownerId === slice.staff;
  const deals = (filters: Record<string, string>) => ({ section: "deals", filters: Object.fromEntries(Object.entries({ object: slice.property ?? "", owner: slice.staff ?? "", source: slice.source ?? "", ...filters }).filter(([, v]) => v !== "")) });
  const keep = Object.fromEntries(Object.entries({ days: String(days), object: slice.property ?? "", source: slice.source ?? "" }).filter(([, v]) => v !== ""));
  const cohort = all.filter((o) => o.createdAt >= start && o.createdAt <= now);
  const open = all.filter((o) => (o.outcome === null || o.outcome === "postponed") && mine(o));
  const closedIn = all.filter((o) => o.closedAt !== null && o.closedAt >= start && o.closedAt <= now && mine(o));

  // buckets: days ≤ 31 · weeks ≤ 92 · months beyond (the server's rule), the comparison shifted back by the span
  const unit: "day" | "week" | "month" = days <= 31 ? "day" : days <= 92 ? "week" : "month";
  const size = unit === "day" ? DAY : unit === "week" ? 7 * DAY : 30 * DAY;
  const count = Math.ceil((days * DAY) / size);
  const buckets = Array.from({ length: count }, (_, i) => ({ s: start + i * size, e: Math.min(now, start + (i + 1) * size) }));
  const series = (id: string, times: number[]) => {
    const at = (s: number, e: number) => times.filter((t) => t >= s && t < e).length;
    const points: LaPoint[] = buckets.map((b) => ({ t: b.s, value: at(b.s, b.e) }));
    const previous: LaPoint[] = buckets.map((b) => ({ t: b.s - days * DAY, value: at(b.s - days * DAY, b.e - days * DAY) }));
    const total = points.reduce((sum, p) => sum + (p.value ?? 0), 0);
    return { id, points, previous, total, previousTotal: previous.reduce((sum, p) => sum + (p.value ?? 0), 0), trackedFrom: null, dataStatus: ok(total, now) };
  };
  const enquiryTimes = [...state.conversations.filter((c) => !slice.property || c.propertyId === slice.property).map((c) => c.createdAt),
    ...state.clients.filter((c) => (!slice.property || c.propertyId === slice.property) && !state.conversations.some((k) => k.clientId === c.id)).map((c) => c.createdAt)];
  const lostTimes = all.filter((o) => isLostO(o) && mine(o) && o.closedAt !== null).map((o) => o.closedAt as number);
  const wonTimes = all.filter((o) => isWon(o) && mine(o) && o.closedAt !== null).map((o) => o.closedAt as number);
  const visitTimes = state.visits.filter((v) => v.status === "completed" && (!slice.property || v.propertyId === slice.property) && (!slice.staff || v.staffId === slice.staff)).map((v) => v.startUtc);
  const dyn = [
    series("enquiries", enquiryTimes), series("created", all.filter(mine).map((o) => o.createdAt)),
    series("qualified", all.filter((o) => mine(o) && reached(o) >= index("qualification")).map((o) => o.createdAt + DAY)),
    series("viewings", visitTimes), series("offers", all.filter((o) => mine(o) && reached(o) >= index("offer")).map((o) => o.updatedAt)),
    series("contracts", wonTimes), series("lost", lostTimes),
  ];
  const enquiries = dyn[0];

  // NOW — the open opportunities by current stage
  const stages = FUNNEL_OPEN.map((stage) => {
    const list = open.filter((o) => o.outcome === null && o.stage === stage && !o.needsClarification);
    const spans = list.map((o) => (now - o.updatedAt) / DAY);
    return {
      stage, opportunities: list.length, clients: uniq(list.map((o) => o.clientId)),
      overdue: list.filter((o) => (o.nextDue ?? o.nextContactAt ?? Infinity) < now).length, withoutAction: list.filter((o) => !o.nextAction).length,
      daysInStage: { value: spans.length ? Math.round((spans.reduce((a, b) => a + b, 0) / spans.length) * 10) / 10 : null, measured: spans.length, reason: spans.length ? null : "no_base" },
      drill: drill(list), link: deals({ stage }),
    };
  });
  const postponed = open.filter((o) => o.outcome === "postponed");
  const clar = open.filter((o) => o.outcome === null && o.needsClarification);

  // losses of the period by primary reason
  const lost = closedIn.filter(isLostO);
  const reasons = [...new Set(lost.map((o) => o.primaryReason ?? "other"))].map((reason) => {
    const list = lost.filter((o) => (o.primaryReason ?? "other") === reason);
    return {
      reason, group: reasonGroup(reason), lost: list.length, clients: uniq(list.map((o) => o.clientId)), share: ratio(list.length, lost.length),
      secondary: lost.filter((o) => o.primaryReason !== reason && o.secondaryReasons.includes(reason)).length,
      basis: { client: list.filter((o) => o.reasonBasis === "client").length, manager: list.filter((o) => o.reasonBasis === "manager").length },
      drill: drill(list), link: { section: "analytics", filters: { view: "lost", reason, ...keep, ...(slice.staff ? { staff: slice.staff } : {}) } },
    };
  }).sort((a, b) => b.lost - a.lost);

  // employees — the owners of the records (the demonstration keeps no initiator history beyond initiatorId)
  const staffIds = [...new Set(all.map((o) => o.ownerId).filter((id): id is string => Boolean(id)))].filter((id) => !slice.staff || id === slice.staff).sort();
  const employees = staffIds.map((id) => {
    const owned = all.filter((o) => o.ownerId === id), found = cohort.filter((o) => (o.initiatorId ?? o.ownerId) === id);
    const ownOpen = open.filter((o) => o.ownerId === id), late = ownOpen.filter((o) => (o.nextDue ?? Infinity) < now).length;
    const due = ownOpen.length + owned.filter((o) => o.closedAt !== null && o.closedAt >= start).length;
    return {
      staffId: id,
      acquisition: {
        found: uniq(found.map((o) => o.clientId)), selfFound: uniq(found.filter((o) => o.originKind === "outbound").map((o) => o.clientId)), firstContact: uniq(found.map((o) => o.clientId)),
        qualified: uniq(found.filter((o) => reached(o) >= index("qualification")).map((o) => o.clientId)), contracts: uniq(found.filter(isWon).map(pair)),
        conversion: { foundToQualified: ratio(uniq(found.filter((o) => reached(o) >= index("qualification")).map((o) => o.clientId)), uniq(found.map((o) => o.clientId))), qualifiedToContract: ratio(uniq(found.filter(isWon).map(pair)), uniq(found.filter((o) => reached(o) >= index("qualification")).map((o) => o.clientId))) },
      },
      negotiation: {
        viewingsHeld: state.visits.filter((v) => v.staffId === id && v.status === "completed" && v.startUtc >= start).length, viewingClients: 0,
        offers: owned.filter((o) => reached(o) >= index("offer") && o.updatedAt >= start).length, activeNegotiations: ownOpen.filter((o) => index(o.stage) >= index("negotiation")).length,
        contracts: uniq(owned.filter((o) => isWon(o) && (o.closedAt ?? 0) >= start).map(pair)), lost: owned.filter((o) => isLostO(o) && (o.closedAt ?? 0) >= start).length,
        disqualified: owned.filter((o) => o.outcome !== null && UNQUALIFIED.includes(o.outcome) && (o.closedAt ?? 0) >= start).length, open: ownOpen.length, overdue: late,
        potentialRent: [], contractRent: [],
      },
      actions: { due, onTime: Math.max(0, due - late), overdue: late, onTimeShare: ratio(Math.max(0, due - late), due) },
      transfers: { handedOver: 0, received: 0 },
      drill: drill(ownOpen),
      links: {
        results: { section: "analytics", filters: { view: "commercial", staff: id, ...keep } }, opportunities: deals({ owner: id }),
        tasks: { section: "tasks", filters: { scope: "team", staff: id } }, lost: { section: "analytics", filters: { view: "lost", staff: id, ...keep } },
      },
    };
  });

  // sources and the acquisition A–D (the one dictionary)
  const srcOf = (o: Opportunity) => normalizeSource(o.initialSource ?? state.clients.find((c) => c.id === o.clientId)?.source ?? null);
  const srcKeys = [...new Set(cohort.map(srcOf))];
  const sources = srcKeys.map((src) => {
    const list = cohort.filter((o) => srcOf(o) === src);
    return {
      source: src, label: { ro: sourceLabel(src, "ro"), ru: sourceLabel(src, "ru") }, group: null, channel: null,
      enquiries: Math.max(list.filter((o) => (o.originKind ?? "inbound") === "inbound").length, 0), dialogues: 0, ...funnelOf(list, (stage) => deals({ stage, ...(src ? { source: src } : {}) })),
      spend: { byCurrency: null, consolidatedMdl: null, dataStatus: none("no_spend") },
      costs: { perEnquiry: { value: null, currency: null, basis: null, reason: "no_spend" }, perQualified: { value: null, currency: null, basis: null, reason: "no_spend" }, perContract: { value: null, currency: null, basis: null, reason: "no_spend" } },
      potentialRent: [], contractRent: [], romi: { value: null, reason: "by_channel_in_marketing" }, drill: drill(list), link: deals(src ? { source: src } : {}),
    };
  }).sort((a, b) => b.enquiries - a.enquiries || b.potential - a.potential);
  const acqRows = [...ACQUISITIONS, null].map((key) => {
    const list = cohort.filter((o) => sourceAcquisition(srcOf(o)) === key);
    return { acquisition: key, letter: key ? ACQUISITION_LETTER[key] : null, enquiries: sources.filter((s) => sourceAcquisition(s.source) === key).reduce((sum, s) => sum + s.enquiries, 0), ...funnelOf(list, (stage) => deals({ stage })), drill: drill(list) };
  }).filter((row) => row.acquisition !== null || row.potential > 0);
  // the three kinds always; the records carried over by 0019 («legacy») only when there are some — as the server groups them
  const origins = ["inbound", "outbound", "broker", ...(cohort.some((o) => o.originKind === "legacy") ? ["legacy"] : [])].map((origin) => {
    const list = cohort.filter((o) => (o.originKind ?? "inbound") === origin);
    return { origin, ...funnelOf(list, (stage) => deals({ stage })), drill: drill(list), link: deals({ origin }) };
  }).filter((row) => row.opportunities > 0);
  const segKeys = [...new Set(cohort.map((o) => o.businessSegment?.trim() || null))];
  const segments = segKeys.map((segment) => {
    const list = cohort.filter((o) => (o.businessSegment?.trim() || null) === segment);
    return { segment, ...funnelOf(list, (stage) => deals({ stage })), drill: drill(list), link: segment ? { section: "clients", filters: { segment } } : null };
  }).sort((a, b) => b.potential - a.potential);

  // money — the forecast from the offered rents of the open ones (a client's alternatives of one space once: the larger); never summed
  const rentBy = new Map<string, Map<string, number>>();
  for (const o of open) {
    const f = o.finance;
    if (!f || typeof f.offeredMonthly !== "number" || !f.currency || o.needsClarification) continue;
    const byPair = rentBy.get(f.currency) ?? new Map<string, number>();
    byPair.set(pair(o), Math.max(byPair.get(pair(o)) ?? 0, f.offeredMonthly));
    rentBy.set(f.currency, byPair);
  }
  const forecast = [...rentBy.entries()].map(([currency, byPair]) => ({ currency, amountMinor: Math.round([...byPair.values()].reduce((a, b) => a + b, 0) * 100), pairs: byPair.size })).sort((a, b) => a.currency.localeCompare(b.currency));
  const funnel = funnelOf(cohort.filter(mine), (stage) => deals({ stage }));
  const wonPairs = uniq(closedIn.filter(isWon).map(pair));
  // contract and actual money — finance's latest record of a won deal (the server's rule: a client's alternatives of one space once, the
  // larger; the currencies apart; never added to the forecast); null without the right (the server's «no_right»)
  const dealFigures = rights.money ? marketingDemo(now)?.finance?.deals ?? [] : null;
  const recordedBy = (list: Opportunity[], measure: "contract_rent_12m" | "actual_revenue", inPeriod: (asOf: string) => boolean) => {
    const best = new Map<string, { currency: string; amountMinor: number; asOf: string; id: string }>();
    for (const o of list) {
      const f = dealFigures?.find((d) => d.opportunityId === o.id)?.figures[measure] ?? null;
      if (!f || !inPeriod(f.asOf)) continue;
      const key = `${pair(o)}|${f.currency}`;
      if ((best.get(key)?.amountMinor ?? -1) < f.amountMinor) best.set(key, { currency: f.currency, amountMinor: f.amountMinor, asOf: f.asOf, id: o.id });
    }
    const rows = [...best.values()];
    const byCurrency = [...new Set(rows.map((r) => r.currency))].sort().map((currency) => {
      const of = rows.filter((r) => r.currency === currency);
      return { currency, amountMinor: of.reduce((total, r) => total + r.amountMinor, 0), pairs: of.length };
    });
    return { byCurrency, recorded: rows.length, ids: rows.map((r) => r.id), lastAsOf: rows.reduce<string | null>((last, r) => (!last || r.asOf > last ? r.asOf : last), null) };
  };
  const contractMoney = recordedBy(closedIn.filter(isWon), "contract_rent_12m", () => true);
  const actualMoney = recordedBy(all.filter((o) => isWon(o) && mine(o)), "actual_revenue", (asOf) => asOf >= from && asOf <= to);
  const financeLink = { section: "marketing", filters: Object.fromEntries(Object.entries({ object: slice.property ?? "" }).filter(([, v]) => v !== "")) };

  return {
    contract: "leasing-analytics-v1", generatedAt: now, asOf: now, period: { from, to, days }, filters: slice, scope: "all",
    funnel: { ...funnel, asOf: now, dataStatus: ok(funnel.potential, now) },
    stageDurations: [],
    rent: { potential: forecast, contract: [], kind: "forecast_and_contract", actualRevenue: false, asOf: now },
    employees,
    sources, sourcesTotal: { ...funnelOf(cohort, (stage) => deals({ stage })), enquiries: enquiries.total }, sourcesAsOf: now,
    spend: { available: false, reason: "demo", asOf: now },
    enquiries: { total: enquiries.total, previousTotal: enquiries.previousTotal, dialogues: 0, inboundOpportunities: cohort.filter((o) => (o.originKind ?? "inbound") === "inbound").length, toFunnel: { value: null, reason: "awaiting_inquiry_link" }, asOf: now, dataStatus: ok(enquiries.total, now) },
    dynamics: {
      unit, asOf: now,
      buckets: buckets.map((b, i) => ({ t: b.s, from: toZoned(b.s).date, to: toZoned(b.e - 1).date, partial: i === buckets.length - 1 && b.e - b.s < size })),
      previous: buckets.map((b) => ({ t: b.s - days * DAY, from: toZoned(b.s - days * DAY).date, to: toZoned(b.e - days * DAY - 1).date })),
      series: dyn, onTimeShare: { points: buckets.map((b) => ({ t: b.s, value: null, reason: "not_tracked" })), previous: buckets.map((b) => ({ t: b.s - days * DAY, value: null, reason: "not_tracked" })), total: { value: null, reason: "not_tracked" } },
    },
    pipeline: {
      asOf: now, stages, open: stages.reduce((sum, s) => sum + s.opportunities, 0), dataStatus: ok(stages.reduce((sum, s) => sum + s.opportunities, 0), now),
      postponed: { opportunities: postponed.length, clients: uniq(postponed.map((o) => o.clientId)), contactDue: postponed.filter((o) => (o.nextContactAt ?? Infinity) < now).length, drill: drill(postponed), link: deals({ stage: "postponed" }) },
      clarifications: { opportunities: clar.length, drill: drill(clar), link: deals({}) },
    },
    lost: {
      asOf: now, total: lost.length, dataStatus: ok(lost.length, now), reasons,
      byOutcome: [...new Set(closedIn.filter((o) => o.outcome !== "won" && o.outcome !== "postponed").map((o) => o.outcome as string))].map((outcome) => ({ outcome, kind: (LOST_OUTCOMES as readonly string[]).includes(outcome) ? ("lost" as const) : ("disqualified" as const), n: closedIn.filter((o) => o.outcome === outcome).length, drill: drill(closedIn.filter((o) => o.outcome === outcome)) })),
      byStage: [...new Set(lost.map((o) => o.lostStage ?? o.stage))].map((stage) => ({ stage, n: lost.filter((o) => (o.lostStage ?? o.stage) === stage).length, share: ratio(lost.filter((o) => (o.lostStage ?? o.stage) === stage).length, lost.length), drill: drill(lost.filter((o) => (o.lostStage ?? o.stage) === stage)) })).sort((a, b) => index(a.stage) - index(b.stage)),
      link: { section: "analytics", filters: { view: "lost", ...keep } },
    },
    origins, originsAsOf: now,
    brokers: { asOf: now, rows: [], dataStatus: ok(0, now) },
    acquisition: { asOf: now, dataStatus: ok(funnel.potential, now), rows: acqRows, recommenders: { value: null, dataStatus: none("not_in_model", now) } },
    segments: { asOf: now, dataStatus: ok(funnel.potential, now), truncated: false, rows: segments },
    campaigns: { asOf: now, dataStatus: none("not_in_model", now), basis: "marketing_leads", truncated: false, rows: [], link: null },
    money: {
      asOf: now, neverSummed: true,
      forecast: { kind: "potential_rent_monthly", byCurrency: forecast, dataStatus: ok(forecast.length, now), link: deals({}) },
      contract: dealFigures === null
        ? { kind: "contract_rent_12m", byCurrency: null, recorded: null, won: null, drill: null, dataStatus: none("no_right"), link: null }
        : {
          kind: "contract_rent_12m", byCurrency: contractMoney.byCurrency, recorded: contractMoney.recorded, won: wonPairs, drill: { opportunities: contractMoney.ids, more: 0 },
          dataStatus: contractMoney.recorded > 0 ? { status: "confirmed", reason: contractMoney.recorded < wonPairs ? "incomplete" : null, asOf: now } : wonPairs ? none("not_recorded", now) : ok(0, now),
          link: financeLink,
        },
      actual: dealFigures === null
        ? { kind: "actual_revenue", byCurrency: null, recorded: null, lastAsOf: null, drill: null, dataStatus: none("no_right"), link: null }
        : {
          kind: "actual_revenue", byCurrency: actualMoney.byCurrency, recorded: actualMoney.recorded, lastAsOf: actualMoney.lastAsOf, drill: { opportunities: actualMoney.ids, more: 0 },
          dataStatus: actualMoney.recorded > 0 ? ok(actualMoney.recorded, now) : none("not_recorded", now), link: financeLink,
        },
    },
  };
}
