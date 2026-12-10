"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Calendar, SlotList, formatDay, mondayOf } from "@/components/visit-planner/calendar";
import { dateLocale, visitCopy, type VisitCopy } from "@/components/visit-planner/copy";
import { Field, Missing, PrivacyNotice, PropertyPanel, StatusView, fill, type StatusVisit } from "@/components/visit-planner/planner-parts";
import { VisitsError, challenge, parseRequestKey, requestKey, visitorApi, type MaskedContact, type RemoteAvailability, type RemoteVisit } from "@/components/visit-planner/remote";
import { emailOk, nameOk, phoneOk } from "@/components/visit-planner/contact-rule";
import { liveConfigured } from "@/components/assistant/live";
import { readWithin } from "@/components/assistant/live-store";
import type { Locale } from "@/components/visit-planner/store";
import { setAddress, useHash, useNow, useQuery } from "@/components/visit-planner/use-store";
import { addDays, type LocalDate, type Slot, type VisitSource } from "@/lib/visits/engine";
import { registrationKey } from "@/lib/analytics/registration";
import { track } from "@/lib/track";
import type { PlannerProperty } from "@/components/visit-planner/types";
import { visitConfigurations } from "@/data/visit-planner";

/**
 * VISIT PLANNER — the working mode (contract C3 §2; the server module of feature/visit-desk-server-v2). The calendar shows only the
 * intervals the server returns; the request is booked atomically there (the interval is held at once, a second request for it is
 * refused — «this time was just taken» and the calendar is read again); a lost answer or a double tap repeats the same request
 * (one key per chosen interval, recognised by the server for ten minutes). The key of a request lives in the FRAGMENT of the address
 * («#r=<id>.<token>»): it never reaches a server, a log or a referrer, and the server keeps only its hash. The visitor can check the
 * status, move, cancel and delete the request and their details. When the server does not answer the page says so and shows the
 * direct contacts — nothing is ever shown as sent that the server did not accept.
 */

const SOURCES: VisitSource[] = ["site", "tour", "assistant", "terms"];
type Key = { id: string; token: string };
const codeOf = (error: unknown) => (error instanceof VisitsError ? error.code : "offline");
const statusOf = (error: unknown) => (error instanceof VisitsError ? error.status : 0);
const toStatusVisit = (visit: RemoteVisit): StatusVisit => ({ ref: visit.ref, status: visit.status, startUtc: visit.start, endUtc: visit.end, cancelledBy: visit.cancelledBy, moved: visit.moved, message: visit.message });
const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, "0")).join("");

/** the free intervals of the property, read on arrival, after a refused interval and when the tab comes back after a minute */
function useAvailability(property: string) {
  const [result, setResult] = useState<{ data: RemoteAvailability | null; error: string; at: number }>({ data: null, error: "", at: 0 });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    visitorApi.availability(property).then(
      (data) => { if (live) setResult({ data, error: "", at: Date.now() }); },
      (error) => { if (live) setResult((current) => ({ ...current, error: codeOf(error), at: Date.now() })); },
    );
    return () => { live = false; };
  }, [property, round]);
  const at = result.at;
  useEffect(() => {
    const back = () => { if (!document.hidden && Date.now() - at > 60_000) setRound((n) => n + 1); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [at]);
  return { ...result, reload: () => setRound((n) => n + 1) };
}

export function RemotePlanner({ locale, property, contact }: { locale: Locale; property: PlannerProperty; contact?: ReactNode }) {
  const t = visitCopy[locale];
  const now = useNow();
  const query = useQuery();
  const hash = useHash();
  const params = useMemo(() => new URLSearchParams(query), [query]);
  // the planner opened for a new request (never a personal link of an existing one): where the visitor came from on the site
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    if (asked.get("r") || /(?:^|[#&])r=/.test(window.location.hash)) return;
    track("visit_open", { property: property.slug, source: asked.get("src") ?? "site" });
  }, [property.slug]);
  const source = (SOURCES.find((item) => item === params.get("src")) ?? "site") as VisitSource;
  const keyText = new URLSearchParams(hash.replace(/^#/, "")).get("r") ?? params.get("r");
  const key = useMemo(() => parseRequestKey(keyText), [keyText]);
  const availability = useAvailability(property.slug);
  const [loaded, setLoaded] = useState<{ id: string; visit: RemoteVisit | null; error: string } | null>(null);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [erased, setErased] = useState(false);

  // a key that arrived in the query (an older link) moves to the fragment at once
  useEffect(() => { if (key && params.get("r")) setAddress({ query: { r: null }, hash: `r=${requestKey(key.id, key.token)}` }); }, [key, params]);

  // the request's status: read on arrival and every minute while the page is visible (the visitor sees the confirmation)
  useEffect(() => {
    if (!key) return;
    let live = true;
    const read = () => visitorApi.view(key.id, key.token).then(
      (visit) => { if (live) setLoaded({ id: key.id, visit, error: "" }); },
      (error) => { if (live) setLoaded((current) => (current?.id === key.id && current.visit && statusOf(error) !== 401 ? current : { id: key.id, visit: null, error: statusOf(error) === 401 ? "missing" : "offline" })); },
    );
    void read();
    const timer = window.setInterval(() => { if (!document.hidden) void read(); }, 60_000);
    return () => { live = false; window.clearInterval(timer); };
  }, [key]);

  const current = key && loaded?.id === key.id ? loaded : null;
  const again = () => { setMoving(false); setNotice(""); setErased(false); setAddress({ query: { r: null }, hash: "" }); availability.reload(); };
  const focusStatus = () => window.requestAnimationFrame(() => { document.querySelector(".vp-flow")?.scrollIntoView({ block: "start" }); document.getElementById("vp-status-h")?.focus({ preventScroll: true }); });

  const act = async (run: () => Promise<RemoteVisit | null>) => {
    if (!key) return;
    setBusy(true);
    setNotice("");
    try {
      const visit = await run();
      if (visit) setLoaded({ id: key.id, visit, error: "" });
    } catch (error) {
      if (statusOf(error) === 401) setLoaded({ id: key.id, visit: null, error: "missing" });
      else if (codeOf(error) === "state") { setNotice(t.remote.state); const visit = await visitorApi.view(key.id, key.token).catch(() => null); if (visit) setLoaded({ id: key.id, visit, error: "" }); }
      else setNotice(codeOf(error) === "rate" ? t.remote.rate : t.remote.offline);
    } finally {
      setBusy(false);
    }
  };

  let body: ReactNode;
  if (erased) body = <Missing t={t} text={t.remote.erased} onAgain={again} />;
  else if (!now) body = <div className="vp-wait" aria-hidden="true"><span /><span /><span /></div>;
  else if (key && !current) body = <div className="vp-wait" aria-hidden="true"><span /><span /><span /></div>;
  else if (key && current?.error === "missing") body = <Missing t={t} text={t.remote.notFound} onAgain={again} />;
  else if (key && current && !current.visit) body = <Missing t={t} text={t.remote.offline} contact={contact} />;
  else if (key && current?.visit && !moving) {
    const visit = current.visit;
    body = (
      <StatusView
        t={t} locale={locale} tz={visit.tz} visit={toStatusVisit(visit)} property={property} now={now} busy={busy} notice={notice} keep={t.remote.keep}
        onMove={() => { setNotice(""); setMoving(true); availability.reload(); }}
        onCancel={() => act(() => visitorApi.cancel(key.id, key.token))}
        onErase={async () => {
          setBusy(true);
          try { await visitorApi.erase(key.id, key.token); setErased(true); setAddress({ hash: "" }); track("visit_erase", { property: property.slug }); }
          catch (error) { if (statusOf(error) === 401) setLoaded({ id: key.id, visit: null, error: "missing" }); else setNotice(t.remote.offline); }
          finally { setBusy(false); }
        }}
        onAgain={again}
      />
    );
  } else {
    body = (
      <RemoteBooking
        key={moving && key ? `move-${key.id}` : "new"} t={t} locale={locale} property={property} source={source} availability={availability} contact={contact}
        moving={moving && key && current?.visit ? { key, visit: current.visit } : null}
        onKeep={() => setMoving(false)}
        onBooked={(next, visit) => {
          setMoving(false);
          setNotice("");
          if (visit) setLoaded({ id: next.id, visit, error: "" });
          setAddress({ hash: `r=${requestKey(next.id, next.token)}` });
          focusStatus();
        }}
      />
    );
  }

  return (
    <div className="vp">
      <div className="vp-shell">
        <PropertyPanel t={t} property={property} minutes={availability.data?.visitMinutes ?? null} />
        <div className="vp-flow">{body}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Booking on the server: date → time → contact                         */
/* ------------------------------------------------------------------ */

function RemoteBooking({ t, locale, property, source, availability, contact, moving, onKeep, onBooked }: {
  t: VisitCopy; locale: Locale; property: PlannerProperty; source: VisitSource; contact?: ReactNode;
  availability: { data: RemoteAvailability | null; error: string; reload: () => void };
  moving: { key: Key; visit: RemoteVisit } | null; onKeep: () => void; onBooked: (key: Key, visit: RemoteVisit | null) => void;
}) {
  const intl = dateLocale(locale);
  const { data } = availability;
  // the property's configurations (none for most); the property page may pass the visitor's current choice (?space=a|b|floor)
  const query = useQuery();
  const configs = visitConfigurations[property.slug] ?? [];
  const preset = configs.find((item) => item === new URLSearchParams(query).get("space")) ?? "";
  const [startView, setStartView] = useState<LocalDate | null>(null);
  const [datePick, setDate] = useState<LocalDate | null>(null);
  const [startPick, setStart] = useState<number | null>(null);
  const [language, setLanguage] = useState<Locale>(locale);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const challengeRef = useRef<HTMLDivElement>(null);
  // one key of repetition per chosen interval: a lost answer or a second tap returns the same request, never a second one
  const attempts = useRef<Record<number, string>>({});
  const id = (name: string) => `vp-${name}`;
  // the chat this browser holds (OWNER «FINAL CUSTOMER CONTACT REQUIREMENTS», 30.11): its contacts are not asked again — the server
  // takes them from the conversation and shows them back masked; a conversation being erased, an unreadable store or a refused token
  // is «no conversation», and the form asks for everything. «Изменить контакты» lets the conversation go (Codex P1-01): the typed
  // contacts travel as a plain request, never together with a conversation
  const [known, setKnown] = useState<{ conversation: Key; masked: MaskedContact } | null>(null);
  const isMoving = moving !== null;
  useEffect(() => {
    if (!liveConfigured || isMoving) return;
    let live = true;
    readWithin().then(async (session) => {
      if (!live || !session || session.erasing) return;
      const masked = await visitorApi.contact(session.id, session.token).catch(() => null);
      if (live && masked) setKnown({ conversation: { id: session.id, token: session.token }, masked });
    }).catch(() => { /* StoreUnavailable / StoreTimeout: this browser holds no readable conversation */ });
    return () => { live = false; };
  }, [isMoving]);
  const fromChat = known !== null;
  // the calendar came back without a single free time
  const none = Boolean(data) && data?.days.length === 0 && !isMoving;
  useEffect(() => { if (none) track("visit_none", { property: property.slug }); }, [none, property.slug]);

  const open = useMemo(() => Object.fromEntries((data?.days ?? []).map((day) => [day.date, day.slots.length])) as Record<LocalDate, number>, [data]);
  const minutes = data?.visitMinutes ?? 45;
  const date = datePick && (open[datePick] ?? 0) > 0 ? datePick : null;
  const slots: Slot[] = useMemo(() => (data?.days.find((day) => day.date === date)?.slots ?? []).map((slot) => ({ date: date as LocalDate, time: slot.time, endTime: slot.end, startUtc: slot.start, endUtc: slot.start + minutes * 60_000, staffIds: [] })), [data, date, minutes]);
  const slot = slots.find((item) => item.startUtc === startPick) ?? null;

  if (!data) {
    return availability.error ? <Missing t={t} text={t.remote.offline} contact={contact} /> : <div className="vp-wait" aria-hidden="true"><span /><span /><span /></div>;
  }
  const today = data.today as LocalDate;
  const last = addDays(today, data.horizonDays);
  const start = startView ?? mondayOf(today);
  const any = data.days.length > 0;

  const pickDate = (next: LocalDate) => { setDate(next); setStart(null); track("visit_date", { property: property.slug }); };
  const pickSlot = (next: Slot) => { setStart(next.startUtc); setErrors((current) => ({ ...current, slot: "" })); track("visit_slot", { property: property.slug }); };
  const fail = (found: Record<string, string>) => { setErrors(found); window.requestAnimationFrame(() => errorRef.current?.focus()); };
  const refused = (error: unknown) => {
    const code = codeOf(error);
    track("visit_error", { property: property.slug, code });
    if (code === "slot_taken" || code === "slot") { setStart(null); availability.reload(); return fail({ slot: t.form.errors.taken }); }
    if (code === "name" || code === "phone" || code === "email") return fail({ [code]: t.form.errors[code] });
    // the chat's conversation was erased or is no longer readable meanwhile: nothing was booked — the form asks for the contacts
    if (code === "contact_needed") { setKnown(null); return setNotice(t.remote.contactNeeded); }
    if (code === "state") return setNotice(t.remote.state);
    if (code === "rate") return setNotice(t.remote.rate);
    if (code === "challenge_failed" || code === "challenge") return setNotice(t.remote.challenge);
    setNotice(t.remote.offline);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "").trim();
    const found: Record<string, string> = {};
    if (!slot) found.slot = t.form.errors.slot;
    if (!moving) {
      // name, phone and e-mail are required (the chat's rule) — unless they come from the chat's conversation
      if (!fromChat) {
        if (!nameOk(get("name"))) found.name = t.form.errors.name;
        if (!phoneOk(get("phone"))) found.phone = t.form.errors.phone;
        if (!emailOk(get("email"))) found.email = t.form.errors.email;
      }
    }
    if (Object.keys(found).length || !slot) return fail(found);
    setErrors({});
    setNotice("");
    setSending(true);
    try {
      if (moving) {
        const visit = await visitorApi.move(moving.key.id, moving.key.token, slot.startUtc);
        track("visit_move", { property: property.slug });
        return onBooked(moving.key, visit);
      }
      const proof = challengeRef.current ? await challenge(challengeRef.current, locale) : undefined;
      const clientId = (attempts.current[slot.startUtc] ??= randomKey());
      // EITHER the chat's conversation (the server reads the contacts from it) OR the typed contacts — never both (Codex P1-01)
      const who = known ? { conversation: known.conversation } : { name: get("name"), phone: get("phone"), email: get("email") };
      // OWNER «MOSCOVA 9 — ONLINE BOOKING»: the configuration the visitor named, first in the comment (the employee reads it in the visit's card)
      const chosen = configs.find((item) => item === get("config"));
      const note = [chosen ? `${t.form.config}: ${t.form.configs[chosen]}.` : "", get("note")].filter(Boolean).join("\n").slice(0, 600);
      const made = await visitorApi.request({ property: property.slug, start: slot.startUtc, ...who, company: get("company"), note, locale: language, source, clientId, challenge: proof, website: get("website") });
      // after the server's answer only: `confirmed` is what the analytics counts; `lead` — the contacts were typed here, not taken from the
      // chat; `reg` — the one-way mark of the registered request (a repeated send returns the same request and is counted once)
      track("visit_request", { property: property.slug, source, confirmed: true, lead: !known, reg: registrationKey(made.id) });
      onBooked({ id: made.id, token: made.token }, null);
    } catch (error) {
      refused(error);
    } finally {
      setSending(false);
    }
  };

  const errorKeys = Object.keys(errors).filter((name) => errors[name]);
  return (
    <form className="vp-form" noValidate onSubmit={onSubmit} aria-busy={sending || undefined}>
      {moving ? <p className="vp-moving" role="status">{t.status.moving}</p> : null}
      {notice ? <div className="vp-errors" role="alert"><p>{notice}</p>{notice === t.remote.offline || notice === t.remote.rate ? contact : null}</div> : null}
      {errorKeys.length ? (
        <div className="vp-errors" ref={errorRef} tabIndex={-1} role="alert">
          <p>{t.form.errors.summary}</p>
          <ul>{errorKeys.map((name) => <li key={name}><a href={`#${id(name === "slot" ? "date" : name)}`}>{errors[name]}</a></li>)}</ul>
        </div>
      ) : null}

      <section className="vp-step" id={id("date")} aria-labelledby={id("date-h")}>
        <h2 className="vp-step__title" id={id("date-h")}><span className="vp-step__n">01</span>{t.steps.date}</h2>
        {any ? (
          <>
            <Calendar start={start} today={today} last={last} open={open} selected={date} intl={intl} labels={t.calendar} onStart={setStartView} onSelect={pickDate} />
            <p className="vp-note">{t.calendar.legend}</p>
          </>
        ) : (
          <>
            <p className="vp-empty">{t.calendar.empty.replace("{n}", String(data.horizonDays))}</p>
            {contact}
          </>
        )}
      </section>

      {/* P2-UX-001: with no bookable interval the time step and the request form are not shown — only the telephone and e-mail above;
          a form that cannot be sent never looks active */}
      {any || moving ? (
      <section className="vp-step" id={id("time")} aria-labelledby={id("time-h")}>
        <h2 className="vp-step__title" id={id("time-h")}><span className="vp-step__n">02</span>{t.steps.time}</h2>
        {!date ? <p className="vp-empty">{t.slots.pick}</p> : slots.length ? <SlotList slots={slots} selected={slot?.startUtc ?? null} onSelect={pickSlot} /> : <p className="vp-empty">{t.slots.none}</p>}
        <p className={`vp-chosen${slot ? " is-set" : ""}`} aria-live="polite">
          {slot && date ? <><span>{t.slots.selected}</span><b>{formatDay(date, intl)} · {slot.time}–{slot.endTime}</b><span>{fill(t.facts.duration, { n: minutes })} · {t.slots.zone}</span></> : null}
        </p>
      </section>
      ) : null}

      {moving ? (
        <div className="vp-submit">
          <button type="submit" className="btn vp-btn" disabled={!slot || sending}><span>{sending ? t.remote.sending : t.status.moveSubmit}</span></button>
          <button type="button" className="vp-text" onClick={onKeep}>{t.status.keep}</button>
        </div>
      ) : !any ? null : (
        <section className="vp-step" aria-labelledby={id("contact-h")}>
          <h2 className="vp-step__title" id={id("contact-h")}><span className="vp-step__n">03</span>{t.steps.contact}</h2>
          <div className="vp-fields">
            {fromChat && known ? (
              <div className="vp-field vp-field--full vp-known">
                <p>{t.form.known}</p>
                <p className="vp-known__value"><b>{known.masked.name}</b> · {known.masked.phone} · {known.masked.email}</p>
                <button type="button" className="vp-text" onClick={() => setKnown(null)}>{t.form.knownEdit}</button>
              </div>
            ) : (
              <>
                <Field id={id("name")} name="name" label={t.form.name} required autoComplete="name" error={errors.name} />
                <Field id={id("phone")} name="phone" label={t.form.phone} required type="tel" autoComplete="tel" error={errors.phone} />
                <Field id={id("email")} name="email" label={t.form.email} required type="email" autoComplete="email" error={errors.email} />
              </>
            )}
            {configs.length ? (
              <fieldset className="vp-field vp-field--full vp-lang vp-config">
                <legend>{t.form.config} <span className="vp-field__hint">{t.form.optional}</span></legend>
                <div className="vp-lang__row">
                  {configs.map((item) => (
                    <label key={item} className="vp-lang__item"><input type="radio" name="config" value={item} defaultChecked={item === preset} /><span>{t.form.configs[item]}</span></label>
                  ))}
                </div>
              </fieldset>
            ) : null}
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
          {/* the challenge of the server (Cloudflare Turnstile, shown only when it needs the visitor); a hidden field the people never fill */}
          <div className="vp-challenge" ref={challengeRef} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="vp-trap" />
          <PrivacyNotice t={t} locale={locale} />
          {/* the request in one look before it is sent: the object, the day, the exact time, the duration */}
          {slot && date ? (
            <div className="vp-summary" aria-live="polite">
              <span className="vp-summary__k">{t.slots.summary}</span>
              <b className="vp-summary__obj">{property.name}</b>
              <span className="vp-summary__when">{formatDay(date, intl)} · {slot.time}–{slot.endTime}</span>
              <span className="vp-summary__note">{fill(t.facts.duration, { n: minutes })} · {t.slots.zone}</span>
            </div>
          ) : null}
          <div className="vp-submit">
            <button type="submit" className="btn vp-btn" disabled={sending}><span>{sending ? t.remote.sending : t.form.submit}</span></button>
            <p className="vp-note">{t.form.after}</p>
          </div>
        </section>
      )}
    </form>
  );
}
