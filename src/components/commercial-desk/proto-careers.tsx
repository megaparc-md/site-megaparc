"use client";

import { useMemo, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, KpiStrip, ZeroLine, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { ApprovalChip, LangTabs, type ApprovalState } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, Field, FormActions, PrototypeMark, useUnsavedGuard, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { useFmt } from "@/components/commercial-desk/labels";
import { useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { useCareersText, type CareersText } from "@/components/commercial-desk/proto-careers-text";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import { Chip, PageHead, Panel } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import vacancies from "@/data/vacancies.json";

/**
 * COMMERCIAL DESK — «ВАКАНСИИ» (prototype; RM 10.12.2026 after the OWNER «FINAL BUSINESS ARCHITECTURE»: УПРАВЛЕНИЕ КОНТЕНТОМ = Сайт ·
 * Медиатека · Вакансии). The CMS object «careers» as the employees will see it: the list of the site's vacancies — the title, the
 * description and the status open / closed, the content in RO · RU · EN (the interface RO / RU) — and the same draft → approval as
 * «Сайт»: a draft is saved, sent for approval with all three languages filled, approved by ANOTHER employee with the right to approve
 * content (four eyes) or returned with a reason; the approved version reaches the site with the next release of the site.
 *
 * Demonstration only, like the media library: the seed is the site's own published vacancies (src/data/vacancies.json — never invented
 * content), the changes live in this tab and nothing is sent; the production edition aliases this module to a stub (prototypes.tsx).
 * The Careers section stays an information section: no apply action, no mailbox, no pay figure here.
 */

type Lang = "ro" | "ru" | "en";
const CONTENT_LANGS: Lang[] = ["ro", "ru", "en"];
type Content = Record<Lang, { title: string; summary: string }>;
type Status = "open" | "closed";
type Version = { status: Status; content: Content; n: number; at: number; by: string | null };
type Draft = { status: Status; content: Content; by: string; at: number; state: "draft" | "review" | "returned"; sentBy: string | null; sentAt: number | null; returned: { by: string; reason: string } | null };
type Vacancy = { id: string; order: number; category: string; live: Version | null; draft: Draft | null };

type Source = { id: string; order: number; category: string; status: string; publishedAt: string | null; i18n: Record<Lang, { title: string; summary: string }> };
function seed(): Vacancy[] {
  return (vacancies.vacancies as unknown as Source[]).map((item): Vacancy => ({
    id: item.id,
    order: item.order,
    category: item.category,
    live: {
      status: item.status === "closed" ? "closed" : "open",
      content: Object.fromEntries(CONTENT_LANGS.map((lang) => [lang, { title: item.i18n[lang]?.title ?? "", summary: item.i18n[lang]?.summary ?? "" }])) as Content,
      n: 1,
      at: item.publishedAt ? Date.parse(`${item.publishedAt}T12:00:00Z`) : 0,
      by: null,
    },
    draft: null,
  })).sort((a, b) => a.order - b.order);
}

const emptyContent = (): Content => ({ ro: { title: "", summary: "" }, ru: { title: "", summary: "" }, en: { title: "", summary: "" } });
const current = (item: Vacancy) => item.draft ?? item.live;
const missingOf = (content: Content) => CONTENT_LANGS.filter((lang) => !content[lang].title.trim() || !content[lang].summary.trim());
const approvalOf = (item: Vacancy): ApprovalState | null => (item.draft ? item.draft.state : item.live ? "approved" : null);
const sameContent = (a: Content, b: Content) => CONTENT_LANGS.every((lang) => a[lang].title === b[lang].title && a[lang].summary === b[lang].summary);

function StatusChip({ status, v }: { status: Status; v: CareersText }) {
  return status === "open" ? <Chip tone="success" icon="checkCircle" label={v.status.open} /> : <Chip tone="neutral" icon="ban" label={v.status.closed} />;
}

const SORT_KEYS = ["title", "status", "approval", "updated"] as const;
const SORTS = ["none", ...SORT_KEYS.flatMap((key) => [`${key}-asc`, `${key}-desc`] as const)] as const;
const APPROVALS = ["any", "draft", "review", "returned", "approved"] as const;

export function VacanciesPrototype({ ctx }: { ctx: Ctx }) {
  const v = useCareersText();
  const n = useKitNumbers();
  const fmt = useFmt();
  const ui = useDeskLang();
  const [items, setItems] = useState<Vacancy[]>(seed);
  const [status, setStatus] = useQueryParam("vstatus", ["all", "open", "closed"] as const, "all");
  const [approval, setApproval] = useQueryParam("approval", APPROVALS, "any");
  const [sortKey, setSortKey] = useQueryParam("sort", SORTS, "none");
  const openId = useQueryValue("vacancy");
  const [creating, setCreating] = useState<Vacancy | null>(null);
  const approvalWords = usePremiumText().editor.approval;
  const titleOf = (item: Vacancy) => {
    const content = current(item)?.content;
    const lang: Lang = ui === "ru" ? "ru" : "ro";
    return content?.[lang].title || content?.ro.title || content?.ru.title || v.newOne;
  };
  const stamp = (ms: number) => (ms ? fmt.stamp(ctx.state, ms) : "—");
  const person = (id: string | null) => (id ? fmt.staffName(ctx.state, id) : v.site);

  const counts = useMemo(() => ({
    open: items.filter((item) => item.live?.status === "open").length,
    closed: items.filter((item) => item.live?.status === "closed").length,
    review: items.filter((item) => item.draft?.state === "review").length,
    drafts: items.filter((item) => item.draft && item.draft.state !== "review").length,
  }), [items]);
  const shown = items.filter((item) => (status === "all" || current(item)?.status === status) && (approval === "any" || approvalOf(item) === approval));
  const filtered = status !== "all" || approval !== "any";
  const reset = () => setAddress({ query: { vstatus: null, approval: null } });

  const columns: DataColumn<Vacancy>[] = [
    {
      key: "title", label: v.cols.title, primary: true, sortValue: (item) => titleOf(item),
      render: (item) => <><b className="cd-cx-one" title={titleOf(item)}>{titleOf(item)}</b><span className="cd-cx-sub">{v.category[item.category] ?? item.category}</span></>,
    },
    { key: "status", label: v.cols.status, sortValue: (item) => current(item)?.status ?? null, render: (item) => { const c = current(item); return c ? <StatusChip status={c.status} v={v} /> : "—"; } },
    { key: "approval", label: v.cols.approval, sortValue: (item) => approvalOf(item), render: (item) => <ApprovalChip state={approvalOf(item)} /> },
    {
      key: "langs", label: v.cols.langs, wideOnly: true,
      render: (item) => { const c = current(item); const missing = c ? missingOf(c.content) : CONTENT_LANGS; return missing.length ? <span className="is-late">{v.missing(missing.map((lang) => lang.toUpperCase()).join(" · "))}</span> : "RO · RU · EN"; },
    },
    { key: "updated", label: v.cols.updated, wideOnly: true, sortValue: (item) => item.draft?.at ?? item.live?.at ?? null, render: (item) => stamp(item.draft?.at ?? item.live?.at ?? 0) },
  ];
  const sort: DataSort | null = sortKey === "none" ? null : { key: sortKey.slice(0, sortKey.lastIndexOf("-")), dir: sortKey.endsWith("-asc") ? "asc" : "desc" };

  const open = creating ?? (openId ? items.find((item) => item.id === openId) ?? null : null);
  const update = (next: Vacancy) => setItems((list) => (list.some((item) => item.id === next.id) ? list.map((item) => (item.id === next.id ? next : item)) : [...list, next]));
  const close = () => { setCreating(null); setAddress({ query: { vacancy: null } }); };

  const states: { key: string; icon: "ban" | "hourglass" | "note"; label: string; note: string; count: number; open: () => void }[] = [
    { key: "closed", icon: "ban", label: v.kpi.closed, note: v.kpiNote.closed, count: counts.closed, open: () => setAddress({ query: { vstatus: "closed", approval: null } }) },
    { key: "review", icon: "hourglass", label: v.kpi.review, note: v.kpiNote.review, count: counts.review, open: () => setAddress({ query: { vstatus: null, approval: "review" } }) },
    { key: "drafts", icon: "note", label: v.kpi.drafts, note: v.kpiNote.drafts, count: counts.drafts, open: () => setAddress({ query: { vstatus: null, approval: "draft" } }) },
  ];
  return (
    <>
      <PageHead eyebrow={v.eyebrow} title={v.title} lead={v.lead}>
        {ctx.may("cms.edit") ? (
          <button type="button" className="cd-btn is-primary" onClick={() => setCreating({ id: `new-${items.length + 1}-${ctx.now}`, order: (items.at(-1)?.order ?? 0) + 10, category: "operations", live: null, draft: null })}>
            <Icon name="plus" size={16} /><span>{v.add}</span>
          </button>
        ) : null}
      </PageHead>
      <PrototypeMark variant="band" />
      {/* kit A1: the open vacancies always a figure of the strip, the other states only when they hold something; «На согласовании»
          above zero is the signal card (a decision is waited for); the zeros fold into ZeroLine — the same doors (audit 11.12) */}
      <div className={`cd-summary cd-vac__summary${counts.review ? " has-signal" : ""}`}>
        <KpiStrip label={v.kpi.label} items={[
          { key: "open", label: v.kpi.open, value: n.number(counts.open), raw: counts.open, note: v.kpiNote.open, onOpen: () => setAddress({ query: { vstatus: "open", approval: null } }) },
          ...states.filter((item) => item.count > 0 && item.key !== "review").map((item) => ({ key: item.key, label: item.label, value: n.number(item.count), raw: item.count, note: item.note, onOpen: item.open })),
        ]} />
        {states.filter((item) => item.key === "review" && item.count > 0).map((item) => <KpiCard key={item.key} icon={item.icon} label={item.label} value={n.number(item.count)} raw={item.count} note={item.note} onOpen={item.open} />)}
        {states.some((item) => item.count === 0) ? <ZeroLine title={v.zeros} items={states.filter((item) => item.count === 0).map((item) => ({ key: item.key, label: item.label, onOpen: item.open }))} /> : null}
      </div>
      <div className="cd-toolbar" role="group" aria-label={v.filters.label}>
        <span className="cd-segment" role="group" aria-label={v.filters.status}>
          {(["all", "open", "closed"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={status === key} onClick={() => setStatus(key)}>{v.filters[key]}</button>)}
        </span>
        <label className="cd-ld-filter"><span>{v.filters.approval}</span>
          <select className="cd-select cd-select--sm" value={approval} onChange={(event) => setApproval(event.target.value as (typeof APPROVALS)[number])}>
            <option value="any">{v.filters.anyApproval}</option>
            {APPROVALS.filter((key) => key !== "any").map((key) => <option key={key} value={key}>{approvalWords[key]}</option>)}
          </select>
        </label>
        {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={reset}>{v.filters.reset}</button> : null}
      </div>
      <p className="cd-muted" role="status">{filtered ? `${v.shown(shown.length, items.length)} · ` : ""}{v.demo}</p>
      <Panel title={v.panel} count={shown.length} className="cd-panelbox--table">
        <DataTable<Vacancy> caption={v.panel} columns={columns} rows={shown} rowKey={(item) => item.id} onOpen={(item) => setAddress({ query: { vacancy: item.id }, push: true })}
          sort={sort} onSort={(next) => setSortKey(`${next.key}-${next.dir}` as (typeof SORTS)[number])} rowTone={(item) => (item.draft?.state === "returned" ? "attention" : null)}
          empty={<EmptyState icon="briefcase" title={filtered ? v.empty : v.none} action={filtered ? <button type="button" className="cd-btn is-secondary is-sm" onClick={reset}>{v.filters.reset}</button> : undefined} />} />
      </Panel>
      {open ? <VacancyEditor key={open.id} ctx={ctx} item={open} v={v} stamp={stamp} person={person} onChange={(next) => { update(next); if (creating) { setCreating(null); setAddress({ query: { vacancy: next.id }, push: false }); } }} onClose={close} /> : null}
    </>
  );
}

function VacancyEditor({ ctx, item, v, stamp, person, onChange, onClose }: {
  ctx: Ctx; item: Vacancy; v: CareersText; stamp: (ms: number) => string; person: (id: string | null) => string; onChange: (next: Vacancy) => void; onClose: () => void;
}) {
  const ui = useDeskLang();
  const base = item.draft ?? item.live;
  const [lang, setLang] = useState<DeskLang>(ui === "ru" ? "ru" : "ro");
  const [content, setContent] = useState<Content>(() => (base ? structuredClone(base.content) : emptyContent()));
  const [status, setStatus] = useState<Status>(base?.status ?? "open");
  const [reason, setReason] = useState("");
  const [giving, setGiving] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const dirty = !base || !sameContent(content, base.content) || status !== base.status;
  const guard = useUnsavedGuard(dirty && (Boolean(base) || missingOf(content).length < CONTENT_LANGS.length));
  const actor = ctx.actor.id;
  const missing = missingOf(content);
  const edit = ctx.may("cms.edit");
  const mayApprove = ctx.may("cms.approve");
  const author = item.draft?.sentBy ?? item.draft?.by ?? null;
  const fourEyes = author !== actor;
  const l = lang as Lang;
  const liveText = item.live?.content[l];
  const leave = () => { if (guard.confirmLeave()) onClose(); };
  const say = (text: string) => setDone(text);

  const saveDraft = () => {
    const draft: Draft = { status, content: structuredClone(content), by: actor, at: Date.now(), state: "draft", sentBy: null, sentAt: null, returned: item.draft?.returned ?? null };
    onChange({ ...item, draft });
    say(v.done.saved);
  };
  const submit = () => {
    if (!item.draft) return;
    onChange({ ...item, draft: { ...item.draft, state: "review", sentBy: actor, sentAt: Date.now(), returned: null } });
    say(v.done.submitted);
  };
  const approve = () => {
    if (!item.draft) return;
    onChange({ ...item, live: { status: item.draft.status, content: item.draft.content, n: (item.live?.n ?? 0) + 1, at: Date.now(), by: actor }, draft: null });
    say(v.done.approved);
  };
  const giveBack = () => {
    if (!item.draft || !reason.trim()) return;
    onChange({ ...item, draft: { ...item.draft, state: "returned", returned: { by: actor, reason: reason.trim() } } });
    setGiving(false); setReason(""); say(v.done.returned);
  };
  const discard = () => {
    if (!item.draft) return;
    onChange({ ...item, draft: null });
    if (item.live) { setContent(structuredClone(item.live.content)); setStatus(item.live.status); }
    say(v.done.discarded);
  };

  const title = (item.draft ?? item.live)?.content[ui === "ru" ? "ru" : "ro"].title || v.newOne;
  const head = (
    <div className="cd-drawer__chips">
      <ApprovalChip state={approvalOf(item)} />
      {base ? <StatusChip status={base.status} v={v} /> : null}
      <span className="cd-muted">{item.live ? (item.live.by ? v.live(item.live.n, stamp(item.live.at), person(item.live.by)) : v.original) : v.newOne}</span>
    </div>
  );
  return (
    <Drawer title={title} kicker={v.kicker} size="lg" onClose={leave} head={head}>
      <PrototypeMark />
      {item.draft?.returned && item.draft.state === "returned" ? <p className="cd-band cd-band--warn" role="status"><Icon name="alert" size={18} /><span>{v.returned(person(item.draft.returned.by), item.draft.returned.reason)}</span></p> : null}
      {item.draft ? <p className="cd-muted">{item.draft.state === "review" && item.draft.sentAt ? v.inReview(person(item.draft.sentBy), stamp(item.draft.sentAt)) : v.draftBy(person(item.draft.by), stamp(item.draft.at))}</p> : null}
      {done ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{done}</span></p> : null}
      <div className="cd-narrow">
        <Field label={v.fields.status} hint={v.fields.statusHint} changed={Boolean(item.live) && status !== item.live?.status}>
          {(control) => (
            <select {...control} className="cd-select" value={status} disabled={!edit || item.draft?.state === "review"} onChange={(event) => setStatus(event.target.value as Status)}>
              <option value="open">{v.status.open}</option>
              <option value="closed">{v.status.closed}</option>
            </select>
          )}
        </Field>
        <LangTabs value={lang} onChange={setLang} missing={missing as DeskLang[]} />
        {lang === "en" ? <p className="cd-muted"><Icon name="globe" size={14} /> {v.fields.en}</p> : null}
        <Field label={v.fields.title} required changed={Boolean(liveText) && content[l].title !== liveText?.title}>
          {(control) => <input {...control} type="text" lang={lang} maxLength={120} value={content[l].title} disabled={!edit || item.draft?.state === "review"} onChange={(event) => setContent({ ...content, [l]: { ...content[l], title: event.target.value } })} />}
        </Field>
        <Field label={v.fields.summary} hint={v.fields.summaryHint} required changed={Boolean(liveText) && content[l].summary !== liveText?.summary}>
          {(control) => <textarea {...control} rows={5} lang={lang} maxLength={400} value={content[l].summary} disabled={!edit || item.draft?.state === "review"} onChange={(event) => setContent({ ...content, [l]: { ...content[l], summary: event.target.value } })} />}
        </Field>
        {liveText && (content[l].title !== liveText.title || content[l].summary !== liveText.summary) ? (
          <p className="cd-muted"><b>{v.onSite}</b> {liveText.title} — {liveText.summary}</p>
        ) : null}
        {edit && item.draft?.state !== "review" ? (
          <FormActions onSave={saveDraft} onCancel={leave} dirty={dirty} disabled={!dirty || missing.length === CONTENT_LANGS.length} saveLabel={v.saveDraft} sticky={false} />
        ) : null}
        {item.draft && !dirty ? (
          <div className="cd-actions">
            {edit && item.draft.state !== "review" ? <button type="button" className="cd-btn is-primary" disabled={missing.length > 0} onClick={submit}><Icon name="check" size={16} /><span>{v.submit}</span></button> : null}
            {item.draft.state === "review" && mayApprove && fourEyes ? <button type="button" className="cd-btn is-primary" onClick={approve}><Icon name="checkCircle" size={16} /><span>{v.approve}</span></button> : null}
            {item.draft.state === "review" && mayApprove && fourEyes ? <button type="button" className="cd-btn is-secondary" aria-expanded={giving} onClick={() => setGiving(!giving)}><span>{v.giveBack}</span></button> : null}
            {edit && item.draft.state !== "review" ? <button type="button" className="cd-btn is-tertiary" onClick={discard}><span>{v.discard}</span></button> : null}
          </div>
        ) : null}
        {item.draft && !dirty && item.draft.state !== "review" && missing.length ? <p className="cd-muted">{v.submitNeeds(missing.map((code) => code.toUpperCase()).join(" · "))}</p> : null}
        {item.draft?.state === "review" ? <p className="cd-muted">{!mayApprove ? v.noRight : !fourEyes ? v.fourEyes : null}</p> : null}
        {giving ? (
          <div className="cd-panel">
            <Field label={v.reason} hint={v.reasonHint} required>
              {(control) => <textarea {...control} rows={2} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />}
            </Field>
            <div className="cd-actions"><button type="button" className="cd-btn is-primary" disabled={!reason.trim()} onClick={giveBack}><span>{v.giveBackSubmit}</span></button></div>
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}
