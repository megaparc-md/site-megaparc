"use client";

import { useMemo, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, KpiStrip, ZeroLine, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { DrillList, DrillPanel, type DrillItem } from "@/components/commercial-desk/drill";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, Field, FormActions, PrototypeMark, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { useQueryValue } from "@/components/commercial-desk/nav-state";
import { useProtoMktText } from "@/components/commercial-desk/proto-mkt-text";
import { Chip, Panel, type Tone } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import { toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «Партнёры · Рекомендации», 86's PROTOTYPE (RM «FINAL BUSINESS ARCHITECTURE», 10.12.2026). A client brought by a person
 * WITHOUT a contract with MEGAPARC — a tenant, an employee, a client, a business contact, an external recommender (acquisition group D of the
 * ONE source dictionary, code «recommendations»): no commission, no attribution to a partner; a thanks is possible only by the OWNER's own
 * decision, case by case, after the contract. Beside it, the partner TYPES the OWNER listed (realtor · broker · consulting · association ·
 * franchise · strategic) — the commission of a partner only by the OWNER's decision. The records are test rows held in this tab only (the
 * registration adds a row in memory, nothing is sent); no real person: the recommender is a role. Drill-down (OWNER R2): every KPI opens
 * its list (`drill=recs:<kpi>`), every row its card (`drill=rec:<id>`), the kind filter is in the address (`status=<kind>`). d5's kit only;
 * imported only through prototypes.tsx (a stub in the production edition).
 */
type Kind = "tenant" | "employee" | "client" | "contact" | "external";
const KINDS: Kind[] = ["tenant", "employee", "client", "contact", "external"];
type Stage = "new" | "qualified" | "viewing" | "negotiation" | "won" | "lost";
type Thanks = "ask" | "decided" | null;
type Rec = { id: string; kind: Kind; by: string; client: string; object: string | null; at: number; stage: Stage; thanks: Thanks; registeredBy: string; note: string | null; history: { at: number; text: string }[] };
type KpiKey = "total" | "work" | "deals" | "thanks";
type PartnerType = "realtor" | "broker" | "consulting" | "association" | "franchise" | "strategic";
const PARTNER_TYPES: PartnerType[] = ["realtor", "broker", "consulting", "association", "franchise", "strategic"];

const STAGE_TONE: Record<Stage, [Tone, IconName]> = {
  new: ["info", "dot"], qualified: ["pending", "checklist"], viewing: ["pending", "eye"], negotiation: ["attention", "deals"], won: ["success", "checkCircle"], lost: ["neutral", "xCircle"],
};
const KIND_ICON: Record<Kind, IconName> = { tenant: "building", employee: "user", client: "users", contact: "briefcase", external: "globe" };
const IN_WORK: Stage[] = ["qualified", "viewing", "negotiation"];
const DAY = 86_400_000;

/** the test rows (demonstration data are not translated — OWNER D9); the recommender is a role, the client a test company */
function seedRecs(now: number): Rec[] {
  const at = (days: number) => now - days * DAY;
  const rec = (id: string, kind: Kind, by: string, client: string, object: string | null, days: number, stage: Stage, thanks: Thanks, history: [number, string][]): Rec => ({
    id, kind, by, client, object, at: at(days), stage, thanks, registeredBy: "Коммерческий менеджер", note: null,
    history: [{ at: at(days), text: "Рекомендация зарегистрирована" }, ...history.map(([d, text]) => ({ at: at(d), text }))],
  });
  return [
    rec("rec-1", "tenant", "Арендатор Creangă 78 · ТЕСТ", "ТЕСТ · Кофейня «Утро»", "moscova-20", 3, "qualified", null, [[2, "Квалифицирован: формат и площадь подходят"]]),
    rec("rec-2", "employee", "Сотрудник · технический отдел", "ТЕСТ · Студия дизайна", "dacia-31", 9, "viewing", null, [[7, "Квалифицирован"], [4, "Назначен просмотр"]]),
    rec("rec-3", "client", "Клиент Moscova 9 · ТЕСТ", "ТЕСТ · Сеть оптики", "moscova-20", 16, "negotiation", null, [[14, "Квалифицирован"], [11, "Просмотр проведён"], [6, "Переговоры начаты"]]),
    rec("rec-4", "contact", "Деловой контакт · ТЕСТ", "ТЕСТ · Пекарня", "moscova-9", 41, "won", "ask", [[38, "Квалифицирован"], [33, "Просмотр проведён"], [25, "Переговоры начаты"], [12, "Договор подписан"]]),
    rec("rec-5", "external", "Внешний рекомендатель · ТЕСТ", "ТЕСТ · Салон", "moscova-20", 22, "lost", null, [[20, "Квалифицирован"], [15, "Закрыто без договора: площадь мала"]]),
    rec("rec-6", "tenant", "Арендатор Dacia 31 · ТЕСТ", "ТЕСТ · Бюро переводов", "moscova-9", 1, "new", null, []),
    rec("rec-7", "contact", "Деловой контакт · ТЕСТ", "ТЕСТ · Магазин чая", "moscova-20", 63, "won", "decided", [[60, "Квалифицирован"], [52, "Просмотр проведён"], [44, "Переговоры начаты"], [30, "Договор подписан"], [21, "Решение OWNER о благодарности принято"]]),
  ];
}

export function RecommendationsPrototype({ ctx }: { ctx: Ctx }) {
  const r = useProtoMktText().recs;
  const n = useKitNumbers();
  const fmt = useFmt();
  const seed = useMemo(() => seedRecs(ctx.now), [ctx.now]);
  const [added, setAdded] = useState<Rec[]>([]);
  const [registering, setRegistering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const drill = useQueryValue("drill");
  const raw = useQueryValue("status");
  const kind: Kind | null = KINDS.includes(raw as Kind) ? (raw as Kind) : null;

  const day = (ms: number) => fmt.dayNumeric(toZoned(ms, ctx.state.config.timezone).date);
  const recs = [...added, ...seed];
  const shown = kind ? recs.filter((x) => x.kind === kind) : recs;
  const kpi: Record<KpiKey, Rec[]> = {
    total: shown,
    work: shown.filter((x) => IN_WORK.includes(x.stage)),
    deals: shown.filter((x) => x.stage === "won"),
    thanks: shown.filter((x) => x.thanks === "ask"),
  };
  const kpiTitle: Record<KpiKey, string> = { total: r.kpi.total, work: r.kpi.work, deals: r.kpi.deals, thanks: r.kpi.thanks };
  const show = (id: string) => setAddress({ query: { drill: `rec:${id}` }, push: true });
  const look = (key: KpiKey) => setAddress({ query: { drill: `recs:${key}` }, push: true });
  const hide = () => setAddress({ query: { drill: null } });
  const setKind = (next: Kind | null) => setAddress({ query: { status: next } });
  const openRec = drill?.startsWith("rec:") ? recs.find((x) => `rec:${x.id}` === drill) ?? null : null;
  const openKpi = (["total", "work", "deals", "thanks"] as KpiKey[]).find((key) => drill === `recs:${key}`) ?? null;

  const stageChip = (stage: Stage) => { const [tone, icon] = STAGE_TONE[stage]; return <Chip tone={tone} icon={icon} label={r.stage[stage]} />; };
  const toDrill = (x: Rec): DrillItem => ({
    id: x.id, title: x.client, meta: [r.kind[x.kind], x.by, x.object ? propertyName(x.object) : null, day(x.at)].filter(Boolean).join(" · "),
    status: stageChip(x.stage), reason: x.thanks ? r.thanks[x.thanks] : undefined, onOpen: () => show(x.id),
  });
  const columns: DataColumn<Rec>[] = [
    { key: "client", label: r.col.client, primary: true, render: (x) => x.client, sortValue: (x) => x.client },
    { key: "by", label: r.col.by, render: (x) => <span className="cd-mkt__lines"><span>{r.kind[x.kind]}</span><span className="cd-mkt__sub">{x.by}</span></span>, sortValue: (x) => r.kind[x.kind] },
    { key: "object", label: r.col.object, render: (x) => (x.object ? propertyName(x.object) : "—"), sortValue: (x) => (x.object ? propertyName(x.object) : null), wideOnly: true },
    { key: "date", label: r.col.date, render: (x) => day(x.at), sortValue: (x) => x.at },
    { key: "stage", label: r.col.stage, render: (x) => stageChip(x.stage), sortValue: (x) => ["new", "qualified", "viewing", "negotiation", "won", "lost"].indexOf(x.stage) },
    { key: "thanks", label: r.col.thanks, render: (x) => (x.thanks ? r.thanks[x.thanks] : "—"), wideOnly: true },
  ];

  return (
    <div className="cd-stack">
      <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={16} /><span>{r.rule}</span></p>
      {notice ? <p className="cd-band cd-band--ok cd-band--inline" role="status"><Icon name="checkCircle" size={16} /><span>{notice}</span></p> : null}
      {/* kit A1: the figures as one strip; «ждут решения о благодарности» a card only above zero, at zero the quiet line */}
      <div className={`cd-summary${kpi.thanks.length ? " has-signal" : ""}`}>
        <KpiStrip label={r.title} items={(["total", "work", "deals"] as const).map((key) => ({
          key, label: r.kpi[key], value: n.number(kpi[key].length), raw: kpi[key].length, note: r.kpi[`${key}Note`], onOpen: () => look(key),
        }))} />
        {kpi.thanks.length
          ? <KpiCard icon="hourglass" label={r.kpi.thanks} value={n.number(kpi.thanks.length)} raw={kpi.thanks.length} note={r.kpi.thanksNote} tone="attention" onOpen={() => look("thanks")} />
          : <ZeroLine items={[{ key: "thanks", label: r.kpi.thanks, onOpen: () => look("thanks") }]} />}
      </div>

      <div className="cd-toolbar" role="group" aria-label={r.kinds.label}>
        <span className="cd-segment" role="group" aria-label={r.kinds.label}>
          <button type="button" className="cd-segment__item" aria-pressed={kind === null} onClick={() => setKind(null)}>{r.kinds.all}</button>
          {KINDS.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={kind === key} onClick={() => setKind(key)}>{r.kind[key]}</button>)}
        </span>
        <button type="button" className="cd-btn is-primary" onClick={() => { setNotice(null); setRegistering(true); }}><Icon name="plus" size={18} /><span>{r.add}</span></button>
      </div>
      {kind ? <p className="cd-muted">{r.kindNote[kind]}</p> : null}

      <Panel title={r.table} count={shown.length}>
        <DataTable caption={r.table} columns={columns} rows={shown} rowKey={(x) => x.id} onOpen={(x) => show(x.id)} defaultSort={{ key: "date", dir: "desc" }}
          empty={<EmptyState icon="users" title={r.empty} action={kind ? <button type="button" className="cd-btn is-secondary" onClick={() => setKind(null)}>{r.reset}</button> : undefined} />} />
      </Panel>

      <Panel title={r.types.title}>
        <p className="cd-drill__note">{r.types.lead}</p>
        <DrillList label={r.types.title} items={PARTNER_TYPES.map((type): DrillItem => ({
          id: type, title: r.types.kind[type], meta: r.types.note[type], status: <Chip tone="neutral" icon="lock" label={r.types.commission} />,
        }))} />
        <p className="cd-muted">{r.types.pending}</p>
      </Panel>

      {openKpi ? (
        <DrillPanel title={kpiTitle[openKpi]} kicker={r.title} count={kpi[openKpi].length} onClose={hide}>
          <DrillList label={kpiTitle[openKpi]} items={kpi[openKpi].slice().sort((a, b) => b.at - a.at).map(toDrill)} />
        </DrillPanel>
      ) : null}
      {openRec ? <RecPanel rec={openRec} day={day} onClose={hide} /> : null}
      {registering ? (
        <RegisterForm onCancel={() => setRegistering(false)} onSave={(row) => {
          setAdded((list) => [{ ...row, id: `rec-new-${list.length + 1}`, at: ctx.now, history: [{ at: ctx.now, text: "Рекомендация зарегистрирована" }] }, ...list]);
          setRegistering(false);
          setNotice(r.form.saved);
        }} />
      ) : null}
    </div>
  );
}

function RecPanel({ rec, day, onClose }: { rec: Rec; day: (ms: number) => string; onClose: () => void }) {
  const r = useProtoMktText().recs;
  const w = r.panel;
  const [tone, icon] = STAGE_TONE[rec.stage];
  return (
    <Drawer title={rec.client} kicker={w.kicker} size="lg" onClose={onClose}
      head={<div className="cd-drawer__chips"><Chip tone="neutral" icon={KIND_ICON[rec.kind]} label={r.kind[rec.kind]} /><Chip tone={tone} icon={icon} label={r.stage[rec.stage]} /><PrototypeMark /></div>}>
      <div className="cd-stack">
        <dl className="cd-facts">
          <div><dt>{w.by}</dt><dd>{rec.by}</dd></div>
          <div><dt>{w.kind}</dt><dd>{r.kind[rec.kind]}</dd></div>
          <div><dt>{w.client}</dt><dd>{rec.client}</dd></div>
          <div><dt>{w.object}</dt><dd>{rec.object ? propertyName(rec.object) : "—"}</dd></div>
          <div><dt>{w.date}</dt><dd>{day(rec.at)}</dd></div>
          <div><dt>{w.stage}</dt><dd>{r.stage[rec.stage]}</dd></div>
          <div><dt>{w.registeredBy}</dt><dd>{rec.registeredBy}</dd></div>
          {rec.note ? <div><dt>{r.form.note}</dt><dd>{rec.note}</dd></div> : null}
        </dl>
        <p className="cd-drill__note">{r.kindNote[rec.kind]}</p>
        <section>
          <h3 className="cd-chart__title">{w.thanks}</h3>
          <p className="cd-drill__note">{w.thanksText}</p>
          {rec.thanks ? <p className="cd-drawer__chips"><Chip tone={rec.thanks === "ask" ? "attention" : "done"} icon={rec.thanks === "ask" ? "hourglass" : "checkCircle"} label={r.thanks[rec.thanks]} /></p> : null}
        </section>
        <section>
          <h3 className="cd-chart__title">{w.history}</h3>
          <DrillList label={w.history} items={rec.history.slice().sort((a, b) => b.at - a.at).map((h, i): DrillItem => ({ id: `${rec.id}-${i}`, title: h.text, meta: day(h.at) }))} />
        </section>
        <div className="cd-drill__foot">
          <button type="button" className="cd-btn is-secondary" disabled aria-describedby={`${rec.id}-proto`}><span>{w.openClient}</span><Icon name="arrowRight" size={16} /></button>
          <p className="cd-muted" id={`${rec.id}-proto`}>{w.protoNote}</p>
        </div>
      </div>
    </Drawer>
  );
}

function RegisterForm({ onCancel, onSave }: { onCancel: () => void; onSave: (row: Omit<Rec, "id" | "at" | "history">) => void }) {
  const r = useProtoMktText().recs;
  const f = r.form;
  const [kind, setKind] = useState<Kind>("tenant");
  const [by, setBy] = useState("");
  const [client, setClient] = useState("");
  const [object, setObject] = useState("");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const dirty = Boolean(by.trim() || client.trim() || object || note.trim());
  const missing = (value: string) => (tried && !value.trim() ? f.required : null);
  const save = () => {
    setTried(true);
    if (!by.trim() || !client.trim()) return;
    onSave({ kind, by: by.trim(), client: client.trim(), object: object || null, stage: "new", thanks: null, registeredBy: "Коммерческий менеджер", note: note.trim() || null });
  };
  return (
    <Drawer title={f.title} kicker={r.title} size="lg" onClose={onCancel} head={<div className="cd-drawer__chips"><PrototypeMark /></div>}>
      <div className="cd-stack">
        <div className="cd-grid2">
          <Field label={f.kind} required>
            {(control) => <select {...control} className="cd-select" value={kind} onChange={(event) => setKind(event.target.value as Kind)}>{KINDS.map((key) => <option key={key} value={key}>{r.kind[key]}</option>)}</select>}
          </Field>
          <Field label={f.name} hint={f.nameHint} required error={missing(by)}>
            {(control) => <input {...control} value={by} maxLength={120} onChange={(event) => setBy(event.target.value)} />}
          </Field>
          <Field label={f.client} hint={f.clientHint} required error={missing(client)}>
            {(control) => <input {...control} value={client} maxLength={160} onChange={(event) => setClient(event.target.value)} />}
          </Field>
          <Field label={f.object} optional>
            {(control) => (
              <select {...control} className="cd-select" value={object} onChange={(event) => setObject(event.target.value)}>
                <option value="">—</option>
                {Object.keys(propertyLabel).map((slug) => <option key={slug} value={slug}>{propertyName(slug)}</option>)}
              </select>
            )}
          </Field>
        </div>
        <Field label={f.note} optional>
          {(control) => <textarea {...control} value={note} maxLength={600} onChange={(event) => setNote(event.target.value)} />}
        </Field>
        <p className="cd-drill__note">{r.kindNote[kind]}</p>
        <FormActions onSave={save} onCancel={onCancel} dirty={dirty} saveLabel={f.save} />
      </div>
    </Drawer>
  );
}

/** the tab's name in «Партнёры» (the production stub answers "": the tab does not exist there) */
export function useRecommendationsTabLabel(): string {
  return useProtoMktText().recs.tab;
}
