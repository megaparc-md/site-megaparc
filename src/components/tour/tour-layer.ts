/**
 * MEGAPARC 360° SIGNATURE — THE LAYER OVER THE OPERATOR'S PACKAGE (OWNER «MEGAPARC 360° SIGNATURE EXPERIENCE R4» + «MOSCOVA 20 PREMIUM
 * TERMINOLOGY», 2026-11-26). The package under public/Moscova20_3D_tour_site/ stays the operator's immutable original — no file of it is
 * edited, its panoramas are never touched. Wherever the site opens the package in a frame of its own (the property page, its full screen,
 * the tour's own page /leasing/moscova-20/tour/), this layer is applied at run time to the running document only:
 *
 * 1 · STYLE — one <style> element appended to the frame's <head>. The package's navigation points (`.hs-go`) become the MEGAPARC mark: a
 *     translucent graphite disc, a white sign, a fine light line, a soft shadow that holds on light and dark panoramas, a quiet pulse of
 *     the outer ring, a gentle growth and a fine Red ring on hover and focus, the name of the place the point leads to (on hover and
 *     focus; always under a finger). Its information points (`.hs-tag`, `.hs-txt`) get the same graphite plates, without a disc or a
 *     sign, so a note never looks like a way.
 * 2 · SIGNS BY PURPOSE — every navigation point of the package is named and classified by what it really does (`TourNav`): approach ·
 *     view from above · the next zone · enter the premises · back to the street · another floor (down / up) · the courtyard. The name is
 *     written into the package's own UI table (a key of its own per point), so the package shows it by itself in RO / RU / EN; the kind
 *     is set on the point's element (`data-mp`) and chooses the sign. The points themselves — their number, their coordinates, their
 *     targets, the views of the scenes — are the operator's and stay as they are.
 * 3 · THE PROPERTY LABEL — on the two outdoor scenes an information point of the package's own kind at the premises (coordinates read on
 *     the panoramas and checked against the scene: the roof with the row of air-conditioning units beside the entrance stairs): a white
 *     point with a Red ring, a fine leader and a graphite plate «MEGAPARC · Moscova 20 · the premises for lease». It is a point of the
 *     panorama — it moves with rotation and zoom; nothing is drawn on the photographs.
 * 4 · WORDS — the site's terms for the lower level are written into the package's tables (NAMES, SHORT, UI).
 * 5 · KEYBOARD — each navigation point is a focusable button (its name as the label; Enter / Space = its click).
 *
 * The package keeps its tables and its viewer in script-scoped bindings, so the data is written by a small function evaluated in the
 * package's own realm. Everything is feature-detected and wrapped: a changed package simply keeps its own look and words.
 */

export type TourWords = Record<string, string>;
/** what a navigation point does — it chooses the sign */
export type TourNavKind = "approach" | "view" | "next" | "enter" | "exit" | "down" | "up" | "yard";
/** a navigation point of the package, found by its scene and its target */
export type TourNav = { s: string; to: string; kind: TourNavKind; label: TourWords };
export type TourLayerData = {
  /** scene id → its name in the three languages (the package's NAMES table) */
  names: Record<string, TourWords>;
  /** scene id → its short name (the package's SHORT table) */
  short: Record<string, TourWords>;
  /** language → keys of the package's UI table */
  ui: Record<string, TourWords>;
  nav: TourNav[];
  /** the label of the property: where it stands on each outdoor scene, and its three lines */
  object: { scenes: { s: string; yaw: number; pitch: number }[]; brand: string; name: string; line: TourWords };
};

const sign = (path: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`)}")`;
/** one family of signs: 24 px box, stroke 2, round joins */
const SIGNS: Record<TourNavKind, string> = {
  // straight on, towards the place
  approach: sign('<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>'),
  // another viewpoint from above
  view: sign('<path d="M6.5 12 12 6.5 17.5 12M6.5 18 12 12.5 17.5 18"/>'),
  // the next zone on the same level
  next: sign('<path d="M6 18.5V13a4 4 0 0 1 4-4h8M14.5 5.5 18 9l-3.5 3.5"/>'),
  // into the premises
  enter: sign('<path d="M13.5 4H18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4.5M4 12h10M10.5 8.5 14 12l-3.5 3.5"/>'),
  // out to the street
  exit: sign('<path d="M10.5 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4.5M10 12h10M16.5 8.5 20 12l-3.5 3.5"/>'),
  // a floor down
  down: sign('<path d="M4 7h4v4h4v4h4v4h4M18 4v6M15.5 7.5 18 10l2.5-2.5"/>'),
  // a floor up
  up: sign('<path d="M4 19h4v-4h4v-4h4V7h4M6 11V5M3.5 7.5 6 5l2.5 2.5"/>'),
  // out into the courtyard
  yard: sign('<path d="M4.5 11v8.5h15V11M12 4v9.5M8.5 10 12 13.5 15.5 10"/>'),
};

export const TOUR_LAYER_ID = "megaparc-tour-layer";
export const TOUR_LAYER_CSS = `
/* MEGAPARC 360° Signature — a run-time layer of www.megaparc.md; the operator's files are not modified */
/* navigation points */
.hs-go .c{left:-23px;top:-23px;width:46px;height:46px;border:1px solid rgba(255,255,255,.82);background:rgba(34,34,34,.64) ${SIGNS.approach} center/22px no-repeat;backdrop-filter:blur(8px) saturate(1.1);-webkit-backdrop-filter:blur(8px) saturate(1.1);box-shadow:0 0 0 1px rgba(34,34,34,.3),0 12px 26px -9px rgba(0,0,0,.72),0 2px 6px rgba(0,0,0,.28);transition:transform .35s cubic-bezier(.22,1,.36,1),background-color .3s ease,border-color .3s ease,box-shadow .3s ease}
${(Object.keys(SIGNS) as TourNavKind[]).map((kind) => `.hs-go[data-mp="${kind}"] .c{background-image:${SIGNS[kind]}}`).join("\n")}
.hs-go .c::after{inset:-7px;border:1px solid rgba(255,255,255,.6);animation:megaparc-ring 3.2s cubic-bezier(.22,1,.36,1) infinite;transition:border-color .3s ease}
@keyframes megaparc-ring{0%{transform:scale(.88);opacity:.8}65%,100%{transform:scale(1.3);opacity:0}}
.hs-go:hover .c,.hs-go:focus-visible .c{transform:scale(1.12);background-color:rgba(34,34,34,.9);border-color:#fff;box-shadow:0 0 0 2px #cb0102,0 12px 26px -9px rgba(0,0,0,.72),0 2px 6px rgba(0,0,0,.28)}
.hs-go:hover .c::after,.hs-go:focus-visible .c::after{border-color:rgba(203,1,2,.75)}
.hs-go:focus{outline:none}
.hs-go .t{top:35px;padding:5px 9px;border-radius:2px;background:rgba(34,34,34,.9);color:#fff;font:600 11px/1.2 var(--f-ui);letter-spacing:.08em;text-shadow:none;box-shadow:0 8px 20px -10px rgba(0,0,0,.72);opacity:0;transform:translate(-50%,-4px);transition:opacity .25s ease,transform .3s cubic-bezier(.22,1,.36,1);pointer-events:none}
.hs-go:hover .t,.hs-go:focus-visible .t{opacity:1;transform:translate(-50%,0)}
/* information points: the same graphite plates, no disc and no sign */
.hs-tag .d{left:-5px;top:-5px;width:10px;height:10px;background:#fff;box-shadow:0 0 0 3px rgba(34,34,34,.6),0 2px 8px rgba(0,0,0,.45)}
.hs-tag .t{left:14px;padding:5px 9px;border-radius:2px;background:rgba(34,34,34,.88);color:#fff;font:600 11.5px/1.3 var(--f-ui);letter-spacing:.01em;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 8px 20px -10px rgba(0,0,0,.72)}
.hs-txt .w{padding:6px 10px 6px 11px;border-radius:2px;background:rgba(34,34,34,.88);color:#fff;font:600 11.5px/1.2 var(--f-ui);letter-spacing:.06em;box-shadow:0 8px 20px -10px rgba(0,0,0,.72)}
.hs-txt svg{width:16px;height:16px}
/* the label of the property: a point on the premises, a fine leader, a plate */
.hs-txt[data-mp="object"]{pointer-events:none}
.hs-txt[data-mp="object"] .mp-dot{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #cb0102,0 0 0 4px rgba(255,255,255,.85),0 2px 10px rgba(0,0,0,.55)}
.hs-txt[data-mp="object"] .mp-lead{position:absolute;left:0;top:0;width:1px;height:76px;background:rgba(255,255,255,.92);box-shadow:0 0 6px rgba(0,0,0,.5);transform-origin:0 0;transform:rotate(45deg)}
.hs-txt[data-mp="object"] .mp-plate{position:absolute;right:53px;top:53px;display:grid;gap:3px;width:max-content;max-width:236px;padding:10px 14px 11px;border-top:2px solid #cb0102;border-radius:2px;background:rgba(34,34,34,.92);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;font-family:var(--f-ui);text-align:left;white-space:normal;text-transform:none;box-shadow:0 16px 36px -14px rgba(0,0,0,.78)}
.hs-txt[data-mp="object"] .mp-plate b{font-size:10px;font-weight:700;line-height:1.2;letter-spacing:.16em;color:rgba(255,255,255,.72)}
.hs-txt[data-mp="object"] .mp-plate strong{font-size:17px;font-weight:600;line-height:1.15;letter-spacing:-.01em}
.hs-txt[data-mp="object"] .mp-plate span{font-size:12px;font-weight:500;line-height:1.3;letter-spacing:0;color:rgba(255,255,255,.88)}
@media (hover:none) and (pointer:coarse){
.hs-go .c{left:-25px;top:-25px;width:50px;height:50px}
.hs-go::before{content:"";position:absolute;left:-32px;top:-32px;width:64px;height:64px;border-radius:50%}
.hs-go .t{top:37px;opacity:1;transform:translate(-50%,0)}
.hs-txt[data-mp="object"] .mp-plate{max-width:200px;padding:9px 12px 10px}
.hs-txt[data-mp="object"] .mp-plate strong{font-size:16px}
}
@media (prefers-reduced-motion:reduce){
.hs-go .c::after{animation:none;transform:none;opacity:.5}
.hs-go .c,.hs-go .t{transition:none}
}
/* OWNER «MOSCOVA 20 MOBILE EXPERIENCE R5» §6 (2026-11-30) — a narrow stage (the phone): the package's own thumbnail strip and its language
   switch step back inside the frame (the page carries the scene navigation under the stage and the page's language); the panorama gets the
   whole stage. The zoom and full-screen controls and the scene title of the package stay; in full screen (a tall frame) the package's strip
   returns, as the page's navigation is not on screen there. Run-time style only — the files are untouched. */
@media (max-width:559px) and (max-height:640px){
#strip{display:none!important}
.chip.lang{display:none!important}
}
`;

type Realm = Window & { eval?: (code: string) => unknown; setLang?: (lang: string) => void };

/**
 * Written once into the package's tables, in the package's realm (ES5, no closure over this module):
 * the words, a UI key and a kind for every navigation point, the information points of the property label.
 */
const WRITE = "(function(t){try{var i,j,k,l,x,n,o,id,has;" +
  "for(k in t.names){if(NAMES[k])for(l in t.names[k])NAMES[k][l]=t.names[k][l]}" +
  "for(k in t.short){if(SHORT[k])for(l in t.short[k])SHORT[k][l]=t.short[k][l]}" +
  "for(l in t.ui){if(UI[l])for(k in t.ui[l])UI[l][k]=t.ui[l][k]}" +
  "for(i=0;i<M.spots.length;i++){x=M.spots[i];if(!x.to)continue;for(j=0;j<t.nav.length;j++){n=t.nav[j];if(n.s===x.s&&n.to===x.to){k='mp_'+x.s+'_'+x.to;x.lb=k;x.mp=n.kind;for(l in n.label){if(UI[l])UI[l][k]=n.label[l]}}}}" +
  "for(i=0;i<t.object.scenes.length;i++){o=t.object.scenes[i];id='mp-object-'+o.s;has=false;for(j=0;j<M.spots.length;j++){if(M.spots[j].id===id)has=true}if(!has)M.spots.push({id:id,s:o.s,y:o.yaw,p:o.pitch,kind:'txt',lb:'mp_object',mp:'object'})}" +
  "for(l in t.object.line){if(UI[l])UI[l].mp_object=t.object.line[l]}" +
  "return true}catch(e){return false}})";
/** the points of the scene shown, each with its element and the package's record of it */
const POINTS = "(function(){try{var h=viewer.getConfig().hotSpots||[],out=[],i;for(i=0;i<h.length;i++)out.push([h[i].div,h[i].createTooltipArgs]);return out}catch(e){return[]}})";

type PointRecord = { mp?: string; to?: string };

/** the elements of the scene shown get their kind; a navigation point becomes a button, the property label gets its markup */
function decorate(win: Window, doc: Document, data: TourLayerData) {
  let points: [HTMLElement | undefined, PointRecord | undefined][] = [];
  try {
    const realm = win as Realm;
    const read = typeof realm.eval === "function" ? realm.eval(POINTS) : null;
    if (typeof read === "function") points = (read as () => typeof points)();
  } catch { return; }
  for (const [node, record] of points) {
    if (!node || !record || node.dataset.megaparc) continue;
    node.dataset.megaparc = "1";
    if (record.mp) node.dataset.mp = record.mp;
    if (record.mp === "object") {
      // the package rendered the line of the label in the page's language; the plate is built around it with DOM calls (no markup from data)
      const line = node.textContent?.trim() ?? "";
      node.textContent = "";
      const add = (tag: string, cls: string, text?: string, parent: Element = node) => { const el = doc.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; parent.appendChild(el); return el; };
      add("span", "mp-dot");
      add("span", "mp-lead");
      const plate = add("span", "mp-plate");
      add("b", "", data.object.brand, plate);
      add("strong", "", data.object.name, plate);
      add("span", "", line, plate);
      continue;
    }
    if (!record.to) continue;
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    const label = node.querySelector(".t")?.textContent?.trim();
    if (label) node.setAttribute("aria-label", label);
    node.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      node.click();
    });
  }
}

/**
 * The package brings its marked thumbnail into view with `scrollIntoView` (its `paint()` — at the start and on every scene). Inside a
 * frame that call scrolls every ancestor too: in Safari the PAGE was pulled back to the tour when it started by itself after the visitor
 * had scrolled past it (and nudged by a few pixels on every scene). In the package's realm the call now moves the package's own
 * scrolling strip only — never the page. The package's file is untouched; its own address behaves as the operator made it.
 * Returns true once the package's document carries the rule (false while the frame still shows the empty start document).
 */
export function keepScrollInside(win: Window): boolean {
  try {
    const realm = win as Window & { Element?: typeof Element; megaparcScrollInside?: boolean };
    if (!realm.Element || realm.location.href === "about:blank") return false;
    if (realm.megaparcScrollInside) return true;
    realm.Element.prototype.scrollIntoView = function scrollInside(this: Element) {
      for (let box = this.parentElement; box; box = box.parentElement) {
        if (box.scrollWidth <= box.clientWidth + 1) continue;
        const from = box.getBoundingClientRect(), item = this.getBoundingClientRect();
        box.scrollTo({ left: box.scrollLeft + item.left - from.left - (box.clientWidth - item.width) / 2, behavior: "smooth" });
        return;
      }
    };
    realm.megaparcScrollInside = true;
    return true;
  } catch { return false; }
}

/**
 * Apply the layer to the package's document. Returns whether the package's tables were written (the caller then lets the package
 * repaint when it is already built). Safe to call again on the same document.
 */
export function applyTourLayer(win: Window, doc: Document, data: TourLayerData | null): { written: boolean } {
  const result = { written: false };
  keepScrollInside(win);
  if (!data) return result;
  try {
    if (!doc.getElementById(TOUR_LAYER_ID)) {
      const style = doc.createElement("style");
      style.id = TOUR_LAYER_ID;
      style.textContent = TOUR_LAYER_CSS;
      doc.head.appendChild(style);
    }
  } catch { /* the package keeps its own look */ }
  try {
    const realm = win as Realm;
    const write = typeof realm.eval === "function" ? realm.eval(WRITE) : null;
    if (typeof write === "function") result.written = (write as (t: TourLayerData) => boolean)(data) === true;
  } catch { /* the package keeps its own words and points */ }
  try {
    const host = doc.getElementById("pano") ?? doc.body;
    decorate(win, doc, data);
    if (typeof MutationObserver === "function" && !host.hasAttribute("data-megaparc-watch")) {
      host.setAttribute("data-megaparc-watch", "1");
      // the package rebuilds its points on every scene and on a change of language
      new MutationObserver(() => decorate(win, doc, data)).observe(host, { childList: true, subtree: true });
    }
  } catch { /* the package keeps its own behaviour */ }
  return result;
}

/**
 * The package starts in Russian by itself (`setLang('ru')` after its first scene is fetched) and reads no parameter. On the same origin
 * the page uses the package's public `setLang`: when the tour has already initialised at `load`, it is switched once (also to repaint
 * after the layer wrote its words); otherwise the package's own first `setLang` call is intercepted exactly once and receives the page's
 * language. Event-driven — no timer, no polling — and the package's own RO · RU · EN switch keeps working afterwards.
 */
export function handOverLanguage(win: Window, doc: Document, lang: string, repaint: boolean, ready: () => void) {
  const realm = win as Realm;
  const setLang = realm.setLang;
  if (typeof setLang !== "function") { ready(); return; }
  const initialised = (doc.getElementById("strip")?.children.length ?? 0) > 0;
  if (initialised) {
    if (doc.documentElement.lang !== lang || repaint) setLang(lang);
    ready();
    return;
  }
  realm.setLang = function intercepted() { realm.setLang = setLang; setLang(lang); ready(); };
}
