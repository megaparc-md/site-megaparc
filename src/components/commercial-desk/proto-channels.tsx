"use client";

import { useCallback, useMemo, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { BarList, FunnelChart, type BarRow, type FunnelStage } from "@/components/commercial-desk/charts";
import { DrillList, linkHref, linkTo, type DrillItem } from "@/components/commercial-desk/drill";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, PrototypeMark, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { useFmt } from "@/components/commercial-desk/labels";
import type { Funnel } from "@/components/commercial-desk/marketing-data";
import { useMktText } from "@/components/commercial-desk/marketing-text";
import { useQueryValue, type DeskLink } from "@/components/commercial-desk/nav-state";
import { ObjectCard } from "@/components/commercial-desk/object-card";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { protoMkt, type Chan, type ChanConn, type ChanKey, type CurAmount, type PlanItem } from "@/components/commercial-desk/proto-mkt-data";
import { useProtoMktText } from "@/components/commercial-desk/proto-mkt-text";
import { Chip, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";

/** a generic sign a channel on its card (OWNER pass 10.12) — never a third party's logo */
const CHANNEL_ICON: Record<ChanKey, IconName> = { "999": "classified", linkedin: "users", google: "globe", facebook: "megaphone", instagram: "image", outdoor: "flag" };

/**
 * COMMERCIAL DESK — «Каналы привлечения · Все каналы», 86's PROTOTYPE (RM «FINAL BUSINESS ARCHITECTURE», 10.12.2026; the place d5 made in the
 * navigation of five groups). One card a channel — 999.md, LinkedIn, Google, Facebook, Instagram, outdoor advertising — with what the OWNER
 * listed: the connection, the person responsible (a role, never a name), the properties, the campaigns, the publications and adverts, the
 * budget, the spend, the commitments, the deadlines, the platform's statistics, the enquiries and the commercial result. The data are the
 * demonstration cabinet's own (proto-mkt-data.ts); a channel without an API says «ручной режим» and shows no figure a platform would send.
 * Drill-down standard (OWNER R2): every card and figure opens something — the channel's side panel is addressed in the query
 * (`drill=chan:<key>`), the full work is the section the record already lives in (Бюджеты и расходы · Объявления 999 · LinkedIn · Сайт · Google).
 * d5's kit only (KpiCard · ObjectCard · BarList · FunnelChart · DataTable · DrillList · Drawer lg); imported only through prototypes.tsx.
 */
const CONN_TONE: Record<ChanConn, [Tone, "checkCircle" | "pulse" | "hourglass" | "note"]> = {
  api: ["success", "checkCircle"], partial: ["info", "pulse"], manual: ["pending", "hourglass"], manualOnly: ["neutral", "note"], none: ["neutral", "note"],
};
const FUNNEL_KEYS: (keyof Funnel)[] = ["leads", "qualified", "viewingsScheduled", "viewingsHeld", "negotiations", "won"];
type Filter = "api" | "manual" | "none";
const FILTERS: Filter[] = ["api", "manual", "none"];
const hasData = (c: Chan) => c.campaigns.length > 0 || c.posts.length > 0 || c.funnel.leads > 0 || c.spend.length > 0;
const filterOf = (c: Chan): Filter => (!hasData(c) ? "none" : c.conn === "api" || c.conn === "partial" ? "api" : "manual");

function useView(ctx: Ctx, properties: DeskProperty[]) {
  const lang = useDeskLang();
  const all = useProtoMktText();
  const p = all.channels;
  const plan = all.plan;
  const x = useMktText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const model = useMemo(() => protoMkt(ctx.now, lang), [ctx.now, lang]);
  const name = useCallback((key: ChanKey) => (key === "google" ? p.googleCard : x.channel[key]), [x, p]);
  const objectName = useCallback((slug: string | null) => (slug ? properties.find((pr) => pr.slug === slug)?.name ?? slug : plan.noObject), [properties, plan]);
  const photoOf = useCallback((slug: string) => { const pr = properties.find((item) => item.slug === slug); return pr?.image ? { src: pr.image, alt: pr.name } : null; }, [properties]);
  const amounts = useCallback((rows: CurAmount[]) => (rows.length ? rows.map((r) => n.money(r.amountMinor, r.currency)).join(" · ") : null), [n]);
  const due = useCallback((item: PlanItem | undefined) => (item?.date ? fmt.dayRelative(item.date, model?.today ?? item.date) : null), [fmt, model]);
  return { p, plan, x, n, fmt, model, name, objectName, photoOf, amounts, due };
}
type View = ReturnType<typeof useView>;

/** a link that keeps «open in a new tab» and otherwise opens the section through linkTo (the return point carries the prototype's title) */
export function SectionLink({ link, label, from }: { link: DeskLink; label: string; from: string }) {
  return (
    <a className="cd-btn is-secondary" href={linkHref(link)} onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      linkTo(link, { from });
    }}>
      <span>{label}</span><Icon name="arrowRight" size={16} />
    </a>
  );
}

/** the marketing section's filter for a card: one ledger channel (Google → the site, where its records live) */
const ledgerKey = (key: ChanKey) => (key === "google" ? "site" : key);

export function ChannelsPrototype({ ctx, properties, title }: { ctx: Ctx; properties: DeskProperty[]; title: string }) {
  const v = useView(ctx, properties);
  const { p, n, model, name, amounts, due } = v;
  const drill = useQueryValue("drill");
  const raw = useQueryValue("status");
  const filter: Filter | null = FILTERS.includes(raw as Filter) ? (raw as Filter) : null;
  const show = (key: ChanKey) => setAddress({ query: { drill: `chan:${key}` }, push: true });
  const hide = () => setAddress({ query: { drill: null } });
  const setFilter = (next: Filter | null) => setAddress({ query: { status: next } });

  if (!model) {
    return (
      <>
        <PageHead title={title} lead={p.lead}><PrototypeMark /></PageHead>
        <EmptyState title={p.filter.none} />
      </>
    );
  }
  const channels = model.channels;
  const shown = filter ? channels.filter((c) => filterOf(c) === filter) : channels;
  const working = channels.filter((c) => filterOf(c) !== "none");
  const leads = channels.reduce((sum, c) => sum + c.funnel.leads, 0);
  const deals = channels.reduce((sum, c) => sum + c.deals.length, 0);
  const next = channels.flatMap((c) => c.deadlines).sort((a, b) => (a.date ?? "") < (b.date ?? "") ? -1 : 1)[0];
  const open = drill?.startsWith("chan:") ? channels.find((c) => `chan:${c.key}` === drill) ?? null : null;

  const leadRows: BarRow[] = channels.map((c) => ({ id: c.key, label: name(c.key), sublabel: p.conn[c.conn], value: c.funnel.leads, onOpen: () => show(c.key) }));
  const dealRows: BarRow[] = channels.filter((c) => hasData(c)).map((c) => ({
    id: c.key, label: name(c.key), sublabel: c.deals.length ? c.deals.map((d) => (d.rent ? n.money(d.rent.amountMinor, d.rent.currency) : "—")).join(" · ") : undefined, value: c.deals.length, onOpen: () => show(c.key),
  }));
  const columns: DataColumn<Chan>[] = [
    { key: "channel", label: p.col.channel, primary: true, render: (c) => <span className="cd-mkt__lines"><span>{name(c.key)}</span><span className="cd-mkt__sub">{p.conn[c.conn]}</span></span>, sortValue: (c) => name(c.key) },
    { key: "owner", label: p.col.owner, render: (c) => p.owner[c.owner], wideOnly: true },
    { key: "campaigns", label: p.col.campaigns, num: true, render: (c) => n.number(c.campaigns.length), sortValue: (c) => c.campaigns.length },
    { key: "posts", label: p.col.posts, num: true, render: (c) => n.number(c.posts.length), sortValue: (c) => c.posts.length, wideOnly: true },
    { key: "leads", label: p.col.leads, num: true, render: (c) => n.number(c.funnel.leads), sortValue: (c) => c.funnel.leads },
    { key: "viewings", label: p.col.viewings, num: true, render: (c) => n.number(c.funnel.viewingsHeld), sortValue: (c) => c.funnel.viewingsHeld, wideOnly: true },
    { key: "deals", label: p.col.deals, num: true, render: (c) => n.number(c.deals.length), sortValue: (c) => c.deals.length },
    { key: "spend", label: p.col.spend, num: true, render: (c) => (c.spend.length ? <span className="cd-mkt__lines">{c.spend.map((r) => <span key={r.currency}>{n.money(r.amountMinor, r.currency)}</span>)}</span> : "—") },
    { key: "next", label: p.col.next, render: (c) => due(c.deadlines[0]) ?? "—", sortValue: (c) => c.deadlines[0]?.date ?? "9999" },
  ];

  return (
    <>
      <PageHead eyebrow={p.eyebrow} title={title} lead={p.lead} />
      <PrototypeMark variant="band" />
      <div className="cd-kgrid">
        <KpiCard icon="megaphone" label={p.kpi.working} value={n.number(working.length)} raw={working.length}
          note={p.kpi.workingNote(working.filter((c) => filterOf(c) === "api").length, working.filter((c) => filterOf(c) === "manual").length)} onOpen={() => setFilter(null)} />
        <KpiCard icon="inbox" label={p.kpi.leads} value={n.number(leads)} raw={leads} note={p.kpi.leadsNote}
          onOpen={() => linkTo({ section: "marketing", filters: { tab: "funnel" } }, { from: title })} />
        <KpiCard icon="check" label={p.kpi.deals} value={n.number(deals)} raw={deals} note={p.kpi.dealsNote}
          onOpen={() => linkTo({ section: "marketing", filters: { tab: "results" } }, { from: title })} />
        <KpiCard icon="clock" label={p.kpi.next} value={next ? due(next) : p.kpi.nextNone} raw={next ? 1 : 0} note={next ? `${name(next.channel)} · ${next.title}` : undefined}
          tone={next && next.date !== null && next.date <= model.today ? "attention" : undefined} onOpen={() => linkTo({ section: "contentPlan" }, { from: title })} />
      </div>

      <div className="cd-toolbar" role="group" aria-label={p.filter.label}>
        <span className="cd-segment" role="group" aria-label={p.filter.label}>
          <button type="button" className="cd-segment__item" aria-pressed={filter === null} onClick={() => setFilter(null)}>{p.filter.all}</button>
          {FILTERS.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={filter === key} onClick={() => setFilter(key)}>{p.filter[key]}</button>)}
        </span>
      </div>

      <Panel title={p.cards} count={shown.length}>
        <div className="cd-kgrid cd-kgrid--cards">
          {shown.map((c) => {
            const [tone, icon] = CONN_TONE[c.conn];
            return (
              <ObjectCard key={c.key} name={name(c.key)} icon={CHANNEL_ICON[c.key]} openLabel={p.open} onOpen={() => show(c.key)}
                status={<Chip tone={tone} icon={icon} label={p.conn[c.conn]} />}
                meta={p.owner[c.owner]}
                facts={[
                  { label: p.fact.leads, value: n.number(c.funnel.leads) },
                  { label: p.fact.campaigns, value: n.number(c.campaigns.length) },
                  { label: p.fact.spend, value: amounts(c.spend) ?? p.noSpend },
                  { label: p.fact.next, value: due(c.deadlines[0]) ?? p.noNext },
                ]} />
            );
          })}
        </div>
      </Panel>

      <div className="cd-cardgrid">
        <div className="cd-cardgrid__main">
          <BarList title={p.byLeads} subtitle={p.byLeadsSub} rows={leadRows} format={(value) => n.number(value)} onOpen={(row) => show(row.id as ChanKey)} />
        </div>
        <div className="cd-cardgrid__side">
          <BarList title={p.byDeals} subtitle={p.byDealsSub} rows={dealRows} format={(value) => n.number(value)} onOpen={(row) => show(row.id as ChanKey)} />
        </div>
      </div>

      <Panel title={p.table} className="cd-chan__tablebox">
        <DataTable caption={p.table} columns={columns} rows={shown} rowKey={(c) => c.key} onOpen={(c) => show(c.key)} defaultSort={{ key: "leads", dir: "desc" }} />
      </Panel>

      {open ? <ChannelPanel v={v} c={open} title={title} onClose={hide} /> : null}
    </>
  );
}

function ChannelPanel({ v, c, title, onClose }: { v: View; c: Chan; title: string; onClose: () => void }) {
  const { p: pc, plan, x, n, fmt, name, objectName, photoOf, amounts, due, model } = v;
  const w = pc.panel;
  const k = useKitR2Text().drill;
  const today = model?.today ?? "";
  const [tone, icon] = CONN_TONE[c.conn];
  const here = `${title} · ${name(c.key)}`;
  const funnelLink: DeskLink = { section: "marketing", filters: { tab: "funnel", channel: ledgerKey(c.key) } };
  const stages: FunnelStage[] = FUNNEL_KEYS.map((key) => ({ id: key, label: pc.funnel[key as keyof typeof pc.funnel], value: c.funnel[key] }));
  const spendFirst = c.spend[0] ?? null;

  const posts: DrillItem[] = c.posts.map((post) => ({
    id: post.id, title: post.title,
    meta: [plan.status[post.status], post.langs ? plan.langs(post.langs.join(" · ")) : null, post.views !== null ? plan.views(n.number(post.views)) : null].filter(Boolean).join(" · "),
    due: post.date ? { text: fmt.dayRelative(post.date, today), late: post.date < today && post.status !== "ended" } : undefined,
    onOpen: () => linkTo({ section: "channels", filters: c.key === "linkedin" ? { part: "ads", promo: "plan" } : { part: "ads" } }, { from: here }),
  }));
  const campaigns: DrillItem[] = c.campaigns.map((camp) => ({
    id: camp.id, title: camp.name,
    meta: `${objectName(camp.object)} · ${x.campaigns.status2[camp.status]}${camp.startsOn || camp.endsOn ? ` · ${camp.startsOn ? fmt.dayNumeric(camp.startsOn) : "…"} — ${camp.endsOn ? fmt.dayNumeric(camp.endsOn) : "…"}` : ""}`,
    onOpen: () => linkTo({ section: "marketing", filters: { tab: "campaigns", drill: `campaign:${camp.id}` } }, { from: here }),
  }));
  const budgets: DrillItem[] = c.budgets.map((b) => ({
    id: b.id, title: b.name,
    meta: b.status === "approved" && b.remainder !== null ? w.remainder(n.money(b.remainder, b.currency)) : w.proposed,
    amount: n.money(b.amountMinor, b.currency),
    onOpen: () => linkTo({ section: "marketing", filters: { tab: "budgets", drill: `budget:${b.id}` } }, { from: here }),
  }));
  const deadlines: DrillItem[] = c.deadlines.map((item) => ({
    id: item.id, title: item.title, meta: `${plan.kind[item.kind]} · ${objectName(item.object)}`,
    due: item.date ? { text: due(item) ?? "", late: item.date <= today } : undefined,
    onOpen: () => linkTo(item.link, { from: here }),
  }));
  const results: DrillItem[] = c.deals.map((d) => ({
    id: d.id, title: `${objectName(d.object)}${d.unit ? ` · ${d.unit}` : ""}`, meta: w.rent12,
    amount: d.rent ? n.money(d.rent.amountMinor, d.rent.currency) : undefined,
    onOpen: () => linkTo({ section: "marketing", filters: { tab: "results" } }, { from: here }),
  }));

  const section = (head: string, body: ReactNode) => <section><h3 className="cd-chart__title">{head}</h3>{body}</section>;
  return (
    <Drawer title={name(c.key)} kicker={w.kicker} size="lg" onClose={onClose}
      head={<div className="cd-drawer__chips"><Chip tone={tone} icon={icon} label={pc.conn[c.conn]} /><span className="cd-chip">{pc.owner[c.owner]}</span><PrototypeMark /></div>}>
      <div className="cd-stack">
        <div className="cd-kgrid">
          <KpiCard icon="inbox" label={pc.funnel.leads} value={n.number(c.funnel.leads)} raw={c.funnel.leads} onOpen={() => linkTo(funnelLink, { from: here })} />
          <KpiCard icon="eye" label={pc.funnel.viewingsHeld} value={n.number(c.funnel.viewingsHeld)} raw={c.funnel.viewingsHeld} onOpen={() => linkTo(funnelLink, { from: here })} />
          <KpiCard icon="check" label={pc.funnel.won} value={n.number(c.deals.length)} raw={c.deals.length} onOpen={() => linkTo({ section: "marketing", filters: { tab: "results" } }, { from: here })} />
          <KpiCard icon="wallet" label={w.spend} value={spendFirst ? n.money(spendFirst.amountMinor, spendFirst.currency) : null} raw={spendFirst?.amountMinor ?? null}
            note={c.spend.length > 1 ? c.spend.slice(1).map((r) => n.money(r.amountMinor, r.currency)).join(" · ") : undefined}
            onOpen={() => linkTo({ section: "marketing", filters: { tab: "ledger", channel: ledgerKey(c.key) } }, { from: here })} />
        </div>

        {section(w.connection, (
          <>
            <p className="cd-drill__note">{pc.connNote[c.conn]}</p>
            <dl className="cd-facts">
              <div><dt>{w.mode}</dt><dd>{pc.conn[c.conn]}</dd></div>
              <div><dt>{w.from}</dt><dd>{c.leadsAuto ? w.fromAuto : w.fromManual}</dd></div>
              <div><dt>{w.lastData}</dt><dd>{c.lastData ? n.stamp(c.lastData) : "—"}</dd></div>
              <div><dt>{w.owner}</dt><dd>{pc.owner[c.owner]}</dd></div>
            </dl>
          </>
        ))}

        {section(w.objects, c.objects.length || c.brand ? (
          <>
            {c.brand ? <p className="cd-drawer__chips"><span className="cd-chip">{pc.brand}</span></p> : null}
            <div className="cd-objpicker">
              {c.objects.map((slug) => (
                <ObjectCard key={slug} size="sm" name={objectName(slug)} photo={photoOf(slug)} openLabel={k.openSection(objectName(slug))}
                  onOpen={() => linkTo({ section: "properties", filters: { property: slug } }, { from: here })} />
              ))}
            </div>
          </>
        ) : <p className="cd-muted">{w.noObjects}</p>)}

        {section(w.campaigns, campaigns.length ? <DrillList label={w.campaigns} items={campaigns} /> : <p className="cd-muted">{w.noCampaigns}</p>)}

        {section(w.posts, posts.length ? <DrillList label={w.posts} items={posts} /> : <p className="cd-muted">{c.key === "google" ? w.postsGoogle : w.noPosts}</p>)}

        {section(w.money, (
          <>
            <dl className="cd-facts">
              <div><dt>{w.spend}</dt><dd>{amounts(c.spend) ?? "—"}</dd></div>
              <div><dt>{w.commitments}</dt><dd>{amounts(c.commitments) ?? "—"}</dd></div>
              <div><dt>{w.topups}</dt><dd>{amounts(c.topups) ?? "—"}</dd></div>
              <div><dt>{w.balance}</dt><dd>{c.balance ? `${n.money(c.balance.amountMinor, c.balance.currency)} · ${c.balance.source === "api" ? w.balanceApi : w.balanceManual}` : "—"}</dd></div>
            </dl>
            <h4 className="cd-chart__title">{w.budgets}</h4>
            {budgets.length ? <DrillList label={w.budgets} items={budgets} /> : <p className="cd-muted">{w.noBudgets}</p>}
          </>
        ))}

        {section(w.deadlines, deadlines.length ? <DrillList label={w.deadlines} items={deadlines} /> : <p className="cd-muted">{w.noDeadlines}</p>)}

        {section(w.stats, c.stats.views !== null || c.stats.impressions !== null ? (
          <dl className="cd-facts">
            {c.stats.views !== null ? <div><dt>{w.views}</dt><dd>{n.number(c.stats.views)}</dd></div> : null}
            {c.stats.impressions !== null ? <div><dt>{w.impressions}</dt><dd>{n.number(c.stats.impressions)}</dd></div> : null}
            {c.stats.clicks !== null ? <div><dt>{w.clicks}</dt><dd>{n.number(c.stats.clicks)}</dd></div> : null}
          </dl>
        ) : <p className="cd-muted">{c.key === "google" ? w.statsGoogle : w.noStats}</p>)}

        <FunnelChart title={w.funnel} subtitle={w.funnelSub} stages={stages} format={(value) => n.number(value)} onOpen={() => linkTo(funnelLink, { from: here })} />

        {section(w.results, results.length ? <DrillList label={w.results} items={results} /> : <p className="cd-muted">{w.noResults}</p>)}

        <div className="cd-drill__foot">
          {c.key === "999" || c.key === "linkedin" ? <SectionLink link={{ section: "channels", filters: c.key === "linkedin" ? { part: "ads", promo: "linkedin" } : { part: "ads" } }} label={k.openSection(w.openAds)} from={here} /> : null}
          {c.key === "google" ? <SectionLink link={{ section: "channels", filters: { part: "google" } }} label={k.openSection(w.openGoogle)} from={here} /> : null}
          <SectionLink link={{ section: "marketing", filters: { tab: "ledger", channel: ledgerKey(c.key) } }} label={k.openSection(w.openMoney)} from={here} />
        </div>
      </div>
    </Drawer>
  );
}
