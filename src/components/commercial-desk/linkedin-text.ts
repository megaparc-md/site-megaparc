"use client";

import { useDeskLang, type DeskLang } from "@/components/commercial-desk/i18n";

/**
 * COMMERCIAL DESK — the words of the LinkedIn channel of «Объявления и продвижение» in RO / RU / EN (OWNER «LINKEDIN × COMMERCIAL DESK
 * INTEGRATION» and «LINKEDIN INTEGRATION UPDATE», 09.12.2026). The posts' own texts are shown as written; the server's journal lines are
 * worded here (journal()) — server-text.ts is not touched. Nothing here names a budget: paid promotion is not part of the channel.
 */
export type LiSection = "overview" | "999" | "linkedin" | "plan" | "effect";
export type LiConnStatus = "not_configured" | "disabled" | "not_connected" | "connected" | "expiring" | "expired" | "role_lost";
export type LiPostStatus = "draft" | "review" | "approved" | "publishing" | "published" | "unknown" | "rejected" | "archived";
export type LiFact = "area" | "monthly" | "rates" | "availability";
type Stat = "impressions" | "reach" | "clicks" | "reactions" | "comments" | "reposts";

const ru = {
  sections: { overview: "Общий обзор", "999": "999.md", linkedin: "LinkedIn", plan: "Контент-план", effect: "Эффективность продвижения" } as Record<LiSection, string>,
  sectionsLabel: "Разделы продвижения",
  lead: {
    overview: "Каналы продвижения MEGAPARC в одном месте: состояние подключения, публикации и то, что требует внимания.",
    linkedin: "Страница MEGAPARC в LinkedIn: подключение, публикации, согласование и ручной режим. Сейчас продвигаются бренд MEGAPARC и Moscova 20.",
    plan: "Публикации по датам. Одна публикация — её версии RO · RU · EN. Дата — план: публикация выполняется только по нажатию администратора.",
    effect: "Статистика публикаций LinkedIn и вклад канала в коммерческую воронку. Показатель, которого нет, обозначен «—», а не нулём.",
  } as Record<Exclude<LiSection, "999">, string>,
  loading: "Загружаем LinkedIn…", retry: "Повторить", refresh: "Обновить",
  error: (code: string) => (code === "not_found" ? "Сервер ещё не поддерживает LinkedIn." : code === "forbidden" ? "У вашей роли нет доступа к этому разделу." : `Раздел не загрузился (${code}).`),
  demo: "Демонстрация: LinkedIn здесь не подключается и ничего не сохраняется. Ниже — стартовый контент-план для просмотра.",
  status: { not_configured: "Не настроен", disabled: "Ручной режим", not_connected: "Не подключён", connected: "Подключён", expiring: "Доступ скоро истечёт", expired: "Доступ истёк", role_lost: "Нет роли на странице" } as Record<LiConnStatus, string>,
  statusNote: {
    not_configured: "Для приложения «MEGAPARC Commercial Desk» на сервере не заданы Client ID или Client Secret. Работает ручной режим.",
    disabled: "Прямая публикация из Commercial Desk выключена, пока LinkedIn не одобрит доступ. Ручной режим: скопируйте текст, опубликуйте на странице MEGAPARC и запишите адрес публикации.",
    not_connected: "API разрешён, страница ещё не подключена. Подключает администратор Commercial Desk, который сам является администратором страницы MEGAPARC в LinkedIn.",
    connected: "Страница подключена через официальный API LinkedIn. Публикация — только по нажатию администратора, один раз.",
    expiring: "Доступ LinkedIn скоро истечёт. Переподключите страницу заранее — публикации и статистика остановятся.",
    expired: "Доступ LinkedIn истёк. Переподключите страницу; до этого работает ручной режим.",
    role_lost: "У подключившего аккаунта больше нет роли администратора страницы, или доступ отозван в LinkedIn. Переподключите страницу.",
  } as Record<LiConnStatus, string>,
  conn: {
    title: "Подключение LinkedIn", modeLabel: "Режим", mode: { api: "Прямая публикация", manual: "Ручной режим" }, page: "Страница", connectedBy: "Подключил", connectedAt: "Подключено", expires: "Доступ до",
    refreshable: "продлевается автоматически", scopes: "Разрешения", missing: "Не выданы", checked: "Последняя проверка",
    check: { ok: "в порядке", role_lost: "нет роли на странице", revoked: "доступ отозван" } as Record<string, string>, checkUnread: "LinkedIn не ответил",
    connect: "Подключить страницу", reconnect: "Переподключить", checkNow: "Проверить подключение", disconnect: "Отключить",
    disconnectAsk: "Отключить LinkedIn? Токен будет удалён с сервера; публикации и история сохранятся. Подключить снова может только администратор.",
    statsNow: "Обновить статистику", setup: "Параметры приложения LinkedIn", redirect: "Redirect URI", version: "Версия API", scopesAsked: "Запрашиваемые разрешения",
    copy: "Скопировать", copied: "Скопировано", adminOnly: "Подключает и отключает LinkedIn только администратор.", going: "Переходим в LinkedIn…", confirming: "Завершаем подключение…",
    returned: { cancelled: "Подключение отменено в LinkedIn.", expired: "Ссылка подключения устарела — начните подключение заново.", error: "LinkedIn вернул ошибку — начните подключение заново." } as Record<string, string>,
    done: (name: string) => `Страница «${name}» подключена.`, checkedOk: "Подключение в порядке.", statsDone: (n: number) => `Статистика обновлена: ${n}.`, disconnected: "LinkedIn отключён, токен удалён с сервера.",
  },
  links: {
    title: "Прямо в LinkedIn", page: "Страница MEGAPARC", admin: "Администрирование страницы", inbox: "Сообщения страницы", analytics: "Аналитика публикаций", posts: "Опубликованное на странице", services: "Заявки Services (Permitted Services)",
    note: "Сообщения страницы и заявки не синхронизируются: в одобренном продукте LinkedIn для них нет API. Отвечайте в LinkedIn; обращение по объекту оформляйте в Commercial Desk.",
  },
  posts: {
    title: "Публикации", empty: "Публикаций пока нет.", create: "Новая публикация", filter: { open: "В работе", published: "Опубликованные", archived: "Архив", all: "Все" },
    starter: "Добавить стартовый план", starterNote: "Четыре публикации MEGAPARC и Moscova 20, у каждой — версии RO · RU · EN с изображением, UTM-метками и плановой датой. Сохраняются как черновики; ничего не публикуется.",
    starterDone: (units: number, made: number, kept: number) => `Публикаций в плане: ${units}; языковых версий создано: ${made}${kept ? `, уже были в плане: ${kept}` : ""}.`, starterBusy: "Создаём черновики…",
  },
  status2: { draft: "Черновик", review: "На согласовании", approved: "Согласовано", publishing: "Публикуется", published: "Опубликовано", unknown: "Результат не подтверждён", rejected: "Возвращено на доработку", archived: "Архив" } as Record<LiPostStatus, string>,
  objects: { brand: "Бренд MEGAPARC", "moscova-20": "Moscova 20" } as Record<string, string>,
  act: {
    edit: "Изменить", submit: "На согласование", approve: "Согласовать", reject: "Вернуть на доработку", rejectNote: "Что исправить (необязательно)", publish: "Опубликовать в LinkedIn", publishLang: (l: string) => `Опубликовать версию ${l} в LinkedIn`,
    publishAsk: (title: string) => `Опубликовать «${title}» на странице MEGAPARC в LinkedIn? Публикация выполняется один раз — повторная отправка заблокирована.`,
    copy: "Скопировать текст", copied: "Текст скопирован", openPage: "Открыть страницу", record: "Записать адрес публикации", recordLabel: "Адрес публикации в LinkedIn",
    recordHelp: "Скопируйте адрес публикации на странице MEGAPARC: «…» → «Копировать ссылку на публикацию».", import: "Уже опубликована — указать адрес",
    reset: "Публикации нет — вернуть в согласованные", resetAsk: "Вы проверили страницу MEGAPARC и публикации там нет? Она вернётся в согласованные и её можно будет опубликовать снова.",
    archive: "В архив", remove: "Удалить", removeAsk: "Удалить неопубликованную публикацию?", open: "Открыть в LinkedIn", stats: "Внести статистику", staleDone: "Задача выполнена",
    update: "Подготовить обновление", cancel: "Отмена", save: "Сохранить", saving: "Сохраняем…", confirm: "Подтвердить", close: "Закрыть",
  },
  units: {
    rule: "Одна публикация — её языковые версии RO · RU · EN. Каждая версия согласуется отдельно; публикуется выбранная версия, по нажатию администратора. Дата — план, без автоматической публикации.",
    versions: "Языковые версии", none: "нет версии", untitled: "Публикация без названия", missing: (l: string) => `Версии ${l} пока нет.`,
    addVersion: (l: string) => `Добавить версию ${l}`, earlier: (n: number) => `Предыдущие версии: ${n}`,
    planDate: "Плановая дата", planChange: "Изменить дату", planSaved: "Плановая дата сохранена для всех версий публикации.",
    m20Wait: "Moscova 20 продвигаем после первой корпоративной публикации MEGAPARC, отправленной прямо из Commercial Desk.",
    otherPublished: (l: string) => `Уже опубликована версия ${l} этой публикации — эта версия выйдет отдельным постом.`,
  },
  card: {
    planned: "План", noPlan: "Дата не назначена", link: "Ссылка с UTM", noLink: "Без ссылки", created: "Подготовил", approved: "Согласовал", published: "Опубликовал",
    via: { api: "из Commercial Desk", manual: "вручную", external: "вне Commercial Desk" } as Record<string, string>, lastError: (code: string) => `Ответ LinkedIn: ${code}`,
    stale: (fields: string) => `Данные объекта на сайте изменились (${fields}). LinkedIn не обновляет опубликованное автоматически — подготовьте обновлённую публикацию.`,
    staleClosed: "Задача на обновление закрыта", changedAfter: "Текст изменён после согласования — нужно новое согласование.",
    manual: "Ручная публикация: скопируйте текст, опубликуйте его на странице MEGAPARC с изображением, затем запишите адрес публикации.",
    unknown: "LinkedIn не подтвердил результат. Автоматического повтора нет: проверьте страницу MEGAPARC и запишите адрес или верните публикацию в согласованные.",
    urn: "ID поста LinkedIn", image: "Изображение", replaces: "Обновление опубликованной ранее", series: "Публикация",
  },
  facts: { area: "площадь", monthly: "месячная сумма", rates: "ставки", availability: "доступность" } as Record<LiFact, string>,
  editor: {
    create: "Новая публикация LinkedIn", edit: "Публикация LinkedIn", object: "О чём публикация", lang: "Язык", series: "Код публикации", seriesHelp: "Общий для версий RO · RU · EN одной публикации: латиница, цифры и «-».",
    title: "Внутреннее название", text: "Текст публикации", count: (n: number, max: number) => `${n} из ${max}`, link: "Ссылка на сайт", linkNone: "Без ссылки",
    linkTitle: "Заголовок ссылки (для публикации без изображения)", media: "Изображение", mediaNone: "Без изображения", alt: "Описание изображения (alt)",
    planned: "Дата по плану", time: "Время", facts: "Данные объекта", insertFacts: "Вставить данные с сайта", factsNote: "Площадь и ставки берутся с сайта MEGAPARC; отдельные цены и площади для LinkedIn не задаются.",
    factsSaved: (stamp: string) => `Снимок данных сайта: ${stamp}`, noFacts: "На сайте нет опубликованных цифр объекта.",
    rule: "Сейчас продвигаются только бренд MEGAPARC и Moscova 20. Платное продвижение не используется.", hashtags: "Хэштеги — через #, например #MEGAPARC. LinkedIn ограничивает текст 3 000 знаков.",
    utm: "Метки источника LinkedIn добавляются к ссылке автоматически.",
    approvalNote: "После изменения текста согласованная публикация возвращается в черновики.", saved: "Сохранено.",
  },
  pages: { home: "Главная", m20: "Moscova 20 — страница объекта", tour: "Moscova 20 — 360° тур и фильм", leasing: "Аренда — свободные помещения", offer: "Предложить объект или землю", about: "О компании", contact: "Контакты" } as Record<string, string>,
  plan: { title: "Контент-план", empty: "В плане пока нет публикаций.", week: (from: string) => `Неделя с ${from}`, noDate: "Без даты", single: "Отдельная публикация", languages: "Версии" },
  effect: {
    title: "Эффективность LinkedIn", none: "—", refresh: "Обновить статистику из LinkedIn", published: "Опубликовано", withStats: "Со статистикой",
    stat: { impressions: "Показы", reach: "Охват", clicks: "Клики", reactions: "Реакции", comments: "Комментарии", reposts: "Репосты" } as Record<Stat, string>, engagement: "Вовлечённость",
    funnel: "Коммерческая воронка из LinkedIn", step: { enquiries: "Обращения", qualified: "Квалифицированы", viewings: "Просмотры", negotiations: "Переговоры", contracts: "Договоры", spend: "Расходы", cac: "CAC", romi: "ROMI" } as Record<string, string>,
    funnelNote: "Обращения с сайта пока не сохраняют UTM-источник, поэтому вклад LinkedIn в воронку не измеряется и показан «—», а не нулём. Платное продвижение не используется — расходов нет в данных.",
    perPost: "По публикациям", source: { api: "из LinkedIn", manual: "вручную" } as Record<string, string>, readAt: (stamp: string) => `данные на ${stamp}`,
    manualTitle: "Статистика из аналитики страницы", manualNote: "Цифры из аналитики LinkedIn; пустое поле останется «—».",
    keep: "Только агрегированная статистика страницы; показывается за последний год. Данные участников LinkedIn в CRM не переносятся.",
  },
  overview: {
    channels: "Каналы", open: "Открыть", attention: "Требует внимания", calm: "Всё в порядке: открытых задач по LinkedIn нет.",
    review: (n: number) => `На согласовании: ${n}`, approved: (n: number) => `Согласованы и ждут публикации: ${n}`, stale: (n: number) => `Нужно обновить опубликованное: ${n}`, unknown: (n: number) => `Результат не подтверждён: ${n}`,
    expiring: "Доступ LinkedIn скоро истечёт", next: "Ближайшая по плану", none: "—",
    ads: { adverts: "Объявлений на счёте", active: "Фактически активны", state: "Состояние", off: "Канал недоступен" }, li: { published: "Опубликовано", drafts: "В работе", planned: "В плане" },
  },
  history: { title: "История LinkedIn", empty: "Изменений пока нет." },
  refusal: {
    brand_test_first: "Moscova 20 публикуется после первой корпоративной публикации, отправленной прямо из Commercial Desk", series_object: "у публикации другой объект — версии одной публикации посвящены одному объекту",
    linkedin_disabled: "Прямая публикация выключена — работает ручной режим", linkedin_not_configured: "приложение LinkedIn не настроено на сервере", linkedin_not_connected: "страница LinkedIn не подключена",
    linkedin_expired: "доступ LinkedIn истёк — переподключите страницу", linkedin_role_lost: "у подключившего аккаунта нет роли администратора страницы — переподключите", linkedin_scope: "LinkedIn не выдал нужное разрешение",
    linkedin_redirect: "Redirect URI не настроен", linkedin_no_pending: "подключение не начато или уже завершено — начните заново", linkedin_code_expired: "время подтверждения истекло — начните подключение заново",
    linkedin_cancelled: "подключение отменено в LinkedIn", linkedin_refused: "LinkedIn отклонил запрос", linkedin_unknown: "LinkedIn не подтвердил результат — автоматического повтора не будет",
    linkedin_not_page_admin: "у этого аккаунта LinkedIn нет роли администратора страницы MEGAPARC", linkedin_role_unread: "LinkedIn не сообщил роль на странице", linkedin_unreadable: "LinkedIn вернул неполный ответ",
    linkedin_image: "LinkedIn не принял изображение", linkedin_stats: "LinkedIn не отдал статистику", linkedin_comments_off: "комментарии не входят в одобренный доступ", image_format: "для прямой публикации нужно изображение JPEG или PNG с сайта",
    image_size: "изображение больше 8 МБ", site_url: "адрес сайта не настроен на сервере", object_not_promoted: "этот объект сейчас не продвигается", series_exists: "версия этой публикации на этом языке уже есть",
    text_too_long: "текст длиннее 3 000 знаков", link: "ссылка — только страница сайта MEGAPARC", media: "изображение — только файл сайта MEGAPARC", media_mix: "видео публикуется без других изображений",
    planned: "проверьте дату плана", series: "код публикации — латиница, цифры и «-»", lang: "выберите язык", object: "выберите объект", offer: "у публикации бренда нет предложения",
    post_status: "статус публикации уже изменился — обновите данные", post_locked: "опубликованную публикацию изменить нельзя — подготовьте обновление", post_published: "опубликованную публикацию не удаляют — только архив",
    post_not_approved: "текст изменён после согласования — нужно новое согласование", post_empty: "текст публикации пуст", video_manual: "видео публикуется вручную", post_url: "нужен адрес публикации linkedin.com",
    posts_full: "достигнут предел публикаций — перенесите старые в архив", stats: "статистика — целые числа", fields: "не выбрано, какие данные устарели", state: "запись изменилась одновременно — повторите",
    forbidden: "у вашей роли нет этого права", step_up: "нужно подтверждение кодом из Telegram", session: "сеанс завершён — войдите снова", not_found: "запись не найдена", offline: "нет связи с сервером", server: "ошибка сервера",
  } as Record<string, string>,
  failed: (what: string) => `Не выполнено: ${what}.`,
};
export type LiText = typeof ru;

const ro: LiText = {
  sections: { overview: "Prezentare generală", "999": "999.md", linkedin: "LinkedIn", plan: "Plan de conținut", effect: "Eficiența promovării" },
  sectionsLabel: "Secțiunile promovării",
  lead: {
    overview: "Canalele de promovare MEGAPARC într-un singur loc: starea conexiunii, publicările și ce necesită atenție.",
    linkedin: "Pagina MEGAPARC pe LinkedIn: conectare, publicări, aprobare și modul manual. Acum se promovează brandul MEGAPARC și Moscova 20.",
    plan: "Publicările pe date. O publicare = versiunile ei RO · RU · EN. Data este un plan: publicarea se face doar la apăsarea administratorului.",
    effect: "Statisticile publicărilor LinkedIn și contribuția canalului la pâlnia comercială. Un indicator lipsă este marcat «—», nu zero.",
  },
  loading: "Se încarcă LinkedIn…", retry: "Reîncercați", refresh: "Actualizați",
  error: (code: string) => (code === "not_found" ? "Serverul nu suportă încă LinkedIn." : code === "forbidden" ? "Rolul dumneavoastră nu are acces la această secțiune." : `Secțiunea nu s-a încărcat (${code}).`),
  demo: "Demonstrație: LinkedIn nu se conectează aici și nimic nu se salvează. Mai jos — planul de conținut inițial, pentru vizualizare.",
  status: { not_configured: "Neconfigurat", disabled: "Mod manual", not_connected: "Neconectat", connected: "Conectat", expiring: "Accesul expiră curând", expired: "Accesul a expirat", role_lost: "Fără rol pe pagină" },
  statusNote: {
    not_configured: "Pentru aplicația «MEGAPARC Commercial Desk» nu sunt setate pe server Client ID sau Client Secret. Funcționează modul manual.",
    disabled: "Publicarea directă din Commercial Desk este oprită până când LinkedIn aprobă accesul. Mod manual: copiați textul, publicați-l pe pagina MEGAPARC și înregistrați adresa publicării.",
    not_connected: "API-ul este permis, pagina nu este încă conectată. Conectează administratorul Commercial Desk care este și administrator al paginii MEGAPARC pe LinkedIn.",
    connected: "Pagina este conectată prin API-ul oficial LinkedIn. Publicarea — doar la apăsarea administratorului, o singură dată.",
    expiring: "Accesul LinkedIn expiră curând. Reconectați pagina din timp — publicările și statisticile se vor opri.",
    expired: "Accesul LinkedIn a expirat. Reconectați pagina; până atunci funcționează modul manual.",
    role_lost: "Contul care a conectat pagina nu mai are rol de administrator sau accesul a fost revocat pe LinkedIn. Reconectați pagina.",
  },
  conn: {
    title: "Conexiunea LinkedIn", modeLabel: "Mod", mode: { api: "Publicare directă", manual: "Mod manual" }, page: "Pagina", connectedBy: "A conectat", connectedAt: "Conectat", expires: "Acces până la",
    refreshable: "se prelungește automat", scopes: "Permisiuni", missing: "Neacordate", checked: "Ultima verificare",
    check: { ok: "în regulă", role_lost: "fără rol pe pagină", revoked: "acces revocat" }, checkUnread: "LinkedIn nu a răspuns",
    connect: "Conectați pagina", reconnect: "Reconectați", checkNow: "Verificați conexiunea", disconnect: "Deconectați",
    disconnectAsk: "Deconectați LinkedIn? Tokenul va fi șters de pe server; publicările și istoricul rămân. Doar administratorul poate conecta din nou.",
    statsNow: "Actualizați statisticile", setup: "Parametrii aplicației LinkedIn", redirect: "Redirect URI", version: "Versiunea API", scopesAsked: "Permisiuni solicitate",
    copy: "Copiați", copied: "Copiat", adminOnly: "Doar administratorul conectează și deconectează LinkedIn.", going: "Trecem la LinkedIn…", confirming: "Finalizăm conectarea…",
    returned: { cancelled: "Conectarea a fost anulată pe LinkedIn.", expired: "Linkul de conectare a expirat — începeți din nou.", error: "LinkedIn a returnat o eroare — începeți din nou." },
    done: (name: string) => `Pagina «${name}» a fost conectată.`, checkedOk: "Conexiunea este în regulă.", statsDone: (n: number) => `Statistici actualizate: ${n}.`, disconnected: "LinkedIn a fost deconectat, tokenul a fost șters de pe server.",
  },
  links: {
    title: "Direct pe LinkedIn", page: "Pagina MEGAPARC", admin: "Administrarea paginii", inbox: "Mesajele paginii", analytics: "Analiza publicărilor", posts: "Publicate pe pagină", services: "Cereri Services (Permitted Services)",
    note: "Mesajele paginii și cererile nu se sincronizează: produsul LinkedIn aprobat nu are API pentru ele. Răspundeți pe LinkedIn; solicitarea pentru o proprietate se înregistrează în Commercial Desk.",
  },
  posts: {
    title: "Publicări", empty: "Încă nu există publicări.", create: "Publicare nouă", filter: { open: "În lucru", published: "Publicate", archived: "Arhivă", all: "Toate" },
    starter: "Adăugați planul inițial", starterNote: "Patru publicări MEGAPARC și Moscova 20, fiecare cu versiunile RO · RU · EN, imagine, etichete UTM și dată planificată. Se salvează ca ciorne; nimic nu se publică.",
    starterDone: (units: number, made: number, kept: number) => `Publicări în plan: ${units}; versiuni lingvistice create: ${made}${kept ? `, existau deja în plan: ${kept}` : ""}.`, starterBusy: "Se creează ciornele…",
  },
  status2: { draft: "Ciornă", review: "La aprobare", approved: "Aprobat", publishing: "Se publică", published: "Publicat", unknown: "Rezultat neconfirmat", rejected: "Returnat pentru revizuire", archived: "Arhivă" },
  objects: { brand: "Brandul MEGAPARC", "moscova-20": "Moscova 20" },
  act: {
    edit: "Modificați", submit: "Trimiteți la aprobare", approve: "Aprobați", reject: "Returnați pentru revizuire", rejectNote: "Ce trebuie corectat (opțional)", publish: "Publicați pe LinkedIn", publishLang: (l: string) => `Publicați versiunea ${l} pe LinkedIn`,
    publishAsk: (title: string) => `Publicați «${title}» pe pagina MEGAPARC de pe LinkedIn? Publicarea se face o singură dată — retrimiterea este blocată.`,
    copy: "Copiați textul", copied: "Text copiat", openPage: "Deschideți pagina", record: "Înregistrați adresa publicării", recordLabel: "Adresa publicării pe LinkedIn",
    recordHelp: "Copiați adresa publicării de pe pagina MEGAPARC: «…» → «Copiați linkul către publicare».", import: "Deja publicată — indicați adresa",
    reset: "Publicarea lipsește — înapoi la aprobate", resetAsk: "Ați verificat pagina MEGAPARC și publicarea nu există? Va reveni la aprobate și va putea fi publicată din nou.",
    archive: "În arhivă", remove: "Ștergeți", removeAsk: "Ștergeți publicarea nepublicată?", open: "Deschideți pe LinkedIn", stats: "Introduceți statistici", staleDone: "Sarcină îndeplinită",
    update: "Pregătiți actualizarea", cancel: "Anulați", save: "Salvați", saving: "Se salvează…", confirm: "Confirmați", close: "Închideți",
  },
  units: {
    rule: "O publicare = versiunile sale lingvistice RO · RU · EN. Fiecare versiune se aprobă separat; se publică versiunea aleasă, la apăsarea administratorului. Data este un plan, fără publicare automată.",
    versions: "Versiuni lingvistice", none: "fără versiune", untitled: "Publicare fără titlu", missing: (l: string) => `Versiunea ${l} nu există încă.`,
    addVersion: (l: string) => `Adăugați versiunea ${l}`, earlier: (n: number) => `Versiuni anterioare: ${n}`,
    planDate: "Data planificată", planChange: "Schimbați data", planSaved: "Data planificată a fost salvată pentru toate versiunile publicării.",
    m20Wait: "Moscova 20 se promovează după prima publicare corporativă MEGAPARC trimisă direct din Commercial Desk.",
    otherPublished: (l: string) => `Versiunea ${l} a acestei publicări este deja publicată — această versiune va apărea ca o postare separată.`,
  },
  card: {
    planned: "Plan", noPlan: "Fără dată", link: "Link cu UTM", noLink: "Fără link", created: "A pregătit", approved: "A aprobat", published: "A publicat",
    via: { api: "din Commercial Desk", manual: "manual", external: "în afara Commercial Desk" }, lastError: (code: string) => `Răspunsul LinkedIn: ${code}`,
    stale: (fields: string) => `Datele proprietății pe site s-au schimbat (${fields}). LinkedIn nu actualizează automat ce este publicat — pregătiți o publicare actualizată.`,
    staleClosed: "Sarcina de actualizare a fost închisă", changedAfter: "Textul a fost modificat după aprobare — este nevoie de o nouă aprobare.",
    manual: "Publicare manuală: copiați textul, publicați-l pe pagina MEGAPARC cu imaginea, apoi înregistrați adresa publicării.",
    unknown: "LinkedIn nu a confirmat rezultatul. Nu există repetare automată: verificați pagina MEGAPARC și înregistrați adresa sau readuceți publicarea la aprobate.",
    urn: "ID-ul postării LinkedIn", image: "Imagine", replaces: "Actualizarea unei publicări anterioare", series: "Publicare",
  },
  facts: { area: "suprafața", monthly: "suma lunară", rates: "tarifele", availability: "disponibilitatea" },
  editor: {
    create: "Publicare LinkedIn nouă", edit: "Publicare LinkedIn", object: "Despre ce este publicarea", lang: "Limba", series: "Codul publicării", seriesHelp: "Comun pentru versiunile RO · RU · EN ale aceleiași publicări: litere latine, cifre și «-».",
    title: "Denumire internă", text: "Textul publicării", count: (n: number, max: number) => `${n} din ${max}`, link: "Link către site", linkNone: "Fără link",
    linkTitle: "Titlul linkului (pentru o publicare fără imagine)", media: "Imagine", mediaNone: "Fără imagine", alt: "Descrierea imaginii (alt)",
    planned: "Data din plan", time: "Ora", facts: "Datele proprietății", insertFacts: "Inserați datele de pe site", factsNote: "Suprafața și tarifele se iau de pe site-ul MEGAPARC; pentru LinkedIn nu se stabilesc prețuri și suprafețe separate.",
    factsSaved: (stamp: string) => `Instantaneu al datelor site-ului: ${stamp}`, noFacts: "Pe site nu sunt publicate cifre ale proprietății.",
    rule: "Acum se promovează doar brandul MEGAPARC și Moscova 20. Promovarea plătită nu se folosește.", hashtags: "Hashtagurile — cu #, de exemplu #MEGAPARC. LinkedIn limitează textul la 3 000 de caractere.",
    utm: "Marcajele de sursă LinkedIn se adaugă automat la link.",
    approvalNote: "După modificarea textului, o publicare aprobată revine la ciorne.", saved: "Salvat.",
  },
  pages: { home: "Pagina principală", m20: "Moscova 20 — pagina proprietății", tour: "Moscova 20 — tur 360° și film", leasing: "Închiriere — spații disponibile", offer: "Propuneți o proprietate sau un teren", about: "Despre companie", contact: "Contacte" },
  plan: { title: "Plan de conținut", empty: "Încă nu există publicări în plan.", week: (from: string) => `Săptămâna din ${from}`, noDate: "Fără dată", single: "Publicare separată", languages: "Versiuni" },
  effect: {
    title: "Eficiența LinkedIn", none: "—", refresh: "Actualizați statisticile din LinkedIn", published: "Publicate", withStats: "Cu statistici",
    stat: { impressions: "Afișări", reach: "Acoperire", clicks: "Clicuri", reactions: "Reacții", comments: "Comentarii", reposts: "Redistribuiri" }, engagement: "Implicare",
    funnel: "Pâlnia comercială din LinkedIn", step: { enquiries: "Solicitări", qualified: "Calificate", viewings: "Vizionări", negotiations: "Negocieri", contracts: "Contracte", spend: "Cheltuieli", cac: "CAC", romi: "ROMI" },
    funnelNote: "Solicitările de pe site nu păstrează încă sursa UTM, de aceea contribuția LinkedIn la pâlnie nu se măsoară și este marcată «—», nu zero. Promovarea plătită nu se folosește — nu există cheltuieli în date.",
    perPost: "Pe publicări", source: { api: "din LinkedIn", manual: "manual" }, readAt: (stamp: string) => `date la ${stamp}`,
    manualTitle: "Statistici din analiza paginii", manualNote: "Cifre din analiza LinkedIn; un câmp gol rămâne «—».",
    keep: "Doar statistici agregate ale paginii; se afișează pentru ultimul an. Datele membrilor LinkedIn nu se transferă în CRM.",
  },
  overview: {
    channels: "Canale", open: "Deschideți", attention: "Necesită atenție", calm: "Totul în regulă: nu există sarcini deschise pentru LinkedIn.",
    review: (n: number) => `La aprobare: ${n}`, approved: (n: number) => `Aprobate, așteaptă publicarea: ${n}`, stale: (n: number) => `De actualizat ce este publicat: ${n}`, unknown: (n: number) => `Rezultat neconfirmat: ${n}`,
    expiring: "Accesul LinkedIn expiră curând", next: "Următoarea din plan", none: "—",
    ads: { adverts: "Anunțuri în cont", active: "Active efectiv", state: "Starea", off: "Canal indisponibil" }, li: { published: "Publicate", drafts: "În lucru", planned: "În plan" },
  },
  history: { title: "Istoricul LinkedIn", empty: "Încă nu există modificări." },
  refusal: {
    brand_test_first: "Moscova 20 se publică după prima publicare corporativă trimisă direct din Commercial Desk", series_object: "publicarea se referă la altă proprietate — versiunile unei publicări sunt despre aceeași proprietate",
    linkedin_disabled: "Publicarea directă este oprită — funcționează modul manual", linkedin_not_configured: "aplicația LinkedIn nu este configurată pe server", linkedin_not_connected: "pagina LinkedIn nu este conectată",
    linkedin_expired: "accesul LinkedIn a expirat — reconectați pagina", linkedin_role_lost: "contul conectat nu are rol de administrator al paginii — reconectați", linkedin_scope: "LinkedIn nu a acordat permisiunea necesară",
    linkedin_redirect: "Redirect URI nu este configurat", linkedin_no_pending: "conectarea nu a început sau s-a încheiat deja — începeți din nou", linkedin_code_expired: "timpul de confirmare a expirat — începeți conectarea din nou",
    linkedin_cancelled: "conectarea a fost anulată pe LinkedIn", linkedin_refused: "LinkedIn a refuzat cererea", linkedin_unknown: "LinkedIn nu a confirmat rezultatul — nu va exista o repetare automată",
    linkedin_not_page_admin: "acest cont LinkedIn nu are rol de administrator al paginii MEGAPARC", linkedin_role_unread: "LinkedIn nu a comunicat rolul pe pagină", linkedin_unreadable: "LinkedIn a returnat un răspuns incomplet",
    linkedin_image: "LinkedIn nu a acceptat imaginea", linkedin_stats: "LinkedIn nu a furnizat statisticile", linkedin_comments_off: "comentariile nu fac parte din accesul aprobat", image_format: "publicarea directă necesită o imagine JPEG sau PNG de pe site",
    image_size: "imaginea depășește 8 MB", site_url: "adresa site-ului nu este configurată pe server", object_not_promoted: "această proprietate nu se promovează acum", series_exists: "versiunea acestei publicări în această limbă există deja",
    text_too_long: "textul depășește 3 000 de caractere", link: "linkul — doar o pagină a site-ului MEGAPARC", media: "imaginea — doar un fișier al site-ului MEGAPARC", media_mix: "videoclipul se publică fără alte imagini",
    planned: "verificați data din plan", series: "codul publicării — litere latine, cifre și «-»", lang: "alegeți limba", object: "alegeți proprietatea", offer: "o publicare de brand nu are ofertă",
    post_status: "statusul publicării s-a schimbat deja — actualizați datele", post_locked: "o publicare publicată nu se modifică — pregătiți o actualizare", post_published: "o publicare publicată nu se șterge — doar arhivă",
    post_not_approved: "textul a fost modificat după aprobare — este nevoie de o nouă aprobare", post_empty: "textul publicării este gol", video_manual: "videoclipul se publică manual", post_url: "este nevoie de adresa publicării linkedin.com",
    posts_full: "s-a atins limita de publicări — mutați-le pe cele vechi în arhivă", stats: "statisticile — numere întregi", fields: "nu s-a ales ce date sunt depășite", state: "înregistrarea s-a schimbat simultan — reîncercați",
    forbidden: "rolul dumneavoastră nu are acest drept", step_up: "este nevoie de confirmare cu codul din Telegram", session: "sesiunea s-a încheiat — autentificați-vă din nou", not_found: "înregistrarea nu a fost găsită", offline: "nu există conexiune cu serverul", server: "eroare de server",
  },
  failed: (what: string) => `Nu s-a efectuat: ${what}.`,
};

const en: LiText = {
  sections: { overview: "Overview", "999": "999.md", linkedin: "LinkedIn", plan: "Content plan", effect: "Promotion performance" },
  sectionsLabel: "Promotion sections",
  lead: {
    overview: "MEGAPARC's promotion channels in one place: connection state, posts and what needs attention.",
    linkedin: "MEGAPARC's LinkedIn Page: connection, posts, approval and the manual mode. The MEGAPARC brand and Moscova 20 are promoted now.",
    plan: "Posts by date. One publication = its RO · RU · EN versions. The date is a plan: a post is published only when an administrator presses the button.",
    effect: "LinkedIn post statistics and the channel's share of the commercial funnel. A figure that does not exist is shown as “—”, never as zero.",
  },
  loading: "Loading LinkedIn…", retry: "Retry", refresh: "Refresh",
  error: (code: string) => (code === "not_found" ? "The server does not support LinkedIn yet." : code === "forbidden" ? "Your role has no access to this section." : `The section did not load (${code}).`),
  demo: "Demonstration: LinkedIn is not connected here and nothing is saved. Below is the starter content plan, for viewing.",
  status: { not_configured: "Not configured", disabled: "Manual mode", not_connected: "Not connected", connected: "Connected", expiring: "Access expires soon", expired: "Access expired", role_lost: "No Page role" },
  statusNote: {
    not_configured: "The Client ID or Client Secret of the “MEGAPARC Commercial Desk” app is not set on the server. The manual mode works.",
    disabled: "Direct publishing from the Commercial Desk is off until LinkedIn approves access. Manual mode: copy the text, post it on the MEGAPARC Page and record the post’s address.",
    not_connected: "The API is allowed; the Page is not connected yet. A Commercial Desk administrator who is also an administrator of the MEGAPARC LinkedIn Page connects it.",
    connected: "The Page is connected through LinkedIn’s official API. A post is published only when an administrator presses the button, once.",
    expiring: "LinkedIn access expires soon. Reconnect the Page in good time — publishing and statistics will stop.",
    expired: "LinkedIn access has expired. Reconnect the Page; the manual mode works until then.",
    role_lost: "The connecting account no longer holds the Page administrator role, or access was revoked on LinkedIn. Reconnect the Page.",
  },
  conn: {
    title: "LinkedIn connection", modeLabel: "Mode", mode: { api: "Direct publishing", manual: "Manual mode" }, page: "Page", connectedBy: "Connected by", connectedAt: "Connected", expires: "Access until",
    refreshable: "renews automatically", scopes: "Permissions", missing: "Not granted", checked: "Last check",
    check: { ok: "fine", role_lost: "no Page role", revoked: "access revoked" }, checkUnread: "LinkedIn did not answer",
    connect: "Connect the Page", reconnect: "Reconnect", checkNow: "Check the connection", disconnect: "Disconnect",
    disconnectAsk: "Disconnect LinkedIn? The token will be removed from the server; posts and history stay. Only an administrator can connect again.",
    statsNow: "Refresh statistics", setup: "LinkedIn app settings", redirect: "Redirect URI", version: "API version", scopesAsked: "Requested permissions",
    copy: "Copy", copied: "Copied", adminOnly: "Only an administrator connects and disconnects LinkedIn.", going: "Opening LinkedIn…", confirming: "Completing the connection…",
    returned: { cancelled: "The connection was cancelled on LinkedIn.", expired: "The connection link has expired — start again.", error: "LinkedIn returned an error — start again." },
    done: (name: string) => `The Page “${name}” is connected.`, checkedOk: "The connection is fine.", statsDone: (n: number) => `Statistics refreshed: ${n}.`, disconnected: "LinkedIn disconnected; the token was removed from the server.",
  },
  links: {
    title: "Straight to LinkedIn", page: "MEGAPARC Page", admin: "Page administration", inbox: "Page messages", analytics: "Post analytics", posts: "Published on the Page", services: "Services requests (Permitted Services)",
    note: "Page messages and requests are not synchronised: the approved LinkedIn product has no API for them. Reply on LinkedIn; record a property enquiry in the Commercial Desk.",
  },
  posts: {
    title: "Posts", empty: "No posts yet.", create: "New post", filter: { open: "In progress", published: "Published", archived: "Archive", all: "All" },
    starter: "Add the starter plan", starterNote: "Four MEGAPARC and Moscova 20 publications, each with its RO · RU · EN versions, an image, UTM tags and a plan date. Saved as drafts; nothing is published.",
    starterDone: (units: number, made: number, kept: number) => `Publications in the plan: ${units}; language versions created: ${made}${kept ? `, already in the plan: ${kept}` : ""}.`, starterBusy: "Creating drafts…",
  },
  status2: { draft: "Draft", review: "Awaiting approval", approved: "Approved", publishing: "Publishing", published: "Published", unknown: "Outcome not confirmed", rejected: "Returned for changes", archived: "Archive" },
  objects: { brand: "MEGAPARC brand", "moscova-20": "Moscova 20" },
  act: {
    edit: "Edit", submit: "Send for approval", approve: "Approve", reject: "Return for changes", rejectNote: "What to fix (optional)", publish: "Publish on LinkedIn", publishLang: (l: string) => `Publish the ${l} version on LinkedIn`,
    publishAsk: (title: string) => `Publish “${title}” on the MEGAPARC LinkedIn Page? A post is published once — sending it again is blocked.`,
    copy: "Copy the text", copied: "Text copied", openPage: "Open the Page", record: "Record the post’s address", recordLabel: "Address of the LinkedIn post",
    recordHelp: "Copy the post’s address on the MEGAPARC Page: “…” → “Copy link to post”.", import: "Already published — enter the address",
    reset: "No post on the Page — back to approved", resetAsk: "Have you checked the MEGAPARC Page and the post is not there? It returns to approved and can be published again.",
    archive: "Archive", remove: "Delete", removeAsk: "Delete the unpublished post?", open: "Open on LinkedIn", stats: "Enter statistics", staleDone: "Task done",
    update: "Prepare an update", cancel: "Cancel", save: "Save", saving: "Saving…", confirm: "Confirm", close: "Close",
  },
  units: {
    rule: "One publication = its RO · RU · EN language versions. Each version is approved on its own; the chosen version is published on an administrator's press. The date is a plan, never an automatic publication.",
    versions: "Language versions", none: "no version", untitled: "Untitled publication", missing: (l: string) => `There is no ${l} version yet.`,
    addVersion: (l: string) => `Add the ${l} version`, earlier: (n: number) => `Earlier versions: ${n}`,
    planDate: "Plan date", planChange: "Change the date", planSaved: "The plan date is saved for every version of the publication.",
    m20Wait: "Moscova 20 is promoted after the first MEGAPARC corporate post sent directly from the Commercial Desk.",
    otherPublished: (l: string) => `The ${l} version of this publication is already published — this version will be a separate post.`,
  },
  card: {
    planned: "Plan", noPlan: "No date", link: "Link with UTM", noLink: "No link", created: "Prepared by", approved: "Approved by", published: "Published by",
    via: { api: "from the Commercial Desk", manual: "manually", external: "outside the Commercial Desk" }, lastError: (code: string) => `LinkedIn answered: ${code}`,
    stale: (fields: string) => `The property’s data on the website changed (${fields}). LinkedIn does not update published posts by itself — prepare an updated post.`,
    staleClosed: "The update task was closed", changedAfter: "The text changed after approval — a new approval is needed.",
    manual: "Manual publishing: copy the text, post it on the MEGAPARC Page with the image, then record the post’s address.",
    unknown: "LinkedIn did not confirm the outcome. There is no automatic retry: check the MEGAPARC Page and record the address, or return the post to approved.",
    urn: "LinkedIn post ID", image: "Image", replaces: "Update of an earlier post", series: "Publication",
  },
  facts: { area: "area", monthly: "monthly amount", rates: "rates", availability: "availability" },
  editor: {
    create: "New LinkedIn post", edit: "LinkedIn post", object: "What the post is about", lang: "Language", series: "Publication code", seriesHelp: "Shared by the RO · RU · EN versions of one publication: Latin letters, digits and “-”.",
    title: "Internal name", text: "Post text", count: (n: number, max: number) => `${n} of ${max}`, link: "Website link", linkNone: "No link",
    linkTitle: "Link title (for a post without an image)", media: "Image", mediaNone: "No image", alt: "Image description (alt)",
    planned: "Plan date", time: "Time", facts: "Property data", insertFacts: "Insert the website’s data", factsNote: "Area and rates come from the MEGAPARC website; no separate prices or areas are set for LinkedIn.",
    factsSaved: (stamp: string) => `Snapshot of the website data: ${stamp}`, noFacts: "The website publishes no figures for this property.",
    rule: "Only the MEGAPARC brand and Moscova 20 are promoted now. Paid promotion is not used.", hashtags: "Hashtags with #, e.g. #MEGAPARC. LinkedIn limits the text to 3,000 characters.",
    utm: "LinkedIn source labels are added to the link automatically.",
    approvalNote: "Once its text changes, an approved post returns to drafts.", saved: "Saved.",
  },
  pages: { home: "Home", m20: "Moscova 20 — property page", tour: "Moscova 20 — 360° tour and film", leasing: "Leasing — available space", offer: "Offer a property or land", about: "About", contact: "Contact" },
  plan: { title: "Content plan", empty: "No posts in the plan yet.", week: (from: string) => `Week of ${from}`, noDate: "No date", single: "Single post", languages: "Versions" },
  effect: {
    title: "LinkedIn performance", none: "—", refresh: "Refresh statistics from LinkedIn", published: "Published", withStats: "With statistics",
    stat: { impressions: "Impressions", reach: "Reach", clicks: "Clicks", reactions: "Reactions", comments: "Comments", reposts: "Reposts" }, engagement: "Engagement",
    funnel: "Commercial funnel from LinkedIn", step: { enquiries: "Enquiries", qualified: "Qualified", viewings: "Viewings", negotiations: "Negotiations", contracts: "Contracts", spend: "Spend", cac: "CAC", romi: "ROMI" },
    funnelNote: "Website enquiries do not keep their UTM source yet, so LinkedIn’s share of the funnel is not measured and is shown as “—”, not zero. Paid promotion is not used — there is no spend in the data.",
    perPost: "By post", source: { api: "from LinkedIn", manual: "manual" }, readAt: (stamp: string) => `data as of ${stamp}`,
    manualTitle: "Statistics from the Page analytics", manualNote: "Figures from LinkedIn analytics; an empty field stays “—”.",
    keep: "Aggregated Page statistics only, shown for the last year. LinkedIn members’ data is never moved into the CRM.",
  },
  overview: {
    channels: "Channels", open: "Open", attention: "Needs attention", calm: "All clear: no open LinkedIn tasks.",
    review: (n: number) => `Awaiting approval: ${n}`, approved: (n: number) => `Approved, waiting to be published: ${n}`, stale: (n: number) => `Published posts to update: ${n}`, unknown: (n: number) => `Outcome not confirmed: ${n}`,
    expiring: "LinkedIn access expires soon", next: "Next in the plan", none: "—",
    ads: { adverts: "Adverts on the account", active: "Actually active", state: "State", off: "Channel unavailable" }, li: { published: "Published", drafts: "In progress", planned: "In the plan" },
  },
  history: { title: "LinkedIn history", empty: "No changes yet." },
  refusal: {
    brand_test_first: "Moscova 20 is published after the first corporate post sent directly from the Commercial Desk", series_object: "the publication has another object — the versions of one publication are about one object",
    linkedin_disabled: "direct publishing is off — the manual mode works", linkedin_not_configured: "the LinkedIn app is not configured on the server", linkedin_not_connected: "the LinkedIn Page is not connected",
    linkedin_expired: "LinkedIn access has expired — reconnect the Page", linkedin_role_lost: "the connected account has no Page administrator role — reconnect", linkedin_scope: "LinkedIn did not grant the needed permission",
    linkedin_redirect: "the Redirect URI is not configured", linkedin_no_pending: "no connection was started, or it is already complete — start again", linkedin_code_expired: "the confirmation time ran out — start the connection again",
    linkedin_cancelled: "the connection was cancelled on LinkedIn", linkedin_refused: "LinkedIn refused the request", linkedin_unknown: "LinkedIn did not confirm the outcome — there will be no automatic retry",
    linkedin_not_page_admin: "this LinkedIn account is not an administrator of the MEGAPARC Page", linkedin_role_unread: "LinkedIn did not report the Page role", linkedin_unreadable: "LinkedIn returned an incomplete answer",
    linkedin_image: "LinkedIn did not accept the image", linkedin_stats: "LinkedIn did not return statistics", linkedin_comments_off: "comments are not part of the approved access", image_format: "direct publishing needs a JPEG or PNG image from the website",
    image_size: "the image is over 8 MB", site_url: "the website address is not configured on the server", object_not_promoted: "this property is not promoted now", series_exists: "this publication already has a version in this language",
    text_too_long: "the text is over 3,000 characters", link: "the link — only a page of the MEGAPARC website", media: "the image — only a file of the MEGAPARC website", media_mix: "a video is posted without other images",
    planned: "check the plan date", series: "the publication code — Latin letters, digits and “-”", lang: "choose a language", object: "choose a property", offer: "a brand post has no offer",
    post_status: "the post’s status has already changed — refresh", post_locked: "a published post cannot be changed — prepare an update", post_published: "a published post is not deleted — archive only",
    post_not_approved: "the text changed after approval — a new approval is needed", post_empty: "the post text is empty", video_manual: "a video is posted manually", post_url: "a linkedin.com post address is needed",
    posts_full: "the post limit is reached — archive older posts", stats: "statistics — whole numbers", fields: "no outdated data selected", state: "the record changed at the same time — try again",
    forbidden: "your role does not have this right", step_up: "a Telegram code confirmation is needed", session: "the session has ended — sign in again", not_found: "record not found", offline: "no connection to the server", server: "server error",
  },
  failed: (what: string) => `Not done: ${what}.`,
};

const TEXT: Record<DeskLang, LiText> = { ro, ru, en };
export const useLiText = () => TEXT[useDeskLang()];

/** a server journal line of the LinkedIn channel (server/assistant/src/visits/linkedin.ts writes them in Russian) in the interface language */
const PHRASES: Record<string, [string, string]> = {
  "создана": ["creată", "created"], "создана (обновление ранее опубликованной)": ["creată (actualizarea uneia publicate anterior)", "created (update of an earlier post)"],
  "изменена": ["modificată", "edited"], "изменена — одобрение снято": ["modificată — aprobarea retrasă", "edited — approval withdrawn"], "удалена (не публиковалась)": ["ștearsă (nu a fost publicată)", "deleted (never published)"],
  "отправлена на согласование": ["trimisă la aprobare", "sent for approval"], "одобрена": ["aprobată", "approved"], "возвращена на доработку": ["returnată pentru revizuire", "returned for changes"],
  "перенесена в архив": ["mutată în arhivă", "archived"], "задача на обновление закрыта": ["sarcina de actualizare închisă", "update task closed"], "публикуется через API": ["se publică prin API", "publishing via API"],
  "опубликована на странице через API": ["publicată pe pagină prin API", "published on the Page via API"], "отмечена как опубликованная вручную": ["marcată ca publicată manual", "marked as published manually"],
  "внесена: опубликована вне Commercial Desk": ["înregistrată: publicată în afara Commercial Desk", "recorded: published outside the Commercial Desk"],
  "после проверки страницы публикации нет — возвращена в одобренные": ["după verificarea paginii publicarea lipsește — readusă la aprobate", "not on the Page after a check — returned to approved"],
  "статистика внесена вручную (из аналитики страницы)": ["statistici introduse manual (din analiza paginii)", "statistics entered manually (from the Page analytics)"],
  "страница ответила на комментарий": ["pagina a răspuns la un comentariu", "the Page replied to a comment"],
  "результат публикации неизвестен — проверьте страницу LinkedIn": ["rezultatul publicării este necunoscut — verificați pagina LinkedIn", "the outcome is unknown — check the LinkedIn Page"],
  "начато подключение страницы": ["a început conectarea paginii", "Page connection started"], "подключение отключено; токен удалён с сервера": ["conexiunea oprită; tokenul șters de pe server", "disconnected; the token removed from the server"],
  "подключение отклонено: у этого аккаунта нет роли администратора страницы MEGAPARC": ["conectare refuzată: acest cont nu are rol de administrator al paginii MEGAPARC", "connection refused: this account is not an administrator of the MEGAPARC Page"],
  "подключение в порядке": ["conexiunea este în regulă", "the connection is fine"], "у подключившего аккаунта больше нет роли администратора страницы": ["contul conectat nu mai are rol de administrator al paginii", "the connecting account no longer holds the Page administrator role"],
  "доступ отозван на LinkedIn": ["acces revocat pe LinkedIn", "access revoked on LinkedIn"], "LinkedIn не ответил": ["LinkedIn nu a răspuns", "LinkedIn did not answer"],
};
const FACT_WORDS: Record<string, [string, string]> = { "площадь": ["suprafața", "area"], "месячная сумма": ["suma lunară", "monthly amount"], "ставки": ["tarifele", "rates"], "доступность": ["disponibilitatea", "availability"] };
function phrase(text: string, lang: DeskLang): string {
  if (lang === "ru") return text;
  const i = lang === "ro" ? 0 : 1;
  if (PHRASES[text]) return PHRASES[text][i];
  let m = text.match(/^данные устарели \((.+)\) — задача на обновление$/);
  if (m) return `${["datele sunt depășite", "the data is outdated"][i]} (${m[1].split(", ").map((w) => FACT_WORDS[w]?.[i] ?? w).join(", ")}) — ${["sarcină de actualizare", "update task"][i]}`;
  m = text.match(/^LinkedIn отклонил публикацию \((.+)\)$/);
  if (m) return `${["LinkedIn a refuzat publicarea", "LinkedIn refused the post"][i]} (${m[1]})`;
  return text;
}
export function journal(text: string | null, lang: DeskLang): string {
  if (!text) return "";
  if (lang === "ru") return text;
  const i = lang === "ro" ? 0 : 1;
  let m = text.match(/^LinkedIn · публикация «(.+)» \(([A-Z]{2})\): ([\s\S]+)$/);
  if (m) return `LinkedIn · ${["publicarea", "post"][i]} «${m[1]}» (${m[2]}): ${phrase(m[3], lang)}`;
  m = text.match(/^LinkedIn · страница «(.+)» подключена; доступ до (.+)$/);
  if (m) return `LinkedIn · ${["pagina", "Page"][i]} «${m[1]}» ${["conectată; acces până la", "connected; access until"][i]} ${m[2]}`;
  m = text.match(/^LinkedIn · доступ продлён до (.+)$/);
  if (m) return `LinkedIn · ${["acces prelungit până la", "access renewed until"][i]} ${m[1]}`;
  m = text.match(/^LinkedIn · подключение не выполнено: роль на странице не прочитана \((.+)\)$/);
  if (m) return `LinkedIn · ${["conectare neefectuată: rolul pe pagină nu a fost citit", "connection not completed: the Page role was not read"][i]} (${m[1]})`;
  m = text.match(/^LinkedIn · статистика публикаций обновлена \((\d+)\)$/);
  if (m) return `LinkedIn · ${["statistici actualizate", "statistics refreshed"][i]} (${m[1]})`;
  m = text.match(/^LinkedIn · проверка: (.+)$/);
  if (m) return `LinkedIn · ${["verificare", "check"][i]}: ${phrase(m[1], lang)}`;
  m = text.match(/^LinkedIn · ([\s\S]+)$/);
  if (m) return `LinkedIn · ${phrase(m[1], lang)}`;
  return text;
}
