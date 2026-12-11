"use client";

import "@/components/commercial-desk/proto-assignments.css";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { BarList, FunnelChart, type BarRow, type FunnelStage } from "@/components/commercial-desk/charts";
import { funnelRows, type FunnelView } from "@/components/commercial-desk/funnel";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, DueField, EmptyState, Field, FileField, FormActions, PrototypeMark, useUnsavedGuard, type DataColumn, type DataSort } from "@/components/commercial-desk/kit-v2";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { LaneChip, OpportunityDrawer, placeOf } from "@/components/commercial-desk/opportunities";
import { useAssignmentsText, type AssignmentsText } from "@/components/commercial-desk/proto-assignments-text";
import { Chip, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { toZoned } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «ПОРУЧЕНИЯ РУКОВОДИТЕЛЯ» in «Задачи» (prototype; OWNER requirement 11.12.2026). Not a second task system: a part of
 * the existing «Задачи» section (tasks.tsx → the part switch «Задачи | Поручения | Согласования», demonstration cabinet only).
 *
 * A standalone commercial assignment that is not tied to an existing client or negotiation («find the promising pizzeria chains, reach
 * the people responsible for their expansion and start negotiations for Moscova 20»): the head (administrator or management — the
 * PROPOSED right «give assignments»; the server has no such right yet) sets a goal, a description, a property, a priority, a due date,
 * measurable completion criteria and a quantitative plan, and gives it to an employee or to a department with one person responsible for
 * the result. The employee accepts it, records interim results (each may add to the plan's figures and carry a confirmation file), links
 * the companies found and the funnel's opportunities, and submits the result; the head accepts it or returns it for rework with a
 * mandatory remark. Statuses: поставлена · принята · в работе · на проверке · на доработке · принята руководителем · отменена; overdue is
 * read from the due date, never typed. The Telegram notifications (new assignment · deadline · remark, with «Deschide în Commercial
 * Desk») are a PREVIEW — nothing is sent. Every figure opens the filtered list.
 *
 * Demonstration only: test data in React state (nothing is saved), imported through prototypes.tsx — the production edition aliases it
 * to a stub (next.config.ts). The linked opportunities are the seed's TEST opportunities (funnelRows), opened in the funnel's own card.
 */

const DAY = 86_400_000;
const HOUR = 3_600_000;

type Status = "assigned" | "accepted" | "in_progress" | "review" | "rework" | "done" | "cancelled";
const STATUSES: readonly Status[] = ["assigned", "accepted", "in_progress", "review", "rework", "done", "cancelled"];
const ACTIVE: ReadonlySet<Status> = new Set<Status>(["assigned", "accepted", "in_progress", "rework"]);
const WORKING: ReadonlySet<Status> = new Set<Status>(["accepted", "in_progress", "rework"]);
const FINAL: ReadonlySet<Status> = new Set<Status>(["done", "cancelled"]);
type Priority = "high" | "normal" | "low";
const PRIORITIES: readonly Priority[] = ["high", "normal", "low"];
type Dept = "commercial" | "marketing" | "technical";
const DEPTS: readonly Dept[] = ["commercial", "marketing", "technical"];
type MetricKind = "found" | "contacts" | "talks" | "viewings" | "offers" | "other";
const METRIC_KINDS: readonly MetricKind[] = ["found", "contacts", "talks", "viewings", "offers", "other"];
/** the commercial result the head reads across assignments: companies found → decision-maker contacts → negotiations started */
const RESULT_KINDS = ["found", "contacts", "talks"] as const;
type ResultKind = (typeof RESULT_KINDS)[number];

/** a text in both interface languages (the demonstration); an assignment typed in the Desk keeps the author's words in both */
type L = { ro: string; ru: string };
const same = (text: string): L => ({ ro: text, ru: text });

type Metric = { id: string; kind: MetricKind; label?: L; plan: number; fact: number };
/** a measurable criterion; tied to a plan figure it is met when the figure reaches its plan (no text = the figure and its plan) */
type Criterion = { text: L | null; metricId?: string };
type Result = { id: string; at: number; by: string; text: L; adds: Record<string, number>; file?: string };
type Doc = { id: string; name: string; kind: "doc" | "proof"; at: number; by: string };
type Company = { id: string; name: L; stage: "found" | "contact" | "talks"; role?: L };
type EventKind = "created" | "accepted" | "started" | "result" | "submitted" | "returned" | "approved" | "cancelled";
type Event = { id: string; at: number; by: string; kind: EventKind; to: Status; note?: L };
type Assignment = {
  id: string; code: string; title: L; goal: L; description: L;
  /** the department it was given to (null = given to the person directly); the person answers for the result in both cases */
  dept: Dept | null; personId: string; byId: string;
  propertyId: string | null; priority: Priority; createdAt: number; due: number; status: Status;
  criteria: Criterion[]; metrics: Metric[]; results: Result[]; docs: Doc[]; companies: Company[]; opportunityIds: string[]; history: Event[];
  submittedAt: number | null; closedAt: number | null; remark: L | null;
};

/* ================================ the demonstration's assignments (TEST · DEMO, around today) ================================ */

function seedAssignments(now: number): Assignment[] {
  let seq = 0;
  const id = (prefix: string) => `${prefix}-${(seq += 1)}`;
  const ev = (at: number, by: string, kind: EventKind, to: Status, note?: L): Event => ({ id: id("ev"), at, by, kind, to, note });
  const m = (kind: MetricKind, plan: number, fact: number, label?: L): Metric => ({ id: id("m"), kind, plan, fact, label });
  const company = (ru: string, ro: string, stage: Company["stage"], role?: L): Company => ({ id: id("co"), name: { ru, ro }, stage, role });
  const dm = { ru: "Директор по развитию", ro: "Director de dezvoltare" };
  const owner = { ru: "Совладелец", ro: "Coproprietar" };
  const ops = { ru: "Руководитель открытий", ro: "Responsabil de deschideri" };

  // 1 · the OWNER's example: pizzeria chains for Moscova 20 — in progress
  const p = [m("found", 15, 9), m("contacts", 10, 4), m("talks", 5, 1)];
  const a1: Assignment = {
    id: "asg-1", code: "041", priority: "high", dept: "commercial", personId: "s-m1", byId: "s-mgmt", propertyId: "moscova-20",
    title: { ru: "ТЕСТ · Сети пиццерий для Moscova 20", ro: "TEST · Lanțuri de pizzerii pentru Moscova 20" },
    goal: { ru: "Найти перспективные сети пиццерий, выйти на ответственных за их развитие, получить деловые контакты и начать переговоры по Moscova 20.", ro: "Identificarea lanțurilor de pizzerii cu perspectivă, a responsabililor de dezvoltarea lor, obținerea contactelor de afaceri și începerea negocierilor pentru Moscova 20." },
    description: { ru: "Сети от трёх точек в Кишинёве, которые открывают новые адреса. Нужны должность и рабочий контакт ответственного за экспансию. Предлагаем первый этаж с витринами на бульвар; нижний уровень под кухню — только после технической проверки вытяжки.", ro: "Lanțuri cu cel puțin trei localuri în Chișinău care deschid adrese noi. Sunt necesare funcția și contactul de serviciu al responsabilului de expansiune. Propunem parterul cu vitrine spre bulevard; nivelul inferior pentru bucătărie — doar după verificarea tehnică a ventilației." },
    createdAt: now - 8 * DAY, due: now + 9 * DAY, status: "in_progress",
    criteria: [
      { text: { ru: "15 сетей в списке — с адресами и форматом", ro: "15 lanțuri în listă — cu adrese și format" }, metricId: p[0].id },
      { text: { ru: "10 контактов лиц, принимающих решения: должность и рабочий контакт", ro: "10 contacte ale decidenților: funcția și contactul de serviciu" }, metricId: p[1].id },
      { text: { ru: "5 начатых переговоров, внесённых в коммерческую воронку", ro: "5 negocieri începute, introduse în pâlnia comercială" }, metricId: p[2].id },
      { text: { ru: "Список сетей приложен к поручению", ro: "Lista lanțurilor este atașată la însărcinare" } },
    ],
    metrics: p,
    results: [
      { id: id("r"), at: now - 6 * DAY, by: "s-m1", text: { ru: "Первый список: 6 сетей с тремя и более точками в Кишинёве.", ro: "Prima listă: 6 lanțuri cu trei sau mai multe localuri în Chișinău." }, adds: { [p[0].id]: 6 }, file: "DEMO_lanturi-pizzerii_lista_v1.xlsx" },
      { id: id("r"), at: now - 3 * DAY, by: "s-m1", text: { ru: "Ещё 3 сети; найдены директора по развитию в двух из них.", ro: "Încă 3 lanțuri; identificați directorii de dezvoltare la două dintre ele." }, adds: { [p[0].id]: 3, [p[1].id]: 2 } },
      { id: id("r"), at: now - 1 * DAY, by: "s-m1", text: { ru: "Встреча с сетью «Пример-2»: интересен первый этаж, просят планы и условия.", ro: "Întâlnire cu lanțul «Exemplu-2»: interesat de parter, solicită planurile și condițiile." }, adds: { [p[1].id]: 2, [p[2].id]: 1 }, file: "DEMO_intalnire_Exemplu-2_confirmare.pdf" },
    ],
    docs: [
      { id: id("d"), name: "DEMO_lanturi-pizzerii_lista_v2.xlsx", kind: "doc", at: now - 3 * DAY, by: "s-m1" },
      { id: id("d"), name: "DEMO_intalnire_Exemplu-2_confirmare.pdf", kind: "proof", at: now - 1 * DAY, by: "s-m1" },
    ],
    companies: [
      company("DEMO · Сеть пиццерий «Пример-1»", "DEMO · Lanț de pizzerii «Exemplu-1»", "contact", dm),
      company("DEMO · Сеть пиццерий «Пример-2»", "DEMO · Lanț de pizzerii «Exemplu-2»", "talks", owner),
      company("DEMO · Сеть пиццерий «Пример-3»", "DEMO · Lanț de pizzerii «Exemplu-3»", "found"),
      company("DEMO · Сеть пиццерий «Пример-4»", "DEMO · Lanț de pizzerii «Exemplu-4»", "contact", dm),
    ],
    opportunityIds: [],
    history: [ev(now - 8 * DAY, "s-mgmt", "created", "assigned"), ev(now - 8 * DAY + 3 * HOUR, "s-m1", "accepted", "accepted"), ev(now - 6 * DAY, "s-m1", "started", "in_progress")],
    submittedAt: null, closedAt: null, remark: null,
  };

  // 2 · pharmacy chains — submitted, waiting for the head's decision
  const f = [m("found", 8, 8), m("contacts", 5, 5), m("talks", 3, 2)];
  const a2: Assignment = {
    id: "asg-2", code: "038", priority: "normal", dept: null, personId: "s-m1", byId: "s-admin", propertyId: "moscova-20",
    title: { ru: "ТЕСТ · Аптечные сети для Moscova 20", ro: "TEST · Rețele de farmacii pentru Moscova 20" },
    goal: { ru: "Предложить первый этаж Moscova 20 аптечным сетям, которые расширяются в секторе Рышкань.", ro: "Propunerea parterului Moscova 20 rețelelor de farmacii care se extind în sectorul Rîșcani." },
    description: { ru: "Сети, которым нужен отдельный вход с улицы и витрина. Пройти всех крупных операторов, зафиксировать ответственных за открытия и их интерес к адресу.", ro: "Rețele care au nevoie de intrare separată din stradă și de vitrină. Contactați toți operatorii mari, notați responsabilii de deschideri și interesul lor pentru adresă." },
    createdAt: now - 12 * DAY, due: now + 1 * DAY, status: "review",
    criteria: [
      { text: { ru: "8 сетей в списке", ro: "8 rețele în listă" }, metricId: f[0].id },
      { text: { ru: "5 контактов ЛПР", ro: "5 contacte cu decidenții" }, metricId: f[1].id },
      { text: { ru: "3 начатых переговора", ro: "3 negocieri începute" }, metricId: f[2].id },
    ],
    metrics: f,
    results: [
      { id: id("r"), at: now - 9 * DAY, by: "s-m1", text: { ru: "Пройдены 5 сетей; в двух ответили отделы развития.", ro: "Contactate 5 rețele; la două au răspuns departamentele de dezvoltare." }, adds: { [f[0].id]: 5, [f[1].id]: 2 } },
      { id: id("r"), at: now - 5 * DAY, by: "s-m1", text: { ru: "Ещё 3 сети и 3 контакта ЛПР; сеть «Образец-Фарм» внесена в воронку.", ro: "Încă 3 rețele și 3 contacte cu decidenții; rețeaua «Образец-Фарм» a fost introdusă în pâlnie." }, adds: { [f[0].id]: 3, [f[1].id]: 3, [f[2].id]: 1 } },
      { id: id("r"), at: now - 1 * DAY, by: "s-m1", text: { ru: "Вторые переговоры: сеть просит планы первого этажа.", ro: "A doua negociere: rețeaua solicită planurile parterului." }, adds: { [f[2].id]: 1 }, file: "DEMO_farmacii_rezumat.pdf" },
    ],
    docs: [{ id: id("d"), name: "DEMO_farmacii_rezumat.pdf", kind: "proof", at: now - 1 * DAY, by: "s-m1" }],
    companies: [
      company("DEMO · Аптечная сеть «Пример-А»", "DEMO · Rețea de farmacii «Exemplu-A»", "contact", ops),
      company("DEMO · Аптечная сеть «Пример-Б»", "DEMO · Rețea de farmacii «Exemplu-B»", "talks", dm),
    ],
    opportunityIds: ["op-c-23"],
    history: [
      ev(now - 12 * DAY, "s-admin", "created", "assigned"), ev(now - 11 * DAY, "s-m1", "accepted", "accepted"), ev(now - 9 * DAY, "s-m1", "started", "in_progress"),
      ev(now - 3 * HOUR, "s-m1", "submitted", "review", { ru: "План по сетям и контактам выполнен; третьи переговоры назначены на следующую неделю.", ro: "Planul pentru rețele și contacte este îndeplinit; a treia negociere este programată săptămâna viitoare." }),
    ],
    submittedAt: now - 3 * HOUR, closedAt: null, remark: null,
  };

  // 3 · producers' own retail — returned for rework with the head's remark
  const r = [m("found", 6, 6), m("contacts", 4, 2), m("viewings", 2, 1)];
  const remark3 = { ru: "Добавьте должности и контакты ЛПР по каждой компании и подтверждение просмотра с молочным заводом.", ro: "Adăugați funcțiile și contactele decidenților pentru fiecare companie și confirmarea vizionării cu fabrica de lactate." };
  const a3: Assignment = {
    id: "asg-3", code: "036", priority: "high", dept: null, personId: "s-m2", byId: "s-admin", propertyId: "moscova-20",
    title: { ru: "ТЕСТ · Производители: фирменная розница на Moscova 20", ro: "TEST · Producători: magazin de brand la Moscova 20" },
    goal: { ru: "Найти производителей, которым нужен собственный магазин, и довести двоих до просмотра.", ro: "Identificarea producătorilor care au nevoie de un magazin propriu și aducerea a doi dintre ei la vizionare." },
    description: { ru: "Производители продуктов и товаров для дома, которые продают через сети и хотят собственную точку. Показываем оба уровня и витрины.", ro: "Producători de alimente și produse pentru casă care vând prin rețele și își doresc un punct propriu. Prezentăm ambele niveluri și vitrinele." },
    createdAt: now - 14 * DAY, due: now + 3 * DAY, status: "rework",
    criteria: [
      { text: { ru: "6 производителей в списке", ro: "6 producători în listă" }, metricId: r[0].id },
      { text: { ru: "4 контакта ЛПР с должностями", ro: "4 contacte cu decidenții, cu funcții" }, metricId: r[1].id },
      { text: { ru: "2 проведённых просмотра с подтверждением", ro: "2 vizionări efectuate, cu confirmare" }, metricId: r[2].id },
    ],
    metrics: r,
    results: [
      { id: id("r"), at: now - 11 * DAY, by: "s-m2", text: { ru: "Список из 6 производителей; молочный завод заинтересован в собственной точке.", ro: "Listă de 6 producători; fabrica de lactate este interesată de un punct propriu." }, adds: { [r[0].id]: 6, [r[1].id]: 2 } },
      { id: id("r"), at: now - 4 * DAY, by: "s-m2", text: { ru: "Просмотр с молочным заводом проведён: оба уровня и витрины.", ro: "Vizionarea cu fabrica de lactate a avut loc: ambele niveluri și vitrinele." }, adds: { [r[2].id]: 1 } },
    ],
    docs: [{ id: id("d"), name: "DEMO_producatori_lista.xlsx", kind: "doc", at: now - 11 * DAY, by: "s-m2" }],
    companies: [
      company("DEMO · Кондитерская фабрика «Пример»", "DEMO · Fabrica de cofetărie «Exemplu»", "found"),
      company("DEMO · Производитель текстиля «Пример»", "DEMO · Producător de textile «Exemplu»", "contact", dm),
    ],
    opportunityIds: ["op-c-24"],
    history: [
      ev(now - 14 * DAY, "s-admin", "created", "assigned"), ev(now - 13 * DAY, "s-m2", "accepted", "accepted"), ev(now - 11 * DAY, "s-m2", "started", "in_progress"),
      ev(now - 2 * DAY, "s-m2", "submitted", "review", { ru: "Список и первый просмотр — готово.", ro: "Lista și prima vizionare — gata." }),
      ev(now - 1 * DAY, "s-admin", "returned", "rework", remark3),
    ],
    submittedAt: now - 2 * DAY, closedAt: null, remark: remark3,
  };

  // 4 · fitness studios for Dacia 31 — overdue (the due date has passed, the result is not submitted)
  const s = [m("found", 8, 3), m("contacts", 5, 1), m("viewings", 2, 0)];
  const a4: Assignment = {
    id: "asg-4", code: "033", priority: "normal", dept: "commercial", personId: "s-m1", byId: "s-mgmt", propertyId: "dacia-31",
    title: { ru: "ТЕСТ · Студии фитнеса и спорта для Dacia 31", ro: "TEST · Studiouri de fitness și sport pentru Dacia 31" },
    goal: { ru: "Найти студии фитнеса, которым нужно 150–300 м², и пригласить их на просмотр Dacia 31.", ro: "Identificarea studiourilor de fitness care au nevoie de 150–300 m² și invitarea lor la vizionarea Dacia 31." },
    description: { ru: "Студии и школы спорта, которые ищут второй зал. Технические требования (душевые, вентиляция) проверяем вместе с техническим директором.", ro: "Studiouri și școli de sport care caută a doua sală. Cerințele tehnice (dușuri, ventilație) le verificăm împreună cu directorul tehnic." },
    createdAt: now - 20 * DAY, due: now - 2 * DAY, status: "in_progress",
    criteria: [
      { text: { ru: "8 студий в списке", ro: "8 studiouri în listă" }, metricId: s[0].id },
      { text: { ru: "5 контактов ЛПР", ro: "5 contacte cu decidenții" }, metricId: s[1].id },
      { text: { ru: "2 просмотра Dacia 31", ro: "2 vizionări la Dacia 31" }, metricId: s[2].id },
    ],
    metrics: s,
    results: [{ id: id("r"), at: now - 15 * DAY, by: "s-m1", text: { ru: "Три студии; одна ищет второй зал — внесена в воронку.", ro: "Trei studiouri; unul caută a doua sală — introdus în pâlnie." }, adds: { [s[0].id]: 3, [s[1].id]: 1 } }],
    docs: [],
    companies: [company("DEMO · Студия йоги «Пример»", "DEMO · Studio de yoga «Exemplu»", "found"), company("DEMO · Школа единоборств «Пример»", "DEMO · Școală de arte marțiale «Exemplu»", "found")],
    opportunityIds: ["op-c-25"],
    history: [ev(now - 20 * DAY, "s-mgmt", "created", "assigned"), ev(now - 19 * DAY, "s-m1", "accepted", "accepted"), ev(now - 15 * DAY, "s-m1", "started", "in_progress")],
    submittedAt: null, closedAt: null, remark: null,
  };

  // 5 · retail chains for Moscova 9 — accepted by the head
  const t = [m("found", 10, 11), m("contacts", 6, 6), m("talks", 2, 2)];
  const a5: Assignment = {
    id: "asg-5", code: "029", priority: "normal", dept: null, personId: "s-m1", byId: "s-admin", propertyId: "moscova-9",
    title: { ru: "ТЕСТ · Сети одежды и кофейни для Moscova 9", ro: "TEST · Rețele de îmbrăcăminte și cafenele pentru Moscova 9" },
    goal: { ru: "Собрать интерес торговых сетей к Moscova 9 и довести двух до коммерческого предложения.", ro: "Colectarea interesului rețelelor comerciale pentru Moscova 9 și aducerea a două până la oferta comercială." },
    description: { ru: "Сети одежды, обуви и кофейни, которые ищут вторую точку в секторе Рышкань.", ro: "Rețele de îmbrăcăminte, încălțăminte și cafenele care caută al doilea punct în sectorul Rîșcani." },
    createdAt: now - 30 * DAY, due: now - 3 * DAY, status: "done",
    criteria: [
      { text: { ru: "10 сетей в списке", ro: "10 rețele în listă" }, metricId: t[0].id },
      { text: { ru: "6 контактов ЛПР", ro: "6 contacte cu decidenții" }, metricId: t[1].id },
      { text: { ru: "2 сети на этапе коммерческого предложения", ro: "2 rețele în etapa ofertei comerciale" }, metricId: t[2].id },
    ],
    metrics: t,
    results: [
      { id: id("r"), at: now - 24 * DAY, by: "s-m1", text: { ru: "11 сетей в списке, 4 контакта ЛПР.", ro: "11 rețele în listă, 4 contacte cu decidenții." }, adds: { [t[0].id]: 11, [t[1].id]: 4 } },
      { id: id("r"), at: now - 12 * DAY, by: "s-m1", text: { ru: "Сеть одежды получила коммерческое предложение; сеть кофеен — на просмотре.", ro: "Rețeaua de îmbrăcăminte a primit oferta comercială; rețeaua de cafenele — la vizionare." }, adds: { [t[1].id]: 2, [t[2].id]: 2 }, file: "DEMO_Moscova9_oferta_trimisa.pdf" },
    ],
    docs: [
      { id: id("d"), name: "DEMO_retele_Moscova9_lista.xlsx", kind: "doc", at: now - 24 * DAY, by: "s-m1" },
      { id: id("d"), name: "DEMO_Moscova9_oferta_trimisa.pdf", kind: "proof", at: now - 12 * DAY, by: "s-m1" },
    ],
    companies: [company("DEMO · Сеть обуви «Пример»", "DEMO · Rețea de încălțăminte «Exemplu»", "contact", ops)],
    opportunityIds: ["op-c-26", "op-c-11"],
    history: [
      ev(now - 30 * DAY, "s-admin", "created", "assigned"), ev(now - 29 * DAY, "s-m1", "accepted", "accepted"), ev(now - 24 * DAY, "s-m1", "started", "in_progress"),
      ev(now - 5 * DAY, "s-m1", "submitted", "review", { ru: "План выполнен, по сетям — выше плана.", ro: "Planul este îndeplinit, la rețele — peste plan." }),
      ev(now - 4 * DAY, "s-admin", "approved", "done", { ru: "Результат принят: две сети в переговорах.", ro: "Rezultat acceptat: două rețele în negocieri." }),
    ],
    submittedAt: now - 5 * DAY, closedAt: now - 4 * DAY, remark: null,
  };

  // 6 · office companies for Dacia 31 — just set, waiting for the employee to accept it
  const o = [m("found", 12, 0), m("contacts", 8, 0), m("talks", 4, 0)];
  const a6: Assignment = {
    id: "asg-6", code: "044", priority: "normal", dept: "commercial", personId: "s-m2", byId: "s-mgmt", propertyId: "dacia-31",
    title: { ru: "ТЕСТ · Офисные компании для Dacia 31", ro: "TEST · Companii de birouri pentru Dacia 31" },
    goal: { ru: "Найти компании (IT, услуги, представительства), которым нужен офис на 100–400 м², и начать переговоры.", ro: "Identificarea companiilor (IT, servicii, reprezentanțe) care au nevoie de un birou de 100–400 m² și începerea negocierilor." },
    description: { ru: "Компании, которые растут или переезжают в 2027 году. Приоритет — тем, кому нужен этаж или блок целиком.", ro: "Companii care cresc sau se mută în 2027. Prioritate — celor care au nevoie de un etaj sau un bloc întreg." },
    createdAt: now - 2 * HOUR, due: now + 14 * DAY, status: "assigned",
    criteria: [
      { text: { ru: "12 компаний в списке", ro: "12 companii în listă" }, metricId: o[0].id },
      { text: { ru: "8 контактов ЛПР", ro: "8 contacte cu decidenții" }, metricId: o[1].id },
      { text: { ru: "4 начатых переговора", ro: "4 negocieri începute" }, metricId: o[2].id },
    ],
    metrics: o, results: [], docs: [], companies: [], opportunityIds: [],
    history: [ev(now - 2 * HOUR, "s-mgmt", "created", "assigned")],
    submittedAt: null, closedAt: null, remark: null,
  };

  // 7 · auto services — cancelled by the head (not a target format)
  const c = [m("found", 5, 1), m("contacts", 3, 1), m("talks", 2, 0)];
  const a7: Assignment = {
    id: "asg-7", code: "031", priority: "low", dept: null, personId: "s-m2", byId: "s-admin", propertyId: "dacia-31",
    title: { ru: "ТЕСТ · Автосервисы для Dacia 31", ro: "TEST · Service-uri auto pentru Dacia 31" },
    goal: { ru: "Проверить спрос автосервисов на помещения Dacia 31.", ro: "Verificarea cererii service-urilor auto pentru spațiile Dacia 31." },
    description: { ru: "Пробное поручение: несколько звонков, чтобы понять потребность.", ro: "Însărcinare de probă: câteva apeluri pentru a înțelege nevoia." },
    createdAt: now - 18 * DAY, due: now + 2 * DAY, status: "cancelled",
    criteria: [{ text: { ru: "5 компаний в списке", ro: "5 companii în listă" }, metricId: c[0].id }],
    metrics: c,
    results: [{ id: id("r"), at: now - 13 * DAY, by: "s-m2", text: { ru: "Нужен бокс с подъёмником и въездом — наши объекты не подходят.", ro: "Este nevoie de un box cu elevator auto și acces auto — proprietățile noastre nu corespund." }, adds: { [c[0].id]: 1, [c[1].id]: 1 } }],
    docs: [], companies: [], opportunityIds: ["op-c-27"],
    history: [
      ev(now - 18 * DAY, "s-admin", "created", "assigned"), ev(now - 17 * DAY, "s-m2", "accepted", "accepted"), ev(now - 13 * DAY, "s-m2", "started", "in_progress"),
      ev(now - 12 * DAY, "s-admin", "cancelled", "cancelled", { ru: "Нецелевой формат для наших объектов.", ro: "Format nețintă pentru proprietățile noastre." }),
    ],
    submittedAt: null, closedAt: now - 12 * DAY, remark: null,
  };

  // 8 · the technical service — accepted, the work has not started yet
  const k = [m("other", 3, 0, { ru: "Пакетов подготовлено", ro: "Pachete pregătite" })];
  const a8: Assignment = {
    id: "asg-8", code: "043", priority: "high", dept: "technical", personId: "s-ps", byId: "s-admin", propertyId: "moscova-20",
    title: { ru: "ТЕСТ · Технический пакет Moscova 20 для переговоров с сетями", ro: "TEST · Pachetul tehnic Moscova 20 pentru negocierile cu rețelele" },
    goal: { ru: "Собрать пакет для переговоров: официальные планы, электрическая мощность, вентиляция, доступ для поставок.", ro: "Pregătirea pachetului pentru negocieri: planurile oficiale, puterea electrică, ventilația, accesul pentru livrări." },
    description: { ru: "Три пакета: общепит, ритейл, клиентский сервис. Только подтверждённые данные; требования к вытяжке — после проверки концепции арендатора.", ro: "Trei pachete: alimentație publică, retail, servicii pentru clienți. Doar date confirmate; cerințele de ventilație — după verificarea conceptului chiriașului." },
    createdAt: now - 1 * DAY, due: now + 5 * DAY, status: "accepted",
    criteria: [{ text: { ru: "3 пакета — по одному на формат", ro: "3 pachete — câte unul pentru fiecare format" }, metricId: k[0].id }, { text: { ru: "Пакеты согласованы с архитектором", ro: "Pachetele sunt coordonate cu arhitectul" } }],
    metrics: k, results: [], docs: [], companies: [], opportunityIds: [],
    history: [ev(now - 1 * DAY, "s-admin", "created", "assigned"), ev(now - 20 * HOUR, "s-ps", "accepted", "accepted")],
    submittedAt: null, closedAt: null, remark: null,
  };

  return [a6, a1, a2, a3, a4, a8, a5, a7];
}

/* ================================ reading an assignment ================================ */

const sum = (list: number[]) => list.reduce((total, value) => total + value, 0);
/** the plan's completion: each figure counts up to its plan (an overfulfilled figure never hides another one's gap) */
function planOf(list: Assignment[]): { fact: number; plan: number; pct: number | null } {
  const metrics = list.flatMap((a) => a.metrics);
  const plan = sum(metrics.map((x) => x.plan));
  const fact = sum(metrics.map((x) => Math.min(x.fact, x.plan)));
  return { fact, plan, pct: plan > 0 ? (fact / plan) * 100 : null };
}
const isOverdue = (a: Assignment, now: number) => ACTIVE.has(a.status) && a.due < now;
type Deadline = "ontime" | "overdue" | "done_ontime" | "done_late";
const DEADLINES: readonly Deadline[] = ["ontime", "overdue", "done_ontime", "done_late"];
function deadlineOf(a: Assignment, now: number): Deadline | null {
  if (ACTIVE.has(a.status)) return a.due < now ? "overdue" : "ontime";
  if (a.status === "review" || a.status === "done") return (a.submittedAt ?? now) <= a.due ? "done_ontime" : "done_late";
  return null;
}
const factOf = (a: Assignment, kind: ResultKind) => sum(a.metrics.filter((x) => x.kind === kind).map((x) => x.fact));

const STATUS_TONE: Record<Status, [Tone, IconName]> = {
  assigned: ["neutral", "flag"], accepted: ["info", "check"], in_progress: ["info", "pulse"], review: ["attention", "eye"],
  rework: ["pending", "arrowLeft"], done: ["success", "checkCircle"], cancelled: ["neutral", "xCircle"],
};

/** the list’s first order (before a column is sorted): what is late, then what waits for a decision, then the work by its due date */
const ORDER: Record<Status, number> = { review: 1, rework: 2, assigned: 3, in_progress: 4, accepted: 5, done: 6, cancelled: 7 };

/** the demonstration’s record for this page view: kept while the employee moves between the parts of «Задачи» or switches the demo role; a reload starts again from the test data (nothing is saved) */
let kept: Assignment[] | null = null;

/* ===== the assignment created in «Search & Market Intelligence» (OWNER 11.12.2026): one record for both screens of the demonstration ===== */
const INTEL_ID = "asg-intel";
const INTEL_FLOW: readonly Status[] = ["assigned", "accepted", "in_progress", "review", "done"];
const INTEL_EVENT: Record<Status, EventKind> = { assigned: "created", accepted: "accepted", in_progress: "started", review: "submitted", rework: "returned", done: "approved", cancelled: "cancelled" };

/** the stage (0 … 4 of INTEL_FLOW) of that assignment in this page view; null while it has not been created */
export function intelAssignmentStage(): number | null {
  const item = kept?.find((a) => a.id === INTEL_ID);
  if (!item) return null;
  return Math.max(0, INTEL_FLOW.indexOf(item.status));
}

/** creates the assignment (stage 0) or moves it to a stage — «Задачи → Поручения» then shows the same record with the same status */
export function putIntelAssignment(input: { stage: number; now: number; title: L; text: L; criteria: L[]; personId: string; byId: string; propertyId: string | null; due: number }): void {
  const base = kept ?? seedAssignments(input.now);
  const status = INTEL_FLOW[Math.max(0, Math.min(INTEL_FLOW.length - 1, input.stage))];
  const prev = base.find((a) => a.id === INTEL_ID);
  if (prev) {
    const by = status === "done" || status === "assigned" ? input.byId : input.personId;
    const history: Event[] = [...prev.history, { id: `${INTEL_ID}-ev${prev.history.length + 1}`, at: input.now, by, kind: INTEL_EVENT[status], to: status }];
    const next: Assignment = { ...prev, status, history, submittedAt: status === "review" ? input.now : prev.submittedAt, closedAt: status === "done" ? input.now : null };
    kept = base.map((a) => (a.id === INTEL_ID ? next : a));
    return;
  }
  const item: Assignment = {
    id: INTEL_ID, code: "042", title: input.title, goal: input.text, description: input.text, dept: "commercial", personId: input.personId, byId: input.byId,
    propertyId: input.propertyId, priority: "high", createdAt: input.now, due: input.due, status: "assigned",
    criteria: input.criteria.map((text) => ({ text })), metrics: [], results: [], docs: [], companies: [], opportunityIds: [],
    history: [{ id: `${INTEL_ID}-ev1`, at: input.now, by: input.byId, kind: "created", to: "assigned" }], submittedAt: null, closedAt: null, remark: null,
  };
  kept = [item, ...base];
}

type Filters = { view: string; person: string; dept: string; property: string; deadline: string; result: string };
const NONE: Filters = { view: "", person: "", dept: "", property: "", deadline: "", result: "" };
const VIEWS = ["active", "overdue", "done30", "plan"] as const;

/* ================================ the part ================================ */

export function AssignmentsPrototype({ ctx }: { ctx: Ctx }) {
  const T = useAssignmentsText();
  const lang = useDeskLang();
  const fmt = useFmt();
  const n = useKitNumbers();
  const { state, actor } = ctx;
  const now = ctx.now;
  const tz = state.config.timezone;
  const pick = (text: L) => (lang === "ru" ? text.ru : text.ro);
  // the head: the administrator and management (the PROPOSED right «give assignments»); everyone else sees their own assignments
  const lead = actor.roles.includes("administrator") || actor.roles.includes("management");

  const [items, setItems] = useState<Assignment[]>(() => kept ?? seedAssignments(ctx.now));
  useEffect(() => { kept = items; }, [items]);
  const [filters, setFilters] = useState<Filters>(NONE);
  const [sort, setSort] = useState<DataSort | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dealId, setDealId] = useState<string | null>(null);
  const listId = useId();

  const deals = useMemo(() => funnelRows(state, now), [state, now]);
  const staffName = (id: string) => fmt.staffName(state, id);
  const deptOf = (a: Assignment): Dept => a.dept ?? (state.staff.find((person) => person.id === a.personId)?.roles.includes("specialist") ? "technical" : "commercial");
  const dayOf = (ms: number) => toZoned(ms, tz).date;
  const dateOf = (ms: number) => fmt.dayNumeric(dayOf(ms));
  const dayIndex = (ms: number) => Math.round(Date.parse(`${dayOf(ms)}T00:00:00Z`) / DAY);

  const scope = lead ? items : items.filter((a) => a.personId === actor.id);
  const matches = (a: Assignment, f: Filters) => {
    if (f.view === "active" && !ACTIVE.has(a.status)) return false;
    if (f.view === "overdue" && !isOverdue(a, now)) return false;
    if (f.view === "done30" && !(a.status === "done" && (a.closedAt ?? 0) >= now - 30 * DAY)) return false;
    if (f.view === "plan" && !(ACTIVE.has(a.status) || a.status === "review")) return false;
    if ((STATUSES as readonly string[]).includes(f.view) && a.status !== f.view) return false;
    if (f.person && a.personId !== f.person) return false;
    if (f.dept && deptOf(a) !== f.dept) return false;
    if (f.property && (a.propertyId ?? "none") !== f.property) return false;
    if (f.deadline && deadlineOf(a, now) !== f.deadline) return false;
    if (f.result && factOf(a, f.result as ResultKind) <= 0) return false;
    return true;
  };
  const rows = scope.filter((a) => matches(a, filters)).sort((x, y) => (isOverdue(x, now) ? 0 : ORDER[x.status]) - (isOverdue(y, now) ? 0 : ORDER[y.status]) || x.due - y.due);
  const filtered = Object.values(filters).some(Boolean);
  const show = (next: Partial<Filters>) => {
    setFilters({ ...NONE, ...next });
    requestAnimationFrame(() => document.getElementById(listId)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const count = (f: Partial<Filters>) => scope.filter((a) => matches(a, { ...NONE, ...f })).length;
  const planned = planOf(scope.filter((a) => ACTIVE.has(a.status) || a.status === "review"));
  const overdueCount = count({ view: "overdue" });
  const reviewCount = count({ view: "review" });

  const update = (id: string, change: (a: Assignment) => Assignment) => setItems((list) => list.map((a) => (a.id === id ? change(a) : a)));
  const open = openId ? items.find((a) => a.id === openId) ?? null : null;
  const deal = dealId ? deals.find((row) => row.id === dealId) ?? null : null;

  const columns: DataColumn<Assignment>[] = [
    {
      key: "title", label: T.table.title, primary: true, sortValue: (a) => pick(a.title),
      render: (a) => <span className="cd-asg-name"><b>{pick(a.title)}</b><span className="cd-asg-name__goal">№ {a.code} · {pick(a.goal)}</span></span>,
    },
    {
      key: "responsible", label: T.table.responsible, sortValue: (a) => staffName(a.personId),
      render: (a) => <span className="cd-asg-who"><b>{staffName(a.personId)}</b><span className="cd-asg-quiet">{T.dept[deptOf(a)]}</span></span>,
    },
    { key: "property", label: T.table.property, sortValue: (a) => (a.propertyId ? propertyName(a.propertyId) : ""), render: (a) => (a.propertyId ? <b>{propertyName(a.propertyId)}</b> : <span className="cd-asg-quiet">{T.noProperty}</span>) },
    { key: "priority", label: T.table.priority, wideOnly: true, sortValue: (a) => PRIORITIES.indexOf(a.priority), render: (a) => <PriorityTag T={T} priority={a.priority} /> },
    { key: "due", label: T.table.due, sortValue: (a) => a.due, render: (a) => <DueLine T={T} a={a} now={now} date={dateOf(a.due)} days={dayIndex(now) - dayIndex(a.due)} /> },
    { key: "status", label: T.table.status, sortValue: (a) => STATUSES.indexOf(a.status), render: (a) => <StatusChip T={T} status={a.status} /> },
    {
      key: "progress", label: T.table.progress, sortValue: (a) => planOf([a]).pct,
      render: (a) => { const p = planOf([a]); return <Meter pct={p.pct} text={p.pct === null ? T.table.noPlan : `${n.number(p.fact)} / ${n.number(p.plan)} · ${n.pct(Math.round(p.pct))}`} />; },
    },
  ];

  // the analytics of execution (the head): every row and stage opens the filtered list
  const notCancelled = scope.filter((a) => a.status !== "cancelled");
  const line = (list: Assignment[]) => T.analytics.line(list.filter((a) => ACTIVE.has(a.status)).length, list.filter((a) => isOverdue(a, now)).length, list.filter((a) => a.status === "done").length);
  const groupRows = (keyOf: (a: Assignment) => string, labelOf: (key: string) => string, field: keyof Filters): BarRow[] => {
    const groups = new Map<string, Assignment[]>();
    for (const a of notCancelled) groups.set(keyOf(a), [...(groups.get(keyOf(a)) ?? []), a]);
    return [...groups].map(([key, list]) => ({ id: key, label: labelOf(key), sublabel: line(list), value: list.length, tone: list.some((a) => isOverdue(a, now)) ? "attention" as const : undefined, onOpen: () => show({ [field]: key }) }));
  };
  const deadlineRows: BarRow[] = DEADLINES.map((key) => ({ id: key, label: T.filters.deadlines[key], value: count({ deadline: key }), tone: key === "overdue" || key === "done_late" ? "attention" as const : undefined, onOpen: () => show({ deadline: key }) }));
  const resultStages: FunnelStage[] = RESULT_KINDS.map((kind) => ({ id: kind, label: T.metric[kind], value: sum(notCancelled.map((a) => factOf(a, kind))), onOpen: () => show({ result: kind }) }));

  const options = {
    person: [...new Set(scope.map((a) => a.personId))].map((value) => ({ value, label: staffName(value) })),
    dept: DEPTS.filter((key) => scope.some((a) => deptOf(a) === key)).map((value) => ({ value, label: T.dept[value] })),
    property: [...new Set(scope.map((a) => a.propertyId ?? "none"))].map((value) => ({ value, label: value === "none" ? T.noProperty : propertyName(value) })),
  };

  const create = (a: Assignment, notify: boolean) => {
    setItems((list) => [a, ...list]);
    setCreating(false);
    setFilters(NONE);
    setNotice(notify ? T.create.done : T.create.doneQuiet);
    setOpenId(a.id);
  };

  return (
    <div className="cd-asg">
      <PageHead eyebrow={T.eyebrow} title={T.title} lead={T.lead}>
        {lead ? <button type="button" className="cd-btn is-primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /><span>{T.newOne}</span></button> : null}
      </PageHead>
      <PrototypeMark variant="band" />
      <p className="cd-asg-mode" role="note">
        <Icon name={lead ? "shield" : "user"} size={16} />
        <span><b>{lead ? T.mode.lead : T.mode.staff}</b> {T.mode.hint}{lead ? ` ${T.mode.right}` : ""}</span>
      </p>
      {notice ? (
        <p className="cd-band cd-band--ok cd-band--inline" role="status">
          <Icon name="checkCircle" size={16} /><span>{notice}</span>
          <button type="button" className="cd-iconbtn" aria-label={T.actions.close} onClick={() => setNotice(null)}><Icon name="close" size={16} /></button>
        </p>
      ) : null}

      <div className="cd-kgrid cd-asg-kpis">
        <KpiCard icon="checklist" label={T.kpi.active} value={n.number(count({ view: "active" }))} raw={count({ view: "active" })} note={T.kpiNote.active} onOpen={() => show({ view: "active" })} />
        <KpiCard icon="eye" label={T.kpi.review} value={n.number(reviewCount)} raw={reviewCount} note={T.kpiNote.review} tone={lead && reviewCount ? "attention" : undefined} onOpen={() => show({ view: "review" })} />
        <KpiCard icon="alert" label={T.kpi.overdue} value={n.number(overdueCount)} raw={overdueCount} note={T.kpiNote.overdue} tone={overdueCount ? "attention" : undefined} onOpen={() => show({ view: "overdue" })} />
        <KpiCard icon="checkCircle" label={T.kpi.done} value={n.number(count({ view: "done30" }))} raw={count({ view: "done30" })} note={T.kpiNote.done} onOpen={() => show({ view: "done30" })} />
        <KpiCard icon="chart" label={T.kpi.plan} value={planned.pct === null ? null : n.number(Math.round(planned.pct))} unit="%" raw={planned.pct === null ? null : Math.round(planned.pct)} note={T.kpiNote.plan(n.number(planned.fact), n.number(planned.plan))} onOpen={() => show({ view: "plan" })} />
      </div>

      <div id={listId} className="cd-asg-list">
        <div className="cd-ld-filters" role="group" aria-label={T.filters.label}>
          <label className="cd-ld-filter"><span>{T.filters.view}</span>
            <select className="cd-select cd-select--sm" value={filters.view} onChange={(event) => setFilters({ ...filters, view: event.target.value })}>
              <option value="">{T.filters.all}</option>
              {VIEWS.map((key) => <option key={key} value={key}>{T.filters.views[key]}</option>)}
              {STATUSES.map((key) => <option key={key} value={key}>{T.status[key]}</option>)}
            </select>
          </label>
          {lead ? (
            <label className="cd-ld-filter"><span>{T.filters.person}</span>
              <select className="cd-select cd-select--sm" value={filters.person} onChange={(event) => setFilters({ ...filters, person: event.target.value })}>
                <option value="">{T.filters.all}</option>
                {options.person.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
          ) : null}
          <label className="cd-ld-filter"><span>{T.filters.dept}</span>
            <select className="cd-select cd-select--sm" value={filters.dept} onChange={(event) => setFilters({ ...filters, dept: event.target.value })}>
              <option value="">{T.filters.all}</option>
              {options.dept.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="cd-ld-filter"><span>{T.filters.property}</span>
            <select className="cd-select cd-select--sm" value={filters.property} onChange={(event) => setFilters({ ...filters, property: event.target.value })}>
              <option value="">{T.filters.all}</option>
              {options.property.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="cd-ld-filter"><span>{T.filters.deadline}</span>
            <select className="cd-select cd-select--sm" value={filters.deadline} onChange={(event) => setFilters({ ...filters, deadline: event.target.value })}>
              <option value="">{T.filters.all}</option>
              {DEADLINES.map((key) => <option key={key} value={key}>{T.filters.deadlines[key]}</option>)}
            </select>
          </label>
          <label className="cd-ld-filter"><span>{T.filters.result}</span>
            <select className="cd-select cd-select--sm" value={filters.result} onChange={(event) => setFilters({ ...filters, result: event.target.value })}>
              <option value="">{T.filters.all}</option>
              {RESULT_KINDS.map((key) => <option key={key} value={key}>{T.filters.results[key]}</option>)}
            </select>
          </label>
          {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setFilters(NONE)}>{T.filters.reset}</button> : null}
        </div>
        {filtered ? <p className="cd-muted" role="status">{T.filters.shown(rows.length, scope.length)}</p> : null}
        <Panel title={T.table.caption} count={rows.length} className="cd-panelbox--table">
          <DataTable<Assignment> caption={T.table.caption} columns={columns} rows={rows} rowKey={(a) => a.id} sort={sort} onSort={setSort} onOpen={(a) => setOpenId(a.id)}
            rowTone={(a) => (isOverdue(a, now) ? "attention" : null)}
            empty={<EmptyState icon="checklist" title={scope.length ? T.table.empty : lead ? T.table.none : T.table.noneStaff}
              action={filtered ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setFilters(NONE)}>{T.filters.reset}</button> : undefined} />} />
        </Panel>
      </div>

      {lead && notCancelled.length ? (
        <section className="cd-asg-analytics" aria-label={T.analytics.title}>
          <header className="cd-asg-analytics__head">
            <h2 className="cd-h2">{T.analytics.title}</h2>
            <p className="cd-muted cd-muted--top">{T.analytics.lead}</p>
          </header>
          <div className="cd-asg-analytics__grid">
            <BarList title={T.analytics.byPerson} subtitle={T.analytics.byPersonSub} rows={groupRows((a) => a.personId, staffName, "person")} format={(value) => n.number(value)} />
            <BarList title={T.analytics.byDept} subtitle={T.analytics.byDeptSub} rows={groupRows(deptOf, (key) => T.dept[key as Dept], "dept")} format={(value) => n.number(value)} />
            <BarList title={T.analytics.byProperty} subtitle={T.analytics.byPropertySub} rows={groupRows((a) => a.propertyId ?? "none", (key) => (key === "none" ? T.noProperty : propertyName(key)), "property")} format={(value) => n.number(value)} />
            <BarList title={T.analytics.byDeadline} subtitle={T.analytics.byDeadlineSub} rows={deadlineRows} sort="given" format={(value) => n.number(value)} />
            <div className="cd-asg-analytics__wide">
              <FunnelChart title={T.analytics.byResult} subtitle={T.analytics.byResultSub} stages={resultStages} format={(value) => n.number(value)} />
            </div>
          </div>
        </section>
      ) : null}

      {open ? (
        <AssignmentCard key={open.id} ctx={ctx} a={open} lead={lead} deals={deals} pick={pick} deptOf={deptOf} dateOf={dateOf} dayIndex={dayIndex}
          onChange={(change) => update(open.id, change)} onClose={() => setOpenId(null)} onOpenDeal={setDealId} />
      ) : null}
      {creating ? <CreateAssignment ctx={ctx} deals={deals} next={String(Math.max(0, ...items.map((a) => Number(a.code) || 0)) + 1).padStart(3, "0")} onClose={() => setCreating(false)} onCreate={create} /> : null}
      {deal ? <OpportunityDrawer key={deal.id} ctx={ctx} view={deal} onClose={() => setDealId(null)} /> : null}
    </div>
  );
}

/* ================================ small parts ================================ */

function StatusChip({ T, status }: { T: AssignmentsText; status: Status }) {
  const [tone, icon] = STATUS_TONE[status];
  return <Chip tone={tone} icon={icon} label={T.status[status]} />;
}

function PriorityTag({ T, priority }: { T: AssignmentsText; priority: Priority }) {
  return (
    <span className={`cd-asg-prio is-${priority}`}>
      <Icon name={priority === "high" ? "flag" : priority === "low" ? "dot" : "clock"} size={14} />
      <span>{T.priority[priority]}</span>
    </span>
  );
}

function DueLine({ T, a, now, date, days }: { T: AssignmentsText; a: Assignment; now: number; date: string; days: number }) {
  const deadline = deadlineOf(a, now);
  const late = deadline === "overdue";
  const words = late ? T.due.overdue(days) : deadline === "ontime" ? (days === 0 ? T.due.today : T.due.left(-days)) : deadline === "done_ontime" ? T.due.onTime : deadline === "done_late" ? T.due.late : null;
  return (
    <span className={`cd-asg-due${late ? " is-late" : ""}`}>
      <b className="cd-mono">{date}</b>
      {words ? <span className="cd-asg-due__word">{late ? <Icon name="alert" size={14} /> : null}<span>{late ? `${T.due.overdueWord} · ${words}` : words}</span></span> : null}
    </span>
  );
}

function Meter({ pct, text, size = "sm" }: { pct: number | null; text: string; size?: "sm" | "md" }) {
  const width = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return (
    <span className={`cd-asg-meter is-${size}${pct !== null && pct >= 100 ? " is-full" : ""}`}>
      <span className="cd-asg-meter__track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct === null ? undefined : Math.round(width)} aria-valuetext={text}>
        <span className="cd-asg-meter__fill" style={{ width: `${width}%` }} />
      </span>
      <span className="cd-asg-meter__text">{text}</span>
    </span>
  );
}

function Block({ title, icon, aside, children }: { title: string; icon: IconName; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="cd-asg-block" aria-label={title}>
      <h3 className="cd-asg-block__title"><Icon name={icon} size={16} /><span>{title}</span>{aside ? <span className="cd-asg-block__aside">{aside}</span> : null}</h3>
      {children}
    </section>
  );
}

/* ================================ the card of one assignment ================================ */

type Pane = "result" | "submit" | "return" | "approve" | "cancel";
const STEPS: readonly Status[] = ["assigned", "accepted", "in_progress", "review", "done"];
const stepOf = (status: Status) => (status === "rework" ? 2 : STEPS.indexOf(status));

function AssignmentCard({ ctx, a, lead, deals, pick, deptOf, dateOf, dayIndex, onChange, onClose, onOpenDeal }: {
  ctx: Ctx; a: Assignment; lead: boolean; deals: FunnelView[]; pick: (text: L) => string; deptOf: (a: Assignment) => Dept;
  dateOf: (ms: number) => string; dayIndex: (ms: number) => number;
  onChange: (change: (a: Assignment) => Assignment) => void; onClose: () => void; onOpenDeal: (id: string) => void;
}) {
  const T = useAssignmentsText();
  const fmt = useFmt();
  const n = useKitNumbers();
  const { state, actor, now } = ctx;
  const [pane, setPane] = useState<Pane | null>(null);
  const staffName = (id: string) => fmt.staffName(state, id);
  const mine = a.personId === actor.id;
  const plan = planOf([a]);
  const late = isOverdue(a, now);
  const days = dayIndex(now) - dayIndex(a.due);
  const linked = a.opportunityIds.map((id) => deals.find((row) => row.id === id)).filter((row): row is FunnelView => Boolean(row));
  const metricLabel = (x: Metric) => (x.label ? pick(x.label) : T.metric[x.kind]);
  const stamp = (ms: number) => fmt.stamp(state, ms);
  const ev = (kind: EventKind, to: Status, note?: string): Event => ({ id: `ev-${a.id}-${a.history.length + 1}-${kind}`, at: now, by: actor.id, kind, to, note: note ? same(note) : undefined });
  const done = () => setPane(null);

  // the actions of the role: the head decides; the person responsible accepts, reports and submits
  const acts: ReactNode[] = [];
  if (mine && a.status === "assigned") acts.push(<button key="accept" type="button" className="cd-btn is-primary" onClick={() => onChange((x) => ({ ...x, status: "accepted", history: [...x.history, ev("accepted", "accepted")] }))}><Icon name="check" size={16} /><span>{T.actions.accept}</span></button>);
  if (mine && WORKING.has(a.status)) {
    if (a.status === "accepted") acts.push(<button key="result" type="button" className="cd-btn is-primary" onClick={() => setPane("result")}><Icon name="plus" size={16} /><span>{T.actions.addResult}</span></button>);
    acts.push(<button key="submit" type="button" className={`cd-btn ${a.status === "accepted" ? "is-secondary" : "is-primary"}`} onClick={() => setPane("submit")}><Icon name="arrowRight" size={16} /><span>{T.actions.submit}</span></button>);
    if (a.status !== "accepted") acts.push(<button key="result" type="button" className="cd-btn is-secondary" onClick={() => setPane("result")}><Icon name="plus" size={16} /><span>{T.actions.addResult}</span></button>);
  }
  if (lead && a.status === "review") {
    acts.push(<button key="approve" type="button" className="cd-btn is-primary" onClick={() => setPane("approve")}><Icon name="checkCircle" size={16} /><span>{T.actions.approve}</span></button>);
    acts.push(<button key="return" type="button" className="cd-btn is-secondary" onClick={() => setPane("return")}><Icon name="arrowLeft" size={16} /><span>{T.actions.returnBack}</span></button>);
  }
  if (lead && !FINAL.has(a.status)) acts.push(<button key="cancel" type="button" className="cd-btn is-tertiary" onClick={() => setPane("cancel")}><Icon name="xCircle" size={16} /><span>{T.actions.cancel}</span></button>);

  const facts: [string, ReactNode][] = [
    [T.card.responsible, <><b>{staffName(a.personId)}</b><br /><span className="cd-asg-quiet">{a.dept ? `${T.dept[a.dept]} · ${T.answers(staffName(a.personId))}` : T.dept[deptOf(a)]}</span></>],
    [T.card.assignedBy, staffName(a.byId)],
    [T.card.property, a.propertyId ? <b>{propertyName(a.propertyId)}</b> : T.noProperty],
    [T.card.due, <DueLine key="due" T={T} a={a} now={now} date={dateOf(a.due)} days={days} />],
    [T.card.priority, <PriorityTag key="prio" T={T} priority={a.priority} />],
    [T.card.created, stamp(a.createdAt)],
  ];

  return (
    <Drawer title={pick(a.title)} kicker={T.card.kicker(a.code)} onClose={onClose} size="lg"
      head={<p className="cd-drawer__chips"><StatusChip T={T} status={a.status} />{late ? <Chip tone="attention" icon="alert" label={T.due.overdueWord} /> : null}<PrototypeMark /></p>}>
      <div className="cd-asg-card">
        <ol className="cd-asg-steps" aria-label={T.card.steps}>
          {STEPS.map((step, index) => {
            const at = stepOf(a.status);
            const cls = a.status === "cancelled" ? "is-todo" : index < at || a.status === "done" ? "is-done" : index === at ? (a.status === "rework" ? "is-returned" : "is-current") : "is-todo";
            return (
              <li key={step} className={`cd-asg-steps__step ${cls}`} aria-current={index === at && a.status !== "cancelled" ? "step" : undefined}>
                <span className="cd-asg-steps__mark">{cls === "is-done" ? <Icon name="check" size={14} /> : cls === "is-returned" ? <Icon name="arrowLeft" size={14} /> : index + 1}</span>
                <span className="cd-asg-steps__label">{index === 2 && a.status === "rework" ? T.status.rework : T.status[step]}</span>
              </li>
            );
          })}
        </ol>
        {a.status === "cancelled" ? <p className="cd-band cd-band--quiet"><Icon name="xCircle" size={16} /><span><b>{T.status.cancelled}.</b> {pick(a.history.find((x) => x.kind === "cancelled")?.note ?? same(""))}</span></p> : null}
        {a.status === "rework" && a.remark ? <p className="cd-asg-remark" role="note"><Icon name="arrowLeft" size={16} /><span><b>{T.card.remark}:</b> {pick(a.remark)}</span></p> : null}
        {a.status === "review" ? <p className="cd-asg-remark is-review" role="note"><Icon name="eye" size={16} /><span><b>{T.card.submitted}</b>{a.submittedAt ? ` · ${stamp(a.submittedAt)}` : ""}{(() => { const note = [...a.history].reverse().find((x) => x.kind === "submitted")?.note; return note ? ` — «${pick(note)}»` : ""; })()}</span></p> : null}

        {acts.length ? <div className="cd-actions cd-asg-acts">{acts}</div> : null}
        {pane ? <ActionPane key={pane} pane={pane} T={T} a={a} plan={plan} metricLabel={metricLabel} onCancel={done}
          onResult={(text, adds, file) => {
            onChange((x) => {
              const metrics = x.metrics.map((metric) => ({ ...metric, fact: metric.fact + (adds[metric.id] ?? 0) }));
              const result: Result = { id: `r-${x.id}-${x.results.length + 1}`, at: now, by: actor.id, text: same(text), adds, file: file ?? undefined };
              const docs = file ? [...x.docs, { id: `d-${x.id}-${x.docs.length + 1}`, name: file, kind: "proof" as const, at: now, by: actor.id }] : x.docs;
              const start = x.status === "accepted";
              return { ...x, metrics, docs, results: [...x.results, result], status: start ? "in_progress" : x.status, history: start ? [...x.history, ev("started", "in_progress")] : x.history };
            });
            done();
          }}
          onSubmit={(note) => { onChange((x) => ({ ...x, status: "review", submittedAt: now, history: [...x.history, ev("submitted", "review", note)] })); done(); }}
          onReturn={(note) => { onChange((x) => ({ ...x, status: "rework", remark: same(note), history: [...x.history, ev("returned", "rework", note)] })); done(); }}
          onApprove={(note) => { onChange((x) => ({ ...x, status: "done", closedAt: now, remark: null, history: [...x.history, ev("approved", "done", note)] })); done(); }}
          onCancelIt={(note) => { onChange((x) => ({ ...x, status: "cancelled", closedAt: now, history: [...x.history, ev("cancelled", "cancelled", note)] })); done(); }} /> : null}

        <div className="cd-asg-card__grid">
          <div className="cd-asg-card__main">
            <Block title={T.card.goal} icon="flag"><p className="cd-asg-goal">{pick(a.goal)}</p></Block>
            {pick(a.description) ? <Block title={T.card.description} icon="note"><p className="cd-asg-text">{pick(a.description)}</p></Block> : null}
            <Block title={T.card.plan} icon="chart" aside={plan.pct === null ? null : <b>{T.card.planTotal(n.pct(Math.round(plan.pct)))}</b>}>
              {a.metrics.length ? (
                <ul className="cd-asg-plan">
                  {a.metrics.map((x) => {
                    const pct = x.plan > 0 ? (x.fact / x.plan) * 100 : null;
                    return (
                      <li key={x.id} className="cd-asg-plan__row">
                        <span className="cd-asg-plan__label">{metricLabel(x)}</span>
                        <span className="cd-asg-plan__figure"><b className="cd-mono">{n.number(x.fact)}</b><span> / {n.number(x.plan)}</span>{pct !== null && pct > 100 ? <span className="cd-asg-plan__over">{T.card.planOver}</span> : null}</span>
                        <Meter pct={pct} size="md" text={pct === null ? T.table.noPlan : n.pct(Math.round(pct))} />
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="cd-muted">{T.table.noPlan}</p>}
            </Block>
            <Block title={T.card.criteria} icon="checklist">
              <ul className="cd-asg-criteria">
                {a.criteria.map((item, index) => {
                  const metric = item.metricId ? a.metrics.find((x) => x.id === item.metricId) : undefined;
                  const met = metric ? metric.fact >= metric.plan : a.status === "done";
                  return (
                    <li key={index} className={met ? "is-met" : undefined}>
                      <Icon name={met ? "checkCircle" : "dot"} size={16} />
                      <span>{item.text ? pick(item.text) : metric ? `${metricLabel(metric)} — ${n.number(metric.plan)}` : "—"}</span>
                      <span className="cd-asg-criteria__word">{met ? T.card.criterionMet : T.card.criterionOpen}</span>
                    </li>
                  );
                })}
              </ul>
            </Block>
            <Block title={T.card.results} icon="pulse" aside={<span className="cd-count">{a.results.length}</span>}>
              {a.results.length ? (
                <ol className="cd-timeline cd-asg-results">
                  {[...a.results].reverse().map((result) => (
                    <li key={result.id}>
                      <p className="cd-timeline__meta"><b>{stamp(result.at)}</b><span>· {staffName(result.by)}</span></p>
                      <p className="cd-timeline__text">{pick(result.text)}</p>
                      {Object.keys(result.adds).length || result.file ? (
                        <p className="cd-asg-adds">
                          {Object.entries(result.adds).filter(([, value]) => value > 0).map(([metricId, value]) => {
                            const metric = a.metrics.find((x) => x.id === metricId);
                            return metric ? <span key={metricId} className="cd-tag">+{n.number(value)} · {metricLabel(metric)}</span> : null;
                          })}
                          {result.file ? <span className="cd-tag"><Icon name="note" size={14} />{result.file}</span> : null}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : <p className="cd-muted">{T.card.noResults}</p>}
            </Block>
          </div>

          <div className="cd-asg-card__side">
            <dl className="cd-facts cd-asg-facts">
              {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            <TelegramPreview key={`${a.id}-${a.status}`} T={T} a={a} pick={pick} plan={plan} late={late} days={days} date={dateOf(a.due)} by={staffName(a.byId)} metricLabel={metricLabel} />
            <Block title={T.card.companies} icon="search" aside={<span className="cd-count">{a.companies.length}</span>}>
              {a.companies.length ? (
                <ul className="cd-asg-rows">
                  {a.companies.map((item) => (
                    <li key={item.id} className="cd-asg-rows__item">
                      <span className="cd-asg-rows__main"><b>{pick(item.name)}</b>{item.role ? <span className="cd-asg-quiet">{T.card.decision}: {pick(item.role)}</span> : null}</span>
                      <Chip tone={item.stage === "talks" ? "success" : item.stage === "contact" ? "info" : "neutral"} icon={item.stage === "talks" ? "deals" : item.stage === "contact" ? "phone" : "search"} label={T.card.companyStage[item.stage]} />
                    </li>
                  ))}
                </ul>
              ) : <p className="cd-muted">{T.card.noCompanies}</p>}
            </Block>
            <Block title={T.card.opportunities} icon="deals" aside={<span className="cd-count">{linked.length}</span>}>
              {linked.length ? (
                <ul className="cd-asg-rows">
                  {linked.map((row) => (
                    <li key={row.id} className="cd-asg-rows__item">
                      <button type="button" className="cd-asg-rows__open" onClick={() => onOpenDeal(row.id)} title={T.card.openDeal}>
                        <span className="cd-asg-rows__main"><b>{row.company || row.person || "—"}</b><span className="cd-asg-quiet">{placeOf(row)}{row.ownerId ? ` · ${staffName(row.ownerId)}` : ""}</span></span>
                        <LaneChip lane={row.lane} />
                        <Icon name="arrowRight" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="cd-muted">{T.card.noOpportunities}</p>}
            </Block>
            <Block title={T.card.documents} icon="note" aside={<span className="cd-count">{a.docs.length}</span>}>
              {a.docs.length ? (
                <ul className="cd-asg-rows">
                  {a.docs.map((doc) => (
                    <li key={doc.id} className="cd-asg-rows__item">
                      <span className="cd-asg-rows__main"><b className="cd-asg-file"><Icon name="note" size={14} />{doc.name}</b><span className="cd-asg-quiet">{staffName(doc.by)} · {stamp(doc.at)}</span></span>
                      <span className={`cd-tag${doc.kind === "proof" ? " is-proof" : ""}`}>{T.card.docKind[doc.kind]}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="cd-muted">{T.card.noDocuments}</p>}
              {mine && WORKING.has(a.status) ? (
                <FileField label={T.forms.resultFile} hint={T.card.files} multiple
                  onFiles={(files) => onChange((x) => ({ ...x, docs: [...x.docs, ...files.map((file, index) => ({ id: `d-${x.id}-${x.docs.length + index + 1}`, name: file.name, kind: "proof" as const, at: now, by: actor.id }))] }))} />
              ) : null}
            </Block>
            <Block title={T.card.history} icon="log">
              <ol className="cd-trail cd-asg-history">
                {[...a.history].reverse().map((item) => (
                  <li key={item.id} className={`cd-trail__step ${item.kind === "returned" ? "is-returned" : item.kind === "approved" ? "is-done" : item === a.history[a.history.length - 1] ? "is-current" : "is-done"}`}>
                    <span className="cd-trail__marker"><Icon name={item.kind === "returned" ? "arrowLeft" : item.kind === "cancelled" ? "xCircle" : item.kind === "approved" ? "checkCircle" : "check"} size={14} /></span>
                    <span className="cd-trail__body">
                      <span className="cd-trail__title">{T.history[item.kind]}</span>
                      <span className="cd-trail__meta">{stamp(item.at)} · {staffName(item.by)} · {T.status[item.to]}</span>
                      {item.note && pick(item.note) ? <span className="cd-asg-history__note">«{pick(item.note)}»</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
            </Block>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

/* ================================ the inline action panes ================================ */

function ActionPane({ pane, T, a, plan, metricLabel, onCancel, onResult, onSubmit, onReturn, onApprove, onCancelIt }: {
  pane: Pane; T: AssignmentsText; a: Assignment; plan: { pct: number | null }; metricLabel: (x: Metric) => string; onCancel: () => void;
  onResult: (text: string, adds: Record<string, number>, file: string | null) => void; onSubmit: (note: string) => void; onReturn: (note: string) => void;
  onApprove: (note: string) => void; onCancelIt: (note: string) => void;
}) {
  const n = useKitNumbers();
  const [text, setText] = useState("");
  const [adds, setAdds] = useState<Record<string, string>>({});
  const [file, setFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const required = pane === "result" || pane === "return";
  const words = {
    result: { label: T.forms.resultText, hint: T.forms.resultHint, save: T.forms.resultSave, error: T.forms.resultError, icon: "plus" as IconName, title: T.actions.addResult },
    submit: { label: T.forms.submitText, hint: undefined, save: T.forms.submitSave, error: "", icon: "arrowRight" as IconName, title: T.actions.submit },
    return: { label: T.forms.returnText, hint: T.forms.returnHint, save: T.forms.returnSave, error: T.forms.returnError, icon: "arrowLeft" as IconName, title: T.actions.returnBack },
    approve: { label: T.forms.approveText, hint: undefined, save: T.forms.approveSave, error: "", icon: "checkCircle" as IconName, title: T.actions.approve },
    cancel: { label: T.forms.cancelText, hint: undefined, save: T.forms.cancelSave, error: "", icon: "xCircle" as IconName, title: T.actions.cancel },
  }[pane];
  const save = () => {
    const value = text.trim();
    if (required && !value) { setError(words.error); return; }
    if (pane === "result") {
      const numbers: Record<string, number> = {};
      for (const [key, raw] of Object.entries(adds)) { const value = Math.max(0, Math.floor(Number(raw) || 0)); if (value > 0) numbers[key] = value; }
      onResult(value, numbers, file);
    } else if (pane === "submit") onSubmit(value);
    else if (pane === "return") onReturn(value);
    else if (pane === "approve") onApprove(value);
    else onCancelIt(value);
  };
  return (
    <section className={`cd-asg-pane is-${pane}`} aria-label={words.title}>
      <h3 className="cd-asg-pane__title"><Icon name={words.icon} size={16} /><span>{words.title}</span></h3>
      {pane === "submit" && plan.pct !== null && plan.pct < 100 ? <p className="cd-band cd-band--warn"><Icon name="alert" size={16} /><span>{T.forms.submitWarn(n.pct(Math.round(plan.pct)))}</span></p> : null}
      <Field label={words.label} hint={words.hint} error={error} required={required} optional={!required}>
        {(control) => <textarea {...control} rows={3} value={text} onChange={(event) => { setText(event.target.value); if (error) setError(null); }} />}
      </Field>
      {pane === "result" && a.metrics.length ? (
        <fieldset className="cd-asg-adds-form">
          <legend>{T.forms.resultAdd}</legend>
          {a.metrics.map((x) => (
            <Field key={x.id} label={metricLabel(x)} optional>
              {(control) => <input {...control} type="number" inputMode="numeric" min={0} step={1} placeholder="0" value={adds[x.id] ?? ""} onChange={(event) => setAdds({ ...adds, [x.id]: event.target.value })} />}
            </Field>
          ))}
        </fieldset>
      ) : null}
      {pane === "result" ? <FileField label={T.forms.resultFile} hint={T.card.files} chosen={file} onFiles={(files) => setFile(files[0]?.name ?? null)} /> : null}
      <FormActions sticky={false} onCancel={onCancel} onSave={save} saveLabel={words.save} />
    </section>
  );
}

/* ================================ the Telegram notification (a preview — nothing is sent) ================================ */

type NoticeKind = "new" | "due" | "remark";

function TelegramPreview({ T, a, pick, plan, late, days, date, by, metricLabel }: {
  T: AssignmentsText; a: Assignment; pick: (text: L) => string; plan: { pct: number | null }; late: boolean; days: number; date: string; by: string; metricLabel: (x: Metric) => string;
}) {
  const n = useKitNumbers();
  const initial: NoticeKind = a.status === "rework" ? "remark" : late || (ACTIVE.has(a.status) && days >= -3) ? "due" : "new";
  const [kind, setKind] = useState<NoticeKind>(initial);
  const title = pick(a.title);
  const planText = a.metrics.map((x) => `${metricLabel(x)} — ${n.number(x.plan)}`).join(" · ");
  const pct = plan.pct === null ? T.table.noPlan : n.pct(Math.round(plan.pct));
  const text = kind === "new" ? T.telegram.newText(by, title, a.propertyId ? propertyName(a.propertyId) : T.noProperty, date, planText)
    : kind === "due" ? (late ? T.telegram.overdueText(title, date) : T.telegram.dueText(title, date, days === 0 ? T.due.today : T.due.left(Math.max(0, -days)), pct))
      : T.telegram.remarkText(title, a.remark ? pick(a.remark) : T.telegram.remarkSample);
  return (
    <section className="cd-tg cd-asg-tg" aria-label={T.telegram.title}>
      <header className="cd-asg-tg__head">
        <Icon name="telegram" size={16} />
        <span className="cd-asg-tg__title">{T.telegram.title}</span>
      </header>
      <div className="cd-segment cd-asg-tg__kinds" role="group" aria-label={T.telegram.title}>
        {(["new", "due", "remark"] as const).map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={kind === key} onClick={() => setKind(key)}>{T.telegram.kinds[key]}</button>)}
      </div>
      <div className="cd-tg__msg cd-asg-tg__msg">
        <p className="cd-asg-tg__bot"><span className="cd-asg-tg__avatar" aria-hidden="true">M</span><b>{T.telegram.bot}</b></p>
        <p>{text}</p>
        {kind === "remark" && !a.remark ? <p className="cd-asg-tg__sample">{T.telegram.noRemark}</p> : null}
        <div className="cd-tg__keys"><span aria-hidden="true">{T.telegram.button}</span></div>
      </div>
      <p className="cd-muted">{T.telegram.note}</p>
    </section>
  );
}

/* ================================ a new assignment (the head) ================================ */

type MetricDraft = { key: string; kind: MetricKind; label: string; plan: string };

function CreateAssignment({ ctx, deals, next, onClose, onCreate }: { ctx: Ctx; deals: FunnelView[]; next: string; onClose: () => void; onCreate: (a: Assignment, notify: boolean) => void }) {
  const T = useAssignmentsText();
  const fmt = useFmt();
  const { state, actor, now } = ctx;
  // the people who carry out assignments: the commercial managers, the property specialist, the chat operator
  const people = state.staff.filter((person) => person.active && person.id !== actor.id && person.roles.some((role) => role === "manager" || role === "specialist" || role === "operator"));
  const seq = useRef(3);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [description, setDescription] = useState("");
  const [toDept, setToDept] = useState(true);
  const [dept, setDept] = useState<Dept>("commercial");
  const [personId, setPersonId] = useState(people.find((person) => person.roles.includes("manager"))?.id ?? people[0]?.id ?? "");
  const [propertyId, setPropertyId] = useState("moscova-20");
  const [priority, setPriority] = useState<Priority>("normal");
  const [due, setDue] = useState<number | null>(null);
  const [criteria, setCriteria] = useState("");
  const [metrics, setMetrics] = useState<MetricDraft[]>([{ key: "m1", kind: "found", label: "", plan: "" }, { key: "m2", kind: "contacts", label: "", plan: "" }, { key: "m3", kind: "talks", label: "", plan: "" }]);
  const [links, setLinks] = useState<string[]>([]);
  const [notify, setNotify] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const live = deals.filter((row) => row.outcome === null).sort((x, y) => Number(y.originKind === "outbound") - Number(x.originKind === "outbound")).slice(0, 10);
  const dirty = Boolean(title || goal || description || criteria || due !== null || links.length || metrics.some((m) => m.plan));
  const { confirmLeave } = useUnsavedGuard(dirty);
  const leave = () => { if (confirmLeave()) onClose(); };

  const setMetric = (key: string, change: Partial<MetricDraft>) => setMetrics((list) => list.map((m) => (m.key === key ? { ...m, ...change } : m)));
  const save = () => {
    const found: Record<string, string> = {};
    if (!title.trim()) found.title = T.create.required;
    if (!goal.trim()) found.goal = T.create.required;
    if (!personId) found.person = T.create.required;
    if (due === null) found.due = T.create.dueError;
    for (const m of metrics) if (m.plan !== "" && !(Number(m.plan) > 0)) found[`plan-${m.key}`] = T.create.planError;
    setErrors(found);
    if (Object.keys(found).length || due === null) return;
    const id = `asg-new-${next}`;
    const kept = metrics.filter((m) => Number(m.plan) > 0).map((m, index): Metric => ({ id: `${id}-m${index + 1}`, kind: m.kind, plan: Math.floor(Number(m.plan)), fact: 0, label: m.kind === "other" && m.label.trim() ? same(m.label.trim()) : undefined }));
    const lines = criteria.split("\n").map((line) => line.trim()).filter(Boolean);
    onCreate({
      id, code: next, title: same(title.trim()), goal: same(goal.trim()), description: same(description.trim()),
      dept: toDept ? dept : null, personId, byId: actor.id, propertyId: propertyId || null, priority, createdAt: now, due, status: "assigned",
      criteria: lines.length ? lines.map((line) => ({ text: same(line) })) : kept.map((m) => ({ text: null, metricId: m.id })),
      metrics: kept, results: [], docs: [], companies: [], opportunityIds: links,
      history: [{ id: `${id}-ev1`, at: now, by: actor.id, kind: "created", to: "assigned" }],
      submittedAt: null, closedAt: null, remark: null,
    }, notify);
  };

  return (
    <Drawer title={T.create.title} kicker={T.create.kicker} onClose={leave} size="lg" head={<p className="cd-drawer__chips"><PrototypeMark /></p>}>
      <div className="cd-asg-create">
        <Field label={T.create.name} required error={errors.title}>
          {(control) => <input {...control} value={title} placeholder={T.create.namePh} onChange={(event) => setTitle(event.target.value)} />}
        </Field>
        <Field label={T.create.goal} required error={errors.goal}>
          {(control) => <textarea {...control} rows={2} value={goal} placeholder={T.create.goalPh} onChange={(event) => setGoal(event.target.value)} />}
        </Field>
        <Field label={T.create.description} optional>
          {(control) => <textarea {...control} rows={3} value={description} placeholder={T.create.descriptionPh} onChange={(event) => setDescription(event.target.value)} />}
        </Field>

        <div className="cd-asg-create__row">
          <div className="cd-field">
            <span className="cd-field__label">{T.create.who}</span>
            <div className="cd-segment" role="group" aria-label={T.create.who}>
              <button type="button" className="cd-segment__item" aria-pressed={!toDept} onClick={() => setToDept(false)}><Icon name="user" size={14} />{T.create.toPerson}</button>
              <button type="button" className="cd-segment__item" aria-pressed={toDept} onClick={() => setToDept(true)}><Icon name="users" size={14} />{T.create.toDept}</button>
            </div>
          </div>
          {toDept ? (
            <Field label={T.create.dept} required>
              {(control) => <select {...control} className="cd-select" value={dept} onChange={(event) => setDept(event.target.value as Dept)}>{DEPTS.map((key) => <option key={key} value={key}>{T.dept[key]}</option>)}</select>}
            </Field>
          ) : null}
          <Field label={T.create.person} required error={errors.person} hint={toDept ? T.create.personDeptHint : undefined}>
            {(control) => <select {...control} className="cd-select" value={personId} onChange={(event) => setPersonId(event.target.value)}>{people.map((person) => <option key={person.id} value={person.id}>{fmt.staffName(state, person.id)}</option>)}</select>}
          </Field>
        </div>

        <div className="cd-asg-create__row">
          <Field label={T.create.property} optional>
            {(control) => (
              <select {...control} className="cd-select" value={propertyId} onChange={(event) => setPropertyId(event.target.value)}>
                <option value="">{T.noProperty}</option>
                {Object.keys(propertyLabel).map((key) => <option key={key} value={key}>{propertyName(key)}</option>)}
              </select>
            )}
          </Field>
          <div className="cd-field">
            <span className="cd-field__label">{T.create.priority}</span>
            <div className="cd-segment" role="group" aria-label={T.create.priority}>
              {PRIORITIES.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={priority === key} onClick={() => setPriority(key)}>{T.priority[key]}</button>)}
            </div>
          </div>
          <DueField label={T.create.due} value={due} onChange={setDue} required min={now} error={errors.due} time="18:00" />
        </div>

        <Field label={T.create.criteria} hint={T.create.criteriaHint} optional>
          {(control) => <textarea {...control} rows={3} value={criteria} onChange={(event) => setCriteria(event.target.value)} />}
        </Field>

        <fieldset className="cd-asg-metrics">
          <legend>{T.create.plan}</legend>
          <p className="cd-field__help">{T.create.planHint}</p>
          {metrics.map((m) => (
            <div key={m.key} className="cd-asg-metrics__row">
              <Field label={T.create.metricKind}>
                {(control) => <select {...control} className="cd-select" value={m.kind} onChange={(event) => setMetric(m.key, { kind: event.target.value as MetricKind })}>{METRIC_KINDS.map((key) => <option key={key} value={key}>{T.metric[key]}</option>)}</select>}
              </Field>
              {m.kind === "other" ? (
                <Field label={T.create.metricLabel}>
                  {(control) => <input {...control} value={m.label} onChange={(event) => setMetric(m.key, { label: event.target.value })} />}
                </Field>
              ) : null}
              <Field label={T.create.metricPlan} error={errors[`plan-${m.key}`]}>
                {(control) => <input {...control} type="number" inputMode="numeric" min={1} step={1} value={m.plan} placeholder="0" onChange={(event) => setMetric(m.key, { plan: event.target.value })} />}
              </Field>
              <button type="button" className="cd-iconbtn cd-asg-metrics__remove" aria-label={T.create.removeMetric} title={T.create.removeMetric} onClick={() => setMetrics((list) => list.filter((x) => x.key !== m.key))}><Icon name="close" size={16} /></button>
            </div>
          ))}
          <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setMetrics((list) => [...list, { key: `m${(seq.current += 1)}`, kind: "viewings", label: "", plan: "" }])}><Icon name="plus" size={14} /><span>{T.create.addMetric}</span></button>
        </fieldset>

        {live.length ? (
          <fieldset className="cd-asg-links">
            <legend>{T.create.link}</legend>
            <p className="cd-field__help">{T.create.linkHint}</p>
            <ul className="cd-asg-links__list">
              {live.map((row) => (
                <li key={row.id}>
                  <label className="cd-check">
                    <input type="checkbox" checked={links.includes(row.id)} onChange={(event) => setLinks((list) => (event.target.checked ? [...list, row.id] : list.filter((x) => x !== row.id)))} />
                    <span><b>{row.company || row.person || "—"}</b> <span className="cd-asg-quiet">{placeOf(row)}</span></span>
                  </label>
                  <LaneChip lane={row.lane} />
                </li>
              ))}
            </ul>
          </fieldset>
        ) : null}

        <label className="cd-check cd-asg-notify"><input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} /><span><Icon name="telegram" size={14} /> {T.create.notify}</span></label>
        <FormActions sticky onCancel={leave} onSave={save} saveLabel={T.create.save} dirty={dirty} />
      </div>
    </Drawer>
  );
}
