"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/track";

/**
 * STICKY DECISION BAR (OWNER toolkit mandate §26): once the hero has scrolled away, a restrained bottom bar with at most three
 * actions — Plans · Dossier · Request a viewing — on desktop and on phones; it steps aside while the viewing scene is on screen.
 * Replaces the one-action phone bar on the property that carries the toolkit. Never obstructs content; keyboard reachable only
 * while shown.
 */
export function DecisionBar({ name, meta, plans, dossier, dossierHref, book, bookHref = null, assistant, assistantOpen }: { /** the Visit Planner where it is offered — the button opens it instead of the drawer */ bookHref?: string | null; name: string; meta: string; plans: string; dossier: string; dossierHref: string; book: string; /** OWNER «MOSCOVA 20 MOBILE EXPERIENCE R5» §10 (2026-11-30): the second action of the phone bar — the commercial assistant (absent → the bar keeps the viewing alone) */ assistant?: string; assistantOpen?: string }) {
  const [heroGone, setHeroGone] = useState(false);
  const [atForm, setAtForm] = useState(false);
  /** the site's floating assistant is on this page (its launcher is in the document) — the phone bar then carries its action */
  const [hasAssistant, setHasAssistant] = useState(false);

  useEffect(() => {
    const hero = document.querySelector(".lg-hero");
    const viewing = document.getElementById("viewing");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === hero) setHeroGone(!entry.isIntersecting);
        if (entry.target === viewing) setAtForm(entry.isIntersecting);
      });
    });
    if (hero) observer.observe(hero);
    if (viewing) observer.observe(viewing);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!assistant) return;
    // the launcher mounts with the page; a late mount is caught once
    const probe = () => setHasAssistant(Boolean(document.querySelector(".mca-launch")));
    probe();
    const timer = window.setTimeout(probe, 1500);
    return () => window.clearTimeout(timer);
  }, [assistant]);

  const on = heroGone && !atForm;
  const withAssistant = on && hasAssistant;
  useEffect(() => {
    document.documentElement.classList.toggle("lg-sticky-on", on);
    // the phone bar holds the assistant's action: the floating button steps away while the bar is shown (leasing-toolkit.css)
    document.documentElement.classList.toggle("lp-bar-assistant", withAssistant);
    return () => { document.documentElement.classList.remove("lg-sticky-on"); document.documentElement.classList.remove("lp-bar-assistant"); };
  }, [on, withAssistant]);
  const tab = on ? 0 : -1;
  /** the bar's assistant action presses the site's own launcher — the Premium Chat window opens as it does from the floating button */
  const openAssistant = () => {
    track("m20_assistant_open", { from: "bar" });
    document.querySelector<HTMLButtonElement>(".mca-launch")?.click();
  };

  return (
    <div className={`lp-bar${on ? " is-on" : ""}${hasAssistant ? " has-assistant" : ""}`} aria-hidden={!on}>
      <p className="lp-bar__meta"><strong>{name}</strong><span>{meta}</span></p>
      <div className="lp-bar__actions">
        <a className="lp-bar__link" href="#plans" tabIndex={tab} onClick={() => track("m20_plan_open", { from: "bar" })}>{plans}</a>
        <a className="lp-bar__link" href={dossierHref} {...(dossierHref.startsWith("#") ? {} : { download: "" })} tabIndex={tab} onClick={() => track("m20_dossier_download", { from: "bar" })}>{dossier}</a>
        <a className="btn lp-bar__btn" href={bookHref ?? "#book"} {...(bookHref ? { "data-visit-planner": "" } : { "data-drawer": "book", "aria-haspopup": "dialog" as const })} tabIndex={tab} onClick={() => track("m20_viewing_start", { from: "bar" })}><span>{book}</span></a>
        {assistant && hasAssistant ? (
          <button type="button" className="lp-bar__assist" tabIndex={tab} aria-label={assistantOpen ?? assistant} onClick={openAssistant}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M4.5 5.5h15v10.25h-8.4L7 19.25v-3.5H4.5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M8.25 9.4h7.5M8.25 12.1h4.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span>{assistant}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
