"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { BlockPreview, EditorCard, EditorSplit, LangTabs, PhotoGrid, StickyActions, type PhotoOption } from "@/components/commercial-desk/editor-kit";
import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { clientTitle, useFmt } from "@/components/commercial-desk/labels";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { useProtoText } from "@/components/commercial-desk/proto-text";
import { Empty, Panel } from "@/components/commercial-desk/ui";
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
  ro: { kicker: "OFERTĂ COMERCIALĂ · ÎNCHIRIERE", preparedFor: (name: string) => `Pregătită pentru: ${name}`, dated: (date: string) => `Data: ${date}`, space: "Spațiul", configuration: "Configurația", onRequest: "Tarifele de închiriere — la cerere.", property: "Obiectul", contacts: "Contacte", unit: "m²" },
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

/* ------------------------------------------------------------------ */
/* the drafts of the tab and the way into the builder                    */
/* ------------------------------------------------------------------ */
export function OfferPrototype({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const x = useProtoText();
  const p = x.offers;
  const fmt = useFmt();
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
        action={<span className="cd-actions"><span className="cd-chip">{x.mark}</span><button type="button" className="cd-btn is-primary" disabled={!objects.length} onClick={() => setEditing(fresh())}><Icon name="plus" size={16} />{p.new}</button></span>}>
        {!objects.length ? <Empty text={p.none} icon="offer" />
          : !drafts.length ? <Empty text={p.draftsEmpty} icon="offer" />
          : (
            <ul className="cd-rows">
              {drafts.map((draft) => {
                const property = objects.find((item) => item.slug === draft.object);
                const client = draft.client ? ctx.state.clients.find((item) => item.id === draft.client) : undefined;
                return (
                  <li key={draft.id} className="cd-line">
                    <div className="cd-row is-static">
                      <span className="cd-filetile"><Icon name="offer" size={16} /></span>
                      <span className="cd-row__body">
                        <span className="cd-row__main">{p.draftLine(property?.name ?? "—", client ? clientTitle(client) : p.clientNone, draft.lang.toUpperCase())}</span>
                        <span className="cd-row__meta"><span>{fmt.stamp(ctx.state, draft.at)}</span></span>
                      </span>
                      <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setEditing(draft)}><Icon name="note" size={15} />{p.open}</button>
                    </div>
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
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<Draft>) => { setValue((all) => ({ ...all, ...patch })); setSaved(false); };
  const property = objects.find((item) => item.slug === value.object) ?? objects[0];
  const options = optionsOf(property);
  const option = options.find((item) => item.key === value.option) ?? null;
  const frames = useMemo(() => printFrames(property.slug as MediaObject, (entry) => m.kind[entry.kind]), [property.slug, m]);
  const lang = value.lang as DocLang;
  const client = value.client ? ctx.state.clients.find((item) => item.id === value.client) : undefined;
  const clients = [...ctx.state.clients].sort((a, b) => clientTitle(a).localeCompare(clientTitle(b), deskLang));
  const version = property.termsDetail?.versions[0];
  return (
    <Drawer title={p.title} kicker={p.kicker} size="xl" onClose={onClose} head={<div className="cd-drawer__chips"><span className="cd-chip">{x.mark}</span></div>}>
      <p className="cd-band cd-band--info" role="note"><Icon name="note" size={18} /><span>{p.band}</span></p>
      <EditorSplit preview={<OfferDocument property={property} option={option} lang={lang} client={client ? client.company || client.name : null} photos={value.photos.flatMap((id) => frames.filter((frame) => frame.id === id))} note={value.note} now={ctx.now} />}>
        <EditorCard title={p.client} hint={p.clientHint}>
          <label className="cd-field">
            <span className="cd-visually-hidden">{p.client}</span>
            <select className="cd-select" value={value.client ?? ""} onChange={(event) => set({ client: event.target.value || null })}>
              <option value="">{p.clientNone}</option>
              {clients.map((item) => <option key={item.id} value={item.id}>{clientTitle(item)}</option>)}
            </select>
          </label>
        </EditorCard>
        <EditorCard title={p.lang}>
          <LangTabs value={value.lang} onChange={(next) => set({ lang: next })} langs={DOC_LANGS} />
        </EditorCard>
        <EditorCard title={p.object} hint={p.objectHint}>
          <span className="cd-segment" role="group" aria-label={p.object}>
            {objects.map((item) => (
              <button key={item.slug} type="button" className="cd-segment__item" aria-pressed={item.slug === property.slug}
                onClick={() => set({ object: item.slug, option: optionsOf(item)[0]?.key ?? null, photos: [] })}>{item.name}</button>
            ))}
          </span>
          {options.length ? (
            <label className="cd-field">
              <span className="cd-field__label">{p.config}</span>
              <select className="cd-select" value={option?.key ?? ""} onChange={(event) => set({ option: event.target.value || null })}>
                {options.map((item) => <option key={item.key} value={item.key}>{`${item.label[deskLang]}${item.area !== null ? ` · ${areaText(item.area, deskLang)}` : ""}`}</option>)}
              </select>
            </label>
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
        <EditorCard title={p.note} hint={p.noteHint}>
          <label className="cd-field">
            <span className="cd-visually-hidden">{p.note}</span>
            <textarea rows={4} maxLength={600} lang={lang} value={value.note} onChange={(event) => set({ note: event.target.value })} />
          </label>
        </EditorCard>
        <p className="cd-band cd-band--quiet" role="note"><Icon name="lock" size={18} /><span>{p.print}</span></p>
        {saved ? <p className="cd-band cd-band--ok" role="status"><Icon name="checkCircle" size={18} /><span>{p.saved}</span></p> : null}
        <StickyActions>
          <button type="button" className="cd-btn is-primary" onClick={() => { const next = { ...value, at: ctx.now }; setValue(next); onSave(next); setSaved(true); }}><Icon name="check" size={16} />{p.save}</button>
        </StickyActions>
      </EditorSplit>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* the document — the pages as the client would get them                */
/* ------------------------------------------------------------------ */
/** TEMPORARY page wrapper: d5's PageFrame (A4 landscape, «стр. n / N») replaces it when the kit's next slice lands */
function InterimPageFrame({ n, total, children }: { n: number; total: number; children: ReactNode }) {
  const p = useProtoText().offers;
  return (
    <section className="cd-editcard" aria-label={p.page(n, total)}>
      <div className="cd-stack">{children}</div>
      <p className="cd-muted">{p.page(n, total)}</p>
    </section>
  );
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
  const [cover, ...more] = photos;
  const total = more.length ? 3 : 2;
  // the contacts close the document: on its last page
  const contacts = <dl className="cd-facts"><div><dt>{d.contacts}</dt><dd>{publicContacts.email} · {publicContacts.mobile} · {publicContacts.landline}</dd></div></dl>;
  return (
    <BlockPreview label={p.preview} aside={<span className="cd-chip">{lang.toUpperCase()}</span>}>
      <div className="cd-stack" lang={lang}>
        <InterimPageFrame n={1} total={total}>
          {cover ? (
            <span className="cd-photogrid__image">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the catalogue's own derivatives */}
              <img src={cover.src} alt="" decoding="async" />
            </span>
          ) : null}
          <p className="cd-eyebrow">{d.kicker}</p>
          <h3>{property.name}</h3>
          <p className="cd-muted">{property.place[lang]}</p>
          <p>{d.preparedFor(client ?? "—")}</p>
          <p className="cd-muted">{d.dated(dayText(now))}</p>
          {note.trim() ? <p>{note}</p> : null}
        </InterimPageFrame>
        <InterimPageFrame n={2} total={total}>
          <h3>{c.title[lang]}</h3>
          <dl className="cd-facts cd-facts--two">
            <div><dt>{d.space}</dt><dd>{space ? space.unit[lang] : "—"}</dd></div>
            {option ? (
              <div><dt>{d.configuration}</dt><dd>{option.label[lang]}{option.area !== null ? ` · ${areaText(option.area, lang)}` : ""}{option.note ? <><br /><span className="cd-muted">{option.note[lang]}</span></> : null}</dd></div>
            ) : space?.area ? <div><dt>{c.area[lang]}</dt><dd>{space.area[lang]}</dd></div> : null}
            {published && space?.rates ? (
              <div className="is-wide">
                <dt>{c.ratesLabel[lang]}</dt>
                <dd>
                  {space.rates.map((rate) => <span key={rate.key}>{rate.text[lang]} {c.vatInline[lang]}<br /></span>)}
                  {space.monthly ? <b>{c.total[lang]}: {euro(space.monthly, lang)} {c.vatInline[lang]}</b> : null}
                </dd>
              </div>
            ) : <div className="is-wide"><dt>{c.ratesLabel[lang]}</dt><dd>{d.onRequest}</dd></div>}
            {termLines(property, lang).map((line) => <div key={line.label} className="is-wide"><dt>{line.label}</dt><dd>{line.text}</dd></div>)}
          </dl>
          {published ? <p className="cd-muted">{c.basisNote[lang]} {uncharged ? c.terraceNote[lang] : ""} {c.vatNote[lang]}</p> : null}
          {more.length ? null : contacts}
        </InterimPageFrame>
        {more.length ? (
          <InterimPageFrame n={3} total={total}>
            <h3>{d.property}</h3>
            <ul className="cd-photogrid__list">
              {more.map((frame) => (
                <li key={frame.id} className="cd-photogrid__item">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the catalogue's own derivatives */}
                  <span className="cd-photogrid__image"><img src={frame.src} alt="" loading="lazy" decoding="async" /></span>
                </li>
              ))}
            </ul>
            {contacts}
          </InterimPageFrame>
        ) : null}
      </div>
    </BlockPreview>
  );
}
