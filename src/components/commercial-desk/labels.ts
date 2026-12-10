import { useMemo } from "react";
import type { DemoClient, DemoVisit, DeskState } from "@/components/visit-planner/store";
import { addDays, toZoned, type LocalDate } from "@/lib/visits/engine";
import { useDeskText, type DeskText } from "@/components/commercial-desk/i18n";
import { personName, serverText, type Lang } from "@/components/commercial-desk/server-text";

/**
 * COMMERCIAL DESK — the formatters of the cabinet in its interface language (OWNER «PREMIUM REAL ESTATE WORKSPACE» §5 + §16): dates,
 * times, relative days, durations and the names of people. Every instant is shown in the property's time zone; figures use the
 * language's own separators.
 */
const utc = (date: LocalDate) => { const [y, m, d] = date.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const propertyLabel: Record<string, string> = { "moscova-20": "Moscova 20", "moscova-9": "Moscova 9", "dacia-31": "Dacia 31", "creanga-78": "Creangă 78" };
export const propertyName = (id: string) => propertyLabel[id] ?? id;

export const whenOf = (state: DeskState, visit: DemoVisit) => {
  const start = toZoned(visit.startUtc, state.config.timezone);
  return { date: start.date, time: start.time, end: toZoned(visit.endUtc, state.config.timezone).time };
};
export const clientTitle = (client: DemoClient) => (client.company ? `${client.name} · ${client.company}` : client.name);
/** legal forms are not a name: «SRL «Alfa Group»» reads AG, «Î.I. "Moraru"» reads M (used only when another word exists) */
const LEGAL_FORMS = new Set(["srl", "sa", "ii", "îi", "ics", "llc", "ltd", "gmbh", "ооо", "оао", "зао", "ао", "ип"]);

/**
 * two letters for an avatar — the person's or the company's initials. Words are letters and digits only, so a quote or a bracket is
 * never taken for a letter («Trans Service» → TS); an apostrophe inside a name stays in it (О'Нил Джон → ОД); a dotted legal form
 * (S.R.L., Î.I.) is read as one word.
 */
export const initialsOf = (text: string) => {
  const words = text
    .replace(/(^|[^\p{L}\p{N}])((?:\p{L}\.){2,})/gu, (_, before: string, abbr: string) => before + abbr.replace(/\./g, ""))
    .split(/[^\p{L}\p{N}'’]+/u)
    .map((word) => word.replace(/^['’]+|['’]+$/g, ""))
    .filter(Boolean);
  const named = words.filter((word) => !LEGAL_FORMS.has(word.toLowerCase()));
  return (named.length ? named : words).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("") || "·";
};

export type Fmt = ReturnType<typeof makeFmt>;

export function makeFmt(t: DeskText) {
  const intl = t.intl;
  const lang: Lang = intl.startsWith("ro") ? "ro" : intl.startsWith("en") ? "en" : "ru";
  const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl, { ...options, timeZone: "UTC" });
  const short = fmt({ weekday: "short", day: "numeric", month: "long" });
  const long = fmt({ weekday: "long", day: "numeric", month: "long" });
  const numeric = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
  const dayMonth = fmt({ day: "numeric", month: "long" });
  const number = new Intl.NumberFormat(intl);
  const rel = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
  const dayShort = (date: LocalDate) => short.format(utc(date));
  const dayLong = (date: LocalDate) => cap(long.format(utc(date)));
  const dayNumeric = (date: LocalDate) => numeric.format(utc(date));
  /** «сегодня», «завтра», «вчера» or the short date — in the property's time zone */
  const dayRelative = (date: LocalDate, today: LocalDate) => (date === today ? t.common.today : date === addDays(today, 1) ? t.common.tomorrow : date === addDays(today, -1) ? t.common.yesterday : dayShort(date));
  return {
    t,
    intl,
    lang,
    /** a sentence the server or the transport wrote, in the interface language (a person's own text unchanged) */
    server: (text: string) => serverText(text, lang),
    /** a person's name — the server's default «Сотрудник» / «Администратор» in the interface language */
    person: (name: string) => personName(name, lang),
    number: (value: number) => number.format(value),
    dayShort,
    dayLong,
    dayNumeric,
    dayRelative,
    dayMonth: (date: LocalDate) => dayMonth.format(utc(date)).replace(/\.$/, ""),
    /** an instant as «27.11.2026, 10:42» in the property's time zone */
    stamp: (state: DeskState, ms: number) => { const z = toZoned(ms, state.config.timezone); return `${dayNumeric(z.date)}, ${z.time}`; },
    /** an instant as «10:42» today, «вчера, 10:42» or «3 дек., 10:42» */
    clock: (state: DeskState, ms: number, today: LocalDate) => { const z = toZoned(ms, state.config.timezone); return z.date === today ? z.time : `${dayRelative(z.date, today)}, ${z.time}`; },
    /** «5 минут назад», «2 часа назад», «3 дня назад» — how long a client has waited */
    ago: (ms: number, now: number) => {
      const minutes = Math.round((ms - now) / 60_000);
      if (Math.abs(minutes) < 60) return rel.format(minutes, "minute");
      const hours = Math.round(minutes / 60);
      if (Math.abs(hours) < 24) return rel.format(hours, "hour");
      return rel.format(Math.round(hours / 24), "day");
    },
    staffName: (state: DeskState, id: string | null) => (id === "client" ? t.common.client : id === "system" ? t.common.system : state.staff.find((person) => person.id === id)?.name ? personName(state.staff.find((person) => person.id === id)?.name ?? "", lang) : t.common.notAssigned),
    rolesLabel: (roles: readonly string[]) => roles.map((role) => t.role[role as keyof DeskText["role"]] ?? role).join(" · "),
    percent: (value: number) => `${Math.round(value * 100)} %`,
    minutes: (value: number | null) => (value === null ? "—" : value < 90 ? t.common.minutes(value) : t.common.hours((value / 60).toFixed(1).replace(".", intl === "en-GB" ? "." : ","))),
  };
}

/** the formatters of the cabinet in the current interface language */
export function useFmt(): Fmt {
  const t = useDeskText();
  return useMemo(() => makeFmt(t), [t]);
}
