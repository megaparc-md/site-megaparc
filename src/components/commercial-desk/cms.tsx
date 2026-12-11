"use client";

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useCmsText, type CmsText } from "@/components/commercial-desk/cms-text";
import { approveCmsDraft, cmsApprovalState, discardCmsDraft, kitApprovalRole, readCmsList, readCmsObject, readCmsRevisions, readCmsSnapshot, readCmsVersions, restoreCmsRevision, returnCmsDraft, saveCmsDraft, submitCmsDraft, type CmsApprovalState, type CmsDraft, type CmsDraftState, type CmsEditorData, type CmsListAnswer, type CmsListItem, type CmsLive, type CmsObjectAnswer, type CmsRevision, type CmsSnapshotAnswer, type CmsVersion } from "@/components/commercial-desk/cms-remote";
import { ApprovalChip, CategoryLabel } from "@/components/commercial-desk/editor-kit";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt, type Fmt } from "@/components/commercial-desk/labels";
import { ObjectCard } from "@/components/commercial-desk/object-card";
import { objectFrames } from "@/components/commercial-desk/object-frames";
import { PageHead, Panel } from "@/components/commercial-desk/ui";
import { EmptyState } from "@/components/commercial-desk/kit-v2";
import { linkTo } from "@/components/commercial-desk/drill";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { serverMode, type DeskAnswer } from "@/components/visit-planner/remote";
import { setAddress, useDeskRemote, useQuery } from "@/components/visit-planner/use-store";
import { can, type Permission } from "@/lib/visits/engine";
import { CMS_OBJECTS, cmsApprovalProblem, cmsApproverRole, cmsBasisProblem, cmsCategory, cmsChangedSlots, cmsInScope, cmsFingerprint, cmsRoute, cmsSelfApproved, type CmsApprover, type CmsFields, type CmsObject, type CmsRisk, type CmsRoute } from "@/lib/visits/cms-schema";

/**
 * COMMERCIAL DESK — «САЙТ» (CMS stage 1; OWNER decisions D1–D4, RM review of CMS v1, OWNER «CMS GOVERNANCE» 09.12.2026): the texts and
 * photographs of the Moscova 20 and Moscova 9 pages, edited without a developer. Only the slots of the schema (src/lib/visits/cms-schema.ts)
 * — never a figure, a status, a date, a link or markup; the commercial register and the unit records keep those. A change goes draft →
 * in approval (the route follows the category the server computes) → approved; the approved snapshot reaches the website with the next
 * release of the site (stage 1 — no automatic publication). The server decides every right and journals every change; the buttons follow
 * its answer. The editor (d5's kit: EditorSplit · PreviewFrame · CompareView · VersionCard) is loaded only when it opens (cms-editor.tsx);
 * the open editor is part of the address (`?cms=<object>#site`), so a link from the property card opens it directly.
 */

const CmsEditor = lazy(() => import("@/components/commercial-desk/cms-editor"));

/** the requests of the editor — the server's, or (OWNER preview without a server) the same flow kept in this tab only */
export type CmsApi = {
  demo: boolean;
  list: () => Promise<DeskAnswer<CmsListAnswer>>;
  read: (object: CmsObject) => Promise<DeskAnswer<CmsObjectAnswer>>;
  revisions: (object: CmsObject) => Promise<DeskAnswer<{ revisions: CmsRevision[] }>>;
  versions: (object: CmsObject) => Promise<DeskAnswer<{ versions: CmsVersion[] }>>;
  snapshot: (object: CmsObject, n: number) => Promise<DeskAnswer<CmsSnapshotAnswer>>;
  save: (object: CmsObject, baseRev: number, fields: CmsFields, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
  submit: (object: CmsObject, rev: number, basis: string, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
  approve: (object: CmsObject, rev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
  giveBack: (object: CmsObject, rev: number, reason: string, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
  discard: (object: CmsObject, rev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
  restore: (object: CmsObject, n: number, baseRev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) => Promise<DeskAnswer<CmsObjectAnswer>>;
};

const serverApi: CmsApi = {
  demo: false,
  list: readCmsList,
  read: readCmsObject,
  revisions: readCmsRevisions,
  versions: readCmsVersions,
  snapshot: readCmsSnapshot,
  save: saveCmsDraft,
  submit: submitCmsDraft,
  approve: approveCmsDraft,
  giveBack: returnCmsDraft,
  discard: discardCmsDraft,
  restore: restoreCmsRevision,
};

/**
 * The OWNER preview (no endpoint): the same draft → approval flow on a record of this tab, starting from the site's own texts, with the
 * OWNER governance rules of the server (src/lib/visits/cms-schema.ts — the category from the slots actually changed, the route, the four
 * eyes, the approver's role). The approvers are the demonstration staff of this tab; the demonstration has no OWNER (it is data of the
 * environment, never invented), so a change for the OWNER stays «ждёт решения OWNER». No invented content — nothing is sent and nothing
 * survives a reload. It reads the CURRENT person of the tab on every call (the demonstration switches people without a reload).
 */
type DemoAuthor = { id: string; name: string; at: number };
type DemoDraft = CmsDraft & { authorIds: DemoAuthor[] };
type DemoSnapshot = CmsLive & { changedFrom: string[]; submittedMark: { name: string; at: number } | null; authorMarks: DemoAuthor[] };
type DemoRecord = { live: DemoSnapshot | null; draft: DemoDraft | null; snapshots: DemoSnapshot[]; history: CmsRevision[] };
const demoRecords = new Map<CmsObject, DemoRecord>();
/** the person of the tab now — set by every component that uses the editor's requests (useCmsApi), read on every call */
let demoCtx: Ctx | null = null;
function demoApi(): CmsApi {
  const get = () => demoCtx as Ctx;
  const me = () => get().actor;
  const may = (permission: Permission) => get().may(permission);
  const approvers = (): CmsApprover[] => get().state.staff.filter((person) => person.active).map((person) => ({ id: person.id, owner: false, canApprove: can(person.roles, "cms.approve") }));
  const self = (): CmsApprover => ({ id: me().id, owner: false, canApprove: may("cms.approve") });
  // the manager reads and edits, management reads, only the objects they answer for — the same rule as the server (cmsInScope). The server
  // reads object_assignments; the demonstration staff carry only their viewing properties, which stand in for it here
  const scope = () => ({ roles: me().roles, objects: me().properties });
  const reads = (object: CmsObject) => may("cms.read") && cmsInScope(scope(), object);
  const edits = (object: CmsObject) => may("cms.edit") && cmsInScope(scope(), object);
  const record = (object: CmsObject): DemoRecord => {
    const found = demoRecords.get(object);
    if (found) return found;
    const fresh: DemoRecord = { live: null, draft: null, snapshots: [], history: [] };
    demoRecords.set(object, fresh);
    return fresh;
  };
  const answer = (object: CmsObject): DeskAnswer<CmsObjectAnswer> => {
    const r = record(object);
    const block = r.draft?.status === "review" && r.draft.category ? cmsApprovalProblem(r.draft.category, r.draft.authorIds.map((a) => a.id), self()) : null;
    return { data: {
      object, live: r.live, draft: r.draft, canEdit: edits(object),
      mayApprove: Boolean(r.draft?.status === "review" && may("cms.approve") && block === null), approveBlock: r.draft?.status === "review" ? block : null, isOwner: false,
    } };
  };
  const note = (r: DemoRecord, kind: CmsRevision["kind"], fields: CmsFields, extra: Partial<CmsRevision> = {}) => {
    r.history.unshift({ n: r.history.length + 1, kind, by: me().name, at: Date.now(), fingerprint: cmsFingerprint(fields), snapshot: null, category: null, basis: null, role: null, selfApproved: false, ...extra });
  };
  const guard = (object: CmsObject, rev: number, change: (r: DemoRecord) => DeskAnswer<CmsObjectAnswer> | void): DeskAnswer<CmsObjectAnswer> => {
    const r = record(object);
    if (!edits(object) && !may("cms.approve")) return { error: "forbidden", status: 403 };
    if ((r.draft?.rev ?? 0) !== rev) return { error: "stale", status: 409 };
    return change(r) ?? answer(object);
  };
  const withAuthor = (list: DemoAuthor[]) => [...list.filter((a) => a.id !== me().id), { id: me().id, name: me().name, at: Date.now() }];
  /** the server's reading of a draft: what changed against the approved content and its category (the strictest risk) */
  const draftOf = (object: CmsObject, r: DemoRecord, rev: number, fields: CmsFields, authors: DemoAuthor[]): DemoDraft => {
    const changed = cmsChangedSlots(r.live?.fields ?? {}, fields);
    const category = cmsCategory(object, changed);
    // any change takes the draft back to «draft»: the submission, its route and its basis are void
    return { rev, status: "draft", fields, by: me().name, at: Date.now(), submitted: null, returned: null, authors: authors.map((a) => a.name), authorIds: authors, changed, category, route: null, basis: null };
  };
  const stateOf = (object: CmsObject, r: DemoRecord): CmsApprovalState => cmsApprovalState(object, r.live, r.draft) ?? "draft";
  // the demonstration never asks a step-up code: its answer is the result itself (`after` is the server path's retry only)
  const run = async (result: DeskAnswer<CmsObjectAnswer>) => result;
  return {
    demo: true,
    list: async () => ({ data: {
      objects: CMS_OBJECTS.filter(reads).map((object): CmsListItem => {
        const r = record(object);
        return { object, live: r.live ? { n: r.live.n, fingerprint: r.live.fingerprint, by: r.live.by, at: r.live.at } : null, draft: r.draft ? { rev: r.draft.rev, status: r.draft.status, by: r.draft.by, at: r.draft.at, category: r.draft.category, route: r.draft.route, returned: Boolean(r.draft.returned) } : null };
      }),
      canEdit: may("cms.edit"), canApprove: may("cms.approve"), isOwner: false,
    } }),
    read: async (object) => (reads(object) ? answer(object) : { error: "forbidden", status: 403 }),
    revisions: async (object) => (reads(object) ? { data: { revisions: record(object).history } } : { error: "forbidden", status: 403 }),
    versions: async (object) => {
      if (!reads(object)) return { error: "forbidden", status: 403 };
      const r = record(object);
      const open: CmsVersion[] = r.draft ? [{
        n: 0, status: stateOf(object, r), authors: r.draft.authorIds.map((a) => ({ name: a.name, at: a.at })), submitted: r.draft.submitted ? { name: r.draft.submitted.by, at: r.draft.submitted.at } : null,
        approvals: [], category: r.draft.category, basis: r.draft.basis, returned: r.draft.returned, publishedAt: null, fingerprint: cmsFingerprint(r.draft.fields), changed: r.draft.changed,
      }] : [];
      const approved = r.snapshots.map((snap): CmsVersion => ({
        n: snap.n, status: snap === r.live ? (cmsApprovalState(object, snap, null) ?? "approved") : "approved", authors: snap.authorMarks.map((a) => ({ name: a.name, at: a.at })), submitted: snap.submittedMark,
        approvals: [{ name: snap.by, at: snap.at, ...kitApprovalRole(snap.approverRole) }],
        category: snap.category, basis: snap.basis, returned: null, publishedAt: null, fingerprint: snap.fingerprint, changed: snap.changedFrom,
      }));
      return { data: { versions: [...open, ...approved] } };
    },
    snapshot: async (object, n) => {
      if (!reads(object)) return { error: "forbidden", status: 403 };
      const snap = record(object).snapshots.find((item) => item.n === n);
      return snap ? { data: { n: snap.n, fingerprint: snap.fingerprint, fields: snap.fields } } : { error: "not_found", status: 404 };
    },
    save: (object, baseRev, fields) => run(guard(object, baseRev, (r) => { if (!edits(object)) return { error: "forbidden", status: 403 }; r.draft = draftOf(object, r, baseRev + 1, fields, withAuthor(r.draft?.authorIds ?? [])); note(r, "saved", fields); })),
    submit: (object, rev, basis) => run(guard(object, rev, (r) => {
      if (!edits(object)) return { error: "forbidden", status: 403 };
      if (!r.draft || !r.draft.category || cmsBasisProblem(basis)) return { error: "invalid", status: 400 };
      const route = cmsRoute(r.draft.category, r.draft.authorIds.map((a) => a.id), approvers());
      r.draft = { ...r.draft, status: "review", submitted: { by: me().name, at: Date.now() }, returned: null, route, basis: basis.trim() };
      note(r, "submitted", r.draft.fields, { category: r.draft.category, basis: basis.trim() });
    })),
    approve: (object, rev) => run(guard(object, rev, (r) => {
      const draft = r.draft;
      if (!draft || draft.status !== "review" || !draft.category || !draft.basis) return { error: "invalid", status: 400 };
      const ids = draft.authorIds.map((a) => a.id);
      const approver = self();
      const problem = cmsApprovalProblem(draft.category, ids, approver);
      if (problem) return { error: problem, status: 403 };
      const n = (r.live?.n ?? 0) + 1;
      // the role is computed, never chosen: the author of an editorial change · an approver · the second approver of a significant one
      const role = cmsApproverRole(draft.category, ids, approver);
      const selfApproved = cmsSelfApproved(ids, approver.id);
      const snap: DemoSnapshot = {
        n, fingerprint: cmsFingerprint(draft.fields), fields: draft.fields, by: me().name, at: Date.now(), authors: draft.authors, approverRole: role, category: draft.category, basis: draft.basis, selfApproved,
        changedFrom: draft.changed, submittedMark: draft.submitted ? { name: draft.submitted.by, at: draft.submitted.at } : null, authorMarks: draft.authorIds,
      };
      r.live = snap;
      r.snapshots.unshift(snap);
      note(r, "approved", draft.fields, { snapshot: n, category: draft.category, basis: draft.basis, role, selfApproved });
      r.draft = null;
    })),
    giveBack: (object, rev, reason) => run(guard(object, rev, (r) => {
      if (!may("cms.approve")) return { error: "forbidden", status: 403 };
      if (!r.draft || r.draft.status !== "review") return { error: "invalid", status: 400 };
      r.draft = { ...r.draft, status: "draft", route: null, returned: { by: me().name, at: Date.now(), reason } };
      note(r, "returned", r.draft.fields, { basis: reason });
    })),
    discard: (object, rev) => run(guard(object, rev, (r) => { if (!edits(object)) return { error: "forbidden", status: 403 }; if (r.draft) note(r, "discarded", r.draft.fields); r.draft = null; })),
    restore: (object, n, baseRev) => run(guard(object, baseRev, (r) => {
      if (!edits(object)) return { error: "forbidden", status: 403 };
      const from = r.snapshots.find((item) => item.n === n);
      if (!from) return { error: "not_found", status: 404 };
      r.draft = draftOf(object, r, baseRev + 1, from.fields, withAuthor(r.draft?.authorIds ?? []));
      note(r, "restored", from.fields);
    })),
  };
}

const demo = demoApi();

/** the requester: the server's, or the demonstration — which reads the current person of the tab (declared first: its effect runs before the caller's) */
function useCmsApi(ctx: Ctx): CmsApi {
  useEffect(() => { demoCtx = ctx; }, [ctx]);
  return serverMode ? serverApi : demo;
}

const NAMES: Record<CmsObject, string> = { "moscova-20": "Moscova 20", "moscova-9": "Moscova 9" };
const isCmsObject = (value: string | null | undefined): value is CmsObject => Boolean(value) && (CMS_OBJECTS as readonly string[]).includes(value as string);
/** the address of the open editor: `?cms=<object>#site` — the Desk keeps the section in the fragment and the open record in the query */
const editorHref = (object: CmsObject) => `?cms=${object}#site`;
const openEditor = (object: CmsObject) => setAddress({ query: { cms: object }, hash: "site" });

/** the state of a list item's open draft (the list carries only whether it was returned) */
const draftStateOf = (item: CmsListItem) => cmsApprovalState(item.object, item.live, item.draft ? { status: item.draft.status, route: item.draft.route, returned: item.draft.returned ? { by: "", at: 0, reason: "" } : null } : null);

/**
 * whether a row waits for THIS person — the OWNER's decision, an approval this person may give, a draft returned to an editor. The first
 * such row carries the screen's one primary action (d5's V2-0: one red action a screen); every other row opens with a secondary button.
 */
function waitsFor(item: CmsListItem, list: CmsListAnswer, actorId: string): boolean {
  const state = draftStateOf(item);
  if (state === "owner_decision") return list.isOwner;
  if (state === "review") return list.canApprove;
  // category B needs a second person: the one who saved the draft is never asked (the editor enforces the rule itself)
  if (state === "second_review") return list.canApprove && item.draft?.by !== actorId;
  if (state === "returned") return list.canEdit;
  return false;
}

/**
 * One object of the site as d5's ObjectCard (R2): its real main frame (objectFrames), the state that matters on the photo (the open draft's,
 * else the approved one's), the approved version and its date in bold, the open draft in a quiet line. The whole card opens the editor; the
 * row that waits for THIS person also carries the screen's one primary action.
 */
function ObjectTile({ ctx, item, c, fmt, canEdit, isOwner, primary }: { ctx: Ctx; item: CmsListItem; c: CmsText; fmt: Fmt; canEdit: boolean; isOwner: boolean; primary: boolean }) {
  const when = (ms: number) => fmt.stamp(ctx.state, ms);
  const state = draftStateOf(item);
  const liveState = item.live ? cmsApprovalState(item.object, item.live, null) : null;
  const frame = objectFrames(item.object)?.main ?? null;
  const name = NAMES[item.object];
  const label = canEdit ? c.open : c.view;
  return (
    <ObjectCard name={name} size="lg" photo={frame ? { src: frame.src, alt: name } : null}
      status={<ApprovalChip state={item.draft ? state : liveState} />}
      facts={[
        { label: c.card.version, value: item.live ? String(item.live.n) : c.card.original },
        ...(item.live ? [{ label: c.card.approved, value: when(item.live.at) }] : []),
      ]}
      meta={item.draft ? (
        <>
          <CategoryLabel category={item.draft.category} />{" "}
          {item.draft.status === "review" ? c.reviewLine(when(item.draft.at), fmt.person(item.draft.by)) : c.draftLine(when(item.draft.at), fmt.person(item.draft.by))}
          {isOwner && state === "owner_decision" ? <> · <b>{c.ownerQueue}</b></> : null}
        </>
      ) : c.noDraft}
      openLabel={label}
      onOpen={() => openEditor(item.object)}
      action={primary ? (
        <a className="cd-btn is-primary" href={editorHref(item.object)} onClick={(event) => { event.preventDefault(); openEditor(item.object); }}>
          <Icon name={canEdit ? "note" : "eye"} size={16} />{label}
        </a>
      ) : undefined} />
  );
}

/**
 * the empty list says why (RM 11.12, OWNER «PRODUCT EXCELLENCE»: the access model and the assignments stay as they are): who sees a page
 * of an object here and where the objects are — Desk service words, RO / RU only (OWNER «LANGUAGE POLICY»), Romanian otherwise
 */
const SITE_EMPTY = {
  ru: { text: "Здесь видны страницы объектов на\u00a0сайте — тем, кто за\u00a0них отвечает: сотрудникам, назначенным на\u00a0объект, и\u00a0администратору (он видит все объекты). В\u00a0вашей роли объекты не\u00a0назначены.", action: "Открыть «Объекты»" },
  ro: { text: "Aici se văd paginile proprietăților de\u00a0pe site — pentru cei care răspund de\u00a0ele: angajații desemnați pe\u00a0proprietate și administratorul (el vede toate proprietățile). Rolului dumneavoastră nu\u00a0i s-au desemnat proprietăți.", action: "Deschideți «Proprietăți»" },
};

export function SiteContent({ ctx, data, previewHref }: { ctx: Ctx; data: CmsEditorData; previewHref: string }) {
  const c = useCmsText();
  const lang = useDeskLang();
  const t = useDeskText();
  const why = SITE_EMPTY[lang === "ru" ? "ru" : "ro"];
  const fmt = useFmt();
  const api = useCmsApi(ctx);
  const query = useQuery();
  const [list, setList] = useState<CmsListAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const answer = await api.list();
    if ("data" in answer) { setList(answer.data); setError(null); } else if (!answer.waiting) setError(answer.error);
  }, [api]);
  const actorId = ctx.actor.id;
  useEffect(() => {
    let alive = true;
    void api.list().then((answer) => { if (!alive) return; if ("data" in answer) { setList(answer.data); setError(null); } else if (!answer.waiting) setError(answer.error); });
    return () => { alive = false; };
  }, [api, actorId]);
  const close = useCallback(() => { setAddress({ query: { cms: null } }); void load(); }, [load]);

  // only the objects this person may read (the server's list — the manager and management: the assigned ones)
  const items = list ? CMS_OBJECTS.map((object) => list.objects.find((item) => item.object === object)).filter((item): item is CmsListItem => Boolean(item)) : [];
  const wanted = useMemo(() => new URLSearchParams(query).get("cms"), [query]);
  const open = isCmsObject(wanted) && items.some((item) => item.object === wanted) ? wanted : null;
  const mine = list ? items.find((item) => waitsFor(item, list, actorId))?.object ?? null : null;
  return (
    <>
      <PageHead eyebrow={c.eyebrow} title={c.title} lead={c.lead} />
      {api.demo ? <p className="cd-band cd-band--info" role="note"><Icon name="note" size={18} /><span>{c.demo}</span></p> : null}
      {/* a list that did not load says why and offers to try again — never an endless «Загружаем…» (404 = the module is off on the server) */}
      {error ? (
        <p className="cd-band cd-band--error" role="alert">
          <Icon name="alert" size={18} /><span>{error === "forbidden" ? c.forbidden : error === "not_found" ? c.moduleOff : fmt.server(error)}</span>
          <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void load()}>{c.retry}</button>
        </p>
      ) : null}
      {!list && error ? null : (
        <Panel>
          {!list ? <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{c.loading}</p>
            : !items.length ? (
              <EmptyState icon="building" title={c.noObjects} text={why.text}
                action={<button type="button" className="cd-btn is-secondary is-sm" onClick={() => linkTo({ section: "properties" }, { from: t.nav.site })}><Icon name="building" size={16} /><span>{why.action}</span></button>} />
            )
            : (
              <ul className="cd-objgrid">
                {items.map((item) => <li key={item.object}><ObjectTile ctx={ctx} item={item} c={c} fmt={fmt} canEdit={list.canEdit} isOwner={list.isOwner} primary={item.object === mine} /></li>)}
              </ul>
            )}
        </Panel>
      )}
      {open && data[open] ? (
        <Suspense fallback={<p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{c.loading}</p>}>
          <CmsEditor ctx={ctx} api={api} object={open} name={NAMES[open]} data={data[open]} previewHref={previewHref} onClose={close} />
        </Suspense>
      ) : null}
    </>
  );
}

/**
 * The page of an object on the site, in one line of the property card (d5, 09.12.2026): its approval state, the approved version, the
 * open draft (its category and where it waits), and the way into the editor — read with the same requests and the same rights as the
 * «Сайт» section (the manager and management: their assigned objects only; nothing for an object outside the CMS or without cms.read).
 * null while it loads. `open()` switches the Desk to the editor without a reload; `openHref` is the same address for a link.
 */
export type CmsSummary = {
  state: CmsApprovalState | null;
  live: { n: number; fingerprint: string; at: number } | null;
  draft: { status: CmsDraftState; category: CmsRisk | null; route: CmsRoute | null; returned: boolean } | null;
  canOpen: boolean;
  canEdit: boolean;
  openHref: string;
  open: () => void;
};
const CLOSED: CmsSummary = { state: null, live: null, draft: null, canOpen: false, canEdit: false, openHref: "", open: () => undefined };

export function useCmsSummary(ctx: Ctx, propertyId: string): CmsSummary | null {
  const api = useCmsApi(ctx);
  const object = isCmsObject(propertyId) ? propertyId : null;
  // the working mode asks only while the server has the module for this session (state.modules.cms) — no 404 per property card when it is off
  const remote = useDeskRemote();
  const moduleOn = !serverMode || Boolean((remote.state as { modules?: { cms?: boolean } } | null)?.modules?.cms);
  const readable = Boolean(object) && ctx.may("cms.read") && moduleOn;
  const [answer, setAnswer] = useState<{ key: string; list: CmsListAnswer | null } | null>(null);
  const key = `${ctx.actor.id}:${object ?? ""}`;
  useEffect(() => {
    if (!readable) return;
    let alive = true;
    void api.list().then((result) => { if (alive) setAnswer({ key, list: "data" in result ? result.data : null }); });
    return () => { alive = false; };
  }, [api, readable, key]);
  if (!object || !readable) return CLOSED;
  if (!answer || answer.key !== key) return null;
  const item = answer.list?.objects.find((entry) => entry.object === object);
  if (!answer.list || !item) return CLOSED;
  return {
    state: draftStateOf(item),
    live: item.live ? { n: item.live.n, fingerprint: item.live.fingerprint, at: item.live.at } : null,
    draft: item.draft ? { status: item.draft.status, category: item.draft.category, route: item.draft.route, returned: item.draft.returned } : null,
    canOpen: true,
    canEdit: answer.list.canEdit,
    openHref: editorHref(object),
    open: () => openEditor(object),
  };
}
