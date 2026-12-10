import { mediaLibrary, type MediaEntry } from "@/data/media-library";
import { publicAsset } from "@/lib/site-data";

/**
 * COMMERCIAL DESK — THE REAL PHOTOGRAPHS OF AN OBJECT for its visual cards («Главная», «Объекты»; OWNER R2, 10.12.2026).
 * Read from the media library (src/data/media-library.ts, DAM v1) — never typed again, never a concept image:
 *   · only APPROVED photographs (kind «photo»: no render, plan, map, poster, share card or film);
 *   · never an entry with a restriction (OWNER_REJECTED_FOR_LARGE_FORMAT, the current tenants' signs …) — a card is a large frame;
 *   · never a phone crop (…-phone…) — the card crops the frame itself;
 *   · the main frame = the first photograph placed «hero»; the others = photographs placed «gallery» or «card», in the catalogue's order,
 *     never the main frame's own source or a copy made from it (the same picture twice).
 * An object the catalogue does not hold (today: everything but Moscova 20 and Moscova 9) returns null — the card keeps its own fallback.
 * Production-safe: data and paths only, no prototype code (the files are the website's own public assets).
 */

export type ObjectFrame = {
  /** the catalogue entry */
  id: string;
  /** the full frame (a large card, a hero) */
  src: string;
  /** the small derivative for a tile (the full frame when the entry has none) */
  thumb: string;
};

export type ObjectFrames = { main: ObjectFrame; more: ObjectFrame[] };

const IMAGE = /\.(webp|jpe?g|png)$/i;
const SMALL = /-(sm|s|card)\.(webp|jpe?g|png)$/i;
/** a phone crop anywhere in the id (m9-building-phone, m9-front-phone-neutral) */
const PHONE = /(^|-)phone(-|$)/;

function frameOf(entry: MediaEntry): ObjectFrame | null {
  if (entry.store !== "repository") return null;
  const images = entry.files.filter((file) => IMAGE.test(file) && !/-print\.jpe?g$/i.test(file));
  const main = images[0];
  if (!main) return null;
  const small = images.find((file) => SMALL.test(file)) ?? main;
  return { id: entry.id, src: publicAsset(main), thumb: publicAsset(small) };
}

const usable = (entry: MediaEntry) => entry.kind === "photo" && entry.status === "approved" && !entry.restriction && !PHONE.test(entry.id) && entry.store === "repository";

/**
 * The main frame of an object and up to `count` more (default 3), or null when the catalogue holds no approved photograph of it.
 * @example const frames = objectFrames("moscova-20"); // main = the processed entrance, more = context + two interiors
 */
export function objectFrames(slug: string, count = 3): ObjectFrames | null {
  const photos = mediaLibrary.filter((entry) => entry.object === slug && usable(entry));
  const mainEntry = photos.find((entry) => entry.placements.includes("hero"));
  const main = mainEntry ? frameOf(mainEntry) : null;
  if (!mainEntry || !main) return null;
  const sameFrame = (entry: MediaEntry) => entry.id === mainEntry.id || entry.derivedFrom === mainEntry.id || mainEntry.derivedFrom === entry.id;
  const more = photos
    .filter((entry) => !sameFrame(entry) && (entry.placements.includes("gallery") || entry.placements.includes("card")))
    .map(frameOf)
    .filter((frame): frame is ObjectFrame => frame !== null)
    .slice(0, Math.max(0, count));
  return { main, more };
}
