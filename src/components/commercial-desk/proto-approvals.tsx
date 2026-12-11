"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { DrillList, DrillPanel, type DrillItem } from "@/components/commercial-desk/drill";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { DataTable, DueField, EmptyState, Field, FieldError, FileField, PrototypeMark, type DataColumn } from "@/components/commercial-desk/kit-v2";
import { useFmt } from "@/components/commercial-desk/labels";
import { OpportunityDrawer, placeOf } from "@/components/commercial-desk/opportunities";
import { funnelRows, type FunnelView } from "@/components/commercial-desk/funnel";
import { useFunnelText } from "@/components/commercial-desk/funnel-text";
import { useApprovalsText, type ApprovalStatus, type Reason, type Spec } from "@/components/commercial-desk/proto-approvals-text";
import { Chip, Panel, type Tone } from "@/components/commercial-desk/ui";

/**
 * COMMERCIAL DESK — «СОГЛАСОВАНИЯ / APROBĂRI» (prototype; OWNER 11.12.2026). The cross-functional approval process LINKED to a commercial
 * opportunity — it never changes the nine-stage Active Leasing funnel: a request can start at any stage, the commercial manager keeps the
 * client, the specialists (architect · technical director · financial director · lawyer) receive tasks in parallel or in sequence.
 *
 *  · ApprovalsPrototype — the specialists' work views (new · in work · due soon · overdue · on review, the task card with their own
 *    sections, document versions, status actions, history) and management's view of the bottlenecks (every figure opens its tasks);
 *  · DealApprovalsTab — the «Согласования» tab of one opportunity: its requests as a small flow, the lock on confirming obligations to the
 *    tenant while an approval is open or an OWNER GO is pending, «Запросить согласование», the re-approval when the requirements change
 *    (history kept), the handover to the property manager + technical director after the signed contract. A deal without approvals is
 *    never delayed — the tab says it passes straight through.
 *
 * The task is meant to be the Desk's own task (the «Задачи» list, the calendar, the notifications) — no second mechanism; the prototype
 * keeps its requests in memory (nothing saved, a reload restores the seed). Demonstration only: imported through prototypes.tsx, the
 * production edition aliases it to a stub. Test data: «ТЕСТ» opportunities of the demonstration funnel, roles «· демо», DEMO figures.
 */

/* ================================ the model ================================ */

type T2 = { ru: string; ro: string };
const both = (text: string): T2 => ({ ru: text, ro: text });
type Viewer = Spec | "management" | "manager";
type DocVersion = { v: number; at: number; by: string };
type Doc = { id: string; name: string; kind: string; versions: DocVersion[] };
type Line = { at: number; who: string; kind: "created" | "queued" | "released" | "status" | "doc" | "fields" | "requirements" | "ownerGo"; status?: ApprovalStatus; doc?: string; v?: number; round?: number; comment?: T2 };
type FinanceEval = { ownerCapex: number | null; tenantCapex: number | null; opex: number | null; rentFree: number | null; prep: number | null; rent: number | null; alternative: T2 | null; payback: number | null; ownerGo: "required" | "granted" };
type Task = {
  id: string; spec: Spec; step: number; status: ApprovalStatus; handedAt: number | null; due: number; round: number;
  task: T2; result: T2 | null; next: T2 | null; docs: Doc[]; fields: Record<string, T2>; finance?: FinanceEval; history: Line[];
};
type Req = { id: string; opportunityId: string; kind: "approval" | "handover"; mode: "parallel" | "sequential"; requirements: T2[]; initiatorId: string; createdAt: number; changedAt: number | null; tasks: Task[] };
type Ref = { req: Req; task: Task };

const DAY = 86_400_000;
const HOUR = 3_600_000;
const SPECS: Spec[] = ["architect", "technical", "finance", "legal"];
const OPEN: ApprovalStatus[] = ["handed", "accepted", "in_work", "clarify", "review", "rework"];
const isOpen = (task: Task) => OPEN.includes(task.status);
const isLive = (task: Task) => isOpen(task) || task.status === "queued";
const SPEC_ICON: Record<Spec, IconName> = { architect: "map", technical: "settings", finance: "wallet", legal: "shield", property: "key" };
const STATUS_TONE: Record<ApprovalStatus, [Tone, IconName]> = {
  handed: ["attention", "inbox"], accepted: ["info", "check"], in_work: ["info", "clock"], clarify: ["pending", "alert"], review: ["attention", "hourglass"],
  rework: ["pending", "arrowLeft"], done: ["success", "checkCircle"], rejected: ["neutral", "xCircle"], queued: ["neutral", "dot"],
};
const FIELD_KEYS: Record<Exclude<Spec, "finance">, string[]> = {
  architect: ["layout", "zoning", "division", "equipment", "adaptation", "constraints"],
  technical: ["power", "ventilation", "water", "capacity", "constraints", "safety", "works", "estimate", "timing", "conclusion"],
  legal: ["clauses", "obligations", "risks", "conclusion"],
  property: ["works", "obligations", "acceptance"],
};
const emptyFinance = (): FinanceEval => ({ ownerCapex: null, tenantCapex: null, opex: null, rentFree: null, prep: null, rent: null, alternative: null, payback: null, ownerGo: "required" });

/** why an open task (or a pending OWNER GO) holds the deal — the most telling reason first */
function reasonOf(task: Task, now: number): Reason {
  if (task.status === "queued") return "previous";
  if (task.finance?.ownerGo === "required" && task.status === "done") return "owner_go";
  if (isOpen(task) && task.due < now) return "overdue";
  if (task.status === "clarify") return "tenant_data";
  if (task.status === "rework" && task.round > 1) return "requirements";
  if (task.status === "handed") return "not_accepted";
  if (task.status === "review") return "review";
  return "workload";
}
/** what holds an approval request: its live tasks and a pending OWNER GO */
const blockersOf = (req: Req): Task[] => (req.kind === "approval" ? req.tasks.filter((task) => isLive(task) || (task.finance?.ownerGo === "required" && task.status === "done")) : []);
const rejectedOf = (req: Req): Task[] => (req.kind === "approval" ? req.tasks.filter((task) => task.status === "rejected") : []);

/* ================================ the in-memory store (nothing saved) ================================ */

let memory: Req[] | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const read = () => memory;
const readServer = (): Req[] | null => null;
function write(change: (list: Req[]) => Req[]) {
  memory = change(memory ?? []);
  listeners.forEach((listener) => listener());
}
let serial = 100;
const nextId = (prefix: string) => `${prefix}-${(serial += 1)}`;

/** the requests of the demonstration, seeded once from the Desk's clock (a reload restores them) */
function useApprovals(now: number): Req[] | null {
  const list = useSyncExternalStore(subscribe, read, readServer);
  useEffect(() => { if (memory === null) write(() => seed(now)); }, [now]);
  return list;
}

function patchTask(reqId: string, taskId: string, change: (task: Task, req: Req) => Task) {
  write((list) => list.map((req) => (req.id !== reqId ? req : { ...req, tasks: req.tasks.map((task) => (task.id === taskId ? change(task, req) : task)) })));
}

/** a status change; a finished step of a sequential request hands the next step its tasks */
function applyStatus(reqId: string, taskId: string, to: ApprovalStatus, who: string, now: number, comment: string, result: string | null) {
  write((list) => list.map((req) => {
    if (req.id !== reqId) return req;
    let tasks = req.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const line: Line = { at: now, who, kind: "status", status: to, comment: comment.trim() ? both(comment.trim()) : undefined };
      return { ...task, status: to, result: result !== null && result.trim() ? both(result.trim()) : task.result, handedAt: task.handedAt ?? now, history: [...task.history, line] };
    });
    const done = tasks.find((task) => task.id === taskId);
    if (to === "done" && done && tasks.filter((task) => task.step === done.step).every((task) => task.status === "done")) {
      const later = tasks.filter((task) => task.status === "queued").map((task) => task.step);
      const step = later.length ? Math.min(...later) : null;
      if (step !== null) tasks = tasks.map((task) => (task.step === step && task.status === "queued" ? { ...task, status: "handed", handedAt: now, history: [...task.history, { at: now, who: "system", kind: "released" }] } : task));
    }
    return { ...req, tasks };
  }));
}

/* ================================ the seed: TEST requests on the TEST opportunities ================================ */

function seed(now: number): Req[] {
  const at = (days: number, hours = 0) => now + days * DAY + hours * HOUR;
  const doc = (name: string, kind: string, by: Spec, ...ats: number[]): Doc => ({ id: nextId("doc"), name, kind, versions: ats.map((stamp, index) => ({ v: index + 1, at: stamp, by })) });
  const line = (stamp: number, who: string, kind: Line["kind"], extra: Partial<Line> = {}): Line => ({ at: stamp, who, kind, ...extra });
  const st = (stamp: number, who: string, status: ApprovalStatus, comment?: T2): Line => line(stamp, who, "status", { status, comment });
  const task = (p: Partial<Task> & Pick<Task, "spec" | "status" | "due" | "task">): Task => ({ id: nextId("apt"), step: 1, handedAt: null, round: 1, result: null, next: null, docs: [], fields: {}, history: [], ...p });

  return [
    // 1 · a dental clinic at Moscova 20: water and ventilation in four rooms — architect + technical director in parallel, then the financial director
    {
      id: "apr-1", opportunityId: "op-c-12", kind: "approval", mode: "sequential", initiatorId: "s-m2", createdAt: at(-3, -2), changedAt: null,
      requirements: [{ ru: "Клиника на 4 кабинета; вода и канализация в каждом кабинете; вентиляция для медицинских кабинетов; стерилизационная.", ro: "Clinică cu 4 cabinete; apă și canalizare în fiecare cabinet; ventilație pentru cabinete medicale; sală de sterilizare." }],
      tasks: [
        task({
          spec: "architect", step: 1, status: "review", handedAt: at(-3, -2), due: at(1, 2),
          task: { ru: "Планировка клиники на 4 кабинета: зонирование, стерилизационная, санузел для пациентов, ресепшн у витрины.", ro: "Planificarea clinicii cu 4 cabinete: zonare, sală de sterilizare, grup sanitar pentru pacienți, recepție la vitrină." },
          result: { ru: "Вариант 2: 4 кабинета по 14–16 м², стерилизационная у стояка, санузел для пациентов, ресепшн у витрины на бульвар.", ro: "Varianta 2: 4 cabinete de 14–16 m², sala de sterilizare lângă coloană, grup sanitar pentru pacienți, recepție la vitrina spre bulevard." },
          fields: {
            layout: { ru: "Кабинеты вдоль внутренней стены, коридор 1,5 м, ожидание у витрины.", ro: "Cabinetele de-a lungul peretelui interior, coridor de 1,5 m, așteptare lângă vitrină." },
            zoning: { ru: "Публичная зона (ресепшн, ожидание) · клиническая зона · служебная (стерилизационная, персонал).", ro: "Zonă publică (recepție, așteptare) · zonă clinică · zonă de serviciu (sterilizare, personal)." },
            division: { ru: "Перегородки ГКЛ с шумоизоляцией; несущие конструкции не затрагиваются.", ro: "Pereți din gips-carton cu izolare fonică; structura de rezistență nu este afectată." },
            equipment: { ru: "Стоматологические установки у окон невозможны — кабинеты без естественного света, нужен свет 500 лк.", ro: "Unitățile dentare lângă ferestre nu sunt posibile — cabinete fără lumină naturală, iluminat de 500 lx." },
            adaptation: { ru: "Вариант 1 — 3 кабинета и большая зона ожидания; вариант 2 — 4 кабинета (рекомендован).", ro: "Varianta 1 — 3 cabinete și zonă mare de așteptare; varianta 2 — 4 cabinete (recomandată)." },
            constraints: { ru: "Санузел для маломобильных посетителей уменьшает четвёртый кабинет до 13 м².", ro: "Grupul sanitar pentru persoane cu mobilitate redusă micșorează al patrulea cabinet la 13 m²." },
          },
          docs: [doc("Планировка · вариант 1", "plan", "architect", at(-2, -5)), doc("Планировка · вариант 2", "plan", "architect", at(-2, -1), at(-1, -3)), doc("Визуализация ресепшн", "visual", "architect", at(-1, -2))],
          history: [line(at(-3, -2), "s-m2", "created"), st(at(-3, 1), "architect", "accepted"), st(at(-3, 2), "architect", "in_work"), line(at(-2, -5), "architect", "doc", { doc: "Планировка · вариант 1", v: 1 }), line(at(-1, -3), "architect", "doc", { doc: "Планировка · вариант 2", v: 2 }), st(at(-1, -2), "architect", "review", { ru: "Рекомендую вариант 2.", ro: "Recomand varianta 2." })],
        }),
        task({
          spec: "technical", step: 1, status: "in_work", handedAt: at(-3, -2), due: at(0, 6),
          task: { ru: "Вода и канализация в 4 кабинета, вентиляция для медицинских кабинетов, мощность под автоклав и компрессор.", ro: "Apă și canalizare în 4 cabinete, ventilație pentru cabinete medicale, putere pentru autoclavă și compresor." },
          next: { ru: "Получить спецификацию оборудования и закончить заключение", ro: "Obțineți specificația echipamentelor și finalizați concluzia" },
          fields: {
            power: { ru: "Подключено 38 кВт; автоклав + компрессор + 4 установки ≈ 24 кВт — в пределах (уточнить по паспорту оборудования).", ro: "Conectat 38 kW; autoclavă + compresor + 4 unități ≈ 24 kW — în limite (de confirmat după fișa echipamentelor)." },
            ventilation: { ru: "Приточно-вытяжная установка с кратностью для медкабинетов; трасса — через нижний уровень.", ro: "Centrală de ventilație cu debit pentru cabinete medicale; traseul — prin nivelul inferior." },
            water: { ru: "Подвод от стояка у санузла; канализация с уклоном — для двух дальних кабинетов нужен насос.", ro: "Racord de la coloana de lângă grupul sanitar; canalizare cu pantă — pentru două cabinete îndepărtate e nevoie de pompă." },
            estimate: { ru: "DEMO ≈ 18 000 EUR (вода, канализация, вентиляция) — не расчёт.", ro: "DEMO ≈ 18 000 EUR (apă, canalizare, ventilație) — nu este un calcul." },
            timing: { ru: "DEMO: 5–6 недель после утверждения проекта.", ro: "DEMO: 5–6 săptămâni după aprobarea proiectului." },
          },
          docs: [doc("Схема инженерных сетей · нижний уровень", "drawing", "technical", at(-2, 3))],
          history: [line(at(-3, -2), "s-m2", "created"), st(at(-3, 3), "technical", "accepted"), st(at(-2, 0), "technical", "in_work")],
        }),
        task({
          spec: "finance", step: 2, status: "queued", due: at(5),
          task: { ru: "Оценить адаптацию: CAPEX собственника и арендатора, каникулы, срок подготовки, окупаемость.", ro: "Evaluați adaptarea: CAPEX proprietar și chiriaș, perioada fără chirie, termenul de pregătire, recuperarea." },
          finance: emptyFinance(),
          history: [line(at(-3, -2), "s-m2", "queued")],
        }),
      ],
    },
    // 2 · a coffee shop at Moscova 20: the tenant added a hot kitchen — the approvals go round again, the history of the first round kept
    {
      id: "apr-2", opportunityId: "op-c-1", kind: "approval", mode: "parallel", initiatorId: "s-m1", createdAt: at(-6), changedAt: at(-1, -4),
      requirements: [
        { ru: "Кофейня с посадкой на 30 мест; терраса летом.", ro: "Cafenea cu 30 de locuri; terasă vara." },
        { ru: "Кофейня на 30 мест + горячая кухня: вытяжка с выбросом выше кровли, жироуловитель, терраса летом.", ro: "Cafenea cu 30 de locuri + bucătărie caldă: hotă cu evacuare deasupra acoperișului, separator de grăsimi, terasă vara." },
      ],
      tasks: [
        task({
          spec: "technical", status: "clarify", handedAt: at(-6), due: at(2), round: 2,
          task: { ru: "Вытяжка для кухни и кофемашины, жироуловитель, мощность оборудования.", ro: "Hotă pentru bucătărie și espressor, separator de grăsimi, puterea echipamentelor." },
          result: { ru: "Круг 1: кофемашина и витрины — в пределах 38 кВт, вытяжка не нужна.", ro: "Circuitul 1: espressorul și vitrinele — în limita a 38 kW, hota nu este necesară." },
          next: { ru: "Ждём от арендатора спецификацию кухни и производительность вытяжки", ro: "Așteptăm de la chiriaș specificația bucătăriei și debitul hotei" },
          fields: {
            power: { ru: "Кофейня — 14 кВт; с горячей кухней — до 32 кВт (по спецификации).", ro: "Cafenea — 14 kW; cu bucătărie caldă — până la 32 kW (după specificație)." },
            ventilation: { ru: "Выброс выше кровли: трасса по дворовому фасаду — нужно согласование с соседями.", ro: "Evacuare deasupra acoperișului: traseu pe fațada dinspre curte — necesită acordul vecinilor." },
            safety: { ru: "Противопожарный клапан на воздуховоде кухни.", ro: "Clapetă antifoc pe canalul de aer al bucătăriei." },
          },
          history: [
            line(at(-6), "s-m1", "created"), st(at(-6, 2), "technical", "accepted"), st(at(-5), "technical", "in_work"), st(at(-4), "technical", "review"), st(at(-3), "s-m1", "done"),
            line(at(-1, -4), "s-m1", "requirements", { round: 2 }), st(at(-1, -4), "s-m1", "rework"),
            st(at(-1, -1), "technical", "clarify", { ru: "Нужна спецификация кухонного оборудования и производительность вытяжки.", ro: "E nevoie de specificația echipamentelor de bucătărie și de debitul hotei." }),
          ],
        }),
        task({
          spec: "architect", status: "rework", handedAt: at(-6), due: at(3), round: 2,
          task: { ru: "Планировка зала на 30 мест и зоны кухни; трасса вытяжки.", ro: "Planificarea sălii de 30 de locuri și a zonei bucătăriei; traseul hotei." },
          result: { ru: "Круг 1: зал на 30 мест, бар у входа, подсобное помещение.", ro: "Circuitul 1: sală de 30 de locuri, bar la intrare, spațiu auxiliar." },
          fields: { layout: { ru: "Круг 1: бар у входа, зал вдоль витрины.", ro: "Circuitul 1: bar la intrare, sala de-a lungul vitrinei." }, adaptation: { ru: "Круг 2: кухня вместо подсобного помещения — посадка уменьшается до 26 мест.", ro: "Circuitul 2: bucătăria în locul spațiului auxiliar — locurile scad la 26." } },
          docs: [doc("Планировка зала", "plan", "architect", at(-4), at(0, -3))],
          history: [line(at(-6), "s-m1", "created"), st(at(-6, 3), "architect", "accepted"), st(at(-5), "architect", "in_work"), st(at(-4), "architect", "review"), st(at(-3), "s-m1", "done"), line(at(-1, -4), "s-m1", "requirements", { round: 2 }), st(at(-1, -4), "s-m1", "rework"), line(at(0, -3), "architect", "doc", { doc: "Планировка зала", v: 2 })],
        }),
      ],
    },
    // 3 · an IT office in Dacia 31: partitions for 40 workplaces — the architect is late
    {
      id: "apr-3", opportunityId: "op-c-13", kind: "approval", mode: "parallel", initiatorId: "s-m1", createdAt: at(-5), changedAt: null,
      requirements: [{ ru: "Офис на 40 рабочих мест, 3 переговорные, серверная, отдельный вход и парковка.", ro: "Birou pentru 40 de locuri de muncă, 3 săli de ședințe, cameră de servere, intrare separată și parcare." }],
      tasks: [
        task({
          spec: "architect", status: "in_work", handedAt: at(-5), due: at(-1, -2),
          task: { ru: "Разделить этаж: open space на 40 мест, 3 переговорные, серверная, кухня для персонала.", ro: "Compartimentați etajul: open space pentru 40 de locuri, 3 săli de ședințe, cameră de servere, bucătărie pentru personal." },
          next: { ru: "Отправить вариант перегородок на согласование", ro: "Trimiteți varianta de compartimentare spre aprobare" },
          fields: { division: { ru: "Стеклянные перегородки переговорных; серверная — у шахты.", ro: "Pereți de sticlă pentru sălile de ședințe; camera de servere — lângă puț." } },
          docs: [doc("Обмерный план этажа", "drawing", "architect", at(-4))],
          history: [line(at(-5), "s-m1", "created"), st(at(-4, -3), "architect", "accepted"), st(at(-4), "architect", "in_work")],
        }),
        task({
          spec: "technical", status: "accepted", handedAt: at(-5), due: at(2),
          task: { ru: "Мощность и охлаждение серверной, слаботочные сети, отдельный вход.", ro: "Puterea și răcirea camerei de servere, rețele de curenți slabi, intrare separată." },
          history: [line(at(-5), "s-m1", "created"), st(at(-3), "technical", "accepted")],
        }),
      ],
    },
    // 4 · an optician at Moscova 20: rent-free months and a shopfront — the financial result waits for OWNER GO, the lawyer reviews the draft
    {
      id: "apr-4", opportunityId: "op-c-14", kind: "approval", mode: "sequential", initiatorId: "s-m1", createdAt: at(-9), changedAt: null,
      requirements: [{ ru: "Оптика на первом этаже, витрина на бульвар; 2 месяца без аренды на отделку; вывеска на фасаде.", ro: "Optică la parter, vitrină spre bulevard; 2 luni fără chirie pentru amenajare; firmă pe fațadă." }],
      tasks: [
        task({
          spec: "finance", step: 1, status: "done", handedAt: at(-9), due: at(-5),
          task: { ru: "Оценить арендные каникулы 2 месяца и витринный блок за счёт собственника.", ro: "Evaluați 2 luni fără chirie și blocul de vitrină pe cheltuiala proprietarului." },
          result: { ru: "Каникулы 2 месяца и витринный блок окупаются за ≈ 4 месяца аренды (DEMO). Меняет коммерческие условия — нужен OWNER GO.", ro: "Cele 2 luni fără chirie și blocul de vitrină se recuperează în ≈ 4 luni de chirie (DEMO). Schimbă condițiile comerciale — e nevoie de OWNER GO." },
          finance: { ownerCapex: 650_000, tenantCapex: 2_200_000, opex: 0, rentFree: 2, prep: 6, rent: 401_680, alternative: { ru: "Без каникул и витрины: та же ставка, запуск арендатора позже на 3–4 недели, риск отказа.", ro: "Fără perioadă fără chirie și fără vitrină: aceeași chirie, lansarea chiriașului cu 3–4 săptămâni mai târziu, risc de refuz." }, payback: 4, ownerGo: "required" },
          docs: [doc("Расчёт адаптации · DEMO", "estimate", "finance", at(-7), at(-6))],
          history: [line(at(-9), "s-m1", "created"), st(at(-9, 2), "finance", "accepted"), st(at(-8), "finance", "in_work"), st(at(-6), "finance", "review"), st(at(-5), "s-m1", "done")],
        }),
        task({
          spec: "legal", step: 2, status: "review", handedAt: at(-5), due: at(1),
          task: { ru: "Проверить проект договора: каникулы, вывеска на фасаде, возврат CAPEX при досрочном расторжении.", ro: "Verificați proiectul contractului: perioada fără chirie, firma pe fațadă, returnarea CAPEX la rezilierea anticipată." },
          result: { ru: "Пункты о каникулах и о возврате CAPEX дополнены; вывеска — только по отдельно согласованному дизайну.", ro: "Clauzele privind perioada fără chirie și returnarea CAPEX au fost completate; firma — doar după un design aprobat separat." },
          fields: {
            clauses: { ru: "Каникулы — только на период отделки, с датой начала аренды.", ro: "Perioada fără chirie — doar pe durata amenajării, cu data de începere a chiriei." },
            obligations: { ru: "Собственник — витринный блок; арендатор — отделка и оборудование.", ro: "Proprietarul — blocul de vitrină; chiriașul — amenajarea și echipamentele." },
            risks: { ru: "Досрочное расторжение в первый год — возврат доли CAPEX.", ro: "Rezilierea anticipată în primul an — returnarea unei părți din CAPEX." },
          },
          docs: [doc("Проект договора аренды", "contract", "legal", at(-4), at(-2), at(-1))],
          history: [line(at(-5), "system", "released"), st(at(-5, 3), "legal", "accepted"), st(at(-4), "legal", "in_work"), st(at(-1), "legal", "review")],
        }),
      ],
    },
    // 5 · a fitness studio in Dacia 31: the technical director rejects showers and strength equipment on the upper floor
    {
      id: "apr-5", opportunityId: "op-c-25", kind: "approval", mode: "parallel", initiatorId: "s-m1", createdAt: at(-4), changedAt: null,
      requirements: [{ ru: "Студия 150–200 м², душевые на 6 мест, зона силовых тренажёров.", ro: "Studio de 150–200 m², dușuri pentru 6 persoane, zonă de aparate de forță." }],
      tasks: [
        task({
          spec: "technical", status: "rejected", handedAt: at(-4), due: at(-1),
          task: { ru: "Душевые на 6 мест и нагрузка от силовых тренажёров на этаже.", ro: "Dușuri pentru 6 persoane și sarcina aparatelor de forță pe etaj." },
          result: { ru: "Перекрытие без усиления не допускает силовую зону; канализация душевых возможна только на первом этаже.", ro: "Planșeul fără consolidare nu permite zona de forță; canalizarea dușurilor e posibilă doar la parter." },
          next: { ru: "Менеджеру: предложить первый этаж или формат без силовой зоны", ro: "Managerului: propuneți parterul sau un format fără zonă de forță" },
          history: [line(at(-4), "s-m1", "created"), st(at(-4, 2), "technical", "accepted"), st(at(-3), "technical", "in_work"), st(at(-2), "technical", "rejected", { ru: "Нагрузка на перекрытие превышает допустимую.", ro: "Sarcina pe planșeu depășește limita admisă." })],
        }),
      ],
    },
    // 6 · a dairy producer's own shop at Moscova 20: refrigeration — two new tasks, not yet accepted
    {
      id: "apr-6", opportunityId: "op-c-24", kind: "approval", mode: "parallel", initiatorId: "s-m2", createdAt: at(0, -3), changedAt: null,
      requirements: [{ ru: "Фирменный магазин 100–150 м²: холодильные витрины, холодильная камера, зона выдачи заказов.", ro: "Magazin de brand de 100–150 m²: vitrine frigorifice, cameră frigorifică, zonă de ridicare a comenzilor." }],
      tasks: [
        task({ spec: "technical", status: "handed", handedAt: at(0, -3), due: at(3), task: { ru: "Подтвердить мощность под холодильные витрины и камеру, место для выносных агрегатов.", ro: "Confirmați puterea pentru vitrinele frigorifice și cameră, locul pentru agregatele exterioare." }, history: [line(at(0, -3), "s-m2", "created")] }),
        task({ spec: "architect", status: "handed", handedAt: at(0, -3), due: at(3), task: { ru: "Разместить витрины, камеру и зону выдачи на первом этаже.", ro: "Amplasați vitrinele, camera și zona de ridicare la parter." }, history: [line(at(0, -3), "s-m2", "created")] }),
      ],
    },
    // 7 · the signed TEST lease at Moscova 20: the handover to the property manager and the technical director
    {
      id: "apr-7", opportunityId: "op-c-7", kind: "handover", mode: "parallel", initiatorId: "s-m1", createdAt: at(-5), changedAt: null,
      requirements: [{ ru: "Магазин одежды, нижний уровень: примерочные, освещение торгового зала, передача по акту.", ro: "Magazin de haine, nivelul inferior: cabine de probă, iluminatul sălii, predare prin proces-verbal." }],
      tasks: [
        task({
          spec: "property", status: "in_work", handedAt: at(-5), due: at(9),
          task: { ru: "Подготовить помещение к передаче арендатору и исполнить договорные обязательства собственника.", ro: "Pregătiți spațiul pentru predarea către chiriaș și îndepliniți obligațiile contractuale ale proprietarului." },
          fields: {
            works: { ru: "Примерочные: 4 кабинки, перегородки ГКЛ (DEMO).", ro: "Cabine de probă: 4 cabine, pereți din gips-carton (DEMO)." },
            obligations: { ru: "Собственник: перегородки примерочных и освещение торгового зала.", ro: "Proprietarul: pereții cabinelor de probă și iluminatul sălii." },
            acceptance: { ru: "Акт приёма-передачи — после технической готовности.", ro: "Procesul-verbal de predare — după disponibilitatea tehnică." },
          },
          history: [line(at(-5), "s-m1", "created"), st(at(-4), "property", "accepted"), st(at(-3), "property", "in_work")],
        }),
        task({ spec: "technical", status: "accepted", handedAt: at(-5), due: at(7), task: { ru: "Выполнить согласованные инженерные работы и подписать техническую готовность.", ro: "Executați lucrările inginerești convenite și semnați disponibilitatea tehnică." }, history: [line(at(-5), "s-m1", "created"), st(at(-4), "technical", "accepted")] }),
      ],
    },
  ];
}

/* ================================ shared pieces ================================ */

function useL() {
  const lang = useDeskLang();
  return (text: T2 | null | undefined) => (text ? (lang === "ru" ? text.ru : text.ro) : "");
}

/** a status is always an icon and a word */
function StatusChip({ status }: { status: ApprovalStatus }) {
  const a = useApprovalsText();
  const [tone, icon] = STATUS_TONE[status];
  return <Chip tone={tone} icon={icon} label={a.status[status]} />;
}

/** the decision badge: an investment commitment or a change of commercial terms waits for OWNER GO */
function OwnerGoBadge({ state }: { state: "required" | "granted" }) {
  const a = useApprovalsText();
  return state === "required" ? <Chip tone="attention" icon="flag" label={a.finance.ownerGo.required} /> : <Chip tone="success" icon="checkCircle" label={a.finance.ownerGo.granted} />;
}

function SpecName({ spec, person = false }: { spec: Spec; person?: boolean }) {
  const a = useApprovalsText();
  return <span className="cd-apv-spec"><Icon name={SPEC_ICON[spec]} size={16} /><span>{person ? a.person(a.spec[spec]) : a.spec[spec]}</span></span>;
}

function useWho(ctx: Ctx) {
  const a = useApprovalsText();
  const fmt = useFmt();
  return (who: string) => ((["architect", "technical", "finance", "legal", "property"] as string[]).includes(who) ? a.person(a.spec[who as Spec]) : who === "system" ? "MEGAPARC Desk" : fmt.staffName(ctx.state, who));
}

/** the opportunities of the demonstration funnel, by id (the request names its client, property and stage from them) */
function useViews(ctx: Ctx): Map<string, FunnelView> {
  const minute = Math.floor(ctx.now / 60_000);
  // counted again when the record changes and once a minute
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => new Map(funnelRows(ctx.state, ctx.now).map((view) => [view.id, view])), [ctx.state, minute]);
}
const titleOf = (view: FunnelView | undefined) => (view ? view.company || view.person || "—" : "—");

/** the component-scoped styles of the prototype (the kit's tokens only; hoisted once by React — the production stub never carries them) */
const CSS = `
.cd-apv-top { margin: 0 0 1rem; }
.cd-apv-top__title { margin: 0 0 .35rem; font-size: 1.5rem; font-weight: 700; letter-spacing: -.01em; }
.cd-apv-top .cd-lead { max-width: 52rem; }
.cd-apv-roles { margin: 0 0 1.25rem; display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; }
.cd-apv-roles > span { font-size: var(--cd-fs-caption); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--cd-ink-2); }
.cd-apv-roles .cd-segment__item { min-height: 2.5rem; font-size: .875rem; }
.cd-apv-spec { display: inline-flex; align-items: center; gap: .4rem; min-width: 0; font-weight: 600; }
.cd-apv-spec > .cd-icon { color: var(--cd-darkgrey); }
.cd-apv-grid { display: grid; gap: 1.25rem; grid-template-columns: minmax(0, 1fr); align-items: start; }
.cd .cd-kgrid.cd-apv-kpis > :last-child { grid-column: 1 / -1; }
@media (min-width: 768px) { .cd .cd-kgrid.cd-apv-kpis { grid-template-columns: repeat(6, minmax(0, 1fr)); } .cd .cd-kgrid.cd-apv-kpis > * { grid-column: span 2; } .cd .cd-kgrid.cd-apv-kpis > :nth-child(n + 4) { grid-column: span 3; } }
@media (min-width: 1180px) { .cd .cd-kgrid.cd-apv-kpis { grid-template-columns: repeat(5, minmax(0, 1fr)); } .cd .cd-kgrid.cd-apv-kpis > *, .cd .cd-kgrid.cd-apv-kpis > :nth-child(n + 4) { grid-column: auto; } }
.cd-apv-tags { display: inline-flex; flex-wrap: wrap; justify-content: flex-start; gap: .3rem; }
@media (min-width: 1180px) { .cd-apv-grid { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); } }
.cd-apv-reasons { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--cd-line); }
.cd-apv-reasons button { display: flex; width: 100%; align-items: center; gap: .75rem; min-height: 3.25rem; padding: .6rem .25rem; border: 0; border-bottom: 1px solid var(--cd-line); background: none; text-align: left; cursor: pointer; font-size: .9375rem; color: var(--cd-ink); }
.cd-apv-reasons button:hover { background: var(--cd-paper); }
.cd-apv-reasons b { min-width: 2.5rem; font-size: 1.5rem; font-weight: 700; font-variant-numeric: tabular-nums; text-align: right; }
.cd-apv-reasons span { flex: 1; min-width: 0; }
.cd-apv-reasons .cd-icon { color: var(--cd-ink-3); }
.cd-apv-reasons .is-attention b { color: var(--cd-red-ink); }
.cd-apv-num { padding: .15rem .45rem; border: 0; border-radius: var(--cd-radius); background: none; font: inherit; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--cd-ink); cursor: pointer; text-decoration: underline; text-decoration-color: var(--cd-line-strong); text-underline-offset: .25em; }
.cd-apv-num:hover { background: var(--cd-warm-2); text-decoration-color: var(--cd-ink); }
.cd-apv-num.is-late { color: var(--cd-red-ink); }
.cd-apv-num:disabled { cursor: default; text-decoration: none; color: var(--cd-ink-3); background: none; }
.cd-apv-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: .75rem 1rem; margin: 0 0 1rem; }
.cd-apv-head h3 { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin: 0 0 .25rem; font-size: 1.25rem; font-weight: 700; }
.cd-apv-head p { margin: 0; max-width: 44rem; color: var(--cd-ink-2); font-size: .9375rem; }
.cd-apv-head .cd-actions { margin: 0; }
.cd-apv-lock { display: grid; gap: .6rem; margin: 0 0 1.25rem; padding: 1rem 1.1rem; border: 1px solid var(--cd-line); border-left: 3px solid var(--cd-darkgrey); border-radius: var(--cd-radius-lg); background: var(--cd-paper); }
.cd-apv-lock.is-ready { border-left-color: var(--cd-green); background: var(--cd-green-soft); }
.cd-apv-lock__title { display: flex; align-items: center; gap: .5rem; margin: 0; font-size: 1rem; font-weight: 700; }
.cd-apv-lock__title .cd-icon { color: var(--cd-darkgrey); }
.cd-apv-lock.is-ready .cd-apv-lock__title .cd-icon { color: var(--cd-green); }
.cd-apv-lock p { margin: 0; font-size: .9375rem; }
.cd-apv-lock ul { display: flex; flex-wrap: wrap; gap: .4rem; margin: 0; padding: 0; list-style: none; }
.cd-apv-lock li { display: inline-flex; align-items: center; gap: .4rem; padding: .25rem .5rem; border: 1px solid var(--cd-line); border-radius: var(--cd-radius); background: var(--cd-white); font-size: .8125rem; }
.cd-apv-lock .cd-btn[aria-disabled="true"] .cd-icon { color: var(--cd-ink-2); }
.cd-apv-req { margin: 0 0 1rem; padding: 1rem 1.1rem; border: 1px solid var(--cd-line); border-radius: var(--cd-radius-lg); background: var(--cd-white); box-shadow: var(--cd-shadow-1); }
.cd-apv-req__head { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .75rem; margin: 0 0 .75rem; font-size: .8125rem; color: var(--cd-ink-2); }
.cd-apv-req__head b { color: var(--cd-ink); font-size: .875rem; }
.cd-apv-req__need { margin: 0 0 .9rem; font-size: .9375rem; }
.cd-apv-req__need span { color: var(--cd-ink-2); }
.cd-apv-flow { display: flex; align-items: stretch; gap: .5rem; overflow-x: auto; padding-bottom: .25rem; }
.cd-apv-step { display: grid; align-content: start; gap: .5rem; flex: 1 1 14rem; min-width: 13rem; }
.cd-apv-step__tasks { display: grid; gap: .5rem; }
.cd-apv-step__tasks.is-parallel { grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); }
.cd-apv-step__label { margin: 0; font-size: var(--cd-fs-min); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--cd-ink-3); }
.cd-apv-arrow { display: flex; align-items: center; flex: none; color: var(--cd-ink-3); }
.cd-apv-node { display: grid; gap: .4rem; width: 100%; padding: .7rem .8rem; border: 1px solid var(--cd-line-strong); border-radius: var(--cd-radius); background: var(--cd-white); text-align: left; font: inherit; color: inherit; cursor: pointer; transition: border-color .16s ease, box-shadow .16s ease; }
.cd-apv-node:hover { border-color: var(--cd-ink-3); box-shadow: var(--cd-shadow-2); }
.cd-apv-node.is-attention { box-shadow: inset 3px 0 0 var(--cd-red); }
.cd-apv-node.is-queued { border-style: dashed; background: var(--cd-paper); }
.cd-apv-node__row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .35rem .5rem; }
.cd-apv-node__task { margin: 0; font-size: .875rem; color: var(--cd-ink-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.cd-apv-node__due { display: inline-flex; align-items: center; gap: .3rem; font-size: .8125rem; color: var(--cd-ink-2); }
.cd-apv-node__due.is-late { color: var(--cd-red-ink); font-weight: 600; }
.cd-apv-straight { display: flex; align-items: center; gap: .5rem; margin: .75rem 0 0; font-size: .875rem; color: var(--cd-green); font-weight: 600; }
.cd-apv-fin { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; margin: 0 0 .75rem; }
@media (min-width: 900px) { .cd-apv-fin { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.cd-apv-fin > div { display: grid; gap: .2rem; padding: .7rem .8rem; border: 1px solid var(--cd-line); border-radius: var(--cd-radius); background: var(--cd-white); min-width: 0; }
.cd-apv-fin dt { font-size: var(--cd-fs-min); font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--cd-ink-3); }
.cd-apv-fin dd { margin: 0; font-size: 1.25rem; font-weight: 700; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.cd-apv-fin dd.is-text { font-size: .9375rem; font-weight: 500; }
.cd-apv-fin .is-wide { grid-column: 1 / -1; }
.cd-apv-gobar { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .75rem; margin: 0 0 1rem; padding: .7rem .9rem; border: 1px solid var(--cd-red-line); border-radius: var(--cd-radius); background: var(--cd-white); font-size: .875rem; }
.cd-apv-gobar.is-granted { border-color: var(--cd-green-line); }
.cd-apv-gobar__why { flex: 1 1 16rem; min-width: 0; color: var(--cd-ink-2); }
.cd-apv-docs { display: grid; gap: 0; margin: 0 0 1rem; padding: 0; list-style: none; border: 1px solid var(--cd-line); border-radius: var(--cd-radius-lg); background: var(--cd-white); }
.cd-apv-docs > li { display: grid; gap: .25rem; padding: .65rem .85rem; border-top: 1px solid var(--cd-line); }
.cd-apv-docs > li:first-child { border-top: 0; }
.cd-apv-docs__row { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .6rem; }
.cd-apv-docs__row b { font-size: .9375rem; }
.cd-apv-docs details { font-size: .8125rem; color: var(--cd-ink-2); }
.cd-apv-docs summary { cursor: pointer; }
.cd-apv-docs details ul { margin: .3rem 0 0; padding-left: 1.1rem; }
.cd-apv-actions { display: grid; gap: .25rem; margin: 0 0 1.25rem; padding: 1rem; border: 1px solid var(--cd-line); border-top: 2px solid var(--cd-graphite); border-radius: var(--cd-radius-lg); background: var(--cd-white); }
.cd-apv-actions textarea { min-height: 4.5rem; resize: vertical; }
.cd-apv-actions .cd-actions { margin: .25rem 0 0; }
.cd-apv-linked { display: flex; align-items: flex-start; gap: .5rem; margin: 0 0 1.25rem; font-size: .875rem; color: var(--cd-ink-2); }
.cd-apv-linked .cd-icon { flex: none; margin-top: .1rem; color: var(--cd-darkgrey); }
.cd-apv-mode .cd-segment { justify-self: start; }
.cd-apv-specs { display: grid; gap: .45rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); margin: 0 0 .5rem; }
.cd-apv-order { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; margin: 0 0 1rem; font-size: .875rem; }
.cd-apv-order .cd-tag b { margin-right: .25rem; }
.cd-apv-dt-task { display: grid; gap: .15rem; }
.cd-apv-dt-task small { font-size: .8125rem; color: var(--cd-ink-2); font-weight: 400; }
.cd-apv-handover { margin: 1.5rem 0 0; padding-top: 1.25rem; border-top: 1px solid var(--cd-line); }
.cd-apv-notice { margin: 0 0 1rem; }
@media (max-width: 640px) {
  .cd-apv-flow { flex-direction: column; overflow: visible; }
  .cd-apv-step { min-width: 0; flex: none; }
  .cd-apv-arrow { justify-content: center; transform: rotate(90deg); }
  .cd-apv-head .cd-actions, .cd-apv-head .cd-actions .cd-btn { width: 100%; }
  .cd-apv-lock .cd-btn { width: 100%; white-space: normal; }
}
`;
function Styles() {
  return <style href="cd-proto-approvals" precedence="default">{CSS}</style>;
}

/* ================================ the task card (side panel) ================================ */

function TaskDrawer({ ctx, refId, viewer, onClose, onOpenDeal, onOpenTab }: {
  ctx: Ctx; refId: { req: string; task: string }; viewer: Viewer; onClose: () => void; onOpenDeal?: (opportunityId: string) => void; onOpenTab?: (opportunityId: string) => void;
}) {
  const a = useApprovalsText();
  const F = useFunnelText();
  const L = useL();
  const fmt = useFmt();
  const who = useWho(ctx);
  const views = useViews(ctx);
  const list = useApprovals(ctx.now);
  const req = list?.find((item) => item.id === refId.req);
  const task = req?.tasks.find((item) => item.id === refId.task);
  if (!req || !task) return null;
  const view = views.get(req.opportunityId);
  const late = isOpen(task) && task.due < ctx.now;
  const docsCount = task.docs.reduce((sum, item) => sum + item.versions.length, 0);
  const need = req.requirements[req.requirements.length - 1];
  const nextWords = L(task.next) || (task.status === "handed" ? a.actions.accept : task.status === "accepted" ? a.actions.start : task.status === "in_work" || task.status === "rework" ? a.actions.submit : task.status === "clarify" ? a.reason.tenant_data : task.status === "review" ? a.actions.waitingReview : task.status === "queued" ? a.actions.queued : a.actions.final);
  const facts: [string, ReactNode][] = [
    [a.card.client, <>{titleOf(view)}{view ? <><br /><span className="cd-muted">{F.stage[view.lane] ?? view.lane}</span></> : null}</>],
    [a.card.place, view ? `${placeOf(view)}${view.area ? ` · ${fmt.number(view.area)} m²` : ""}` : "—"],
    [a.card.requirements, <>{L(need)}{req.requirements.length > 1 ? <><br /><span className="cd-muted">{a.deal.round(req.requirements.length)}</span></> : null}</>],
    [a.card.task, L(task.task)],
    [a.card.initiator, fmt.staffName(ctx.state, req.initiatorId)],
    [a.card.specialist, <SpecName key="s" spec={task.spec} person />],
    [a.card.handed, task.handedAt ? fmt.stamp(ctx.state, task.handedAt) : <span className="cd-muted">{a.card.notHanded}</span>],
    [a.card.due, <span key="d" className={late ? "is-late" : undefined}>{fmt.stamp(ctx.state, task.due)}{late ? ` · ${a.dueLate}` : ""}</span>],
    [a.card.status, <StatusChip key="c" status={task.status} />],
    [a.card.result, L(task.result) || <span className="cd-muted">{a.card.noResult}</span>],
    [a.card.docs, docsCount ? String(docsCount) : <span className="cd-muted">{a.docs.none}</span>],
    [a.card.next, nextWords],
  ];
  return (
    <Drawer title={titleOf(view)} kicker={`${a.card.kicker} · ${a.spec[task.spec]}`} onClose={onClose} size="lg"
      head={<div className="cd-drawer__chips"><StatusChip status={task.status} /><span className="cd-tag"><Icon name={SPEC_ICON[task.spec]} size={14} />{a.spec[task.spec]}</span>{task.round > 1 ? <span className="cd-tag">{a.card.round(task.round)}</span> : null}{task.finance ? <OwnerGoBadge state={task.finance.ownerGo} /> : null}<PrototypeMark /></div>}>
      <Styles />
      <dl className="cd-facts cd-facts--two">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <p className="cd-apv-linked"><Icon name="calendar" size={16} /><span>{a.card.linked}</span></p>
      <TaskActions ctx={ctx} req={req} task={task} viewer={viewer} />
      {task.spec === "finance" ? <FinanceBlock ctx={ctx} req={req} task={task} /> : <FieldsBlock ctx={ctx} req={req} task={task} viewer={viewer} />}
      <DocsBlock ctx={ctx} req={req} task={task} viewer={viewer} />
      <section className="cd-sec" aria-label={a.card.history}>
        <h3 className="cd-sec__title"><Icon name="clock" size={16} /><span>{a.card.history}</span></h3>
        <ol className="cd-timeline">
          {[...task.history].sort((x, y) => y.at - x.at).map((item, index) => (
            <li key={`${item.at}-${index}`}>
              <p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(ctx.state, item.at)}</span> · {who(item.who)}</p>
              <p className="cd-timeline__text">
                {item.kind === "created" ? a.history.created(a.person(a.spec[task.spec])) : item.kind === "queued" ? a.history.queued : item.kind === "released" ? a.history.released
                  : item.kind === "status" && item.status ? <>{a.history.status(a.status[item.status])}</> : item.kind === "doc" ? a.history.doc(item.doc ?? "", item.v ?? 1)
                    : item.kind === "fields" ? a.history.fields : item.kind === "requirements" ? a.history.requirements(item.round ?? 2) : a.history.ownerGo}
                {item.comment ? <><br /><span className="cd-muted">{L(item.comment)}</span></> : null}
              </p>
            </li>
          ))}
        </ol>
      </section>
      {onOpenDeal || onOpenTab ? (
        <div className="cd-actions">
          {onOpenTab ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => onOpenTab(req.opportunityId)}><Icon name="checklist" size={14} /><span>{a.card.openTab}</span></button> : null}
          {onOpenDeal && view ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => onOpenDeal(req.opportunityId)}><Icon name="arrowRight" size={14} /><span>{a.card.openDeal}</span></button> : null}
        </div>
      ) : null}
    </Drawer>
  );
}

type ActionOption = { to: ApprovalStatus; label: string; needs?: "comment" | "result"; primary?: boolean; icon: IconName };

function TaskActions({ ctx, req, task, viewer }: { ctx: Ctx; req: Req; task: Task; viewer: Viewer }) {
  const a = useApprovalsText();
  const L = useL();
  const [comment, setComment] = useState("");
  const [result, setResult] = useState(L(task.result));
  const [error, setError] = useState<{ field: "comment" | "result"; text: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mine = viewer === task.spec;
  const approver = viewer === "management" || (viewer === "manager" && ctx.may("offer.send"));
  const acc: ActionOption = { to: "accepted", label: a.actions.accept, primary: true, icon: "check" };
  const clar: ActionOption = { to: "clarify", label: a.actions.clarify, needs: "comment", icon: "alert" };
  const submit: ActionOption = { to: "review", label: a.actions.submit, needs: "result", primary: true, icon: "arrowRight" };
  const own: Partial<Record<ApprovalStatus, ActionOption[]>> = {
    handed: [acc, clar, { to: "rejected", label: a.actions.reject, needs: "comment", icon: "xCircle" }],
    accepted: [{ to: "in_work", label: a.actions.start, primary: true, icon: "clock" }, clar],
    in_work: [submit, clar],
    rework: [submit, clar],
    clarify: [{ to: "in_work", label: a.actions.resume, primary: true, icon: "clock" }],
  };
  const options: ActionOption[] = mine ? own[task.status] ?? [] : approver && task.status === "review" ? [{ to: "done", label: a.actions.approve, primary: true, icon: "checkCircle" }, { to: "rework", label: a.actions.rework, needs: "comment", icon: "arrowLeft" }] : [];
  const showResult = options.some((option) => option.needs === "result");
  const run = (option: ActionOption) => {
    if (option.needs === "comment" && !comment.trim()) { setError({ field: "comment", text: a.actions.commentRequired }); return; }
    if (option.needs === "result" && !result.trim()) { setError({ field: "result", text: a.actions.resultRequired }); return; }
    applyStatus(req.id, task.id, option.to, mine ? task.spec : approver && viewer === "manager" ? ctx.actor.id : "s-mgmt", ctx.now, comment, option.needs === "result" ? result : null);
    setComment(""); setError(null); setNotice(a.actions.applied(a.status[option.to]));
  };
  const note = task.status === "review" && !approver ? a.actions.waitingReview : task.status === "done" || task.status === "rejected" ? a.actions.final : task.status === "queued" ? a.actions.queued : !options.length ? a.actions.notYours : null;
  return (
    <section className="cd-apv-actions" aria-label={a.actions.title}>
      <p className="cd-panel__title"><Icon name="checklist" size={16} />{a.actions.title}</p>
      {notice ? <p className="cd-band cd-band--ok cd-band--inline cd-apv-notice" role="status"><Icon name="checkCircle" size={16} /><span>{notice}</span></p> : null}
      {options.length ? (
        <>
          {showResult ? (
            <Field label={a.actions.resultLabel} required error={error?.field === "result" ? error.text : null}>
              {(control) => <textarea {...control} rows={3} value={result} onChange={(event) => { setResult(event.target.value); setError(null); }} />}
            </Field>
          ) : null}
          <Field label={a.actions.comment} optional hint={options.some((option) => option.needs === "comment") ? a.actions.commentFor(options.filter((option) => option.needs === "comment").map((option) => `«${option.label}»`).join(", ")) : undefined} error={error?.field === "comment" ? error.text : null}>
            {(control) => <textarea {...control} rows={2} value={comment} onChange={(event) => { setComment(event.target.value); setError(null); }} />}
          </Field>
          <div className="cd-actions">
            {options.map((option) => (
              <button key={option.to} type="button" className={`cd-btn ${option.primary ? "is-primary" : option.to === "rejected" ? "is-danger-quiet" : "is-secondary"}`} onClick={() => run(option)}>
                <Icon name={option.icon} size={16} /><span>{option.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
      {note ? <p className="cd-muted">{note}</p> : null}
    </section>
  );
}

function FieldsBlock({ ctx, req, task, viewer }: { ctx: Ctx; req: Req; task: Task; viewer: Viewer }) {
  const a = useApprovalsText();
  const L = useL();
  const spec = task.spec as Exclude<Spec, "finance">;
  const keys = FIELD_KEYS[spec];
  const editable = viewer === task.spec && ["accepted", "in_work", "rework", "clarify"].includes(task.status);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const start = () => { setDraft(Object.fromEntries(keys.map((key) => [key, L(task.fields[key])]))); setEditing(true); setSaved(false); };
  const save = () => {
    patchTask(req.id, task.id, (current) => ({
      ...current,
      fields: { ...current.fields, ...Object.fromEntries(keys.filter((key) => draft[key]?.trim()).map((key) => [key, both(draft[key].trim())])) },
      history: [...current.history, { at: ctx.now, who: current.spec, kind: "fields" }],
    }));
    setEditing(false); setSaved(true);
  };
  return (
    <section className="cd-sec" aria-label={a.card.section[spec]}>
      <h3 className="cd-sec__title"><Icon name={SPEC_ICON[spec]} size={16} /><span>{a.card.section[spec]}</span>
        {editable && !editing ? <span className="cd-sec__aside"><button type="button" className="cd-btn is-tertiary is-sm" onClick={start}><Icon name="note" size={14} /><span>{a.card.edit}</span></button></span> : null}
      </h3>
      {saved ? <p className="cd-band cd-band--ok cd-band--inline" role="status"><Icon name="checkCircle" size={16} /><span>{a.card.saved}</span></p> : null}
      {editing ? (
        <div className="cd-panel">
          {keys.map((key) => (
            <Field key={key} label={a.fields[spec][key]} optional>
              {(control) => <textarea {...control} rows={2} value={draft[key] ?? ""} onChange={(event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }))} />}
            </Field>
          ))}
          <div className="cd-actions">
            <button type="button" className="cd-btn is-tertiary" onClick={() => setEditing(false)}>{a.card.cancel}</button>
            <button type="button" className="cd-btn is-primary" onClick={save}><Icon name="check" size={16} /><span>{a.card.save}</span></button>
          </div>
        </div>
      ) : (
        <dl className="cd-facts cd-facts--two">
          {keys.map((key) => <div key={key}><dt>{a.fields[spec][key]}</dt><dd>{L(task.fields[key]) || <span className="cd-muted">{a.card.empty}</span>}</dd></div>)}
        </dl>
      )}
    </section>
  );
}

function FinanceBlock({ ctx, req, task }: { ctx: Ctx; req: Req; task: Task }) {
  const a = useApprovalsText();
  const L = useL();
  const k = useKitNumbers();
  const fin = task.finance ?? emptyFinance();
  const money = (minor: number | null) => (minor === null ? <span className="cd-muted">{a.card.empty}</span> : k.money(minor, "EUR"));
  const plain = (value: number | null, words: (n: string) => string) => (value === null ? <span className="cd-muted">{a.card.empty}</span> : words(k.number(value)));
  const grant = () => patchTask(req.id, task.id, (current) => ({ ...current, finance: { ...(current.finance ?? emptyFinance()), ownerGo: "granted" }, history: [...current.history, { at: ctx.now, who: ctx.actor.id, kind: "ownerGo" }] }));
  return (
    <section className="cd-sec" aria-label={a.finance.title}>
      <h3 className="cd-sec__title"><Icon name="wallet" size={16} /><span>{a.finance.title}</span><span className="cd-sec__aside"><span className="cd-tag">DEMO</span></span></h3>
      <div className={`cd-apv-gobar${fin.ownerGo === "granted" ? " is-granted" : ""}`}>
        <OwnerGoBadge state={fin.ownerGo} />
        <span className="cd-apv-gobar__why">{a.finance.ownerGo.why}</span>
        {fin.ownerGo === "required" ? (ctx.may("fin.approve")
          ? <button type="button" className="cd-btn is-primary is-sm" onClick={grant}><Icon name="flag" size={14} /><span>{a.finance.ownerGo.record}</span></button>
          : <span className="cd-muted">{a.finance.ownerGo.noRight}</span>) : null}
      </div>
      {ctx.may("fin.read") ? (
        <>
          <dl className="cd-apv-fin">
            <div><dt>{a.finance.ownerCapex}</dt><dd>{money(fin.ownerCapex)}</dd></div>
            <div><dt>{a.finance.tenantCapex}</dt><dd>{money(fin.tenantCapex)}</dd></div>
            <div><dt>{a.finance.opex}</dt><dd>{money(fin.opex)}</dd></div>
            <div><dt>{a.finance.rent}</dt><dd>{money(fin.rent)}</dd></div>
            <div><dt>{a.finance.rentFree}</dt><dd>{plain(fin.rentFree, a.finance.months)}</dd></div>
            <div><dt>{a.finance.prep}</dt><dd>{plain(fin.prep, a.finance.weeks)}</dd></div>
            <div><dt>{a.finance.payback}</dt><dd>{plain(fin.payback, a.finance.months)}</dd></div>
            <div className="is-wide"><dt>{a.finance.alternative}</dt><dd className="is-text">{L(fin.alternative) || <span className="cd-muted">{a.card.empty}</span>}</dd></div>
          </dl>
          <p className="cd-muted">{a.finance.demo} {a.finance.separate}</p>
          {fin.ownerGo === "required" && ctx.may("fin.approve") ? <p className="cd-muted">{a.finance.ownerGo.recordNote}</p> : null}
        </>
      ) : <p className="cd-band cd-band--quiet cd-band--inline"><Icon name="lock" size={16} /><span>{a.finance.hidden}</span></p>}
    </section>
  );
}

function DocsBlock({ ctx, req, task, viewer }: { ctx: Ctx; req: Req; task: Task; viewer: Viewer }) {
  const a = useApprovalsText();
  const fmt = useFmt();
  const who = useWho(ctx);
  const [added, setAdded] = useState<string | null>(null);
  const canAdd = (viewer === task.spec && isOpen(task)) || (viewer === "manager" && isLive(task));
  const add = (files: File[]) => {
    const by = viewer === "manager" ? ctx.actor.id : task.spec;
    for (const file of files) {
      const name = file.name.replace(/\.[^.]+$/, "");
      patchTask(req.id, task.id, (current) => {
        const existing = current.docs.find((item) => item.name === name);
        const docs = existing
          ? current.docs.map((item) => (item.id === existing.id ? { ...item, versions: [...item.versions, { v: item.versions.length + 1, at: ctx.now, by }] } : item))
          : [...current.docs, { id: nextId("doc"), name, kind: "note", versions: [{ v: 1, at: ctx.now, by }] }];
        const v = existing ? existing.versions.length + 1 : 1;
        return { ...current, docs, history: [...current.history, { at: ctx.now, who: by, kind: "doc", doc: name, v }] };
      });
    }
    if (files.length) setAdded(files.map((file) => file.name).join(", "));
  };
  return (
    <section className="cd-sec" aria-label={a.docs.title}>
      <h3 className="cd-sec__title"><Icon name="note" size={16} /><span>{a.docs.title}</span></h3>
      {task.docs.length ? (
        <ul className="cd-apv-docs">
          {task.docs.map((item) => {
            const last = item.versions[item.versions.length - 1];
            const earlier = item.versions.slice(0, -1).reverse();
            return (
              <li key={item.id}>
                <div className="cd-apv-docs__row"><Icon name={item.kind === "visual" ? "image" : "note"} size={16} /><b>{item.name}</b><span className="cd-tag">{a.docs.kind[item.kind] ?? item.kind}</span><span className="cd-tag">{a.docs.version(last.v)}</span></div>
                <span className="cd-muted cd-muted--top">{fmt.stamp(ctx.state, last.at)} · {who(last.by)}</span>
                {earlier.length ? (
                  <details><summary>{a.docs.prev(earlier.length)}</summary><ul>{earlier.map((version) => <li key={version.v}>{a.docs.version(version.v)} · {fmt.stamp(ctx.state, version.at)} · {who(version.by)}</li>)}</ul></details>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <p className="cd-muted">{a.docs.none}</p>}
      {canAdd ? <FileField label={a.docs.upload} buttonLabel={a.docs.uploadButton} multiple onFiles={add} chosen={added ? a.docs.uploaded(added) : null} /> : null}
    </section>
  );
}

/* ================================ the specialists' and management's workspace ================================ */

type RoleKey = Exclude<Spec, "property"> | "management";
const ROLES: RoleKey[] = ["architect", "technical", "finance", "legal", "management"];
type Filter = "open" | "fresh" | "work" | "soon" | "overdue" | "review" | "history";

export function ApprovalsPrototype({ ctx }: { ctx: Ctx }) {
  const a = useApprovalsText();
  const list = useApprovals(ctx.now);
  const [role, setRole] = useState<RoleKey>("management");
  const [opened, setOpened] = useState<{ req: string; task: string } | null>(null);
  const [dealTab, setDealTab] = useState<string | null>(null);
  const [dealCard, setDealCard] = useState<string | null>(null);
  const views = useViews(ctx);
  const deal = dealCard ? views.get(dealCard) ?? null : null;
  return (
    <>
      <Styles />
      <header className="cd-apv-top">
        <p className="cd-eyebrow">{a.eyebrow}</p>
        <h2 className="cd-apv-top__title">{a.title}</h2>
        <p className="cd-lead">{a.lead}</p>
      </header>
      <PrototypeMark variant="band" />
      <div className="cd-apv-roles" role="group" aria-label={a.roles.label}>
        <span>{a.roles.label}</span>
        <div className="cd-segment">
          {ROLES.map((key) => <button key={key} type="button" className="cd-segment__item" aria-pressed={role === key} onClick={() => setRole(key)}><Icon name={key === "management" ? "chart" : SPEC_ICON[key]} size={16} /><span>{a.roles[key]}</span></button>)}
        </div>
      </div>
      {list === null ? null : role === "management"
        ? <ManagementView ctx={ctx} list={list} onTask={setOpened} onDeal={setDealTab} />
        : <SpecialistView key={role} ctx={ctx} list={list} spec={role} onTask={setOpened} />}
      <p className="cd-muted">{a.demoNote}</p>
      {dealTab ? (
        <Drawer title={titleOf(views.get(dealTab))} kicker={a.deal.title} onClose={() => setDealTab(null)} size="lg">
          <DealApprovalsTab ctx={ctx} opportunityId={dealTab} />
        </Drawer>
      ) : null}
      {opened ? <TaskDrawer ctx={ctx} refId={opened} viewer={role} onClose={() => setOpened(null)} onOpenTab={(id) => setDealTab(id)} onOpenDeal={(id) => setDealCard(id)} /> : null}
      {deal ? <OpportunityDrawer key={deal.id} ctx={ctx} view={deal} onClose={() => setDealCard(null)} /> : null}
    </>
  );
}

function SpecialistView({ ctx, list, spec, onTask }: { ctx: Ctx; list: Req[]; spec: Spec; onTask: (ref: { req: string; task: string }) => void }) {
  const a = useApprovalsText();
  const F = useFunnelText();
  const L = useL();
  const k = useKitNumbers();
  const fmt = useFmt();
  const views = useViews(ctx);
  const [filter, setFilter] = useState<Filter>("open");
  const listRef = useRef<HTMLDivElement>(null);
  const mine: Ref[] = list.flatMap((req) => req.tasks.filter((task) => task.spec === spec).map((task) => ({ req, task })));
  const soonEdge = ctx.now + 2 * DAY;
  const groups: Record<Filter, Ref[]> = {
    open: mine.filter(({ task }) => isLive(task)),
    fresh: mine.filter(({ task }) => task.status === "handed"),
    work: mine.filter(({ task }) => ["accepted", "in_work", "rework", "clarify"].includes(task.status)),
    soon: mine.filter(({ task }) => isOpen(task) && task.due >= ctx.now && task.due <= soonEdge),
    overdue: mine.filter(({ task }) => isOpen(task) && task.due < ctx.now),
    review: mine.filter(({ task }) => task.status === "review"),
    history: mine.filter(({ task }) => task.status === "done" || task.status === "rejected"),
  };
  const show = (next: Filter) => { setFilter(next); window.requestAnimationFrame(() => listRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  const rows = groups[filter];
  const columns: DataColumn<Ref>[] = [
    { key: "deal", label: a.list.cols.deal, primary: true, sortValue: ({ req }) => titleOf(views.get(req.opportunityId)), render: ({ req, task }) => <span className="cd-apv-dt-task"><b>{titleOf(views.get(req.opportunityId))}</b><small>{L(task.task)}</small></span> },
    { key: "place", label: a.list.cols.place, wideOnly: true, render: ({ req }) => { const view = views.get(req.opportunityId); return view ? <>{placeOf(view)}<br /><span className="cd-muted">{F.stage[view.lane] ?? view.lane}</span></> : "—"; } },
    { key: "status", label: a.list.cols.status, sortValue: ({ task }) => OPEN.indexOf(task.status), render: ({ task }) => <span className="cd-apv-tags">{task.round > 1 ? <span className="cd-tag">{a.card.round(task.round)}</span> : null}<StatusChip status={task.status} />{task.finance ? <OwnerGoBadge state={task.finance.ownerGo} /> : null}</span> },
    { key: "due", label: a.list.cols.due, sortValue: ({ task }) => task.due, render: ({ task }) => { const late = isOpen(task) && task.due < ctx.now; return <span className={late ? "is-late" : "cd-mono"}>{fmt.stamp(ctx.state, task.due)}{late ? ` · ${a.dueLate}` : ""}</span>; } },
    { key: "handed", label: a.list.cols.handed, wideOnly: true, sortValue: ({ task }) => task.handedAt, render: ({ task }) => (task.handedAt ? <span className="cd-mono">{fmt.stamp(ctx.state, task.handedAt)}</span> : <span className="cd-muted">{a.status.queued}</span>) },
    { key: "initiator", label: a.list.cols.initiator, wideOnly: true, render: ({ req }) => fmt.staffName(ctx.state, req.initiatorId) },
  ];
  const tile = (key: Exclude<Filter, "open" | "history">, icon: IconName, attention = false) => (
    <KpiCard key={key} icon={icon} label={a.kpi[key]} value={k.number(groups[key].length)} note={a.kpiNote[key]} tone={attention && groups[key].length ? "attention" : undefined} onOpen={() => show(key)} />
  );
  const filterLabel: Record<Filter, string> = { open: a.list.all, fresh: a.kpi.fresh, work: a.kpi.work, soon: a.kpi.soon, overdue: a.kpi.overdue, review: a.kpi.review, history: a.list.done };
  return (
    <>
      <div className="cd-kgrid cd-apv-kpis">
        {tile("fresh", "inbox", true)}
        {tile("work", "clock")}
        {tile("soon", "calendar")}
        {tile("overdue", "alert", true)}
        {tile("review", "hourglass")}
      </div>
      <div ref={listRef}>
        <Panel title={`${a.list.title} · ${a.person(a.spec[spec])}`} count={rows.length} className="cd-panelbox--table"
          action={(
            <label className="cd-ld-filter"><span>{a.list.filter}</span>
              <select className="cd-select cd-select--sm" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
                {(Object.keys(filterLabel) as Filter[]).map((key) => <option key={key} value={key}>{filterLabel[key]} · {groups[key].length}</option>)}
              </select>
            </label>
          )}>
          <DataTable<Ref> caption={a.list.title} columns={columns} rows={rows} rowKey={({ task }) => task.id} defaultSort={{ key: "due", dir: "asc" }}
            onOpen={({ req, task }) => onTask({ req: req.id, task: task.id })} rowTone={({ task }) => (isOpen(task) && task.due < ctx.now ? "attention" : null)}
            empty={<EmptyState icon="checkCircle" title={a.list.empty} text={a.list.emptyText} action={filter !== "open" ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setFilter("open")}>{a.list.reset}</button> : undefined} />} />
        </Panel>
      </div>
    </>
  );
}

function ManagementView({ ctx, list, onTask, onDeal }: { ctx: Ctx; list: Req[]; onTask: (ref: { req: string; task: string }) => void; onDeal: (opportunityId: string) => void }) {
  const a = useApprovalsText();
  const F = useFunnelText();
  const L = useL();
  const k = useKitNumbers();
  const fmt = useFmt();
  const views = useViews(ctx);
  const [drill, setDrill] = useState<{ title: string; items: DrillItem[] } | null>(null);
  const approvals = list.filter((req) => req.kind === "approval");
  const all: Ref[] = list.flatMap((req) => req.tasks.map((task) => ({ req, task })));
  const live = all.filter(({ task }) => isLive(task));
  const open = all.filter(({ task }) => isOpen(task));
  const overdue = open.filter(({ task }) => task.due < ctx.now);
  const ownerGo = all.filter(({ task }) => task.finance?.ownerGo === "required" && task.status === "done");
  const waitingReqs = approvals.filter((req) => blockersOf(req).length);
  const waitingRefs: Ref[] = waitingReqs.flatMap((req) => blockersOf(req).map((task) => ({ req, task })));
  const waits = open.map(({ task }) => (ctx.now - (task.handedAt ?? ctx.now)) / DAY);
  const avg = waits.length ? waits.reduce((sum, value) => sum + value, 0) / waits.length : null;
  const tenth = (value: number) => (Math.round(value * 10) / 10).toLocaleString(fmt.intl);
  const show = (title: string, refs: Ref[]) => setDrill({ title, items: refs.map(item) });

  const reasons = new Map<Reason, Ref[]>();
  for (const ref of waitingRefs) { const reason = reasonOf(ref.task, ctx.now); reasons.set(reason, [...(reasons.get(reason) ?? []), ref]); }
  const reasonRows = [...reasons].sort((x, y) => y[1].length - x[1].length);

  type SpecRow = { spec: Spec; open: Ref[]; overdue: Ref[]; review: Ref[]; wait: number | null };
  const specRows: SpecRow[] = (["architect", "technical", "finance", "legal", "property"] as Spec[]).map((spec) => {
    const mine = live.filter(({ task }) => task.spec === spec);
    const opened = mine.filter(({ task }) => isOpen(task));
    const w = opened.map(({ task }) => (ctx.now - (task.handedAt ?? ctx.now)) / DAY);
    return { spec, open: mine, overdue: opened.filter(({ task }) => task.due < ctx.now), review: opened.filter(({ task }) => task.status === "review"), wait: w.length ? w.reduce((s, v) => s + v, 0) / w.length : null };
  });
  const num = (refs: Ref[], title: string, late = false) => <button type="button" className={`cd-apv-num${late && refs.length ? " is-late" : ""}`} disabled={!refs.length} onClick={() => show(title, refs)}>{k.number(refs.length)}</button>;
  const specColumns: DataColumn<SpecRow>[] = [
    { key: "spec", label: a.mgmt.cols.spec, primary: true, render: (row) => <SpecName spec={row.spec} /> },
    { key: "open", label: a.mgmt.cols.open, num: true, sortValue: (row) => row.open.length, render: (row) => num(row.open, a.mgmt.drill.spec(a.spec[row.spec])) },
    { key: "overdue", label: a.mgmt.cols.overdue, num: true, sortValue: (row) => row.overdue.length, render: (row) => num(row.overdue, `${a.mgmt.drill.spec(a.spec[row.spec])} · ${a.mgmt.cols.overdue}`, true) },
    { key: "review", label: a.mgmt.cols.review, num: true, sortValue: (row) => row.review.length, render: (row) => num(row.review, `${a.mgmt.drill.spec(a.spec[row.spec])} · ${a.mgmt.cols.review}`) },
    { key: "wait", label: a.mgmt.cols.wait, num: true, sortValue: (row) => row.wait, render: (row) => (row.wait === null ? <span className="cd-muted">—</span> : <span className="cd-mono">{tenth(row.wait)}</span>) },
  ];

  type DealRow = { req: Req; view: FunnelView | undefined; blockers: Task[]; since: number; reason: Reason };
  const severity: Reason[] = ["overdue", "owner_go", "tenant_data", "requirements", "not_accepted", "review", "previous", "workload"];
  const dealRows: DealRow[] = waitingReqs.map((req) => {
    const blockers = blockersOf(req);
    const since = Math.min(...blockers.map((task) => task.handedAt ?? req.createdAt));
    const reason = blockers.map((task) => reasonOf(task, ctx.now)).sort((x, y) => severity.indexOf(x) - severity.indexOf(y))[0] ?? "workload";
    return { req, view: views.get(req.opportunityId), blockers, since, reason };
  });
  const dealColumns: DataColumn<DealRow>[] = [
    { key: "deal", label: a.mgmt.dealCols.deal, primary: true, sortValue: (row) => titleOf(row.view), render: (row) => <span className="cd-apv-dt-task"><b>{titleOf(row.view)}</b><small>{row.view ? placeOf(row.view) : ""}</small></span> },
    { key: "stage", label: a.mgmt.dealCols.stage, wideOnly: true, render: (row) => (row.view ? F.stage[row.view.lane] ?? row.view.lane : "—") },
    { key: "waiting", label: a.mgmt.dealCols.waiting, render: (row) => <span className="cd-apv-tags">{[...new Set(row.blockers.map((task) => task.spec))].map((spec) => <span key={spec} className="cd-tag"><Icon name={SPEC_ICON[spec]} size={14} />{a.spec[spec]}</span>)}</span> },
    { key: "since", label: a.mgmt.dealCols.since, sortValue: (row) => row.since, render: (row) => <span className="cd-mono">{fmt.stamp(ctx.state, row.since)}</span> },
    { key: "reason", label: a.mgmt.dealCols.reason, render: (row) => <span className={row.reason === "overdue" || row.reason === "owner_go" ? "is-late" : undefined}>{a.reason[row.reason]}</span> },
  ];

  function item(ref: Ref): DrillItem {
    const view = views.get(ref.req.opportunityId);
    const late = isOpen(ref.task) && ref.task.due < ctx.now;
    return {
      id: ref.task.id,
      title: `${titleOf(view)} · ${a.spec[ref.task.spec]}`,
      meta: L(ref.task.task),
      owner: a.person(a.spec[ref.task.spec]),
      reason: a.reason[reasonOf(ref.task, ctx.now)],
      duration: ref.task.handedAt ? a.mgmt.days(tenth((ctx.now - ref.task.handedAt) / DAY)) : undefined,
      due: { text: fmt.stamp(ctx.state, ref.task.due), late },
      status: <StatusChip status={ref.task.status} />,
      onOpen: () => onTask({ req: ref.req.id, task: ref.task.id }),
    };
  }
  const dealItem = (row: DealRow): DrillItem => ({
    id: row.req.id,
    title: titleOf(row.view),
    meta: row.view ? `${placeOf(row.view)} · ${F.stage[row.view.lane] ?? row.view.lane}` : undefined,
    reason: a.reason[row.reason],
    duration: a.mgmt.days(tenth((ctx.now - row.since) / DAY)),
    status: <span className="cd-tag">{[...new Set(row.blockers.map((task) => a.spec[task.spec]))].join(" · ")}</span>,
    onOpen: () => { setDrill(null); onDeal(row.req.opportunityId); },
  });

  return (
    <>
      <div className="cd-kgrid cd-apv-kpis">
        <KpiCard icon="deals" label={a.mgmt.kpi.deals} value={k.number(waitingReqs.length)} note={a.mgmt.kpiNote.deals} onOpen={() => setDrill({ title: a.mgmt.kpi.deals, items: dealRows.map(dealItem) })} />
        <KpiCard icon="checklist" label={a.mgmt.kpi.open} value={k.number(open.length)} note={a.mgmt.kpiNote.open} onOpen={() => show(a.mgmt.kpi.open, open)} />
        <KpiCard icon="alert" label={a.mgmt.kpi.overdue} value={k.number(overdue.length)} note={a.mgmt.kpiNote.overdue} tone={overdue.length ? "attention" : undefined} onOpen={() => show(a.mgmt.kpi.overdue, overdue)} />
        <KpiCard icon="hourglass" label={a.mgmt.kpi.wait} value={avg === null ? null : tenth(avg)} unit={avg === null ? undefined : a.mgmt.days("").trim()} raw={avg} note={a.mgmt.kpiNote.wait} onOpen={() => show(a.mgmt.kpi.wait, open)} />
        <KpiCard icon="flag" label={a.mgmt.kpi.ownerGo} value={k.number(ownerGo.length)} note={a.mgmt.kpiNote.ownerGo} tone={ownerGo.length ? "attention" : undefined} onOpen={() => show(a.mgmt.kpi.ownerGo, ownerGo)} />
      </div>
      <Panel title={a.mgmt.deals} count={dealRows.length} className="cd-panelbox--table">
        <DataTable<DealRow> caption={a.mgmt.deals} columns={dealColumns} rows={dealRows} rowKey={(row) => row.req.id} defaultSort={{ key: "since", dir: "asc" }} onOpen={(row) => onDeal(row.req.opportunityId)}
          rowTone={(row) => (row.reason === "overdue" || row.reason === "owner_go" ? "attention" : null)} empty={<EmptyState icon="checkCircle" title={a.mgmt.none} />} />
      </Panel>
      <div className="cd-apv-grid">
        <Panel title={a.mgmt.bySpec} className="cd-panelbox--table">
          <DataTable<SpecRow> caption={a.mgmt.bySpec} columns={specColumns} rows={specRows} rowKey={(row) => row.spec} />
        </Panel>
        <Panel title={a.mgmt.byReason} count={waitingRefs.length}>
          {reasonRows.length ? (
            <ul className="cd-apv-reasons">
              {reasonRows.map(([reason, refs]) => (
                <li key={reason}>
                  <button type="button" className={reason === "overdue" || reason === "owner_go" ? "is-attention" : undefined} onClick={() => show(a.reason[reason], refs)}>
                    <b>{k.number(refs.length)}</b><span>{a.reason[reason]}</span><Icon name="arrowRight" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="checkCircle" title={a.mgmt.none} />}
        </Panel>
      </div>
      {drill ? (
        <DrillPanel title={drill.title} kicker={a.title} count={drill.items.length} onClose={() => setDrill(null)}>
          <DrillList label={a.mgmt.drill.tasks} items={drill.items} />
        </DrillPanel>
      ) : null}
    </>
  );
}

/* ================================ the «Согласования» tab of one opportunity ================================ */

export function DealApprovalsTab({ ctx, opportunityId }: { ctx: Ctx; opportunityId: string }) {
  const a = useApprovalsText();
  const L = useL();
  const fmt = useFmt();
  const views = useViews(ctx);
  const list = useApprovals(ctx.now);
  const [opened, setOpened] = useState<{ req: string; task: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const [changing, setChanging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  if (list === null) return null;
  const view = views.get(opportunityId);
  const mine = list.filter((req) => req.opportunityId === opportunityId);
  const approvals = mine.filter((req) => req.kind === "approval");
  const handover = mine.find((req) => req.kind === "handover") ?? null;
  const blockers = approvals.flatMap(blockersOf);
  const rejected = approvals.flatMap(rejectedOf);
  const goPending = blockers.some((task) => task.finance?.ownerGo === "required" && task.status === "done");
  const locked = blockers.length > 0 || rejected.length > 0;
  const mayRequest = ctx.may("offer.send");
  const signed = view?.lane === "contract_signed";
  const startHandover = () => {
    const now = ctx.now;
    const mk = (spec: Spec, text: T2, due: number): Task => ({ id: nextId("apt"), spec, step: 1, status: "handed", handedAt: now, due, round: 1, task: text, result: null, next: null, docs: [], fields: {}, history: [{ at: now, who: ctx.actor.id, kind: "created" }] });
    write((items) => [...items, {
      id: nextId("apr"), opportunityId, kind: "handover", mode: "parallel", initiatorId: ctx.actor.id, createdAt: now, changedAt: null,
      requirements: [both(fmt.server(ctx.state.clients.find((client) => client.id === view?.clientId)?.needs ?? "") || "—")],
      tasks: [mk("property", { ru: "Подготовить помещение к передаче арендатору и исполнить договорные обязательства собственника", ro: "Pregătiți spațiul pentru predarea către chiriaș și îndepliniți obligațiile contractuale ale proprietarului" }, now + 10 * DAY),
        mk("technical", { ru: "Выполнить согласованные инженерные работы и подписать техническую готовность", ro: "Executați lucrările inginerești convenite și semnați disponibilitatea tehnică" }, now + 7 * DAY)],
    }]);
  };

  const requestButton = mayRequest ? <button type="button" className={`cd-btn ${approvals.length || signed ? "is-secondary" : "is-primary"}`} onClick={() => { setAsking(true); setNotice(null); }}><Icon name="plus" size={16} /><span>{a.deal.request}</span></button> : null;

  return (
    <div className="cd-apv">
      <Styles />
      <div className="cd-apv-head">
        <div>
          <h3>{a.deal.title} <PrototypeMark /></h3>
          <p>{a.deal.lead}</p>
        </div>
        <div className="cd-actions">
          {approvals.length && mayRequest ? <button type="button" className="cd-btn is-tertiary" onClick={() => setChanging(true)}><Icon name="note" size={16} /><span>{a.deal.changed}</span></button> : null}
          {approvals.length ? requestButton : null}
        </div>
      </div>
      {notice ? <p className="cd-band cd-band--ok cd-band--inline" role="status"><Icon name="checkCircle" size={16} /><span>{notice}</span></p> : null}
      {!mayRequest ? <p className="cd-muted">{a.deal.noRight}</p> : null}

      {approvals.length ? (
        <>
          <div className={`cd-apv-lock${locked ? "" : " is-ready"}`} role="status">
            <p className="cd-apv-lock__title"><Icon name={locked ? "lock" : "checkCircle"} size={18} /><span>{a.deal.lock.title}</span></p>
            <p>{locked ? a.deal.lock.locked : a.deal.lock.ready}</p>
            {locked ? (
              <ul>
                {[...blockers, ...rejected].map((task) => <li key={task.id}><Icon name={SPEC_ICON[task.spec]} size={14} />{a.spec[task.spec]} <StatusChip status={task.status} />{task.finance?.ownerGo === "required" && task.status === "done" ? <OwnerGoBadge state="required" /> : null}</li>)}
              </ul>
            ) : null}
            {locked && goPending ? <p className="cd-muted cd-muted--top">{a.deal.lock.ownerGo} · {a.finance.ownerGo.why}</p> : null}
            <div>
              {locked
                ? <button type="button" className="cd-btn is-secondary" aria-disabled="true" title={a.deal.lock.locked} onClick={(event) => event.preventDefault()}><Icon name="lock" size={16} /><span>{a.deal.lock.action}</span></button>
                : <button type="button" className="cd-btn is-primary" onClick={() => setConfirmed(true)}><Icon name="offer" size={16} /><span>{a.deal.lock.action}</span></button>}
            </div>
            {confirmed && !locked ? <p className="cd-muted cd-muted--top">{a.deal.lock.done}</p> : null}
          </div>
          {approvals.map((req) => <RequestCard key={req.id} ctx={ctx} req={req} onOpen={(taskId) => setOpened({ req: req.id, task: taskId })} />)}
        </>
      ) : signed ? null : (
        <EmptyState icon="checkCircle" title={a.deal.empty} text={a.deal.emptyText} action={requestButton ?? undefined} />
      )}
      {!approvals.length ? <p className="cd-apv-straight"><Icon name="arrowRight" size={16} /><span>{a.deal.straight}</span></p> : null}

      {signed || handover ? (
        <section className="cd-apv-handover" aria-label={a.deal.handover.title}>
          <div className="cd-apv-head">
            <div><h3><Icon name="key" size={18} />{a.deal.handover.title}</h3><p>{a.deal.handover.lead}</p></div>
            {!handover && (ctx.may("offer.send") || ctx.may("deal.close")) ? <div className="cd-actions"><button type="button" className="cd-btn is-primary" onClick={startHandover}><Icon name="arrowRight" size={16} /><span>{a.deal.handover.start}</span></button></div> : null}
          </div>
          {handover ? <RequestCard ctx={ctx} req={handover} onOpen={(taskId) => setOpened({ req: handover.id, task: taskId })} /> : null}
        </section>
      ) : null}

      {asking && view ? <RequestDialog ctx={ctx} view={view} onClose={() => setAsking(false)} onSent={() => { setAsking(false); setNotice(a.dialog.sent); }} /> : null}
      {changing ? <ChangeDialog ctx={ctx} requests={approvals} lastNeed={L(approvals[approvals.length - 1]?.requirements.slice(-1)[0])} onClose={() => setChanging(false)} /> : null}
      {opened ? <TaskDrawer ctx={ctx} refId={opened} viewer="manager" onClose={() => setOpened(null)} /> : null}
    </div>
  );
}

/** one request as a small flow: the steps in order, the parallel tasks of a step side by side */
function RequestCard({ ctx, req, onOpen }: { ctx: Ctx; req: Req; onOpen: (taskId: string) => void }) {
  const a = useApprovalsText();
  const L = useL();
  const fmt = useFmt();
  const steps = [...new Set(req.tasks.map((task) => task.step))].sort((x, y) => x - y);
  const round = req.requirements.length;
  return (
    <article className="cd-apv-req">
      {round > 1 && req.changedAt ? <p className="cd-band cd-band--warn cd-band--inline" role="note"><Icon name="alert" size={16} /><span>{a.deal.reapproval(round, fmt.stamp(ctx.state, req.changedAt))}</span></p> : null}
      <p className="cd-apv-req__head">
        <span className="cd-tag"><Icon name={req.mode === "parallel" ? "menu" : "arrowRight"} size={14} />{req.kind === "handover" ? a.deal.handover.started : req.mode === "parallel" ? a.deal.parallel : a.deal.sequential}</span>
        <span>{a.deal.initiator}: <b>{fmt.staffName(ctx.state, req.initiatorId)}</b></span>
        <span>{a.deal.created}: <span className="cd-mono">{fmt.stamp(ctx.state, req.createdAt)}</span></span>
      </p>
      <p className="cd-apv-req__need"><span>{a.deal.requirements}{round > 1 ? ` · ${a.deal.round(round)}` : ""}: </span>{L(req.requirements[round - 1])}</p>
      <div className="cd-apv-flow">
        {steps.map((step, index) => (
          <Fragment key={step}>
            {index > 0 ? <span className="cd-apv-arrow" aria-hidden="true"><Icon name="arrowRight" size={20} /></span> : null}
            <div className="cd-apv-step">
              {steps.length > 1 ? <p className="cd-apv-step__label">{a.deal.step(step)}{req.tasks.filter((task) => task.step === step).length > 1 ? ` · ${a.deal.parallel}` : ""}</p> : null}
              <div className={`cd-apv-step__tasks${req.tasks.filter((task) => task.step === step).length > 1 ? " is-parallel" : ""}`}>
              {req.tasks.filter((task) => task.step === step).map((task) => {
                const late = isOpen(task) && task.due < ctx.now;
                const tone = late || task.status === "review" || (task.finance?.ownerGo === "required" && task.status === "done") ? " is-attention" : task.status === "queued" ? " is-queued" : "";
                return (
                  <button key={task.id} type="button" className={`cd-apv-node${tone}`} onClick={() => onOpen(task.id)}>
                    <span className="cd-apv-node__row"><SpecName spec={task.spec} />{task.round > 1 ? <span className="cd-tag">{a.card.round(task.round)}</span> : null}</span>
                    <span className="cd-apv-node__row"><StatusChip status={task.status} />{task.finance ? <OwnerGoBadge state={task.finance.ownerGo} /> : null}</span>
                    <span className="cd-apv-node__task">{L(task.task)}</span>
                    <span className={`cd-apv-node__due${late ? " is-late" : ""}`}><Icon name={late ? "alert" : "clock"} size={14} />{fmt.stamp(ctx.state, task.due)}{late ? ` · ${a.dueLate}` : ""}</span>
                  </button>
                );
              })}
              </div>
            </div>
          </Fragment>
        ))}
      </div>
    </article>
  );
}

/** «Запросить согласование»: who (several), parallel or in sequence, the task, the tenant's requirements, the due date, documents */
function RequestDialog({ ctx, view, onClose, onSent }: { ctx: Ctx; view: FunnelView; onClose: () => void; onSent: () => void }) {
  const a = useApprovalsText();
  const fmt = useFmt();
  const needs = ctx.state.clients.find((client) => client.id === view.clientId)?.needs ?? "";
  const [specs, setSpecs] = useState<Spec[]>([]);
  const [mode, setMode] = useState<"parallel" | "sequential">("parallel");
  const [task, setTask] = useState("");
  const [requirements, setRequirements] = useState(fmt.server(needs));
  const [due, setDue] = useState<number | null>(ctx.now + 3 * DAY);
  const [files, setFiles] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const ordered = SPECS.filter((spec) => specs.includes(spec));
  const toggle = (spec: Spec) => { setSpecs((prev) => (prev.includes(spec) ? prev.filter((item) => item !== spec) : [...prev, spec])); setErrors((prev) => ({ ...prev, who: "" })); };
  const send = () => {
    const next: Record<string, string> = {};
    if (!ordered.length) next.who = a.dialog.whoError;
    if (!task.trim()) next.task = a.dialog.taskError;
    if (!requirements.trim()) next.requirements = a.dialog.requirementsError;
    if (due === null) next.due = a.dialog.dueError;
    setErrors(next);
    if (Object.values(next).some(Boolean) || due === null) return;
    const now = ctx.now;
    const tasks: Task[] = ordered.map((spec, index) => {
      const step = mode === "parallel" ? 1 : index + 1;
      const first = step === 1;
      return {
        id: nextId("apt"), spec, step, status: first ? "handed" : "queued", handedAt: first ? now : null, due: mode === "parallel" ? due : Math.max(due, now + (index + 1) * DAY), round: 1,
        task: both(task.trim()), result: null, next: null, fields: {}, finance: spec === "finance" ? emptyFinance() : undefined,
        docs: files.map((name) => ({ id: nextId("doc"), name, kind: "note", versions: [{ v: 1, at: now, by: ctx.actor.id }] })),
        history: [{ at: now, who: ctx.actor.id, kind: first ? "created" : "queued" }],
      };
    });
    write((list) => [...list, { id: nextId("apr"), opportunityId: view.id, kind: "approval", mode, requirements: [both(requirements.trim())], initiatorId: ctx.actor.id, createdAt: now, changedAt: null, tasks }]);
    onSent();
  };
  return (
    <Drawer title={a.dialog.title} kicker={`${a.dialog.kicker} · ${titleOf(view)}`} onClose={onClose} size="md">
      <Styles />
      <fieldset className="cd-outcomes">
        <legend className="cd-outcomes__label">{a.dialog.who}</legend>
        <div className="cd-apv-specs">
          {SPECS.map((spec) => (
            <label key={spec} className={`cd-outcome is-neutral${specs.includes(spec) ? " is-on" : ""}`}>
              <input type="checkbox" checked={specs.includes(spec)} onChange={() => toggle(spec)} />
              <span className="cd-outcome__name"><Icon name={SPEC_ICON[spec]} size={15} />{a.spec[spec]}</span>
              <span className="cd-outcome__hint">{a.person(a.spec[spec])}</span>
            </label>
          ))}
        </div>
        <p className="cd-field__help">{a.dialog.whoHint}</p>
        {errors.who ? <FieldError text={errors.who} /> : null}
      </fieldset>
      <div className="cd-field cd-apv-mode" role="group" aria-label={a.dialog.mode}>
        <span className="cd-field__label">{a.dialog.mode}</span>
        <div className="cd-segment">
          <button type="button" className="cd-segment__item" aria-pressed={mode === "parallel"} onClick={() => setMode("parallel")}>{a.deal.parallel}</button>
          <button type="button" className="cd-segment__item" aria-pressed={mode === "sequential"} onClick={() => setMode("sequential")}>{a.deal.sequential}</button>
        </div>
        <p className="cd-field__help">{mode === "parallel" ? a.dialog.parallelHint : a.dialog.sequentialHint}</p>
      </div>
      {ordered.length > 1 ? (
        <div className="cd-apv-order" aria-label={a.dialog.order}>
          {ordered.map((spec, index) => (
            <Fragment key={spec}>
              {index > 0 ? <Icon name={mode === "parallel" ? "plus" : "arrowRight"} size={14} /> : null}
              <span className="cd-tag">{mode === "sequential" ? <b>{index + 1}</b> : null}{a.spec[spec]}</span>
            </Fragment>
          ))}
        </div>
      ) : null}
      <Field label={a.dialog.task} hint={a.dialog.taskHint} required error={errors.task || null}>
        {(control) => <textarea {...control} rows={3} value={task} onChange={(event) => { setTask(event.target.value); setErrors((prev) => ({ ...prev, task: "" })); }} />}
      </Field>
      <Field label={a.dialog.requirements} required error={errors.requirements || null}>
        {(control) => <textarea {...control} rows={3} value={requirements} onChange={(event) => { setRequirements(event.target.value); setErrors((prev) => ({ ...prev, requirements: "" })); }} />}
      </Field>
      <DueField label={a.dialog.due} value={due} onChange={(value) => { setDue(value); setErrors((prev) => ({ ...prev, due: "" })); }} min={ctx.now} required error={errors.due || null} />
      <FileField label={a.dialog.docs} hint={a.dialog.docsHint} multiple onFiles={(chosen) => setFiles(chosen.map((file) => file.name.replace(/\.[^.]+$/, "")))} chosen={files.length ? files.join(", ") : null} />
      <div className="cd-actions">
        <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{a.card.cancel}</button>
        <button type="button" className="cd-btn is-primary" onClick={send}><Icon name="arrowRight" size={16} /><span>{a.dialog.submit}</span></button>
      </div>
    </Drawer>
  );
}

/** «Требования арендатора изменились»: the affected approvals go round again; the earlier round stays in each task's history */
function ChangeDialog({ ctx, requests, lastNeed, onClose }: { ctx: Ctx; requests: Req[]; lastNeed: string; onClose: () => void }) {
  const a = useApprovalsText();
  const L = useL();
  const [text, setText] = useState(lastNeed);
  const candidates: Ref[] = requests.flatMap((req) => req.tasks.filter((task) => task.status !== "queued").map((task) => ({ req, task })));
  const [picked, setPicked] = useState<string[]>(() => candidates.filter(({ task }) => task.spec === "technical" || task.spec === "architect" || task.spec === "finance").map(({ task }) => task.id));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = () => {
    const next: Record<string, string> = {};
    if (!text.trim() || text.trim() === lastNeed.trim()) next.text = a.change.textError;
    if (!picked.length) next.affected = a.change.affectedError;
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    const now = ctx.now;
    write((list) => list.map((req) => {
      if (!requests.some((item) => item.id === req.id)) return req;
      const touched = req.tasks.some((task) => picked.includes(task.id));
      if (!touched) return req;
      const round = req.requirements.length + 1;
      return {
        ...req, requirements: [...req.requirements, both(text.trim())], changedAt: now,
        tasks: req.tasks.map((task) => {
          if (!picked.includes(task.id)) return task;
          const status: ApprovalStatus = task.status === "handed" ? "handed" : "rework";
          return {
            ...task, status, round, handedAt: task.handedAt ?? now, due: Math.max(task.due, now + 2 * DAY),
            finance: task.finance ? { ...task.finance, ownerGo: "required" } : undefined,
            history: [...task.history, { at: now, who: ctx.actor.id, kind: "requirements", round }, ...(status !== task.status ? [{ at: now, who: ctx.actor.id, kind: "status" as const, status }] : [])],
          };
        }),
      };
    }));
    onClose();
  };
  return (
    <Drawer title={a.change.title} kicker={a.change.kicker} onClose={onClose} size="md">
      <Styles />
      <Field label={a.change.text} required error={errors.text || null}>
        {(control) => <textarea {...control} rows={4} value={text} onChange={(event) => { setText(event.target.value); setErrors((prev) => ({ ...prev, text: "" })); }} />}
      </Field>
      <fieldset className="cd-outcomes">
        <legend className="cd-outcomes__label">{a.change.affected}</legend>
        <div className="cd-outcomes__list">
          {candidates.map(({ task }) => (
            <label key={task.id} className={`cd-outcome is-neutral${picked.includes(task.id) ? " is-on" : ""}`}>
              <input type="checkbox" checked={picked.includes(task.id)} onChange={() => { setPicked((prev) => (prev.includes(task.id) ? prev.filter((id) => id !== task.id) : [...prev, task.id])); setErrors((prev) => ({ ...prev, affected: "" })); }} />
              <span className="cd-outcome__name"><Icon name={SPEC_ICON[task.spec]} size={15} />{a.spec[task.spec]} · {a.status[task.status]}</span>
              <span className="cd-outcome__hint">{L(task.task)}</span>
            </label>
          ))}
        </div>
        <p className="cd-field__help">{a.change.affectedHint}</p>
        {errors.affected ? <FieldError text={errors.affected} /> : null}
      </fieldset>
      <div className="cd-actions">
        <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{a.card.cancel}</button>
        <button type="button" className="cd-btn is-primary" onClick={send}><Icon name="arrowRight" size={16} /><span>{a.change.submit}</span></button>
      </div>
    </Drawer>
  );
}

