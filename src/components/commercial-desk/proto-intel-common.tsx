"use client";

import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Chip, type Tone } from "@/components/commercial-desk/ui";
import type { IconName } from "@/components/commercial-desk/icons";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the shared contract of the prototype (OWNER «SEARCH & MARKET INTELLIGENCE», 11.12.2026:
 * an interactive UI prototype inside «Аналитика» for the 12:00 presentation — no server, no migrations, no new API). One file for the
 * parts every tab uses: the tabs, the five kinds of information (fact · external estimate · forecast · hypothesis · AI recommendation),
 * the demo note. The interface is RO / RU only (OWNER «LANGUAGE POLICY», 10.12.2026); search queries and public content may be RO / RU / EN.
 * Imported only through prototypes.tsx → the production edition never carries these words.
 */

export type IntelTab = "overview" | "demand" | "competitors" | "seo" | "content" | "actions" | "sources";
export const INTEL_TABS: readonly IntelTab[] = ["overview", "demand", "competitors", "seo", "content", "actions", "sources"];

/** what a figure is — never a search interest shown as confirmed leasing demand, never a forecast shown as a fact */
export type Trust = "fact" | "estimate" | "forecast" | "hypothesis" | "ai";

/** how a source reaches the Desk — never an unconnected integration shown as working */
export type SourceState = "working" | "manual" | "prepared" | "unchecked" | "off";

const TRUST_LOOK: Record<Trust, { tone: Tone; icon: IconName }> = {
  fact: { tone: "success", icon: "checkCircle" },
  estimate: { tone: "info", icon: "globe" },
  forecast: { tone: "pending", icon: "pulse" },
  hypothesis: { tone: "neutral", icon: "note" },
  // not red: red is kept for «needs action now» (OWNER «PRODUCT EXCELLENCE», d5 kit A1 palette by role)
  ai: { tone: "neutral", icon: "flag" },
};

const STATE_LOOK: Record<SourceState, { tone: Tone; icon: IconName }> = {
  working: { tone: "success", icon: "checkCircle" },
  manual: { tone: "info", icon: "note" },
  prepared: { tone: "pending", icon: "hourglass" },
  unchecked: { tone: "neutral", icon: "alert" },
  off: { tone: "done", icon: "ban" },
};

const RU = {
  parts: { report: "Коммерческая аналитика", intel: "Search & Market Intelligence" },
  tabs: {
    overview: "Обзор", demand: "Рыночный спрос", competitors: "Конкуренты", seo: "SEO и AI Search",
    content: "Контент и возможности", actions: "Рекомендации и действия", sources: "Источники данных",
  } satisfies Record<IntelTab, string>,
  trust: {
    fact: "Факт", estimate: "Внешняя оценка", forecast: "Прогноз", hypothesis: "Гипотеза", ai: "Рекомендация AI",
  } satisfies Record<Trust, string>,
  trustNote: {
    fact: "Фактическая статистика подключённого источника",
    estimate: "Оценка внешнего сервиса — не точное число",
    forecast: "Расчёт на будущее по допущениям",
    hypothesis: "Предположение для проверки",
    ai: "Предложение системы — решение принимает руководитель",
  } satisfies Record<Trust, string>,
  state: {
    working: "Работает", manual: "Ручной ввод", prepared: "Подготовлено · ждёт доступа", unchecked: "Не проверено", off: "Не подключено",
  } satisfies Record<SourceState, string>,
  factPending: "Факт — после подключения",
  factPendingNote: "Станет фактической статистикой, когда источник будет подключён; сейчас — демонстрационное значение",
  demo: "Демонстрация: все показатели условные. Поисковый интерес — не подтверждённый спрос на аренду; договорная аренда — не полученный доход.",
};

const RO: typeof RU = {
  parts: { report: "Analiză comercială", intel: "Search & Market Intelligence" },
  tabs: {
    overview: "Prezentare", demand: "Cererea pieței", competitors: "Concurenți", seo: "SEO și AI Search",
    content: "Conținut și oportunități", actions: "Recomandări și acțiuni", sources: "Surse de date",
  },
  trust: {
    fact: "Fapt", estimate: "Estimare externă", forecast: "Prognoză", hypothesis: "Ipoteză", ai: "Recomandare AI",
  },
  trustNote: {
    fact: "Statistica reală a unei surse conectate",
    estimate: "Estimarea unui serviciu extern — nu un număr exact",
    forecast: "Calcul pentru viitor pe baza unor ipoteze",
    hypothesis: "Presupunere de verificat",
    ai: "Propunerea sistemului — decizia o ia conducerea",
  },
  state: {
    working: "Funcționează", manual: "Introducere manuală", prepared: "Pregătit · așteaptă acces", unchecked: "Neverificat", off: "Neconectat",
  },
  factPending: "Fapt — după conectare",
  factPendingNote: "Va deveni statistică reală după conectarea sursei; acum — valoare demonstrativă",
  demo: "Demonstrație: toți indicatorii sunt convenționali. Interesul de căutare nu este o cerere confirmată de închiriere; chiria contractată nu este venit încasat.",
};

export function useIntelCommonText(): typeof RU {
  return useDeskLang() === "ro" ? RO : RU;
}

/** the labels of the two parts of «Аналитика» while the prototype is on */
export function useIntelPartLabels(): { report: string; intel: string } {
  return useIntelCommonText().parts;
}

/** the kind of a figure, beside the figure — one look everywhere in the workspace. `pending`: a fact of a source that is not connected
 *  yet — never shown as «Факт» while the source waits for access */
export function TrustTag({ kind, pending = false }: { kind: Trust; pending?: boolean }) {
  const w = useIntelCommonText();
  if (pending && kind === "fact") {
    return (
      <span title={w.factPendingNote}>
        <Chip tone="pending" icon="hourglass" label={w.factPending} />
      </span>
    );
  }
  const look = TRUST_LOOK[kind];
  return (
    <span title={w.trustNote[kind]}>
      <Chip tone={look.tone} icon={look.icon} label={w.trust[kind]} />
    </span>
  );
}

/** the connection state of a source — «Работает» only for what really works today */
export function SourceStateTag({ state }: { state: SourceState }) {
  const w = useIntelCommonText();
  const look = STATE_LOOK[state];
  return <Chip tone={look.tone} icon={look.icon} label={w.state[state]} />;
}
