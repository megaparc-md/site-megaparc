"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { EditorCard, LangTabs, StickyActions } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, EmptyState, Field, FileField, FormActions, MediaFrame, PrototypeMark, useUnsavedGuard, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { openLink, useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { ObjectCard, ObjectPicker } from "@/components/commercial-desk/object-card";
import { objectFrames } from "@/components/commercial-desk/object-frames";
import { useProtoText, type ProtoText } from "@/components/commercial-desk/proto-text";
import { Chip, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import { mediaEntry, mediaLibrary, type MediaEntry, type MediaKind, type MediaObject, type MediaRights, type Placement } from "@/data/media-library";
import facts from "@/data/media-library.facts.json";
import { publicAsset } from "@/lib/site-data";

/**
 * COMMERCIAL DESK — «МЕДИАТЕКА», a PROTOTYPE (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026; the RM's brief to session 22).
 * The catalogue is the real one (src/data/media-library.ts, DAM v1 — the Moscova 20 and Moscova 9 files the website publishes, with their
 * measured facts); everything an employee would DO here — add a file, retire it, bring it back — is shown on the tab's own copy and saved
 * nowhere. Imported only through prototypes.tsx (a stub in the production edition), shown only in the demonstration cabinet.
 * Presentation: d5's kit only — PageHead · KpiCard · Panel · PrototypeMark · MediaFrame · DataTable · EmptyState · Field · FormActions ·
 * useUnsavedGuard · EditorCard · LangTabs · Drawer (kit v2-2, 338c9994). Plans and maps are shown whole (fit contain), never cropped.
 */

/** the shape scripts/media-library.mjs writes: pixels are null for a film (no frame is measured), meta = the file carries EXIF / XMP */
type FileFacts = { sha256: string; bytes: number; width: number | null; height: number | null; meta: boolean };
const FACTS: Record<string, FileFacts> = facts.files;
const OBJECTS: MediaObject[] = ["moscova-20", "moscova-9"];
const NAMES: Record<MediaObject, string> = { "moscova-20": "Moscova 20", "moscova-9": "Moscova 9" };
const KINDS: MediaKind[] = ["photo", "render", "plan", "map", "film", "poster", "share-card"];
const PLACEMENTS: Placement[] = ["hero", "scene", "gallery", "card", "print", "share", "film", "cms"];
const RIGHTS: MediaRights[] = ["owner-supplied", "owner-document", "derived", "osm"];
/** a drawing or a map is read whole: the frame fits it instead of cropping it */
/** one icon a kind — the figures of the property card's «Медиа» */
const KIND_ICON: Record<MediaKind, IconName> = { photo: "image", render: "building", plan: "note", map: "map", poster: "image", film: "eye", "share-card": "globe" };
const fitOf = (kind: MediaKind): "cover" | "contain" => (kind === "plan" || kind === "map" ? "contain" : "cover");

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
/** the frame of a measured file keeps its own proportion — nothing is cut */
const ratioOf = (path: string | undefined) => { const f = path ? FACTS[path] : undefined; return f?.width && f.height ? `${f.width} / ${f.height}` : "4 / 3"; };

function useBytes() {
  const lang = useDeskLang();
  return useMemo(() => {
    const one = new Intl.NumberFormat(lang === "ro" ? "ro-RO" : "ru-RU", { maximumFractionDigits: 1 });
    const units = lang === "ru" ? ["КБ", "МБ", "ГБ"] : ["KB", "MB", "GB"];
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

/** the table's sort in the address (?sort=<column>-<dir>) */
const SORT_KEYS = ["title", "object", "kind", "status"] as const;
const SORTS = ["none", ...SORT_KEYS.flatMap((key) => [`${key}-asc`, `${key}-desc`] as const)] as const;

export function MediaLibraryPrototype({ ctx }: { ctx: Ctx }) {
  const x = useProtoText();
  const m = x.media;
  const n = useKitNumbers();
  const lang = useDeskLang();
  const [object, setObject] = useQueryParam("object", ["all", ...OBJECTS] as const, "all");
  const [kind, setKind] = useQueryParam("kind", ["all", ...KINDS] as const, "all");
  const [view, setView] = useQueryParam("view", ["grid", "list"] as const, "grid");
  const [scope, setScope] = useQueryParam("status", ["active", "all"] as const, "active");
  const [sortKey, setSortKey] = useQueryParam("sort", SORTS, "none");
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
    const fromTab = added.map((item): Item => ({ id: item.id, entry: null, added: item, object: item.object, kind: item.kind, status: "pending", placements: item.placements, thumb: item.src, title: item.caption[lang] || item.caption.ro || item.name }));
    return [...fromTab, ...fromCatalogue];
  }, [added, statusOf, m, lang]);

  const shown = items.filter((item) => (object === "all" || item.object === object) && (kind === "all" || item.kind === kind) && (scope === "all" || item.status === "approved" || item.status === "pending"));
  const approved = mediaLibrary.filter((entry) => entry.status === "approved").length;
  const files = mediaLibrary.reduce((sum, entry) => sum + entry.files.length, 0);
  const open = openId ? items.find((item) => item.id === openId) ?? null : null;
  const openItem = (id: string | null) => setAddress({ query: { media: id } });
  const kindsHere = KINDS.filter((k) => mediaLibrary.some((entry) => entry.kind === k));
  const src = (item: Item) => (item.thumb ? (item.added ? item.thumb : publicAsset(item.thumb)) : null);
  const sort: DataSort | null = sortKey === "none" ? null : { key: sortKey.slice(0, sortKey.lastIndexOf("-")), dir: sortKey.endsWith("-asc") ? "asc" : "desc" };
  const empty = (
    <EmptyState icon="image" title={m.empty}
      action={<button type="button" className="cd-btn is-secondary is-sm" onClick={() => setAddress({ query: { object: null, kind: null, status: null } })}>{m.emptyAction}</button>} />
  );
  const columns: DataColumn<Item>[] = [
    { key: "title", label: m.cols.file, primary: true, render: (item) => item.title, sortValue: (item) => item.title },
    { key: "object", label: m.cols.object, render: (item) => NAMES[item.object], sortValue: (item) => NAMES[item.object] },
    { key: "kind", label: m.cols.kind, wideOnly: true, render: (item) => m.kind[item.kind], sortValue: (item) => m.kind[item.kind] },
    { key: "where", label: m.cols.where, wideOnly: true, render: (item) => (item.placements.length ? item.placements.map((p) => m.placement[p]).join(" · ") : m.nowhere) },
    { key: "status", label: m.cols.status, render: (item) => <StatusChip status={item.status} m={m} />, sortValue: (item) => m.status[item.status] },
  ];

  return (
    <>
      <PageHead eyebrow={m.eyebrow} title={m.title} lead={m.lead}>
        <button type="button" className="cd-btn is-primary" onClick={() => setUpload(true)}><Icon name="plus" size={16} />{m.add}</button>
      </PageHead>
      <PrototypeMark variant="band" />
      <div className="cd-kgrid">
        <KpiCard icon="image" label={m.kpi.entries} value={n.number(mediaLibrary.length)} raw={mediaLibrary.length} note={m.kpiNote.entries} />
        <KpiCard icon="checkCircle" label={m.kpi.approved} value={n.number(approved)} raw={approved} note={m.kpiNote.approved} onOpen={() => setScope("active")} />
        <KpiCard icon="ban" label={m.kpi.retired} value={n.number(mediaLibrary.length - approved)} raw={mediaLibrary.length - approved} note={m.kpiNote.retired} onOpen={() => setScope("all")} />
        <KpiCard icon="download" label={m.kpi.files} value={n.number(files)} raw={files} note={m.kpiNote.files} />
      </div>
      {/* R2: the property is chosen on its card — the real main frame (objectFrames), the name, what the library holds for it */}
      <ObjectPicker label={m.filters.object}>
        {(["all", ...OBJECTS] as const).map((key) => {
          const frame = key === "all" ? null : objectFrames(key)?.main ?? null;
          const entries = key === "all" ? mediaLibrary : mediaLibrary.filter((entry) => entry.object === key);
          return (
            <ObjectCard key={key} size="sm" name={key === "all" ? m.filters.allObjects : NAMES[key]} photo={frame ? { src: frame.thumb, alt: NAMES[key as MediaObject] } : null}
              // «Все объекты» is not a property: an icon tile, never an empty graphite cover (audit 11.12)
              icon={key === "all" ? "image" : undefined}
              facts={[{ label: m.pick.entries, value: n.number(entries.length) }, { label: m.pick.approved, value: n.number(entries.filter((entry) => entry.status === "approved").length) }]}
              selected={object === key} onOpen={() => setObject(key)} />
          );
        })}
      </ObjectPicker>
      <div className="cd-toolbar" role="group" aria-label={m.panel}>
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
      <Panel title={m.panel} count={shown.length}>
        {view === "list" ? (
          <DataTable caption={m.panel} columns={columns} rows={shown} rowKey={(item) => item.id} onOpen={(item) => openItem(item.id)}
            sort={sort} onSort={(next) => setSortKey(`${next.key}-${next.dir}` as (typeof SORTS)[number])} empty={empty} />
        ) : !shown.length ? empty : (
          <ul className="cd-photogrid__list">
            {shown.map((item) => (
              <li key={item.id}>
                <MediaFrame src={src(item)} alt={`${item.title} · ${NAMES[item.object]}`} fit={fitOf(item.kind)} onZoom={() => openItem(item.id)}
                  badge={<StatusChip status={item.status} m={m} />}
                  caption={<><button type="button" className="cd-link" onClick={() => openItem(item.id)}>{item.title}</button> · {NAMES[item.object]}</>} />
              </li>
            ))}
          </ul>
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
  // the source is named the way the library names it («Фотография 2»), never by its kind alone — a processed copy and its original share both
  const titles = useMemo(() => new Map(titledCatalogue(m).map(({ entry: one, title }) => [one.id, title])), [m]);
  const main = item.added ? item.added.src : entry?.store === "repository" ? publicAsset(entry.files[0]) : null;
  // the large frame: the main image of the entry (a film shows its poster), at the file's own proportion
  const image = item.kind === "film" ? item.thumb : entry?.store === "repository" ? entry.files.find((file) => IMAGE.test(file)) ?? null : null;
  const large = item.added ? item.added.src : image ? publicAsset(image) : null;
  const copy = async () => {
    if (!main) return;
    try { await navigator.clipboard.writeText(new URL(main, window.location.href).href); setDone(c.copied); } catch { setDone(null); }
  };
  const change = (status: Status) => { onStatus(status); setDone(c.demoDone); };
  return (
    <Drawer title={item.title} kicker={c.kicker} size="lg" onClose={onClose} head={<div className="cd-drawer__chips"><StatusChip status={item.status} m={m} /><span className="cd-chip">{NAMES[item.object]}</span><span className="cd-chip">{m.kind[item.kind]}</span></div>}>
      <div className="cd-stack">
        <MediaFrame src={large} alt={`${item.title} · ${NAMES[item.object]}`} ratio={image ? ratioOf(image) : "4 / 3"} fit={fitOf(item.kind)} />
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
            {entry ? <div><dt>{c.decisionLabel}</dt><dd>{c.decisionOn(dateOf(entry.approval.date))}</dd></div> : null}
            <div><dt>{m.upload.rights}</dt><dd>{m.rights[entry ? entry.rights.kind : item.added?.rights ?? "owner-supplied"]}</dd></div>
            {source ? <div className="is-wide"><dt>{c.derived}</dt><dd><button type="button" className="cd-link" onClick={() => onOpen(source.id)}>{titles.get(source.id) ?? m.kind[source.kind]} · {NAMES[source.object]}</button></dd></div> : null}
          </dl>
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
  // the chosen picture, shown at once — an object URL of the browser's own copy, released unless the file is «sent»
  const [preview, setPreview] = useState<string | null>(null);
  const kept = useRef<{ url: string | null; sent: boolean }>({ url: null, sent: false });
  useEffect(() => () => { if (kept.current.url && !kept.current.sent) URL.revokeObjectURL(kept.current.url); }, []);
  const [object, setObject] = useState<MediaObject>("moscova-20");
  const [kind, setKind] = useState<MediaKind>("photo");
  // the captions are public content: RO / RU / EN (OWNER «LANGUAGE POLICY»); the first tab is the language of the interface
  const deskLang = useDeskLang();
  const [lang, setLang] = useState<DeskLang>(deskLang);
  const [caption, setCaption] = useState<Record<DeskLang, string>>({ ru: "", ro: "", en: "" });
  const [rights, setRights] = useState<MediaRights>("owner-supplied");
  const [placements, setPlacements] = useState<Placement[]>(["gallery"]);
  const [tried, setTried] = useState(false);
  const missing = (["ro", "ru", "en"] as DeskLang[]).filter((code) => !caption[code].trim());
  const dirty = Boolean(file) || missing.length < 3;
  const { confirmLeave } = useUnsavedGuard(dirty);
  const leave = () => { if (confirmLeave()) onClose(); };
  const choose = (next: File | null) => {
    if (kept.current.url) URL.revokeObjectURL(kept.current.url);
    const url = next && /^image\//.test(next.type) ? URL.createObjectURL(next) : null;
    kept.current = { url, sent: false };
    setFile(next);
    setPreview(url);
  };
  const send = () => {
    setTried(true);
    if (!file || missing.length) return;
    kept.current.sent = true;
    onAdd({ id: `added-${ctx.now}-${file.name}`, object, kind, src: preview, name: file.name, bytes: file.size, caption, rights, placements });
  };
  return (
    <Drawer title={u.title} kicker={u.kicker} size="lg" onClose={leave} head={<div className="cd-drawer__chips"><PrototypeMark /></div>}>
      <div className="cd-stack">
        {preview ? <MediaFrame src={preview} alt={caption[lang] || file?.name || u.file} fit={fitOf(kind)} caption={file?.name} /> : null}
        <EditorCard title={u.file}>
          <FileField label={u.file} hint={u.fileHint} required error={tried && !file ? u.needFile : null} accept="image/jpeg,image/png,image/webp,video/mp4"
            chosen={file?.name ?? null} buttonLabel={file ? u.change : undefined} onFiles={(files) => choose(files[0] ?? null)} />
          <div className="cd-grid2">
            <Field label={u.object}>
              {(control) => <select {...control} className="cd-select" value={object} onChange={(event) => setObject(event.target.value as MediaObject)}>{OBJECTS.map((key) => <option key={key} value={key}>{NAMES[key]}</option>)}</select>}
            </Field>
            <Field label={u.kind}>
              {(control) => <select {...control} className="cd-select" value={kind} onChange={(event) => setKind(event.target.value as MediaKind)}>{KINDS.map((key) => <option key={key} value={key}>{m.kind[key]}</option>)}</select>}
            </Field>
          </div>
        </EditorCard>
        <EditorCard title={u.caption} hint={u.captionHint} aside={<LangTabs value={lang} onChange={setLang} missing={missing} />}>
          <Field label={`${u.caption} · ${lang.toUpperCase()}`} required error={tried && missing.length ? u.needCaption : null}>
            {(control) => <input {...control} value={caption[lang]} lang={lang} maxLength={160} onChange={(event) => setCaption({ ...caption, [lang]: event.target.value })} />}
          </Field>
        </EditorCard>
        <EditorCard title={u.rights}>
          <Field label={u.rights}>
            {(control) => <select {...control} className="cd-select" value={rights} onChange={(event) => setRights(event.target.value as MediaRights)}>{RIGHTS.map((key) => <option key={key} value={key}>{m.rights[key]}</option>)}</select>}
          </Field>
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
      </div>
      <FormActions onSave={send} onCancel={leave} dirty={dirty} saveLabel={u.send} />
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

/**
 * The approved files of one object (OWNER R2 drill-down standard): the main frame and three more exactly as the Desk's object cards show
 * them (objectFrames — one rule), then a figure per kind — each opens the library filtered to the object and the kind.
 */
export function PropertyMediaTab({ slug }: { slug: string }) {
  const x = useProtoText();
  const m = x.media;
  const p = x.property;
  const n = useKitNumbers();
  const approved = titledCatalogue(m).filter(({ entry }) => entry.object === slug && entry.status === "approved");
  const titles = new Map(approved.map(({ entry, title }) => [entry.id, title]));
  const kinds = KINDS.map((kind) => ({ kind, count: approved.filter(({ entry }) => entry.kind === kind).length })).filter((row) => row.count);
  const frames = objectFrames(slug);
  const toLibrary = (kind?: MediaKind) => openLink({ section: "media", filters: kind ? { object: slug, kind } : { object: slug } }, { property: null, ptab: null });
  return (
    <section className="cd-pcard__block" aria-label={p.title}>
      <header className="cd-pcard__blockhead"><h3 className="cd-pcard__subhead">{p.title}</h3><p className="cd-muted">{p.lead}</p></header>
      <div className="cd-drawer__chips"><PrototypeMark /></div>
      {frames ? (
        <div className="cd-stack">
          <MediaFrame src={frames.main.src} alt={titles.get(frames.main.id) ?? p.title} ratio="16 / 9" caption={p.main} />
          {frames.more.length ? (
            /* two columns on a phone (half the scrolling), the kit grid's 11rem tiles on a wide card */
            <ul className="cd-photogrid__list" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(calc(50% - .375rem), 11rem), 1fr))" }}>
              {frames.more.map((frame) => <li key={frame.id}><MediaFrame src={frame.thumb} alt={titles.get(frame.id) ?? p.title} caption={titles.get(frame.id)} /></li>)}
            </ul>
          ) : null}
        </div>
      ) : <EmptyState icon="image" title={p.none} />}
      {kinds.length ? (
        <div className="cd-kgrid">
          {kinds.map((row) => <KpiCard key={row.kind} icon={KIND_ICON[row.kind]} label={m.kinds[row.kind]} value={n.number(row.count)} raw={row.count} note={p.kpiNote} onOpen={() => toLibrary(row.kind)} />)}
        </div>
      ) : null}
      <div className="cd-pcard__links">
        <button type="button" className="cd-btn is-secondary is-sm" onClick={() => toLibrary()}><Icon name="image" size={16} /><span>{p.open}</span></button>
      </div>
    </section>
  );
}
