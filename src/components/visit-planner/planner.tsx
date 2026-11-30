"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CALENDAR_WEEKS, Calendar, SlotList, formatDay, mondayOf } from "@/components/visit-planner/calendar";
import { dateLocale, visitCopy, type VisitCopy } from "@/components/visit-planner/copy";
import { emailOk, nameOk, phoneOk } from "@/components/visit-planner/contact-rule";
import { Field, Missing, PrivacyNotice, PropertyPanel, StatusView, fill } from "@/components/visit-planner/planner-parts";
import { RemotePlanner } from "@/components/visit-planner/planner-remote";
import { serverMode } from "@/components/visit-planner/remote";
import { cancelVisit, clock, firstOpenDate, moveVisit, requestVisit, snapshotOf, visitByToken, type DemoVisit, type DeskState, type Locale } from "@/components/visit-planner/store";
import { commit, setAddress, useDeskState, useNow, useQuery } from "@/components/visit-planner/use-store";
import { addDays, openDays, slotsForDate, toZoned, type LocalDate, type Slot, type VisitSource } from "@/lib/visits/engine";
import { track } from "@/lib/track";
import type { PlannerProperty } from "@/components/visit-planner/types";

/**
 * VISIT PLANNER — the visitor's side (OWNER «VISIT PLANNER & COMMERCIAL DESK V1», stage 1, 2026-11-27).
 * One page: the property on the left (its own photograph and facts), the booking on the right — date → time → contact → request —
 * and, once a request exists, its status page (the address carries the request's key). Only intervals the engine returns can be
 * chosen; a request is never called «confirmed» before an employee confirmed it; the calendar file is offered only for a confirmed
 * visit. Two modes: with NEXT_PUBLIC_VISITS_ENDPOINT in the build the server books (planner-remote.tsx); without it the OWNER preview
 * keeps its demonstration — the record lives in this browser (labelled), nothing is sent.
 */

export const SOURCES: VisitSource[] = ["site", "tour", "assistant", "terms"];

/** the planner of one property: the server's booking in the working mode, the labelled demonstration otherwise */
export function VisitPlanner({ locale, property, contact }: { locale: Locale; property: PlannerProperty; contact?: ReactNode }) {
  return serverMode ? <RemotePlanner locale={locale} property={property} contact={contact} /> : <DemoPlanner locale={locale} property={property} />;
}

function DemoPlanner({ locale, property }: { locale: Locale; property: PlannerProperty }) {
  const t = visitCopy[locale];
  const state = useDeskState();
  const now = useNow();
  const query = useQuery();
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const token = params.get("r");
  const source = (SOURCES.find((item) => item === params.get("src")) ?? "site") as VisitSource;
  const visit = state && token ? visitByToken(state, token) : null;
  const [moving, setMoving] = useState(false);

  return (
    <div className="vp">
      <div className="vp-shell">
        <PropertyPanel t={t} property={property} minutes={state?.config.visitMinutes ?? null} />
        <div className="vp-flow">
          <p className="vp-demo" role="note">
            <strong>{t.demo.mark}</strong>
            <span>{t.demo.text}</span>
            {property.deskPath ? <Link href={property.deskPath} className="vp-demo__link">{t.demo.desk} →</Link> : null}
          </p>
          {!state || !now ? (
            <div className="vp-wait" aria-hidden="true"><span /><span /><span /></div>
          ) : token && !visit ? (
            <Missing t={t} onAgain={() => setAddress({ query: { r: null } })} />
          ) : visit && !moving ? (
            <StatusView t={t} locale={locale} tz={state.config.timezone} visit={{ ref: visit.ref, status: visit.status, startUtc: visit.startUtc, endUtc: visit.endUtc, cancelledBy: visit.cancelledBy, moved: Boolean(visit.movedFrom), message: visit.clientMessage || null }} property={property} now={now} onMove={() => setMoving(true)} onCancel={() => commit(cancelVisit(state, visit.id, "client", "", clock()))} onAgain={() => setAddress({ query: { r: null } })} />
          ) : (
            <Booking key={visit?.id ?? "new"} t={t} locale={locale} state={state} now={now} property={property} source={source} moving={visit} onKeep={() => setMoving(false)} onDone={(next) => { setMoving(false); setAddress({ query: { r: next.token } }); window.requestAnimationFrame(() => { const flow = document.querySelector(".vp-flow"); flow?.scrollIntoView({ block: "start" }); document.getElementById("vp-status-h")?.focus({ preventScroll: true }); }); }} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Booking: date → time → contact                                       */
/* ------------------------------------------------------------------ */

function Booking({ t, locale, state, now, property, source, moving, onKeep, onDone }: {
  t: VisitCopy; locale: Locale; state: DeskState; now: number; property: PlannerProperty; source: VisitSource; moving: DemoVisit | null; onKeep: () => void; onDone: (visit: DemoVisit) => void;
}) {
  const intl = dateLocale(locale);
  const config = state.config;
  const today = toZoned(now, config.timezone).date;
  const last = addDays(today, config.horizonDays);
  const options = useMemo(() => (moving ? { ignoreVisitId: moving.id } : {}), [moving]);
  const snapshot = useMemo(() => snapshotOf(state), [state]);
  const first = useMemo(() => firstOpenDate(state, property.slug, now), [state, property.slug, now]);
  const [startView, setStartView] = useState<LocalDate | null>(null);
  const [datePick, setDate] = useState<LocalDate | null>(null);
  const [startPick, setStart] = useState<number | null>(null);
  const [language, setLanguage] = useState<Locale>(locale);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorRef = useRef<HTMLDivElement>(null);
  const start = startView ?? mondayOf(today);
  const open = useMemo(() => openDays(snapshot, property.slug, start, CALENDAR_WEEKS * 7, now, options), [snapshot, property.slug, start, now, options]);
  const date = datePick && (open[datePick] ?? 0) > 0 ? datePick : null;
  const slots: Slot[] = useMemo(() => (date ? slotsForDate(snapshot, property.slug, date, now, options) : []), [snapshot, property.slug, date, now, options]);
  const slot = slots.find((item) => item.startUtc === startPick) ?? null;
  const id = (name: string) => `vp-${name}`;

  const pickDate = (next: LocalDate) => { setDate(next); setStart(null); track("visit_date", { property: property.slug }); };
  const pickSlot = (next: Slot) => { setStart(next.startUtc); setErrors((current) => ({ ...current, slot: "" })); track("visit_slot", { property: property.slug }); };
  const fail = (found: Record<string, string>) => { setErrors(found); window.requestAnimationFrame(() => errorRef.current?.focus()); };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    const found: Record<string, string> = {};
    if (!slot) found.slot = t.form.errors.slot;
    if (moving) {
      if (!slot) return fail(found);
      const moved = moveVisit(state, moving.id, slot.startUtc, "client", clock());
      if (!moved.ok) { setStart(null); return fail({ slot: t.form.errors.taken }); }
      commit(moved.state);
      track("visit_move", { property: property.slug });
      return onDone(moved.visit);
    }
    // the same rule as the working form and the chat: name, phone and e-mail are required
    if (!nameOk(get("name"))) found.name = t.form.errors.name;
    if (!phoneOk(get("phone"))) found.phone = t.form.errors.phone;
    if (!emailOk(get("email"))) found.email = t.form.errors.email;
    if (Object.keys(found).length || !slot) return fail(found);
    const result = requestVisit(state, { propertyId: property.slug, startUtc: slot.startUtc, name: get("name"), company: get("company"), phone: get("phone"), email: get("email"), note: get("note"), locale: language, source }, clock());
    if (!result.ok) { setStart(null); return fail({ slot: t.form.errors.taken }); }
    commit(result.state);
    track("visit_request", { property: property.slug, source });
    onDone(result.visit);
  };

  const errorKeys = Object.keys(errors).filter((key) => errors[key]);
  return (
    <form className="vp-form" noValidate onSubmit={onSubmit}>
      {moving ? <p className="vp-moving" role="status">{t.status.moving}</p> : null}
      {errorKeys.length ? (
        <div className="vp-errors" ref={errorRef} tabIndex={-1} role="alert">
          <p>{t.form.errors.summary}</p>
          <ul>{errorKeys.map((key) => <li key={key}><a href={`#${id(key === "slot" ? "date" : key)}`}>{errors[key]}</a></li>)}</ul>
        </div>
      ) : null}

      <section className="vp-step" id={id("date")} aria-labelledby={id("date-h")}>
        <h2 className="vp-step__title" id={id("date-h")}><span className="vp-step__n">01</span>{t.steps.date}</h2>
        {first ? (
          <>
            <Calendar start={start} today={today} last={last} open={open} selected={date} intl={intl} labels={t.calendar} onStart={setStartView} onSelect={pickDate} />
            <p className="vp-note">{t.calendar.legend}</p>
          </>
        ) : (
          <p className="vp-empty">{fill(t.calendar.empty, { n: config.horizonDays })}</p>
        )}
      </section>

      <section className="vp-step" id={id("time")} aria-labelledby={id("time-h")}>
        <h2 className="vp-step__title" id={id("time-h")}><span className="vp-step__n">02</span>{t.steps.time}</h2>
        {!date ? <p className="vp-empty">{t.slots.pick}</p> : slots.length ? <SlotList slots={slots} selected={slot?.startUtc ?? null} onSelect={pickSlot} labels={t.slots} /> : <p className="vp-empty">{t.slots.none}</p>}
        <p className={`vp-chosen${slot ? " is-set" : ""}`} aria-live="polite">
          {slot && date ? <><span>{t.slots.selected}</span><b>{formatDay(date, intl)} · {slot.time}–{slot.endTime}</b><span>{t.slots.zone}</span></> : null}
        </p>
      </section>

      {moving ? (
        <div className="vp-submit">
          <button type="submit" className="btn vp-btn" disabled={!slot}><span>{t.status.moveSubmit}</span></button>
          <button type="button" className="vp-text" onClick={onKeep}>{t.status.keep}</button>
        </div>
      ) : (
        <section className="vp-step" aria-labelledby={id("contact-h")}>
          <h2 className="vp-step__title" id={id("contact-h")}><span className="vp-step__n">03</span>{t.steps.contact}</h2>
          <div className="vp-fields">
            <Field id={id("name")} name="name" label={t.form.name} required autoComplete="name" error={errors.name} />
            <Field id={id("phone")} name="phone" label={t.form.phone} required type="tel" autoComplete="tel" error={errors.phone} />
            <Field id={id("email")} name="email" label={t.form.email} required type="email" autoComplete="email" error={errors.email} />
            <Field id={id("company")} name="company" label={t.form.company} hint={t.form.optional} autoComplete="organization" />
            <div className="vp-field vp-field--full">
              <label htmlFor={id("note")}>{t.form.note} <span className="vp-field__hint">{t.form.optional}</span></label>
              <textarea id={id("note")} name="note" rows={3} maxLength={600} placeholder={t.form.notePh} />
            </div>
            <fieldset className="vp-field vp-field--full vp-lang">
              <legend>{t.form.language}</legend>
              <div className="vp-lang__row">
                {(["ro", "ru", "en"] as const).map((item) => (
                  <label key={item} className={`vp-lang__item${language === item ? " is-on" : ""}`}>
                    <input type="radio" name="language" value={item} checked={language === item} onChange={() => setLanguage(item)} />
                    <span>{t.languages[item]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <PrivacyNotice t={t} locale={locale} />
          <div className="vp-submit">
            <button type="submit" className="btn vp-btn"><span>{t.form.submit}</span></button>
            <p className="vp-note">{t.form.after}</p>
          </div>
        </section>
      )}
    </form>
  );
}
