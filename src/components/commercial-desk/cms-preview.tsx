"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PREVIEW_READY, readPreviewDraft, type PreviewDraft } from "@/components/commercial-desk/cms-preview-protocol";
import type { CmsPreviewTargets } from "@/components/commercial-desk/cms-targets";
import { previewExperience, previewM9Copy } from "@/components/commercial-desk/cms-values";
import { CapitalBase } from "@/components/leasing-experience/capital-base";
import { LeasingHero } from "@/components/leasing-experience/hero";
import { PhotoStory } from "@/components/leasing-experience/photo-story";
import { Reasons } from "@/components/leasing-experience/reasons";
import { ViewingScene } from "@/components/leasing-experience/viewing";
import { accentLast } from "@/components/accent";
import type { LeasingExperience } from "@/data/leasing-experience-model";
import type { SiteLocale } from "@/lib/site-data";
import { M9Hero, M9Why } from "@/components/moscova-9/m9-blocks";
import { M9Provider } from "@/components/moscova-9/m9-interactive";
import { contactLinks } from "@/data/public-contacts";

/**
 * WEBSITE CONTENT · the preview frame of the page editor. The Desk frames this page at the width of a computer, a tablet or a phone,
 * so the real blocks of the page lay out with their own media queries; it posts the draft, this page lays it over the property's copy
 * with the very overlay the build uses and renders the blocks the page renders. Nothing here is fetched or stored.
 * The editor's active section is brought into view by scrolling THIS document only (never scrollIntoView: inside a frame WebKit moves
 * the holding page too — the Moscova 20 tour lesson).
 */
function Block({ id, focus, children }: { id: string; focus: string | null; children: ReactNode }) {
  return <div id={`cms-block-${id}`} className="cms-preview__block" data-active={focus === id || undefined}>{children}</div>;
}

/**
 * the location scene's own head (the page's markup and words) without its maps, tour and explorer — enough to show where the scene stands
 * in the chosen order; its content is not edited here and the heavy map layers stay out of the preview
 */
function LocationHead({ x, locale }: { x: LeasingExperience; locale: SiteLocale }) {
  const m = x.motion;
  return (
    <section className="lg-motion" aria-labelledby="cms-motion-title">
      <div className="xp-shell">
        <header className="lg-motion__head">
          <p className="pm-kicker">{m.kicker[locale]}</p>
          <h2 className="lg-display lg-motion__title" id="cms-motion-title">
            {m.title[locale].split("\n").map((line, i, all) => <span key={line} className="lg-motion__title-line">{accentLast(all, i, line)}</span>)}
          </h2>
          {m.lead ? <p className="lg-motion__lead">{m.lead[locale].split("\n").join(" ")}</p> : null}
        </header>
      </div>
    </section>
  );
}

export function CmsPreview({ targets }: { targets: CmsPreviewTargets }) {
  const [draft, setDraft] = useState<PreviewDraft | null>(null);

  useEffect(() => {
    let parentOk = false;
    try { parentOk = window.parent !== window && window.parent.location.origin === window.location.origin; } catch { parentOk = false; }
    if (!parentOk) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== window.location.origin) return;
      const next = readPreviewDraft(event.data);
      if (next) setDraft(next);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const focus = draft?.focus ?? null;
  const object = draft?.object ?? null;
  useEffect(() => {
    if (!focus) return;
    const element = document.getElementById(`cms-block-${focus}`);
    if (element) window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
  }, [focus, object]);

  if (!draft) return null;
  const locale = draft.lang;
  if (draft.object === "moscova-20") {
    const target = targets["moscova-20"];
    if (!target?.offer) return null;
    const x = previewExperience(draft.fields);
    const offer = target.offer[locale];
    // the order the page will use (layout.story): the photo story and the location scene swap — every other scene stays where it is
    const location = <Block key="location" id="layout" focus={focus}><LocationHead x={x} locale={locale} /></Block>;
    const story = <Block key="story" id="story" focus={focus}><PhotoStory x={x} locale={locale} /></Block>;
    return (
      <main className="lg-page lg-page--moscova-20 cms-preview">
        <Block id="hero" focus={focus}><LeasingHero x={x} offer={offer} project={target.project} locale={locale} /></Block>
        <Block id="reasons" focus={focus}><Reasons x={x} offer={offer} locale={locale} /></Block>
        {x.layout?.story === "photos-first" ? [story, location] : [location, story]}
        <Block id="capex" focus={focus}><CapitalBase x={x} locale={locale} /></Block>
        <Block id="viewing" focus={focus}><ViewingScene x={x} offer={offer} project={target.project} locale={locale} /></Block>
      </main>
    );
  }
  const target = targets["moscova-9"];
  if (!target) return null;
  const c = previewM9Copy(draft.fields);
  return (
    <main className="lg-page lg-page--moscova-9 m9-page cms-preview">
      <M9Provider mailto={contactLinks.email}>
        <Block id="hero" focus={focus}><M9Hero locale={locale} project={target.project} c={c} /></Block>
        <Block id="why" focus={focus}><M9Why locale={locale} c={c} /></Block>
      </M9Provider>
    </main>
  );
}
