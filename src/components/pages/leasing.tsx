import Link from "next/link";
import { OperatorProof } from "@/components/operator-proof";
import { MaskTitle, Val } from "@/components/experience";
import { TenantAdvisor, type AdvisorCopy } from "@/components/leasing/tenant-advisor";
import { SpaceImage, viewingHref } from "@/components/leasing/unit-card";
import { PageShell } from "@/components/page-shell";
import { viewingCta, visitHref } from "@/components/visit-planner/href";
import { ProducerRetail } from "@/components/producer-retail";
import { trustCopy } from "@/components/leasing/property-trust";
import { Figure, NB, R3Button, R3Label, R3Link, tel, viewableNow } from "@/components/r3";
import { Icon } from "@/components/ui";
import { availabilityLabel, availabilityOf, getProject, publicSpaces, sortSpaces, spaceArea, spacePath, viewingEnabled } from "@/content/source";
import { company, contactLinks, leasingProcess, shown } from "@/data/demo-content";
import { cadastreNumbers } from "@/data/property-trust";
import { leaseRequestsClosed, leasingOnRequest, leasingProjects, leasingRank, viewingPropertyHref, waitlistHref, waitlistLabel } from "@/lib/portfolio";
import { ArtImage } from "@/components/primitives";
import { projectState } from "@/components/r3";
import { propertyOccupancy, spacesFor, type ProjectEntry } from "@/content/source";
import type { OperatingSlug } from "@/data/demo-content";
import { areaBands, leasingSteps, needOrder, needs, noPrice, uses } from "@/lib/leasing";
import { localePath, type SiteLocale } from "@/lib/site-data";

/**
 * LEASING — a top-level product, not a subsection (OWNER correction 2026-10-08).
 * OWNER "PREMIUM PHASE 2" (2026-10-09): desire first, filter second. The opening
 * is the first available space as a property opportunity — a large photograph
 * of the real building beside the statement, the unit, its area, floor, status,
 * its confirmed advantages and one action (Запросить просмотр). The minimal
 * filters (use · area · building) and the inventory follow; then the tenant
 * advisor, the buildings with space (only when there is more than one), the
 * process and the waiting list. Only published spaces (available or reserved)
 * appear — a space marked LEASED in the CMS disappears everywhere.
 */
const copy = {
  ro: {
    label: "Închiriere",
    heroTitle: ["Găsiți locul", "pentru afacerea dumneavoastră."],
    offerSpace: "Vedeți spațiul",
    offerMore: "Toate spațiile disponibile",
    building: "Clădirea",
    noneTitle: "Acum toate spațiile sunt închiriate.",    title: "Spații pentru afaceri.",
    lead: "Spațiile libere din clădirile MEGAPARC — cu planuri, caracteristici și statut actualizat.",
    spaces: ["spațiu", "spații", "spații"],
    now: "disponibile acum",
    boardLabel: "Disponibil acum",
    boardAll: "Toate spațiile",
    buildings: ["imobil", "imobile", "imobile"],
    shortcutArea: "Spații de",
    shortcutFood: "Pentru cafenea sau restaurant",
    shortcutAll: "Toate spațiile",
    availableLabel: "Acum se închiriază",
    availableTitle: "Ce este liber — cu toate datele.",
    advisorLabel: "Ce afacere deschideți?",
    advisorTitle: "Spuneți-ne despre afacerea dumneavoastră — vă arătăm ce se potrivește și de ce.",
    buildingsLabel: "Clădirile",
    buildingsTitle: "Unde sunt spațiile.",
    spacesIn: (n: number) => (n === 1 ? "1 spațiu" : `${n} spații`),
    processLabel: "Cum închiriem",
    processTitle: "Cinci pași, de la cerere la deschidere.",
    areaLabel: "Suprafață",
    floorLabel: "Nivel",
    statusLabel: "Status",
    viewingCta: "Solicitați o vizionare",
    reply: "Răspuns",
    viewing: "Vizionare",
    closeLabel: "Nu ați găsit spațiul potrivit?",
    closeTitle: "Spuneți-ne ce căutați. Vă anunțăm când apare un spațiu potrivit.",
    routes: [["Trimiteți o cerere de spațiu", "/contact?subject=lease#occupier"], ["Toate proiectele", "/projects"], ["Propuneți un imobil sau un teren", "/offer"]],
  },
  ru: {
    label: "Аренда",
    heroTitle: ["Найдите место", "для\u00a0вашего бизнеса."],
    offerSpace: "Смотреть помещение",
    offerMore: "Все свободные помещения",
    building: "Здание",
    noneTitle: "Сейчас все помещения сданы.",    title: "Помещения для бизнеса.",
    lead: "Свободные площади в объектах MEGAPARC — с планами, характеристиками и актуальным статусом.",
    spaces: ["помещение", "помещения", "помещений"],
    now: "свободно сейчас",
    boardLabel: "Свободно сейчас",
    boardAll: "Все помещения",
    buildings: ["объект", "объекта", "объектов"],
    shortcutArea: "Помещения",
    shortcutFood: "Для\u00a0кафе и\u00a0ресторана",
    shortcutAll: "Все помещения",
    availableLabel: "Сейчас сдаётся",
    availableTitle: "Всё, что свободно, — с полными данными.",
    advisorLabel: "Что вы открываете?",
    advisorTitle: "Расскажите о\u00a0своём бизнесе\u00a0— покажем, что может подойти и\u00a0почему.",
    buildingsLabel: "Здания",
    buildingsTitle: "Где находятся помещения.",
    spacesIn: (n: number) => (n === 1 ? "1 помещение" : n < 5 ? `${n} помещения` : `${n} помещений`),
    processLabel: "Как проходит аренда",
    processTitle: "Пять шагов — от запроса до открытия.",
    areaLabel: "Площадь",
    floorLabel: "Этаж",
    statusLabel: "Статус",
    viewingCta: "Запросить просмотр",
    reply: "Ответ",
    viewing: "Просмотр",
    closeLabel: "Не нашли?",
    closeTitle: "Расскажите, что ищете. Сообщим, когда появится подходящее помещение.",
    routes: [["Написать о\u00a0нужном помещении", "/contact?subject=lease#occupier"], ["Все проекты", "/projects"], ["Предложить объект или землю", "/offer"]],
  },
  en: {
    label: "Leasing",
    heroTitle: ["Find the place", "for your business."],
    offerSpace: "View the space",
    offerMore: "All available spaces",
    building: "Building",
    noneTitle: "All spaces are leased right now.",    title: "Space for business.",
    lead: "Available space in MEGAPARC properties — with plans, specifications and up-to-date status.",
    spaces: ["space", "spaces", "spaces"],
    now: "available now",
    boardLabel: "Available now",
    boardAll: "All spaces",
    buildings: ["property", "properties", "properties"],
    shortcutArea: "Spaces:",
    shortcutFood: "For a café or restaurant",
    shortcutAll: "All spaces",
    availableLabel: "Available now",
    availableTitle: "What is free — with every detail.",
    advisorLabel: "What are you planning to open?",
    advisorTitle: "Tell us about your business — we'll show you what could fit and why.",
    buildingsLabel: "The buildings",
    buildingsTitle: "Where the spaces are.",
    spacesIn: (n: number) => (n === 1 ? "1 space" : `${n} spaces`),
    processLabel: "How we lease",
    processTitle: "Five steps, from request to opening.",
    areaLabel: "Area",
    floorLabel: "Level",
    statusLabel: "Status",
    viewingCta: "Request a viewing",
    reply: "Reply",
    viewing: "Viewing",
    closeLabel: "Didn't find what you need?",
    closeTitle: "Tell us what you need — we'll keep you posted.",
    routes: [["Send a space request", "/contact?subject=lease#occupier"], ["All projects", "/projects"], ["Offer a property or land", "/offer"]],
  },
} as const;


const advisorCopy: Record<SiteLocale, AdvisorCopy> = {
  ro: { stepUse: "Ce afacere deschideți?", stepNeeds: "Ce contează pentru afacere?", stepArea: "Ce suprafață?", typical: "Pentru „{type}” contează de obicei punctele marcate cu roșu.", anyArea: "Nu contează", result: "Recomandare", more: "Alte variante", why: "Ce corespunde", check: "De verificat împreună", quality: { strong: "Potrivire ridicată", good: "Potrivire bună", partial: "Potrivire parțială" }, useFits: "Formatul „{type}” — printre cele posibile", useMiss: "", areaFits: "Suprafața se încadrează", areaMiss: "", reserved: "Spațiul este rezervat — vă anunțăm dacă se eliberează", details: "Vedeți spațiul", viewing: "Solicitați o vizionare", emptyTitle: "Momentan nu avem un spațiu potrivit.", emptyText: "Descrieți-ne cerințele\u00a0— vă scriem dacă se eliberează un spațiu sau apare un imobil nou.", emptyCta: "Trimiteți o cerere", demo: "Datele acestui spațiu sunt demonstrative." },
  ru: { stepUse: "Что вы открываете?", stepNeeds: "Что важно для бизнеса?", stepArea: "Какая площадь?", typical: "Для формата «{type}» обычно важны пункты, отмеченные красным.", anyArea: "Неважно", result: "Рекомендация", more: "Ещё варианты", why: "Что совпадает", check: "Что проверить вместе", quality: { strong: "Высокое совпадение", good: "Хорошее совпадение", partial: "Частичное совпадение" }, useFits: "Формат «{type}»\u00a0— в\u00a0числе возможных", useMiss: "", areaFits: "Площадь в\u00a0нужном диапазоне", areaMiss: "", reserved: "Помещение забронировано — сообщим, если освободится", details: "Смотреть помещение", viewing: "Запросить просмотр", emptyTitle: "Сейчас подходящего помещения нет.", emptyText: "Опишите требования\u00a0— напишем, если освободится помещение или появится новый объект.", emptyCta: "Написать нам", demo: "Данные этого помещения — демонстрационные." },
  en: { stepUse: "What are you planning to open?", stepNeeds: "What matters for the business?", stepArea: "How much space?", typical: "For “{type}”, the points marked in red usually matter most.", anyArea: "Doesn't matter", result: "Recommendation", more: "Other options", why: "What matches", check: "To check together", quality: { strong: "Strong match", good: "Good match", partial: "Partial match" }, useFits: "“{type}” is among the possible uses", useMiss: "", areaFits: "The area is in your range", areaMiss: "", reserved: "The space is reserved\u00a0— we'll let you know if it becomes available", details: "View the space", viewing: "Request a viewing", emptyTitle: "We have no suitable space right now.", emptyText: "Describe your requirements\u00a0— we'll write if a space becomes available or a new property comes up.", emptyCta: "Write to us", demo: "This space's data is a demonstration." },
};

/**
 * LEASING PORTFOLIO ROW — R3.3 §7 (OWNER 2026-11-10): exactly the four leasing buildings, OWNER order, each with its own
 * status and action — a published unit (viewing / early interest), «on request» (Dacia 31: area and timing not confirmed),
 * or fully let with a waiting list (Creangă 78). Strong photographs large, weak ones small.
 */
function PropertyRow({ project, locale, c, strong }: { project: ProjectEntry; locale: SiteLocale; c: { viewingCta: string; earlyCta: string; offerSpace: string; open: string }; strong: boolean }) {
  const p = (path: string) => localePath(locale, path);
  const unit = spacesFor(project.slug)[0] ?? null;
  const state = projectState(project, locale);
  const fullyLet = !unit && propertyOccupancy(project.slug as OperatingSlug).fullyLet;
  const onRequest = !unit && !fullyLet ? leasingOnRequest[project.slug] : undefined;
  const area = unit ? spaceArea(unit, locale) : null;
  // a district is shown only when confirmed (Creangă 78's is not — the production dataset carries the sentinel)
  const district = project.district[locale] === "__DEMO_OMITTED__" ? null : project.district[locale];
  // OWNER «LEASING NAVIGATION FIX» §4 (07.12.2026): the viewing action is the one of the property page — the Visit Planner where it is
  // offered and the unit allows a viewing (src/components/leasing-experience/offer.ts), the request otherwise
  const planner = unit && viewingEnabled(unit) ? visitHref(locale, project.slug, "site") : null;
  const primary = planner
    ? { href: planner, label: viewingCta(locale, project.slug, c.viewingCta) }
    : unit ? { href: viewingHref(locale, unit), label: viewableNow(unit) ? c.viewingCta : c.earlyCta }
    : fullyLet ? (leaseRequestsClosed.has(project.slug) ? null : { href: waitlistHref(locale, project.slug), label: waitlistLabel[locale] })
    : onRequest ? { href: viewingPropertyHref(locale, project.slug), label: viewingCta(locale, project.slug, c.viewingCta) } : null;
  const projectPath = `/projects/${project.slug}`;
  const own = unit ? spacePath(unit) : projectPath;
  const detail = p(own);
  return (
    <article className={`r3-space r33-prop${strong ? "" : " r32-space--compact"}`} data-space={project.slug} data-reveal>
      <Link href={p(`/projects/${project.slug}`)} className="r3-space__media" tabIndex={-1} aria-hidden="true">
        <ArtImage media={project.media!} variant="card" alt="" sizes={strong ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 33vw, 100vw"} />
      </Link>
      <div className="r3-space__copy">
        <p className="r3-space__where"><Link href={p(`/projects/${project.slug}`)}>{project.name}</Link>{district ? <span>{district}</span> : null}</p>
        <h3 className="r3-space__unit"><Link href={detail}>{unit ? unit.unit[locale] : project.format[locale]}</Link></h3>
        {area ? <p className="r3-space__area"><Figure value={area} /></p> : null}
        <p className={`r3-state is-${state.tone}`}>{state.text}</p>
        <p className="r3-space__line">{unit ? unit.headline[locale] : project.editorial?.headline[locale] ?? project.line[locale]}</p>
        <div className="r3-actions">
          {primary ? <R3Button href={primary.href}>{primary.label}</R3Button> : null}
          <R3Link href={detail}>{own !== projectPath ? c.offerSpace : c.open}</R3Link>
        </div>
      </div>
    </article>
  );
}

/** OWNER «LEASING NAVIGATION FIX» §2 (07.12.2026): a fully let building below the current offers — one compact row, the waiting list. */
function FullyLetRow({ project, locale }: { project: ProjectEntry; locale: SiteLocale }) {
  const state = projectState(project, locale);
  const district = project.district[locale] === "__DEMO_OMITTED__" ? null : project.district[locale];
  return (
    <li className="r4-lease-full__item" data-space={project.slug}>
      <Link className="r4-lease-full__name" href={localePath(locale, `/projects/${project.slug}`)}>{project.name}</Link>
      <p className="r4-lease-full__meta">{district ? <span>{district}</span> : null}<span className="r3-state is-full">{state.text}</span></p>
      {leaseRequestsClosed.has(project.slug) ? null : <R3Link href={waitlistHref(locale, project.slug)}>{waitlistLabel[locale]}</R3Link>}
    </li>
  );
}

const r3Copy = {
  ro: {
    open: "Vedeți imobilul", portfolio: (n: number) => `${n} clădiri MEGAPARC — fiecare cu statusul său actual.`,
    earlyCta: "Discutați condițiile de amplasare", stepsLabel: "Cum închiriem", advisorOpen: "Alegeți spațiul după formatul afacerii",
    question: ["Ce puteți", "închiria."],
    nowTitle: "Se poate vedea acum", soonTitle: "Deschiși pentru propuneri",
    currentTitle: "Oferte actuale", fullTitle: "Închiriate integral",
    fullLead: "Momentan aici nu sunt spații libere — vă puteți înscrie pe lista de așteptare.",
    soonNote: "Termenele de începere a închirierii le convenim pentru proiectul dumneavoastră.",
    count: (now: number, soon: number) => `${now} ${now === 1 ? "ofertă se poate vedea" : "oferte se pot vedea"} acum · ${soon} cu termene prin acord`,
  },
  ru: {
    open: "Смотреть объект", portfolio: (n: number) => `${n}${NB}объекта MEGAPARC${NB}— у${NB}каждого свой актуальный статус.`,
    earlyCta: "Обсудить условия размещения", stepsLabel: "Как проходит аренда", advisorOpen: "Подобрать помещение под\u00a0формат бизнеса",
    question: ["Что можно", "арендовать."],
    nowTitle: "Можно посмотреть сейчас", soonTitle: "Открыты к\u00a0предложениям",
    currentTitle: "Актуальные предложения", fullTitle: "Сданы полностью",
    fullLead: `Свободных площадей здесь сейчас нет${NB}— можно встать в${NB}лист ожидания.`,
    soonNote: "Сроки начала аренды согласуем под\u00a0ваш проект.",
    count: (now: number, soon: number) => `${now} ${now === 1 ? "предложение можно посмотреть" : "предложения можно посмотреть"} сейчас · ${soon} со\u00a0сроками по\u00a0согласованию`,
  },
  en: {
    open: "View the property", portfolio: (n: number) => `${n} MEGAPARC buildings — each with its own current status.`,
    earlyCta: "Discuss the terms", stepsLabel: "How we lease", advisorOpen: "Match a space to your business format",
    question: ["What you", "can lease."],
    nowTitle: "Available to view now", soonTitle: "Open to proposals",
    currentTitle: "Current offers", fullTitle: "Fully let",
    fullLead: "No space is free here right now — you can join the waiting list.",
    soonNote: "The lease start is agreed around your project.",
    count: (now: number, soon: number) => `${now} ${now === 1 ? "offer" : "offers"} to view now · ${soon} with the start by agreement`,
  },
} as const;

/**
 * WHY LEASE WITH MEGAPARC — R3.2 §14 (OWNER 2026-11-10). Claim → evidence only: the technical team (Technical Director +
 * Architect), feasibility before commercial terms, the owner directly, verifiable data (confirmed areas and statuses; the
 * architectural plans and the cadastral number where the OWNER approved them). No permit or design service is promised.
 */
const whyCopy = {
  label: { ro: "De ce MEGAPARC", ru: "Почему MEGAPARC", en: "Why MEGAPARC" },
  title: { ro: "De ce să închiriați de la MEGAPARC.", ru: `Почему арендовать у${NB}MEGAPARC.`, en: "Why lease from MEGAPARC." },
  team: { ro: "Directorul tehnic și arhitectul", ru: `Технический директор и${NB}архитектор`, en: "The Technical Director and the Architect" },
  feasibility: { ro: "Mai întâi tehnic, apoi comercial", ru: `Сначала техника, потом условия`, en: "Technical check first, terms second" },
  owner: { ro: "Direct cu proprietarul", ru: "Напрямую с\u00a0собственником", en: "Directly with the owner" },
  ownerText: { ro: "Spațiul îl discutați cu MEGAPARC — proprietarul clădirii.", ru: `Помещение вы обсуждаете с${NB}MEGAPARC${NB}— владельцем здания.`, en: "You discuss the space with MEGAPARC — the owner of the building." },
  data: { ro: "Date verificabile", ru: "Проверяемые данные", en: "Verifiable data" },
  // the architectural plans exist for Moscova 20 only; the cadastral numbers for every property the OWNER approved
  dataText: (names: string, locale: SiteLocale) =>
    locale === "ru"
      ? `Подтверждённые площади и${NB}статус каждого помещения; архитектурные планы Moscova${NB}20; кадастровые номера ${names}${NB}— для официальной проверки в${NB}e‑Cadastru.`
      : locale === "ro"
        ? `Suprafețe confirmate și statusul fiecărui spațiu; planurile arhitecturale Moscova 20; numerele cadastrale ${names} — pentru verificarea oficială în e‑Cadastru.`
        : `Confirmed areas and the status of every space; the Moscova 20 architectural plans; the cadastral numbers of ${names} — for official verification in e‑Cadastru.`,
} as const;

function LeasingWhy({ locale }: { locale: SiteLocale }) {
  const names = Object.keys(cadastreNumbers).map((slug) => getProject(slug)?.name).filter(Boolean).join(", ");
  const reasons = [
    { title: whyCopy.team[locale], text: trustCopy.lead[locale] },
    { title: whyCopy.feasibility[locale], text: trustCopy.principle[locale] },
    { title: whyCopy.owner[locale], text: whyCopy.ownerText[locale] },
    { title: whyCopy.data[locale], text: whyCopy.dataText(names, locale) },
  ];
  return (
    <section className="r3-sec r3-sec--paper r32-why" id="technical-support">
      <div className="r3-shell">
        <div className="r3-head" data-reveal>
          <R3Label>{whyCopy.label[locale]}</R3Label>
          <h2 className="r3-title">{whyCopy.title[locale]}</h2>
        </div>
        <ol className="r32-why__list" data-reveal>
          {reasons.map((reason) => (
            <li key={reason.title}>
              <h3>{reason.title}</h3>
              <p>{reason.text}</p>
            </li>
          ))}
        </ol>
        <div className="r3-actions" data-reveal>
          <a className="r3-btn r3-btn--dark" href={contactLinks.email}><span>{trustCopy.discuss[locale]}</span><Icon size={16} /></a>
          <a className="r3-link r3-link--dark" href={contactLinks.mobile}><span>{trustCopy.call[locale]} · {tel(company.mobile.value[locale])}</span><Icon size={16} /></a>
        </div>
        <p className="r3-note r32-why__note">{trustCopy.note[locale]}</p>
      </div>
    </section>
  );
}

export function LeasingPage({ locale }: { locale: SiteLocale }) {
  const c = { ...copy[locale], ...r3Copy[locale] };
  const p = (path: string) => localePath(locale, path);
  const list = sortSpaces(publicSpaces);
  /** R3.1 §15: what can be viewed now (available now, or a building that can be visited today) · what comes later. */
  /** R3.3 §7 + OWNER «LEASING NAVIGATION FIX» §2–3 (07.12.2026): the leasing buildings in the order of their status (src/lib/portfolio.ts) —
   *  the current offers first, the fully let buildings apart below them */
  const portfolio = leasingProjects();
  const current = portfolio.filter((project) => leasingRank(project.slug) < 4);
  const full = portfolio.filter((project) => leasingRank(project.slug) === 4);
  const count = (n: number) => String(n).padStart(2, "0");
  const linkTo = (value: string) => {
    const [pathQuery, hash] = value.split("#");
    const [route, query] = pathQuery.split("?");
    return `${p(route)}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
  };

  return (
    <PageShell locale={locale} experience mainClassName="r3-page r3-leasing lx-page r4-page r4-leasing">
      {/* THE QUESTION — what can I lease? Answered right below, grouped by when it can be seen */}
      <section className="r3-sec r3-sec--ivory r3-opening r3-opening--leasing">
        <div className="r3-shell">
          <R3Label>{c.label}</R3Label>
          <MaskTitle as="h1" className="r3-opening__title" lines={[...c.question]} />
          <div className="r3-opening__base" data-reveal>
            <p className="r3-statement">{c.portfolio(portfolio.length)}</p>
            <p className="r3-lead">{noPrice[locale]}</p>
          </div>
        </div>
      </section>

      {/* THE LEASING PORTFOLIO — the four buildings (OWNER R3.3 §7), each with its own status: the current offers in the order of their
          status, then the fully let buildings as compact rows with the waiting list (OWNER «LEASING NAVIGATION FIX» §2, 07.12.2026) */}
      <section className="r3-sec r3-sec--ivory r3-sec--flush-top r3-avail" id="available">
        <div className="r3-shell">
          {current.length ? (
            <div className="r3-avail__group r3-avail__group--current">
              <h2 className="r3-avail__title">{c.currentTitle}<span>{count(current.length)}</span></h2>
              <div className="r3-avail__list">
                {current.map((project) => <PropertyRow key={project.slug} project={project} locale={locale} c={c} strong />)}
              </div>
            </div>
          ) : null}
          {full.length ? (
            <div className="r3-avail__group r3-avail__group--full" id="fully-let">
              <h2 className="r3-avail__title">{c.fullTitle}<span>{count(full.length)}</span></h2>
              {full.some((project) => !leaseRequestsClosed.has(project.slug)) ? <p className="r3-lead">{c.fullLead}</p> : null}
              <ul className="r4-lease-full">
                {full.map((project) => <FullyLetRow key={project.slug} project={project} locale={locale} />)}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      {/* FOR MANUFACTURERS & BRANDS (OWNER «PRODUCER DIRECT RETAIL STRATEGY R10», 2026-11-13) — six advantages of an own store,
          Moscova 20 as the concrete example, the economics conversation through the confirmed e-mail */}
      <ProducerRetail locale={locale} />

      {/* WHY LEASE WITH MEGAPARC (R3.2 §14) — Moscova 20-level trust: the technical team, feasibility first, the owner
          directly, verified data; the full check list and the cadastral verification live on each property page */}
      <LeasingWhy locale={locale} />
      {/* OPERATOR PROOF — renders nothing until a brand passes the triple gate (OWNER «THIRD-PARTY BRAND SAFETY LOCK», 2026-11-11) */}
      <OperatorProof locale={locale} />

      {/* TENANT ADVISOR — kept, folded: one question opens it */}
      <section className="r3-sec r3-sec--ivory r3-advisor" id="advisor">
        <div className="r3-shell">
          <details className="r3-fold">
            <summary>
              <span className="r3-fold__title">{c.advisorOpen}</span>
              <Icon name="down" size={22} />
            </summary>
            <div className="r3-fold__body">
              <p className="r3-lead">{c.advisorTitle}</p>
              <TenantAdvisor
                items={list.map((space) => ({
                  id: space.id,
                  project: getProject(space.project)!.name,
                  unit: space.unit[locale],
                  areaLabel: spaceArea(space, locale) ?? "",
                  area: space.area,
                  areaMin: space.areaMin ?? space.area,
                  uses: space.uses,
                  fit: space.fit,
                  demo: space.dataStatus === "DEMO",
                  avail: availabilityOf(space).key,
                  availLabel: availabilityLabel(space, locale),
                  href: p(spacePath(space)),
                  viewing: viewingHref(locale, space),
                  media: <SpaceImage photo={space.photos[0]} space={space} locale={locale} sizes="(min-width: 1024px) 40vw, 100vw" />,
                }))}
                uses={uses.map((u) => ({ key: u.key, label: u.label[locale], goal: u.goal[locale], typical: u.typical }))}
                needs={needOrder.map((key) => ({ key, label: needs[key].label[locale], why: needs[key].why[locale] }))}
                bands={areaBands.map((b) => ({ key: b.key, label: b.label[locale], min: b.min, max: b.max }))}
                copy={advisorCopy[locale]}
                contactHref={p("/contact")}
              />
            </div>
          </details>
        </div>
      </section>

      {/* HOW WE LEASE — one line, five stations */}
      <section className="r3-sec r3-sec--paper r3-steps-sec">
        <div className="r3-shell">
          <div className="r3-head r3-head--split" data-reveal>
            <R3Label>{c.stepsLabel}</R3Label>
            <h2 className="r3-title">{c.processTitle}</h2>
            <p className="r3-lead">{noPrice[locale]}</p>
          </div>
          <ol className="r3-steps" data-reveal>
            {leasingSteps.map((step) => (
              <li key={step.title.en}>
                <h3>{step.title[locale]}</h3>
                <p>{step.text[locale]}</p>
              </li>
            ))}
          </ol>
          {/* production edition: the reply / viewing times are DEMO promises — not published (OWNER "PRODUCTION V1" §3) */}
          {shown(leasingProcess.reply) || shown(leasingProcess.viewing) ? (
            <dl className="r3-steps__facts" data-reveal>
              {shown(leasingProcess.reply) ? <div><dt>{c.reply}</dt><dd><Val point={leasingProcess.reply} locale={locale} /></dd></div> : null}
              {shown(leasingProcess.viewing) ? <div><dt>{c.viewing}</dt><dd><Val point={leasingProcess.viewing} locale={locale} /></dd></div> : null}
            </dl>
          ) : null}
        </div>
      </section>

      {/* CLOSE — not found: leave a request */}
      <section className="r3-sec r3-sec--stone r3-routes">
        <div className="r3-shell">
          <R3Label>{c.closeLabel}</R3Label>
          <h2 className="r3-title r3-routes__title">{c.closeTitle}</h2>
          <nav className="r3-routes__list" aria-label={c.closeLabel}>
            {c.routes.map(([label, value]) => (
              <Link key={label} href={linkTo(value)}>
                <span>{label}</span>
                <Icon size={22} />
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </PageShell>
  );
}
