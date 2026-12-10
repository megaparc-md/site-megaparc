"use client";

import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import type { CmsApi } from "@/components/commercial-desk/cms";
import { PREVIEW_DRAFT, PREVIEW_READY, type PreviewDraft } from "@/components/commercial-desk/cms-preview-protocol";
import { cmsApprovalState, kitApprovalRole, type CmsEditorObject, type CmsObjectAnswer, type CmsRevision, type CmsVersion } from "@/components/commercial-desk/cms-remote";
import { useCmsText, type CmsText } from "@/components/commercial-desk/cms-text";
import { ApprovalChip, ApprovalTrail, CategoryLabel, ChangedTag, CompareView, EditorCard, EditorSplit, LangTabs, PhotoGrid, PreviewFrame, StickyActions, VersionCard, type CompareRow, type CompareText, type PhotoOption } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt } from "@/components/commercial-desk/labels";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import type { DeskAnswer } from "@/components/visit-planner/remote";
import { CMS_BASIS_MAX, CMS_LANGS, canonicalCmsFields, cmsBasisProblem, cmsCategory, cmsChangedSlots, cmsSections, cmsShortId, cmsSlots, validateCmsFields, type CmsAccent, type CmsError, type CmsFields, type CmsLang, type CmsObject, type CmsSlot, type CmsValue } from "@/lib/visits/cms-schema";

/**
 * WEBSITE CONTENT · the page editor (Drawer xl · EditorSplit — the Desk's one editor pattern, d5's kit): the form of the object's schema
 * slots on the right, the preview of the REAL page blocks on the left (PreviewFrame — the preview page /desk/preview/ framed at the width
 * of a computer, a tablet or a phone, fed with the draft by postMessage; the page itself brings the edited section into view and marks it,
 * data-active). Three views: the texts and photographs · the comparison with the approved version (CompareView — before sending and while
 * approving) · the history of versions (VersionCard, with the way back to any approved version) and the journal. What is saved is only the
 * set of slots that differ from the site's own texts; the server validates it with the same schema, computes its category and route, and
 * journals it. Never a raw field name or key on screen.
 */

type Tab = "edit" | "compare" | "history";
type Notice = { tone: "ok" | "warn" | "error"; text: string } | null;

const same = (a: CmsValue | undefined, b: CmsValue | undefined) => canonicalCmsFields({ v: a ?? "" }) === canonicalCmsFields({ v: b ?? "" });
/** the slots whose value differs from the site's own text — what a draft carries */
const changedOf = (values: CmsFields, site: CmsFields): CmsFields => Object.fromEntries(Object.entries(values).filter(([id, value]) => !same(value, site[id])));
/** what the editor opens with: the site's texts, then the approved snapshot, then the open draft */
const startOf = (answer: CmsObjectAnswer, site: CmsFields): CmsFields => ({ ...site, ...(answer.draft?.fields ?? answer.live?.fields ?? {}) });
/** the approved content as the site shows it: the site's texts under the approved snapshot */
const approvedOf = (answer: CmsObjectAnswer, site: CmsFields): CmsFields => ({ ...site, ...(answer.live?.fields ?? {}) });

const textOf = (value: CmsValue | undefined, lang: CmsLang): string => {
  if (!value || typeof value === "string") return "";
  const text = (value as Record<CmsLang, string | CmsAccent>)[lang];
  if (typeof text === "string") return text;
  return text ? `${text.lead} ${text.accent}`.trim() : "";
};

/* ------------------------------------------------------------------ */
/* the fields                                                           */
/* ------------------------------------------------------------------ */

function problemText(c: CmsText, error: CmsError, slot: CmsSlot): string {
  const base = c.problem[error.problem];
  const text = slot.max && error.problem === "too-long" ? `${base} ${c.maxChars(slot.max)}` : base;
  return error.part ? `${error.part === "lead" ? c.lead2 : c.accent}: ${text}` : text;
}

function FieldError({ id, errors, slot, c }: { id: string; errors: CmsError[]; slot: CmsSlot; c: CmsText }) {
  if (!errors.length) return null;
  return <span id={id} className="cd-field__error" role="alert">{errors.map((error) => problemText(c, error, slot)).join(" ")}</span>;
}

/**
 * one slot of the schema. `base` — the approved text of the slot (the site's own text before the first approval): a field that differs
 * from it carries the kit's mark (.cd-field.is-changed + «изменено») and the way back to it.
 */
function SlotField({ slot, value, base, live, lang, ui, errors, photos, disabled, onChange, c }: {
  slot: CmsSlot; value: CmsValue | undefined; base: CmsValue | undefined; live: boolean; lang: CmsLang; ui: DeskLang; errors: CmsError[];
  photos: CmsEditorObject["photos"]; disabled: boolean; onChange: (value: CmsValue) => void; c: CmsText;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const mine = errors.filter((error) => error.slot === slot.id && (!error.lang || error.lang === lang));
  const changed = !same(value, base);
  const field = `cd-field cd-cmsfield${changed ? " is-changed" : ""}`;
  const reset = changed && !disabled ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => base !== undefined && onChange(base)}>{live ? c.resetApproved : c.resetSlot}</button> : null;
  const label = slot.label[ui];
  const hint = slot.hint ? <span className="cd-muted">{slot.hint[ui]}</span> : null;
  const mark = changed ? <ChangedTag /> : null;

  if (slot.kind === "order") {
    // one of the allowed arrangements only — the anchored scenes (tour, film, formats, plans, calculation, viewing) never move
    return (
      <div className={field} role="group" aria-labelledby={`${id}-label`}>
        <span id={`${id}-label`} className="cd-field__label">{label}{mark}</span>
        {hint}
        <span className="cd-segment">
          {(slot.options ?? []).map((option) => (
            <button key={option} type="button" className="cd-segment__item" aria-pressed={value === option} disabled={disabled} onClick={() => onChange(option)}>{slot.optionLabels?.[option]?.[ui] ?? option}</button>
          ))}
        </span>
        <FieldError id={errorId} errors={mine} slot={slot} c={c} />
        {reset}
      </div>
    );
  }

  if (slot.kind === "photo") {
    const options = (photos[slot.id] ?? []).map((photo) => ({ id: photo.id, src: photo.src, caption: photo.caption[ui] }));
    const chosen = typeof value === "string" && value ? [value] : [];
    return (
      <div className={field}>
        <span className="cd-field__label">{label}{mark}</span>
        <PhotoGrid options={options} value={chosen} max={1} disabled={disabled} label={`${label} · ${c.photoPick}`} onChange={(ids) => onChange(ids[0] ?? "")} />
        <FieldError id={errorId} errors={mine} slot={slot} c={c} />
        {reset}
      </div>
    );
  }

  const record = (value && typeof value === "object" ? value : {}) as Record<CmsLang, string | CmsAccent>;
  const put = (next: string | CmsAccent) => onChange({ ...record, [lang]: next } as CmsValue);
  const described = mine.length ? errorId : undefined;

  if (slot.kind === "accent") {
    const current = (record[lang] && typeof record[lang] === "object" ? record[lang] : { lead: "", accent: "" }) as CmsAccent;
    const total = `${current.lead.trim()} ${current.accent.trim()}`.trim().length;
    return (
      <fieldset className={field} aria-describedby={described}>
        <legend className="cd-field__label">{label}{mark}{slot.max ? <em>{c.counter(total, slot.max)}</em> : null}</legend>
        {hint}
        <label className="cd-field"><span className="cd-field__label">{c.lead2}</span><input value={current.lead} disabled={disabled} lang={lang} aria-invalid={mine.some((error) => error.part !== "accent") || undefined} onChange={(event) => put({ ...current, lead: event.target.value })} /></label>
        <label className="cd-field"><span className="cd-field__label">{c.accent}</span><input value={current.accent} disabled={disabled} lang={lang} aria-invalid={mine.some((error) => error.part === "accent") || undefined} onChange={(event) => put({ ...current, accent: event.target.value })} /></label>
        <FieldError id={errorId} errors={mine} slot={slot} c={c} />
        {reset}
      </fieldset>
    );
  }

  const text = typeof record[lang] === "string" ? (record[lang] as string) : "";
  const counter = slot.max ? <em>{c.counter(text.trim().length, slot.max)}</em> : null;
  return (
    <label className={field}>
      <span className="cd-field__label">{label}{mark}{counter}</span>
      {hint}
      {slot.kind === "text"
        ? <textarea value={text} rows={slot.lines?.[1] ?? 2} disabled={disabled} lang={lang} aria-invalid={mine.length > 0 || undefined} aria-describedby={described} onChange={(event) => put(event.target.value)} />
        : <input value={text} disabled={disabled} lang={lang} aria-invalid={mine.length > 0 || undefined} aria-describedby={described} onChange={(event) => put(event.target.value)} />}
      <FieldError id={errorId} errors={mine} slot={slot} c={c} />
      {reset}
    </label>
  );
}

/** how the page reads in a search result: the title and description being edited, the page's own address (never editable) */
function SearchSnippet({ object, lang, title, description, c }: { object: CmsObject; lang: CmsLang; title: string; description: string; c: CmsText }) {
  const address = `www.megaparc.md${lang === "ro" ? "" : `/${lang}`}/projects/${object}/`;
  return (
    <figure className="cd-cmssnippet" aria-label={c.seoSnippet}>
      <figcaption className="cd-field__label">{c.seoSnippet}</figcaption>
      <p className="cd-cmssnippet__url" lang={lang}>{address}</p>
      <p className="cd-cmssnippet__title" lang={lang}>{title || "—"}</p>
      <p className="cd-cmssnippet__text" lang={lang}>{description || "—"}</p>
      <p className="cd-muted">{c.seoNote}</p>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* compare · history                                                    */
/* ------------------------------------------------------------------ */

/**
 * every slot of the object as a row of the kit's comparison, in the three languages: a text (an accented title as one line), an
 * arrangement by its name in that language, a photograph as the approved frame itself
 */
function compareRows(object: CmsObject, before: CmsFields, after: CmsFields, ui: DeskLang, photos: CmsEditorObject["photos"]): CompareRow[] {
  const photoOf = (slot: CmsSlot, id: CmsValue | undefined): PhotoOption | null => {
    const photo = (photos[slot.id] ?? []).find((item) => item.id === id);
    return photo ? { id: photo.id, src: photo.src, caption: photo.caption[ui] } : null;
  };
  const words = (slot: CmsSlot, value: CmsValue | undefined): CompareText =>
    Object.fromEntries(CMS_LANGS.map((code) => [code, slot.kind === "order" ? (typeof value === "string" && value ? slot.optionLabels?.[value]?.[code] ?? value : "") : textOf(value, code)]));
  return cmsSlots(object).map((slot): CompareRow => (slot.kind === "photo"
    ? { id: slot.id, label: slot.label[ui], kind: "photo", before: photoOf(slot, before[slot.id]), after: photoOf(slot, after[slot.id]) }
    : { id: slot.id, label: slot.label[ui], kind: "text", before: words(slot, before[slot.id]), after: words(slot, after[slot.id]) }));
}

/**
 * the versions of the page (VersionCard: who wrote it, who approved it and in which role, on what basis, which fields changed, the
 * approval path) — the open draft first, then the approved snapshots; any approved version can be taken back into work (a new draft
 * from it, which goes through approval again). Under them, folded: the journal, line by line.
 */
function History({ ctx, api, object, canEdit, dirty, busy, liveN, labelOf, onRestore, c }: {
  ctx: Ctx; api: CmsApi; object: CmsObject; canEdit: boolean; dirty: boolean; busy: boolean; liveN: number | null;
  labelOf: (slotId: string) => string; onRestore: (n: number) => void; c: CmsText;
}) {
  const fmt = useFmt();
  const e = usePremiumText().editor;
  const stamp = (at: number) => fmt.stamp(ctx.state, at);
  const [versions, setVersions] = useState<CmsVersion[] | null>(null);
  const [journal, setJournal] = useState<CmsRevision[] | null>(null);
  useEffect(() => {
    let alive = true;
    void api.versions(object).then((answer) => { if (alive) setVersions("data" in answer ? answer.data.versions : []); });
    void api.revisions(object).then((answer) => { if (alive) setJournal("data" in answer ? answer.data.revisions : []); });
    return () => { alive = false; };
  }, [api, object]);
  if (!versions) return <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{c.loading}</p>;
  const roleText = (item: CmsRevision) => {
    if (!item.role) return "";
    const kit = kitApprovalRole(item.role);
    return ` · ${e.trail.approved[kit.role]}${kit.self ? ` · ${e.trail.self}` : ""}`;
  };
  return (
    <>
      {!versions.some((version) => version.n > 0) ? <p className="cd-muted">{c.historyEmpty}</p> : null}
      {dirty && canEdit ? <p className="cd-band cd-band--info" role="note"><Icon name="note" size={18} /><span>{c.restoreNeedSave}</span></p> : null}
      <div className="cd-stack">
        {versions.map((version) => (
          <VersionCard key={version.n} version={version} state={version.status} labelOf={labelOf} stamp={stamp} current={version.n > 0 && version.n === liveN}
            actions={version.n > 0 && canEdit ? <button type="button" className="cd-btn is-secondary is-sm" disabled={busy || dirty} onClick={() => onRestore(version.n)}>{c.restore}</button> : undefined} />
        ))}
      </div>
      {journal?.length ? (
        <details className="cd-disclosure">
          <summary>{c.journal}</summary>
          <ol className="cd-timeline">
            {journal.map((item) => (
              <li key={item.n}>
                <p className="cd-timeline__text">{c.kinds[item.kind]}{item.snapshot ? ` · ${c.versionNo(item.snapshot)}` : ""}</p>
                <p className="cd-timeline__meta">
                  {stamp(item.at)}{item.by ? ` · ${fmt.person(item.by)}` : ""}{item.kind === "approved" ? roleText(item) : ""}
                  {item.kind === "approved" ? ` · ${c.fingerprint(cmsShortId(item.fingerprint))}` : ""}
                </p>
                {item.category ? <p className="cd-timeline__meta"><CategoryLabel category={item.category} /></p> : null}
                {item.basis ? <p className="cd-timeline__meta">{item.kind === "returned" ? item.basis : c.basisShown(item.basis)}</p> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the editor                                                           */
/* ------------------------------------------------------------------ */

/** the notices that apply now, as one band of the kit: one line each, the icon of the band's tone */
function Bands({ tone, icon, lines, live = false }: { tone: "info" | "warn"; icon: "note" | "lock" | "alert"; lines: (string | null | false | undefined)[]; live?: boolean }) {
  const shown = lines.filter((line): line is string => typeof line === "string" && line.length > 0);
  if (!shown.length) return null;
  return <p className={`cd-band cd-band--${tone}`} role={live ? "status" : "note"}><Icon name={icon} size={18} /><span>{shown.map((line, index) => <Fragment key={index}>{index ? <br /> : null}{line}</Fragment>)}</span></p>;
}

function Body({ ctx, api, object, name, data, previewHref, answer, setAnswer, onClose }: {
  ctx: Ctx; api: CmsApi; object: CmsObject; name: string; data: CmsEditorObject; previewHref: string;
  answer: CmsObjectAnswer; setAnswer: (answer: CmsObjectAnswer) => void; onClose: () => void;
}) {
  const c = useCmsText();
  const ui = useDeskLang();
  const fmt = useFmt();
  const stamp = useCallback((at: number) => fmt.stamp(ctx.state, at), [fmt, ctx.state]);
  const site = data.values;
  const [values, setValues] = useState<CmsFields>(() => startOf(answer, site));
  const [lang, setLang] = useState<CmsLang>(ui);
  const [active, setActive] = useState<string>(cmsSections(object)[0]?.id ?? "hero");
  // the approver opens a draft waiting for them on the comparison with the approved version
  const [tab, setTab] = useState<Tab>(() => (answer.draft?.status === "review" && answer.mayApprove ? "compare" : "edit"));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirm, setConfirm] = useState<null | "close" | "discard" | "return" | "submit">(null);
  const [reason, setReason] = useState("");
  const [basis, setBasis] = useState("");

  const changed = useMemo(() => changedOf(values, site), [values, site]);
  const saved = useMemo(() => changedOf(startOf(answer, site), site), [answer, site]);
  const approved = useMemo(() => approvedOf(answer, site), [answer, site]);
  const dirty = canonicalCmsFields(changed) !== canonicalCmsFields(saved);
  const draftErrors = useMemo(() => validateCmsFields(object, changed, "draft"), [object, changed]);
  const readyErrors = useMemo(() => validateCmsFields(object, changed, "ready"), [object, changed]);
  const missing = CMS_LANGS.filter((code) => readyErrors.some((error) => error.lang === code && error.problem === "empty"));
  const errorLangs = CMS_LANGS.map((code) => [code, draftErrors.filter((error) => error.lang === code).length] as const).filter(([, n]) => n > 0);

  const status = answer.draft?.status ?? null;
  const rev = answer.draft?.rev ?? 0;
  const canEdit = answer.canEdit;

  const draft: PreviewDraft = useMemo(() => ({ type: PREVIEW_DRAFT, object, lang, fields: changed, focus: active }), [object, lang, changed, active]);

  const failure = useCallback((result: DeskAnswer<CmsObjectAnswer>) => {
    if ("data" in result) return false;
    if (result.waiting) { setNotice({ tone: "warn", text: c.stepUp }); return true; }
    const text = result.error === "stale" || result.status === 409 ? c.stale : result.status === 403 ? c.forbidden : result.error === "invalid" || result.status === 400 ? c.invalid : fmt.server(result.error);
    setNotice({ tone: "error", text });
    return true;
  }, [c, fmt]);

  /** run one guarded action; `reset` — the editor takes the server's state as its new start (approve · discard · restore) */
  const act = useCallback(async (run: (after: (result: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>, done: string, reset = false) => {
    setBusy(true);
    setNotice(null);
    const apply = (result: DeskAnswer<CmsObjectAnswer>) => {
      if (failure(result) || !("data" in result)) return false;
      setAnswer(result.data);
      if (reset) setValues(startOf(result.data, site));
      setNotice({ tone: "ok", text: done });
      return true;
    };
    const result = await run(apply);
    let applied = false;
    if ("waiting" in result && result.waiting) failure(result);
    else applied = apply(result);
    setBusy(false);
    return applied;
  }, [failure, setAnswer, site]);

  const save = () => void act((after) => api.save(object, rev, changed, after), c.saved);
  const submit = () => {
    if (dirty) { setNotice({ tone: "warn", text: c.needSave }); return; }
    if (readyErrors.length) { setNotice({ tone: "warn", text: c.needReady }); return; }
    // the author sends what they see: the comparison with the approved version stands above the basis
    setTab("compare");
    setConfirm("submit");
  };
  const sendForApproval = () => {
    const text = basis.trim();
    if (cmsBasisProblem(text)) { setNotice({ tone: "warn", text: c.basisNeed }); return; }
    setConfirm(null);
    setBasis("");
    void act((after) => api.submit(object, rev, text, after), c.submitted);
  };
  const approve = () => void act((after) => api.approve(object, rev, after), c.approved, true);
  const giveBack = () => { const text = reason.trim(); if (!text) return; setConfirm(null); setReason(""); void act((after) => api.giveBack(object, rev, text, after), c.returned); };
  const discard = () => { setConfirm(null); void act((after) => api.discard(object, rev, after), c.discarded, true); };
  const restore = (n: number) => void act((after) => api.restore(object, n, rev, after), c.restored, true).then((done) => { if (done) setTab("edit"); });
  // the Drawer re-arms its focus trap whenever its onClose changes — one stable callback reads the current state (never a new one a render)
  const closeNow = useRef<() => void>(onClose);
  useEffect(() => { closeNow.current = dirty && canEdit ? () => setConfirm("close") : onClose; }, [dirty, canEdit, onClose]);
  const close = useCallback(() => closeNow.current(), []);

  const sections = cmsSections(object);
  const slots = cmsSlots(object);
  const labelOf = useCallback((slotId: string) => slots.find((slot) => slot.id === slotId)?.label[ui] ?? slotId, [slots, ui]);
  const disabled = !canEdit || busy;
  const reviewing = status === "review" && answer.mayApprove && !dirty;
  // the category the server will compute from the slots actually changed against the approved content (the strictest risk wins)
  const category = useMemo(() => cmsCategory(object, cmsChangedSlots(answer.live?.fields ?? {}, changed)), [object, answer.live, changed]);
  const serverState = cmsApprovalState(object, answer.live, answer.draft);
  const state = dirty ? "draft" : serverState;
  // the head names the category of what is open: the unsaved edits as the server will read them, or the saved draft as it read it
  const shownCategory = dirty ? category : answer.draft?.category ?? null;
  const rows = useMemo(() => compareRows(object, approved, values, ui, data.photos), [object, approved, values, ui, data.photos]);
  const activeTitle = sections.find((section) => section.id === active)?.title[ui];

  const head = (
    <div className="cd-drawer__chips">
      <ApprovalChip state={state} />
      <CategoryLabel category={shownCategory} />
      {answer.live ? <span className="cd-muted">{c.version(answer.live.n, stamp(answer.live.at), fmt.person(answer.live.by))}</span> : <span className="cd-muted">{c.original}</span>}
      {answer.isOwner && state === "owner_decision" ? <b>{c.ownerQueue}</b> : null}
    </div>
  );

  return (
    <Drawer title={name} kicker={c.kicker} size="xl" onClose={close} head={head}>
      {/* R2: at most one quiet band and one warning above the editor — the lines that apply, together (never a stack of bands) */}
      <Bands tone="info" icon={canEdit ? "note" : "lock"} live={status === "review" && Boolean(answer.draft?.basis)} lines={[api.demo ? c.demo : null, canEdit ? null : c.readOnly, status === "review" && answer.draft?.basis ? c.basisShown(answer.draft.basis) : null]} />
      <Bands tone="warn" icon="alert" live lines={[status === "review" && !answer.mayApprove && answer.approveBlock && answer.approveBlock !== "forbidden" ? c.block[answer.approveBlock] : null, answer.draft?.returned && status === "draft" ? c.returnedLine(fmt.person(answer.draft.returned.by), answer.draft.returned.reason) : null]} />
      {notice ? <p className={`cd-band cd-band--${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}><Icon name={notice.tone === "ok" ? "checkCircle" : "alert"} size={18} /><span>{notice.text}</span></p> : null}
      <EditorSplit preview={<PreviewFrame href={previewHref} message={draft} readyType={PREVIEW_READY} title={c.preview} block={tab === "edit" ? activeTitle : undefined} note={c.previewNote} />}>
        {answer.draft ? (
          <EditorCard title={c.trailTitle}>
            <ApprovalTrail state={serverState} submitted={answer.draft.submitted ? { name: answer.draft.submitted.by, at: answer.draft.submitted.at } : null} approval={null} returned={answer.draft.returned} stamp={stamp} />
          </EditorCard>
        ) : null}
        <div className="cd-toolbar">
          <span className="cd-segment" role="group" aria-label={name}>
            {(["edit", "compare", "history"] as Tab[]).map((key) => (
              <button key={key} type="button" className="cd-segment__item" aria-pressed={tab === key} onClick={() => setTab(key)}>{c.tabs[key]}</button>
            ))}
          </span>
          {tab === "edit" ? <LangTabs value={lang} onChange={(next) => setLang(next)} missing={missing} /> : null}
        </div>
        {errorLangs.length ? <p className="cd-band cd-band--warn" role="status"><Icon name="alert" size={18} /><span>{c.problems(errorLangs.map(([code, n]) => `${code.toUpperCase()} — ${n}`).join(" · "))}</span></p> : null}

        {tab === "edit" ? sections.map((section) => (
          <div key={section.id} onFocusCapture={() => setActive(section.id)}>
            <EditorCard title={section.title[ui]} hint={section.hint?.[ui]}>
              {slots.filter((slot) => slot.section === section.id).map((slot) => (
                <SlotField key={slot.id} slot={slot} value={values[slot.id]} base={approved[slot.id]} live={Boolean(answer.live)} lang={lang} ui={ui} errors={draftErrors} photos={data.photos} disabled={disabled} c={c}
                  onChange={(value) => setValues((current) => ({ ...current, [slot.id]: value }))} />
              ))}
              {section.id === "seo" ? <SearchSnippet object={object} lang={lang} title={textOf(values["seo.title"], lang)} description={textOf(values["seo.description"], lang)} c={c} /> : null}
            </EditorCard>
          </div>
        )) : tab === "compare" ? (
          <CompareView rows={rows} lang={lang} onLang={(next) => setLang(next)} title={answer.live ? c.compareWithLive : c.compareWithSite}
            beforeTitle={answer.live ? c.approvedVersion(answer.live.n) : c.siteTexts} afterTitle={c.draftTitle} />
        ) : (
          <History ctx={ctx} api={api} object={object} canEdit={canEdit} dirty={dirty} busy={busy} liveN={answer.live?.n ?? null} labelOf={labelOf} onRestore={restore} c={c} />
        )}

        {confirm === "submit" ? (
          <div className="cd-band cd-band--info" role="group" aria-label={c.submitTitle}>
            {category ? <p><CategoryLabel category={category} /> {c.categoryNote[category]}</p> : null}
            <label className="cd-field">
              <span className="cd-field__label">{c.basis}<em>{c.counter(basis.trim().length, CMS_BASIS_MAX)}</em></span>
              <span className="cd-muted">{c.basisHint}</span>
              <textarea value={basis} rows={3} maxLength={CMS_BASIS_MAX} onChange={(event) => setBasis(event.target.value)} />
            </label>
            <div className="cd-actions">
              <button type="button" className="cd-btn is-primary" disabled={busy || cmsBasisProblem(basis) !== null} onClick={sendForApproval}>{c.submitSend}</button>
              <button type="button" className="cd-btn is-tertiary" onClick={() => setConfirm(null)}>{c.cancel}</button>
            </div>
          </div>
        ) : null}
        {confirm === "return" ? (
          <div className="cd-band cd-band--warn" role="group">
            <label className="cd-field"><span className="cd-field__label">{c.returnReason}</span><textarea value={reason} rows={2} maxLength={500} onChange={(event) => setReason(event.target.value)} /></label>
            <div className="cd-actions">
              <button type="button" className="cd-btn is-secondary" disabled={!reason.trim() || busy} onClick={giveBack}>{c.returnSend}</button>
              <button type="button" className="cd-btn is-tertiary" onClick={() => setConfirm(null)}>{c.cancel}</button>
            </div>
          </div>
        ) : null}
        {confirm === "discard" ? (
          <div className="cd-band cd-band--warn" role="alertdialog" aria-label={c.discard}>
            <span>{c.discardSure}</span>
            <div className="cd-actions">
              <button type="button" className="cd-btn is-secondary" disabled={busy} onClick={discard}>{c.discardYes}</button>
              <button type="button" className="cd-btn is-tertiary" onClick={() => setConfirm(null)}>{c.cancel}</button>
            </div>
          </div>
        ) : null}
        {confirm === "close" ? (
          <div className="cd-band cd-band--warn" role="alertdialog" aria-label={c.dirtyClose}>
            <span>{c.dirtyClose}</span>
            <div className="cd-actions">
              <button type="button" className="cd-btn is-secondary" onClick={onClose}>{c.dirtyLeave}</button>
              <button type="button" className="cd-btn is-tertiary" onClick={() => setConfirm(null)}>{c.dirtyStay}</button>
            </div>
          </div>
        ) : null}

        <StickyActions>
          {reviewing ? <button type="button" className="cd-btn is-primary" disabled={busy || readyErrors.length > 0} onClick={approve}><Icon name="checkCircle" size={16} />{c.approve}</button> : null}
          {canEdit ? <button type="button" className={`cd-btn ${reviewing ? "is-secondary" : "is-primary"}`} disabled={busy || !dirty || draftErrors.length > 0} onClick={save}>{busy ? c.saving : c.save}</button> : null}
          {canEdit && status !== "review" ? <button type="button" className="cd-btn is-secondary" disabled={busy || dirty || !answer.draft} onClick={submit}>{c.submit}</button> : null}
          {reviewing ? <button type="button" className="cd-btn is-secondary" disabled={busy} onClick={() => setConfirm("return")}>{c.returnDraft}</button> : null}
          {canEdit && answer.draft ? <button type="button" className="cd-btn is-tertiary" disabled={busy} onClick={() => setConfirm("discard")}>{c.discard}</button> : null}
          <button type="button" className="cd-btn is-tertiary" onClick={close}>{c.close}</button>
        </StickyActions>
      </EditorSplit>
    </Drawer>
  );
}

export default function CmsEditor({ ctx, api, object, name, data, previewHref, onClose }: { ctx: Ctx; api: CmsApi; object: CmsObject; name: string; data: CmsEditorObject; previewHref: string; onClose: () => void }) {
  const c = useCmsText();
  const fmt = useFmt();
  const [answer, setAnswer] = useState<CmsObjectAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void api.read(object).then((result) => {
      if (!alive) return;
      if ("data" in result) setAnswer(result.data);
      else if (!result.waiting) setError(result.status === 403 ? c.forbidden : fmt.server(result.error));
    });
    return () => { alive = false; };
  }, [api, object, c, fmt]);
  if (!answer) {
    return (
      <Drawer title={name} kicker={c.kicker} size="xl" onClose={onClose}>
        {error ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{error}</span></p> : <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{c.loading}</p>}
      </Drawer>
    );
  }
  return <Body ctx={ctx} api={api} object={object} name={name} data={data} previewHref={previewHref} answer={answer} setAnswer={setAnswer} onClose={onClose} />;
}
