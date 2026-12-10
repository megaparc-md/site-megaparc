"use client";

import { useCallback, useMemo } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { DrillList, DrillPanel, linkTo, type DrillItem } from "@/components/commercial-desk/drill";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { EmptyState, PrototypeMark } from "@/components/commercial-desk/kit-v2";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { useFmt } from "@/components/commercial-desk/labels";
import { useMktText } from "@/components/commercial-desk/marketing-text";
import { useQueryValue } from "@/components/commercial-desk/nav-state";
import { ObjectCard } from "@/components/commercial-desk/object-card";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { SectionLink } from "@/components/commercial-desk/proto-channels";
import { protoMkt, type ChanKey, type PlanItem, type PlanKind, type PlanStatus } from "@/components/commercial-desk/proto-mkt-data";
import { useProtoMktText } from "@/components/commercial-desk/proto-mkt-text";
import { Chip, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import { addDays, weekdayOf, type LocalDate } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «Контент-план», 86's PROTOTYPE (RM «FINAL BUSINESS ARCHITECTURE», 10.12.2026; the place d5 made in the group
 * «Маркетинг»). A VIEW over what the Desk already holds — never a record of its own: the planned LinkedIn publications, the 999.md adverts'
 * end and payment, the campaigns' start and end, the budgets awaiting the OWNER's decision (proto-mkt-data.ts → planOf). Two views in the
 * address (`view=dates|objects`), the filters `channel` and `object`; every figure and line opens something (OWNER R2 drill-down): a KPI
 * opens its list (`drill=plan:<kpi>`), a line opens its card (`drill=item:<id>`), the card leads to the section where the record is kept and to
 * the channel's card of «Каналы привлечения». d5's kit only; imported only through prototypes.tsx (a stub in the production edition).
 */
const STATUS_TONE: Record<PlanStatus, [Tone, IconName]> = {
  draft: ["neutral", "note"], planned: ["info", "calendar"], active: ["success", "pulse"], waiting: ["attention", "hourglass"], ended: ["done", "checkCircle"],
};
const KIND_ICON: Record<PlanKind, IconName> = {
  post: "megaphone", advertEnd: "classified", advertPay: "wallet", campaignStart: "flag", campaignEnd: "flag", budgetDecision: "wallet",
};
const WEEKS = 6;
const PAST_DAYS = 14;
type ViewKey = "dates" | "objects";
type KpiKey = "next30" | "week" | "undated";

const monday = (date: LocalDate): LocalDate => addDays(date, 1 - weekdayOf(date));
const byDate = (a: PlanItem, b: PlanItem) => ((a.date ?? "9999") + (a.time ?? "")).localeCompare((b.date ?? "9999") + (b.time ?? "")) || a.title.localeCompare(b.title);

export function ContentPlanPrototype({ ctx, properties, title }: { ctx: Ctx; properties: DeskProperty[]; title: string }) {
  const lang = useDeskLang();
  const all = useProtoMktText();
  const p = all.plan;
  const pc = all.channels;
  const x = useMktText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const k = useKitR2Text().drill;
  const model = useMemo(() => protoMkt(ctx.now, lang), [ctx.now, lang]);
  const drill = useQueryValue("drill");
  const view: ViewKey = useQueryValue("view") === "objects" ? "objects" : "dates";
  const rawChannel = useQueryValue("channel");
  const rawObject = useQueryValue("object");

  const name = useCallback((key: ChanKey) => (key === "google" ? "Google" : x.channel[key]), [x]);
  const propertyName = useCallback((slug: string) => properties.find((pr) => pr.slug === slug)?.name ?? slug, [properties]);
  const photoOf = useCallback((slug: string) => { const pr = properties.find((item) => item.slug === slug); return pr?.image ? { src: pr.image, alt: pr.name } : null; }, [properties]);
  const objectLabel = useCallback((item: PlanItem) => (item.object ? propertyName(item.object) : item.kind === "post" ? p.brand : p.noObject), [propertyName, p]);

  if (!model) {
    return (
      <>
        <PageHead eyebrow={p.eyebrow} title={title} lead={p.lead}><PrototypeMark /></PageHead>
        <EmptyState icon="calendar" title={p.empty} />
      </>
    );
  }
  const today = model.today;
  const items = model.plan;
  const channelsHere = [...new Set(items.map((i) => i.channel))];
  const objectsHere = [...new Set(items.map((i) => i.object).filter((o): o is string => o !== null))];
  const channel = channelsHere.includes(rawChannel as ChanKey) ? (rawChannel as ChanKey) : null;
  const object = rawObject && objectsHere.includes(rawObject) ? rawObject : null;
  const shown = items.filter((i) => (!channel || i.channel === channel) && (!object || i.object === object));
  const filtered = channel !== null || object !== null;

  const open = (item: PlanItem) => setAddress({ query: { drill: `item:${item.id}` }, push: true });
  const hide = () => setAddress({ query: { drill: null } });
  const set = (key: "view" | "channel" | "object", value: string | null) => setAddress({ query: { [key]: value } });

  const weekStart = monday(today);
  const live = (i: PlanItem) => i.status !== "ended";
  const kpiItems: Record<KpiKey, PlanItem[]> = {
    next30: shown.filter((i) => live(i) && i.date !== null && i.date >= today && i.date <= addDays(today, 30)),
    week: shown.filter((i) => live(i) && i.kind !== "post" && i.date !== null && i.date >= weekStart && i.date < addDays(weekStart, 7)),
    undated: shown.filter((i) => i.date === null),
  };
  const liveObjects = new Set(shown.filter((i) => live(i) && i.object !== null).map((i) => i.object as string));

  const due = (item: PlanItem) => (item.date ? `${fmt.dayRelative(item.date, today)}${item.time ? `, ${item.time}` : ""}` : p.panel.noDate);
  const toDrill = (item: PlanItem): DrillItem => {
    const [tone, icon] = STATUS_TONE[item.status];
    return {
      id: item.id, title: item.title,
      meta: [p.kind[item.kind], name(item.channel), objectLabel(item), item.langs ? p.langs(item.langs.join(" · ")) : null, item.views !== null ? p.views(n.number(item.views)) : null].filter(Boolean).join(" · "),
      due: item.date ? { text: due(item), late: item.date < today && live(item) } : undefined,
      status: <Chip tone={tone} icon={icon} label={p.status[item.status]} />,
      onOpen: () => open(item),
    };
  };
  const list = (rows: PlanItem[], label: string) => <DrillList label={label} items={rows.map(toDrill)} />;

  /* the dates view: the past fortnight · six weeks from this Monday · the items without a date; the rest counted, never hidden silently */
  const past = shown.filter((i) => i.date !== null && i.date < today && i.date >= addDays(today, -PAST_DAYS)).sort(byDate);
  const weeks = Array.from({ length: WEEKS }, (_, w) => {
    const from = addDays(weekStart, w * 7), to = addDays(from, 6);
    return { from, to, rows: shown.filter((i) => i.date !== null && i.date >= (w === 0 ? today : from) && i.date <= to).sort(byDate) };
  });
  const undated = kpiItems.undated.slice().sort(byDate);
  const outside = shown.filter((i) => i.date !== null && (i.date < addDays(today, -PAST_DAYS) || i.date > addDays(weekStart, WEEKS * 7 - 1))).length;

  /* the objects view: one block a property (its card and its lines), then the brand and the lines without a property */
  const groups = [...new Set(shown.map((i) => i.object))]
    .map((slug) => ({ slug, rows: shown.filter((i) => i.object === slug).sort(byDate) }))
    .sort((a, b) => (a.slug === null ? 1 : b.slug === null ? -1 : byDate(a.rows[0], b.rows[0])));

  const openItem = drill?.startsWith("item:") ? items.find((i) => `item:${i.id}` === drill) ?? null : null;
  const openKpi = (["next30", "week", "undated"] as KpiKey[]).find((key) => drill === `plan:${key}`) ?? null;
  const kpiTitle: Record<KpiKey, string> = { next30: p.kpi.next30, week: p.kpi.week, undated: p.kpi.undated };

  return (
    <>
      <PageHead eyebrow={p.eyebrow} title={title} lead={p.lead}><PrototypeMark /></PageHead>
      <PrototypeMark variant="band" />
      <div className="cd-kgrid">
        <KpiCard icon="calendar" label={p.kpi.next30} value={n.number(kpiItems.next30.length)} raw={kpiItems.next30.length} note={p.kpi.next30Note}
          onOpen={() => setAddress({ query: { drill: "plan:next30" }, push: true })} />
        <KpiCard icon="clock" label={p.kpi.week} value={n.number(kpiItems.week.length)} raw={kpiItems.week.length} note={p.kpi.weekNote}
          tone={kpiItems.week.some((i) => i.status === "waiting") ? "attention" : undefined} onOpen={() => setAddress({ query: { drill: "plan:week" }, push: true })} />
        <KpiCard icon="hourglass" label={p.kpi.undated} value={n.number(kpiItems.undated.length)} raw={kpiItems.undated.length} note={p.kpi.undatedNote}
          tone={kpiItems.undated.length ? "attention" : undefined} onOpen={() => setAddress({ query: { drill: "plan:undated" }, push: true })} />
        <KpiCard icon="building" label={p.kpi.objects} value={n.number(liveObjects.size)} raw={liveObjects.size} note={p.kpi.objectsNote}
          onOpen={() => set("view", "objects")} />
      </div>

      <div className="cd-toolbar" role="group" aria-label={p.view.label}>
        <span className="cd-segment" role="group" aria-label={p.view.label}>
          {(["dates", "objects"] as ViewKey[]).map((key) => (
            <button key={key} type="button" className="cd-segment__item" aria-pressed={view === key} onClick={() => set("view", key === "dates" ? null : key)}>{p.view[key]}</button>
          ))}
        </span>
        <select className="cd-select cd-select--auto" value={channel ?? ""} onChange={(event) => set("channel", event.target.value || null)} aria-label={p.channel.label}>
          <option value="">{p.channel.all}</option>
          {channelsHere.map((key) => <option key={key} value={key}>{name(key)}</option>)}
        </select>
        <select className="cd-select cd-select--auto" value={object ?? ""} onChange={(event) => set("object", event.target.value || null)} aria-label={p.object.label}>
          <option value="">{p.object.all}</option>
          {objectsHere.map((slug) => <option key={slug} value={slug}>{propertyName(slug)}</option>)}
        </select>
        {filtered ? (
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ query: { channel: null, object: null } })}>
            <Icon name="close" size={16} /><span>{p.reset}</span>
          </button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <EmptyState icon="calendar" title={p.empty} action={filtered ? <button type="button" className="cd-btn is-secondary" onClick={() => setAddress({ query: { channel: null, object: null } })}>{p.reset}</button> : undefined} />
      ) : view === "dates" ? (
        <>
          {weeks.map((week, w) => (week.rows.length ? (
            <Panel key={week.from} title={w === 0 ? p.thisWeek : p.week(fmt.dayMonth(week.from), fmt.dayMonth(week.to))} count={week.rows.length}>
              {list(week.rows, w === 0 ? p.thisWeek : p.week(fmt.dayMonth(week.from), fmt.dayMonth(week.to)))}
            </Panel>
          ) : null))}
          {undated.length ? <Panel title={p.undated} count={undated.length}>{list(undated, p.undated)}</Panel> : null}
          {past.length ? <Panel title={p.earlier} count={past.length}>{list(past, p.earlier)}</Panel> : null}
          {outside ? <p className="cd-muted">{p.outside(outside)}</p> : null}
        </>
      ) : (
        groups.map((group) => (
          <Panel key={group.slug ?? "none"} title={group.slug ? propertyName(group.slug) : `${p.brand} · ${p.noObject}`} count={group.rows.length}>
            <div className="cd-cardgrid">
              <div className="cd-cardgrid__main">{list(group.rows, group.slug ? propertyName(group.slug) : p.noObject)}</div>
              {group.slug ? (
                <div className="cd-cardgrid__side">
                  <ObjectCard size="sm" name={propertyName(group.slug)} photo={photoOf(group.slug)} openLabel={k.openSection(propertyName(group.slug))}
                    onOpen={() => linkTo({ section: "properties", filters: { property: group.slug as string } }, { from: title })} />
                </div>
              ) : null}
            </div>
          </Panel>
        ))
      )}

      {openKpi ? (
        <DrillPanel title={kpiTitle[openKpi]} kicker={p.panel.kicker} count={kpiItems[openKpi].length} onClose={hide}>
          {list(kpiItems[openKpi].slice().sort(byDate), kpiTitle[openKpi])}
        </DrillPanel>
      ) : null}

      {openItem ? (
        <ItemPanel item={openItem} today={today} title={title} channelName={name(openItem.channel)} objectLabel={objectLabel(openItem)}
          photo={openItem.object ? photoOf(openItem.object) : null} propertyName={propertyName} due={due(openItem)} sectionNames={{ ads: pc.panel.openAds, money: pc.panel.openMoney }} onClose={hide} />
      ) : null}
    </>
  );
}

function ItemPanel({ item, today, title, channelName, objectLabel, photo, propertyName, due, sectionNames, onClose }: {
  item: PlanItem; today: LocalDate; title: string; channelName: string; objectLabel: string; photo: { src: string; alt?: string } | null;
  propertyName: (slug: string) => string; due: string; sectionNames: { ads: string; money: string }; onClose: () => void;
}) {
  const p = useProtoMktText().plan;
  const n = useKitNumbers();
  const fmt = useFmt();
  const k = useKitR2Text().drill;
  const [tone, icon] = STATUS_TONE[item.status];
  const here = `${title} · ${item.title}`;
  const inMoney = item.link.section === "marketing";
  return (
    <Drawer title={item.title} kicker={p.panel.kicker} size="lg" onClose={onClose}
      head={<div className="cd-drawer__chips"><Chip tone="neutral" icon={KIND_ICON[item.kind]} label={p.kind[item.kind]} /><Chip tone={tone} icon={icon} label={p.status[item.status]} /><PrototypeMark /></div>}>
      <div className="cd-stack">
        <dl className="cd-facts">
          <div><dt>{p.panel.what}</dt><dd>{p.kind[item.kind]}</dd></div>
          <div><dt>{p.panel.date}</dt><dd>{item.date ? `${fmt.dayMonth(item.date)} · ${due}` : p.panel.noDate}</dd></div>
          {item.time ? <div><dt>{p.panel.time}</dt><dd>{item.time}</dd></div> : null}
          <div><dt>{p.panel.channel}</dt><dd>{channelName}</dd></div>
          <div><dt>{p.panel.object}</dt><dd>{objectLabel}</dd></div>
          <div><dt>{p.panel.status}</dt><dd>{p.status[item.status]}{item.date && item.date < today && item.status !== "ended" ? ` · ${due}` : ""}</dd></div>
          {item.langs ? <div><dt>{p.panel.langs}</dt><dd>{item.langs.join(" · ")}</dd></div> : null}
          {item.views !== null ? <div><dt>{p.panel.views}</dt><dd>{n.number(item.views)}</dd></div> : null}
          <div><dt>{p.panel.source}</dt><dd>{inMoney ? sectionNames.money : sectionNames.ads}</dd></div>
        </dl>
        {item.object ? (
          <div className="cd-objpicker">
            <ObjectCard size="sm" name={propertyName(item.object)} photo={photo} openLabel={k.openSection(propertyName(item.object))}
              onOpen={() => linkTo({ section: "properties", filters: { property: item.object as string } }, { from: here })} />
          </div>
        ) : null}
        <div className="cd-drill__foot">
          <SectionLink link={item.link} label={inMoney ? p.panel.openMoney : p.panel.openAds} from={here} />
          <SectionLink link={{ section: "channels", filters: { drill: `chan:${item.channel}` } }} label={`${p.panel.openChannel} · ${channelName}`} from={here} />
        </div>
      </div>
    </Drawer>
  );
}
