import type { ReactNode } from "react";
import { m9Copy } from "@/components/moscova-9/m9-copy";
import { MapStatic, PlanStatic } from "@/components/moscova-9/m9-static";
import { company, contactLinks } from "@/data/demo-content";
import { T } from "@/data/leasing-experience-model";
import { categoryAreas, m9Campaign, m9Explication, m9Spaces, m9Split, spaceTotals, type SpaceKey } from "@/data/moscova-9-leasing";
import { m9Location } from "@/data/moscova-9-location";
import { m9BackOfHouse, m9BohFormatLabel, m9BohFormats } from "@/data/moscova-9-objections";
import { m9Renders } from "@/data/moscova-9-renders";
import { numberLocale, publicAsset, type Localized, type SiteLocale } from "@/lib/site-data";
import "@/app/m9-pack.css";

/**
 * MOSCOVA 9 · LEASING PACK R1 (OWNER «DIRECTIVE R2» §10) — the A4-landscape source of the PDFs, standard Moscova 20 R4 (cover photo,
 * colour cards, large figures, one idea per page, footer code / date / page). Three editions per language: the property (`floor`)
 * and the presentation of each block (`a`, `b`). Printed by docs/moscova-9/tools/m9-pack-pdf.cjs from the internal route
 * /leasing/moscova-9/offer-print/[block] (noindex; «offer-print» is removed from the production artifact by package-production).
 * Only confirmed or explicitly provisional facts; no rate, no deposit, no building total, no unverified cadastral number.
 */
export const M9_PACK = { code: "M9-LP-2026-12 R1", date: "03.12.2026" };

const p = {
  kicker: T("Ofertă comercială · închiriere", "Коммерческое предложение · аренда", "Commercial leasing proposal"),
  coverTitle: { floor: T("Parterul pe bulevardul Moscova", "Первый этаж на бульваре Москова", "Ground floor on Moscova Boulevard"), a: T("Blocul A — spațiu de afaceri integrat", "Блок A — интегрированное бизнес-пространство", "Block A — Integrated Business Space"), b: T("Blocul B — spațiu comercial de înaltă eficiență", "Блок B — высокоэффективное торговое пространство", "Block B — High-Efficiency Retail Space") },
  // OWNER R2 §2: a commercial proposal never counts the rooms whose ownership is being verified — the whole-floor offer is 1 256,85 m²
  coverOffer: T("în ofertă — întregul etaj, fără încăperile a căror apartenență se verifică", "в предложении — весь этаж без помещений, принадлежность которых проверяется", "offered — the whole floor, without the rooms whose ownership is being verified"),
  provisional: T("Suprafețele blocurilor sunt provizorii — se confirmă de arhitect. Datele marcate «se verifică» nu sunt definitive.", "Площади блоков предварительные — подтверждает архитектор. Данные с пометкой «проверяется» не окончательные.", "Block areas are provisional — to be confirmed by the architect. Data marked «being checked» are not final."),
  photoNote: T("Fotografie aeriană, decembrie 2025: firmele și reclamele chiriașilor actuali sunt ascunse; clădirea nu este modificată.", "Аэрофото, декабрь 2025: вывески и реклама действующих арендаторов скрыты; здание не изменено.", "Aerial photograph, December 2025: the current tenants' signs and advertising are hidden; the building is unchanged."),
  coverProvisional: T("suprafață provizorie — se confirmă de arhitect", "площадь предварительная — подтверждает архитектор", "provisional area — to be confirmed by the architect"),
  page: T("pag.", "стр.", "p."),
  overview: T("Obiectul", "Объект", "The property"),
  location: T("Locația", "Локация", "Location"),
  map: T("Accesibilitate și ecosistem", "Доступность и окружение", "Access and ecosystem"),
  plan: T("Planul parterului", "План первого этажа", "Ground-floor plan"),
  structure: T("Structura funcțională", "Функциональная структура", "Functional structure"),
  scenarios: T("Scenarii de afaceri", "Бизнес-сценарии", "Business scenarios"),
  renders: T("Test-fit 3D conceptual", "Концептуальный 3D test-fit", "Conceptual 3D test-fit"),
  engineering: T("Infrastructura inginerească", "Инженерная инфраструктура", "Engineering infrastructure"),
  terms: T("Condiții comerciale", "Коммерческие условия", "Commercial terms"),
  invitation: T("Invitație la colaborare", "Приглашение к сотрудничеству", "Invitation to partner"),
  inviteTitle: T("Spuneți-ne ce afacere plănuiți — pregătim vizionarea și oferta.", "Расскажите, какой бизнес вы планируете, — подготовим показ и предложение.", "Tell us what business you plan — we will prepare the viewing and the offer."),
  inviteSteps: [T("Verificarea tehnică a conceptului — directorul tehnic și arhitectul MEGAPARC", "Техническая проверка концепции — технический директор и архитектор MEGAPARC", "Technical check of the concept — MEGAPARC's Technical Director and Architect"), T("Test-fit pe planul 1:100 pentru spațiul ales", "Test-fit на плане 1:100 для выбранного пространства", "A test-fit on the 1:100 plan for the chosen space"), T("Oferta individuală: chiria pe bloc sau pe categorii de încăperi", "Индивидуальное предложение: ставка по блоку или по категориям помещений", "The individual offer: rent per block or per room category"), T("Vizionare exterioară oricând; interioară — prin acord cu chiriașul actual", "Внешний осмотр — в любое время; внутренний — по согласованию с действующим арендатором", "An exterior viewing at any time; interior by arrangement with the current tenant")],
  tableKind: T("Tipul încăperilor", "Тип помещений", "Room type"),
  cats: { trading: T("Săli comerciale", "Торговые залы", "Sales halls"), storage: T("Depozitare", "Складские", "Storage"), operational: T("Operaționale (descărcare, producție, birouri)", "Операционные (разгрузка, производство, офисы)", "Operational (unloading, production, offices)"), technical: T("Tehnice și circulație", "Технические и коммуникации", "Technical and circulation") },
  total: T("Total", "Итого", "Total"),
  split: T("Împărțire pe axa 6: peretele nou de la fațadă până la axa Г (cca 1,25 m²); de la Г la Д linia o continuă peretele de rigidizare existent.", "Раздел по оси 6: новая перегородка от фасада до оси Г (около 1,25 м²); от Г до Д линию продолжает существующая диафрагма.", "Split on axis 6: a new partition from the facade to axis Г (about 1.25 m²); from Г to Д the existing shear wall continues the line."),
  taxNote: T("Proprietarul — persoană fizică. Chiriașul — persoană juridică reține impozitul la sursă (art. 90¹ alin. (3) Cod fiscal; în redacția în vigoare — 12 %): chiria din contract = chiria de bază / (1 − cota); cota aplicabilă se fixează în ofertă. Chiriile — la cerere.", "Собственник — физическое лицо. Арендатор-юрлицо удерживает налог у источника (ст. 90¹ ч. (3) НК; в действующей редакции — 12 %): арендная плата по договору = базовая ставка / (1 − ставка); применимая ставка фиксируется в предложении. Ставки — по запросу.", "The owner is an individual. A legal-entity tenant withholds the tax at source (art. 90¹ (3) Fiscal Code; 12 % in the current wording): contract rent = base rent / (1 − rate); the applicable rate is fixed in the offer. Rents on request."),
};
const nfOf = (locale: SiteLocale, d = 2) => new Intl.NumberFormat(numberLocale(locale), { minimumFractionDigits: d, maximumFractionDigits: d });

function Page({ n, of, locale, title, children, dark = false }: { n: number; of: number; locale: SiteLocale; title?: string; children: ReactNode; dark?: boolean }) {
  return (
    <section className={`m9pk-page${dark ? " is-dark" : ""}`}>
      {title ? <header className="m9pk-head"><span className="m9pk-head__n">{String(n).padStart(2, "0")}</span><h2>{title}</h2></header> : null}
      <div className="m9pk-body">{children}</div>
      <footer className="m9pk-foot"><span>MEGAPARC · MOSCOVA 9</span><span>{M9_PACK.code} · {M9_PACK.date} · {p.page[locale]} {n} / {of}</span></footer>
    </section>
  );
}

export function M9PackPrint({ locale, edition }: { locale: SiteLocale; edition: SpaceKey }) {
  const c = m9Copy;
  const L = (x: Localized) => x[locale];
  const nf = nfOf(locale);
  const area = (v: number) => `${nf.format(v)} m²`;
  const a = spaceTotals("a"), b = spaceTotals("b"), fl = spaceTotals("floor");
  const blocks: ("a" | "b")[] = edition === "floor" ? ["a", "b"] : [edition];
  const labels = { a: L(c.blocks.A), b: L(c.blocks.B), partition: L(c.plan.partition), entranceA: L(c.plan.entranceA), entranceB: L(c.plan.entranceB), unloading: L(c.plan.unloading), rear: L(c.plan.rear), boulevard: L(c.plan.boulevard), bank: L(c.plan.bank) };
  // the pack shows a curated set: the whole floor — the floor, the split and one test-fit per block; a block — the split (lead) and its two test-fits
  const pick: Record<SpaceKey, string[]> = {
    floor: ["m9-3d-01-floor", "m9-3d-02-split", "m9-3d-06-a-retail", "m9-3d-08-b-showroom"],
    a: ["m9-3d-02-split", "m9-3d-05-a-medical", "m9-3d-06-a-retail"],
    b: ["m9-3d-02-split", "m9-3d-07-b-retail", "m9-3d-08-b-showroom"],
  };
  const renders = pick[edition].map((f) => m9Renders.find((r) => r.file === f)).filter((r): r is (typeof m9Renders)[number] => Boolean(r));
  const pages: ((n: number, of: number) => ReactNode)[] = [];

  // 1 · cover
  pages.push((n, of) => (
    <Page key="cover" n={n} of={of} locale={locale} dark>
      <div className="m9pk-cover">
        <div className="m9pk-cover__text">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="m9pk-logo" src={publicAsset("/brand/megaparc-logo-compact.svg")} alt="MEGAPARC" />
          <p className="m9pk-kicker">{L(p.kicker)}</p>
          <h1>Moscova 9</h1>
          <p className="m9pk-cover__t">{L(p.coverTitle[edition])}</p>
          <p className="m9pk-cover__fig">{area(spaceTotals(edition).total)}<small>{edition === "floor" ? L(p.coverOffer) : `${L(m9Spaces[edition].short)} · ${L(p.coverProvisional)}`}</small></p>
          <p className="m9pk-cover__st">{L(c.hero.status)}</p>
          <p className="m9pk-cover__addr">{L(m9Campaign.address)}<br />{L(p.photoNote)}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="m9pk-cover__photo" src={publicAsset("/assets/leasing/moscova-9/photos/m9-front-neutral-print.jpg")} alt="" />
      </div>
    </Page>
  ));

  // 2 · the property + the two products
  pages.push((n, of) => (
    <Page key="overview" n={n} of={of} locale={locale} title={L(p.overview)}>
      <div className="m9pk-cards">
        {[c.overview.floor, c.overview.building, c.overview.date].map((card, i) => (
          <div key={i} className="m9pk-card"><p className="m9pk-card__k">{L(card.label)}</p><p className="m9pk-card__v">{L(card.value)}</p><p className="m9pk-card__t">{L(card.note).replace("{total}", area(m9Explication.total)).replace("{trading}", area(m9Explication.trading)).replace("{offer}", area(fl.total))}</p></div>
        ))}
      </div>
      <ol className="m9pk-why">{c.why.items.map((it) => <li key={it.no}><b>{it.no}</b><h3>{L(it.title)}</h3><p>{L(it.text)}</p></li>)}</ol>
      <div className="m9pk-products">
        {(["a", "b"] as const).map((k) => { const t = spaceTotals(k); return (
          <div key={k} className={`m9pk-product is-${k}`}><p className="m9pk-card__k">{L(m9Spaces[k].label)}</p><h3>{L(m9Spaces[k].product)}</h3><p className="m9pk-product__fig">{area(t.total)} · {nfOf(locale, 1).format((t.trading / t.total) * 100)}{" %"} {L(c.space.share)}</p></div>
        ); })}
      </div>
    </Page>
  ));

  // 3 · location: aerial + transport
  pages.push((n, of) => (
    <Page key="location" n={n} of={of} locale={locale} title={L(p.location)}>
      <figure className="m9pk-aerial">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={publicAsset("/assets/leasing/moscova-9/photos/m9-boulevard-neutral-print.jpg")} alt="" />
        <svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path className="m9-aerial__outline" d="M472 256 L1226 250 L1222 362 L470 368 Z" /><g transform="translate(505 372)"><circle r="16" /><text dy="6">A</text></g><g transform="translate(1150 352)"><circle r="16" /><text dy="6">B</text></g></svg>
        <figcaption>{L(c.location.aerialCaption)}</figcaption>
      </figure>
      <div className="m9pk-cards m9pk-cards--4">
        <div className="m9pk-card"><p className="m9pk-card__k">{L({ ro: "Transport public", ru: "Общественный транспорт", en: "Public transport" })}</p><p className="m9pk-card__v">≈ {m9Location.stop.walkM} m</p><p className="m9pk-card__t">{L(m9Location.copy.stop)}</p></div>
        <div className="m9pk-card"><p className="m9pk-card__k">{L(m9Location.copy.routes)}</p><p className="m9pk-card__v">T {m9Location.stop.routes.trolleybus.join(", ")}</p><p className="m9pk-card__t">{L(m9Location.copy.bus)} {m9Location.stop.routes.bus.join(", ")}</p></div>
        <div className="m9pk-card"><p className="m9pk-card__k">{L({ ro: "Treceri", ru: "Переходы", en: "Crossings" })}</p><p className="m9pk-card__v">≈ {m9Location.crossingM} m</p><p className="m9pk-card__t">{L(m9Location.copy.crossing)}</p></div>
        <div className="m9pk-card"><p className="m9pk-card__k">{L(m9Location.copy.catchment)}</p><p className="m9pk-card__v">{m9Location.catchment.map((z) => `${z.min}′`).join(" · ")}</p><p className="m9pk-card__t">{m9Location.catchment.map((z) => L(m9Location.copy.reach).replace("{m}", new Intl.NumberFormat(numberLocale(locale)).format(z.reachM))).join(" · ")}</p></div>
      </div>
      <p className="m9pk-note">{L(m9Location.copy.distanceNote)}</p>
    </Page>
  ));

  // 4 · map + ecosystem
  pages.push((n, of) => (
    <Page key="map" n={n} of={of} locale={locale} title={L(p.map)}>
      <div className="m9pk-split">
        <div className="m9pk-map"><MapStatic minutes={(m) => L(c.map.minutes).replace("{n}", String(m))} /></div>
        <div>
          <table className="m9pk-table">
            <thead><tr><th>{L(m9Location.copy.category)}</th><th>≤ 400 m</th><th>≤ 800 m</th></tr></thead>
            <tbody>{m9Location.ecosystem.map((e) => <tr key={e.key}><th>{L(e.label)}</th><td>{e.r400}</td><td>{e.r800}</td></tr>)}</tbody>
          </table>
          <p className="m9pk-note">{L(m9Location.copy.ecosystemNote)} {L(c.map.credit)}</p>
        </div>
      </div>
    </Page>
  ));

  // 5 · the plan
  pages.push((n, of) => (
    <Page key="plan" n={n} of={of} locale={locale} title={L(p.plan)}>
      <div className="m9pk-plan"><PlanStatic focus={edition} locale={locale} labels={labels} /></div>
      <p className="m9pk-note">{L(c.plan.hatchNote)} {L(c.plan.caption)} {L(p.split)}</p>
    </Page>
  ));

  // 6 · functional structure
  pages.push((n, of) => (
    <Page key="structure" n={n} of={of} locale={locale} title={L(p.structure)}>
      <table className="m9pk-table m9pk-table--wide">
        <thead><tr><th>{L(p.tableKind)}</th><th>{L(m9Spaces.a.label)}</th><th>{L(m9Spaces.b.label)}</th><th>{L(m9Spaces.floor.label)}</th></tr></thead>
        <tbody>
          {(["trading", "storage", "operational", "technical"] as const).map((k) => <tr key={k}><th>{L(p.cats[k])}</th><td>{area(categoryAreas("a")[k])}</td><td>{area(categoryAreas("b")[k])}</td><td>{area(categoryAreas("floor")[k])}</td></tr>)}
          <tr className="is-total"><th>{L(p.total)}</th><td>{area(a.total)}</td><td>{area(b.total)}</td><td>{area(fl.total)}</td></tr>
        </tbody>
      </table>
      <p className="m9pk-note">{L(c.space.verify).replace("{area}", area(fl.verify))} {L({ ro: `Partiția pe axa 6 — ${nf.format(m9Split.hall.partition)} m². Explicația planului: ${nf.format(m9Explication.total)} m² (săli comerciale ${nf.format(m9Explication.trading)} m²).`, ru: `Перегородка по оси 6 — ${nf.format(m9Split.hall.partition)} м². Экспликация плана: ${nf.format(m9Explication.total)} м² (торговые залы ${nf.format(m9Explication.trading)} м²).`, en: `The partition on axis 6 — ${nf.format(m9Split.hall.partition)} m². Plan schedule: ${nf.format(m9Explication.total)} m² (sales halls ${nf.format(m9Explication.trading)} m²).` })}</p>
      <p className="m9pk-note">{L(p.provisional)}</p>
    </Page>
  ));

  // 7 / 8 · each block
  for (const k of blocks) {
    pages.push((n, of) => {
      const t = spaceTotals(k);
      const sp = m9Spaces[k];
      return (
        <Page key={`block-${k}`} n={n} of={of} locale={locale} title={`${L(sp.label)} · ${L(sp.product)}`}>
          <div className="m9pk-split">
            <div><div className="m9pk-plan m9pk-plan--small"><PlanStatic focus={k} locale={locale} labels={labels} numbers={false} /></div><p className="m9pk-note m9pk-note--plan">{L(c.plan.hatchNote)}</p></div>
            <div>
              <div className="m9pk-kpis">
                <div><span>{L(c.space.total)}</span><b>{area(t.total)}</b></div>
                <div><span>{L(c.space.trading)}</span><b>{area(t.trading)}</b></div>
                <div><span>{L(c.space.support)}</span><b>{area(t.support)}</b></div>
                <div><span>{L(c.space.frontage)}</span><b>≈ {nfOf(locale, 1).format(sp.frontage)} m</b></div>
              </div>
              <p className="m9pk-lead">{L(sp.lead)}</p>
              <dl className="m9pk-rows">
                <div><dt>{L(c.space.entrances)}</dt><dd>{sp.entrances.map((e) => L(e)).join("; ")}</dd></div>
                <div><dt>{L(c.space.delivery)}</dt><dd>{L(sp.delivery)}</dd></div>
                {k === "b" ? <div><dt>{L(c.products.check)}</dt><dd>{L(c.products.b.check)}</dd></div> : null}
              </dl>
            </div>
          </div>
          {k === "a" ? (
            <table className="m9pk-table m9pk-table--boh">
              <thead><tr><th>{L(c.boh.room)}</th>{m9BohFormats.map((f) => <th key={f}>{L(m9BohFormatLabel[f])}</th>)}</tr></thead>
              <tbody>{m9BackOfHouse.map((r) => <tr key={r.rooms}><th>{L(r.name)} · {area(r.area)}</th>{m9BohFormats.map((f) => <td key={f}>{L(r.use[f])}</td>)}</tr>)}</tbody>
            </table>
          ) : (
            <p className="m9pk-note">{L(c.products.b.best)}</p>
          )}
        </Page>
      );
    });
  }

  // 9 · business scenarios (test-fits)
  pages.push((n, of) => {
    const fits: { k: "a" | "b"; fit: "clinic" | "grocery" | "retail" | "showroom"; title: Localized }[] = [
      { k: "a", fit: "clinic", title: T("Blocul A · clinică", "Блок A · клиника", "Block A · clinic") },
      { k: "a", fit: "grocery", title: T("Blocul A · supermarket", "Блок A · супермаркет", "Block A · supermarket") },
      { k: "b", fit: "retail", title: T("Blocul B · non-food", "Блок B · non-food", "Block B · non-food") },
      { k: "b", fit: "showroom", title: T("Blocul B · showroom", "Блок B · шоурум", "Block B · showroom") },
    ];
    const list = fits.filter((f) => edition === "floor" || f.k === edition);
    return (
      <Page key="scenarios" n={n} of={of} locale={locale} title={L(p.scenarios)}>
        <div className={`m9pk-fits is-${list.length}`}>
          {list.map((f) => <figure key={f.fit}><div className="m9pk-plan m9pk-plan--tiny"><PlanStatic focus={f.k} fit={f.fit} locale={locale} labels={labels} numbers={false} /></div><figcaption>{L(f.title)}</figcaption></figure>)}
        </div>
        <p className="m9pk-note">{L(c.plan.hatchNote)} {L(c.plan.testFitNote)} {edition !== "b" ? L(c.concepts.c1.why) + " " + L(c.concepts.c2.why) : ""}</p>
      </Page>
    );
  });

  // 10 · 3D concept renders (when delivered)
  if (renders.length) {
    pages.push((n, of) => (
      <Page key="renders" n={n} of={of} locale={locale} title={L(p.renders)}>
        <div className={`m9pk-renders is-${renders.length}`}>
          {renders.map((r) => (
            <figure key={r.file}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={publicAsset(`/assets/leasing/moscova-9/3d/${r.file}-print.jpg`)} alt="" />
              <figcaption>{L(r.caption)}{r.hatched ? ` ${L(c.plan.hatchNote)}` : ""}</figcaption>
            </figure>
          ))}
        </div>
      </Page>
    ));
  }

  // 11 · engineering
  pages.push((n, of) => (
    <Page key="eng" n={n} of={of} locale={locale} title={L(p.engineering)}>
      <dl className="m9pk-spec">{c.engineering.rows.map((r, i) => <div key={i} className={r.ok ? "is-ok" : ""}><dt>{L(r.label)}</dt><dd>{L(r.value)}</dd><span>{r.ok ? L(c.engineering.confirmed) : L(c.engineering.checking)}</span></div>)}</dl>
      <p className="m9pk-band">{L(c.engineering.note)}</p>
    </Page>
  ));

  // 12 · commercial terms
  pages.push((n, of) => (
    <Page key="terms" n={n} of={of} locale={locale} title={L(p.terms)}>
      <dl className="m9pk-spec m9pk-spec--terms">{c.terms.rows.map((r, i) => <div key={i}><dt>{L(r.label)}</dt><dd>{L(r.value)}</dd></div>)}</dl>
      <p className="m9pk-band">{L(p.taxNote)}</p>
    </Page>
  ));

  // 13 · invitation
  pages.push((n, of) => (
    <Page key="invite" n={n} of={of} locale={locale} dark>
      <div className="m9pk-invite">
        <p className="m9pk-kicker">{L(p.invitation)}</p>
        <h2>{L(p.inviteTitle)}</h2>
        <ol>{p.inviteSteps.map((s, i) => <li key={i}><b>{String(i + 1).padStart(2, "0")}</b>{L(s)}</li>)}</ol>
        <p className="m9pk-contacts"><a href={contactLinks.mobile}>{company.mobile.value[locale]}</a><a href={contactLinks.landline}>{company.landline.value[locale]}</a><a href={contactLinks.email}>{company.email.value[locale]}</a></p>
        <p className="m9pk-note">{L(p.provisional)}</p>
      </div>
    </Page>
  ));

  const of = pages.length;
  return <main className="m9pk">{pages.map((render, i) => render(i + 1, of))}</main>;
}
