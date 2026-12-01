import type { TourLayerData, TourNav } from "@/components/tour/tour-layer";
import type { Localized } from "@/lib/site-data";

/**
 * MOSCOVA 20 — THE PROMO FILM AND THE 360° TOUR (OWNER «PROPERTY COMMERCIAL EXPERIENCE 2026» Parts C–D, 2026-11-23).
 *
 * FILM — the delivered promo film (OWNER «MOSCOVA 20 COMMERCIAL FILM», 2026-11-27): one 16:9 file for the three page languages, played
 * by the site's own player (film-player.tsx) in the block after the first screen — never a demo clip, never a generated replacement,
 * never sound on its own (the visitor starts the film; muted autoplay is not used either). The furnished interiors in the film are
 * labelled as a concept visualisation by `conceptNote`.
 *
 * TOUR — exactly nine 360° scenes (OWNER list, verbatim order; the count changes only with OWNER approval). Equirectangular 2 : 1 sources,
 * self-hosted, loaded on demand (8K on large screens with a capable GPU, 4K otherwise). Navigation links join only physically connected
 * places (a stair, a doorway, the entrance, the two drone heights); everything else is reached from the scene list — never a false
 * transition. The tour renders only when all nine panoramas exist and the OWNER approved them: never an empty or simulated tour.
 * The yaw / pitch of every hotspot is set from the real panoramas when they arrive (null until then).
 */

const L = (ro: string, ru: string, en: string): Localized => ({ ro, ru, en });
const N = " ";
const base = "/assets/leasing/moscova-20";

/* ---------------------------------------------------------------- film */

/**
 * The delivered film file — ONE file for RO / RU / EN (OWNER «MOSCOVA 20 COMMERCIAL FILM», 2026-11-27). The MP4 is the operator's
 * `preview_720p.mp4` as delivered (H.264 High 3.1 · AAC 44,1 kHz stereo · 1280 × 720 · 30 fps · 45,47 s · 16,3 MB): no re-encode, no
 * colour, sound, cut or crop change; only the `moov` atom was moved before `mdat` (fast start — the player reads the index first and seeks
 * with HTTP range requests), which rewrites nothing but the chunk-offset table (record: docs/qa/2026-11-27-m20-commercial-film/, the
 * original kept there byte for byte). The posters are real frames of the film (9,0 s — the title over the boulevard).
 * TO PUBLISH THE FULL HD / 4K MASTER LATER: put the new file beside this one (fast start checked the same way), change `src`, `width`,
 * `height`, `durationSec` (and the posters if a new frame is wanted) — nothing else on the page changes.
 */
export type FilmFile = { src: string; type: "video/mp4"; width: number; height: number; durationSec: number; poster: string; posterSmall: string; sha256: string };

export const m20Film = {
  status: "DELIVERED" as "IN_PRODUCTION" | "DELIVERED",
  ownerApproved: true,
  file: {
    src: `${base}/film/moscova-20-film-720p.mp4`,
    type: "video/mp4",
    width: 1280,
    height: 720,
    durationSec: 45.47,
    poster: `${base}/film/m20-film-poster.webp`,
    posterSmall: `${base}/film/m20-film-poster-sm.webp`,
    sha256: "d5fa96b2621dca6e229c3ab4d0a55eb26b44e0c4ad8f4960d535aad54e80a7e8",
  } as FilmFile,
  copy: {
    // OWNER «MOSCOVA 20 · ORIGINAL 4K VIDEO UPGRADE» (2026-11-30): the block is the promotional video — «Рекламный ролик», never «Фильм»
    kicker: L("Video de prezentare · Moscova 20", `Рекламный ролик · Moscova${N}20`, "Promotional Video · Moscova 20"),
    // OWNER «MOSCOVA 20 MEDIA INTEGRATION» (2026-11-23): the block's title
    title: L("Următorul pas începe aici.", `Ваш следующий шаг начинается здесь.`, "Your next step starts here."),
    // the player's controls — the page language (the video's own on-screen titles are the producer's)
    play: L("Porniți videoclipul", "Смотреть ролик", "Play the video"),
    pause: L("Pauză", "Пауза", "Pause"),
    replay: L("Vizionați din nou", "Смотреть ещё раз", "Watch again"),
    mute: L("Opriți sunetul", "Выключить звук", "Mute"),
    unmute: L("Porniți sunetul", "Включить звук", "Unmute"),
    fullscreen: L("Ecran complet", "Во весь экран", "Full screen"),
    exitFullscreen: L("Ieșiți din ecranul complet", "Выйти из полноэкранного режима", "Exit full screen"),
    seek: L("Derulare", "Перемотка", "Seek"),
    of: L("{cur} din {total}", "{cur} из {total}", "{cur} of {total}"),
    duration: L("0:45 · cu sunet", `0:45 · со${N}звуком`, "0:45 · with sound"),
    error: L("Videoclipul nu s-a încărcat.", "Видео не загрузилось.", "The video did not load."),
    open: L("Deschideți fișierul video", "Открыть видеофайл", "Open the video file"),
    conceptNote: L("Interioarele amenajate din videoclip sunt vizualizări conceptuale.", `Обустроенные интерьеры в${N}ролике${N}— концептуальная визуализация.`, "The furnished interiors in the video are concept visualisations."),
  },
};

/**
 * THE ORIGINAL 4K PROMOTIONAL VIDEOS — OWNER «MOSCOVA 20 · ORIGINAL 4K VIDEO UPGRADE» (2026-11-30). Two delivered masters, published byte for
 * byte (no re-encode, no remux: both already carry the `moov` atom before `mdat`): «Moscova 20  v3.9 4K RO.mp4» → RO and EN pages,
 * «Moscova 20  v3.9 4K.mp4» → the RU page. H.264 Main 5.1 · 3840 × 2160 · 29,97 fps · ≈ 20,5 Mbit/s · AAC-LC stereo 48 kHz ≈ 317 kbit/s ·
 * 45,57 s · 118,7 MB each. A file of that size exceeds GitHub's 100 MiB limit, so the masters live on the corporate media host (Cloudflare
 * R2) — `base` is that host's address; while it is null the page keeps the 720p film above (nothing else changes). The page language
 * picks the file (never the browser language or the location); one file is attached only at the visitor's press (film-player.tsx). The
 * posters are real frames of each master (9,0 s — the title over the boulevard), the same 1280 × 720 / 640 × 360 sizes as before.
 * UPDATED RO MASTER — OWNER «MOSCOVA 20 · UPDATED 4K RO PROMOTIONAL VIDEO» (2026-12-01): «Moscova 20  4K RO.mp4» replaces the RO master on
 * the RO and EN pages (its on-screen titles are Romanian: «MOSCOVA 20», «625 m²», «2 NIVELURI»); the same format, fast start, 48,45 s,
 * 127,0 MB, published byte for byte under a NEW name (the media host caches immutably); its poster is its own 12,0 s frame (the title over
 * the boulevard). The RU master is unchanged.
 */
export type PromoLang = "ro" | "ru";
export const m20Promo = {
  // the corporate media host (Cloudflare R2 bucket «megaparc-media» behind the media Worker on workers.dev; OWNER «R2 АКТИВИРОВАН — OWNER GO»,
  // 2026-11-30 — DNS unchanged; a later media.megaparc.md is a change of this line only)
  base: "https://megaparc-media.megaparc-assistant-server.workers.dev/moscova-20" as string | null,
  files: {
    ro: { name: "moscova-20-promo-4k-ro-v2.mp4", sha256: "ba4ee2ba77a6e637df6e71ab52f83e12385c85f21233ee753486d66a571f3862", bytes: 126992521, durationSec: 48.45, poster: `${base}/film/m20-promo-poster-ro-v2.webp`, posterSmall: `${base}/film/m20-promo-poster-ro-v2-sm.webp` },
    ru: { name: "moscova-20-promo-4k-ru.mp4", sha256: "b04ac71a511f66f34e392cfd3fd01bea2f6eae54345f89f05f638c11aa9d835c", bytes: 118716773, durationSec: 45.57, poster: `${base}/film/m20-promo-poster-ru.webp`, posterSmall: `${base}/film/m20-promo-poster-ru-sm.webp` },
  } satisfies Record<PromoLang, { name: string; sha256: string; bytes: number; durationSec: number; poster: string; posterSmall: string }>,
  /** the page language → the master: RO → RO, RU → RU, EN → RO */
  byLocale: { ro: "ro", ru: "ru", en: "ro" } as Record<"ro" | "ru" | "en", PromoLang>,
};

/** the film to play on a page of the given language, or null — nothing renders then (never a placeholder) */
export const m20FilmFile = (locale: "ro" | "ru" | "en"): FilmFile | null => {
  if (!m20Film.ownerApproved || m20Film.status !== "DELIVERED") return null;
  if (!m20Promo.base) return m20Film.file;
  const f = m20Promo.files[m20Promo.byLocale[locale]];
  return { src: `${m20Promo.base.replace(/\/$/, "")}/${f.name}`, type: "video/mp4", width: 3840, height: 2160, durationSec: f.durationSec, poster: f.poster, posterSmall: f.posterSmall, sha256: f.sha256 };
};

/* ---------------------------------------------------------------- tour */

export type TourLevel = "aerial" | "ground" | "lower" | "outside";
export type TourLink = { to: string; label: Localized; /** where the arrow sits in the panorama — set from the real file */ yaw: number | null; pitch: number | null };
export type TourInfo = { key: string; label: Localized; text: Localized; yaw: number | null; pitch: number | null };
export type TourScene = {
  id: string;
  no: string;
  level: TourLevel;
  title: Localized;
  caption: Localized;
  /** the 8K (8192 × 4096) and 4K (4096 × 2048) equirectangular files and a flat poster frame (scene 01 opens the tour) — null until delivered */
  files: { full: string; medium: string; poster: string } | null;
  /** the view on arrival (degrees) */
  start: { yaw: number; pitch: number; fov: number };
  links: TourLink[];
  info: TourInfo[];
};

const file = (id: string) => ({ full: `${base}/tour/${id}-8k.jpg`, medium: `${base}/tour/${id}-4k.jpg`, poster: `${base}/tour/${id}-poster.jpg` });
const at = (to: string, label: Localized): TourLink => ({ to, label, yaw: null, pitch: null });

export const m20Tour = {
  ownerApproved: false,
  /** a ready-made hosted tour from the photographer (instead of the nine files for our own viewer) — iframe, loaded on the visitor's click */
  embed: null as { url: string; provider: string } | null,
  /** filled with `file(id)` for each scene once the panoramas are delivered and checked (docs/…/PHOTOGRAPHER_BRIEF_360.md) */
  delivered: [] as string[],
  levels: {
    aerial: L("Din aer", "С высоты", "From above"),
    ground: L("Parter", "Первый этаж", "Ground floor"),
    lower: L("Nivel inferior", "Нижний уровень", "Lower ground floor"),
    outside: L("Acces", "Подъезд", "Access"),
  } satisfies Record<TourLevel, Localized>,
  scenes: [
    { id: "m20-360-01", no: "01", level: "aerial", title: L("Cartierul de sus", "Район с высоты", "The district from above"), caption: L("Dronă, deasupra blocului de nouă etaje: bulevardul Moscova, strada Matei Basarab și cartierul.", `Дрон выше девятиэтажного дома: бульвар Москова, улица Матей Басараб и${N}район.`, "Drone above the nine-storey block: Moscova Boulevard, Matei Basarab Street and the district."), files: null, start: { yaw: 0, pitch: -20, fov: 80 }, links: [at("m20-360-02", L("Mai aproape", "Ближе", "Closer"))], info: [] },
    { id: "m20-360-02", no: "02", level: "aerial", title: L("Spațiul și intrarea", `Помещение и${N}вход`, "The premises and the entrance"), caption: L("Dronă, plan apropiat: spațiul, intrarea pentru clienți și drumul dinspre bulevard.", `Дрон, близкий план: помещение, вход для${N}покупателей и${N}путь с${N}бульвара.`, "Drone, close view: the premises, the customer entrance and the way from the boulevard."), files: null, start: { yaw: 0, pitch: -25, fov: 80 }, links: [at("m20-360-01", L("Cartierul", "Район", "The district")), at("m20-360-03", L("Intrați", "Войти", "Go inside"))], info: [] },
    { id: "m20-360-03", no: "03", level: "ground", title: L("Sala de la parter", "Торговый зал 1‑го этажа", "The ground-floor hall"), caption: L("Parterul: sala comercială cu vitrine spre bulevard.", `Первый этаж: торговый зал с${N}витринами на${N}бульвар.`, "Ground floor: the sales hall with shopfronts on the boulevard."), files: null, start: { yaw: 0, pitch: 0, fov: 85 }, links: [at("m20-360-02", L("Afară", "На улицу", "Outside")), at("m20-360-04", L("Scara spre nivelul inferior", `Лестница на${N}нижний уровень`, "Stairs to the lower ground floor")), at("m20-360-08", L("Depozitul de la parter", "Склад 1‑го этажа", "Ground-floor store room"))], info: [] },
    { id: "m20-360-04", no: "04", level: "ground", title: L("Scara spre nivelul inferior", `Лестница на${N}нижний уровень`, "Stairs to the lower ground floor"), caption: L("Coborârea de la parter la nivelul inferior.", `Спуск с${N}1‑го этажа на${N}нижний уровень.`, "The way down from the ground floor to the lower ground floor."), files: null, start: { yaw: 0, pitch: -10, fov: 85 }, links: [at("m20-360-03", L("Sala de la parter", "Торговый зал", "The ground-floor hall")), at("m20-360-05", L("Nivel inferior", "Нижний уровень", "Lower ground floor"))], info: [] },
    { id: "m20-360-05", no: "05", level: "lower", title: L("Nivelul inferior · partea 1", "Нижний уровень · сторона 1", "Lower ground floor · side 1"), caption: L("Nivelul inferior, prima parte a sălii.", `Нижний уровень, первая сторона зала.`, "The lower ground floor, the first side of the hall."), files: null, start: { yaw: 0, pitch: 0, fov: 85 }, links: [at("m20-360-04", L("Scara", "Лестница", "Stairs")), at("m20-360-06", L("Partea 2", "Сторона 2", "Side 2")), at("m20-360-07", L("Spațiul gospodăresc", "Хозяйственное помещение", "Utility room"))], info: [] },
    { id: "m20-360-06", no: "06", level: "lower", title: L("Nivelul inferior · partea 2", "Нижний уровень · сторона 2", "Lower ground floor · side 2"), caption: L("Nivelul inferior, a doua parte a sălii.", `Нижний уровень, вторая сторона зала.`, "The lower ground floor, the second side of the hall."), files: null, start: { yaw: 180, pitch: 0, fov: 85 }, links: [at("m20-360-05", L("Partea 1", "Сторона 1", "Side 1"))], info: [] },
    { id: "m20-360-07", no: "07", level: "lower", title: L("Spațiul gospodăresc", "Хозяйственное помещение", "Utility room"), caption: L("Spațiul gospodăresc și de depozitare.", `Хозяйственное помещение и${N}хранение.`, "The utility and storage room."), files: null, start: { yaw: 0, pitch: 0, fov: 85 }, links: [at("m20-360-05", L("Nivelul inferior", "Нижний уровень", "Lower ground floor"))], info: [] },
    { id: "m20-360-08", no: "08", level: "ground", title: L("Depozitul de la parter", "Склад 1‑го этажа", "Ground-floor store room"), caption: L("Încăperea de depozitare de la parter.", `Складское помещение на${N}1‑м этаже.`, "The store room on the ground floor."), files: null, start: { yaw: 0, pitch: 0, fov: 85 }, links: [at("m20-360-03", L("Sala de la parter", "Торговый зал", "The ground-floor hall"))], info: [] },
    // the access side: its physical connection to the premises (which door, which level) is confirmed on site before a link is added
    { id: "m20-360-09", no: "09", level: "outside", title: L("Rampa și accesul auto", `Рампа и${N}подъезд`, "The ramp and vehicle access"), caption: L("Partea de acces: rampa, apropierea auto și descărcarea.", `Сторона доступа: рампа, подъезд автомобиля и${N}разгрузка.`, "The access side: the ramp, the vehicle approach and unloading."), files: null, start: { yaw: 0, pitch: -5, fov: 85 }, links: [], info: [] },
  ] as TourScene[],
  copy: {
    kicker: L("Tur virtual 360°", "Виртуальный тур 360°", "360° virtual tour"),
    title: L("Intrați în Moscova 20.", `Зайдите в${N}Moscova${N}20.`, "Step inside Moscova 20."),
    start: L("Porniți turul 360°", "Начать тур 360°", "Start the 360° tour"),
    prev: L("Înapoi", "Назад", "Back"),
    next: L("Mai departe", "Далее", "Next"),
    close: L("Înapoi la pagină", `Вернуться на${N}страницу`, "Back to the page"),
    scenes: L("Scenele turului", "Сцены тура", "Tour scenes"),
    fullscreen: L("Ecran complet", "Во весь экран", "Full screen"),
    plans: L("Planurile spațiului", "Планы помещения", "Space plans"),
    hint: L("Trageți pentru a privi în jur · rotița sau două degete — zoom", `Перетащите, чтобы осмотреться · колесо или два пальца${N}— масштаб`, "Drag to look around · wheel or two fingers to zoom"),
    loading: L("Se încarcă panorama…", "Загружается панорама…", "Loading the panorama…"),
    noGl: L("Browserul nu poate afișa panorama 360°. Vedeți fotografiile și planurile.", `Браузер не${N}может показать панораму 360°. Смотрите фотографии и${N}планы.`, "This browser cannot show the 360° panorama. See the photographs and plans."),
    // OWNER «MOSCOVA 20 · FINAL MEDIA COMPOSITION» (2026-11-24): the composition of tab 01 until the panoramas are delivered — the clean
    // aerial frame with the 360° mark and this line; the nine points listed as text (no button, no demo panorama)
    preparing: L("Turul virtual este în pregătire", `Виртуальный тур готовится`, "The virtual tour is in preparation"),
    pointsTitle: L("Nouă puncte de vizionare", `Девять точек осмотра`, "Nine viewpoints"),
    pointsText: L("De la vederea de sus a cartierului — la clădire, intrare, ambele niveluri, depozitare și rampa de descărcare.", `От вида на${N}район с${N}высоты${N}— к${N}зданию, входу, обоим уровням, складским зонам и${N}разгрузочной рампе.`, "From the district seen from above — to the building, the entrance, both levels, the storage and the unloading ramp."),
  },
};

/** the tour renders only complete and approved — never an empty or simulated tour (local QA may set NEXT_PUBLIC_TOUR_FIXTURE, never a published build) */
export const tourScenes = (): TourScene[] => {
  if (process.env.NEXT_PUBLIC_TOUR_FIXTURE === "1") return m20Tour.scenes.map((scene) => ({ ...scene, files: { full: `${base}/tour-fixture/${scene.id}.jpg`, medium: `${base}/tour-fixture/${scene.id}.jpg`, poster: `${base}/tour-fixture/${scene.id}-thumb.jpg` }, links: scene.links.map((link, i) => ({ ...link, yaw: 30 + i * 70, pitch: -8 })) }));
  const ready = m20Tour.ownerApproved && m20Tour.scenes.length === 9 && m20Tour.scenes.every((scene) => m20Tour.delivered.includes(scene.id));
  return ready ? m20Tour.scenes.map((scene) => ({ ...scene, files: file(scene.id) })) : [];
};

/* ---------------------------------------------------------------- the delivered tour (OWNER «MOSCOVA 20 IMMERSIVE EXPERIENCE R1», 2026-11-26) */

/**
 * THE PHOTOGRAPHER'S INTERACTIVE TOUR — delivered as a self-contained static package (Pannellum 2.5.6, nine cube-map scenes, two quality
 * sets: 4096² for desktops, 3072² for touch devices, RO / RU / EN inside) and served from this site's own origin as an immutable vendor
 * module: `public/Moscova20_3D_tour_site/` — one copy for the three languages, never re-encoded, cropped, recoloured or renamed
 * (its SHA-256 manifest lives in docs/qa/2026-11-26-m20-immersive-tour-r1/). The page embeds it only on the visitor's action (click-to-load:
 * no panorama request before), synchronises the tour's language with the page through the package's own public `setLang` (same origin —
 * the vendor files stay untouched) and reads the current scene from the package's title element. The nine scenes below mirror the package's
 * NAMES / ORDER tables; the two scenes of the lower level carry the site's term — «Нижний уровень» / «Nivel inferior» / «Lower ground floor»
 * (OWNER «MOSCOVA 20 PREMIUM TERMINOLOGY», 2026-11-26) — and the same words are handed to the running tour (m20TourVendor.layer).
 */
export type VendorSceneLevel = "outside" | "ground" | "lower" | "yard";
export type VendorScene = { id: string; level: VendorSceneLevel; title: Localized };

export const m20TourVendor = {
  /** the package is delivered and the OWNER mandated its integration (2026-11-26); false hides every entry point again */
  delivered: true,
  /** the package's folder under the public root — its index.html is served for the folder (the operator's `/index.html` form works too);
   *  the GitHub Pages base path is added at render time */
  path: "/Moscova20_3D_tour_site/",
  /** the scene the page opens the tour on — «Вид на район», the second scene of the package (OWNER «DEFAULT 360° SCENE», 2026-11-26), through
   *  the package's own `#NN` address; the package on its own page without a scene in the address keeps its own first scene */
  startScene: "05",
  /** the package's own scene order (its thumbnail strip) */
  order: ["04", "05", "06", "01", "02", "03", "08", "09", "07"],
  /**
   * the nine scenes in the package's own order, each with the package's own name (its NAMES table — the words the tour itself shows in its
   * title and strip; the two scenes of the lower level carry the site's term, see `layer`) and the group it stands in on the page (OWNER «PREMIUM 360° NAVIGATION R3»,
   * 2026-11-26: outside · ground floor · lower ground · courtyard — the package ends its order with the courtyard, after the lower level)
   */
  scenes: [
    { id: "04", level: "outside", title: L("Vedere de sus", "Вид сверху", "Aerial view") },
    { id: "05", level: "outside", title: L("Cartierul", `Вид на${N}район`, "Neighbourhood") },
    { id: "06", level: "outside", title: L("Strada, intrarea", "Улица, вход", "Street, entrance") },
    { id: "01", level: "ground", title: L("Sala, vedere 1", "Зал, вид 1", "Hall, view 1") },
    { id: "02", level: "ground", title: L("Sala, vedere 2", "Зал, вид 2", "Hall, view 2") },
    { id: "03", level: "ground", title: L("Coridor tehnic", "Техкоридор", "Service corridor") },
    { id: "08", level: "lower", title: L("Nivel inferior, vedere 1", "Нижний уровень, вид 1", "Lower ground floor, view 1") },
    { id: "09", level: "lower", title: L("Nivel inferior, vedere 2", "Нижний уровень, вид 2", "Lower ground floor, view 2") },
    { id: "07", level: "yard", title: L("Curtea", "Двор", "Courtyard") },
  ] as VendorScene[],
  levels: {
    outside: L("Exterior", "Снаружи", "Outside"),
    ground: L("Parter", "Первый этаж", "Ground floor"),
    lower: L("Nivel inferior", "Нижний уровень", "Lower ground floor"),
    yard: L("Curtea", "Двор", "Courtyard"),
  } satisfies Record<VendorSceneLevel, Localized>,
  /**
   * MEGAPARC 360° SIGNATURE — the data of the layer over the running package (src/components/tour/tour-layer.ts; OWNER «SIGNATURE EXPERIENCE
   * R4» + «PREMIUM TERMINOLOGY», 2026-11-26). The names of the two scenes of the lower level come from `scenes` above.
   */
  layer: {
    /** the short names of those scenes and the keys of the package's UI table that name the lower level */
    short: {
      "08": L("Nivel inferior · vedere 1", "Нижний уровень · вид 1", "Lower ground floor · view 1"),
      "09": L("Nivel inferior · vedere 2", "Нижний уровень · вид 2", "Lower ground floor · view 2"),
    },
    ui: {
      // OWNER «MOSCOVA 20 MOBILE EXPERIENCE R5» §2 (2026-11-30): the package's information point of the service corridor says «Санузлы»
      // (RO «Grupuri sanitare», EN «Restrooms» — the package's own English word) — never «туалеты»; the two lines of the point are kept
      ro: { f0: "Nivel inferior", base: "Nivel inferior", down: "Spre nivelul inferior", wc: "Spațiu tehnic\nși grupuri sanitare" },
      ru: { f1: "Первый этаж", f0: "Нижний уровень", base: "Нижний уровень", down: "Спуск на нижний уровень", wc: "Техпомещение\nи санузлы" },
      en: { f0: "Lower ground floor", base: "Lower ground floor", down: "To the lower ground floor", wc: "Utility room\n& restrooms" },
    },
    /**
     * the sixteen navigation points of the package (its DEF_SPOTS, found by scene and target — their coordinates and targets are the
     * operator's and are not repeated here): what each one really does and the name of the place it leads to
     */
    nav: [
      { s: "04", to: "06", kind: "approach", label: L("Spre intrare", `Ко${N}входу`, "To the entrance") },
      { s: "04", to: "05", kind: "view", label: L("Cartierul", `Вид на${N}район`, "Neighbourhood") },
      { s: "05", to: "04", kind: "view", label: L("Vedere spre Moscova 20", `Вид на${N}Moscova${N}20`, "View of Moscova 20") },
      { s: "06", to: "01", kind: "enter", label: L("Intrați în spațiu", `Войти в${N}помещение`, "Enter the premises") },
      { s: "06", to: "04", kind: "view", label: L("Vedere de sus", "Вид сверху", "Aerial view") },
      { s: "01", to: "06", kind: "exit", label: L("Înapoi în stradă", `Вернуться на${N}улицу`, "Back to the street") },
      { s: "01", to: "02", kind: "next", label: L("Sala · vedere 2", "Зал · вид 2", "Hall · view 2") },
      { s: "01", to: "08", kind: "down", label: L("Nivel inferior", "Нижний уровень", "Lower ground floor") },
      { s: "02", to: "01", kind: "next", label: L("Sala · vedere 1", "Зал · вид 1", "Hall · view 1") },
      { s: "02", to: "03", kind: "next", label: L("Coridor tehnic", "Техкоридор", "Service corridor") },
      { s: "03", to: "07", kind: "yard", label: L("Spre curte", `Во${N}двор`, "To the courtyard") },
      { s: "03", to: "02", kind: "next", label: L("Sala · vedere 2", "Зал · вид 2", "Hall · view 2") },
      { s: "07", to: "03", kind: "enter", label: L("Intrați în spațiu", `Войти в${N}помещение`, "Enter the premises") },
      { s: "08", to: "01", kind: "up", label: L("Parter", "Первый этаж", "Ground floor") },
      { s: "08", to: "09", kind: "next", label: L("Nivel inferior · vedere 2", "Нижний уровень · вид 2", "Lower ground floor · view 2") },
      { s: "09", to: "08", kind: "next", label: L("Nivel inferior · vedere 1", "Нижний уровень · вид 1", "Lower ground floor · view 1") },
    ],
    /**
     * the label of the property on the two outdoor scenes: where the premises stand on each panorama (read on the panoramas with the
     * viewer's own mouseEventToCoords and checked against the scene — scene 04: the front edge of the roof of the premises; scene 05: the
     * same roof seen from above, the row of air-conditioning units beside it), and its three lines
     */
    object: {
      scenes: [{ s: "04", yaw: -148.35, pitch: -22.53 }, { s: "05", yaw: 55.3, pitch: -69.96 }],
      brand: "MEGAPARC",
      name: "Moscova 20",
      line: L("Spațiu comercial de închiriat", `Коммерческое помещение в${N}аренду`, "Commercial space for lease"),
    },
  },
  /** the tour on a page of its own, with the same layer (the link «open on its own page» and the shared link) */
  page: "/leasing/moscova-20/tour",
  /** the package's own thumbnail of a scene (480 × 270, served from the vendor folder — never a copy, never recompressed) */
  thumb: { dir: "thumbs/", ext: ".jpg", width: 480, height: 270 },
  /** the cover of the section: the clean aerial frame of the dataset (the tour opens on the aerial scene) */
  cover: { photo: "context", position: "50% 45%" },
  copy: {
    kicker: L("Tur virtual 360°", "Виртуальный тур 360°", "360° virtual tour"),
    // OWNER copy (verbatim, 2026-11-26)
    title: L("Explorați spațiul înainte de vizită", `Оцените пространство до${N}первого визита`, "Explore the space before your first visit"),
    lead: L(
      "Descoperiți Moscova 20 printr-un tur virtual interactiv de 360°. Explorați ambele niveluri și analizați spațiul pentru viitorul dumneavoastră concept de afaceri.",
      `Познакомьтесь с${N}Moscova${N}20 в${N}интерактивном виртуальном туре 360°. Исследуйте оба уровня и${N}оцените возможности помещения для${N}вашего бизнеса.`,
      "Discover Moscova 20 through an interactive 360° virtual tour. Explore both levels and evaluate the space for your future business concept.",
    ),
    start: L("Începeți turul virtual", "Начать виртуальный тур", "Start virtual tour"),
    fullscreen: L("Deschideți în ecran complet", `Открыть на${N}весь экран`, "Open full screen"),
    exitFullscreen: L("Ieșiți din ecranul complet", "Выйти из полноэкранного режима", "Exit full screen"),
    after: L("Solicitați o vizionare", "Запросить просмотр", "Request a viewing"),
    // the facts of the package — nine scenes, the two levels of the premises, the street and the courtyard
    facts: [L("9 scene 360°", "9 сцен 360°", "9 scenes in 360°"), L("Două niveluri", "Два уровня", "Two levels"), L("Exterior și interior", "Снаружи и внутри", "Outside and inside")],
    loading: L("Se încarcă turul virtual…", "Загружается виртуальный тур…", "Loading the virtual tour…"),
    openPage: L("Deschideți turul într-o pagină separată", "Открыть тур отдельной страницей", "Open the tour on its own page"),
    scenes: L("Scenele turului", "Сцены тура", "Tour scenes"),
    scenesHint: L("Alegeți o scenă — turul se deschide acolo.", `Выберите сцену${N}— тур откроется на${N}ней.`, "Choose a scene — the tour opens there."),
    share: L("Distribuiți turul", "Поделиться туром", "Share the tour"),
    shareText: L("Moscova 20 · tur virtual 360° · MEGAPARC", "Moscova 20 · виртуальный тур 360° · MEGAPARC", "Moscova 20 · 360° virtual tour · MEGAPARC"),
    copy: L("Copiați linkul", "Скопировать ссылку", "Copy link"),
    copied: L("Linkul a fost copiat", "Ссылка скопирована", "Link copied"),
    email: L("E‑mail", "E‑mail", "E‑mail"),
    next: L("Următorul pas", "Следующий шаг", "Next step"),
    offer: L("Solicitați o ofertă comercială", "Запросить коммерческое предложение", "Request a commercial proposal"),
    plans: L("Studiați planul spațiului", "Изучить планировку", "Explore the floor plan"),
    terms: L("Condiții comerciale", "Коммерческие условия", "Commercial terms"),
    contact: L("Contactați MEGAPARC", `Связаться с${N}MEGAPARC`, "Contact MEGAPARC"),
    // the address under the tour (OWNER «PREMIUM 360° NAVIGATION R3», 2026-11-26): the two verified Google Maps links of the property record
    addressLabel: L("Amplasarea proprietății", "Расположение объекта", "Property location"),
    address: L("bd. Moscova 20, Chișinău · Rîșcani", `бул.${N}Москова,${N}20 · Кишинэу · Рышкань`, "20 Moscova Blvd, Chișinău · Rîșcani"),
    route: L("Planificați traseul", "Построить маршрут", "Get directions"),
    routeText: L("Cum ajungeți la proprietate", `Как добраться до${N}объекта`, "How to reach the property"),
    maps: L("Google Maps", "Google Maps", "Google Maps"),
    mapsText: L("Deschideți locația", "Открыть расположение", "Open the location"),
    // the compact entry of the first screen
    heroLink: L("Tur virtual 360°", "Виртуальный тур 360°", "360° virtual tour"),
    region: L("Tur virtual 360° · Moscova 20", "Виртуальный тур 360° · Moscova 20", "360° virtual tour · Moscova 20"),
    frame: L("Turul virtual Moscova 20", "Виртуальный тур Moscova 20", "The Moscova 20 virtual tour"),
    // the tour on its own page: the name of the page and its description for search and link cards
    pageTitle: L("Moscova 20 — tur virtual 360° · MEGAPARC", `Moscova${N}20 — виртуальный тур 360° · MEGAPARC`, "Moscova 20 — 360° virtual tour · MEGAPARC"),
    pageDescription: L(
      "Turul virtual 360° al spațiului comercial Moscova 20 din Chișinău: nouă scene — cartierul de sus, strada și intrarea, parterul, nivelul inferior și curtea.",
      `Виртуальный тур 360° по${N}коммерческому помещению Moscova${N}20 в${N}Кишинэу: девять сцен — район с${N}высоты, улица и${N}вход, первый этаж, нижний уровень и${N}двор.`,
      "The 360° virtual tour of the Moscova 20 commercial space in Chișinău: nine scenes — the district from above, the street and the entrance, the ground floor, the lower ground floor and the courtyard.",
    ),
    sceneOf: L("Scena {n} din 9", "Сцена {n} из 9", "Scene {n} of 9"),
  },
};

/**
 * the delivered tour, or null while nothing may be shown (the «in preparation» composition stays). While it is delivered, the explorer of
 * «Адрес — часть бизнес-модели» has no card «Адрес / Как виден объект» (OWNER «MOSCOVA 20 R2», 2026-11-26): the visit above shows the
 * address, so the explorer opens on «Окружение» and its cards are numbered 01–04 — see location-motion.tsx.
 */
export const m20TourLive = () => (m20TourVendor.delivered ? m20TourVendor : null);
/** the data of MEGAPARC 360° Signature for the running tour — null while the package is not delivered */
export const m20TourLayer = (): TourLayerData | null => {
  const live = m20TourLive();
  if (!live) return null;
  return {
    names: Object.fromEntries(live.scenes.filter((scene) => scene.level === "lower").map((scene) => [scene.id, scene.title])),
    short: live.layer.short,
    ui: live.layer.ui,
    nav: live.layer.nav as TourNav[],
    object: live.layer.object,
  };
};

/* ---------------------------------------------------------------- concept frames (OWNER CLARIFICATION «Video & Virtual Tour Integration», 2026-11-23) */

/**
 * «Какой бизнес вы рассматриваете?» — the photographs with the red translucent zones are replaced by frames of the three concept interiors
 * of the finished promo film: the producer's own store («Фирменный магазин производителя»), the showroom and the client office («Офис ·
 * клиентский центр»). Each frame is labelled as a concept visualisation; the format analytics stay unchanged; the two other formats (retail,
 * client service) keep their current visual. Until the frames arrive (and the OWNER approves them) the current working version stays.
 */
export type ConceptKey = "producer" | "showroom" | "office";
export type ConceptFrame = { src: string; small: string; width: number; height: number; alt: Localized };
export const m20ConceptFrames = {
  ownerApproved: false,
  frames: { producer: null, showroom: null, office: null } as Record<ConceptKey, ConceptFrame | null>,
  label: L("Vizualizare conceptuală · cadru din videoclipul de prezentare", "Концептуальная визуализация · кадр из рекламного ролика", "Concept visualisation · a frame from the promotional video"),
};
export const conceptFrameFor = (project: string, format: string): ConceptFrame | null =>
  project === "moscova-20" && m20ConceptFrames.ownerApproved && format in m20ConceptFrames.frames ? m20ConceptFrames.frames[format as ConceptKey] : null;
/** the format whose visual is a concept interior (whether or not its frame has arrived) */
export const conceptSlotFor = (project: string, format: string): ConceptKey | null =>
  project === "moscova-20" && format in m20ConceptFrames.frames ? (format as ConceptKey) : null;

