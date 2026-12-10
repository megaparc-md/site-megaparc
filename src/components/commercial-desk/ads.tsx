"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { useAdsText, type AdsText } from "@/components/commercial-desk/ads-text";
import { demoAds, demoEditor, demoVersions } from "@/components/commercial-desk/ads-demo";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt, type Fmt } from "@/components/commercial-desk/labels";
import type { DeskProperty } from "@/components/commercial-desk/properties";
import { TermsDrift, TermsLine, TermsPriceNote } from "@/components/commercial-desk/terms";
import { Chip, Empty, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { initialPromoSection, Promo, PromoSwitch } from "@/components/commercial-desk/linkedin";
import type { LiSection } from "@/components/commercial-desk/linkedin-text";
import { useQueryParam } from "@/components/commercial-desk/nav-state";
import { ADS_LABEL, changeAdsPromotion, confirmAdsAccount, createAdsDraft, deleteAdsDraft, deskStore, publishAdsDraft, readAds, readAdsDraft, readAdsEditor, readAdsVersions, republishAdsAdvert, setAdsVisibility, sendDesk, serverMode, updateAdsAdvert, updateAdsDraft, uploadAdsDraftImage, uploadAdsImage, type AdsActivity, type AdsAdvert, type AdsAnswer, type AdsChannel, type AdsCounts, type AdsDraft, type AdsEditor, type AdsEditorImage, type AdsField, type AdsVersion, type AdsFunnel, type AdsKind, type AdsSync } from "@/components/visit-planner/remote";
import { fromZoned, VISIT_TZ } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «ОБЪЯВЛЕНИЯ И ПРОДВИЖЕНИЕ» (OWNER «COMMERCIAL DESK — ADVERTISING MANAGEMENT», 07.12.2026, and its «PREMIUM REFINEMENT»):
 * a daily advertising tool inside the existing Desk. The first screen is commercial real estate by MEGAPARC property (a property without
 * adverts says so and can be linked at once); the rest is in tabs — all adverts, vacancies, other categories, archive, and the adverts that
 * need an administrator's confirmation (never on the main screen). Search, filters, sorting, cards or a table, and a bulk classification
 * confirmed by the administrator. The platform's state and the real activity are shown apart: «active» only when the server found the
 * advert public, in 999's «active» tab and with its publication end ahead — a field 999 did not give is «—», never 0. ads.read reads,
 * ads.manage changes; the server checks both on every request, the buttons only follow its answer («canManage»). The live editor changes
 * only allow-listed text, price and photographs on 999.md. Paid promotion and republishing stay disabled until a separate OWNER switch.
 */
type TabKey = "realty" | "all" | "jobs" | "other" | "archive" | "confirm";
const TABS: TabKey[] = ["realty", "all", "jobs", "other", "archive", "confirm"];
const PROMO_SECTIONS: readonly LiSection[] = ["overview", "999", "linkedin", "plan", "effect"];
type SortKey = "relevance" | "posted" | "expire" | "views";
type IconName = Parameters<typeof Icon>[0]["name"];
const CODE = /^[A-Za-z0-9_-]{1,60}$/;
const ACTIVITY_TONE: Record<AdsActivity, [Tone, IconName]> = {
  active: ["success", "checkCircle"], awaiting_payment: ["pending", "hourglass"], unverified: ["attention", "alert"], hidden: ["neutral", "eye"], ended: ["neutral", "xCircle"], blocked: ["attention", "ban"],
};
const RANK: Record<AdsActivity, number> = { active: 0, awaiting_payment: 1, unverified: 2, hidden: 3, ended: 4, blocked: 5 };
const OWNERSHIP_TONE: Record<AdsAdvert["ownership"], [Tone, IconName]> = {
  ours: ["done", "shield"], config: ["pending", "alert"], not_ours: ["neutral", "xCircle"], unconfirmed: ["attention", "alert"],
};

const KPI_COPY = {
  ru: {
    title: "Показатели продвижения", money: "Бюджет", funnel: "Воронка обращений", balance: "Баланс 999.md", budget: "Бюджет", spend: "Расход", remaining: "Остаток",
    notSet: "не задан", notTracked: "не учитывается", active: "Активные объявления", enquiries: "Обращения", qualified: "Квалифицированные", viewings: "Просмотры",
    negotiations: "Переговоры", won: "Договоры", lost: "Отказы", note: "Только реальные данные: обращения из 999.md, просмотры и итоги переговоров по этим клиентам. Пополнение баланса не считается расходом.",
    objectFunnel: (q: string, n: string, w: string, l: string) => `Квалифицированные ${q} · переговоры ${n} · договоры ${w} · отказы ${l}`,
  },
  ro: {
    title: "Indicatorii promovării", money: "Buget", funnel: "Pâlnia solicitărilor", balance: "Sold 999.md", budget: "Buget", spend: "Cheltuieli", remaining: "Rămas",
    notSet: "nesetat", notTracked: "neînregistrate", active: "Anunțuri active", enquiries: "Solicitări", qualified: "Calificate", viewings: "Vizionări",
    negotiations: "Negocieri", won: "Contracte", lost: "Refuzuri", note: "Doar date reale: solicitările din 999.md, vizionările și rezultatele negocierilor cu acești clienți. Alimentarea soldului nu este o cheltuială.",
    objectFunnel: (q: string, n: string, w: string, l: string) => `Calificate ${q} · negocieri ${n} · contracte ${w} · refuzuri ${l}`,
  },
  en: {
    title: "Promotion figures", money: "Budget", funnel: "Enquiry funnel", balance: "999.md balance", budget: "Budget", spend: "Spend", remaining: "Remaining",
    notSet: "not set", notTracked: "not tracked", active: "Active adverts", enquiries: "Enquiries", qualified: "Qualified", viewings: "Viewings",
    negotiations: "Negotiations", won: "Contracts", lost: "Lost", note: "Real data only: enquiries from 999.md, viewings and negotiation outcomes for those clients. A balance top-up is not spend.",
    objectFunnel: (q: string, n: string, w: string, l: string) => `Qualified ${q} · negotiations ${n} · contracts ${w} · lost ${l}`,
  },
} as const;

/** the cross-channel header: money first (only what is known; «—» otherwise), then the funnel of the enquiries */
function KpiHeader({ answer, activeCount, fmt }: { answer: AdsAnswer; activeCount: number; fmt: Fmt }) {
  const k = KPI_COPY[useDeskLang()];
  const channel = answer.channels[0] ?? null;
  const sum = (pick: (o: AdsAnswer["objects"][number]) => number | undefined) => {
    let total = 0;
    for (const o of answer.objects) { const v = pick(o); if (v === undefined) return null; total += v; }
    return total;
  };
  const enquiries = sum((o) => o.enquiries.dialogues);
  const viewings = sum((o) => o.enquiries.viewings);
  const funnel = (key: keyof AdsFunnel) => sum((o) => o.funnel?.[key]);
  const n = (value: number | null) => (value === null ? "—" : fmt.number(value));
  const active = channel?.apiOk === false ? null : channel?.reconcile ? channel.reconcile.active : channel?.advertsTotal === null || !channel ? null : activeCount;
  const steps: [string, number | null, string?][] = [
    [k.active, active], [k.enquiries, enquiries], [k.qualified, funnel("qualified")], [k.viewings, viewings],
    [k.negotiations, funnel("negotiations")], [k.won, funnel("won"), "is-won"], [k.lost, funnel("lost"), "is-lost"],
  ];
  return (
    <section className="cd-panelbox cd-adkpi" aria-label={k.title}>
      <div className="cd-adkpi__money">
        <p className="cd-adkpi__label">{k.money}</p>
        <dl className="cd-adkpi__row">
          <div><dt>{k.balance}</dt><dd>{channel?.balance === null || channel?.balance === undefined ? "—" : <>{new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(channel.balance)} <small>{channel.currency}</small></>}</dd></div>
          <div><dt>{k.budget}</dt><dd>—<small>{k.notSet}</small></dd></div>
          <div><dt>{k.spend}</dt><dd>—<small>{k.notTracked}</small></dd></div>
          <div><dt>{k.remaining}</dt><dd>—</dd></div>
        </dl>
      </div>
      <div className="cd-adkpi__funnel">
        <p className="cd-adkpi__label">{k.funnel}</p>
        <ol className="cd-adkpi__steps">{steps.map(([label, value, tone]) => <li key={label} className={tone}><b>{n(value)}</b><span>{label}</span></li>)}</ol>
      </div>
      <p className="cd-muted cd-adkpi__note">{k.note}</p>
    </section>
  );
}

const SYNC_COPY = {
  ru: {
    title: "Сверка с сайтом", match: "Совпадает с сайтом", differs: "Расходится с сайтом", leased: "Объект сдан — объявление требует актуализации",
    site: "На сайте", advert: "В объявлении", price: "Цена в месяц", area: "Площадь", update: "Обновить по данным сайта",
    leasedHint: "Приостановите продвижение и скройте объявление в редакторе («Скрыть на 999.md») — оно не удаляется.",
    proposal: "Подставлены данные сайта. Проверьте и сохраните — без сохранения объявление не меняется.", create: "Создать объявление", areaLabel: "Площадь, м²",
    fill: "Подставить данные сайта", forObject: (name: string) => `Объект: ${name}`, templateNote: "Категория и характеристики копируются из объявления-основы. Проверьте площадь и цену.",
  },
  ro: {
    title: "Verificare cu site-ul", match: "Coincide cu site-ul", differs: "Diferă de site", leased: "Proprietate închiriată — anunțul trebuie actualizat",
    site: "Pe site", advert: "În anunț", price: "Preț pe lună", area: "Suprafață", update: "Actualizați după datele site-ului",
    leasedHint: "Suspendați promovarea și ascundeți anunțul din editor («Ascundeți pe 999.md») — nu se șterge.",
    proposal: "Datele site-ului au fost completate. Verificați și salvați — fără salvare anunțul nu se schimbă.", create: "Creați un anunț", areaLabel: "Suprafață, m²",
    fill: "Completați cu datele site-ului", forObject: (name: string) => `Proprietate: ${name}`, templateNote: "Categoria și caracteristicile se copiază din anunțul-model. Verificați suprafața și prețul.",
  },
  en: {
    title: "Check against the website", match: "Matches the website", differs: "Differs from the website", leased: "Property let — the advert needs updating",
    site: "Website", advert: "Advert", price: "Price per month", area: "Area", update: "Update from the website",
    leasedHint: "Pause the promotion and hide the advert in the editor (“Hide on 999.md”) — it is not deleted.",
    proposal: "Website data filled in. Check and save — nothing changes in the advert until you save.", create: "Create an advert", areaLabel: "Area, m²",
    fill: "Fill in website data", forObject: (name: string) => `Property: ${name}`, templateNote: "Category and characteristics are copied from the template advert. Check the area and the price.",
  },
} as const;
type SyncRow = { key: "price" | "area"; site: string; advert: string; same: boolean };
type Sync = { state: "match" | "differs" | "leased"; rows: SyncRow[]; proposal: { price?: number; area?: number } };
/** the unit of the property an advert (or a draft) is for: the mapped unit, or the only published one */
function spaceFor(property: DeskProperty | null, unit: string | null | undefined) {
  if (!property) return null;
  return unit ? property.spaces.find((space) => space.id === unit || space.code === unit) ?? null : property.spaces.length === 1 ? property.spaces[0] : null;
}
/** the advert against the website: the published monthly rent (EUR excl. VAT) and area; nothing is compared that the site does not publish */
function syncOf(advert: AdsAdvert, property: DeskProperty | null, intl: string): Sync | null {
  if (!advert.mapping || !property) return null;
  if (!property.spaces.length) return { state: "leased", rows: [], proposal: {} };
  const space = spaceFor(property, advert.mapping.unit);
  if (!space) return null;
  const num = (value: number) => new Intl.NumberFormat(intl, { maximumFractionDigits: 2 }).format(value);
  const rows: SyncRow[] = []; const proposal: Sync["proposal"] = {};
  if (typeof space.monthly === "number") {
    const p = advert.price ?? null, same = Boolean(p && (p.unit ?? "eur") === "eur" && Math.abs(p.value - space.monthly) < 1);
    rows.push({ key: "price", site: `${num(space.monthly)} €`, advert: p ? `${num(p.value)} ${(p.unit ?? "eur") === "eur" ? "€" : (p.unit ?? "").toUpperCase()}` : "—", same });
    // 999.md takes whole numbers only (the price field is an integer + unit, 999 partners API) — D5: the platform rounding, nowhere else
    if (!same) proposal.price = Math.round(space.monthly);
  }
  const siteArea = space.chargedArea ?? space.areaValue ?? null;
  if (typeof siteArea === "number") {
    const a = advert.area ?? null, same = Boolean(a && a.unit === "m²" && Math.abs(a.value - siteArea) <= 1);
    rows.push({ key: "area", site: `${num(siteArea)} m²`, advert: a ? `${num(a.value)} ${a.unit}` : "—", same });
    if (!same) proposal.area = siteArea;
  }
  if (!rows.length) return null;
  return { state: rows.every((row) => row.same) ? "match" : "differs", rows, proposal };
}

const EDITOR_COPY = {
  ru: {
    open: "Редактировать объявление", kicker: "999.md · рабочая версия", loading: "Читаем объявление с 999.md…", retry: "Повторить", unavailable: "Не удалось прочитать данные объявления.",
    content: "Текст объявления", titleRo: "Заголовок · RO", titleRu: "Заголовок · RU", descriptionRo: "Описание · RO", descriptionRu: "Описание · RU",
    price: "Цена", priceHelp: "Сохраняется прямо в объявлении 999.md. Публичный сайт MEGAPARC цену не публикует.",
    photos: "Фотографии", photoHelp: "Порядок здесь станет порядком фотографий в объявлении. JPEG, PNG или WebP, до 10 МБ.", upload: "Добавить фото", uploading: "Загружаем…", remove: "Убрать", earlier: "Раньше", later: "Позже", noPhoto: "Без фотографии",
    promotion: "Продвижение", promotionRead: "Текущие настройки Booster читаются из 999.md.", promotionNone: "Активные настройки Booster не получены.", clicks: "Клики", spent: "Потрачено сегодня", daily: "Дневной лимит", clickPrice: "Цена клика", period: "Период",
    paidLocked: "Платные операции заблокированы. Для публикации, переподнятия или запуска Booster нужно отдельное разрешение OWNER.", pause: "Приостановить Booster", start: "Запустить / обновить Booster", republish: "Переподнять объявление", paidReady: "Платные операции разрешены сервером — перед запуском проверьте лимит и подтвердите действие.",
    save: "Сохранить на 999.md", saving: "Сохраняем…", saved: "Изменения сохранены", cancel: "Закрыть", nothing: "Нет изменений для сохранения.", invalid: "Проверьте заполненные поля и цену.", confirm: "Изменить это объявление на 999.md?",
    features: "Характеристики", featuresHelp: "Меняются здесь и сохраняются в объявлении 999.md.", amenities: "Удобства и оснащение", inCabinet: "Меняется в кабинете 999.md", inCabinetHelp: "Адрес и тип предложения определяют объявление на 999.md и меняются только в кабинете площадки.",
    openOn999: "Открыть объявление на 999.md", yes: "Да", no: "Нет", notSet: "Не указано", onMap: "Задаётся на карте 999.md", choose: "Выберите",
    contacts: "Контакты в объявлении", contactsHelp: "Только номера, подтверждённые в аккаунте 999.md. Отметьте от одного до трёх.", contactsNone: "999.md не вернул подтверждённых номеров — контакты меняются в кабинете 999.md.", contactsInvalid: "Отметьте от одного до трёх номеров.", contactsUnknown: "Номер не подтверждён в аккаунте",
    main: "Главное фото", makeMain: "Сделать главным",
    preview: "Предпросмотр", previewHide: "Скрыть предпросмотр", previewNote: "Так объявление прочитает посетитель после сохранения. Оформление 999.md может отличаться.",
    versions: "История версий", versionsHelp: "Перед каждым изменением сервер сохраняет предыдущую версию. Возврат к версии — обычная правка: подставьте её и сохраните.", versionsEmpty: "Сохранённых версий пока нет — первая появится при следующем изменении.", versionsLoading: "Читаем историю…", useVersion: "Подставить в редактор", versionUsed: "Версия подставлена. Проверьте и сохраните — без сохранения объявление не меняется.", byOwner: "по решению OWNER", byStaff: "сотрудник Desk",
    visibility: "Видимость на 999.md", visible: "Объявление открыто на 999.md", hidden: "Объявление скрыто на 999.md — не удалено", hide: "Скрыть на 999.md", show: "Показать снова", hideAsk: "Скрыть объявление на 999.md? Оно не удаляется и возвращается кнопкой «Показать снова».", showAsk: "Снова показать объявление на 999.md?", visibilityNote: "Скрытие и показ на 999.md бесплатны. Срок публикации они не продлевают: продление платное и требует отдельного разрешения OWNER.",
    api: "Что меняется в Desk", apiDesk: "Меняется в Desk", apiCabinet: "Только в кабинете 999.md", apiPaid: "Платно — только по отдельному разрешению OWNER",
    apiDeskList: "Заголовок и описание RO / RU · цена и валюта · площадь · характеристики со списком, флажком или числом · контакты из подтверждённых номеров · фотографии, порядок и главное фото · скрытие и показ",
    apiCabinetList: "Адрес и точка на карте · тип предложения · характеристики с несколькими значениями сразу · категория", apiPaidList: "Продление публикации · переподнятие · Booster · пакеты Lite / Plus / Turbo",
    parts: { price: "цена", photos: "фотографии", title: "заголовок", description: "описание", contacts: "контакты", area: "площадь", features: "характеристики" },
  },
  ro: {
    open: "Editați anunțul", kicker: "999.md · versiune de lucru", loading: "Citim anunțul din 999.md…", retry: "Reîncercați", unavailable: "Datele anunțului nu au putut fi citite.",
    content: "Textul anunțului", titleRo: "Titlu · RO", titleRu: "Titlu · RU", descriptionRo: "Descriere · RO", descriptionRu: "Descriere · RU",
    price: "Preț", priceHelp: "Se salvează direct în anunțul 999.md. Site-ul public MEGAPARC nu publică prețul.",
    photos: "Fotografii", photoHelp: "Ordinea de aici devine ordinea fotografiilor în anunț. JPEG, PNG sau WebP, maximum 10 MB.", upload: "Adăugați foto", uploading: "Se încarcă…", remove: "Eliminați", earlier: "Mai devreme", later: "Mai târziu", noPhoto: "Fără fotografie",
    promotion: "Promovare", promotionRead: "Setările Booster sunt citite direct din 999.md.", promotionNone: "Setările active Booster nu au fost primite.", clicks: "Clickuri", spent: "Cheltuit astăzi", daily: "Limită zilnică", clickPrice: "Preț per click", period: "Perioadă",
    paidLocked: "Operațiunile plătite sunt blocate. Publicarea, republicarea și pornirea Booster necesită o aprobare OWNER separată.", pause: "Suspendați Booster", start: "Porniți / actualizați Booster", republish: "Republicați anunțul", paidReady: "Operațiunile plătite sunt permise de server — verificați limita și confirmați acțiunea înainte de pornire.",
    save: "Salvați pe 999.md", saving: "Se salvează…", saved: "Modificările au fost salvate", cancel: "Închideți", nothing: "Nu sunt modificări de salvat.", invalid: "Verificați câmpurile și prețul.", confirm: "Modificați acest anunț pe 999.md?",
    features: "Caracteristici", featuresHelp: "Se modifică aici și se salvează în anunțul 999.md.", amenities: "Facilități și dotări", inCabinet: "Se modifică în contul 999.md", inCabinetHelp: "Adresa și tipul ofertei definesc anunțul pe 999.md și se modifică numai în contul platformei.",
    openOn999: "Deschideți anunțul pe 999.md", yes: "Da", no: "Nu", notSet: "Nespecificat", onMap: "Se stabilește pe harta 999.md", choose: "Alegeți",
    contacts: "Contacte în anunț", contactsHelp: "Doar numerele confirmate în contul 999.md. Bifați între unul și trei.", contactsNone: "999.md nu a returnat numere confirmate — contactele se modifică în contul 999.md.", contactsInvalid: "Bifați între unul și trei numere.", contactsUnknown: "Număr neconfirmat în cont",
    main: "Fotografia principală", makeMain: "Faceți principală",
    preview: "Previzualizare", previewHide: "Ascundeți previzualizarea", previewNote: "Așa va citi vizitatorul anunțul după salvare. Aspectul 999.md poate diferi.",
    versions: "Istoricul versiunilor", versionsHelp: "Înainte de fiecare modificare serverul păstrează versiunea anterioară. Revenirea este o editare obișnuită: completați versiunea și salvați.", versionsEmpty: "Nu există încă versiuni păstrate — prima apare la următoarea modificare.", versionsLoading: "Citim istoricul…", useVersion: "Completați în editor", versionUsed: "Versiunea a fost completată. Verificați și salvați — fără salvare anunțul nu se schimbă.", byOwner: "prin decizia OWNER", byStaff: "angajat Desk",
    visibility: "Vizibilitate pe 999.md", visible: "Anunțul este vizibil pe 999.md", hidden: "Anunțul este ascuns pe 999.md — nu este șters", hide: "Ascundeți pe 999.md", show: "Afișați din nou", hideAsk: "Ascundeți anunțul pe 999.md? Nu se șterge și revine cu butonul «Afișați din nou».", showAsk: "Afișați din nou anunțul pe 999.md?", visibilityNote: "Ascunderea și afișarea pe 999.md sunt gratuite. Ele nu prelungesc publicarea: prelungirea este plătită și necesită o aprobare OWNER separată.",
    api: "Ce se modifică în Desk", apiDesk: "Se modifică în Desk", apiCabinet: "Numai în contul 999.md", apiPaid: "Plătit — numai cu aprobarea separată a OWNER",
    apiDeskList: "Titlu și descriere RO / RU · preț și valută · suprafață · caracteristici cu listă, bifă sau număr · contacte din numerele confirmate · fotografii, ordine și fotografia principală · ascundere și afișare",
    apiCabinetList: "Adresa și punctul pe hartă · tipul ofertei · caracteristici cu mai multe valori simultan · categoria", apiPaidList: "Prelungirea publicării · republicarea · Booster · pachetele Lite / Plus / Turbo",
    parts: { price: "preț", photos: "fotografii", title: "titlu", description: "descriere", contacts: "contacte", area: "suprafață", features: "caracteristici" },
  },
  en: {
    open: "Edit the advert", kicker: "999.md · working version", loading: "Reading the advert from 999.md…", retry: "Try again", unavailable: "The advert data could not be read.",
    content: "Advert copy", titleRo: "Title · RO", titleRu: "Title · RU", descriptionRo: "Description · RO", descriptionRu: "Description · RU",
    price: "Price", priceHelp: "Saved directly to the 999.md advert. The public MEGAPARC site does not publish the price.",
    photos: "Photographs", photoHelp: "This order becomes the advert’s photo order. JPEG, PNG or WebP, up to 10 MB.", upload: "Add photo", uploading: "Uploading…", remove: "Remove", earlier: "Earlier", later: "Later", noPhoto: "No photograph",
    promotion: "Promotion", promotionRead: "Current Booster settings are read directly from 999.md.", promotionNone: "No active Booster settings were received.", clicks: "Clicks", spent: "Spent today", daily: "Daily limit", clickPrice: "Click price", period: "Period",
    paidLocked: "Paid operations are locked. Publishing, republishing or starting Booster requires separate OWNER approval.", pause: "Pause Booster", start: "Start / update Booster", republish: "Republish advert", paidReady: "Paid operations are enabled on the server — check the limit and confirm before starting.",
    save: "Save to 999.md", saving: "Saving…", saved: "Changes saved", cancel: "Close", nothing: "There are no changes to save.", invalid: "Check the fields and price.", confirm: "Change this advert on 999.md?",
    features: "Characteristics", featuresHelp: "Changed here and saved to the 999.md advert.", amenities: "Amenities and equipment", inCabinet: "Changed in the 999.md account", inCabinetHelp: "The address and the offer type define the advert on 999.md and are changed only in the platform account.",
    openOn999: "Open the advert on 999.md", yes: "Yes", no: "No", notSet: "Not set", onMap: "Set on the 999.md map", choose: "Choose",
    contacts: "Contacts in the advert", contactsHelp: "Only numbers verified in the 999.md account. Tick one to three.", contactsNone: "999.md returned no verified numbers — contacts are changed in the 999.md account.", contactsInvalid: "Tick one to three numbers.", contactsUnknown: "Number not verified in the account",
    main: "Main photo", makeMain: "Make main",
    preview: "Preview", previewHide: "Hide preview", previewNote: "How a visitor will read the advert after saving. The 999.md layout may differ.",
    versions: "Version history", versionsHelp: "Before every change the server keeps the previous version. Going back is an ordinary edit: fill the version in and save.", versionsEmpty: "No kept versions yet — the first appears with the next change.", versionsLoading: "Reading the history…", useVersion: "Fill into the editor", versionUsed: "Version filled in. Check and save — nothing changes in the advert until you save.", byOwner: "by OWNER decision", byStaff: "Desk employee",
    visibility: "Visibility on 999.md", visible: "The advert is visible on 999.md", hidden: "The advert is hidden on 999.md — not deleted", hide: "Hide on 999.md", show: "Show again", hideAsk: "Hide the advert on 999.md? It is not deleted and returns with “Show again”.", showAsk: "Show the advert on 999.md again?", visibilityNote: "Hiding and showing on 999.md are free. They do not extend the publication: an extension is paid and needs separate OWNER approval.",
    api: "What the Desk can change", apiDesk: "Changed in the Desk", apiCabinet: "Only in the 999.md account", apiPaid: "Paid — only with separate OWNER approval",
    apiDeskList: "Title and description RO / RU · price and currency · area · characteristics with a list, a tick or a number · contacts from verified numbers · photos, order and main photo · hide and show",
    apiCabinetList: "Address and map point · offer type · characteristics with several values at once · category", apiPaidList: "Publication extension · republishing · Booster · Lite / Plus / Turbo packages",
    parts: { price: "price", photos: "photos", title: "title", description: "description", contacts: "contacts", area: "area", features: "characteristics" },
  },
} as const;

const DRAFT_COPY = {
  ru: {
    button: "Черновики", title: "Новое объявление", kicker: "999.md · черновики", lead: "Создайте рабочую копию на основе действующего объявления MEGAPARC. Категория и обязательные поля сохраняются автоматически.",
    choose: "Объявление-основа", chooseHint: "Выберите подтверждённое объявление", create: "Создать черновик", creating: "Создаём…", open: "Открыть", empty: "Черновиков пока нет.",
    template: "Основа", updated: "Изменён", fields: "обязательных полей", status: { draft: "Черновик", publishing: "Публикуется", unknown: "Проверьте на 999.md", published: "Опубликован" },
    save: "Сохранить черновик", saved: "Черновик сохранён", publish: "Опубликовать на 999.md", publishAsk: "Опубликовать объявление на 999.md? Эта операция может быть платной.",
    locked: "Публикация заблокирована до отдельного разрешения OWNER. Черновик, тексты, цена и фотографии уже сохраняются.", ready: "Платная публикация разрешена сервером — подтвердите действие только после проверки стоимости.",
    removeDraft: "Удалить черновик", removeAsk: "Удалить этот черновик?", close: "Закрыть", basedOn: (id: string) => `На основе № ${id}`,
  },
  ro: {
    button: "Ciorne", title: "Anunț nou", kicker: "999.md · ciorne", lead: "Creați o copie de lucru pe baza unui anunț MEGAPARC existent. Categoria și câmpurile obligatorii se păstrează automat.",
    choose: "Anunț-model", chooseHint: "Alegeți un anunț confirmat", create: "Creați ciorna", creating: "Se creează…", open: "Deschideți", empty: "Nu există ciorne.",
    template: "Model", updated: "Modificat", fields: "câmpuri obligatorii", status: { draft: "Ciornă", publishing: "Se publică", unknown: "Verificați pe 999.md", published: "Publicat" },
    save: "Salvați ciorna", saved: "Ciorna a fost salvată", publish: "Publicați pe 999.md", publishAsk: "Publicați anunțul pe 999.md? Operațiunea poate fi plătită.",
    locked: "Publicarea este blocată până la o aprobare OWNER separată. Ciorna, textele, prețul și fotografiile se salvează deja.", ready: "Publicarea plătită este permisă de server — confirmați numai după verificarea costului.",
    removeDraft: "Ștergeți ciorna", removeAsk: "Ștergeți această ciornă?", close: "Închideți", basedOn: (id: string) => `Pe baza № ${id}`,
  },
  en: {
    button: "Drafts", title: "New advert", kicker: "999.md · drafts", lead: "Create a working copy from an existing MEGAPARC advert. Its category and required fields are preserved automatically.",
    choose: "Template advert", chooseHint: "Choose a confirmed advert", create: "Create draft", creating: "Creating…", open: "Open", empty: "There are no drafts yet.",
    template: "Template", updated: "Updated", fields: "required fields", status: { draft: "Draft", publishing: "Publishing", unknown: "Check on 999.md", published: "Published" },
    save: "Save draft", saved: "Draft saved", publish: "Publish on 999.md", publishAsk: "Publish this advert on 999.md? This operation may be paid.",
    locked: "Publishing is locked until separate OWNER approval. The draft, copy, price and photographs can already be saved.", ready: "Paid publishing is enabled on the server — confirm only after checking the cost.",
    removeDraft: "Delete draft", removeAsk: "Delete this draft?", close: "Close", basedOn: (id: string) => `Based on № ${id}`,
  },
} as const;

/** an advert as the section reads it — the server's fields; an older server sends only the platform's state, and that alone is never «active» */
type Row = { advert: AdsAdvert; activity: AdsActivity | null; reason: string | null; expireAt: number | null; postedAt: number | null; kind: AdsKind | null; archived: boolean; ours: boolean; needsConfirm: boolean };
const parseDay = (value: string | null): number | null => {
  if (!value) return null;
  const raw = value.trim();
  const local = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (local) {
    const at = fromZoned(`${local[1]}-${local[2]}-${local[3]}`, `${local[4] ?? "00"}:${local[5] ?? "00"}`, VISIT_TZ);
    return at === null ? null : at + Number(local[6] ?? 0) * 1000;
  }
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : null;
};
function rowOf(advert: AdsAdvert, now: number): Row {
  const expireAt = advert.expireAt ?? parseDay(advert.expire);
  const postedAt = advert.postedAt ?? parseDay(advert.posted);
  let activity: AdsActivity | null = advert.activity ?? null;
  let reason: string | null = advert.activityReason ?? null;
  if (advert.activity === undefined && advert.state) {
    const passed = expireAt !== null && expireAt <= now;
    activity = advert.state === "public" ? (passed ? "ended" : "unverified") : advert.state === "need_pay" ? "awaiting_payment" : advert.state === "hidden" ? "hidden" : advert.state === "expired" ? "ended" : advert.state.startsWith("blocked") ? "blocked" : "unverified";
    reason = advert.state === "public" ? (passed ? "expired_by_date" : "tab_unread") : null;
  }
  const relevance = advert.relevance ?? null;
  const archived = advert.archived ?? (relevance === "archive" || (relevance !== "current" && (activity === "ended" || activity === "hidden" || activity === "blocked")));
  return {
    advert, activity, reason, expireAt, postedAt, kind: advert.kind ?? (advert.mapping ? "realty" : null), archived,
    ours: advert.ownership === "ours" || advert.ownership === "config", needsConfirm: advert.ownership === "unconfirmed" || advert.ownership === "config",
  };
}
const rank = (row: Row) => (row.activity ? RANK[row.activity] : 6);
const SORT: Record<SortKey, (x: Row, y: Row) => number> = {
  relevance: (x, y) => Number(x.archived) - Number(y.archived) || Number(Boolean(y.advert.mapping)) - Number(Boolean(x.advert.mapping)) || rank(x) - rank(y) || (y.expireAt ?? -1) - (x.expireAt ?? -1),
  posted: (x, y) => (y.postedAt ?? -1) - (x.postedAt ?? -1),
  expire: (x, y) => (y.expireAt ?? -1) - (x.expireAt ?? -1),
  views: (x, y) => (y.advert.views ?? -1) - (x.advert.views ?? -1),
};
const IN_TAB: Record<Exclude<TabKey, "realty">, (row: Row) => boolean> = {
  all: () => true,
  jobs: (row) => row.kind === "jobs" && !row.archived && row.advert.ownership !== "not_ours",
  other: (row) => row.kind !== "realty" && row.kind !== "jobs" && !row.archived && row.advert.ownership !== "not_ours",
  archive: (row) => row.archived || row.advert.ownership === "not_ours",
  confirm: (row) => row.needsConfirm,
};
// A confirmed property link is itself enough to keep the advert on the property-first screen when the platform did not return a category.
const isCurrentRealty = (row: Row) => (row.kind === "realty" || Boolean(row.advert.mapping)) && !row.archived && row.advert.ownership !== "not_ours" && (row.ours || Boolean(row.advert.mapping));

type Bulk = { what: string; body: Record<string, unknown>; note?: string };
type Act = (advert: AdsAdvert, action: "ownership" | "mapping" | "intake", body: Record<string, unknown>) => Promise<void>;
type Classify = (ids: string[], body: Record<string, unknown>) => Promise<boolean>;

export function Ads({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const a = useAdsText();
  const t = useDeskText();
  const lang = useDeskLang();
  const fmt = useFmt();
  const [answer, setAnswer] = useState<AdsAnswer | null>(() => (serverMode ? null : demoAds(ctx.now)));
  const [problem, setProblem] = useState<{ code: string; status: number } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // the promotion channel and the tab live in the address (?promo=linkedin&tab=archive#ads, Desk v2 · V2-1)
  const [tab, setTab] = useQueryParam<TabKey>("tab", TABS, "realty");
  const [query, setQuery] = useState("");
  const [object, setObject] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<SortKey>("relevance");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulk, setBulk] = useState<Bulk | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftObject, setDraftObject] = useState<string | null>(null);
  // the return from LinkedIn's consent (?linkedin=…) opens LinkedIn once — the first value is the fallback of the address
  const [firstPromo] = useState<LiSection>(initialPromoSection);
  const [promo, setPromo] = useQueryParam<LiSection>("promo", PROMO_SECTIONS, firstPromo);

  const load = useCallback((refresh = false): Promise<void> => {
    if (!serverMode) return Promise.resolve();
    return readAds(refresh).then((result) => {
      if ("data" in result) { setAnswer(result.data); setProblem(null); } else setProblem({ code: result.error, status: result.status });
    });
  }, []);
  useEffect(() => { void load(); }, [load]);
  const refresh = async () => { setRefreshing(true); await load(true); setRefreshing(false); };

  // the server's answer decides; the role's right is checked too, so the demonstration's roles behave as the working cabinet's
  const manage = Boolean(answer?.canManage) && ctx.may("ads.manage");
  const act: Act = async (advert, action, body) => {
    if (!serverMode) return;
    await sendDesk([{ method: "POST", path: `/v1/desk/ads/${advert.key}/${action}`, body, label: ADS_LABEL[action] }]);
    await load();
  };
  // the classification (one advert or several): the server requires the count the administrator confirmed
  const classify: Classify = async (ids, body) => {
    if (!serverMode || !ids.length) return false;
    await sendDesk([{ method: "POST", path: "/v1/desk/ads/bulk", body: { ids, confirm: ids.length, ...body }, label: ADS_LABEL.bulk }]);
    const ok = !deskStore.get().error;
    await load();
    return ok;
  };

  const rows = useMemo(() => (answer?.adverts ?? []).map((advert) => rowOf(advert, ctx.now)), [answer, ctx.now]);
  const counts: Record<TabKey, number> = {
    realty: rows.filter(isCurrentRealty).length, all: rows.length, jobs: rows.filter(IN_TAB.jobs).length, other: rows.filter(IN_TAB.other).length,
    archive: rows.filter(IN_TAB.archive).length, confirm: rows.filter(IN_TAB.confirm).length,
  };
  const objectName = (slug: string) => properties.find((p) => p.slug === slug)?.name ?? rows.find((r) => r.advert.mapping?.object === slug)?.advert.mapping?.name ?? slug;
  const objectSlugs = [...new Set([...properties.map((p) => p.slug), ...rows.flatMap((r) => (r.advert.mapping ? [r.advert.mapping.object] : []))])]
    .sort((x, y) => {
      const objectRank = (slug: string) => {
        const own = rows.filter((row) => row.advert.mapping?.object === slug);
        if (own.some((row) => !row.archived && row.activity === "active")) return 0;
        if (own.some((row) => !row.archived)) return 1;
        if (own.length) return 2;
        return 3;
      };
      const propertyRank = (slug: string) => {
        const index = properties.findIndex((property) => property.slug === slug);
        return index < 0 ? properties.length : index;
      };
      return objectRank(x) - objectRank(y) || propertyRank(x) - propertyRank(y) || objectName(x).localeCompare(objectName(y));
    });

  const listed = useMemo(() => {
    if (tab === "realty") return [];
    const q = query.trim().toLowerCase();
    return rows
      .filter(IN_TAB[tab])
      .filter((row) => !q || (row.advert.title ?? "").toLowerCase().includes(q) || row.advert.id.includes(q.replace(/\D/g, "") || "\u0000"))
      .filter((row) => !object || (object === "__none" ? !row.advert.mapping : row.advert.mapping?.object === object))
      .filter((row) => !kind || (kind === "unknown" ? !row.kind : row.kind === kind))
      .filter((row) => !status || row.activity === status)
      .sort(SORT[sort]);
  }, [rows, tab, query, object, kind, status, sort]);
  const filtered = Boolean(query || object || kind || status);
  const resetFilters = () => { setQuery(""); setObject(""); setKind(""); setStatus(""); };
  const switchTab = (next: TabKey) => { setTab(next); setSelected(new Set()); };
  const toggle = (id: string, on: boolean) => setSelected((current) => { const next = new Set(current); if (on) next.add(id); else next.delete(id); return next; });
  const allShown = listed.length > 0 && listed.every((row) => selected.has(row.advert.id));
  const toggleAll = (on: boolean) => setSelected(on ? new Set(listed.map((row) => row.advert.id)) : new Set());
  const chosen = listed.filter((row) => selected.has(row.advert.id));
  const runBulk = async () => {
    if (!bulk) return;
    setBulkBusy(true);
    const ok = await classify(chosen.map((row) => row.advert.id), bulk.body);
    setBulkBusy(false);
    if (ok) { setBulk(null); setSelected(new Set()); }
  };
  const closeBulk = useCallback(() => setBulk(null), []);
  const card = { a, fmt, ctx, manage, demo: !serverMode, properties, act, classify, objectName, reload: load, createFor: manage && serverMode ? (slug: string) => { setDraftObject(slug); setDraftId(null); setDraftsOpen(true); } : undefined, channel: answer?.channels[0] ?? null, paid: answer?.paidOperations === true };
  // LinkedIn (09.12.2026, linkedin.tsx): the promotion sections beside 999.md — the overview, LinkedIn, the content plan, the performance
  const promoSwitch = <PromoSwitch value={promo} onChange={setPromo} />;
  if (promo !== "999") return (
    <>
      <PageHead eyebrow={t.groups.market} title={a.title} />
      {promoSwitch}
      <Promo section={promo} ctx={ctx} properties={properties} onSection={setPromo} ads={answer ? { adverts: rows.length, active: rows.filter((r) => r.activity === "active").length, connected: answer.channels[0] ? answer.channels[0].connected : null } : null} />
    </>
  );

  return (
    <>
      <PageHead eyebrow={t.groups.market} title={a.title} lead={a.lead}>
        <div className="cd-toolbar">
          {manage ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => { setDraftObject(null); setDraftsOpen(true); }}><Icon name="plus" size={16} /><span>{DRAFT_COPY[lang].button}</span>{answer?.drafts?.length ? <span className="cd-count">{answer.drafts.length}</span> : null}</button> : null}
          {serverMode && !answer ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => void refresh()} disabled={refreshing}><Icon name="log" size={16} /><span>{refreshing ? a.refreshing : a.refresh}</span></button> : null}
        </div>
      </PageHead>
      {promoSwitch}
      {serverMode ? null : <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={16} /><span>{a.demo}</span></p>}
      {problem ? (
        <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={18} /><span>{problem.status === 404 ? a.error.not_found : problem.status === 403 ? a.error.forbidden : a.error.other(problem.code)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void load()}>{a.retry}</button></p>
      ) : null}
      {!answer ? (problem ? null : <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{a.loading}</p>) : (
        <div className="cd-ads">
          {answer.channels.map((channel) => <ConnectionBar key={`sync-${channel.id}`} channel={channel} fmt={fmt} ctx={ctx} manage={manage} live={serverMode} refreshing={refreshing} onSync={refresh} reload={load} />)}
          <KpiHeader answer={answer} activeCount={rows.filter((r) => r.activity === "active").length} fmt={fmt} />
          {answer.channels.map((channel) => <ChannelPanel key={channel.id} channel={channel} a={a} fmt={fmt} activeCount={rows.filter((r) => r.activity === "active").length} />)}
          {!manage ? <p className="cd-muted cd-muted--note"><Icon name="lock" size={14} /> {a.manageOnly}</p> : null}

          <div className="cd-tabs cd-tabs--scroll cd-ads__tabs" role="tablist" aria-label={a.title}>
            {TABS.map((key) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} className={key === "confirm" && counts.confirm ? "is-attention" : undefined} onClick={() => switchTab(key)}>
                {a.tabs[key]}<span className="cd-count">{counts[key]}</span>
              </button>
            ))}
          </div>
          <p className="cd-muted cd-ads__tablead">{a.tabLead[tab]}</p>

          {tab === "realty" ? (
            <>
              {counts.confirm ? (
                <p className="cd-band cd-band--quiet cd-ads__attention" role="note"><Icon name="alert" size={16} /><span>{a.attention(counts.confirm)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => switchTab("confirm")}>{a.attentionOpen}</button></p>
              ) : null}
              {objectSlugs.map((slug) => (
                <ObjectBlock key={slug} slug={slug} property={properties.find((p) => p.slug === slug) ?? null} name={objectName(slug)} rows={rows} counts={answer.objects.find((o) => o.object === slug)?.enquiries ?? null} funnel={answer.objects.find((o) => o.object === slug)?.funnel ?? null} card={card} />
              ))}
              {(() => {
                const unlinked = rows.filter((row) => isCurrentRealty(row) && !row.advert.mapping).sort(SORT.relevance);
                return unlinked.length ? (
                  <Panel title={a.objects.unlinked} count={unlinked.length}>
                    <ul className="cd-adlist">{unlinked.map((row) => <AdvertCard key={row.advert.key} row={row} {...card} />)}</ul>
                  </Panel>
                ) : null;
              })()}
            </>
          ) : (
            <Panel className="cd-ads__listpanel">
              <div className="cd-adfilters">
                <label className="cd-search cd-adfilters__search">
                  <span className="cd-visually-hidden">{a.filters.searchLabel}</span>
                  <Icon name="search" size={18} />
                  <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={a.filters.search} />
                </label>
                <label className="cd-adfilters__field"><span className="cd-visually-hidden">{a.filters.object}</span>
                  <select className="cd-select" value={object} onChange={(event) => setObject(event.target.value)}>
                    <option value="">{a.filters.allObjects}</option>
                    {objectSlugs.map((slug) => <option key={slug} value={slug}>{objectName(slug)}</option>)}
                    <option value="__none">{a.filters.noObject}</option>
                  </select>
                </label>
                <label className="cd-adfilters__field"><span className="cd-visually-hidden">{a.filters.category}</span>
                  <select className="cd-select" value={kind} onChange={(event) => setKind(event.target.value)}>
                    <option value="">{a.filters.allCategories}</option>
                    {(["realty", "jobs", "other", "unknown"] as const).map((key) => <option key={key} value={key}>{a.kind[key]}</option>)}
                  </select>
                </label>
                <label className="cd-adfilters__field"><span className="cd-visually-hidden">{a.filters.status}</span>
                  <select className="cd-select" value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="">{a.filters.allStatuses}</option>
                    {(Object.keys(RANK) as AdsActivity[]).map((key) => <option key={key} value={key}>{key === "active" ? a.activity.activeNoDate : key === "ended" ? a.activity.ended : a.activity[key]}</option>)}
                  </select>
                </label>
                <label className="cd-adfilters__field"><span className="cd-visually-hidden">{a.filters.sort}</span>
                  <select className="cd-select" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                    {(Object.keys(SORT) as SortKey[]).map((key) => <option key={key} value={key}>{a.filters.sorts[key]}</option>)}
                  </select>
                </label>
                <div className="cd-segment cd-adfilters__view" role="group" aria-label={a.filters.view}>
                  <button type="button" className="cd-segment__item" aria-pressed={view === "cards"} onClick={() => setView("cards")}><Icon name="classified" size={15} />{a.filters.cards}</button>
                  <button type="button" className="cd-segment__item" aria-pressed={view === "table"} onClick={() => setView("table")}><Icon name="menu" size={15} />{a.filters.table}</button>
                </div>
              </div>
              <div className="cd-adfilters__meta">
                {manage && listed.length ? <label className="cd-adcheck"><input type="checkbox" checked={allShown} onChange={(event) => toggleAll(event.target.checked)} /><span>{a.bulk.selectAll}</span></label> : null}
                <span className="cd-muted">{a.filters.found(listed.length, rows.filter(IN_TAB[tab]).length)}</span>
                {filtered ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={resetFilters}>{a.filters.reset}</button> : null}
              </div>

              {manage && chosen.length ? (
                <div className="cd-adbulk" role="toolbar" aria-label={a.bulk.selected(chosen.length)}>
                  <b>{a.bulk.selected(chosen.length)}</b>
                  <button type="button" className="cd-btn is-primary is-sm" onClick={() => setBulk({ what: a.bulk.what.ours, body: { ownership: "ours" }, note: a.bulk.oursNote })}><Icon name="shield" size={15} /><span>{a.bulk.ours}</span></button>
                  <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setBulk({ what: a.bulk.what.not_ours, body: { ownership: "not_ours" }, note: a.bulk.notOursNote })}>{a.bulk.notOurs}</button>
                  <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setBulk({ what: a.bulk.what.current, body: { relevance: "current" } })}>{a.bulk.current}</button>
                  <button type="button" className="cd-btn is-secondary is-sm" onClick={() => setBulk({ what: a.bulk.what.archive, body: { relevance: "archive" } })}>{a.bulk.archive}</button>
                  <label className="cd-adbulk__kind"><span className="cd-visually-hidden">{a.bulk.kind}</span>
                    <select className="cd-select" value="" onChange={(event) => {
                      const value = event.target.value;
                      if (value) setBulk(value === "unset" ? { what: a.bulk.what.kindUnset, body: { kind: "unset" } } : { what: a.bulk.what.kind(a.kind[value as AdsKind]), body: { kind: value } });
                    }}>
                      <option value="">{a.bulk.kindPick}</option>
                      {(["realty", "jobs", "other"] as const).map((key) => <option key={key} value={key}>{a.kind[key]}</option>)}
                      <option value="unset">{a.bulk.kindUnset}</option>
                    </select>
                  </label>
                  <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setSelected(new Set())}>{a.bulk.clear}</button>
                </div>
              ) : null}

              {!listed.length ? <Empty text={filtered ? a.filters.none : a.filters.empty} icon="classified" /> : view === "table" ? (
                <AdvertTable rows={listed} selectable={manage} selected={selected} onSelect={toggle} {...card} />
              ) : (
                <ul className="cd-adlist">{listed.map((row) => <AdvertCard key={row.advert.key} row={row} selectable={manage} checked={selected.has(row.advert.id)} onSelect={toggle} {...card} />)}</ul>
              )}
            </Panel>
          )}

          <details className="cd-disclosure cd-ads__history">
            <summary>{a.history.title} <span className="cd-count">{answer.history.length}</span></summary>
            {answer.history.length ? (
              <ol className="cd-timeline cd-timeline--wide">
                {answer.history.map((item, index) => (
                  <li key={`${item.at}-${index}`}>
                    <p className="cd-timeline__meta"><span className="cd-mono">{fmt.stamp(ctx.state, item.at)}</span> · {item.staffName ? fmt.person(item.staffName) : item.staffId ? fmt.staffName(ctx.state, item.staffId) : a.history.system}</p>
                    <p className="cd-timeline__text">{item.detail ? fmt.server(item.detail) : item.action}</p>
                  </li>
                ))}
              </ol>
            ) : <Empty text={a.history.empty} icon="log" />}
          </details>
        </div>
      )}
      {draftsOpen && answer ? <DraftWorkspace drafts={answer.drafts ?? []} templates={rows.filter((row) => row.advert.ownership === "ours" && row.advert.inAccount !== false).map((row) => row.advert)} paidOperations={Boolean(answer.paidOperations)} activeId={draftId} setActiveId={setDraftId} fmt={fmt} ctx={ctx} reload={load} object={draftObject} properties={properties} objectName={objectName} onClose={() => { setDraftsOpen(false); setDraftId(null); setDraftObject(null); }} /> : null}
      {bulk ? (
        <Drawer title={a.bulk.title} onClose={closeBulk}>
          <div className="cd-adconfirm">
            <p className="cd-adconfirm__ask">{a.bulk.ask(chosen.length, bulk.what)}</p>
            <ul className="cd-adconfirm__list">
              {chosen.slice(0, 8).map((row) => <li key={row.advert.key}><span className="cd-mono">{a.number(row.advert.id)}</span> {row.advert.title ?? a.untitled}</li>)}
              {chosen.length > 8 ? <li className="cd-muted">{a.bulk.more(chosen.length - 8)}</li> : null}
            </ul>
            {bulk.note ? <p className="cd-band cd-band--quiet" role="note"><Icon name="alert" size={16} /><span>{bulk.note}</span></p> : null}
            <p className="cd-muted">{a.bulk.note}</p>
            <div className="cd-actions cd-actions--row">
              <button type="button" className="cd-btn is-primary" disabled={bulkBusy || !chosen.length} onClick={() => void runBulk()}>{a.bulk.confirm(chosen.length)}</button>
              <button type="button" className="cd-btn is-tertiary" disabled={bulkBusy} onClick={() => setBulk(null)}>{a.bulk.cancel}</button>
            </div>
          </div>
        </Drawer>
      ) : null}
    </>
  );
}

/* ---------------- the channel: connection, balance, the account's counts, the reconciliation ---------------- */
function ChannelPanel({ channel, a, fmt, activeCount }: { channel: AdsChannel; a: AdsText; fmt: Fmt; activeCount: number }) {
  const c = a.channel;
  const k = CONN_COPY[useDeskLang()];
  const stale = channel.sync ? channel.sync.stale : channel.apiOk !== true;
  const figure = (value: number | null | undefined) => (value === null || value === undefined ? c.none : fmt.number(value));
  const r = channel.reconcile ?? null;
  return (
    <section className="cd-panelbox cd-ads__channel" aria-label={channel.name}>
      <header className="cd-ads__channel-head">
        <span className="cd-ads__channel-name"><Icon name="classified" size={18} />{channel.name}</span>
        {stale ? <span className="cd-muted">{k.factsStale}</span> : null}
      </header>
      <div className="cd-ads__channel-body">
        <dl className="cd-ads__facts">
          <div><dt>{c.adverts}</dt><dd>{figure(channel.advertsTotal)}</dd></div>
          <div className="is-strong"><dt>{c.active}</dt><dd>{channel.apiOk === false ? c.none : figure(r ? r.active : channel.advertsTotal === null ? null : activeCount)}</dd></div>
          <div><dt>{c.mapped}</dt><dd>{fmt.number(channel.mapped)}</dd></div>
          <div><dt>{c.intake}</dt><dd>{fmt.number(channel.intakeOn)}</dd></div>
          <div className={channel.unconfirmed ? "is-attention" : undefined}><dt>{c.unconfirmed}</dt><dd>{fmt.number(channel.unconfirmed)}</dd></div>
          <div><dt>{c.calls}</dt><dd>{fmt.number(channel.calls)}</dd></div>
        </dl>
      </div>
      <details className="cd-disclosure cd-ads__tech">
        <summary>{k.details}</summary>
        <div className="cd-ads__tech-body">
          {r ? (
            <div className="cd-ads__reconcile">
              <p className="cd-ads__reconcile-line"><b>{a.reconcile.title}:</b> {[a.reconcile.total(fmt.number(r.total)), a.reconcile.published(fmt.number(r.byState.public ?? 0)), r.publicTab === null ? null : a.reconcile.tab(fmt.number(r.publicTab)), a.reconcile.dates(fmt.number(r.publicDateAhead), fmt.number(r.publicDatePassed), fmt.number(r.publicNoDate)), a.reconcile.active(fmt.number(r.active))].filter(Boolean).join(" · ")}</p>
              <p className="cd-muted">{a.reconcile.rule}</p>
            </div>
          ) : null}
          <p className="cd-ads__webhook"><Icon name="dot" size={15} /><span>{k.webhook[channel.webhook ?? "unknown"]}</span></p>
          {channel.webhook === "here" ? <p className="cd-muted">{k.webhookNote}</p> : null}
          {channel.sync?.httpStatus ? <p className="cd-muted">{k.httpStatus(channel.sync.httpStatus)}</p> : null}
          <p className="cd-muted cd-ads__stage">{c.stage}</p>
        </div>
      </details>
    </section>
  );
}

/* ---------------- the connection to 999.md (P0 09.12.2026): status, balance, last successful synchronisation, the button ---------------- */
const CONN_COPY = {
  ru: {
    status: { ok: "Подключено · данные актуальны", okStale: "Подключено · данные давно не обновлялись", auth: "999.md не принимает ключ доступа", busy: "999.md временно ограничил запросы", error: "999.md не ответил", off: "Канал выключен", never: "Синхронизация ещё не выполнялась", noKey: "Ключ доступа к 999.md не задан" },
    connection: "Подключение к 999.md", balance: "Баланс", balanceNote: "999.md не сообщает, хватит ли баланса на публикацию.", lastSync: "Последняя успешная синхронизация", noSync: "ещё не было",
    auto: "Автоматически — каждые 15 минут", attempt: (stamp: string) => `последняя попытка: ${stamp}`, sync: "Синхронизировать с 999.md", syncing: "Синхронизация…",
    authBand: (stamp: string | null) => `999.md отклонил ключ доступа. ${stamp ? `Показаны данные последней успешной синхронизации (${stamp}) — они могут быть неактуальны.` : "Данных успешной синхронизации нет."}`,
    authAdmin: "Ключ доступа меняется в Cloudflare: Workers → megaparc-assistant-production → Settings → Variables and Secrets → API_999_KEY. После сохранения нужно опубликовать новую версию (Deploy) — до этого Worker работает со старым ключом.",
    busyBand: "999.md временно ограничил число запросов. Показаны последние полученные данные; повторите синхронизацию через минуту.",
    errorBand: (status: number | null) => `999.md не ответил на запрос${status ? ` (код ${status})` : ""}. Показаны последние полученные данные — они могут быть неактуальны.`,
    staleBand: (stamp: string) => `Данные могут быть неактуальны: последняя успешная синхронизация — ${stamp}.`,
    changeTitle: "Ключ доступа относится к другому аккаунту 999.md",
    changeText: (current: number, previous: number) => `В аккаунте текущего ключа объявлений: ${current}; ни одно не совпадает с объявлениями прежнего аккаунта (${previous}). Привязки к объектам, клиенты, переговоры и история сохранены и ничего не перепривязано. Объявления прежнего аккаунта через этот ключ не читаются и не редактируются.`,
    changeConfirm: "Подтвердить: это рабочий аккаунт MEGAPARC", changeAsk: "Подтвердить, что аккаунт текущего ключа — рабочий аккаунт MEGAPARC на 999.md? Привязки и история сохранятся; объявления нового аккаунта нужно будет подтвердить и привязать отдельно.",
    changeAdminOnly: "Аккаунт подтверждает администратор.", confirming: "Подтверждаем…",
    details: "Технические сведения", factsStale: "по данным последней успешной синхронизации",
    webhook: { here: "Адрес для обращений 999.md зарегистрирован на Commercial Desk", elsewhere: "Адрес для обращений 999.md указывает на другой сервер", none: "В аккаунте текущего ключа адрес для обращений не зарегистрирован", unknown: "Адрес для обращений не проверен" },
    webhookNote: "Доставку подтверждает первое реальное обращение, пришедшее в Desk.", httpStatus: (n: number) => `Ответ 999.md при последней попытке: ${n}`,
  },
  ro: {
    status: { ok: "Conectat · date actuale", okStale: "Conectat · datele nu au mai fost actualizate de mult", auth: "999.md nu acceptă cheia de acces", busy: "999.md a limitat temporar cererile", error: "999.md nu a răspuns", off: "Canal dezactivat", never: "Sincronizarea nu a fost încă efectuată", noKey: "Cheia de acces la 999.md nu este setată" },
    connection: "Conexiunea cu 999.md", balance: "Sold", balanceNote: "999.md nu comunică dacă soldul ajunge pentru publicare.", lastSync: "Ultima sincronizare reușită", noSync: "nu a existat încă",
    auto: "Automat — la fiecare 15 minute", attempt: (stamp: string) => `ultima încercare: ${stamp}`, sync: "Sincronizați cu 999.md", syncing: "Se sincronizează…",
    authBand: (stamp: string | null) => `999.md a respins cheia de acces. ${stamp ? `Sunt afișate datele ultimei sincronizări reușite (${stamp}) — pot fi neactuale.` : "Nu există date dintr-o sincronizare reușită."}`,
    authAdmin: "Cheia de acces se schimbă în Cloudflare: Workers → megaparc-assistant-production → Settings → Variables and Secrets → API_999_KEY. După salvare trebuie publicată noua versiune (Deploy) — până atunci Worker-ul folosește cheia veche.",
    busyBand: "999.md a limitat temporar numărul de cereri. Sunt afișate ultimele date primite; reîncercați sincronizarea peste un minut.",
    errorBand: (status: number | null) => `999.md nu a răspuns la cerere${status ? ` (cod ${status})` : ""}. Sunt afișate ultimele date primite — pot fi neactuale.`,
    staleBand: (stamp: string) => `Datele pot fi neactuale: ultima sincronizare reușită — ${stamp}.`,
    changeTitle: "Cheia de acces aparține altui cont 999.md",
    changeText: (current: number, previous: number) => `În contul cheii actuale sunt ${current} anunțuri; niciunul nu coincide cu anunțurile contului anterior (${previous}). Legăturile cu proprietățile, clienții, negocierile și istoricul sunt păstrate și nimic nu a fost relegat. Anunțurile contului anterior nu pot fi citite sau editate cu această cheie.`,
    changeConfirm: "Confirmați: acesta este contul de lucru MEGAPARC", changeAsk: "Confirmați că contul cheii actuale este contul de lucru MEGAPARC pe 999.md? Legăturile și istoricul se păstrează; anunțurile contului nou trebuie confirmate și legate separat.",
    changeAdminOnly: "Contul îl confirmă administratorul.", confirming: "Se confirmă…",
    details: "Detalii tehnice", factsStale: "conform ultimei sincronizări reușite",
    webhook: { here: "Adresa pentru solicitările 999.md este înregistrată pe Commercial Desk", elsewhere: "Adresa pentru solicitările 999.md indică alt server", none: "În contul cheii actuale adresa pentru solicitări nu este înregistrată", unknown: "Adresa pentru solicitări nu a fost verificată" },
    webhookNote: "Livrarea o confirmă prima solicitare reală ajunsă în Desk.", httpStatus: (n: number) => `Răspunsul 999.md la ultima încercare: ${n}`,
  },
  en: {
    status: { ok: "Connected · data current", okStale: "Connected · data not refreshed for a while", auth: "999.md does not accept the access key", busy: "999.md has temporarily limited requests", error: "999.md did not respond", off: "Channel switched off", never: "Not synchronised yet", noKey: "999.md access key not set" },
    connection: "Connection to 999.md", balance: "Balance", balanceNote: "999.md does not say whether the balance covers a publication.", lastSync: "Last successful synchronisation", noSync: "none yet",
    auto: "Automatic — every 15 minutes", attempt: (stamp: string) => `last attempt: ${stamp}`, sync: "Synchronise with 999.md", syncing: "Synchronising…",
    authBand: (stamp: string | null) => `999.md rejected the access key. ${stamp ? `The data of the last successful synchronisation (${stamp}) is shown — it may be out of date.` : "There is no data from a successful synchronisation."}`,
    authAdmin: "The access key is changed in Cloudflare: Workers → megaparc-assistant-production → Settings → Variables and Secrets → API_999_KEY. After saving, the new version must be deployed (Deploy) — until then the Worker keeps the old key.",
    busyBand: "999.md has temporarily limited requests. The last data received is shown; synchronise again in a minute.",
    errorBand: (status: number | null) => `999.md did not respond${status ? ` (code ${status})` : ""}. The last data received is shown — it may be out of date.`,
    staleBand: (stamp: string) => `The data may be out of date: last successful synchronisation — ${stamp}.`,
    changeTitle: "The access key belongs to another 999.md account",
    changeText: (current: number, previous: number) => `The current key's account has ${current} adverts; none matches the previous account's adverts (${previous}). Property links, clients, negotiations and history are kept and nothing was re-linked. The previous account's adverts cannot be read or edited with this key.`,
    changeConfirm: "Confirm: this is MEGAPARC's working account", changeAsk: "Confirm that the current key's account is MEGAPARC's working 999.md account? Links and history are kept; the new account's adverts must be confirmed and linked separately.",
    changeAdminOnly: "An administrator confirms the account.", confirming: "Confirming…",
    details: "Technical details", factsStale: "as of the last successful synchronisation",
    webhook: { here: "The 999.md enquiry address is registered to Commercial Desk", elsewhere: "The 999.md enquiry address points to another server", none: "No enquiry address is registered in the current key's account", unknown: "Enquiry address not checked" },
    webhookNote: "Delivery is confirmed by the first real enquiry that reaches the Desk.", httpStatus: (n: number) => `999.md answer at the last attempt: ${n}`,
  },
} as const;

function ConnectionBar({ channel, fmt, ctx, manage, live, refreshing, onSync, reload }: { channel: AdsChannel; fmt: Fmt; ctx: Ctx; manage: boolean; live: boolean; refreshing: boolean; onSync: () => Promise<void>; reload: (refresh?: boolean) => Promise<void> }) {
  const k = CONN_COPY[useDeskLang()];
  const [confirming, setConfirming] = useState(false);
  const s = channel.sync ?? null;
  // an older server sends no «sync»: the reading of this answer decides, never the mere presence of a key
  const status: AdsSync["status"] | "noKey" = !channel.enabled ? "off" : !channel.connected ? "noKey" : s ? s.status : channel.apiOk === true ? "ok" : channel.apiOk === false ? "error" : "never";
  const okAt = s ? s.okAt : channel.apiOk === true ? channel.fetchedAt : null;
  const stale = s ? s.stale : channel.apiOk !== true;
  const stamp = (at: number | null) => (at ? fmt.stamp(ctx.state, at) : null);
  const [tone, icon, label]: [Tone, IconName, string] =
    status === "ok" ? (stale ? ["attention", "clock", k.status.okStale] : ["success", "checkCircle", k.status.ok])
    : status === "auth" ? ["attention", "lock", k.status.auth]
    : status === "busy" ? ["pending", "hourglass", k.status.busy]
    : status === "error" ? ["attention", "alert", k.status.error]
    : status === "off" ? ["neutral", "ban", k.status.off]
    : status === "noKey" ? ["neutral", "lock", k.status.noKey]
    : ["neutral", "dot", k.status.never];
  const change = s?.accountChange ?? null;
  const confirm = () => {
    if (!window.confirm(k.changeAsk)) return;
    setConfirming(true);
    void confirmAdsAccount(() => { setConfirming(false); void reload(true); }, () => setConfirming(false));
  };
  const band = status === "auth" ? <p className="cd-band cd-band--error" role="alert"><Icon name="lock" size={17} /><span>{k.authBand(stamp(okAt))}{manage ? <><br />{k.authAdmin}</> : null}</span></p>
    : status === "busy" ? <p className="cd-band cd-band--warn" role="status"><Icon name="hourglass" size={17} /><span>{k.busyBand}</span></p>
    : status === "error" ? <p className="cd-band cd-band--warn" role="status"><Icon name="alert" size={17} /><span>{k.errorBand(s?.httpStatus ?? null)}</span></p>
    : status === "ok" && stale && okAt ? <p className="cd-band cd-band--warn" role="status"><Icon name="clock" size={17} /><span>{k.staleBand(stamp(okAt) ?? "")}</span></p>
    : null;
  return (
    <>
      <section className="cd-panelbox cd-adconn" aria-label={k.connection}>
        <div className="cd-adconn__item cd-adconn__status">
          <span className="cd-adconn__label">{k.connection}</span>
          <Chip tone={tone} icon={icon} label={label} />
        </div>
        <div className="cd-adconn__item">
          <span className="cd-adconn__label">{k.balance}</span>
          {channel.balance === null ? <b className="cd-adconn__value is-none">—</b> : <b className="cd-adconn__value">{new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(channel.balance)} <small>{channel.currency}</small></b>}
          <span className="cd-adconn__note">{k.balanceNote}</span>
        </div>
        <div className="cd-adconn__item">
          <span className="cd-adconn__label">{k.lastSync}</span>
          <b className="cd-adconn__value is-stamp">{stamp(okAt) ?? k.noSync}</b>
          <span className="cd-adconn__note">{[k.auto, s?.attemptAt && s.attemptAt !== okAt ? k.attempt(stamp(s.attemptAt) ?? "") : null].filter(Boolean).join(" · ")}</span>
        </div>
        {live ? <button type="button" className="cd-btn is-secondary cd-adconn__action" onClick={() => void onSync()} disabled={refreshing} aria-busy={refreshing}>
          {refreshing ? <span className="cd-spinner" aria-hidden="true" /> : <Icon name="log" size={16} />}<span>{refreshing ? k.syncing : k.sync}</span>
        </button> : null}
      </section>
      {band}
      {change ? (
        <div className="cd-band cd-band--warn cd-adconn__change" role="alert">
          <Icon name="key" size={17} />
          <div>
            <p className="cd-adconn__change-title">{k.changeTitle}</p>
            <p>{k.changeText(change.current, change.previous)}</p>
            {manage ? <button type="button" className="cd-btn is-primary is-sm" disabled={confirming || !live} onClick={confirm}>{confirming ? k.confirming : k.changeConfirm}</button> : <p className="cd-muted">{k.changeAdminOnly}</p>}
          </div>
        </div>
      ) : null}
    </>
  );
}

/** the editor's refusals in plain words: what 999.md answered, never one blanket «platform_unavailable» */
const EDITOR_ERRORS = {
  ru: {
    platform_busy: "999.md временно ограничил число запросов. Повторите через минуту.",
    unknown: "Объявление не найдено в аккаунте 999.md, подключённом к Commercial Desk. Объявления другого аккаунта отсюда не читаются и не редактируются.",
    ownership: "Объявление не подтверждено как объявление MEGAPARC. Подтвердите принадлежность во вкладке «Требуют подтверждения».",
    platform_access: "999.md не принимает подключение Desk или закрыл доступ к этому объявлению.",
    platform: "999.md не ответил на запрос. Повторите позже.", session: "Сеанс завершён — войдите снова.", offline: "Нет соединения с сервером Desk.", retrying: "999.md ограничил запросы — повторяем через несколько секунд…",
  },
  ro: {
    platform_busy: "999.md a limitat temporar numărul de cereri. Reîncercați peste un minut.",
    unknown: "Anunțul nu a fost găsit în contul 999.md conectat la Commercial Desk. Anunțurile altui cont nu pot fi citite sau editate de aici.",
    ownership: "Anunțul nu este confirmat ca anunț MEGAPARC. Confirmați apartenența în fila «Necesită confirmare».",
    platform_access: "999.md nu acceptă conexiunea Desk sau a închis accesul la acest anunț.",
    platform: "999.md nu a răspuns la cerere. Reîncercați mai târziu.", session: "Sesiunea s-a încheiat — autentificați-vă din nou.", offline: "Nu există conexiune cu serverul Desk.", retrying: "999.md a limitat cererile — reîncercăm în câteva secunde…",
  },
  en: {
    platform_busy: "999.md has temporarily limited requests. Try again in a minute.",
    unknown: "The advert was not found in the 999.md account connected to Commercial Desk. Another account's adverts cannot be read or edited from here.",
    ownership: "The advert is not confirmed as a MEGAPARC advert. Confirm ownership in the “Need confirmation” tab.",
    platform_access: "999.md does not accept the Desk connection or has closed access to this advert.",
    platform: "999.md did not respond. Try again later.", session: "The session has ended — sign in again.", offline: "No connection to the Desk server.", retrying: "999.md limited requests — trying again in a few seconds…",
  },
} as const;
const editorError = (lang: keyof typeof EDITOR_ERRORS, code: string, fallback: string) => {
  const e = EDITOR_ERRORS[lang];
  if (code === "platform_busy" || code === "unknown" || code === "ownership" || code === "platform_access" || code === "session" || code === "offline") return e[code];
  if (code.startsWith("platform_")) return e.platform;
  return `${fallback} (${code})`;
};

/* ---------------- shared pieces ---------------- */
type CardProps = { a: AdsText; fmt: Fmt; ctx: Ctx; manage: boolean; demo: boolean; properties: DeskProperty[]; act: Act; classify: Classify; objectName: (slug: string) => string; reload: (refresh?: boolean) => Promise<void>; createFor?: (slug: string) => void; channel?: AdsChannel | null; paid?: boolean };
const dayOf = (fmt: Fmt, ms: number | null) => (ms === null ? null : new Intl.DateTimeFormat(fmt.intl, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Chisinau" }).format(ms));
const moneyOf = (fmt: Fmt, price: NonNullable<AdsAdvert["price"]>) => {
  const n = new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }).format(price.value);
  const unit = price.unit;
  return unit === "eur" ? `${n} €` : unit === "usd" ? `${n} $` : unit === "mdl" ? `${n} MDL` : unit ? `${n} ${unit.toUpperCase()}` : n;
};
const areaOf = (fmt: Fmt, area: NonNullable<AdsAdvert["area"]>) => `${new Intl.NumberFormat(fmt.intl, { maximumFractionDigits: 2 }).format(area.value)} ${["m²", "ha", "ar"].includes(area.unit) ? area.unit : "m²"}`;
function activityLabel(row: Row, a: AdsText, fmt: Fmt): string {
  const day = dayOf(fmt, row.expireAt);
  switch (row.activity) {
    case "active": return day ? a.activity.active(day) : a.activity.activeNoDate;
    case "ended": return day ? a.activity.endedOn(day) : a.activity.ended;
    case null: return a.activity.unknown;
    default: return a.activity[row.activity];
  }
}
function ActivityChip({ row, a, fmt }: { row: Row; a: AdsText; fmt: Fmt }) {
  const [tone, icon] = row.activity ? ACTIVITY_TONE[row.activity] : (["neutral", "eye"] as [Tone, IconName]);
  return <Chip tone={tone} icon={icon} label={activityLabel(row, a, fmt)} />;
}
function Thumb({ src, size = "md" }: { src: string | null | undefined; size?: "md" | "sm" }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`cd-adthumb is-${size}`} aria-hidden="true">
      {src && !broken ? <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : <Icon name="classified" size={size === "sm" ? 16 : 22} />}
    </span>
  );
}
const enquiryText = (counts: AdsCounts | null, a: AdsText, fmt: Fmt, ctx: Ctx) =>
  counts ? `${a.counts(fmt.number(counts.dialogues), fmt.number(counts.clients), fmt.number(counts.viewings))}${counts.lastAt ? ` · ${a.last(fmt.stamp(ctx.state, counts.lastAt))}` : ""}` : null;

/* ---------------- a property and its adverts (the first screen) ---------------- */
function ObjectBlock({ slug, property, name, rows, counts, funnel = null, card }: { slug: string; property: DeskProperty | null; name: string; rows: Row[]; counts: AdsCounts | null; funnel?: AdsFunnel | null; card: CardProps }) {
  const { a, fmt, ctx, manage, demo } = card;
  const lang = useDeskLang();
  const [linking, setLinking] = useState(false);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const own = rows.filter((row) => row.advert.mapping?.object === slug).sort(SORT.relevance);
  const current = own.filter((row) => !row.archived);
  const archived = own.filter((row) => row.archived);
  const active = own.filter((row) => row.activity === "active").length;
  const candidates = rows.filter((row) => row.ours && !row.advert.mapping).sort((x, y) => Number(y.kind === "realty") - Number(x.kind === "realty") || SORT.relevance(x, y));
  const link = async (event: FormEvent) => {
    event.preventDefault();
    const row = candidates.find((item) => item.advert.id === pick);
    if (!row) return;
    setBusy(true);
    await card.act(row.advert, "mapping", { object: slug, name, path: `/projects/${slug}/` });
    setBusy(false);
    if (!deskStore.get().error) { setLinking(false); setPick(""); }
  };
  const enquiries = enquiryText(counts, a, fmt, ctx);
  return (
    <section className="cd-panelbox cd-adobj" aria-label={name}>
      <header className="cd-adobj__head">
        <span className="cd-adobj__photo" aria-hidden="true">{property?.image ? <img src={property.image} alt="" loading="lazy" decoding="async" /> : <Icon name="building" size={26} />}</span>
        <div className="cd-adobj__titles">
          <h2 className="cd-adobj__name">{name}</h2>
          {property ? <p className="cd-adobj__meta">{[property.place[lang], property.status[lang]].filter(Boolean).join(" · ")}</p> : null}
          <TermsLine terms={property?.terms} className="cd-adobj__meta" />
          <p className="cd-adobj__stats">
            <span className={active ? "is-on" : undefined}>{a.objects.active(active)}</span>
            <span>{a.objects.adverts(own.length)}</span>
            <span>{a.objects.enquiries}: {enquiries ?? "—"}</span>
          </p>
          {funnel ? <p className="cd-adobj__funnel">{KPI_COPY[lang].objectFunnel(fmt.number(funnel.qualified), fmt.number(funnel.negotiations), fmt.number(funnel.won), fmt.number(funnel.lost))}</p> : null}
        </div>
        {property ? <AreaLadder property={property} lang={lang} /> : null}
        {manage && !linking ? <div className="cd-actions cd-actions--row cd-adobj__link">
          {card.createFor ? <button type="button" className="cd-btn is-primary is-sm" onClick={() => card.createFor?.(slug)}><Icon name="plus" size={15} /><span>{SYNC_COPY[lang].create}</span></button> : null}
          <button type="button" className="cd-btn is-secondary is-sm" disabled={demo} onClick={() => setLinking(true)}><Icon name="building" size={15} /><span>{a.objects.link}</span></button>
        </div> : null}
      </header>
      {linking ? (
        <form className="cd-form cd-adobj__form" onSubmit={(event) => void link(event)}>
          <p className="cd-ad__form-title">{a.objects.linkTitle}</p>
          {candidates.length ? (
            <div className="cd-actions cd-actions--row">
              <label className="cd-field cd-adobj__pick"><span className="cd-visually-hidden">{a.objects.pick}</span>
                <select className="cd-select" value={pick} onChange={(event) => setPick(event.target.value)} required>
                  <option value="">{a.objects.pick}</option>
                  {candidates.map((row) => <option key={row.advert.id} value={row.advert.id}>{`${a.number(row.advert.id)} · ${row.advert.title ?? a.untitled}`}</option>)}
                </select>
              </label>
              <button type="submit" className="cd-btn is-primary is-sm" disabled={busy || !pick}>{a.objects.linkSave}</button>
              <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setLinking(false)}>{a.form.cancel}</button>
            </div>
          ) : (
            <><p className="cd-muted">{a.objects.noCandidates}</p><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setLinking(false)}>{a.form.cancel}</button></>
          )}
        </form>
      ) : null}
      {current.length ? <ul className="cd-adlist">{current.map((row) => <AdvertCard key={row.advert.key} row={row} {...card} />)}</ul> : (
        <div className="cd-adobj__empty"><p>{a.objects.none}</p><p className="cd-muted">{a.objects.create}</p></div>
      )}
      {archived.length ? (
        <details className="cd-disclosure cd-adobj__archived">
          <summary>{a.objects.archived(archived.length)}</summary>
          <ul className="cd-adlist">{archived.map((row) => <AdvertCard key={row.advert.key} row={row} {...card} />)}</ul>
        </details>
      ) : null}
    </section>
  );
}

/* ---------------- one advert: a compact card ---------------- */
function AdvertCard({ row, selectable = false, checked = false, onSelect, ...card }: CardProps & { row: Row; selectable?: boolean; checked?: boolean; onSelect?: (id: string, on: boolean) => void }) {
  const { a, fmt, ctx, manage, objectName } = card;
  const deskLang = useDeskLang();
  const sync = syncOf(row.advert, card.properties.find((property) => property.slug === row.advert.mapping?.object) ?? null, fmt.intl);
  const [open, setOpen] = useState(false);
  const advert = row.advert;
  const receiving = advert.receiving ?? advert.intake;
  const enquiries = enquiryText(advert.enquiries, a, fmt, ctx);
  const facts = [
    advert.mapping ? a.mappedTo(objectName(advert.mapping.object)) : null,
    row.kind ? a.kind[row.kind] : a.kind.unknown,
    advert.area ? areaOf(fmt, advert.area) : null,
    advert.price ? moneyOf(fmt, advert.price) : null,
  ].filter(Boolean) as string[];
  const [ownTone, ownIcon] = OWNERSHIP_TONE[advert.ownership];
  return (
    <li className={`cd-adc${row.archived ? " is-archived" : ""}${checked ? " is-selected" : ""}`}>
      <div className={`cd-adc__main${selectable ? " is-selectable" : ""}`}>
        {selectable ? <label className="cd-adcheck cd-adc__check"><input type="checkbox" checked={checked} onChange={(event) => onSelect?.(advert.id, event.target.checked)} /><span className="cd-visually-hidden">{a.bulk.select(advert.title ?? advert.id)}</span></label> : null}
        <Thumb src={advert.image} />
        <div className="cd-adc__body">
          <p className="cd-adc__title"><b>{advert.title ?? a.untitled}</b></p>
          <p className="cd-adc__facts"><span className="cd-mono">{a.number(advert.id)}</span>{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
          <div className="cd-adc__chips">
            <ActivityChip row={row} a={a} fmt={fmt} />
            {advert.ownership !== "ours" ? <Chip tone={ownTone} icon={ownIcon} label={a.ownership[advert.ownership]} /> : null}
            {advert.mapping ? <span className={`cd-ad__intake${receiving ? " is-on" : advert.intake ? " is-wait" : ""}`}>{receiving ? a.intakeOn : advert.intake ? a.waiting : a.intakeOff}</span> : null}
            {advert.inAccount === false ? <Chip tone="attention" icon="alert" label={a.notInAccount} /> : null}
          </div>
          <p className="cd-adc__metrics">
            <span>{a.platform(advert.state ? a.state[advert.state] ?? advert.state : a.state.unknown)}{row.reason && row.activity !== "active" ? ` · ${a.reason[row.reason] ?? row.reason}` : ""}</span>
            <span>{a.views(advert.views === null ? "—" : fmt.number(advert.views))}</span>
            {dayOf(fmt, row.postedAt) ? <span>{a.posted(dayOf(fmt, row.postedAt) as string)}</span> : null}
            <span>{a.enquiries}: {enquiries ?? `— (${a.notCollected})`}</span>
          </p>
          {sync ? <p className="cd-adc__sync"><Chip tone={sync.state === "match" ? "success" : "attention"} icon={sync.state === "match" ? "checkCircle" : "alert"} label={SYNC_COPY[deskLang].title + " · " + SYNC_COPY[deskLang][sync.state]} /></p> : null}
        </div>
        <div className="cd-adc__aside">
          <a className="cd-link" href={advert.url} target="_blank" rel="noopener noreferrer">{a.open}<Icon name="external" size={13} /></a>
          {manage ? <button type="button" className="cd-btn is-tertiary is-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? a.act.hide : a.act.manage}<Icon name="chevronDown" size={14} /></button> : null}
        </div>
      </div>
      {manage && open ? <Manage row={row} {...card} /> : null}
    </li>
  );
}

/* ---------------- many adverts: a table ---------------- */
function AdvertTable({ rows, selectable, selected, onSelect, ...card }: CardProps & { rows: Row[]; selectable: boolean; selected: Set<string>; onSelect: (id: string, on: boolean) => void }) {
  const { a, fmt, manage, objectName } = card;
  const [open, setOpen] = useState<string | null>(null);
  const cols = 12 + (selectable ? 1 : 0) + (manage ? 1 : 0);
  return (
    <div className="cd-scroll cd-adtable-wrap">
      <table className="cd-table cd-adtable">
        <thead>
          <tr>
            {selectable ? <th scope="col"><span className="cd-visually-hidden">{a.col.select}</span></th> : null}
            <th scope="col"><span className="cd-visually-hidden">{a.col.photo}</span></th>
            <th scope="col">{a.col.advert}</th><th scope="col">{a.col.object}</th><th scope="col">{a.col.category}</th>
            <th scope="col" className="is-num">{a.col.price}</th><th scope="col" className="is-num">{a.col.area}</th>
            <th scope="col">{a.col.platform}</th><th scope="col">{a.col.activity}</th><th scope="col">{a.col.ends}</th>
            <th scope="col" className="is-num">{a.col.views}</th><th scope="col" className="is-num" title={a.countsHint}>{a.col.enquiries}</th><th scope="col">{a.col.ownership}</th>
            {manage ? <th scope="col"><span className="cd-visually-hidden">{a.act.manage}</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.flatMap((row) => {
            const advert = row.advert;
            const [ownTone, ownIcon] = OWNERSHIP_TONE[advert.ownership];
            const line = (
              <tr key={advert.key} className={row.archived ? "is-archived" : undefined}>
                {selectable ? <td><label className="cd-adcheck"><input type="checkbox" checked={selected.has(advert.id)} onChange={(event) => onSelect(advert.id, event.target.checked)} /><span className="cd-visually-hidden">{a.bulk.select(advert.title ?? advert.id)}</span></label></td> : null}
                <td><Thumb src={advert.image} size="sm" /></td>
                <th scope="row" className="cd-adtable__title"><a className="cd-link" href={advert.url} target="_blank" rel="noopener noreferrer">{advert.title ?? a.untitled}</a><span className="cd-mono">{a.number(advert.id)}</span></th>
                <td>{advert.mapping ? objectName(advert.mapping.object) : "—"}</td>
                <td>{row.kind ? a.kind[row.kind] : "—"}</td>
                <td className="is-num">{advert.price ? moneyOf(fmt, advert.price) : "—"}</td>
                <td className="is-num">{advert.area ? areaOf(fmt, advert.area) : "—"}</td>
                <td>{advert.state ? a.state[advert.state] ?? advert.state : "—"}</td>
                <td><ActivityChip row={row} a={a} fmt={fmt} /></td>
                <td className="cd-mono">{dayOf(fmt, row.expireAt) ?? "—"}</td>
                <td className="is-num">{advert.views === null ? "—" : fmt.number(advert.views)}</td>
                <td className="is-num">{advert.enquiries ? a.countsShort(fmt.number(advert.enquiries.dialogues), fmt.number(advert.enquiries.clients), fmt.number(advert.enquiries.viewings)) : "—"}</td>
                <td><Chip tone={ownTone} icon={ownIcon} label={a.ownership[advert.ownership]} /></td>
                {manage ? <td><button type="button" className="cd-btn is-tertiary is-sm" aria-expanded={open === advert.key} onClick={() => setOpen(open === advert.key ? null : advert.key)}>{open === advert.key ? a.act.hide : a.act.manage}</button></td> : null}
              </tr>
            );
            return open === advert.key && manage ? [line, <tr key={`${advert.key}-manage`} className="cd-adtable__manage"><td colSpan={cols}><Manage row={row} {...card} /></td></tr>] : [line];
          })}
        </tbody>
      </table>
    </div>
  );
}

/** the area ladder (OWNER «999.md NEW ACCOUNT ACTIVATION», 09.12.2026 §4): the property, the premises with its levels, the area the rent is
 *  charged on and the site's preliminary monthly rent are four different figures — each with its own label, never one «area» */
const AREA_COPY = {
  ru: { total: "Объект", premises: "Помещение", offer: "Предлагается", charged: "В расчёте аренды", rent: "Аренда", unit: "м²", out: (what: string) => `не входит: ${what}`, rentNote: "в месяц, без НДС · предварительный расчёт сайта" },
  ro: { total: "Proprietatea", premises: "Spațiul", offer: "Se oferă", charged: "În calculul chiriei", rent: "Chiria", unit: "m²", out: (what: string) => `nu intră: ${what}`, rentNote: "pe lună, fără TVA · calcul preliminar de pe site" },
  en: { total: "Property", premises: "Premises", offer: "On offer", charged: "Charged area", rent: "Rent", unit: "m²", out: (what: string) => `not included: ${what}`, rentNote: "per month, excl. VAT · the site's preliminary calculation" },
} as const;

function AreaLadder({ property, lang }: { property: DeskProperty; lang: "ru" | "ro" | "en" }) {
  const c = AREA_COPY[lang];
  const figure = (value: number) => { const [whole, cents] = value.toFixed(2).split("."); return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : "\u00a0")}${lang === "en" ? "." : ","}${cents}`; };
  const m2 = (value: number) => `${figure(value)}\u00a0${c.unit}`;
  const lower = (text: string) => (lang === "en" ? text.toLowerCase() : text.toLocaleLowerCase(lang));
  const items: { key: string; label: string; value: string; note?: string }[] = [];
  if (property.size[lang]) items.push({ key: "total", label: c.total, value: property.size[lang] });
  const offered = property.spaces.filter((space) => space.area?.[lang]);
  if (offered.length > 1) items.push({ key: "offer", label: c.offer, value: offered.map((space) => space.area?.[lang]).join(", ") });
  else if (offered.length === 1) {
    const space = offered[0];
    const levels = space.levels ?? [];
    items.push({ key: "premises", label: c.premises, value: space.area?.[lang] ?? "", note: levels.length ? levels.map((level) => `${level.label[lang]} ${figure(level.area)}`).join(" · ") : undefined });
    if (typeof space.chargedArea === "number") {
      const inRent = levels.filter((level) => level.charged), outside = levels.filter((level) => !level.charged);
      const note = [inRent.length > 1 ? inRent.map((level) => figure(level.area)).join(" + ") : null, outside.length ? c.out(outside.map((level) => lower(level.label[lang])).join(", ")) : null].filter(Boolean).join(" · ");
      items.push({ key: "charged", label: c.charged, value: m2(space.chargedArea), note: note || undefined });
    }
    if (typeof space.monthly === "number") items.push({ key: "rent", label: c.rent, value: lang === "ro" ? `${figure(space.monthly)}\u00a0€` : `€${figure(space.monthly)}`, note: c.rentNote });
  }
  if (!items.length) return null;
  return (
    <dl className="cd-adobj__areas">
      {items.map((item) => (
        <div key={item.key} className={`cd-adobj__area is-${item.key}`}>
          <dt>{item.label}</dt>
          <dd><strong>{item.value}</strong>{item.note ? <span>{item.note}</span> : null}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------------- ready to publish: an advert that waits for payment or has expired ---------------- */
const READY_COPY = {
  ru: {
    title: "Готовность к публикации", lead: "Объявление ждёт оплаты и не видно на 999.md.", leadExpired: "Срок объявления истёк — оно не видно на 999.md.",
    ours: "Подтверждено как наше", notOurs: "Не подтверждено как наше", mapped: (name: string) => `Привязано к объекту: ${name}`, unmapped: "Не привязано к объекту — обращения не попадут в карточку объекта",
    intakeOn: "Приём обращений включён", intakeSeen: (n: string) => `Приём обращений включён · получено обращений: ${n}`, intakeNote: "Приём обращений включён; доставку подтвердит первое реальное обращение", intakeOff: "Приём обращений выключен", syncMatch: "Цена и площадь совпадают с сайтом", syncDiffers: "Цена или площадь отличаются от сайта",
    syncLeased: "Объект сдан — публиковать не нужно", syncNone: "Сравнение с сайтом недоступно", balance: (value: string) => `Баланс 999.md: ${value} — достаточность для публикации 999.md не сообщает`, balanceNone: "Баланс 999.md недоступен",
    cost: "Стоимость публикации 999.md показывает только на странице оплаты — заранее сервис её не сообщает.",
    paidOff: "Платные операции в Desk выключены. Публикацию оплачивает владелец аккаунта на 999.md — только по решению OWNER.",
    paidOn: "Опубликовать можно в редакторе объявления — после подтверждения стоимости OWNER.",
  },
  ro: {
    title: "Pregătire pentru publicare", lead: "Anunțul așteaptă plata și nu este vizibil pe 999.md.", leadExpired: "Termenul anunțului a expirat — nu este vizibil pe 999.md.",
    ours: "Confirmat ca anunț propriu", notOurs: "Neconfirmat ca anunț propriu", mapped: (name: string) => `Legat de proprietate: ${name}`, unmapped: "Nelegat de o proprietate — solicitările nu ajung în fișa proprietății",
    intakeOn: "Primirea solicitărilor este activă", intakeSeen: (n: string) => `Primirea solicitărilor este activă · solicitări primite: ${n}`, intakeNote: "Primirea solicitărilor este activă; livrarea o confirmă prima solicitare reală", intakeOff: "Primirea solicitărilor este oprită", syncMatch: "Prețul și suprafața coincid cu site-ul", syncDiffers: "Prețul sau suprafața diferă de site",
    syncLeased: "Proprietatea este închiriată — publicarea nu este necesară", syncNone: "Comparația cu site-ul nu este disponibilă", balance: (value: string) => `Sold 999.md: ${value} — 999.md nu comunică dacă ajunge pentru publicare`, balanceNone: "Soldul 999.md nu este disponibil",
    cost: "Costul publicării îl arată 999.md doar pe pagina de plată — serviciul nu îl comunică în prealabil.",
    paidOff: "Operațiunile plătite sunt oprite în Desk. Publicarea o plătește titularul contului pe 999.md — doar prin decizia OWNER.",
    paidOn: "Publicarea se poate face din editorul anunțului — după confirmarea costului de către OWNER.",
  },
  en: {
    title: "Ready to publish", lead: "The advert is awaiting payment and is not visible on 999.md.", leadExpired: "The advert has expired and is not visible on 999.md.",
    ours: "Confirmed as ours", notOurs: "Not confirmed as ours", mapped: (name: string) => `Linked to property: ${name}`, unmapped: "Not linked to a property — enquiries will not reach the property card",
    intakeOn: "Enquiry intake is on", intakeSeen: (n: string) => `Enquiry intake is on · enquiries received: ${n}`, intakeNote: "Enquiry intake is on; the first real enquiry confirms delivery", intakeOff: "Enquiry intake is off", syncMatch: "Price and area match the website", syncDiffers: "Price or area differ from the website",
    syncLeased: "The property is let — no need to publish", syncNone: "No website comparison available", balance: (value: string) => `999.md balance: ${value} — 999.md does not say whether it covers a publication`, balanceNone: "999.md balance unavailable",
    cost: "999.md shows the publication cost only on its payment page — the service does not report it in advance.",
    paidOff: "Paid operations are off in the Desk. The account owner pays for publication on 999.md — only on the OWNER's decision.",
    paidOn: "Publish from the advert editor — after the OWNER confirms the cost.",
  },
} as const;

function PublishReadiness({ advert, sync, channel, paid, fmt, objectName }: { advert: AdsAdvert; sync: Sync | null; channel: AdsChannel | null; paid: boolean; fmt: Fmt; objectName: (slug: string) => string }) {
  const r = READY_COPY[useDeskLang()];
  const ok = (good: boolean | null, label: string) => ({ good, label });
  const balance = channel?.balance === null || channel?.balance === undefined ? null : `${new Intl.NumberFormat(fmt.intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(channel.balance)} ${channel.currency}`;
  const items = [
    ok(advert.ownership === "ours", advert.ownership === "ours" ? r.ours : r.notOurs),
    ok(Boolean(advert.mapping), advert.mapping ? r.mapped(objectName(advert.mapping.object)) : r.unmapped),
    advert.mapping ? (!advert.intake ? ok(false, r.intakeOff) : advert.enquiries && advert.enquiries.dialogues > 0 ? ok(true, r.intakeSeen(fmt.number(advert.enquiries.dialogues))) : ok(null, r.intakeNote)) : null,
    ok(sync?.state === "match", !sync ? r.syncNone : sync.state === "match" ? r.syncMatch : sync.state === "leased" ? r.syncLeased : r.syncDiffers),
    ok(balance !== null ? null : false, balance ? r.balance(balance) : r.balanceNone),
  ].filter(Boolean) as { good: boolean | null; label: string }[];
  return (
    <section className="cd-adready" aria-label={r.title}>
      <p className="cd-adready__title">{r.title}</p>
      <p className="cd-muted cd-adready__lead">{advert.state === "expired" ? r.leadExpired : r.lead}</p>
      <ul className="cd-adready__list">{items.map((item) => <li key={item.label} className={item.good === null ? "is-info" : item.good ? "is-ok" : "is-open"}><Icon name={item.good === null ? "dot" : item.good ? "checkCircle" : "alert"} size={15} /><span>{item.label}</span></li>)}</ul>
      <p className="cd-muted cd-adready__note">{r.cost} {paid ? r.paidOn : r.paidOff}</p>
    </section>
  );
}

/* ---------------- a compact menu of the secondary actions ---------------- */
const MENU_COPY = { ru: "Ещё", ro: "Mai mult", en: "More" } as const;
type MenuItem = { key: string; label: string; onSelect: () => void; danger?: boolean };
function MoreMenu({ items, disabled = false }: { items: MenuItem[]; disabled?: boolean }) {
  const label = MENU_COPY[useDeskLang()];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>(".cd-more__trigger")?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    root.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  if (!items.length) return null;
  const move = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const list = [...(root.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? list.length - 1 : (at + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
    list[next]?.focus();
    event.preventDefault();
  };
  return (
    <div className="cd-more" ref={root}>
      <button type="button" className="cd-btn is-tertiary is-sm cd-more__trigger" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} disabled={disabled} onClick={(event) => { if (!open) { const at = event.currentTarget.getBoundingClientRect(); const box = (event.currentTarget.closest(".cd-scroll") ?? document.documentElement).getBoundingClientRect(); const below = Math.min(box.bottom, window.innerHeight) - at.bottom; setUp(below < items.length * 38 + 16 && at.top - Math.max(box.top, 0) > below); } setOpen(!open); }}><Icon name="more" size={15} /><span>{label}</span></button>
      {open ? <div className={`cd-more__menu${up ? " is-up" : ""}`} role="menu" id={id} aria-label={label} onKeyDown={move}>
        {items.map((item) => <button key={item.key} type="button" role="menuitem" className={`cd-more__item${item.danger ? " is-danger" : ""}`} onClick={() => { setOpen(false); item.onSelect(); }}>{item.label}</button>)}
      </div> : null}
    </div>
  );
}

/* ---------------- the administrator's actions on one advert ---------------- */
function Manage({ row, ...card }: CardProps & { row: Row }) {
  const { a, fmt, ctx, demo, properties, act, classify, channel = null, paid = false } = card;
  const deskLang = useDeskLang();
  const advert = row.advert;
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [platform, setPlatform] = useState(false);
  const [proposal, setProposal] = useState<Sync["proposal"] | null>(null);
  const y = SYNC_COPY[deskLang];
  const sync = syncOf(advert, properties.find((property) => property.slug === advert.mapping?.object) ?? null, fmt.intl);
  const run = async (action: "ownership" | "mapping" | "intake", body: Record<string, unknown>, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    setBusy(true);
    await act(advert, action, body);
    setBusy(false);
    if (!deskStore.get().error) setEditing(false);
  };
  const relevance = async (value: "current" | "archive" | "unset") => { setBusy(true); await classify([advert.id], { relevance: value }); setBusy(false); };
  const disabled = busy || demo;
  const ours = row.ours;
  const notes = [
    advert.ownership === "config" ? a.configLead : null,
    advert.ownershipBy && advert.ownershipAt ? a.ownershipBy(fmt.staffName(ctx.state, advert.ownershipBy), fmt.stamp(ctx.state, advert.ownershipAt)) : null,
    advert.relevance ? a.relevance[advert.relevance] : null,
    advert.kindSource === "manual" ? a.kindManual : null,
    advert.classBy && advert.classAt ? a.classBy(fmt.staffName(ctx.state, advert.classBy), fmt.stamp(ctx.state, advert.classAt)) : null,
    ...(advert.blocked ?? []).map((why) => a.blocked(why)),
    advert.mapping ? [a.mappedTo(card.objectName(advert.mapping.object)), advert.mapping.unit ? a.unit(advert.mapping.unit) : null].filter(Boolean).join(" · ") : null,
  ].filter(Boolean) as string[];
  return (
    <div className="cd-admanage">
      {notes.length ? <ul className="cd-admanage__notes">{notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}
      {(advert.state === "need_pay" || advert.state === "expired") && advert.ownership !== "not_ours" ? <PublishReadiness advert={advert} sync={sync} channel={channel} paid={paid} fmt={fmt} objectName={card.objectName} /> : null}
      {sync && sync.rows.length ? (
        <div className="cd-adsync">
          <p className="cd-adsync__title">{y.title}</p>
          <table className="cd-table cd-adsync__table"><thead><tr><th scope="col"><span className="cd-visually-hidden">{y.title}</span></th><th scope="col">{y.site}</th><th scope="col">{y.advert}</th></tr></thead>
            <tbody>{sync.rows.map((r) => <tr key={r.key} className={r.same ? undefined : "is-diff"}><th scope="row">{y[r.key]}</th><td>{r.site}</td><td>{r.advert}</td></tr>)}</tbody></table>
          {sync.state === "differs" && advert.ownership === "ours" && advert.inAccount !== false ? <button type="button" className="cd-btn is-primary is-sm" disabled={disabled} onClick={() => { setProposal(sync.proposal); setPlatform(true); }}><Icon name="arrowRight" size={15} /><span>{y.update}</span></button> : null}
        </div>
      ) : null}
      {sync?.state === "leased" ? <p className="cd-band cd-band--quiet" role="note"><Icon name="alert" size={16} /><span>{y.leased}. {y.leasedHint}</span></p> : null}
      {editing ? <MappingForm advert={advert} a={a} properties={properties} busy={disabled} onCancel={() => setEditing(false)} onSave={(body) => void run("mapping", body)} /> : (
        <div className="cd-actions cd-actions--row cd-ad__actions">
          {advert.ownership === "unconfirmed" || advert.ownership === "config" ? <button type="button" className="cd-btn is-primary is-sm" disabled={disabled} onClick={() => void run("ownership", { verdict: "ours" })}><Icon name="shield" size={15} /><span>{a.act.confirm}</span></button> : null}
          {ours && advert.ownership === "ours" && advert.inAccount !== false ? <button type="button" className="cd-btn is-primary is-sm" disabled={busy} onClick={() => setPlatform(true)}><Icon name="settings" size={15} /><span>{EDITOR_COPY[deskLang].open}</span></button> : null}
          {ours && advert.mapping ? <button type="button" className="cd-btn is-secondary is-sm" disabled={disabled} onClick={() => void run("intake", { on: !advert.intake })}>{advert.intake ? a.act.intakeOff : a.act.intakeOn}</button> : null}
          {ours && !advert.mapping ? <button type="button" className={`cd-btn is-sm ${advert.ownership === "ours" ? "is-primary" : "is-secondary"}`} disabled={disabled} onClick={() => setEditing(true)}><Icon name="building" size={15} /><span>{a.act.map}</span></button> : null}
          {advert.ownership === "not_ours" ? <button type="button" className="cd-btn is-secondary is-sm" disabled={disabled} onClick={() => void run("ownership", { verdict: "ours" })}><Icon name="shield" size={15} /><span>{a.act.confirm}</span></button> : null}
          <MoreMenu disabled={disabled} items={([
            advert.ownership === "unconfirmed" ? { key: "not-ours", label: a.act.notOurs, onSelect: () => void run("ownership", { verdict: "not_ours" }) } : null,
            ours && advert.mapping ? { key: "remap", label: a.act.remap, onSelect: () => setEditing(true) } : null,
            ours && advert.mapping ? { key: "unmap", label: a.act.unmap, onSelect: () => void run("mapping", { remove: true }, a.unmapAsk), danger: true } : null,
            ours && !advert.mapping && advert.ownership === "ours" ? { key: "unset", label: a.act.unset, onSelect: () => void run("ownership", { verdict: "unset" }) } : null,
            ours ? { key: "not-ours-ask", label: a.act.notOurs, onSelect: () => void run("ownership", { verdict: "not_ours" }, a.notOursAsk), danger: true } : null,
            advert.ownership === "not_ours" ? { key: "unmark", label: a.act.unmark, onSelect: () => void run("ownership", { verdict: "unset" }) } : null,
            advert.relevance === "archive" || advert.relevance === "current"
              ? { key: "relevance-unset", label: a.act.unsetRelevance, onSelect: () => void relevance("unset") }
              : row.archived
                ? { key: "relevance-current", label: a.act.current, onSelect: () => void relevance("current") }
                : { key: "relevance-archive", label: a.act.archive, onSelect: () => void relevance("archive") },
          ] as (MenuItem | null)[]).filter((item): item is MenuItem => item !== null)} />
        </div>
      )}
      {platform ? <AdvertEditor advert={advert} fmt={fmt} ctx={ctx} reload={card.reload} proposal={proposal} terms={properties.find((property) => property.slug === advert.mapping?.object)?.terms ?? null} onClose={() => { setPlatform(false); setProposal(null); }} /> : null}
    </div>
  );
}

/* ---------------- the advert ↔ property link ---------------- */
function DraftWorkspace({ drafts, templates, paidOperations, activeId, setActiveId, fmt, ctx, reload, object, properties, objectName, onClose }: {
  drafts: AdsDraft[]; templates: AdsAdvert[]; paidOperations: boolean; activeId: string | null; setActiveId: (id: string | null) => void;
  fmt: Fmt; ctx: Ctx; reload: (refresh?: boolean) => Promise<void>; object: string | null; properties: DeskProperty[]; objectName: (slug: string) => string; onClose: () => void;
}) {
  const lang = useDeskLang();
  const x = DRAFT_COPY[lang];
  const e = EDITOR_COPY[lang];
  const y = SYNC_COPY[lang];
  // a draft for a property starts from an advert of that property when there is one
  const [templateId, setTemplateId] = useState((object ? templates.find((advert) => advert.mapping?.object === object)?.id : undefined) ?? templates[0]?.id ?? "");
  const [area, setArea] = useState("");
  const [current, setCurrent] = useState<AdsDraft | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [titleRo, setTitleRo] = useState("");
  const [titleRu, setTitleRu] = useState("");
  const [descriptionRo, setDescriptionRo] = useState("");
  const [descriptionRu, setDescriptionRu] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("eur");
  const [images, setImages] = useState<AdsEditorImage[]>([]);
  const draftName = useCallback((draft: AdsDraft) => (lang === "ru" ? draft.title.ru : draft.title.ro) || draft.title.ro || draft.title.ru || x.title, [lang, x.title]);
  const fill = useCallback((draft: AdsDraft) => {
    setCurrent(draft); setTitleRo(draft.title.ro); setTitleRu(draft.title.ru); setDescriptionRo(draft.description.ro); setDescriptionRu(draft.description.ru);
    setPrice(draft.price ? String(draft.price.value) : ""); setUnit(draft.price?.unit && ["eur", "usd", "mdl"].includes(draft.price.unit) ? draft.price.unit : "eur"); setImages(draft.images);
    setArea(draft.area ? String(draft.area.value) : "");
  }, []);
  const target = current ? current.object ?? null : object;
  const targetProperty = target ? properties.find((property) => property.slug === target) ?? null : null;
  const targetSpace = spaceFor(targetProperty, current?.unit ?? null);
  const siteArea = targetSpace ? targetSpace.chargedArea ?? targetSpace.areaValue ?? null : null;
  const siteFigures = () => {
    if (!targetSpace) return;
    if (typeof targetSpace.monthly === "number") { setPrice(String(Math.round(targetSpace.monthly))); setUnit("eur"); }
    if (typeof siteArea === "number" && current?.area?.unit === "m²") setArea(String(siteArea));
    setNotice(y.proposal);
  };
  const read = useCallback((id: string, clearProblem = true) => {
    setLoading(true); if (clearProblem) setProblem("");
    void readAdsDraft(id).then((result) => { if ("data" in result) fill(result.data.draft); else setProblem(result.error); setLoading(false); });
  }, [fill]);
  const create = () => {
    if (!templateId) return;
    setBusy(true); setProblem("");
    const space = spaceFor(object ? properties.find((property) => property.slug === object) ?? null : null, null);
    void createAdsDraft(templateId, { object, unit: space?.id ?? null }, (draft) => { fill(draft); setActiveId(draft.id); setBusy(false); void reload(); }, (code) => { setProblem(code); setBusy(false); });
  };
  const move = (index: number, direction: -1 | 1) => setImages((list) => {
    const target = index + direction; if (target < 0 || target >= list.length) return list;
    const next = [...list]; [next[index], next[target]] = [next[target], next[index]]; return next;
  });
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!current || current.status !== "draft") return;
    const value = Number(price.replace(",", "."));
    if (titleRo.trim().length < 3 || titleRu.trim().length < 3 || descriptionRo.trim().length < 10 || descriptionRu.trim().length < 10 || !Number.isInteger(value) || value <= 0) { setProblem(e.invalid); return; }
    const body: Record<string, unknown> = { titleRo: titleRo.trim(), titleRu: titleRu.trim(), descriptionRo: descriptionRo.trim(), descriptionRu: descriptionRu.trim(), price: { value, unit }, images: images.map((image) => image.id) };
    if (current.area?.unit === "m²" && area.trim()) {
      const areaNumber = Number(area.replace(",", "."));
      if (!Number.isFinite(areaNumber) || areaNumber <= 0) { setProblem(e.invalid); return; }
      if (areaNumber !== current.area.value) body.area = areaNumber;
    }
    setBusy(true); setProblem(""); setNotice("");
    void updateAdsDraft(current.id, body, (draft) => { fill(draft); setBusy(false); setNotice(x.saved); void reload(); }, (code) => { setProblem(code); setBusy(false); });
  };
  const upload = (file: File | undefined) => {
    if (!file || !current) return;
    setUploading(true); setProblem("");
    void uploadAdsDraftImage(current.id, file, (draft) => { fill(draft); setUploading(false); void reload(); }, (code) => { setProblem(code); setUploading(false); });
  };
  const remove = () => {
    if (!current || !window.confirm(x.removeAsk)) return;
    setBusy(true);
    void deleteAdsDraft(current.id, () => { setBusy(false); setActiveId(null); setCurrent(null); void reload(); }, (code) => { setProblem(code); setBusy(false); });
  };
  const publish = () => {
    if (!current || !paidOperations || !window.confirm(x.publishAsk)) return;
    setBusy(true); setProblem("");
    void publishAdsDraft(current.id, () => { setBusy(false); read(current.id); void reload(true); }, (code) => { setProblem(code); setBusy(false); read(current.id, false); });
  };
  return (
    <Drawer size={activeId ? "lg" : undefined} title={activeId && current ? draftName(current) : x.title} kicker={x.kicker} onClose={onClose}>
      {!activeId ? <div className="cd-addrafts">
        <p className="cd-addrafts__lead">{x.lead}</p>
        {object ? <p className="cd-band cd-band--quiet" role="note"><Icon name="building" size={16} /><span>{y.forObject(objectName(object))}. {y.templateNote}</span></p> : null}
        <div className="cd-addrafts__create"><label className="cd-field"><span className="cd-field__label">{x.choose}</span><select className="cd-select" value={templateId} onChange={(event) => setTemplateId(event.target.value)}><option value="">{x.chooseHint}</option>{templates.map((advert) => <option key={advert.id} value={advert.id}>{advert.title ?? `999.md · ${advert.id}`} · № {advert.id}</option>)}</select></label><button type="button" className="cd-btn is-primary" disabled={!templateId || busy} onClick={create}><Icon name="plus" size={16} /><span>{busy ? x.creating : x.create}</span></button></div>
        {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={16} /><span>{problem}</span></p> : null}
        {drafts.length ? <ul className="cd-addrafts__list">{drafts.map((draft) => <li key={draft.id}><button type="button" className="cd-addrafts__card" onClick={() => { fill(draft); setActiveId(draft.id); }}><span className="cd-addrafts__thumb">{draft.images[0]?.url ? <img src={draft.images[0].url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : <Icon name="classified" size={22} />}</span><span className="cd-addrafts__body"><b>{draftName(draft)}</b><small>{x.basedOn(draft.templateId)} · {fmt.stamp(ctx.state, draft.updatedAt)}</small></span><Chip tone={draft.status === "unknown" ? "attention" : draft.status === "published" ? "success" : "neutral"} icon={draft.status === "unknown" ? "alert" : draft.status === "published" ? "checkCircle" : draft.status === "publishing" ? "hourglass" : "classified"} label={x.status[draft.status]} /></button></li>)}</ul> : <Empty text={x.empty} icon="classified" />}
      </div> : loading ? <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{e.loading}</p> : current ? <form className="cd-adeditor" onSubmit={save}>
        {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={17} /><span>{problem}</span></p> : null}{notice ? <p className="cd-band cd-band--success" role="status"><Icon name="checkCircle" size={17} /><span>{notice}</span></p> : null}
        <div className="cd-addrafts__meta"><Chip tone={current.status === "unknown" ? "attention" : current.status === "published" ? "success" : "neutral"} icon={current.status === "unknown" ? "alert" : current.status === "published" ? "checkCircle" : current.status === "publishing" ? "hourglass" : "classified"} label={x.status[current.status]} /><span>{x.basedOn(current.templateId)}</span><span>{current.baseFeatureCount} {x.fields}</span>{current.object ? <span>{y.forObject(objectName(current.object))}</span> : null}</div>
        {targetSpace && current.status === "draft" && (typeof targetSpace.monthly === "number" || typeof siteArea === "number") ? <div className="cd-actions cd-actions--row"><button type="button" className="cd-btn is-secondary is-sm" disabled={busy} onClick={siteFigures}><Icon name="arrowRight" size={15} /><span>{y.fill}</span></button></div> : null}
        <section className="cd-adeditor__section"><h3>{e.content}</h3><div className="cd-adeditor__copy"><label className="cd-field"><span className="cd-field__label">{e.titleRo}</span><input value={titleRo} maxLength={200} disabled={current.status !== "draft"} onChange={(event) => setTitleRo(event.target.value)} /></label><label className="cd-field"><span className="cd-field__label">{e.titleRu}</span><input value={titleRu} maxLength={200} disabled={current.status !== "draft"} onChange={(event) => setTitleRu(event.target.value)} /></label><label className="cd-field"><span className="cd-field__label">{e.descriptionRo}</span><textarea value={descriptionRo} maxLength={10_000} rows={7} disabled={current.status !== "draft"} onChange={(event) => setDescriptionRo(event.target.value)} /></label><label className="cd-field"><span className="cd-field__label">{e.descriptionRu}</span><textarea value={descriptionRu} maxLength={10_000} rows={7} disabled={current.status !== "draft"} onChange={(event) => setDescriptionRu(event.target.value)} /></label></div><TermsDrift terms={targetProperty?.terms} texts={[titleRo, titleRu, descriptionRo, descriptionRu]} /></section>
        <section className="cd-adeditor__section"><h3>{e.price}</h3><div className="cd-adeditor__price"><label className="cd-field"><span className="cd-visually-hidden">{e.price}</span><input type="number" min="1" step="1" inputMode="numeric" value={price} disabled={current.status !== "draft"} onChange={(event) => setPrice(event.target.value)} /></label><label className="cd-field"><span className="cd-visually-hidden">Currency</span><select className="cd-select" value={unit} disabled={current.status !== "draft"} onChange={(event) => setUnit(event.target.value)}><option value="eur">EUR</option><option value="usd">USD</option><option value="mdl">MDL</option></select></label></div><TermsPriceNote terms={targetProperty?.terms} /></section>
        {current.area?.unit === "m²" ? <section className="cd-adeditor__section"><h3>{y.area}</h3><div className="cd-adeditor__price"><label className="cd-field"><span className="cd-field__label">{y.areaLabel}</span><input type="number" min="1" step="0.01" value={area} disabled={current.status !== "draft"} onChange={(event) => setArea(event.target.value)} /></label></div></section> : null}
        <section className="cd-adeditor__section"><div className="cd-adeditor__section-head"><div><h3>{e.photos}</h3><p className="cd-muted">{e.photoHelp}</p></div><label className={`cd-btn is-secondary is-sm${uploading ? " is-disabled" : ""}`}><Icon name="plus" size={15} /><span>{uploading ? e.uploading : e.upload}</span><input className="cd-visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || busy || current.status !== "draft"} onChange={(event) => { upload(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label></div>{images.length ? <ol className="cd-adphotos">{images.map((image, index) => <li key={`${image.id}-${index}`} className="cd-adphotos__item"><div className="cd-adphotos__image">{image.url ? <img src={image.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : <span>{e.noPhoto}</span>}<b>{index + 1}</b></div><div className="cd-adphotos__actions"><button type="button" className="cd-iconbtn" onClick={() => move(index, -1)} disabled={index === 0 || busy || current.status !== "draft"} aria-label={e.earlier}><Icon name="arrowLeft" size={15} /></button><button type="button" className="cd-iconbtn" onClick={() => move(index, 1)} disabled={index === images.length - 1 || busy || current.status !== "draft"} aria-label={e.later}><Icon name="arrowRight" size={15} /></button><button type="button" className="cd-btn is-tertiary is-sm" disabled={busy || current.status !== "draft"} onClick={() => setImages((list) => list.filter((_, own) => own !== index))}>{e.remove}</button></div></li>)}</ol> : <p className="cd-muted">{e.noPhoto}</p>}</section>
        <p className={`cd-band cd-band--quiet${paidOperations ? "" : " cd-adeditor__locked"}`} role="note"><Icon name="lock" size={16} /><span>{paidOperations ? x.ready : x.locked}</span></p>
        <div className="cd-adeditor__footer"><button type="submit" className="cd-btn is-primary" disabled={busy || uploading || current.status !== "draft"}>{busy ? e.saving : x.save}</button><button type="button" className="cd-btn is-secondary" disabled={busy || !paidOperations || current.status !== "draft"} onClick={publish}>{x.publish}</button><button type="button" className="cd-btn is-tertiary" disabled={busy || current.status === "publishing" || current.status === "unknown"} onClick={remove}>{x.removeDraft}</button><button type="button" className="cd-btn is-tertiary" onClick={() => setActiveId(null)}>{x.close}</button></div>
      </form> : <p className="cd-band cd-band--error" role="alert">{problem || e.unavailable}</p>}
    </Drawer>
  );
}

/* ---------------- characteristics (the official GET /features form of the advert's subcategory) ---------------- */
/** the Desk changes a characteristic only when the server says it may: a documented list, tick, number or text — never the address or a multi-value form */
const editableField = (field: AdsField) => !field.reason && field.kind !== "readonly" && field.kind !== "contacts";
const truthy = (value: unknown) => value === true || value === "true" || value === 1 || value === "1";
/** the form's own value of a characteristic: a tick as boolean, everything else as the text the field shows */
function fieldInput(field: AdsField, value: unknown): string | boolean {
  if (field.kind === "check") return truthy(value);
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    const id = (value as Record<string, unknown>).id ?? (value as Record<string, unknown>).value;
    return id === null || id === undefined ? "" : String(id);
  }
  return String(value);
}
/** 999 names its characteristics in Romanian and Russian; the English Desk reads the Romanian name (the advert's own first language) */
const fieldTitle = (field: AdsField, lang: string) => (lang === "ru" ? field.title.ru || field.title.ro : field.title.ro || field.title.ru) || `#${field.id}`;
function fieldValueText(field: AdsField, value: unknown, lang: string, x: { yes: string; no: string; notSet: string; onMap: string }): string {
  if (value === null || value === undefined || value === "") return x.notSet;
  if (field.options?.length) {
    const ids = Array.isArray(value) ? value.map((v) => fieldInput(field, v)) : [fieldInput(field, value)];
    const titles = ids.map((id) => field.options?.find((option) => option.id === id)).filter(Boolean).map((option) => (lang === "ru" ? option!.title.ru : option!.title.ro));
    if (titles.length) return titles.join(", ");
  }
  if (value === true || value === "true") return x.yes;
  if (value === false || value === "false") return x.no;
  if (typeof value === "object") return x.onMap;
  return `${value}${field.unit ? ` ${field.unit === "m2" ? "m²" : field.unit}` : ""}`;
}

/** the working cabinet reads the server; the demonstration cabinet (no endpoint) reads its own DEMO record — never a real advert */
const readEditor = async (id: string): ReturnType<typeof readAdsEditor> => {
  if (serverMode) return readAdsEditor(id);
  const data = demoEditor(id, Date.now());
  return data ? { data } : { error: "unknown", status: 404 };
};
const readVersions = async (id: string): ReturnType<typeof readAdsVersions> => {
  if (serverMode) return readAdsVersions(id);
  const data = demoVersions(id, Date.now());
  return data ? { data } : { error: "unknown", status: 404 };
};

function AdvertEditor({ advert, fmt, ctx, reload, proposal = null, terms = null, onClose }: { advert: AdsAdvert; fmt: Fmt; ctx: Ctx; reload: (refresh?: boolean) => Promise<void>; proposal?: Sync["proposal"] | null; terms?: DeskProperty["terms"]; onClose: () => void }) {
  const lang = useDeskLang();
  const x = EDITOR_COPY[lang];
  const y = SYNC_COPY[lang];
  const pending = useRef(proposal);
  const [area, setArea] = useState("");
  const [proposed, setProposed] = useState(false);
  const [source, setSource] = useState<AdsEditor | null>(null);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [titleRo, setTitleRo] = useState("");
  const [titleRu, setTitleRu] = useState("");
  const [descriptionRo, setDescriptionRo] = useState("");
  const [descriptionRu, setDescriptionRu] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("eur");
  const [images, setImages] = useState<AdsEditorImage[]>([]);
  const [clickPrice, setClickPrice] = useState("1.00");
  const [dailyLimit, setDailyLimit] = useState("10.00");
  const [period, setPeriod] = useState("7");
  // NEXT RELEASE 09.12.2026: characteristics, contacts, preview, versions and visibility
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [contacts, setContacts] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [previewLang, setPreviewLang] = useState<"ro" | "ru">(lang === "ru" ? "ru" : "ro");
  const [versions, setVersions] = useState<AdsVersion[] | null>(null);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionsProblem, setVersionsProblem] = useState("");

  const fill = useCallback((data: AdsEditor) => {
    setSource(data);
    setTitleRo(data.title.ro); setTitleRu(data.title.ru);
    setDescriptionRo(data.description.ro); setDescriptionRu(data.description.ru);
    setPrice(data.price ? String(data.price.value) : ""); setUnit(data.price?.unit && ["eur", "usd", "mdl"].includes(data.price.unit) ? data.price.unit : "eur");
    setArea(data.area ? String(data.area.value) : "");
    setValues(Object.fromEntries((data.fields ?? []).filter(editableField).map((field) => [field.id, fieldInput(field, field.value)])));
    setContacts(data.contacts?.current ?? []);
    const offer = pending.current;
    pending.current = null;
    if (offer) {
      if (typeof offer.price === "number") { setPrice(String(offer.price)); setUnit("eur"); }
      if (typeof offer.area === "number" && data.area?.unit === "m²") setArea(String(offer.area));
      setProposed(true);
    }
    setImages(data.images);
    setClickPrice(((data.promotion.clickPrice ?? 100) / 100).toFixed(2));
    setDailyLimit(((data.promotion.dailyLimit ?? 1000) / 100).toFixed(2));
    setPeriod(String(data.promotion.period ?? 7));
  }, []);
  const load = useCallback(async () => {
    const result = await readEditor(advert.id);
    if ("data" in result) fill(result.data); else setProblem(result.error || "server");
    setLoading(false);
  }, [advert.id, fill]);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const read = (retry: boolean) => void readEditor(advert.id).then((result) => {
      if (!live) return;
      if ("data" in result) { setProblem(""); fill(result.data); setLoading(false); return; }
      // 999.md limits the rate of requests (P0 09.12.2026): one automatic retry after a pause, then the refusal in plain words
      if (result.error === "platform_busy" && retry) { setProblem("retrying"); timer = setTimeout(() => read(false), 6000); return; }
      setProblem(result.error || "server");
      setLoading(false);
    });
    read(true);
    return () => { live = false; if (timer) clearTimeout(timer); };
  }, [advert.id, fill]);

  const move = (index: number, direction: -1 | 1) => setImages((current) => {
    const target = index + direction;
    if (target < 0 || target >= current.length) return current;
    const next = [...current];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });
  const upload = (file: File | undefined) => {
    if (!file) return;
    setUploading(true); setProblem(""); setNotice("");
    void uploadAdsImage(advert.id, file, (image) => { setImages((current) => [...current, image]); setUploading(false); }, (code) => { setProblem(code); setUploading(false); });
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!source) return;
    const body: Record<string, unknown> = {};
    const changed = (value: string, before: string, key: string, min: number) => {
      const clean = value.trim();
      if (clean === before.trim()) return true;
      if (clean.length < min) return false;
      body[key] = clean;
      return true;
    };
    const validText = changed(titleRo, source.title.ro, "titleRo", 3) && changed(titleRu, source.title.ru, "titleRu", 3)
      && changed(descriptionRo, source.description.ro, "descriptionRo", 10) && changed(descriptionRu, source.description.ru, "descriptionRu", 10);
    const priceNumber = Number(price.replace(",", "."));
    const beforePrice = source.price?.value ?? null;
    const beforeUnit = source.price?.unit ?? "eur";
    if ((price.trim() ? priceNumber : null) !== beforePrice || unit !== beforeUnit) {
      if (!Number.isInteger(priceNumber) || priceNumber <= 0) { setProblem(x.invalid); return; }
      body.price = { value: priceNumber, unit };
    }
    if (JSON.stringify(images.map((image) => image.id)) !== JSON.stringify(source.images.map((image) => image.id))) body.images = images.map((image) => image.id);
    if (source.area?.unit === "m²" && area.trim()) {
      const areaNumber = Number(area.replace(",", "."));
      if (areaNumber !== source.area.value) {
        if (!Number.isFinite(areaNumber) || areaNumber <= 0) { setProblem(x.invalid); return; }
        body.area = areaNumber;
      }
    }
    if (!validText) { setProblem(x.invalid); return; }
    const features: { id: string; value: unknown; unit?: string }[] = [];
    for (const field of (source.fields ?? []).filter(editableField)) {
      const now = values[field.id], before = fieldInput(field, field.value);
      if (now === undefined || now === before) continue;
      if (field.kind === "check") { features.push({ id: field.id, value: now === true }); continue; }
      if (field.kind === "select") { if (typeof now === "string" && now) features.push({ id: field.id, value: now }); continue; }
      if (field.kind === "number") {
        const n = Number(String(now).replace(/\s/g, "").replace(",", "."));
        // the official API takes whole numbers for numeric characteristics
        if (!String(now).trim() || !Number.isInteger(n) || n < 0) { setProblem(`${x.invalid} · ${fieldTitle(field, lang)}`); return; }
        features.push({ id: field.id, value: n, ...(field.unit ? { unit: field.unit } : field.units.length === 1 ? { unit: field.units[0] } : {}) });
        continue;
      }
      if (field.kind === "text") features.push({ id: field.id, value: String(now).trim() });
    }
    if (features.length) body.features = features;
    const verified = source.contacts?.verified ?? null;
    const currentContacts = source.contacts?.current ?? [];
    if (verified && JSON.stringify([...contacts].sort()) !== JSON.stringify([...currentContacts].sort())) {
      if (!contacts.length || contacts.length > 3 || contacts.some((n) => !verified.includes(n))) { setProblem(x.contactsInvalid); return; }
      body.contacts = contacts;
    }
    if (!Object.keys(body).length) { setNotice(x.nothing); return; }
    if (!window.confirm(x.confirm)) return;
    setBusy(true); setProblem(""); setNotice("");
    void updateAdsAdvert(advert.id, body, () => {
      setNotice(x.saved); setBusy(false);
      void Promise.all([load(), reload(true)]);
    }, (code) => { setProblem(code); setBusy(false); });
  };
  const booster = (action: "pause" | "start") => {
    if (!source) return;
    const body: Record<string, unknown> = { action };
    if (action === "start") {
      const click = Math.round(Number(clickPrice.replace(",", ".")) * 100);
      const daily = Math.round(Number(dailyLimit.replace(",", ".")) * 100);
      if (!Number.isFinite(click) || !Number.isFinite(daily)) { setProblem(x.invalid); return; }
      Object.assign(body, { clickPrice: click, dailyLimit: daily, period: Number(period) });
    }
    if (!window.confirm(action === "pause" ? x.pause : x.start)) return;
    setBusy(true); setProblem("");
    void changeAdsPromotion(advert.id, body, () => { setBusy(false); void load(); }, (code) => { setProblem(code); setBusy(false); });
  };
  const republish = () => {
    if (!window.confirm(x.republish)) return;
    setBusy(true); setProblem("");
    void republishAdsAdvert(advert.id, () => { setBusy(false); void Promise.all([load(), reload(true)]); }, (code) => { setProblem(code); setBusy(false); });
  };
  const mdl = (bani: number | null | undefined) => bani === null || bani === undefined ? "—" : `${fmt.number(bani / 100)} MDL`;
  const makeMain = (index: number) => setImages((current) => index <= 0 ? current : [current[index], ...current.filter((_, own) => own !== index)]);
  const openVersions = () => {
    const next = !versionsOpen;
    setVersionsOpen(next);
    if (!next || versions) return;
    setVersionsProblem("");
    void readVersions(advert.id).then((result) => { if ("data" in result) setVersions(result.data); else setVersionsProblem(editorError(lang, result.error || "server", x.unavailable)); });
  };
  // a kept version goes into the form only: nothing is sent until the employee saves (the change itself is an ordinary, journaled edit)
  const applyVersion = (version: AdsVersion) => {
    if (!source) return;
    setTitleRo(version.title.ro || source.title.ro); setTitleRu(version.title.ru || source.title.ru);
    if (version.description.ro) setDescriptionRo(version.description.ro);
    if (version.description.ru) setDescriptionRu(version.description.ru);
    if (version.price) { setPrice(String(version.price.value)); if (version.price.unit && ["eur", "usd", "mdl"].includes(version.price.unit)) setUnit(version.price.unit); }
    if (version.area && source.area?.unit === "m²") setArea(String(version.area.value));
    if (version.images.length) setImages(version.images);
    const kept = new Map(version.features.map((feature) => [feature.id, feature.value]));
    setValues((current) => {
      const next = { ...current };
      for (const field of (source.fields ?? []).filter(editableField)) if (kept.has(field.id)) next[field.id] = fieldInput(field, kept.get(field.id));
      return next;
    });
    setProblem(""); setNotice(x.versionUsed);
  };
  const visibility = (policy: "private" | "public") => {
    if (!window.confirm(policy === "private" ? x.hideAsk : x.showAsk)) return;
    setBusy(true); setProblem(""); setNotice("");
    void setAdsVisibility(advert.id, policy, () => { setBusy(false); void Promise.all([load(), reload(true)]); }, (code) => { setProblem(code); setBusy(false); });
  };
  const changedParts = (version: AdsVersion) => {
    const out = version.changed.map((id) => id === "2" ? x.parts.price : id === "14" ? x.parts.photos : id === "1336" || id === "1337" ? x.parts.title : id === "1338" || id === "1339" ? x.parts.description : id === "16" ? x.parts.contacts : x.parts.features);
    return out.filter((value, index) => out.indexOf(value) === index).join(", ");
  };
  const fields = source?.fields ?? [];
  const editableList = fields.filter(editableField);
  const checks = editableList.filter((field) => field.kind === "check");
  const inputs = editableList.filter((field) => field.kind !== "check");
  const cabinetList = fields.filter((field) => !editableField(field) && field.kind !== "contacts");
  const on999 = `https://999.md/${lang === "ru" ? "ru" : "ro"}/${advert.id}`;

  return (
    <Drawer size="lg" title={advert.title ?? `999.md · ${advert.id}`} kicker={x.kicker} onClose={onClose}>
      {loading ? <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{problem === "retrying" ? EDITOR_ERRORS[lang].retrying : x.loading}</p> : problem && !source ? (
        <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={17} /><span>{editorError(lang, problem, x.unavailable)}</span><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => { setLoading(true); setProblem(""); void load(); }}>{x.retry}</button></p>
      ) : source ? (
        <form className="cd-adeditor" onSubmit={save}>
          {problem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={17} /><span>{problem}</span></p> : null}
          {notice ? <p className="cd-band cd-band--success" role="status"><Icon name="checkCircle" size={17} /><span>{notice}</span></p> : null}
          {proposed ? <p className="cd-band cd-band--quiet" role="note"><Icon name="arrowRight" size={16} /><span>{y.proposal}</span></p> : null}
          <section className="cd-adeditor__section" aria-labelledby={`ad-copy-${advert.id}`}>
            <h3 id={`ad-copy-${advert.id}`}>{x.content}</h3>
            <div className="cd-adeditor__copy">
              <label className="cd-field"><span className="cd-field__label">{x.titleRo}</span><input value={titleRo} maxLength={200} onChange={(event) => setTitleRo(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-field__label">{x.titleRu}</span><input value={titleRu} maxLength={200} onChange={(event) => setTitleRu(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-field__label">{x.descriptionRo}</span><textarea value={descriptionRo} maxLength={10_000} rows={7} onChange={(event) => setDescriptionRo(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-field__label">{x.descriptionRu}</span><textarea value={descriptionRu} maxLength={10_000} rows={7} onChange={(event) => setDescriptionRu(event.target.value)} /></label>
            </div>
            <TermsDrift terms={terms} texts={[titleRo, titleRu, descriptionRo, descriptionRu]} />
          </section>

          <section className="cd-adeditor__section" aria-labelledby={`ad-price-${advert.id}`}>
            <h3 id={`ad-price-${advert.id}`}>{x.price}</h3>
            <div className="cd-adeditor__price">
              <label className="cd-field"><span className="cd-visually-hidden">{x.price}</span><input type="number" min="1" step="1" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-visually-hidden">Currency</span><select className="cd-select" value={unit} onChange={(event) => setUnit(event.target.value)}><option value="eur">EUR</option><option value="usd">USD</option><option value="mdl">MDL</option></select></label>
            </div>
            <p className="cd-muted">{x.priceHelp}</p>
            <TermsPriceNote terms={terms} />
          </section>

          {source.area?.unit === "m²" ? <section className="cd-adeditor__section" aria-labelledby={`ad-area-${advert.id}`}>
            <h3 id={`ad-area-${advert.id}`}>{y.area}</h3>
            <div className="cd-adeditor__price"><label className="cd-field"><span className="cd-field__label">{y.areaLabel}</span><input type="number" min="1" step="0.01" value={area} onChange={(event) => setArea(event.target.value)} /></label></div>
          </section> : null}

          <section className="cd-adeditor__section" aria-labelledby={`ad-photos-${advert.id}`}>
            <div className="cd-adeditor__section-head"><div><h3 id={`ad-photos-${advert.id}`}>{x.photos}</h3><p className="cd-muted">{x.photoHelp}</p></div>
              <label className={`cd-btn is-secondary is-sm${uploading ? " is-disabled" : ""}`}><Icon name="plus" size={15} /><span>{uploading ? x.uploading : x.upload}</span><input className="cd-visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || busy || !serverMode} onChange={(event) => { upload(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
            </div>
            {images.length ? <ol className="cd-adphotos">{images.map((image, index) => (
              <li key={`${image.id}-${index}`} className="cd-adphotos__item">
                <div className="cd-adphotos__image">{image.url ? <img src={image.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : <span>{x.noPhoto}</span>}<b>{index + 1}</b>{index === 0 ? <em className="cd-adphotos__main">{x.main}</em> : null}</div>
                <div className="cd-adphotos__actions">
                  <button type="button" className="cd-iconbtn" onClick={() => move(index, -1)} disabled={index === 0 || busy} aria-label={x.earlier}><Icon name="arrowLeft" size={15} /></button>
                  <button type="button" className="cd-iconbtn" onClick={() => move(index, 1)} disabled={index === images.length - 1 || busy} aria-label={x.later}><Icon name="arrowRight" size={15} /></button>
                  <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setImages((current) => current.filter((_, own) => own !== index))} disabled={busy}>{x.remove}</button>
                  {index > 0 ? <button type="button" className="cd-btn is-tertiary is-sm cd-adphotos__promote" onClick={() => makeMain(index)} disabled={busy}>{x.makeMain}</button> : null}
                </div>
              </li>
            ))}</ol> : <p className="cd-muted">{x.noPhoto}</p>}
          </section>

          {fields.length ? <section className="cd-adeditor__section" aria-labelledby={`ad-features-${advert.id}`}>
            <div className="cd-adeditor__section-head"><div><h3 id={`ad-features-${advert.id}`}>{x.features}</h3><p className="cd-muted">{x.featuresHelp}</p></div></div>
            {inputs.length ? <div className="cd-adfields">{inputs.map((field) => (
              <label key={field.id} className="cd-field">
                <span className="cd-field__label">{fieldTitle(field, lang)}{field.kind === "number" && (field.unit || field.units.length === 1) ? ` · ${(field.unit ?? field.units[0]) === "m2" ? "m²" : field.unit ?? field.units[0]}` : ""}</span>
                {field.kind === "select" ? (
                  <select className="cd-select" value={String(values[field.id] ?? "")} disabled={busy} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}>
                    {values[field.id] ? null : <option value="">{x.choose}</option>}
                    {(field.options ?? []).map((option) => <option key={option.id} value={option.id}>{lang === "ru" ? option.title.ru : option.title.ro}</option>)}
                  </select>
                ) : (
                  <input type={field.kind === "number" ? "number" : "text"} inputMode={field.kind === "number" ? "numeric" : undefined} min={field.kind === "number" ? 0 : undefined} step={field.kind === "number" ? 1 : undefined} maxLength={field.kind === "text" ? 500 : undefined} value={String(values[field.id] ?? "")} disabled={busy} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} />
                )}
              </label>
            ))}</div> : null}
            {checks.length ? <fieldset className="cd-adchecks"><legend>{x.amenities}</legend>{checks.map((field) => (
              <label key={field.id} className={`cd-adcheck${values[field.id] === true ? " is-on" : ""}`}>
                <input type="checkbox" checked={values[field.id] === true} disabled={busy} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.checked }))} />
                <span>{fieldTitle(field, lang)}</span>
              </label>
            ))}</fieldset> : null}
            {cabinetList.length ? <div className="cd-adcabinet">
              <p className="cd-adcabinet__head"><Icon name="lock" size={15} /><b>{x.inCabinet}</b><a href={on999} target="_blank" rel="noopener noreferrer" className="cd-link">{x.openOn999}<Icon name="external" size={14} /></a></p>
              <p className="cd-muted">{x.inCabinetHelp}</p>
              <dl className="cd-adcabinet__list">{cabinetList.map((field) => <div key={field.id}><dt>{fieldTitle(field, lang)}</dt><dd>{fieldValueText(field, field.value, lang, x)}</dd></div>)}</dl>
            </div> : null}
          </section> : null}

          {source.contacts ? <section className="cd-adeditor__section" aria-labelledby={`ad-contacts-${advert.id}`}>
            <h3 id={`ad-contacts-${advert.id}`}>{x.contacts}</h3>
            {source.contacts.verified?.length ? <>
              <p className="cd-muted">{x.contactsHelp}</p>
              <div className="cd-adchecks cd-adchecks--contacts">{[...new Set([...source.contacts.verified, ...(source.contacts.current ?? [])])].map((number) => {
                const known = source.contacts!.verified!.includes(number);
                return (
                  <label key={number} className={`cd-adcheck${contacts.includes(number) ? " is-on" : ""}${known ? "" : " is-warning"}`}>
                    <input type="checkbox" checked={contacts.includes(number)} disabled={busy || !known} onChange={(event) => setContacts((current) => event.target.checked ? [...current, number] : current.filter((n) => n !== number))} />
                    <span className="cd-tabular">+{number}</span>{known ? null : <small>{x.contactsUnknown}</small>}
                  </label>
                );
              })}</div>
            </> : <p className="cd-band cd-band--quiet" role="note"><Icon name="lock" size={16} /><span>{x.contactsNone}</span></p>}
          </section> : null}

          <section className="cd-adeditor__section" aria-labelledby={`ad-preview-${advert.id}`}>
            <div className="cd-adeditor__section-head"><div><h3 id={`ad-preview-${advert.id}`}>{x.preview}</h3><p className="cd-muted">{x.previewNote}</p></div>
              <button type="button" className="cd-btn is-secondary is-sm" aria-expanded={preview} onClick={() => setPreview((open) => !open)}><Icon name="eye" size={15} /><span>{preview ? x.previewHide : x.preview}</span></button>
            </div>
            {preview ? <article className="cd-adpreview" lang={previewLang}>
              <div className="cd-segment" role="group" aria-label={x.preview}>{(["ro", "ru"] as const).map((code) => <button key={code} type="button" className="cd-segment__item" aria-pressed={previewLang === code} onClick={() => setPreviewLang(code)}>{code.toUpperCase()}</button>)}</div>
              {images[0]?.url ? <img className="cd-adpreview__image" src={images[0].url.replace("/320x240/", "/900x900/")} alt="" referrerPolicy="no-referrer" /> : null}
              <h4>{previewLang === "ru" ? titleRu || titleRo : titleRo}</h4>
              <p className="cd-adpreview__facts">
                {price.trim() ? <b>{moneyOf(fmt, { value: Number(price.replace(",", ".")), unit })}</b> : null}
                {area.trim() ? <span>{areaOf(fmt, { value: Number(area.replace(",", ".")), unit: "m²" })}</span> : null}
                <span>{images.length} {x.photos.toLowerCase()}</span>
              </p>
              {checks.some((field) => values[field.id] === true) ? <ul className="cd-adpreview__tags">{checks.filter((field) => values[field.id] === true).map((field) => <li key={field.id}>{previewLang === "ru" ? field.title.ru || field.title.ro : field.title.ro}</li>)}</ul> : null}
              <p className="cd-adpreview__text">{previewLang === "ru" ? descriptionRu || descriptionRo : descriptionRo}</p>
            </article> : null}
          </section>

          <section className="cd-adeditor__section" aria-labelledby={`ad-visibility-${advert.id}`}>
            <h3 id={`ad-visibility-${advert.id}`}>{x.visibility}</h3>
            {source.state === "public" || source.state === "private" ? <div className="cd-actions cd-actions--row">
              <Chip tone={source.state === "public" ? "success" : "neutral"} icon={source.state === "public" ? "eye" : "ban"} label={source.state === "public" ? x.visible : x.hidden} />
              <button type="button" className="cd-btn is-secondary is-sm" disabled={busy || !serverMode} onClick={() => visibility(source.state === "public" ? "private" : "public")}>{source.state === "public" ? x.hide : x.show}</button>
            </div> : <p className="cd-muted">{source.state ?? "—"}</p>}
            <p className="cd-muted">{x.visibilityNote}</p>
          </section>

          <section className="cd-adeditor__section" aria-labelledby={`ad-versions-${advert.id}`}>
            <div className="cd-adeditor__section-head"><div><h3 id={`ad-versions-${advert.id}`}>{x.versions}</h3><p className="cd-muted">{x.versionsHelp}</p></div>
              <button type="button" className="cd-btn is-secondary is-sm" aria-expanded={versionsOpen} onClick={openVersions}><Icon name="clock" size={15} /><span>{x.versions}</span></button>
            </div>
            {versionsOpen ? versionsProblem ? <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={17} /><span>{versionsProblem}</span></p>
              : !versions ? <p className="cd-loading" role="status"><span className="cd-spinner" aria-hidden="true" />{x.versionsLoading}</p>
              : !versions.length ? <p className="cd-muted">{x.versionsEmpty}</p>
              : <ol className="cd-adversions">{versions.map((version) => (
                <li key={version.at}>
                  <div><b>{fmt.stamp(ctx.state, version.at)}</b><span className="cd-muted"> · {version.ops ? x.byOwner : x.byStaff} · {changedParts(version)}</span></div>
                  <p className="cd-adversions__summary">{[version.price ? moneyOf(fmt, version.price) : null, version.area ? areaOf(fmt, { value: version.area.value, unit: version.area.unit ?? "m²" }) : null, `${version.images.length} ${x.photos.toLowerCase()}`, version.title.ro || null].filter(Boolean).join(" · ")}</p>
                  <button type="button" className="cd-btn is-tertiary is-sm" disabled={busy} onClick={() => applyVersion(version)}>{x.useVersion}</button>
                </li>
              ))}</ol> : null}
          </section>

          <details className="cd-adapi">
            <summary>{x.api}</summary>
            <dl>
              <div><dt><Icon name="checkCircle" size={15} />{x.apiDesk}</dt><dd>{x.apiDeskList}</dd></div>
              <div><dt><Icon name="external" size={15} />{x.apiCabinet}</dt><dd>{x.apiCabinetList} · <a href={on999} target="_blank" rel="noopener noreferrer" className="cd-link">{x.openOn999}</a></dd></div>
              <div><dt><Icon name="lock" size={15} />{x.apiPaid}</dt><dd>{x.apiPaidList}</dd></div>
            </dl>
          </details>

          <section className="cd-adeditor__section cd-adeditor__promotion" aria-labelledby={`ad-promo-${advert.id}`}>
            <h3 id={`ad-promo-${advert.id}`}>{x.promotion}</h3>
            <p className="cd-muted">{source.promotion.readable ? x.promotionRead : x.promotionNone}</p>
            {source.promotion.readable ? <dl className="cd-adeditor__metrics">
              <div><dt>{x.clicks}</dt><dd>{source.promotion.totalClicks === null ? "—" : fmt.number(source.promotion.totalClicks)}</dd></div>
              <div><dt>{x.spent}</dt><dd>{mdl(source.promotion.budget?.spentToday)}</dd></div>
              <div><dt>{x.daily}</dt><dd>{mdl(source.promotion.budget?.dailyLimit ?? source.promotion.dailyLimit)}</dd></div>
              <div><dt>{x.clickPrice}</dt><dd>{mdl(source.promotion.clickPrice)}</dd></div>
            </dl> : null}
            <div className="cd-adeditor__booster" aria-disabled={!source.paidOperations}>
              <label className="cd-field"><span className="cd-field__label">{x.clickPrice} · MDL</span><input type="number" min="1" max="7" step="0.01" value={clickPrice} disabled={!source.paidOperations || busy} onChange={(event) => setClickPrice(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-field__label">{x.daily} · MDL</span><input type="number" min="10" step="0.01" value={dailyLimit} disabled={!source.paidOperations || busy} onChange={(event) => setDailyLimit(event.target.value)} /></label>
              <label className="cd-field"><span className="cd-field__label">{x.period}</span><select className="cd-select" value={period} disabled={!source.paidOperations || busy} onChange={(event) => setPeriod(event.target.value)}>{[1, 3, 7, 14, 21, 30, 45, 60].map((day) => <option key={day} value={day}>{day}</option>)}</select></label>
            </div>
            <p className={`cd-band cd-band--quiet${source.paidOperations ? "" : " cd-adeditor__locked"}`} role="note"><Icon name="lock" size={16} /><span>{source.paidOperations ? x.paidReady : x.paidLocked}</span></p>
            <div className="cd-actions cd-actions--row">
              <button type="button" className="cd-btn is-secondary is-sm" disabled={busy || !source.promotion.readable} onClick={() => booster("pause")}>{x.pause}</button>
              <button type="button" className="cd-btn is-primary is-sm" disabled={busy || !source.paidOperations} onClick={() => booster("start")}>{x.start}</button>
              <button type="button" className="cd-btn is-secondary is-sm" disabled={busy || !source.paidOperations} onClick={republish}>{x.republish}</button>
            </div>
          </section>

          <div className="cd-adeditor__footer">
            <button type="submit" className="cd-btn is-primary" disabled={busy || uploading || !serverMode}>{busy ? x.saving : x.save}</button>
            <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{x.cancel}</button>
            <span className="cd-muted">{fmt.stamp(ctx.state, source.fetchedAt)}</span>
          </div>
        </form>
      ) : null}
    </Drawer>
  );
}

function MappingForm({ advert, a, properties, busy, onCancel, onSave }: { advert: AdsAdvert; a: AdsText; properties: DeskProperty[]; busy: boolean; onCancel: () => void; onSave: (body: Record<string, unknown>) => void }) {
  const f = a.form;
  const before = advert.mapping;
  const [object, setObject] = useState(before?.object ?? "");
  const [campaign, setCampaign] = useState(before?.campaign ?? "");
  const [unit, setUnit] = useState(before?.unit ?? "");
  const [lang, setLang] = useState(before?.lang ?? "");
  const [bad, setBad] = useState(false);
  // the properties of the site; a link already made to another object stays choosable
  const options = [...properties.map((p) => ({ slug: p.slug, name: p.name })), ...(before && !properties.some((p) => p.slug === before.object) ? [{ slug: before.object, name: before.name }] : [])];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = options.find((option) => option.slug === object);
    if (!chosen) return;
    if ((campaign && !CODE.test(campaign.trim())) || (unit && !CODE.test(unit.trim()))) { setBad(true); return; }
    onSave({
      object: chosen.slug, name: chosen.name, campaign: campaign.trim() || null, unit: unit.trim() || null, lang: lang || null,
      // the property's page on the site; an unchanged object keeps the path it had
      path: before && before.object === chosen.slug && before.path ? before.path : `/projects/${chosen.slug}/`,
    });
  };
  return (
    <form className="cd-form cd-ad__form" onSubmit={submit}>
      <p className="cd-ad__form-title">{f.title}</p>
      <div className="cd-ad__form-grid">
        <label className="cd-field"><span className="cd-field__label">{f.object}</span>
          <select className="cd-select" value={object} onChange={(event) => setObject(event.target.value)} required>
            <option value="">{f.pick}</option>
            {options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}
          </select>
        </label>
        <label className="cd-field"><span className="cd-field__label">{f.campaign} <em>{f.optional}</em></span><input value={campaign} maxLength={60} onChange={(event) => { setCampaign(event.target.value); setBad(false); }} spellCheck={false} autoCapitalize="off" /></label>
        <label className="cd-field"><span className="cd-field__label">{f.unit} <em>{f.optional}</em></span><input value={unit} maxLength={60} onChange={(event) => { setUnit(event.target.value); setBad(false); }} spellCheck={false} autoCapitalize="off" /></label>
        <label className="cd-field"><span className="cd-field__label">{f.lang}</span>
          <select className="cd-select" value={lang} onChange={(event) => setLang(event.target.value)}>
            <option value="">{f.langNone}</option>
            {Object.entries(f.langs).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </div>
      <p className={bad ? "cd-error" : "cd-field__help"} role={bad ? "alert" : undefined}>{bad ? f.bad : f.codeHelp}</p>
      <div className="cd-actions cd-actions--row">
        <button type="submit" className="cd-btn is-primary is-sm" disabled={busy || !object}>{f.save}</button>
        <button type="button" className="cd-btn is-tertiary is-sm" onClick={onCancel}>{f.cancel}</button>
      </div>
    </form>
  );
}
