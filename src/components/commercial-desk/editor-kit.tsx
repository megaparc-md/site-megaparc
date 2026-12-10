"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import type { DeskLang } from "@/components/commercial-desk/i18n";
import { useFmt } from "@/components/commercial-desk/labels";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import { Chip, type Tone } from "@/components/commercial-desk/ui";

/**
 * COMMERCIAL DESK — the editor kit (premium UI pass 2, OWNER directive 09.12.2026 «PREMIUM UI/UX»): ONE pattern for every editor of the
 * Desk — the CMS pages, the adverts, LinkedIn, marketing. A page editor is a Drawer size="xl" holding <EditorSplit>: the live site block in
 * <BlockPreview> on the left, <EditorCard> sections on the right, <LangTabs> RU | RO | EN over the texts, <StickyActions> at the bottom.
 * Presentation only: no component here saves, publishes or decides a right — the caller does, through its own guarded action.
 * Never show raw fields, ids, slugs or keys in an editor: every label is a human word in RU / RO / EN.
 */

export type PublishState = "draft" | "review" | "published";
const publishTone: Record<PublishState, [Tone, IconName]> = { draft: ["neutral", "note"], review: ["pending", "hourglass"], published: ["success", "checkCircle"] };

/** the state of an editable page or block: Черновик · На проверке · Опубликовано — colour + icon + word, never colour alone */
export function PublishChip({ state }: { state: PublishState }) {
  const e = usePremiumText().editor;
  const [tone, icon] = publishTone[state];
  return <Chip tone={tone} icon={icon} label={e.publish[state]} />;
}

const LANGS: DeskLang[] = ["ru", "ro", "en"];

/** RU | RO | EN over ONE form: the language being edited; a language still empty carries «не заполнено». ← → move between the tabs. */
export function LangTabs({ value, onChange, missing = [], langs = LANGS, controls }: { value: DeskLang; onChange: (lang: DeskLang) => void; missing?: DeskLang[]; langs?: DeskLang[]; controls?: string }) {
  const e = usePremiumText().editor;
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const index = langs.indexOf(value);
    const next = event.key === "Home" ? 0 : event.key === "End" ? langs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + langs.length) % langs.length;
    onChange(langs[next]);
    (event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next])?.focus();
  };
  return (
    <div className="cd-langtabs" role="tablist" aria-label={e.langGroup} onKeyDown={onKey}>
      {langs.map((lang) => {
        const selected = lang === value;
        const empty = missing.includes(lang);
        return (
          <button key={lang} type="button" role="tab" className="cd-langtabs__tab" aria-selected={selected} aria-controls={controls} tabIndex={selected ? 0 : -1}
            aria-label={`${lang.toUpperCase()} · ${e.langs[lang]}${empty ? ` · ${e.missing}` : ""}`} onClick={() => onChange(lang)}>
            <span className="cd-langtabs__code" aria-hidden="true">{lang.toUpperCase()}</span>
            {empty ? <span className="cd-langtabs__missing" aria-hidden="true">{e.missing}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export type PhotoOption = { id: string; src: string; caption?: string };

/**
 * The choice and the order of photographs from a ready set (the property's own approved frames — no upload here): the chosen ones first,
 * in order, the first one is the main photo; below them the frames that can still be added. `value` is the ordered list of chosen ids.
 */
export function PhotoGrid({ options, value, onChange, max, disabled = false, label }: { options: PhotoOption[]; value: string[]; onChange: (ids: string[]) => void; max?: number; disabled?: boolean; label?: string }) {
  const p = usePremiumText().editor.photos;
  const byId = new Map(options.map((option) => [option.id, option]));
  const chosen = value.flatMap((id) => { const option = byId.get(id); return option ? [option] : []; });
  const rest = options.filter((option) => !value.includes(option.id));
  const full = max !== undefined && chosen.length >= max;
  const move = (index: number, delta: number) => {
    const next = chosen.map((option) => option.id);
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  const name = (option: PhotoOption, index?: number) => option.caption ?? (index !== undefined ? `${index + 1}` : "");
  return (
    <div className="cd-photogrid" role="group" aria-label={label}>
      <p className="cd-photogrid__count">{p.chosen(chosen.length, options.length)}</p>
      {chosen.length ? (
        <ol className="cd-photogrid__list">
          {chosen.map((option, index) => (
            <li key={option.id} className="cd-photogrid__item is-chosen">
              <span className="cd-photogrid__image">
                {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the frames are the site's own sized derivatives */}
                <img src={option.src} alt="" loading="lazy" decoding="async" />
                <b>{index + 1}</b>
                {index === 0 ? <span className="cd-photogrid__main">{p.main}</span> : null}
              </span>
              {option.caption ? <p className="cd-photogrid__caption">{option.caption}</p> : null}
              <div className="cd-photogrid__actions">
                <button type="button" className="cd-iconbtn" onClick={() => move(index, -1)} disabled={disabled || index === 0} aria-label={`${p.earlier}: ${name(option, index)}`}><Icon name="arrowLeft" size={15} /></button>
                <button type="button" className="cd-iconbtn" onClick={() => move(index, 1)} disabled={disabled || index === chosen.length - 1} aria-label={`${p.later}: ${name(option, index)}`}><Icon name="arrowRight" size={15} /></button>
                <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => onChange(chosen.filter((other) => other.id !== option.id).map((other) => other.id))} disabled={disabled} aria-label={`${p.remove}: ${name(option, index)}`}>{p.remove}</button>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="cd-muted cd-muted--top">{p.none}</p>}
      {rest.length ? (
        <>
          <p className="cd-photogrid__subhead">{p.available}</p>
          <ul className="cd-photogrid__list">
            {rest.map((option) => (
              <li key={option.id} className="cd-photogrid__item">
                <button type="button" className="cd-photogrid__add" onClick={() => onChange([...chosen.map((other) => other.id), option.id])} disabled={disabled || full} aria-label={option.caption ? `${p.add}: ${option.caption}` : p.add}>
                  <span className="cd-photogrid__image">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the frames are the site's own sized derivatives */}
                    <img src={option.src} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span className="cd-photogrid__addlabel" aria-hidden="true"><Icon name="plus" size={15} />{p.add}</span>
                </button>
                {option.caption ? <p className="cd-photogrid__caption">{option.caption}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/**
 * The frame around a REAL site block rendered in the Desk: the caption says what is shown (draft · in review · published). The block inside
 * is inert — its links and buttons do nothing here. The frame is a size container, so a block written with container queries adapts to it;
 * a block built on screen-width media queries keeps its desktop layout (a true phone preview needs the real page in a frame — not this).
 */
export function BlockPreview({ state = "draft", label, aside, children }: { state?: PublishState; label?: string; aside?: ReactNode; children: ReactNode }) {
  const e = usePremiumText().editor;
  return (
    <figure className="cd-preview">
      <figcaption className="cd-preview__bar">
        <span className="cd-preview__label"><Icon name="eye" size={15} />{label ?? e.preview[state]}</span>
        {aside}
      </figcaption>
      <div className="cd-preview__frame" inert>{children}</div>
    </figure>
  );
}

/** the two columns of a page editor: the preview on the left (it stays in view while the form scrolls), the form on the right; one column on a phone */
export function EditorSplit({ preview, children }: { preview: ReactNode; children: ReactNode }) {
  return (
    <div className="cd-editsplit">
      <div className="cd-editsplit__preview">{preview}</div>
      <div className="cd-editsplit__form">{children}</div>
    </div>
  );
}

/** one section of an editor form: a human title, an optional one-line hint, an optional control on the right (e.g. <LangTabs>) */
export function EditorCard({ title, hint, aside, children }: { title: string; hint?: string; aside?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="cd-editcard" aria-labelledby={id}>
      <header className="cd-editcard__head">
        <div><h3 id={id}>{title}</h3>{hint ? <p className="cd-muted">{hint}</p> : null}</div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** the editor's actions, pinned to the bottom of the Drawer: ONE .cd-btn.is-primary (the save), the rest secondary / tertiary */
export function StickyActions({ children }: { children: ReactNode }) {
  return <div className="cd-actions cd-actions--sticky">{children}</div>;
}

/* ------------------------------------------------------------------ */
/* the CMS kit: approval, version, compare, preview frame               */
/* (OWNER «MEGAPARC Commercial Operating System» §6 — the page editor:   */
/* statuses in words, the version card, a visual compare, a full preview) */
/* ------------------------------------------------------------------ */

/**
 * The seven approval states of an editable page (the server computes them — cmsApprovalState in cms-remote.ts — the kit only names them);
 * null = nothing approved yet: the site shows its own texts.
 */
export type ApprovalState = "draft" | "review" | "second_review" | "owner_decision" | "approved" | "published" | "returned";
export type ApprovalRole = "first" | "second" | "owner";
export type ChangeCategory = "A" | "B" | "C";
export type KitMark = { name: string; at: number };
export type KitApproval = KitMark & { role: ApprovalRole; self: boolean };

const approvalTone: Record<ApprovalState | "none", [Tone, IconName]> = {
  none: ["neutral", "globe"],
  draft: ["neutral", "note"],
  review: ["pending", "hourglass"],
  second_review: ["pending", "users"],
  owner_decision: ["info", "key"],
  approved: ["success", "checkCircle"],
  published: ["done", "globe"],
  returned: ["attention", "flag"],
};
/** the role whose decision an open draft waits for — read from its state */
const waitingRole: Partial<Record<ApprovalState, ApprovalRole>> = { review: "first", second_review: "second", owner_decision: "owner" };

/** the approval state of a page or a version: colour + icon + word, never colour alone */
export function ApprovalChip({ state }: { state: ApprovalState | null }) {
  const a = usePremiumText().editor.approval;
  const key = state ?? "none";
  const [tone, icon] = approvalTone[key];
  return <Chip tone={tone} icon={icon} label={a[key]} />;
}

/** the category of a change in words (A editorial · B significant · C the OWNER's decision) — never the letter */
export function CategoryLabel({ category }: { category: ChangeCategory | null }) {
  const e = usePremiumText().editor;
  if (!category) return null;
  return <span className={`cd-category is-${category.toLowerCase()}`}>{e.category[category]}</span>;
}

type StepState = "done" | "current" | "todo" | "returned";

/**
 * The approval path of one version in three steps: sent → approved (by whom: the approver · a second approver · the OWNER) → released to
 * the site. Stage 1 has no history of releases: the release step carries no date — «on the site» when the site is built from this version.
 * `stamp` formats an instant in the Desk's time zone (the caller passes fmt.stamp with its state).
 */
export function ApprovalTrail({ state, submitted, approval, returned, publishedAt = null, stamp }: {
  state: ApprovalState | null; submitted: KitMark | null; approval: KitApproval | null; returned?: { by: string; at: number } | null;
  publishedAt?: number | null; stamp: (at: number) => string;
}) {
  const t = usePremiumText().editor.trail;
  const fmt = useFmt();
  const mark = (m: KitMark) => `${fmt.person(m.name)} · ${stamp(m.at)}`;
  const role = state ? waitingRole[state] : undefined;
  const steps: { key: string; state: StepState; title: string; meta?: string; note?: string }[] = [
    submitted
      ? { key: "sent", state: "done", title: t.submitted, meta: mark(submitted) }
      : { key: "sent", state: state === "draft" || state === "returned" ? "current" : "todo", title: t.notSubmitted },
    approval
      ? { key: "approved", state: "done", title: t.approved[approval.role], meta: mark(approval), note: approval.self ? t.self : undefined }
      : returned && state === "returned"
        ? { key: "approved", state: "returned", title: t.returned, meta: mark({ name: returned.by, at: returned.at }) }
        : role
          ? { key: "approved", state: "current", title: t.waiting[role] }
          : { key: "approved", state: "todo", title: t.notApproved },
    state === "published" || publishedAt
      ? { key: "release", state: "done", title: t.released, meta: publishedAt ? stamp(publishedAt) : undefined }
      : approval
        ? { key: "release", state: "current", title: t.nextRelease }
        : { key: "release", state: "todo", title: t.release },
  ];
  return (
    <ol className="cd-trail" aria-label={t.label}>
      {steps.map((step, index) => (
        <li key={step.key} className={`cd-trail__step is-${step.state}`} aria-current={step.state === "current" ? "step" : undefined}>
          <span className="cd-trail__marker" aria-hidden="true">
            {step.state === "done" ? <Icon name="check" size={14} /> : step.state === "returned" ? <Icon name="flag" size={13} /> : index + 1}
          </span>
          <span className="cd-trail__body">
            <b className="cd-trail__title">{step.title}</b>
            {step.meta ? <span className="cd-trail__meta">{step.meta}</span> : null}
            {step.note ? <span className="cd-trail__note">{step.note}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** one version of an editable page as the server keeps it (CmsVersion in cms-remote.ts): n = 0 is the open draft, then the approved snapshots */
export type KitVersion = {
  n: number;
  authors: KitMark[];
  submitted: KitMark | null;
  approvals: KitApproval[];
  category: ChangeCategory | null;
  basis: string | null;
  returned: { by: string; at: number; reason: string } | null;
  publishedAt: number | null;
  fingerprint: string;
  changed: string[];
};

/**
 * The card of one version: who wrote it, who approved it and in which role, on what basis, when — and WHICH fields changed (named in
 * words by `labelOf`, never by their ids), with the approval path under it. `actions` holds the caller's own guarded buttons (restore …).
 */
export function VersionCard({ version, state, labelOf, stamp, current = false, actions }: {
  version: KitVersion; state: ApprovalState | null; labelOf: (slotId: string) => string; stamp: (at: number) => string;
  current?: boolean; actions?: ReactNode;
}) {
  const e = usePremiumText().editor;
  const v = e.version;
  const fmt = useFmt();
  const id = useId();
  const approval = version.approvals[version.approvals.length - 1] ?? null;
  const authors = version.authors.map((author) => fmt.person(author.name)).filter((name, index, all) => all.indexOf(name) === index);
  const lastEdit = version.authors.reduce((latest, author) => Math.max(latest, author.at), 0);
  return (
    <article className={`cd-version${current ? " is-current" : ""}${state === "returned" ? " is-returned" : ""}`} aria-labelledby={id}>
      <header className="cd-version__head">
        <div className="cd-version__titles">
          <h4 id={id}>{version.n === 0 ? v.draft : v.title(version.n)}</h4>
          {current ? <span className="cd-version__current">{v.current}</span> : null}
        </div>
        <div className="cd-version__chips">
          <CategoryLabel category={version.category} />
          <ApprovalChip state={state} />
        </div>
      </header>
      <dl className="cd-version__facts">
        <div>
          <dt>{authors.length > 1 ? v.authors : v.author}</dt>
          <dd><b>{authors.join(", ") || "—"}</b>{lastEdit ? <span>{stamp(lastEdit)}</span> : null}</dd>
        </div>
        <div>
          <dt>{v.approvedBy}</dt>
          <dd>
            {approval ? <><b>{fmt.person(approval.name)}</b><span>{e.trail.approved[approval.role]} · {stamp(approval.at)}</span>{approval.self ? <span className="cd-version__self">{e.trail.self}</span> : null}</> : <span>{e.trail.notApproved}</span>}
          </dd>
        </div>
        <div className="cd-version__basis">
          <dt>{v.basis}</dt>
          <dd>{version.basis ? <span className="cd-version__basistext">{version.basis}</span> : <span className="cd-muted">{v.noBasis}</span>}</dd>
        </div>
      </dl>
      {version.returned ? (
        <div className="cd-version__returned" role="note">
          <Icon name="flag" size={15} />
          <p><b>{v.returned}</b> · {fmt.person(version.returned.by)} · {stamp(version.returned.at)}</p>
          <p className="cd-version__reason">{version.returned.reason}</p>
        </div>
      ) : null}
      <div className="cd-version__changed">
        <p className="cd-version__label">{v.changed}</p>
        {version.changed.length ? (
          <ul className="cd-version__slots">{version.changed.map((slot) => <li key={slot}>{labelOf(slot)}</li>)}</ul>
        ) : <p className="cd-muted">{v.unchanged}</p>}
      </div>
      <ApprovalTrail state={state} submitted={version.submitted} approval={approval} returned={version.returned} publishedAt={version.publishedAt} stamp={stamp} />
      <footer className="cd-version__foot">
        <span className="cd-version__code">{v.code} <span className="cd-mono">{version.fingerprint.slice(0, 8)}</span></span>
        {actions ? <div className="cd-version__actions">{actions}</div> : null}
      </footer>
    </article>
  );
}

/* ---------- compare ---------- */

type Segment = { kind: "same" | "del" | "ins"; text: string };
const tokensOf = (text: string) => text.match(/\s+|[^\s]+/g) ?? [];

/**
 * A word-level difference of two texts: the common words stay, the removed and the added words are marked. A longest-common-subsequence
 * over words between the common start and end; a very long rewrite (over ~250 000 word pairs) is shown as one removal and one addition.
 */
export function wordDiff(before: string, after: string): Segment[] {
  const a = tokensOf(before);
  const b = tokensOf(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA -= 1; endB -= 1; }
  const raw: Segment[] = [];
  const add = (kind: Segment["kind"], text: string) => { if (text) raw.push({ kind, text }); };
  add("same", a.slice(0, start).join(""));
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  if (midA.length * midB.length > 250_000) {
    add("del", midA.join(""));
    add("ins", midB.join(""));
  } else {
    const n = midA.length;
    const m = midB.length;
    const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) table[i][j] = midA[i] === midB[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) { add("same", midA[i]); i += 1; j += 1; }
      else if (table[i + 1][j] >= table[i][j + 1]) { add("del", midA[i]); i += 1; }
      else { add("ins", midB[j]); j += 1; }
    }
    while (i < n) { add("del", midA[i]); i += 1; }
    while (j < m) { add("ins", midB[j]); j += 1; }
  }
  add("same", a.slice(endA).join(""));
  // regroup: every run of changes becomes ONE removal and ONE addition; a lone space kept between two changes joins both sides
  const out: Segment[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) out.push({ kind: "del", text: removed });
    if (added) out.push({ kind: "ins", text: added });
    removed = "";
    added = "";
  };
  raw.forEach((segment, index) => {
    const prev = raw[index - 1];
    const next = raw[index + 1];
    const lone = segment.kind === "same" && /^\s+$/.test(segment.text) && Boolean(prev && next) && prev.kind !== "same" && next.kind !== "same";
    if (segment.kind === "del" || lone) removed += segment.text;
    if (segment.kind === "ins" || lone) added += segment.text;
    if (segment.kind === "same" && !lone) {
      flush();
      const last = out[out.length - 1];
      if (last?.kind === "same") last.text += segment.text;
      else out.push({ ...segment });
    }
  });
  flush();
  return out;
}

export type CompareText = Partial<Record<DeskLang, string>>;
/** one field of the comparison: a text in three languages or one photograph; `label` is the human name of the field */
export type CompareRow =
  | { id: string; label: string; kind: "text"; before: CompareText; after: CompareText }
  | { id: string; label: string; kind: "photo"; before: PhotoOption | null; after: PhotoOption | null };

const rowChanged = (row: CompareRow, lang: DeskLang) =>
  row.kind === "photo" ? (row.before?.id ?? null) !== (row.after?.id ?? null) : (row.before[lang] ?? "").trim() !== (row.after[lang] ?? "").trim();

function CompareTexts({ before, after, changed, lang, beforeTitle, afterTitle }: { before: string; after: string; changed: boolean; lang: DeskLang; beforeTitle: string; afterTitle: string }) {
  const c = usePremiumText().editor.compare;
  const segments: Segment[] = changed ? wordDiff(before, after) : [{ kind: "same", text: after }];
  return (
    <div className="cd-compare__cols">
      <div className="cd-compare__col">
        <span className="cd-compare__colname">{beforeTitle}</span>
        <p className="cd-compare__text" lang={lang}>
          {before.trim() ? segments.filter((s) => s.kind !== "ins").map((s, index) => s.kind === "del"
            ? <del key={index}><span className="cd-visually-hidden">{c.removed}: </span>{s.text}</del>
            : <span key={index}>{s.text}</span>) : <span className="cd-muted">{c.emptyText}</span>}
        </p>
      </div>
      <div className="cd-compare__col is-after">
        <span className="cd-compare__colname">{afterTitle}</span>
        <p className="cd-compare__text" lang={lang}>
          {after.trim() ? segments.filter((s) => s.kind !== "del").map((s, index) => s.kind === "ins"
            ? <ins key={index}><span className="cd-visually-hidden">{c.added}: </span>{s.text}</ins>
            : <span key={index}>{s.text}</span>) : <span className="cd-muted">{c.emptyText}</span>}
        </p>
      </div>
    </div>
  );
}

function ComparePhoto({ photo, empty }: { photo: PhotoOption | null; empty: string }) {
  if (!photo) return <span className="cd-compare__nophoto">{empty}</span>;
  return (
    <figure className="cd-compare__photo">
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the frames are the site's own sized derivatives */}
      <img src={photo.src} alt="" loading="lazy" decoding="async" />
      {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
    </figure>
  );
}

/**
 * Two versions side by side — «Было» | «Стало» — field by field, in the language chosen above (RU | RO | EN): removed words struck out,
 * added words marked; photographs as two frames. «Только изменённые» hides the fields that did not change in that language.
 * One column on a phone (before above after).
 */
export function CompareView({ rows, lang, onLang, title, beforeTitle, afterTitle, defaultOnlyChanged = true }: {
  rows: CompareRow[]; lang: DeskLang; onLang: (lang: DeskLang) => void; title?: string; beforeTitle?: string; afterTitle?: string; defaultOnlyChanged?: boolean;
}) {
  const e = usePremiumText().editor;
  const c = e.compare;
  const [onlyChanged, setOnlyChanged] = useState(defaultOnlyChanged);
  const changed = rows.filter((row) => rowChanged(row, lang));
  const shown = onlyChanged ? changed : rows;
  const panel = useId();
  return (
    <EditorCard title={title ?? c.title} hint={c.count(changed.length, rows.length)} aside={<LangTabs value={lang} onChange={onLang} controls={panel} />}>
      <label className="cd-switch cd-switch--inline cd-compare__filter">
        <input type="checkbox" checked={onlyChanged} onChange={(event) => setOnlyChanged(event.target.checked)} />
        <span className="cd-switch__track" aria-hidden="true"><span /></span>
        <span className="cd-switch__text"><b>{c.onlyChanged}</b></span>
      </label>
      <div id={panel} className="cd-compare" role="tabpanel">
        {!shown.length ? <p className="cd-muted">{c.empty}</p> : (
          <>
            <div className="cd-compare__heads" aria-hidden="true"><span>{beforeTitle ?? c.before}</span><span>{afterTitle ?? c.after}</span></div>
            {shown.map((row) => {
              const isChanged = rowChanged(row, lang);
              return (
                <section key={row.id} className={`cd-compare__row${isChanged ? " is-changed" : ""}`} aria-label={row.label}>
                  <h4 className="cd-compare__label">{row.label}{isChanged ? null : <span className="cd-compare__same">{c.same}</span>}</h4>
                  {row.kind === "photo" ? (
                    <div className="cd-compare__cols">
                      <div className="cd-compare__col"><span className="cd-compare__colname">{beforeTitle ?? c.before}</span><ComparePhoto photo={row.before} empty={c.noPhoto} /></div>
                      <div className="cd-compare__col is-after"><span className="cd-compare__colname">{afterTitle ?? c.after}</span><ComparePhoto photo={row.after} empty={c.noPhoto} /></div>
                    </div>
                  ) : <CompareTexts before={row.before[lang] ?? ""} after={row.after[lang] ?? ""} changed={isChanged} lang={lang} beforeTitle={beforeTitle ?? c.before} afterTitle={afterTitle ?? c.after} />}
                </section>
              );
            })}
          </>
        )}
      </div>
    </EditorCard>
  );
}

/* ---------- the preview frame ---------- */

export type PreviewDevice = "desktop" | "tablet" | "phone";
const DEVICE_WIDTH: Record<PreviewDevice, number> = { desktop: 1440, tablet: 834, phone: 390 };

/**
 * The REAL page in a frame, at the width of a computer, a tablet or a phone, scaled to the column (or to the whole window: «Во весь экран»).
 * The conversation with the frame belongs to the caller (the CMS preview protocol): `href` is the preview page, `message` is posted to it
 * once it says `readyType` and again after every change (a short pause while the employee types); only a message from this very frame,
 * of this origin, counts. `block` names the section being edited (the frame brings it into view itself).
 * Full screen is a layer over the window (never a portal and never a second frame: the frame keeps its state); Escape or «Свернуть» leaves it,
 * and the keyboard stays inside the layer while it is open (the editor sits in a Drawer: Tab never reaches what is under the layer).
 */
export function PreviewFrame({ href, message, readyType, title, block, note, aside, height = 760, defaultDevice = "desktop" }: {
  href: string; message: unknown; readyType: string; title: string; block?: string; note?: string; aside?: ReactNode; height?: number; defaultDevice?: PreviewDevice;
}) {
  const f = usePremiumText().editor.frame;
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const fullButton = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLElement>(null);
  const [device, setDevice] = useState<PreviewDevice>(defaultDevice);
  const [ready, setReady] = useState(false);
  const [full, setFull] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const latest = useRef(message);
  useEffect(() => { latest.current = message; }, [message]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin) return;
      if ((event.data as { type?: unknown } | null)?.type !== readyType) return;
      setReady(true);
      frame.current?.contentWindow?.postMessage(latest.current, window.location.origin);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [readyType]);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => frame.current?.contentWindow?.postMessage(message, window.location.origin), 150);
    return () => window.clearTimeout(timer);
  }, [message, ready]);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // the full-screen layer holds the keyboard: Escape leaves it first — caught before the Drawer, which would close the whole editor on the
  // same key; Tab and Shift+Tab go round the layer's own controls and the frame
  useEffect(() => {
    if (!full) return;
    const root = layer.current;
    const focusables = () => Array.from(root?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])') ?? []);
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        setFull(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = root?.contains(document.activeElement) ?? false;
      if (event.shiftKey && (!inside || document.activeElement === first)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (!inside || document.activeElement === last)) { event.preventDefault(); first.focus(); }
    };
    // Tab past the end of the framed page lands outside the layer (the frame's own keys never reach this window): bring it back to the controls
    const onFocus = (event: FocusEvent) => {
      if (root && event.target instanceof Node && !root.contains(event.target)) fullButton.current?.focus();
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus);
    return () => { window.removeEventListener("keydown", onKey, true); document.removeEventListener("focusin", onFocus); };
  }, [full]);
  const toggle = () => {
    setFull((value) => !value);
    requestAnimationFrame(() => fullButton.current?.focus());
  };

  const deviceWidth = DEVICE_WIDTH[device];
  const scale = size.width ? Math.min(1, size.width / deviceWidth) : 1;
  const boxHeight = full ? size.height || height : height;
  return (
    <figure ref={layer} className={`cd-preview cd-pframe${full ? " is-full" : ""}`} role={full ? "dialog" : undefined} aria-modal={full || undefined} aria-label={full ? title : undefined}>
      <figcaption className="cd-preview__bar cd-pframe__bar">
        <span className="cd-preview__label"><Icon name="eye" size={15} />{title}{block ? <span className="cd-pframe__block">{f.block(block)}</span> : null}</span>
        <span className="cd-pframe__tools">
          <span className="cd-segment" role="group" aria-label={f.deviceGroup}>
            {(Object.keys(DEVICE_WIDTH) as PreviewDevice[]).map((key) => (
              <button key={key} type="button" className="cd-segment__item" aria-pressed={device === key} onClick={() => setDevice(key)}>{f.devices[key]}</button>
            ))}
          </span>
          <button ref={fullButton} type="button" className="cd-btn is-secondary is-sm" onClick={toggle} aria-pressed={full}>
            <Icon name={full ? "close" : "external"} size={15} />{full ? f.exitFull : f.full}
          </button>
          {aside}
        </span>
      </figcaption>
      <div ref={box} className="cd-pframe__box" style={full ? undefined : { height }}>
        {!ready ? <p className="cd-pframe__loading" role="status"><span className="cd-spinner" aria-hidden="true" />{f.loading}</p> : null}
        <iframe
          ref={frame}
          src={href}
          title={`${title} · ${f.devices[device]}`}
          referrerPolicy="no-referrer"
          className="cd-pframe__frame"
          style={{ width: deviceWidth, height: boxHeight / scale, transform: `scale(${scale})`, left: scale < 1 ? 0 : Math.max(0, (size.width - deviceWidth) / 2) }}
        />
      </div>
      {note && !full ? <p className="cd-muted cd-pframe__note">{note}</p> : null}
    </figure>
  );
}

/** the small word beside the label of a field that differs from the approved version; the field itself carries .cd-field.is-changed (the bronze bar) */
export function ChangedTag() {
  return <span className="cd-changed-tag">{usePremiumText().editor.changedTag}</span>;
}
