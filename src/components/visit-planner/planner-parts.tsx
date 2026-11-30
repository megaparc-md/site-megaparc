"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { formatDay } from "@/components/visit-planner/calendar";
import { dateLocale, type VisitCopy } from "@/components/visit-planner/copy";
import type { Locale } from "@/components/visit-planner/store";
import { icsEvent, isConfirmedForClient, toZoned, type VisitStatus } from "@/lib/visits/engine";
import { track } from "@/lib/track";
import { showSitePrivacy, sitePrivacyPath } from "@/lib/site-privacy";
import type { PlannerProperty } from "@/components/visit-planner/types";

/**
 * VISIT PLANNER — the pieces both modes share: the property panel, a field, the status page of a request and the «not found» view.
 * The demonstration (the browser's record) and the working mode (the server) hand them the same small view of a visit, so the
 * visitor sees one page whatever answers behind it.
 */

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** what the status page needs to know about a visit */
export type StatusVisit = {
  ref: string;
  status: VisitStatus;
  startUtc: number;
  endUtc: number;
  cancelledBy: string | null;
  moved: boolean;
  message: string | null;
};

export function PropertyPanel({ t, property, minutes }: { t: VisitCopy; property: PlannerProperty; minutes: number | null }) {
  const { photo } = property;
  return (
    <aside className="vp-property" aria-label={property.name}>
      <figure className="vp-property__photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} srcSet={`${photo.small} 820w, ${photo.src} ${photo.width}w`} sizes="(min-width: 1024px) 42vw, 100vw" width={photo.width} height={photo.height} alt={photo.alt} style={photo.position ? { objectPosition: photo.position } : undefined} fetchPriority="high" decoding="async" />
      </figure>
      <div className="vp-property__body">
        <p className="vp-kicker">{t.kicker}</p>
        <h1 className="vp-property__name">{property.name}</h1>
        <p className="vp-property__place">{property.address} · {property.place}</p>
        {property.area ? <p className="vp-property__area"><b>{property.area}</b> <span>{t.offered}</span> · <span>{property.status}</span></p> : <p className="vp-property__area"><span>{property.status}</span></p>}
        <p className="vp-property__lead">{t.lead}</p>
        <dl className="vp-property__facts">
          {minutes ? <div><dt>{t.facts.durationLabel}</dt><dd>{fill(t.facts.duration, { n: minutes })}</dd></div> : null}
          <div><dt>{t.facts.withLabel}</dt><dd>{t.facts.with}</dd></div>
          <div><dt>{t.facts.levelsLabel}</dt><dd>{t.facts.levels}</dd></div>
        </dl>
        <ul className="vp-property__links">
          {property.tourPath ? <li><Link href={property.tourPath}>{t.tour}</Link></li> : null}
          {property.routeUrl ? <li><a href={property.routeUrl} target="_blank" rel="noopener noreferrer">{t.route}</a></li> : null}
          {property.mapUrl ? <li><a href={property.mapUrl} target="_blank" rel="noopener noreferrer">{t.map}</a></li> : null}
          <li><Link href={property.pagePath}>{t.property}</Link></li>
        </ul>
      </div>
    </aside>
  );
}

/**
 * The short privacy notice above the send button (section 2 of the final texts, RM 30.11) — plain text, never a box to tick: the
 * booking rests on pre-contractual steps and legitimate interest, not on consent. «Подробнее» opens the site's policy in a new tab
 * wherever the policy page exists (the OWNER preview; production once approved).
 */
export function PrivacyNotice({ t, locale }: { t: VisitCopy; locale: Locale }) {
  return (
    <p className="vp-notice">
      {t.form.notice}
      {showSitePrivacy ? <> <Link href={sitePrivacyPath(locale)} target="_blank" rel="noopener">{t.form.noticeMore}</Link></> : null}
    </p>
  );
}

export function Field({ id, name, label, hint, required, type = "text", autoComplete, error }: { id: string; name: string; label: string; hint?: string; required?: boolean; type?: string; autoComplete?: string; error?: string }) {
  return (
    <div className={`vp-field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>{label}{required ? <span className="vp-field__req" aria-hidden="true"> *</span> : hint ? <span className="vp-field__hint"> {hint}</span> : null}</label>
      <input id={id} name={name} type={type} autoComplete={autoComplete} required={required} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} />
      {error ? <p className="vp-field__error" id={`${id}-e`}>{error}</p> : null}
    </div>
  );
}

/** the status page of a request; `onErase` (the working mode) offers the visitor the deletion of the request and their details */
export function StatusView({ t, locale, tz, visit, property, now, onMove, onCancel, onAgain, onErase, busy = false, notice, keep }: {
  t: VisitCopy; locale: Locale; tz: string; visit: StatusVisit; property: PlannerProperty; now: number;
  onMove: () => void; onCancel: () => void | Promise<void>; onAgain: () => void; onErase?: () => void | Promise<void>; busy?: boolean; notice?: string; keep?: string;
}) {
  const intl = dateLocale(locale);
  const [asking, setAsking] = useState<"cancel" | "erase" | null>(null);
  const zoned = toZoned(visit.startUtc, tz);
  const end = toZoned(visit.endUtc, tz).time;
  const s = t.status;
  const view = visit.status === "cancelled" ? (visit.cancelledBy === "staff" ? s.cancelledStaff : s.cancelledClient) : s[visit.status];
  const confirmed = isConfirmedForClient(visit.status);
  const active = visit.status === "requested" || visit.status === "confirmed";
  const upcoming = active && visit.startUtc > now;

  const download = () => {
    const text = icsEvent({
      uid: `${visit.ref}@megaparc.md`, startUtc: visit.startUtc, endUtc: visit.endUtc, stampUtc: Date.now(),
      title: fill(s.icsTitle, { name: property.name }), location: `${property.address}, ${property.place}`, description: fill(s.icsText, { name: property.name, ref: visit.ref }), url: property.mapUrl ?? undefined,
    });
    const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `MEGAPARC-${property.slug}-${zoned.date}.ics`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    track("visit_ics", { property: property.slug });
  };

  return (
    <section className={`vp-status is-${visit.status}`} aria-labelledby="vp-status-h" aria-busy={busy || undefined}>
      <p className={`vp-mark is-${visit.status}`}>{view.mark}</p>
      <h2 className="vp-status__title" id="vp-status-h" tabIndex={-1}>{view.title}</h2>
      <p className="vp-status__text">{view.text}</p>
      {notice ? <p className="vp-moving" role="alert">{notice}</p> : null}
      {visit.moved && visit.status === "confirmed" ? <p className="vp-status__moved" role="status">{s.moved}</p> : null}
      {visit.message ? <p className="vp-status__message"><span>{s.message}</span>{visit.message}</p> : null}

      {active || visit.status === "completed" ? (
        <ol className="vp-line" aria-label={view.mark}>
          {[s.line.received, s.line.confirm, s.line.visit].map((label, index) => {
            const done = index === 0 || (index === 1 && confirmed) || (index === 2 && visit.status === "completed");
            const next = !done && (index === 1 || confirmed);
            return <li key={label} className={done ? "is-done" : next ? "is-next" : ""}><span className="vp-line__dot" aria-hidden="true" />{label}</li>;
          })}
        </ol>
      ) : null}

      <dl className="vp-ticket">
        <div className="vp-ticket__when"><dt>{s.when}</dt><dd><b>{formatDay(zoned.date, intl)}</b><span>{zoned.time}–{end} · {t.slots.zone}</span></dd></div>
        <div><dt>{s.where}</dt><dd><b>{property.name}</b><span>{property.address} · {property.place}</span></dd></div>
        <div><dt>{s.ref}</dt><dd><b className="vp-ticket__ref">{visit.ref}</b></dd></div>
        <div><dt>{s.who}</dt><dd><span>{s.manager}</span></dd></div>
      </dl>
      {keep && active ? <p className="vp-note">{keep}</p> : null}

      {upcoming ? (
        <div className="vp-actions">
          {confirmed ? <button type="button" className="btn vp-btn" onClick={download}><span>{s.ics}</span></button> : <p className="vp-note vp-actions__wait">{s.icsWait}</p>}
          {property.routeUrl ? <a className="btn btn--ghost vp-btn" href={property.routeUrl} target="_blank" rel="noopener noreferrer"><span>{t.route}</span></a> : null}
          {property.tourPath ? <Link className="btn btn--ghost vp-btn" href={property.tourPath}><span>{t.tour}</span></Link> : null}
        </div>
      ) : null}

      <div className="vp-manage">
        {upcoming && !asking ? (
          <>
            <button type="button" className="vp-text" disabled={busy} onClick={onMove}>{s.move}</button>
            <button type="button" className="vp-text" disabled={busy} onClick={() => setAsking("cancel")}>{s.cancel}</button>
          </>
        ) : null}
        {upcoming && asking === "cancel" ? (
          <div className="vp-ask" role="group" aria-label={s.cancelAsk}>
            <p>{s.cancelAsk}</p>
            <button type="button" className="btn vp-btn" disabled={busy} onClick={async () => { await onCancel(); setAsking(null); track("visit_cancel", { property: property.slug }); }}><span>{s.yes}</span></button>
            <button type="button" className="vp-text" onClick={() => setAsking(null)}>{s.no}</button>
          </div>
        ) : null}
        {!upcoming && !asking ? <button type="button" className="btn vp-btn" onClick={onAgain}><span>{s.again}</span></button> : null}
        {onErase && !asking ? <button type="button" className="vp-text" disabled={busy} onClick={() => setAsking("erase")}>{t.remote.erase}</button> : null}
        {onErase && asking === "erase" ? (
          <div className="vp-ask" role="group" aria-label={t.remote.eraseAsk}>
            <p>{t.remote.eraseAsk}</p>
            <button type="button" className="btn vp-btn" disabled={busy} onClick={async () => { await onErase(); setAsking(null); }}><span>{t.remote.eraseYes}</span></button>
            <button type="button" className="vp-text" onClick={() => setAsking(null)}>{s.no}</button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function Missing({ t, text, onAgain, contact }: { t: VisitCopy; text?: string; onAgain?: () => void; contact?: ReactNode }) {
  return (
    <section className="vp-status">
      <p className="vp-status__text">{text ?? t.status.notFound}</p>
      {contact ? <div className="vp-contact">{contact}</div> : null}
      {onAgain ? <div className="vp-manage"><button type="button" className="btn vp-btn" onClick={onAgain}><span>{t.status.again}</span></button></div> : null}
    </section>
  );
}
