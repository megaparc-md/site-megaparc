"use client";

import type { CSSProperties } from "react";
import type { SignInReason } from "@/components/visit-planner/remote";
import { chooseDeskLang, DESK_LANGS, useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";

/**
 * COMMERCIAL DESK — the sign-in page (OWNER «PRODUCTION SERVICE RESTORATION», stage B, 03.12.2026; redesigned by «PREMIUM REAL ESTATE
 * WORKSPACE» §14, 04.12.2026). The Desk's own entrance: the approved logo, an architectural photograph of a MEGAPARC property, one calm
 * card. Sign-in stays exactly as secure as before: a single-use link from the bot @MegaparcCommercialBot, valid five minutes, sent only to
 * a current member of the MEGAPARC Commercial work group. The button opens the bot with a start payload that names the section the
 * employee asked for (`desk-chat-<id>`, `desk-visit-<id>` …): the bot's link then opens the Desk at that place. RO / RU / EN; the
 * language choice is the only thing remembered in the browser (never a token). No login / password form — there is none.
 */
const BOT = process.env.NEXT_PUBLIC_DESK_BOT || "MegaparcCommercialBot";

/** the start payload that tells the bot where the Desk should open (only ids and section keys the server accepts) */
export function deskPayload(params: URLSearchParams, hash: string, sections: readonly string[]): string {
  const safe = (value: string | null) => (value && /^[A-Za-z0-9_-]{1,40}$/.test(value) ? value : null);
  for (const kind of ["chat", "visit", "client", "create"] as const) {
    const id = safe(params.get(kind));
    if (id) return `desk-${kind}-${id}`;
  }
  const section = hash.replace(/^#/, "");
  return /^[a-z]{1,20}$/.test(section) && sections.includes(section) ? `desk-sec-${section}` : "desk";
}

export function SignIn({ reason, loading, payload, siteHref, image }: { reason: SignInReason; loading: boolean; payload: string; siteHref: string; image?: string | null }) {
  const lang = useDeskLang();
  const t = useDeskText().signIn;
  const href = `https://t.me/${BOT}?start=${encodeURIComponent(payload)}`;
  return (
    <main className="cd-signin" lang={lang}>
      <aside className="cd-signin__aside" style={image ? ({ "--cd-signin-img": `url("${image}")` } as CSSProperties) : undefined}>
        <div className="cd-signin__shade" aria-hidden="true" />
        <div className="cd-signin__brandmark"><span className="cd-logo cd-logo--light" aria-hidden="true" /><span className="cd-visually-hidden">MEGAPARC</span></div>
        <div className="cd-signin__pitch">
          <p className="cd-signin__product">{t.aside.title}</p>
          <p className="cd-signin__text">{t.aside.text}</p>
          <ul className="cd-signin__points">
            <li><Icon name="inbox" size={18} />{t.aside.points[0]}</li>
            <li><Icon name="calendar" size={18} />{t.aside.points[1]}</li>
            <li><Icon name="chart" size={18} />{t.aside.points[2]}</li>
          </ul>
        </div>
      </aside>
      <section className="cd-signin__panel">
        <div className="cd-signin__top">
          <a className="cd-signin__back" href={siteHref}><Icon name="arrowLeft" size={16} />{t.back}</a>
          <div className="cd-lang" role="group" aria-label="Language">
            {DESK_LANGS.map((code) => <button key={code} type="button" aria-pressed={lang === code} onClick={() => chooseDeskLang(code)}>{code.toUpperCase()}</button>)}
          </div>
        </div>
        <div className="cd-signin__card">
          <p className="cd-signin__mobile-brand"><span className="cd-logo" aria-hidden="true" /><span className="cd-signin__mobile-product">Commercial Desk</span></p>
          <p className="cd-eyebrow cd-signin__secure"><Icon name="shield" size={16} />{t.secure}</p>
          <h1 className="cd-signin__title">{t.title}</h1>
          {loading ? (
            <p className="cd-signin__checking" role="status" aria-live="polite"><span className="cd-spinner" aria-hidden="true" />{t.checking}</p>
          ) : (
            <>
              {reason ? <p className="cd-signin__reason" role="alert"><Icon name="alert" size={18} /><span>{t.reasons[reason]}</span></p> : <p className="cd-signin__lead">{t.lead}</p>}
              {reason === "no_role" ? null : (
                <>
                  <p className="cd-signin__howto">{t.howTo}</p>
                  <ol className="cd-signin__steps">{t.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                  <a className="cd-signin__button" href={href} target="_blank" rel="noopener noreferrer">
                    <span className="cd-signin__tg" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 3.6 2.9 10.8c-1.3.5-1.3 1.2-.2 1.6l4.8 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.3-15.5c.3-1.3-.5-1.9-1.6-1.3Zm-4 4.1-7.9 7.1-.3 3.4-1.6-5 9.3-5.9c.4-.3.8-.1.5.4Z" /></svg></span>
                    <span>{reason ? t.again : t.button}</span>
                  </a>
                </>
              )}
              <p className="cd-signin__note"><Icon name="lock" size={14} /><span>{t.note}</span></p>
            </>
          )}
        </div>
        <p className="cd-signin__foot">MEGAPARC · Commercial Desk</p>
      </section>
    </main>
  );
}
