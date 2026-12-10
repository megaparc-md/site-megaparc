import { demoAds } from "@/components/commercial-desk/ads-demo";
import { STARTER, type StarterLang } from "@/components/commercial-desk/linkedin-starter";
import { emptyFunnel, funnelOf, type Budget, type Campaign, type Currency, type Funnel, type MktState } from "@/components/commercial-desk/marketing-data";
import { marketingDemo } from "@/components/commercial-desk/marketing-demo";
import type { MktChannel } from "@/components/commercial-desk/marketing-text";
import type { DeskLink } from "@/components/commercial-desk/nav-state";
import type { AdsAdvert } from "@/components/visit-planner/remote";
import { addDays, type LocalDate } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — the data of 86's two marketing PROTOTYPES (RM «FINAL BUSINESS ARCHITECTURE», 10.12.2026): «Каналы привлечения ·
 * Все каналы» and «Контент-план». Nothing here is a record of its own: both views read what the demonstration cabinet already holds —
 * the marketing demonstration (campaigns, budgets, the ledger, the attribution, the won deals: marketing-demo.ts), the 999.md adverts
 * (ads-demo.ts) and the planned LinkedIn publications (linkedin-starter.ts). Imported only by the prototypes, which are imported only by
 * prototypes.tsx (a stub in the production edition): no test value reaches production. No platform is imitated: a channel without an
 * API says so («ручной режим»), a figure the platform does not send is absent, never typed.
 */
export type ChanKey = "999" | "linkedin" | "google" | "facebook" | "instagram" | "outdoor";
export const CHAN_KEYS: ChanKey[] = ["999", "linkedin", "google", "facebook", "instagram", "outdoor"];
/** «none» = a manual-only channel with no record at all (no campaign, publication, enquiry or spend) — «не подключён», never «ручной режим» */
export type ChanConn = "api" | "partial" | "manual" | "manualOnly" | "none";
export type ChanOwner = "manager" | "admin" | "none";
/** the ledger's channels each card gathers — «Google» = the site measured by GA4 + Google Ads + the organic search */
export const LEDGER_OF: Record<ChanKey, MktChannel[]> = {
  "999": ["999"], linkedin: ["linkedin"], google: ["site", "google_ads", "organic"], facebook: ["facebook"], instagram: ["instagram"], outdoor: ["outdoor"],
};
export const chanOfLedger = (channel: string): ChanKey | null => CHAN_KEYS.find((key) => (LEDGER_OF[key] as string[]).includes(channel)) ?? null;

export type CurAmount = { currency: Currency; amountMinor: number };
export type PlanKind = "post" | "advertEnd" | "advertPay" | "campaignStart" | "campaignEnd" | "budgetDecision";
export type PlanStatus = "draft" | "planned" | "active" | "waiting" | "ended";
export type PlanItem = {
  id: string; kind: PlanKind; channel: ChanKey; object: string | null; date: LocalDate | null; time: string | null;
  title: string; status: PlanStatus; langs: string[] | null; views: number | null; link: DeskLink;
};
export type ChanPost = { id: string; title: string; status: PlanStatus; date: LocalDate | null; views: number | null; langs: string[] | null };
export type Chan = {
  key: ChanKey; conn: ChanConn; owner: ChanOwner; leadsAuto: boolean; lastData: number | null;
  objects: string[]; brand: boolean; campaigns: Campaign[]; posts: ChanPost[];
  spend: CurAmount[]; commitments: CurAmount[]; topups: CurAmount[];
  balance: { amountMinor: number; currency: Currency; source: "api" | "manual" } | null;
  budgets: Budget[]; deadlines: PlanItem[];
  stats: { views: number | null; impressions: number | null; clicks: number | null };
  funnel: Funnel; deals: { id: string; object: string; unit: string | null; rent: CurAmount | null }[];
};
export type ProtoMkt = { mkt: MktState; channels: Chan[]; plan: PlanItem[]; today: LocalDate };

const day = (ms: number): LocalDate => new Date(ms).toISOString().slice(0, 10);
const adsLink: DeskLink = { section: "channels", filters: { part: "ads" } };
const moneyLink = (filters: Record<string, string>): DeskLink => ({ section: "marketing", filters });

/** the amounts of a set of ledger channels, one row a currency (currencies are never added) */
function sumMoney(rows: ({ byCurrency: CurAmount[] } | null)[]): CurAmount[] {
  const by = new Map<Currency, number>();
  for (const money of rows) for (const row of money?.byCurrency ?? []) by.set(row.currency, (by.get(row.currency) ?? 0) + row.amountMinor);
  return [...by].filter(([, amount]) => amount !== 0).map(([currency, amountMinor]) => ({ currency, amountMinor }));
}

/** the content plan: the planned LinkedIn publications, the 999.md adverts' end and payment, the campaigns' start / end, budgets awaiting a decision */
function planOf(mkt: MktState, adverts: AdsAdvert[], lang: StarterLang, today: LocalDate): PlanItem[] {
  const items: PlanItem[] = [];
  for (const post of STARTER) {
    const [date, time] = post.planned.split(" ");
    items.push({
      id: `post:${post.series}`, kind: "post", channel: "linkedin", object: post.object === "brand" ? null : post.object, date, time: time ?? null,
      title: post.title[lang], status: date < today ? "ended" : "draft", langs: ["RO", "RU", "EN"], views: null, link: { section: "channels", filters: { part: "ads", promo: "plan" } },
    });
  }
  for (const advert of adverts) {
    if (advert.archived || (advert.ownership !== "ours" && advert.ownership !== "config") || advert.kind === "jobs" || advert.kind === "other") continue;
    const object = advert.mapping?.object ?? null;
    if (advert.state === "need_pay") {
      items.push({ id: `pay:${advert.id}`, kind: "advertPay", channel: "999", object, date: today, time: null, title: advert.title ?? advert.id, status: "waiting", langs: null, views: advert.views, link: adsLink });
    } else if (typeof advert.expireAt === "number") {
      const date = day(advert.expireAt);
      items.push({ id: `end:${advert.id}`, kind: "advertEnd", channel: "999", object, date, time: null, title: advert.title ?? advert.id, status: date < today ? "ended" : "active", langs: null, views: advert.views, link: adsLink });
    }
  }
  for (const c of mkt.campaigns) {
    const channel = chanOfLedger(c.channel);
    if (!channel || c.archivedAt !== null || c.status === "cancelled") continue;
    const link = moneyLink({ tab: "campaigns", drill: `campaign:${c.id}` });
    const status: PlanStatus = c.status === "draft" ? "draft" : c.status === "planned" ? "planned" : c.status === "finished" ? "ended" : "active";
    if (!c.startsOn && !c.endsOn) items.push({ id: `camp:${c.id}`, kind: "campaignStart", channel, object: c.object, date: null, time: null, title: c.name, status, langs: null, views: null, link });
    if (c.startsOn && c.startsOn >= today) items.push({ id: `start:${c.id}`, kind: "campaignStart", channel, object: c.object, date: c.startsOn, time: null, title: c.name, status, langs: null, views: null, link });
    if (c.endsOn) items.push({ id: `stop:${c.id}`, kind: "campaignEnd", channel, object: c.object, date: c.endsOn, time: null, title: c.name, status: c.endsOn < today ? "ended" : status, langs: null, views: null, link });
  }
  for (const b of mkt.finance?.budgets ?? []) {
    const channel = b.channel ? chanOfLedger(b.channel) : null;
    if (!channel || b.status !== "proposed") continue;
    items.push({ id: `budget:${b.id}`, kind: "budgetDecision", channel, object: b.object, date: b.periodFrom < today ? today : b.periodFrom, time: null, title: b.name, status: "waiting", langs: null, views: null, link: moneyLink({ tab: "budgets", drill: `budget:${b.id}` }) });
  }
  return items.sort((a, b) => (a.date ?? "9999") < (b.date ?? "9999") ? -1 : (a.date ?? "9999") > (b.date ?? "9999") ? 1 : a.title.localeCompare(b.title));
}

export function protoMkt(now: number, lang: StarterLang): ProtoMkt | null {
  const mkt = marketingDemo(now);
  if (!mkt) return null;
  const ads = demoAds(now);
  const today = day(now);
  const plan = planOf(mkt, ads.adverts, lang, today);
  const finance = mkt.finance;
  const ours = ads.adverts.filter((a) => !a.archived && (a.ownership === "ours" || a.ownership === "config") && a.kind !== "jobs" && a.kind !== "other");
  const channels = CHAN_KEYS.map((key): Chan => {
    const ledger = LEDGER_OF[key] as string[];
    const rows = mkt.channels.filter((c) => ledger.includes(c.id));
    const money = finance?.channels.filter((c) => ledger.includes(c.channel)) ?? [];
    const campaigns = mkt.campaigns.filter((c) => ledger.includes(c.channel) && c.archivedAt === null && c.status !== "cancelled");
    const objects = new Set(campaigns.map((c) => c.object));
    let brand = false;
    let posts: ChanPost[] = [];
    if (key === "999") {
      for (const a of ours) if (a.mapping) objects.add(a.mapping.object);
      posts = ours.map((a) => ({ id: a.id, title: a.title ?? a.id, status: a.state === "need_pay" ? "waiting" : a.state === "public" ? "active" : "ended", date: typeof a.expireAt === "number" ? day(a.expireAt) : null, views: a.views, langs: null }));
    }
    if (key === "linkedin") {
      for (const p of STARTER) if (p.object === "brand") brand = true; else objects.add(p.object);
      posts = plan.filter((i) => i.kind === "post").map((i) => ({ id: i.id, title: i.title, status: i.status, date: i.date, views: null, langs: i.langs }));
    }
    const baseConn: ChanConn = key === "999" ? "api" : key === "google" ? "partial" : key === "linkedin" ? "manual" : "manualOnly";
    const owner: ChanOwner = key === "999" || key === "outdoor" ? "manager" : key === "linkedin" || key === "google" ? "admin" : "none";
    const balanceRow = money.find((m) => m.balance)?.balance ?? null;
    const campaignMoney = finance?.campaigns.filter((cm) => campaigns.some((c) => c.id === cm.campaignId)) ?? [];
    const sumOf = (pick: (cm: (typeof campaignMoney)[number]) => number | null | undefined) => {
      const values = campaignMoney.map(pick).filter((v): v is number => typeof v === "number");
      return values.length ? values.reduce((a, v) => a + v, 0) : null;
    };
    const views = key === "999" ? ours.reduce<number | null>((n, a) => (a.views === null ? n : (n ?? 0) + a.views), null) : null;
    const funnel = funnelOf(mkt.attribution.byChannel.filter((r) => ledger.includes(r.channel))) ?? emptyFunnel();
    const spend = sumMoney(money.map((m) => m.spend));
    const conn: ChanConn = baseConn === "manualOnly" && !campaigns.length && !posts.length && !funnel.leads && !spend.length ? "none" : baseConn;
    const deals = (finance?.deals ?? []).filter((d) => d.channel !== null && ledger.includes(d.channel)).map((d) => ({
      id: d.opportunityId, object: d.property, unit: d.unit, rent: d.figures.contract_rent_12m ? { currency: d.figures.contract_rent_12m.currency, amountMinor: d.figures.contract_rent_12m.amountMinor } : null,
    }));
    return {
      key, conn, owner, leadsAuto: rows.some((r) => r.leadsFrom === "auto"),
      lastData: rows.reduce<number | null>((latest, r) => (r.dataStatus?.asOf ? Math.max(latest ?? 0, r.dataStatus.asOf) : latest), null),
      objects: [...objects], brand, campaigns, posts,
      spend, commitments: sumMoney(money.map((m) => m.commitmentsOpen)), topups: sumMoney(money.map((m) => m.topups)),
      balance: balanceRow ? { amountMinor: balanceRow.amountMinor, currency: balanceRow.currency, source: balanceRow.source } : null,
      budgets: (finance?.budgets ?? []).filter((b) => b.channel !== null && ledger.includes(b.channel)),
      deadlines: plan.filter((i) => i.channel === key && i.status !== "ended" && (i.date === null || i.date >= today) && i.date !== null && i.date <= addDays(today, 42)),
      stats: { views, impressions: key === "linkedin" ? sumOf((cm) => cm.impressions) : null, clicks: key === "linkedin" ? sumOf((cm) => cm.clicks) : null },
      funnel,
      deals,
    };
  });
  return { mkt, channels, plan, today };
}
