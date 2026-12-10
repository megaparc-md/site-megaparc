import { deskRequest, type DeskAnswer } from "@/components/visit-planner/remote";
import snapshot from "@/data/cms/snapshot.json";
import type { CmsApproverRole, CmsFields, CmsLang, CmsObject, CmsRisk, CmsRoute } from "@/lib/visits/cms-schema";

/**
 * WEBSITE CONTENT · the requests of the page editor (CMS stage 1, RM review of CMS v1, OWNER «CMS GOVERNANCE» 09.12.2026). The server
 * (server/assistant/src/visits/cms.ts) owns every decision: the session, the right (cms.read · cms.edit · cms.approve; the manager and
 * management only for the objects assigned to them; the OWNER = DESK_OWNER_IDS, data of the environment), the schema (src/lib/visits/cms-schema.ts, byte for
 * byte the same file), the size, the revision, the CATEGORY of the change (computed from the slots actually changed — never chosen) and
 * where the draft goes (an approver · a second approver · the OWNER). It writes the change and its line of the journal in one batch.
 * Nothing here widens a right — the buttons only follow the server's answer (`canEdit`, `mayApprove`). Approving asks the step-up code.
 */

const LABEL = "Сайт";

/** what the editor starts from, computed on the server page (cms-targets.ts): the site's own text of every slot and the approved frames */
export type CmsPhotoChoice = { id: string; src: string; caption: Record<CmsLang, string> };
export type CmsEditorObject = { values: CmsFields; photos: Record<string, CmsPhotoChoice[]> };
export type CmsEditorData = Partial<Record<CmsObject, CmsEditorObject>>;

/** who did what and when, as the server words it (a name of the base, never typed in the code) */
export type CmsMark = { by: string; at: number };
/**
 * in which role the version was approved (cms-schema.ts, the server computes it — never chosen): an author of an editorial change ·
 * an approver who is not an author · a second approver of a significant change · the OWNER (DESK_OWNER_IDS). Kept with the snapshot,
 * its line of the journal and the site's snapshot file.
 */
export type { CmsApproverRole };
/** the kit's three words for it (ApprovalTrail / VersionCard): the first approval (an author's own or an approver's) · the second · the OWNER's */
export const kitApprovalRole = (role: CmsApproverRole): { role: "first" | "second" | "owner"; self: boolean } =>
  ({ role: role === "owner" ? "owner" : role === "second" ? "second" : "first", self: role === "author" });
/**
 * the approved content of an object: the snapshot the next release of the site is built from — with the whole record of the decision
 * (authors, approver and their role, category, basis, the full SHA-256; the screen shows its first eight characters)
 */
export type CmsLive = CmsMark & {
  n: number; fingerprint: string; fields: CmsFields;
  authors: string[]; approverRole: CmsApproverRole; category: CmsRisk; basis: string;
  /** an author of the draft approved it (category A only) — shown as «утверждено автором черновика», never as an OWNER decision */
  selfApproved: boolean;
};
export type CmsDraftState = "draft" | "review";
/**
 * the open draft of an object (one at a time): the full set of slots that differ from the site's datasets. `category` and `changed` are the
 * server's reading of the draft against the approved content; `route` — where the submitted draft waits; any save after the submission
 * takes it back to «draft» (the submission and the route are void).
 */
export type CmsDraft = CmsMark & {
  rev: number; status: CmsDraftState; fields: CmsFields; submitted: CmsMark | null; returned: (CmsMark & { reason: string }) | null;
  authors: string[]; changed: string[]; category: CmsRisk | null; route: CmsRoute | null; basis: string | null;
};
/** why this person may not approve this draft (the server's answer): an author of a significant change · the OWNER's decision · no right */
export type CmsApproveBlock = "author" | "owner-only" | "forbidden" | null;
export type CmsObjectAnswer = { object: CmsObject; live: CmsLive | null; draft: CmsDraft | null; canEdit: boolean; mayApprove: boolean; approveBlock: CmsApproveBlock; isOwner: boolean };
export type CmsListItem = { object: CmsObject; live: (CmsMark & { n: number; fingerprint: string }) | null; draft: (CmsMark & { rev: number; status: CmsDraftState; category: CmsRisk | null; route: CmsRoute | null; returned: boolean }) | null };
/** the objects this person may read (the manager — the assigned ones only) */
export type CmsListAnswer = { objects: CmsListItem[]; canEdit: boolean; canApprove: boolean; isOwner: boolean };
/**
 * one line of the object's history; an approval carries the number of the snapshot it created (the one a draft can be restored from),
 * its category, basis and the approver's role
 */
export type CmsRevision = CmsMark & {
  n: number; kind: "saved" | "submitted" | "returned" | "approved" | "restored" | "discarded"; fingerprint: string; snapshot: number | null;
  category: CmsRisk | null; basis: string | null; role: CmsApproverRole | null; selfApproved: boolean;
};
/** an approved snapshot as it was stored — for the comparison of versions */
export type CmsSnapshotAnswer = { n: number; fingerprint: string; fields: CmsFields };

/**
 * the seven states of a version, as the editor kit shows them (ApprovalChip, d5): черновик · на согласовании · нужен второй согласующий ·
 * ждёт решения OWNER · утверждено · опубликовано · возвращено. Derived, never stored: from the draft's status and route, the returned
 * mark, and whether the running site was built with the approved fingerprint (stage 1 — the release is manual).
 */
export type CmsApprovalState = "draft" | "review" | "second_review" | "owner_decision" | "approved" | "published" | "returned";

/** the state of an object's open draft, or of its approved content when no draft is open (null — the site's own texts, nothing approved) */
export function cmsApprovalState(object: CmsObject, live: Pick<CmsLive, "fingerprint"> | null, draft: Pick<CmsDraft, "status" | "route" | "returned"> | null): CmsApprovalState | null {
  if (draft) {
    if (draft.status === "review") return draft.route === "second" ? "second_review" : draft.route === "owner" ? "owner_decision" : "review";
    return draft.returned ? "returned" : "draft";
  }
  if (!live) return null;
  return live.fingerprint === siteFingerprint(object) ? "published" : "approved";
}

/**
 * one version for VersionCard / ApprovalTrail (d5's kit): an approved snapshot (n ≥ 1) or the open draft (n = 0). Stage 1 has exactly one
 * approval per version — category A: an administrator (an author of the draft may approve it: `self`, «утверждено автором черновика»),
 * B: a second person who is not an author («second»), C: the OWNER («owner»). `publishedAt` comes with the publication history of stage 2;
 * in stage 1 it is null and «published» means the running site carries this fingerprint (full SHA-256, the screen shows eight characters).
 */
export type CmsVersion = {
  n: number;
  status: CmsApprovalState;
  /** everyone who saved or restored the version since the previous approval, with the time of their last save */
  authors: { name: string; at: number }[];
  submitted: { name: string; at: number } | null;
  approvals: { name: string; at: number; role: "first" | "second" | "owner"; self: boolean }[];
  category: CmsRisk | null;
  basis: string | null;
  returned: { by: string; at: number; reason: string } | null;
  publishedAt: number | null;
  fingerprint: string;
  /** the slots changed against the previous approved version (the site's own texts for the first) */
  changed: string[];
};

/** the fingerprint of the content the running website was built with (src/data/cms/snapshot.json of this build) — «on the site» vs «waiting for the release» */
export function siteFingerprint(object: CmsObject): string | null {
  return (snapshot as { objects: Partial<Record<CmsObject, { fingerprint: string }>> }).objects[object]?.fingerprint ?? null;
}

const at = (object: CmsObject, tail = "") => `/v1/desk/cms/${object}${tail}`;

export const readCmsList = () => deskRequest<CmsListAnswer>("GET", "/v1/desk/cms", undefined, LABEL);
export const readCmsObject = (object: CmsObject) => deskRequest<CmsObjectAnswer>("GET", at(object), undefined, LABEL);
export const readCmsRevisions = (object: CmsObject) => deskRequest<{ revisions: CmsRevision[] }>("GET", at(object, "/revisions"), undefined, LABEL);
export const readCmsSnapshot = (object: CmsObject, n: number) => deskRequest<CmsSnapshotAnswer>("GET", at(object, `/snapshots/${n}`), undefined, LABEL);
/** the versions of an object, newest first: the open draft (n = 0), then every approved snapshot */
export const readCmsVersions = (object: CmsObject) => deskRequest<{ versions: CmsVersion[] }>("GET", at(object, "/versions"), undefined, LABEL);

/** save the draft: `baseRev` is the revision the editor opened (0 — no draft yet); a newer one on the server → 409 «stale», nothing written */
export const saveCmsDraft = (object: CmsObject, baseRev: number, fields: CmsFields, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/draft"), { baseRev, fields }, LABEL, after);
/**
 * hand the saved draft over — every language of every carried slot filled in, the basis of the change 1–500 characters (the server checks
 * both again, computes the category and the route, and journals the basis)
 */
export const submitCmsDraft = (object: CmsObject, rev: number, basis: string, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/submit"), { rev, basis }, LABEL, after);
/** cms.approve (category C — the OWNER) + the step-up code: the draft becomes the approved snapshot n + 1 (published by the next release) */
export const approveCmsDraft = (object: CmsObject, rev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/approve"), { rev }, LABEL, after);
/** cms.approve: back to the author with a reason (kept in the journal) */
export const returnCmsDraft = (object: CmsObject, rev: number, reason: string, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/return"), { rev, reason }, LABEL, after);
/** throw the open draft away — the approved content stays as it is */
export const discardCmsDraft = (object: CmsObject, rev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/discard"), { rev }, LABEL, after);
/** a draft from an earlier approved snapshot (never straight to the site: it goes through the approval again) */
export const restoreCmsRevision = (object: CmsObject, n: number, baseRev: number, after?: (answer: DeskAnswer<CmsObjectAnswer>) => void) =>
  deskRequest<CmsObjectAnswer>("POST", at(object, "/restore"), { n, baseRev }, LABEL, after);
