"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { EditorCard, LangTabs, StickyActions } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { openLink, useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { useProtoText, type ProtoText } from "@/components/commercial-desk/proto-text";
import { Chip, Empty, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import { mediaEntry, mediaLibrary, type MediaEntry, type MediaKind, type MediaObject, type MediaRights, type Placement } from "@/data/media-library";
import facts from "@/data/media-library.facts.json";
import { publicAsset } from "@/lib/site-data";

/**
 * COMMERCIAL DESK — «МЕДИАТЕКА», a PROTOTYPE (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026; the RM's brief to session 22).
 * The catalogue is the real one (src/data/media-library.ts, DAM v1 — the Moscova 20 and Moscova 9 files the website publishes, with their
 * measured facts); everything an employee would DO here — add a file, retire it, bring it back — is shown on the tab's own copy and saved
 * nowhere. Imported only through prototypes.tsx (a stub in the production edition), shown only in the demonstration cabinet.
 * Presentation: the kit of d5 only (PageHead · KpiCard · Panel · EditorCard · LangTabs · StickyActions · Chip · Drawer) — the tiles and the
 * file frame wait for d5's MediaFrame / DataTable (marked below), the prototype mark for PrototypeMark.
 */

/** the shape scripts/media-library.mjs writes: pixels are null for a film (no frame is measured), meta = the file carries EXIF / XMP */
type FileFacts = { sha256: string; bytes: number; width: number | null; height: number | null; meta: boolean };
const FACTS: Record<string, FileFacts> = facts.files;
const OBJECTS: MediaObject[] = ["moscova-20", "moscova-9"];
const NAMES: Record<MediaObject, string> = { "moscova-20": "Moscova 20", "moscova-9": "Moscova 9" };
const KINDS: MediaKind[] = ["photo", "render", "plan", "map", "film", "poster", "share-card"];
const PLACEMENTS: Placement[] = ["hero", "scene", "gallery", "card", "print", "share", "film", "cms"];
const RIGHTS: MediaRights[] = ["owner-supplied", "owner-document", "derived", "osm"];
const KIND_ICON: Record<MediaKind, IconName> = { photo: "image", render: "building", plan: "map", map: "map", film: "eye", poster: "image", "share-card": "external" };

type Status = "approved" | "retired" | "rejected" | "pending";
const STATUS_CHIP: Record<Status, [Tone, IconName]> = { approved: ["success", "checkCircle"], retired: ["neutral", "ban"], rejected: ["attention", "xCircle"], pending: ["pending", "hourglass"] };

/** a file the employee «added» in this tab — nothing leaves the browser (an object URL of the chosen file) */
type Added = { id: string; object: MediaObject; kind: MediaKind; src: string | null; name: string; bytes: number; caption: Record<DeskLang, string>; rights: MediaRights; placements: Placement[] };
/** one tile / row: a catalogue entry or a file added in this tab */
type Item = { id: string; entry: MediaEntry | null; added: Added | null; object: MediaObject; kind: MediaKind; status: Status; placements: Placement[]; thumb: string | null; title: string };

const IMAGE = /\.(webp|jpe?g|png|svg)$/i;
/** the smallest image of an entry for a tile: a small derivative when there is one, else the first image */
function thumbOf(entry: MediaEntry): string | null {
  if (entry.store !== "repository") return null;
  const images = entry.files.filter((file) => IMAGE.test(file));
  const small = images.find((file) => /-(sm|s|card)\.(webp|jpe?g|png)$/i.test(file));
  return small ?? images[0] ?? null;
}
/** a film's cover: the poster made from it (derivedFrom) */
function posterOf(entry: MediaEntry): string | null {
  const poster = mediaLibrary.find((other) => other.kind === "poster" && other.derivedFrom === entry.id);
  return poster ? thumbOf(poster) : null;
}
/** the restriction of an entry in the Desk's words (the catalogue keeps the OWNER wording in English) */
function restrictionOf(entry: MediaEntry, m: ProtoText["media"]): string | null {
  const text = entry.restriction;
  if (!text) return null;
  if (text.startsWith("OWNER_REJECTED_FOR_LARGE_FORMAT")) return m.restriction.large;
  if (text.startsWith("never redrawn")) return m.restriction.plan;
  if (text.startsWith("shows the current tenants' signs")) return m.restriction.signs;
  if (text.startsWith("conceptual visualisation")) return m.restriction.concept;
  if (text.startsWith("the explication")) return m.restriction.explication;
  return m.restriction.other;
}
/**
 * the catalogue with the Desk's names of its entries — «{kind} {n}», numbered per object and kind in the catalogue's order (never a raw
 * id); one numbering for the library and the property card, so a file is called the same in both
 */
function titledCatalogue(m: ProtoText["media"]): { entry: MediaEntry; title: string; thumb: string | null }[] {
  const counter = new Map<string, number>();
  return mediaLibrary.map((entry) => {
    const key = `${entry.object}:${entry.kind}`;
    const next = (counter.get(key) ?? 0) + 1;
    counter.set(key, next);
    return { entry, title: `${m.kind[entry.kind]} ${next}`, thumb: entry.kind === "film" ? posterOf(entry) : thumbOf(entry) };
  });
}
const dateOf = (iso: string) => { const [y, mo, d] = iso.split("-"); return d && mo && y ? `${d}.${mo}.${y}` : iso; };
const baseName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

function useBytes() {
  const lang = useDeskLang();
  return useMemo(() => {
    const one = new Intl.NumberFormat(lang === "en" ? "en-GB" : lang === "ro" ? "ro-RO" : "ru-RU", { maximumFractionDigits: 1 });
    const units = lang === "en" ? ["KB", "MB", "GB"] : lang === "ro" ? ["KB", "MB", "GB"] : ["КБ", "МБ", "ГБ"];
    return (bytes: number) => {
      const kb = bytes / 1024;
      if (kb < 1024) return `${one.format(kb)} ${units[0]}`;
      const mb = kb / 1024;
      return mb < 1024 ? `${one.format(mb)} ${units[1]}` : `${one.format(mb / 1024)} ${units[2]}`;
    };
  }, [lang]);
}

function StatusChip({ status, m }: { status: Status; m: ProtoText["media"] }) {
  const [tone, icon] = STATUS_CHIP[status];
  return <Chip tone={tone} icon={icon} label={m.status[status]} />;
}

export function MediaLibraryPrototype({ ctx }: { ctx: Ctx }) {
  const x = useProtoText();
  const m = x.media;
  const n = useKitNumbers();
  const [object, setObject] = useQueryParam("object", ["all", ...OBJECTS] as const, "all");
  const [kind, setKind] = useQueryParam("kind", ["all", ...KINDS] as const, "all");
  const [view, setView] = useQueryParam("view", ["grid", "list"] as const, "grid");
  const [scope, setScope] = useQueryParam("status", ["active", "all"] as const, "active");
  const openId = useQueryValue("media");
  // the demonstration's own changes: a status set by hand, the files «added» in this tab
  const [statusOf, setStatusOf] = useState<Record<string, Status>>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [upload, setUpload] = useState(false);
  // the object URLs of the added files are released when the section closes (never while a tile still shows them)
  const urls = useRef<string[]>([]);
  useEffect(() => { const list = urls.current; return () => list.forEach((url) => URL.revokeObjectURL(url)); }, []);

  const items: Item[] = useMemo(() => {
    const fromCatalogue = titledCatalogue(m).map(({ entry, title, thumb }): Item => ({
      id: entry.id, entry, added: null, object: entry.object, kind: entry.kind, status: statusOf[entry.id] ?? entry.status, placements: entry.placements, thumb, title,
    }));
    const fromTab = added.map((item): Item => ({ id: item.id, entry: null, added: item, object: item.object, kind: item.kind, status: "pending", placements: item.placements, thumb: item.src, title: item.caption.ru || item.name }));
    return [...fromTab, ...fromCatalogue];
  }, [added, statusOf, m]);

  const shown = items.filter((item) => (object === "all" || item.object === object) && (kind === "all" || item.kind === kind) && (scope === "all" || item.status === "approved" || item.status === "pending"));
  const approved = mediaLibrary.filter((entry) => entry.status === "approved").length;
  const files = mediaLibrary.reduce((sum, entry) => sum + entry.files.length, 0);
  const open = openId ? items.find((item) => item.id === openId) ?? null : null;
  const openItem = (id: string | null) => setAddress({ query: { media: id } });
  const kindsHere = KINDS.filter((k) => mediaLibrary.some((entry) => entry.kind === k));

  return (
    <>
      <PageHead eyebrow={m.eyebrow} title={m.title} lead={m.lead}>
        {/* the prototype mark: d5's PrototypeMark replaces this span when the kit's next slice lands */}
        <span className="cd-chip">{x.mark}</span>
        <button type="button" className="cd-btn is-primary" onClick={() => setUpload(true)}><Icon name="plus" size={16} />{m.add}</button>
      </PageHead>
      <p className="cd-band cd-band--info" role="note"><Icon name="note" size={18} /><span>{m.band}</span></p>
      <div className="cd-kgrid">
        <KpiCard icon="image" label={m.kpi.entries} value={n.number(mediaLibrary.length)} raw={mediaLibrary.length} note={m.kpiNote.entries} />
        <KpiCard icon="checkCircle" label={m.kpi.approved} value={n.number(approved)} raw={approved} note={m.kpiNote.approved} onOpen={() => setScope("active")} />
        <KpiCard icon="ban" label={m.kpi.retired} value={n.number(mediaLibrary.length - approved)} raw={mediaLibrary.length - approved} note={m.kpiNote.retired} onOpen={() => setScope("all")} />
        <KpiCard icon="download" label={m.kpi.files} value={n.number(files)} raw={files} note={m.kpiNote.files} />
      </div>
      <div className="cd-toolbar" role="group" aria-label={m.panel}>
        <span className="cd-segment" role="group" aria-label={m.filters.object}>
          {(["all", ...OBJECTS] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={object === key} onClick={() => setObject(key)}>{key === "all" ? m.filters.allObjects : NAMES[key]}</button>)}
        </span>
        <label>
          <span className="cd-visually-hidden">{m.filters.kind}</span>
          <select className="cd-select cd-select--auto" value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
            <option value="all">{m.filters.allKinds}</option>
            {kindsHere.map((k) => <option key={k} value={k}>{m.kinds[k]}</option>)}
          </select>
        </label>
        <label className="cd-check"><input type="checkbox" checked={scope === "all"} onChange={(event) => setScope(event.target.checked ? "all" : "active")} /><span>{m.filters.retired}</span></label>
        <span className="cd-segment" role="group" aria-label={m.filters.view}>
          <button type="button" className="cd-segment__item" aria-pressed={view === "grid"} onClick={() => setView("grid")}>{m.filters.grid}</button>
          <button type="button" className="cd-segment__item" aria-pressed={view === "list"} onClick={() => setView("list")}>{m.filters.list}</button>
        </span>
      </div>
      <Panel title={m.panel} count={shown.length} className={view === "list" ? "cd-panelbox--flush" : undefined}>
        {!shown.length ? <Empty text={m.empty} icon="image" />
          : view === "grid" ? (
            // MediaFrame (d5) replaces the tile markup below when the kit's next slice lands
            <ul className="cd-photogrid__list">
              {shown.map((item) => (
                <li key={item.id} className="cd-photogrid__item">
                  <span className="cd-photogrid__image">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the catalogue's own sized derivatives */}
                    {item.thumb ? <img src={item.added ? item.thumb : publicAsset(item.thumb)} alt="" loading="lazy" decoding="async" /> : <span className="cd-prop-card__placeholder"><Icon name={KIND_ICON[item.kind]} size={28} /><span>{m.noPreview}</span></span>}
                  </span>
                  <p className="cd-photogrid__caption"><b>{item.title}</b> · {NAMES[item.object]}</p>
                  <div className="cd-photogrid__actions">
                    <StatusChip status={item.status} m={m} />
                    <span aria-hidden="true" />
                    <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => openItem(item.id)} aria-label={`${m.openCard}: ${item.title} · ${NAMES[item.object]}`}><Icon name="eye" size={15} />{m.openCard}</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            // DataTable (d5) replaces this table when the kit's next slice lands
            <div className="cd-dtable" role="table" aria-label={m.panel}>
              <div className="cd-dtable__head" role="row">
                <span role="columnheader">{m.cols.file}</span><span role="columnheader">{m.cols.object}</span><span role="columnheader">{m.cols.kind}</span><span role="columnheader">{m.cols.where}</span><span role="columnheader">{m.cols.status}</span>
              </div>
              {shown.map((item) => (
                <button key={item.id} type="button" className="cd-dtable__row" role="row" onClick={() => openItem(item.id)}>
                  <span role="cell" className="cd-dtable__lead"><span className="cd-filetile"><Icon name={KIND_ICON[item.kind]} size={18} /></span><span><b>{item.title}</b><span>{item.added ? item.added.name : baseName(item.entry?.files[0] ?? "")}</span></span></span>
                  <span role="cell">{NAMES[item.object]}</span>
                  <span role="cell" className="cd-dtable__muted">{m.kind[item.kind]}</span>
                  <span role="cell" className="cd-dtable__muted">{item.placements.length ? item.placements.map((p) => m.placement[p]).join(" · ") : m.nowhere}</span>
                  <span role="cell"><StatusChip status={item.status} m={m} /></span>
                </button>
              ))}
            </div>
          )}
      </Panel>
      {open ? (
        <MediaCard key={open.id} item={open} m={m} onClose={() => openItem(null)} onOpen={openItem}
          onStatus={(status) => setStatusOf((all) => ({ ...all, [open.id]: status }))} />
      ) : null}
      {upload ? <UploadDrawer ctx={ctx} x={x} onClose={() => setUpload(false)} onAdd={(item) => { if (item.src) urls.current.push(item.src); setAdded((all) => [item, ...all]); setUpload(false); openItem(item.id); }} /> : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the card of one file                                                 */
/* ------------------------------------------------------------------ */
function MediaCard({ item, m, onClose, onOpen, onStatus }: { item: Item; m: ProtoText["media"]; onClose: () => void; onOpen: (id: string) => void; onStatus: (status: Status) => void }) {
  const c = m.card;
  const bytes = useBytes();
  const [done, setDone] = useState<string | null>(null);
  const entry = item.entry;
  const restriction = entry ? restrictionOf(entry, m) : null;
  const source = entry?.derivedFrom ? mediaEntry(entry.derivedFrom) : undefined;
  const main = item.added ? item.added.src : entry?.store === "repository" ? publicAsset(entry.files[0]) : null;
  const large = item.added ? item.added.src : entry && entry.store === "repository" ? publicAsset(entry.files.find((file) => IMAGE.test(file)) ?? entry.files[0]) : item.thumb ? publicAsset(item.thumb) : null;
  const copy = async () => {
    if (!main) return;
    try { await navigator.clipboard.writeText(new URL(main, window.location.href).href); setDone(c.copied); } catch { setDone(null); }
  };
  const change = (status: Status) => { onStatus(status); setDone(c.demoDone); };
  return (
    <Drawer title={item.title} kicker={c.kicker} size="lg" onClose={onClose} head={<div className="cd-drawer__chips"><StatusChip status={item.status} m={m} /><span className="cd-chip">{NAMES[item.object]}</span><span className="cd-chip">{m.kind[item.kind]}</span></div>}>
      <div className="cd-stack">
        {/* MediaFrame (d5) replaces this frame when the kit's next slice lands */}
        <span className="cd-photogrid__image">
          {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the catalogue's own files */}
          {large && (item.kind !== "film" || item.thumb) ? <img src={item.kind === "film" && item.thumb ? publicAsset(item.thumb) : large} alt="" decoding="async" /> : <span className="cd-prop-card__placeholder"><Icon name={KIND_ICON[item.kind]} size={28} /><span>{m.noPreview}</span></span>}
        </span>
        {done ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{done}</span></p> : null}

        <EditorCard title={c.status}>
          <div className="cd-drawer__chips"><StatusChip status={item.status} m={m} /></div>
          {restriction ? <p className="cd-band cd-band--warn" role="note"><Icon name="alert" size={18} /><span>{restriction}</span></p> : null}
        </EditorCard>

        <EditorCard title={c.where}>
          {item.placements.length ? <div className="cd-drawer__chips">{item.placements.map((p) => <span key={p} className="cd-chip">{m.placement[p]}</span>)}</div> : <p className="cd-muted">{m.nowhere}</p>}
        </EditorCard>

        <EditorCard title={c.decision}>
          <dl className="cd-facts cd-facts--two">
            {entry ? <div><dt>{c.decision}</dt><dd>{c.decisionOn(dateOf(entry.approval.date))}</dd></div> : null}
            <div><dt>{m.upload.rights}</dt><dd>{m.rights[entry ? entry.rights.kind : item.added?.rights ?? "owner-supplied"]}</dd></div>
            {source ? <div className="is-wide"><dt>{c.derived}</dt><dd><button type="button" className="cd-link" onClick={() => onOpen(source.id)}>{m.kind[source.kind]} · {NAMES[source.object]}</button></dd></div> : null}
          </dl>
          {entry ? (
            <details className="cd-disclosure">
              <summary>{c.decisionText}</summary>
              <p className="cd-muted" lang="en">{entry.approval.decision}</p>
            </details>
          ) : null}
        </EditorCard>

        <EditorCard title={c.files}>
          <ul className="cd-rows">
            {item.added ? (
              <li className="cd-line"><div className="cd-row is-static"><div className="cd-row__body"><span className="cd-row__main">{item.added.name}</span><span className="cd-row__meta">{bytes(item.added.bytes)}</span></div></div></li>
            ) : entry?.store === "r2" && entry.r2 ? (
              <li className="cd-line"><div className="cd-row is-static"><div className="cd-row__body"><span className="cd-row__main">{entry.r2.key}</span><span className="cd-row__meta">{m.r2} · {bytes(entry.r2.bytes)}</span></div></div></li>
            ) : (entry?.files ?? []).map((file) => {
              const f = FACTS[file];
              return (
                <li key={file} className="cd-line">
                  <div className="cd-row is-static">
                    <div className="cd-row__body">
                      <span className="cd-row__main cd-mono">{baseName(file)}</span>
                      <span className="cd-row__meta">{f ? [f.width && f.height ? c.pixels(f.width, f.height) : null, bytes(f.bytes), f.meta === false ? c.clean : null].filter(Boolean).join(" · ") : "—"}</span>
                    </div>
                    <a className="cd-btn is-tertiary is-sm" href={publicAsset(file)} target="_blank" rel="noopener"><Icon name="external" size={15} />{c.open}</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </EditorCard>
      </div>
      <StickyActions>
        {main ? <a className="cd-btn is-primary" href={main} download><Icon name="download" size={16} />{c.download}</a> : null}
        {main ? <button type="button" className="cd-btn is-secondary" onClick={() => void copy()}><Icon name="external" size={16} />{c.copy}</button> : null}
        {item.entry && item.status === "approved" ? <button type="button" className="cd-btn is-tertiary" onClick={() => change("retired")}><Icon name="ban" size={16} />{c.retire}</button> : null}
        {item.entry && item.status === "retired" && item.entry.status !== "rejected" ? <button type="button" className="cd-btn is-tertiary" onClick={() => change("approved")}><Icon name="checkCircle" size={16} />{c.restore}</button> : null}
      </StickyActions>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* adding a file — the prototype of the flow (nothing is uploaded)      */
/* ------------------------------------------------------------------ */
function UploadDrawer({ ctx, x, onClose, onAdd }: { ctx: Ctx; x: ProtoText; onClose: () => void; onAdd: (item: Added) => void }) {
  const u = x.media.upload;
  const m = x.media;
  const [file, setFile] = useState<File | null>(null);
  const [object, setObject] = useState<MediaObject>("moscova-20");
  const [kind, setKind] = useState<MediaKind>("photo");
  // the captions are public content: RO / RU / EN (OWNER «LANGUAGE POLICY»); the first tab is the language of the interface
  const deskLang = useDeskLang();
  const [lang, setLang] = useState<DeskLang>(deskLang);
  const [caption, setCaption] = useState<Record<DeskLang, string>>({ ru: "", ro: "", en: "" });
  const [rights, setRights] = useState<MediaRights>("owner-supplied");
  const [placements, setPlacements] = useState<Placement[]>(["gallery"]);
  const [error, setError] = useState<string | null>(null);
  const missing = (["ru", "ro", "en"] as DeskLang[]).filter((code) => !caption[code].trim());
  const send = () => {
    if (!file) return setError(u.needFile);
    if (missing.length) return setError(u.needCaption);
    const src = /^image\//.test(file.type) ? URL.createObjectURL(file) : null;
    onAdd({ id: `added-${ctx.now}-${file.name}`, object, kind, src, name: file.name, bytes: file.size, caption, rights, placements });
  };
  return (
    <Drawer title={u.title} kicker={u.kicker} size="lg" onClose={onClose} head={<div className="cd-drawer__chips"><span className="cd-chip">{x.mark}</span></div>}>
      <div className="cd-stack">
        <p className="cd-band cd-band--info" role="note"><Icon name="note" size={18} /><span>{u.fileHint}</span></p>
        <EditorCard title={u.file}>
          <label className="cd-field">
            <span className="cd-field__label">{u.file}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(null); }} />
          </label>
          <div className="cd-grid2">
            <label className="cd-field">
              <span className="cd-field__label">{u.object}</span>
              <select className="cd-select" value={object} onChange={(event) => setObject(event.target.value as MediaObject)}>{OBJECTS.map((key) => <option key={key} value={key}>{NAMES[key]}</option>)}</select>
            </label>
            <label className="cd-field">
              <span className="cd-field__label">{u.kind}</span>
              <select className="cd-select" value={kind} onChange={(event) => setKind(event.target.value as MediaKind)}>{KINDS.map((key) => <option key={key} value={key}>{m.kind[key]}</option>)}</select>
            </label>
          </div>
        </EditorCard>
        <EditorCard title={u.caption} hint={u.captionHint} aside={<LangTabs value={lang} onChange={setLang} missing={missing} />}>
          <label className="cd-field">
            <span className="cd-field__label">{u.caption} · {lang.toUpperCase()}</span>
            <input value={caption[lang]} lang={lang} maxLength={160} onChange={(event) => { setCaption({ ...caption, [lang]: event.target.value }); setError(null); }} />
          </label>
        </EditorCard>
        <EditorCard title={u.rights}>
          <label className="cd-field">
            <span className="cd-visually-hidden">{u.rights}</span>
            <select className="cd-select" value={rights} onChange={(event) => setRights(event.target.value as MediaRights)}>{RIGHTS.map((key) => <option key={key} value={key}>{m.rights[key]}</option>)}</select>
          </label>
        </EditorCard>
        <EditorCard title={u.where}>
          <div className="cd-stack">
            {PLACEMENTS.map((p) => (
              <label key={p} className="cd-check">
                <input type="checkbox" checked={placements.includes(p)} onChange={(event) => setPlacements(event.target.checked ? [...placements, p] : placements.filter((other) => other !== p))} />
                <span>{m.placement[p]}</span>
              </label>
            ))}
          </div>
        </EditorCard>
        {error ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{error}</span></p> : null}
      </div>
      <StickyActions>
        <button type="button" className="cd-btn is-primary" onClick={send}><Icon name="checkCircle" size={16} />{u.send}</button>
        <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{u.cancel}</button>
      </StickyActions>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* the «Медиа» tab of the property card                                */
/* ------------------------------------------------------------------ */
/** the property card shows the tab only for an object the catalogue holds */
export const hasPropertyMedia = (slug: string) => mediaLibrary.some((entry) => entry.object === slug);
/** the tab's name in the card's tab bar */
export function usePropertyMediaLabel(): string {
  return useProtoText().property.tab;
}

/** the approved files of one object: how many of each kind, the first frames, and the way into the library filtered to the object */
export function PropertyMediaTab({ slug }: { slug: string }) {
  const x = useProtoText();
  const m = x.media;
  const p = x.property;
  const approved = titledCatalogue(m).filter(({ entry }) => entry.object === slug && entry.status === "approved");
  const kinds = KINDS.map((kind) => ({ kind, count: approved.filter(({ entry }) => entry.kind === kind).length })).filter((row) => row.count);
  const frames = approved.filter(({ entry, thumb }) => thumb && (entry.kind === "photo" || entry.kind === "render")).slice(0, 6);
  return (
    <section className="cd-pcard__block" aria-label={p.title}>
      <header className="cd-pcard__blockhead"><h3 className="cd-pcard__subhead">{p.title}</h3><p className="cd-muted">{p.lead}</p></header>
      <div className="cd-drawer__chips">
        <span className="cd-chip">{x.mark}</span>
        {kinds.map((row) => <span key={row.kind} className="cd-chip">{p.count(m.kinds[row.kind], row.count)}</span>)}
      </div>
      {frames.length ? (
        // MediaFrame (d5) replaces the tile markup below when the kit's next slice lands
        <ul className="cd-photogrid__list">
          {frames.map(({ entry, title, thumb }) => (
            <li key={entry.id} className="cd-photogrid__item">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the catalogue's own sized derivatives */}
              <span className="cd-photogrid__image"><img src={publicAsset(thumb as string)} alt="" loading="lazy" decoding="async" /></span>
              <p className="cd-photogrid__caption">{title}</p>
            </li>
          ))}
        </ul>
      ) : <Empty text={p.none} icon="image" />}
      <div className="cd-pcard__links">
        <button type="button" className="cd-btn is-secondary is-sm" onClick={() => openLink({ section: "media", filters: { object: slug } }, { property: null, ptab: null })}>
          <Icon name="image" size={16} /><span>{p.open}</span>
        </button>
      </div>
    </section>
  );
}
