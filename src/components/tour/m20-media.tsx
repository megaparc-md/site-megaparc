import { EmbedTour } from "@/components/tour/embed-tour";
import { FilmPlayer } from "@/components/tour/film-player";
import { VirtualTour } from "@/components/tour/virtual-tour";
import type { LeasingExperience } from "@/data/leasing-experience-model";
import { m20Film, m20FilmFile, m20Tour, tourScenes, type TourLevel, type TourScene } from "@/data/moscova-20-media";
import { publicAsset, type SiteLocale } from "@/lib/site-data";

/**
 * MOSCOVA 20 — THE PROMO FILM AND THE 360° TOUR ON THE PUBLIC PAGE (OWNER «MOSCOVA 20 · FINAL MEDIA COMPOSITION», 2026-11-24; earlier
 * OWNER «PROPERTY COMMERCIAL EXPERIENCE 2026» Parts C–D and «MOSCOVA 20 MEDIA INTEGRATION»). The film block right after the first screen:
 * since OWNER «MOSCOVA 20 COMMERCIAL FILM» (2026-11-27) it plays the delivered film — one MP4 for RO / RU / EN in the site's own player
 * (poster first, the visitor presses play, never sound by itself); the «in preparation» frame of the earlier composition is gone. Tab 01
 * of «Адрес — часть бизнес-модели» carries the photographer's 360° tour (m20-immersive.tsx) — the helpers below stay for the dataset.
 */

export function M20Film({ locale }: { locale: SiteLocale; x?: LeasingExperience }) {
  // the page language picks the master (RO → RO, RU → RU, EN → RO — OWNER «MOSCOVA 20 · ORIGINAL 4K VIDEO UPGRADE», 2026-11-30)
  const file = m20FilmFile(locale);
  // no film → nothing renders: never a placeholder, never a frame that imitates a player
  if (!file) return null;
  const c = m20Film.copy;
  return (
    <section id="film" className="lg-sec lg-sec--white film-sec" aria-labelledby="film-title">
      <div className="xp-shell">
        <p className="lg-label">{c.kicker[locale]}</p>
        <h2 className="film-sec__title" id="film-title">{c.title[locale]}</h2>
        <FilmPlayer
          src={publicAsset(file.src)}
          type={file.type}
          poster={publicAsset(file.poster)}
          posterSmall={publicAsset(file.posterSmall)}
          durationSec={file.durationSec}
          title={c.title[locale]}
          copy={{
            play: c.play[locale], pause: c.pause[locale], replay: c.replay[locale], mute: c.mute[locale], unmute: c.unmute[locale],
            fullscreen: c.fullscreen[locale], exitFullscreen: c.exitFullscreen[locale], seek: c.seek[locale], of: c.of[locale],
            badge: c.duration[locale], error: c.error[locale], open: c.open[locale],
          }}
        />
        <p className="film__note">{c.conceptNote[locale]}</p>
      </div>
    </section>
  );
}

const near: Record<SiteLocale, string> = { ro: "Alături", ru: "Рядом", en: "Nearby" };

const sceneView = (scene: TourScene, locale: SiteLocale) => ({
  id: scene.id,
  no: scene.no,
  level: scene.level,
  levelLabel: m20Tour.levels[scene.level][locale],
  title: scene.title[locale],
  caption: scene.caption[locale],
  full: publicAsset(scene.files!.full),
  medium: publicAsset(scene.files!.medium),
  poster: publicAsset(scene.files!.poster),
  start: scene.start,
  links: scene.links.map((link) => ({ to: link.to, label: link.label[locale], yaw: link.yaw, pitch: link.pitch })),
  info: scene.info.map((item) => ({ key: item.key, label: item.label[locale], text: item.text[locale], yaw: item.yaw, pitch: item.pitch })),
});

/** the nine viewpoints of the tour, as text (the approved list — the count never changes without the OWNER) */
export const m20TourPoints = (locale: SiteLocale) => m20Tour.scenes.map((scene) => ({ no: scene.no, title: scene.title[locale] }));

/**
 * The running tour for tab 01: the nine delivered and approved panoramas in our own viewer, or a ready-made hosted tour. null until one of
 * them exists — tab 01 then shows the «in preparation» composition (location-motion.tsx).
 */
export function m20TourNode(locale: SiteLocale) {
  const c = m20Tour.copy;
  const list = m20TourPoints(locale);
  const scenes = tourScenes();
  if (scenes.length) {
    const levels = (Object.keys(m20Tour.levels) as TourLevel[]).map((key) => ({ key, label: m20Tour.levels[key][locale] }));
    const view = scenes.map((scene) => sceneView(scene, locale));
    return { node: <VirtualTour scenes={view} plansHref="#plans" copy={{ kicker: c.kicker[locale], start: c.start[locale], scenes: c.scenes[locale], fullscreen: c.fullscreen[locale], plans: c.plans[locale], hint: c.hint[locale], loading: c.loading[locale], noGl: c.noGl[locale], near: near[locale], prev: c.prev[locale], next: c.next[locale], levels }} />, list };
  }
  if (m20Tour.ownerApproved && m20Tour.embed) {
    return { node: <EmbedTour url={m20Tour.embed.url} title={c.kicker[locale]} open={c.start[locale]} caption={m20Tour.scenes[0].caption[locale]} />, list };
  }
  return null;
}
