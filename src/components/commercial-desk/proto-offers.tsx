"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { BlockPreview, EditorCard, EditorSplit, LangTabs, PhotoGrid, type PhotoOption } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { EmptyState, Field, FormActions, MediaFrame, PageFrame, PrototypeMark, useUnsavedGuard } from "@/components/commercial-desk/kit-v2";
import { clientTitle, useFmt } from "@/components/commercial-desk/labels";
import { ObjectCard, ObjectPicker } from "@/components/commercial-desk/object-card";
import { objectFrames } from "@/components/commercial-desk/object-frames";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { useProtoText } from "@/components/commercial-desk/proto-text";
import { Panel } from "@/components/commercial-desk/ui";
import { mediaLibrary, type MediaEntry, type MediaObject } from "@/data/media-library";
import { commercialCopy, euro, m20Commercial } from "@/data/moscova-20-commercial";
import { publicContacts } from "@/data/public-contacts";
import { publicAsset } from "@/lib/site-data";

/**
 * COMMERCIAL DESK — THE COMMERCIAL-OFFER BUILDER, a PROTOTYPE (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026; the RM's brief to
 * session 22). An employee picks the client (the demonstration's test clients), the document language, the object and its configuration,
 * up to four frames approved for documents (the DAM catalogue) and writes a covering note; the preview shows the pages as the client would
 * get them. Nothing is typed twice: the areas, the rates and the preliminary monthly rent are the published ones (DeskProperty, read on the
 * server page from content/source.ts and the commercial register); the terms are the OWNER's approved sentences (commercialCopy) and a
 * sentence appears only where the object's register carries exactly the figure that sentence states — never a paraphrase. An area an
 * external material may not name (DeskArea.external = false) never reaches the document. No PDF and no link to the client in the
 * prototype (the working version waits for the lawyer); the draft lives in this tab only.
 * OWNER «LANGUAGE POLICY» (10.12.2026): the builder's interface is RO / RU; the document for the client keeps RO / RU / EN.
 * Imported only through prototypes.tsx (a stub in the production edition), shown only in the demonstration cabinet.
 */

type DocLang = "ro" | "ru" | "en";
const DOC_LANGS: DeskLang[] = ["ro", "ru", "en"];
const N = " ";

/** the document's own words (content for the client — RO / RU / EN); the terms themselves come from commercialCopy */
const DOC = {
  ro: { kicker: "OFERTĂ COMERCIALĂ · ÎNCHIRIERE", preparedFor: (name: string) => `Pregătită pentru: ${name}`, dated: (date: string) => `Data: ${date}`, space: "Spațiul", configuration: "Configurația", onRequest: "Tarifele de închiriere — la cerere.", property: "Proprietatea", contacts: "Contacte", unit: "m²" },
  ru: { kicker: "КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ · АРЕНДА", preparedFor: (name: string) => `Подготовлено для: ${name}`, dated: (date: string) => `Дата: ${date}`, space: "Помещение", configuration: "Конфигурация", onRequest: `Ставки аренды${N}— по${N}запросу.`, property: "Объект", contacts: "Контакты", unit: "м²" },
  en: { kicker: "COMMERCIAL LEASING PROPOSAL", preparedFor: (name: string) => `Prepared for: ${name}`, dated: (date: string) => `Date: ${date}`, space: "The space", configuration: "Configuration", onRequest: "Rental rates on request.", property: "The property", contacts: "Contacts", unit: "m²" },
} satisfies Record<DocLang, unknown>;

/** an area in the document's notation (the site's: a no-break space groups thousands in RO / RU, EN keeps the comma group) */
function areaText(value: number, lang: DocLang): string {
  const fixed = Number.isInteger(value) ? String(value) : value.toFixed(2);
  const [whole, decimals] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : N);
  return `${decimals ? `${grouped}${lang === "en" ? "." : ","}${decimals}` : grouped}${N}${DOC[lang].unit}`;
}
const dayText = (ms: number) => new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Chisinau", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(ms));

/** the objects the builder offers: the ones whose terms are in the commercial register (the others have nothing to offer in a document) */
const offerable = (properties: DeskProperty[]) => properties.filter((item) => item.termsDetail && item.spaces.length);

/** the configurations a client document may name: the register's alternatives whose area an external material may carry */
function optionsOf(property: DeskProperty) {
  const external = new Set((property.areas ?? []).filter((area) => area.external).map((area) => area.key));
  const all = property.configurations?.[0]?.options ?? [];
  return property.areas ? all.filter((option) => external.has(option.key)) : [];
}

/** the frames approved for documents (the catalogue's «print» placement), with the small derivative as the picker's image */
const IMAGE = /\.(webp|jpe?g|png)$/i;
function printFrames(object: MediaObject, kindName: (entry: MediaEntry) => string): PhotoOption[] {
  const count = new Map<string, number>();
  return mediaLibrary.filter((entry) => entry.object === object && entry.status === "approved" && entry.store === "repository" && entry.placements.includes("print")).flatMap((entry) => {
    const images = entry.files.filter((file) => IMAGE.test(file));
    const src = images.find((file) => /-(sm|s|card)\.(webp|jpe?g|png)$/i.test(file)) ?? images[0];
    if (!src) return [];
    const n = (count.get(entry.kind) ?? 0) + 1;
    count.set(entry.kind, n);
    return [{ id: entry.id, src: publicAsset(src), caption: `${kindName(entry)} ${n}` }];
  });
}

/** the terms of the object in the OWNER's approved sentences — a line only where the register carries the very figure the sentence states */
function termLines(property: DeskProperty, lang: DocLang): { label: string; text: string }[] {
  const t = property.termsDetail;
  if (!t) return [];
  const c = commercialCopy;
  const lines: { label: string; text: string }[] = [];
  if (t.depositMonths !== null && t.depositMonths === m20Commercial.deposit.months) lines.push({ label: c.depositLabel[lang], text: c.depositTerm[lang] });
  if (t.feePercentOfUtilities === m20Commercial.fee.percentOfUtilities) lines.push({ label: c.utilitiesRowLabel[lang], text: c.utilitiesTerm[lang] });
  if (t.leaseTermYears[0] === m20Commercial.leaseTerm.years[0] && t.leaseTermYears[1] === m20Commercial.leaseTerm.years[1] && t.leaseTermExtendedYears === m20Commercial.leaseTerm.extendedYears) {
    lines.push({ label: c.leaseLabel[lang], text: `${c.leaseFigure[lang]}${N}${c.leaseUnit[lang]}. ${c.leaseRenewal[lang]} ${c.leaseLong[lang]}` });
  }
  if (t.indexation === "annual") lines.push({ label: c.indexationTitle[lang], text: c.indexation[lang] });
  return lines;
}

type Draft = { id: string; object: string; option: string | null; client: string | null; lang: DeskLang; photos: string[]; note: string; at: number };

/** a draft equals another when everything but its timestamp is the same — the builder's «unsaved changes» */
const sameDraft = (a: Draft, b: Draft) => JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });

/* ------------------------------------------------------------------ */
/* the drafts of the tab and the way into the builder                    */
/* ------------------------------------------------------------------ */
export function OfferPrototype({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const x = useProtoText();
  const p = x.offers;
  const fmt = useFmt();
  const deskLang = useDeskLang();
  const objects = offerable(properties);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [editing, setEditing] = useState<Draft | null>(null);
  const fresh = (): Draft | null => {
    const first = objects[0];
    return first ? { id: `draft-${ctx.now}-${drafts.length + 1}`, object: first.slug, option: optionsOf(first)[0]?.key ?? null, client: null, lang: "ro", photos: [], note: "", at: ctx.now } : null;
  };
  return (
    <>
      <Panel title={p.drafts} count={drafts.length}
        action={<><PrototypeMark /><button type="button" className="cd-btn is-primary" disabled={!objects.length} onClick={() => setEditing(fresh())}><Icon name="plus" size={16} />{p.new}</button></>}>
        {!objects.length ? <EmptyState icon="offer" title={p.none} />
          // no drafts yet: one quiet line under the title, not a large empty frame above the register (OWNER «PRODUCT EXCELLENCE», 11.12)
          : !drafts.length ? <p className="cd-offer__none">{p.draftsEmpty}</p>
          : (
            <ul className="cd-objgrid">
              {drafts.map((draft) => {
                const property = objects.find((item) => item.slug === draft.object);
                const client = draft.client ? ctx.state.clients.find((item) => item.id === draft.client) : undefined;
                const frame = property ? objectFrames(property.slug)?.main ?? null : null;
                const option = property ? optionsOf(property).find((item) => item.key === draft.option) : undefined;
                return (
                  <li key={draft.id}>
                    <ObjectCard name={property?.name ?? "—"} photo={frame ? { src: frame.src, alt: property?.name } : null} meta={fmt.stamp(ctx.state, draft.at)}
                      facts={[
                        { label: p.client, value: client ? clientTitle(client) : p.clientNone },
                        { label: p.lang, value: draft.lang.toUpperCase() },
                        ...(option ? [{ label: p.config, value: `${option.label[deskLang]}${option.area !== null ? ` · ${areaText(option.area, deskLang)}` : ""}` }] : []),
                      ]}
                      openLabel={p.open} onOpen={() => setEditing(draft)} />
                  </li>
                );
              })}
            </ul>
          )}
      </Panel>
      {editing ? (
        <OfferBuilder key={editing.id} ctx={ctx} objects={objects} draft={editing} onClose={() => setEditing(null)}
          onSave={(draft) => setDrafts((all) => [draft, ...all.filter((item) => item.id !== draft.id)])} />
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the builder                                                           */
/* ------------------------------------------------------------------ */
function OfferBuilder({ ctx, objects, draft, onClose, onSave }: { ctx: Ctx; objects: DeskProperty[]; draft: Draft; onClose: () => void; onSave: (draft: Draft) => void }) {
  const x = useProtoText();
  const p = x.offers;
  const m = x.media;
  const deskLang = useDeskLang();
  const [value, setValue] = useState<Draft>(draft);
  // the last saved state of this draft: what «unsaved changes» are measured against
  const [base, setBase] = useState<Draft>(draft);
  const [saved, setSaved] = useState(false);
  const dirty = !sameDraft(value, base);
  const { confirmLeave } = useUnsavedGuard(dirty);
  const leave = () => { if (confirmLeave()) onClose(); };
  const set = (patch: Partial<Draft>) => { setValue((all) => ({ ...all, ...patch })); setSaved(false); };
  const save = () => { const next = { ...value, at: ctx.now }; setValue(next); setBase(next); onSave(next); setSaved(true); };
  const property = objects.find((item) => item.slug === value.object) ?? objects[0];
  const options = optionsOf(property);
  const option = options.find((item) => item.key === value.option) ?? null;
  const frames = useMemo(() => printFrames(property.slug as MediaObject, (entry) => m.kind[entry.kind]), [property.slug, m]);
  const lang = value.lang as DocLang;
  const client = value.client ? ctx.state.clients.find((item) => item.id === value.client) : undefined;
  const clients = [...ctx.state.clients].sort((a, b) => clientTitle(a).localeCompare(clientTitle(b), deskLang));
  const version = property.termsDetail?.versions[0];
  return (
    <Drawer title={p.title} kicker={p.kicker} size="xl" onClose={leave} head={<div className="cd-drawer__chips"><PrototypeMark /></div>}>
      <PrototypeMark variant="band" />
      <EditorSplit preview={<OfferDocument property={property} option={option} lang={lang} client={client ? client.company || client.name : null} photos={value.photos.flatMap((id) => frames.filter((frame) => frame.id === id))} note={value.note} now={ctx.now} />}>
        <EditorCard title={p.cover} hint={p.coverHint}>
          <Field label={p.client} hint={p.clientHint}>
            {(control) => (
              <select {...control} className="cd-select" value={value.client ?? ""} onChange={(event) => set({ client: event.target.value || null })}>
                <option value="">{p.clientNone}</option>
                {clients.map((item) => <option key={item.id} value={item.id}>{clientTitle(item)}</option>)}
              </select>
            )}
          </Field>
          <div className="cd-field">
            <span className="cd-field__label">{p.lang}</span>
            <LangTabs value={value.lang} onChange={(next) => set({ lang: next })} langs={DOC_LANGS} />
          </div>
          <Field label={p.note} hint={p.noteHint} optional>
            {(control) => <textarea {...control} rows={4} maxLength={600} lang={lang} value={value.note} onChange={(event) => set({ note: event.target.value })} />}
          </Field>
        </EditorCard>
        <EditorCard title={p.object} hint={p.objectHint}>
          <ObjectPicker label={p.object}>
            {objects.map((item) => {
              const frame = objectFrames(item.slug)?.main ?? null;
              return (
                <ObjectCard key={item.slug} size="sm" name={item.name} photo={frame ? { src: frame.thumb, alt: item.name } : null} meta={item.place[deskLang]}
                  facts={[{ label: p.pickArea, value: item.size[deskLang] }]} selected={item.slug === property.slug}
                  onOpen={() => set({ object: item.slug, option: optionsOf(item)[0]?.key ?? null, photos: [] })} />
              );
            })}
          </ObjectPicker>
          {options.length ? (
            <Field label={p.config}>
              {(control) => (
                <select {...control} className="cd-select" value={option?.key ?? ""} onChange={(event) => set({ option: event.target.value || null })}>
                  {options.map((item) => <option key={item.key} value={item.key}>{`${item.label[deskLang]}${item.area !== null ? ` · ${areaText(item.area, deskLang)}` : ""}`}</option>)}
                </select>
              )}
            </Field>
          ) : null}
        </EditorCard>
        <EditorCard title={p.photos} hint={p.photosHint}>
          <PhotoGrid options={frames} value={value.photos} onChange={(ids) => set({ photos: ids })} max={4} label={p.photos} />
        </EditorCard>
        <EditorCard title={p.terms} hint={p.termsHint}>
          {version ? <p className="cd-muted">{p.termsVersion(version.n, dayText(Date.parse(`${version.date}T12:00:00Z`)))}</p> : null}
          <dl className="cd-facts">
            {termLines(property, deskLang).map((line) => <div key={line.label}><dt>{line.label}</dt><dd>{line.text}</dd></div>)}
          </dl>
        </EditorCard>
        <FormActions onSave={save} onCancel={leave} dirty={dirty} saveLabel={p.save} note={saved ? p.saved : p.print} />
      </EditorSplit>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* the document — the pages as the client would get them                */
/* ------------------------------------------------------------------ */
/**
 * The pages are laid out at their own size — A4 landscape, 1123 × 794 px — and d5's PageFrame scales them to the preview's width, so the
 * employee sees the page, not a reflowed web layout. The measures below are the document's own (in page pixels); the colours are the
 * Desk's tokens. The PDF itself is printed elsewhere (the working version).
 */
const PAGE = { width: 1123, height: 794, margin: 56 } as const;
const COVER_TEXT = 470;
const S = {
  page: { position: "relative", width: PAGE.width, height: PAGE.height, overflow: "hidden", background: "var(--cd-white)", color: "var(--cd-ink)" },
  cover: { display: "grid", gridTemplateColumns: `${PAGE.width - COVER_TEXT}px ${COVER_TEXT}px`, height: "100%" },
  coverText: { display: "flex", flexDirection: "column", padding: `64px ${PAGE.margin}px 72px` },
  sheet: { display: "grid", alignContent: "start", gap: 28, padding: `60px ${PAGE.margin}px 72px` },
  rule: { width: 48, height: 3, background: "var(--cd-red)", marginBottom: 28 },
  kicker: { margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--cd-ink-2)" },
  name: { margin: "18px 0 10px", fontSize: 60, fontWeight: 300, lineHeight: 1.04, letterSpacing: "-.02em" },
  place: { margin: 0, fontSize: 17, lineHeight: 1.45, color: "var(--cd-ink-2)" },
  note: { margin: "28px 0 0", fontSize: 15, lineHeight: 1.55, whiteSpace: "pre-line" },
  prepared: { margin: "auto 0 6px", fontSize: 17, fontWeight: 600 },
  date: { margin: 0, fontSize: 14, color: "var(--cd-ink-3)" },
  title: { margin: 0, fontSize: 34, fontWeight: 300, lineHeight: 1.12, letterSpacing: "-.01em" },
  cols: { display: "grid", gridTemplateColumns: "1fr 1.15fr", gap: 48, alignItems: "start" },
  list: { margin: 0, display: "grid" },
  row: { padding: "12px 0", borderTop: "1px solid var(--cd-line)" },
  label: { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--cd-ink-3)" },
  value: { margin: "5px 0 0", fontSize: 16, lineHeight: 1.45 },
  term: { margin: "5px 0 0", fontSize: 13.5, lineHeight: 1.5 },
  total: { display: "block", marginTop: 8, fontSize: 24, fontWeight: 300, lineHeight: 1.2 },
  small: { margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--cd-ink-3)" },
  photos: { display: "grid", gap: 16 },
  foot: { position: "absolute", left: PAGE.margin, right: PAGE.margin, bottom: 26, display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--cd-ink-3)" },
} satisfies Record<string, CSSProperties>;

/** one labelled line of a page */
function DocRow({ label, children, small = false }: { label: string; children: ReactNode; small?: boolean }) {
  return <div style={S.row}><dt style={S.label}>{label}</dt><dd style={small ? S.term : S.value}>{children}</dd></div>;
}

function OfferDocument({ property, option, lang, client, photos, note, now }: {
  property: DeskProperty; option: { label: { ro: string; ru: string; en: string }; area: number | null; note: { ro: string; ru: string; en: string } | null } | null;
  lang: DocLang; client: string | null; photos: PhotoOption[]; note: string; now: number;
}) {
  const p = useProtoText().offers;
  const d = DOC[lang];
  const c = commercialCopy;
  const space = property.spaces.find((item) => item.rates?.length) ?? property.spaces[0];
  const published = property.termsDetail?.rates === "published" && Boolean(space?.rates?.length);
  const uncharged = space?.levels?.some((level) => !level.charged) ?? false;
  const terms = termLines(property, lang);
  const [cover, ...more] = photos;
  const total = more.length ? 3 : 2;
  const foot = (n: number) => <div style={S.foot}><span>MEGAPARC · {property.name}</span><span>{n} / {total}</span></div>;
  // the contacts close the document: on its last page
  const contacts = <dl style={S.list}><DocRow label={d.contacts}>{publicContacts.email} · {publicContacts.mobile} · {publicContacts.landline}</DocRow></dl>;
  return (
    <BlockPreview label={p.preview} aside={<span className="cd-chip">{lang.toUpperCase()}</span>}>
      <div className="cd-stack" lang={lang}>
        <PageFrame orientation="landscape" page={1} total={total} label={`${property.name} · 1 / ${total}`}>
          <div style={S.page}>
            <div style={S.cover}>
              <MediaFrame src={cover?.src ?? null} alt={cover?.caption ?? property.name} ratio={`${PAGE.width - COVER_TEXT} / ${PAGE.height}`} />
              <div style={S.coverText}>
                <span style={S.rule} aria-hidden="true" />
                <p style={S.kicker}>{d.kicker}</p>
                <h3 style={S.name}>{property.name}</h3>
                <p style={S.place}>{property.place[lang]}</p>
                {note.trim() ? <p style={S.note}>{note}</p> : null}
                <p style={S.prepared}>{d.preparedFor(client ?? "—")}</p>
                <p style={S.date}>{d.dated(dayText(now))}</p>
              </div>
            </div>
          </div>
        </PageFrame>
        <PageFrame orientation="landscape" page={2} total={total} label={`${property.name} · 2 / ${total}`}>
          <div style={{ ...S.page, ...S.sheet }}>
            <div><span style={S.rule} aria-hidden="true" /><h3 style={S.title}>{c.title[lang]}</h3></div>
            <div style={S.cols}>
              <div style={{ display: "grid", gap: 20 }}>
                <dl style={S.list}>
                  <DocRow label={d.space}>{space ? space.unit[lang] : "—"}</DocRow>
                  {option ? (
                    <DocRow label={d.configuration}>
                      {option.label[lang]}{option.area !== null ? ` · ${areaText(option.area, lang)}` : ""}
                      {option.note ? <><br /><span style={{ color: "var(--cd-ink-3)" }}>{option.note[lang]}</span></> : null}
                    </DocRow>
                  ) : space?.area ? <DocRow label={c.area[lang]}>{space.area[lang]}</DocRow> : null}
                  <DocRow label={c.ratesLabel[lang]}>
                    {published && space?.rates ? (
                      <>
                        {space.rates.map((rate) => <span key={rate.key} style={{ display: "block" }}>{rate.text[lang]} {c.vatInline[lang]}</span>)}
                        {space.monthly ? <b style={S.total}>{c.total[lang]}: {euro(space.monthly, lang)} {c.vatInline[lang]}</b> : null}
                      </>
                    ) : d.onRequest}
                  </DocRow>
                </dl>
                {published ? <p style={S.small}>{c.basisNote[lang]} {uncharged ? c.terraceNote[lang] : ""} {c.vatNote[lang]}</p> : null}
                {more.length ? null : contacts}
              </div>
              {terms.length ? <dl style={S.list}>{terms.map((line) => <DocRow key={line.label} label={line.label} small>{line.text}</DocRow>)}</dl> : null}
            </div>
            {foot(2)}
          </div>
        </PageFrame>
        {more.length ? (
          <PageFrame orientation="landscape" page={3} total={total} label={`${property.name} · 3 / ${total}`}>
            <div style={{ ...S.page, ...S.sheet }}>
              <div><span style={S.rule} aria-hidden="true" /><h3 style={S.title}>{d.property}</h3></div>
              <div style={{ ...S.photos, gridTemplateColumns: `repeat(${more.length}, minmax(0, 1fr))` }}>
                {more.map((frame) => <MediaFrame key={frame.id} src={frame.src} alt={frame.caption ?? property.name} ratio="4 / 3" />)}
              </div>
              {contacts}
              {foot(3)}
            </div>
          </PageFrame>
        ) : null}
      </div>
    </BlockPreview>
  );
}
