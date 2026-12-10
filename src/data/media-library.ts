import { m20Promo } from "@/data/moscova-20-media";

/**
 * MEGAPARC MEDIA LIBRARY (DAM v1, 09.12.2026 — OWNER directive 09.12 evening, priority 6; design docs/desk-cms-data/DAM_DESIGN_2026-12-09.md).
 * ONE catalogue of the media of the objects the CMS edits (Moscova 20 and Moscova 9), on the storage already in use:
 *   · repository — files under public/assets (the static build ships them); their measured facts (SHA-256, size, pixels, no EXIF / XMP)
 *     are generated into media-library.facts.json by scripts/media-library.mjs — never typed here;
 *   · r2 — the Moscova 20 4K promo masters (> GitHub's 100 MiB) in the bucket «megaparc-media» behind the media Worker; their key, SHA-256
 *     and size are read from m20Promo (src/data/moscova-20-media.ts) — the one place the site reads them from.
 * This file is POLICY only: which entry a file belongs to, its status, the OWNER decision, the rights, where it may appear. Rejected and
 * retired entries stay listed so that nobody brings them back by accident; they have no placement and can never be selected.
 * NOT here: DEMO / concept imagery (src/data/demo-content.ts — never property evidence), the document kits (dossier / offer / pack / the
 * QR codes) and the operator's 360° package (an immutable vendor module with its own integrity check, qa-tour-retouch 115 + 4).
 * Checked by scripts/qa-media.mjs (offline). Alt texts stay in the photo maps until step 2 (the maps read this catalogue).
 */

export type MediaObject = "moscova-20" | "moscova-9";
export type MediaKind = "photo" | "plan" | "render" | "map" | "poster" | "film" | "share-card";
export type MediaStore = "repository" | "r2";
export type MediaStatus = "approved" | "rejected" | "retired";
/** hero = a page's first screen · scene = a large or full-width image · gallery · card = a card or small tile · print = the PDF and pack
 *  sources · share = a link card · film = the video block · cms = selectable in a CMS photo slot */
export type Placement = "hero" | "scene" | "gallery" | "card" | "print" | "share" | "film" | "cms";
/** owner-supplied = supplied or approved by the OWNER (no third-party permission recorded) · owner-document = a crop or linework of an
 *  OWNER document · derived = made by MEGAPARC tooling from the entry named in derivedFrom (or the source in the note) · osm = map data
 *  © OpenStreetMap contributors (ODbL, attribution with the map) */
export type MediaRights = "owner-supplied" | "owner-document" | "derived" | "osm";
export type R2Object = { base: string | null; key: string; sha256: string; bytes: number };

export type MediaEntry = {
  id: string;
  object: MediaObject;
  kind: MediaKind;
  store: MediaStore;
  /** repository: public paths, the main file first, then its derivatives · r2: the object (facts in r2) */
  files: string[];
  r2?: R2Object;
  status: MediaStatus;
  /** the OWNER decision that gave the entry its status, and its date */
  approval: { decision: string; date: string };
  rights: { kind: MediaRights; note: string };
  /** where the entry may appear — empty for rejected and retired entries */
  placements: Placement[];
  /** a limit the placements alone do not say */
  restriction?: string;
  derivedFrom?: string;
  note?: string;
};

const M20 = "/assets/leasing/moscova-20";
const M9 = "/assets/leasing/moscova-9";
const pair = (dir: string, id: string, small = "-sm") => [`${dir}/${id}.webp`, `${dir}/${id}${small}.webp`];

/* ------------------------------------------------------------ decisions */
const D = {
  m20Shoot: { decision: "OWNER photographs 16.10.2026 — current condition (the exterior frames kept by the photography replacement of 11.11)", date: "2026-10-16" },
  m20Interiors: { decision: "OWNER photography replacement — the eight OWNER-approved processed interiors (OWNER_APPROVED_PROCESSED · FINAL, used as supplied)", date: "2026-11-11" },
  m20Superseded: { decision: "Superseded by the OWNER-approved processed interiors (OWNER photography replacement; PHOTOGRAPHY_MAP_R3 «Superseded (no public use)»)", date: "2026-11-11" },
  m20Large: { decision: "OWNER R3.1 §5 — the elevated facade frame and its crops are OWNER_REJECTED_FOR_LARGE_FORMAT (R3.2: m20-frontage never hero, full width or a large tile)", date: "2026-11-09" },
  m20Main: { decision: "OWNER «MOSCOVA 20 — MAIN LEASING IMAGE» — the processed entrance photograph is the primary exterior frame", date: "2026-11-10" },
  m20Plans: { decision: "OWNER plan replacement pass — crops of the OWNER architectural PDFs (Anexa 1 / 2, 1:100), geometry unchanged", date: "2026-11-09" },
  m20Share: { decision: "OWNER «APPROVED BRAND ALIGNMENT» — the Moscova 20 link cards with the approved logo", date: "2026-11-18" },
  m20Film: { decision: "OWNER «MOSCOVA 20 COMMERCIAL FILM» — the producer's film, fast start only, never re-encoded", date: "2026-11-27" },
  m20PromoRu: { decision: "OWNER «MOSCOVA 20 · ORIGINAL 4K VIDEO UPGRADE» — the RU master, byte for byte", date: "2026-11-30" },
  m20PromoRo: { decision: "OWNER «MOSCOVA 20 · UPDATED 4K RO PROMOTIONAL VIDEO» — the RO master (RO and EN pages), byte for byte under a new name", date: "2026-12-01" },
  m9Portfolio: { decision: "OWNER portfolio photograph of Moscova 9 (photo pass: one truthful grade, art-directed crops)", date: "2026-10-09" },
  m9Neutral: { decision: "OWNER «FINAL OWNER GO» §3 — neutralised copies: the current tenants' signs and advertising faces replaced by neutral surfaces", date: "2026-12-03" },
  m9Documentary: { decision: "Superseded by the neutralised copies (OWNER «FINAL OWNER GO» §3); the documentary derivatives stay in the folder", date: "2026-12-03" },
  m9Renders: { decision: "OWNER «DIRECTIVE R2» §8 — conceptual 3D test-fit renders from the drawing geometry (re-rendered from one master model on 04.12)", date: "2026-12-03" },
  m9Page: { decision: "OWNER «FINAL OWNER GO» — released with the Moscova 9 commercial page", date: "2026-12-03" },
} as const;

const OWNER_PHOTO = { kind: "owner-supplied", note: "OWNER photograph; no third-party permission recorded" } as const;
const LARGE = "OWNER_REJECTED_FOR_LARGE_FORMAT — never a hero, a full-width scene or a large tile; never re-cropped, zoomed, repositioned or overlaid into a large scene";
const CONCEPT = "conceptual visualisation — always captioned as such, never property evidence";

/* ------------------------------------------------------------ Moscova 20 */
const m20Photo = (id: string, extra: Partial<MediaEntry> & Pick<MediaEntry, "status" | "approval" | "placements">): MediaEntry => ({
  id, object: "moscova-20", kind: "photo", store: "repository", files: pair(M20, id), rights: OWNER_PHOTO, ...extra,
});
const interior = (id: string) => m20Photo(id, { status: "approved", approval: D.m20Interiors, placements: ["scene", "gallery", "card", "print", "cms"] });
const superseded = (id: string) => m20Photo(id, { status: "retired", approval: D.m20Superseded, placements: [], note: "kept in the photo map as a fallback key only; no Moscova 20 page reads it while the processed set exists" });
const elevated = (id: string, files: string[], note: string) => m20Photo(id, { files, status: "approved", approval: D.m20Large, placements: ["card"], restriction: LARGE, note });

const promoR2 = (lang: "ro" | "ru") => {
  const f = m20Promo.files[lang];
  return { base: m20Promo.base, key: f.name, sha256: f.sha256, bytes: f.bytes };
};

const moscova20: MediaEntry[] = [
  m20Photo("m20-entrance-processed", { status: "approved", approval: D.m20Main, placements: ["hero", "scene", "gallery", "card", "print", "share"], rights: { kind: "owner-supplied", note: "OWNER-approved processed photograph of the entrance («Chirie» sign removed)" }, derivedFrom: "m20-entrance" }),
  m20Photo("m20-entrance", { status: "approved", approval: D.m20Shoot, placements: ["scene", "gallery", "card"] }),
  m20Photo("m20-context", { status: "approved", approval: D.m20Shoot, placements: ["scene", "gallery", "card"] }),
  ...["m20-int-ground-hall", "m20-int-ground-glazing", "m20-int-stair-detail", "m20-int-lower-wide", "m20-int-lower-depth", "m20-int-lower-stair-hall", "m20-int-lower-columns", "m20-int-lower-exit"].map(interior),
  ...["m20-ground-hall", "m20-ground-glazing", "m20-stairs", "m20-lower-hall", "m20-lower-finish", "m20-lower-service", "m20-engineering", "m20-lower-stairs"].map(superseded),
  elevated("m20-facade", pair(M20, "m20-facade"), "the elevated source frame of the crops below; no page reads it"),
  elevated("m20-facade-wide", pair(M20, "m20-facade-wide"), "crop of m20-facade without the neighbouring building's lettering"),
  elevated("m20-facade-phone", pair(M20, "m20-facade-phone"), "crop of m20-facade without the neighbouring building's lettering"),
  elevated("m20-approach", pair(M20, "m20-approach"), "crop of m20-facade"),
  elevated("m20-frontage", pair(M20, "m20-frontage"), "aerial frame of the frontage"),
  elevated("m20-frontage-mobile", [`${M20}/m20-frontage-mobile.webp`], "phone crop of m20-frontage; no page reads it"),
  ...(["m20-plan-ground", "m20-plan-lower"] as const).map((id): MediaEntry => ({
    id, object: "moscova-20", kind: "plan", store: "repository", files: pair(M20, id), status: "approved", approval: D.m20Plans,
    rights: { kind: "owner-document", note: "crop of the OWNER architectural PDF — annex to the lease contract; the original PDF stays authoritative" },
    placements: ["scene", "print"], restriction: "never redrawn or called a marketing scheme; label «План помещения · Приложение к договору аренды · М 1:100»",
  })),
  ...(["ro", "en", "ru"] as const).map((l): MediaEntry => ({
    id: `moscova-20-share-${l}`, object: "moscova-20", kind: "share-card", store: "repository", files: [`${M20}/share/moscova-20-share-${l}.jpg`],
    status: "approved", approval: D.m20Share, rights: { kind: "derived", note: "scripts/moscova-20-share-card.mjs — the entrance photograph with the cover's legibility shade and the approved logo" },
    placements: ["share"], derivedFrom: "m20-entrance-processed",
  })),
  {
    id: "moscova-20-film-720p", object: "moscova-20", kind: "film", store: "repository", files: [`${M20}/film/moscova-20-film-720p.mp4`],
    status: "approved", approval: D.m20Film, rights: { kind: "owner-supplied", note: "the producer's film delivered to the OWNER; only the moov atom moved before mdat" },
    placements: ["film"], note: "the fallback of the video block while m20Promo.base is null",
  },
  { id: "m20-film-poster", object: "moscova-20", kind: "poster", store: "repository", files: pair(`${M20}/film`, "m20-film-poster"), status: "approved", approval: D.m20Film, rights: { kind: "derived", note: "a real frame of the film (9,0 s)" }, placements: ["film"], derivedFrom: "moscova-20-film-720p" },
  {
    id: "m20-promo-4k-ro-v2", object: "moscova-20", kind: "film", store: "r2", files: [m20Promo.files.ro.name], r2: promoR2("ro"),
    status: "approved", approval: D.m20PromoRo, rights: { kind: "owner-supplied", note: "the producer's master delivered to the OWNER; published byte for byte" }, placements: ["film"],
    note: "RO and EN pages (m20Promo.byLocale)",
  },
  {
    id: "m20-promo-4k-ru", object: "moscova-20", kind: "film", store: "r2", files: [m20Promo.files.ru.name], r2: promoR2("ru"),
    status: "approved", approval: D.m20PromoRu, rights: { kind: "owner-supplied", note: "the producer's master delivered to the OWNER; published byte for byte" }, placements: ["film"],
    note: "RU page (m20Promo.byLocale)",
  },
  {
    id: "m20-promo-4k-ro", object: "moscova-20", kind: "film", store: "r2", files: ["moscova-20-promo-4k-ro.mp4"],
    r2: { base: m20Promo.base, key: "moscova-20-promo-4k-ro.mp4", sha256: "7de3a10b565c7fad9d448fa5497f853f0e69b133736c2d35c4bceed756add71c", bytes: 118725801 },
    status: "retired", approval: D.m20PromoRo, rights: { kind: "owner-supplied", note: "the producer's first RO master" }, placements: [],
    note: "replaced by m20-promo-4k-ro-v2 (the media host caches immutably, so the new master took a new name); facts from ba2f4ac4. Whether the object is still in the bucket is not read offline — deleting it is an OWNER / RM decision",
  },
  { id: "m20-promo-poster-ro-v2", object: "moscova-20", kind: "poster", store: "repository", files: pair(`${M20}/film`, "m20-promo-poster-ro-v2"), status: "approved", approval: D.m20PromoRo, rights: { kind: "derived", note: "a real frame of the RO master (12,0 s)" }, placements: ["film"], derivedFrom: "m20-promo-4k-ro-v2" },
  { id: "m20-promo-poster-ru", object: "moscova-20", kind: "poster", store: "repository", files: pair(`${M20}/film`, "m20-promo-poster-ru"), status: "approved", approval: D.m20PromoRu, rights: { kind: "derived", note: "a real frame of the RU master (9,0 s)" }, placements: ["film"], derivedFrom: "m20-promo-4k-ru" },
];

/* ------------------------------------------------------------ Moscova 9 */
const m9Photos = (name: string, print: boolean): MediaEntry[] => {
  const files = (id: string) => [...pair(`${M9}/photos`, id, "-s"), ...(print ? [`${M9}/photos/${id}-print.jpg`] : [])];
  return [
    { id: `m9-${name}-neutral`, object: "moscova-9", kind: "photo", store: "repository", files: files(`m9-${name}-neutral`), status: "approved", approval: D.m9Neutral, rights: { kind: "derived", note: "neutralised copy of the OWNER photograph (docs/moscova-9/tools/signage); the original is untouched" }, placements: ["hero", "scene", "gallery", "card", "print"], derivedFrom: `m9-${name}` },
    { id: `m9-${name}`, object: "moscova-9", kind: "photo", store: "repository", files: files(`m9-${name}`), status: "retired", approval: D.m9Documentary, rights: OWNER_PHOTO, placements: [], note: "shows the current tenants' signs" },
  ];
};

const PORTFOLIO = "/assets/portfolio";
const crops = (base: string) => [`${PORTFOLIO}/${base}.webp`, `${PORTFOLIO}/${base}-card.webp`, `${PORTFOLIO}/${base}-wide.webp`, `${PORTFOLIO}/${base}-portrait.webp`];
const CAMPAIGN = "where the leasing campaign is public (m9CampaignVisible) the portfolio card reads the neutralised copy instead (OWNER «FINAL OWNER GO» §3)";
const NEUTRAL_PORTFOLIO = { kind: "derived", note: "neutralised copy of the OWNER drone photograph (docs/moscova-9/tools/signage); the original is untouched" } as const;

const moscova9: MediaEntry[] = [
  // the building frame of the portfolio record (src/lib/assets.ts media()) and of the leasing dataset's photos map; the phone crop is its own Photo
  { id: "m9-building", object: "moscova-9", kind: "photo", store: "repository", files: crops("moscova-9"), status: "approved", approval: D.m9Portfolio, rights: OWNER_PHOTO, placements: ["hero", "card"], restriction: `shows the current tenants' signs — ${CAMPAIGN}` },
  { id: "m9-building-phone", object: "moscova-9", kind: "photo", store: "repository", files: [`${PORTFOLIO}/moscova-9-mobile.webp`], status: "approved", approval: D.m9Portfolio, rights: OWNER_PHOTO, placements: ["hero", "card"], restriction: `shows the current tenants' signs — ${CAMPAIGN}`, derivedFrom: "m9-building" },
  { id: "m9-building-neutral", object: "moscova-9", kind: "photo", store: "repository", files: crops("moscova-9-neutral"), status: "approved", approval: D.m9Neutral, rights: NEUTRAL_PORTFOLIO, placements: ["hero", "card"], derivedFrom: "m9-building" },
  { id: "m9-building-neutral-phone", object: "moscova-9", kind: "photo", store: "repository", files: [`${PORTFOLIO}/moscova-9-neutral-mobile.webp`], status: "approved", approval: D.m9Neutral, rights: NEUTRAL_PORTFOLIO, placements: ["hero", "card"], derivedFrom: "m9-building-phone" },
  ...m9Photos("front", true),
  ...m9Photos("front-phone", false),
  ...m9Photos("boulevard", true),
  ...m9Photos("angle", false),
  ...["m9-3d-01-floor", "m9-3d-02-split", "m9-3d-03-a-neutral", "m9-3d-04-b-neutral", "m9-3d-05-a-medical", "m9-3d-06-a-retail", "m9-3d-07-b-retail", "m9-3d-08-b-showroom"].map((id): MediaEntry => ({
    id, object: "moscova-9", kind: "render", store: "repository", files: [`${M9}/3d/${id}.webp`, `${M9}/3d/${id}-print.jpg`], status: "approved", approval: D.m9Renders,
    rights: { kind: "derived", note: "MEGAPARC's own render from the architectural drawing (docs/moscova-9/tools/3d)" }, placements: ["scene", "gallery", "print"], restriction: CONCEPT,
  })),
  {
    id: "m9-ground-floor", object: "moscova-9", kind: "plan", store: "repository", files: [`${M9}/plans/m9-ground-floor.svg`, `${M9}/plans/m9-ground-floor-print.jpg`], status: "approved", approval: D.m9Page,
    rights: { kind: "owner-document", note: "base linework of the architectural PDF «Plan cota ±0.000. Propunere de proiect. Sc. 1:100» (project 019/20c-SA, sheet 11)" },
    placements: ["scene", "print"], restriction: "the explication (src/data/moscova-9-leasing.ts) stays the reference for every area",
  },
  {
    id: "m9-area", object: "moscova-9", kind: "map", store: "repository", files: [`${M9}/maps/m9-area.svg`, `${M9}/maps/m9-area-print.jpg`], status: "approved", approval: D.m9Page,
    rights: { kind: "osm", note: "© OpenStreetMap contributors (ODbL) — docs/moscova-9/tools/m9-map.mjs" }, placements: ["scene", "print"],
  },
];

export const mediaLibrary: MediaEntry[] = [...moscova20, ...moscova9];

export const mediaEntry = (id: string): MediaEntry | undefined => mediaLibrary.find((entry) => entry.id === id);
/** the entries a photo slot of the object may offer (the Desk's picker, stage 3) */
export const selectableMedia = (object: MediaObject): MediaEntry[] =>
  mediaLibrary.filter((entry) => entry.object === object && entry.status === "approved" && entry.placements.includes("cms"));
/** the entry a repository file belongs to */
export const mediaOfFile = (path: string): MediaEntry | undefined => mediaLibrary.find((entry) => entry.store === "repository" && entry.files.includes(path));
