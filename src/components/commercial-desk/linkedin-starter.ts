/**
 * COMMERCIAL DESK — the starter content plan of the LinkedIn channel (OWNER, 09.12.2026: «Подготовить в Commercial Desk первые четыре
 * публикации LinkedIn на EN / RO / RU с фирменными изображениями, UTM-метками и контент-планом. Сохранить их как черновики, без публикации.»).
 * Four publications × RO · RU · EN = twelve drafts, created through the server's ordinary «create» (promo.prepare) — the series code makes the
 * press idempotent (the server refuses a second version of a series in one language). Only the MEGAPARC brand and Moscova 20; Moscova 9 and
 * Dacia 31 are not promoted. The Moscova 20 figures are never typed here: they are the website's own (DeskProperty → area, rates,
 * availability), inserted at creation and kept as the post's facts snapshot. The images are the site's own JPEGs (public/assets/linkedin:
 * a real site photograph or the graphite relief of the OWNER-approved Page cover, with the approved white wordmark) — never a webp, which
 * LinkedIn's upload refuses. Publication 01 is the brand post reserved for the production end-to-end test after LinkedIn's approval.
 */
export type StarterLang = "ro" | "ru" | "en";
/** the website's figures of the promoted unit, in the language of the post (null when the site publishes none) */
export type StarterFacts = { area: string | null; availability: string | null; rates: string[] };
export type StarterPost = {
  series: string; object: "brand" | "moscova-20"; planned: string; link: Record<StarterLang, string>; media: { src: string; alt: Record<StarterLang, string> };
  title: Record<StarterLang, string>; text: (lang: StarterLang, facts: StarterFacts) => string; needsFacts: boolean;
};

const N = " ";
const ratesBlock = (lines: string[], head: string) => (lines.length ? `${head}\n${lines.map((line) => `· ${line}`).join("\n")}` : "");
const join = (...parts: string[]) => parts.filter(Boolean).join("\n\n");

export const STARTER: StarterPost[] = [
  {
    series: "mp-brand-01", object: "brand", planned: "2026-12-16 10:00", needsFacts: false,
    link: { ro: "/", ru: "/ru/", en: "/en/" },
    media: { src: "/assets/linkedin/megaparc-li-01-brand.jpg", alt: { ro: "Sigla MEGAPARC pe un relief arhitectural grafit", ru: "Логотип MEGAPARC на графитовом архитектурном рельефе", en: "The MEGAPARC logo over a graphite architectural relief" } },
    title: { ro: "MEGAPARC · prezentare", ru: "MEGAPARC · знакомство", en: "MEGAPARC · introduction" },
    text: (lang) => ({
      ru: join(
        "MEGAPARC — инвестиции в недвижимость, девелопмент и аренда.",
        `Мы покупаем здания и землю, развиваем собственные проекты и сдаём в аренду коммерческие площади, которыми владеем. MEGAPARC основана в 2005${N}году; предпринимательская история группы началась в 1991${N}году. Площадь действующих объектов — 10${N}939${N}м².`,
        "На этой странице — наши объекты, свободные помещения и новости проектов в Кишинэу.",
        "#MEGAPARC #недвижимость #Кишинэу",
      ),
      ro: join(
        "MEGAPARC — investiții imobiliare, dezvoltare și închiriere.",
        `Cumpărăm clădiri și terenuri, dezvoltăm proiecte proprii și închiriem spațiile comerciale pe care le deținem. MEGAPARC a fost fondată în 2005; istoria antreprenorială a grupului a început în 1991. Suprafața imobilelor în exploatare — 10${N}939${N}m².`,
        "Pe această pagină publicăm proprietățile noastre, spațiile disponibile și noutățile proiectelor din Chișinău.",
        "#MEGAPARC #imobiliare #Chișinău",
      ),
      en: join(
        "MEGAPARC — real estate investment, development and leasing.",
        "We acquire buildings and land, develop our own projects and lease the commercial space we own. MEGAPARC was founded in 2005; the group’s entrepreneurial history began in 1991. Operating property area: 10,939 m².",
        "On this page we share our properties, available space and project news from Chișinău.",
        "#MEGAPARC #RealEstate #Chisinau",
      ),
    })[lang],
  },
  {
    series: "m20-available-01", object: "moscova-20", planned: "2026-12-18 10:00", needsFacts: true,
    link: { ro: "/projects/moscova-20/", ru: "/ru/projects/moscova-20/", en: "/en/projects/moscova-20/" },
    media: { src: "/assets/linkedin/megaparc-li-02-moscova-20.jpg", alt: { ro: "Moscova 20: intrarea și vitrinele spre bulevard", ru: "Moscova 20: вход и витрины на бульвар", en: "Moscova 20: the entrance and the shopfronts to the boulevard" } },
    title: { ro: "Moscova 20 · spațiu disponibil", ru: "Moscova 20 · свободное помещение", en: "Moscova 20 · space available" },
    text: (lang, f) => ({
      ru: join(
        `Moscova 20 — коммерческое помещение первой линии в Кишинэу${f.availability ? `. ${f.availability}` : ""}.`,
        `${f.area ? `${f.area} на двух уровнях` : "Два уровня"}: первый этаж с витринами на бульвар Москова и нижний уровень. Рышкань, пересечение бул.${N}Москова и ул.${N}Матей Басараб.`,
        ratesBlock(f.rates, "Ставки аренды, без НДС:"),
        "Основа для вашего бизнеса уже создана: отопление, кондиционирование, инженерные подключения и базовые отделочные поверхности предусмотрены. До согласования коммерческих условий проверяем техническую реализуемость вашей концепции.",
        "Планы, фотографии и запись на просмотр — на странице объекта.",
        "#MEGAPARC #Moscova20 #коммерческаянедвижимость",
      ),
      ro: join(
        `Moscova 20 — spațiu comercial pe bulevardul Moscova în Chișinău${f.availability ? `. ${f.availability}` : ""}.`,
        `${f.area ? `${f.area} pe două niveluri` : "Două niveluri"}: parterul cu vitrine spre bulevardul Moscova și nivelul inferior. Râșcani, intersecția bd.${N}Moscova cu str.${N}Matei Basarab.`,
        ratesBlock(f.rates, "Tarife de închiriere, fără TVA:"),
        "Baza pentru afacerea dumneavoastră este deja pregătită: încălzirea, climatizarea, racordurile inginerești și finisajele de bază sunt prevăzute. Înainte de a discuta condițiile comerciale, verificăm fezabilitatea tehnică a conceptului dumneavoastră.",
        "Planuri, fotografii și programarea unei vizite — pe pagina proprietății.",
        "#MEGAPARC #Moscova20 #imobiliarecomerciale",
      ),
      en: join(
        `Moscova 20 — commercial space on Moscova Boulevard in Chișinău${f.availability ? `. ${f.availability}` : ""}.`,
        `${f.area ? `${f.area} on two levels` : "Two levels"}: a ground floor with shopfronts to Moscova Boulevard and a lower ground floor. Rîșcani, at the intersection of Moscova Boulevard and Matei Basarab Street.`,
        ratesBlock(f.rates, "Rental rates, excl. VAT:"),
        "The foundation for your business is already in place: heating, air conditioning, engineering connections and basic finishes are provided. Before commercial terms are discussed, we check the technical feasibility of your concept.",
        "Plans, photographs and viewing requests — on the property page.",
        "#MEGAPARC #Moscova20 #CommercialRealEstate",
      ),
    })[lang],
  },
  {
    series: "m20-tour-01", object: "moscova-20", planned: "2026-12-22 10:00", needsFacts: true,
    link: { ro: "/leasing/moscova-20/tour/", ru: "/ru/leasing/moscova-20/tour/", en: "/en/leasing/moscova-20/tour/" },
    media: { src: "/assets/linkedin/megaparc-li-03-moscova-20-tour.jpg", alt: { ro: "Moscova 20: sala de la parter", ru: "Moscova 20: зал первого этажа", en: "Moscova 20: the ground-floor hall" } },
    title: { ro: "Moscova 20 · tur 360° și film", ru: "Moscova 20 · 360° тур и фильм", en: "Moscova 20 · 360° tour and film" },
    text: (lang, f) => ({
      ru: join(
        "Посмотрите Moscova 20 до визита.",
        `Тур 360° показывает помещение, вход и окружение объекта на бульваре Москова; рядом — фильм о Moscova 20.${f.area ? ` ${f.area}${f.availability ? ` · ${f.availability.toLowerCase()}` : ""}.` : ""}`,
        "Если формат подходит, запланируйте просмотр на странице объекта — посмотрите пространство лично.",
        "#MEGAPARC #Moscova20 #Кишинэу",
      ),
      ro: join(
        "Vedeți Moscova 20 înainte de vizită.",
        `Turul 360° arată spațiul, intrarea și împrejurimile proprietății de pe bulevardul Moscova; alături — filmul despre Moscova 20.${f.area ? ` ${f.area}${f.availability ? ` · ${f.availability.toLowerCase()}` : ""}.` : ""}`,
        "Dacă formatul vi se potrivește, programați o vizită pe pagina proprietății — vedeți spațiul personal.",
        "#MEGAPARC #Moscova20 #Chișinău",
      ),
      en: join(
        "See Moscova 20 before you visit.",
        `The 360° tour shows the space, the entrance and the surroundings of the property on Moscova Boulevard; beside it, a film about Moscova 20.${f.area ? ` ${f.area}${f.availability ? ` · ${f.availability.toLowerCase()}` : ""}.` : ""}`,
        "If the format fits, schedule a viewing on the property page and see the space in person.",
        "#MEGAPARC #Moscova20 #Chisinau",
      ),
    })[lang],
  },
  {
    series: "mp-offer-01", object: "brand", planned: "2027-01-13 10:00", needsFacts: false,
    link: { ro: "/offer/", ru: "/ru/offer/", en: "/en/offer/" },
    media: { src: "/assets/linkedin/megaparc-li-04-offer.jpg", alt: { ro: "Vedere aeriană a unui proiect de dezvoltare MEGAPARC pe malul lacului", ru: "Проект развития MEGAPARC на берегу озера, вид сверху", en: "Aerial view of a MEGAPARC development project on the lakeshore" } },
    title: { ro: "Propuneți o proprietate sau un teren", ru: "Предложите объект или землю", en: "Offer a property or land" },
    text: (lang) => ({
      ru: join(
        "Предложите MEGAPARC объект или землю.",
        "Мы покупаем здания и земельные участки, развиваем собственные проекты и сдаём коммерческие площади в аренду. Если вы владеете объектом или участком и рассматриваете продажу или совместный проект, расскажите о нём: расположение, площадь и статус документов.",
        "Какие материалы подготовить и как связаться — на странице «Предложить объект».",
        "#MEGAPARC #недвижимость #девелопмент",
      ),
      ro: join(
        "Propuneți MEGAPARC o proprietate sau un teren.",
        "Cumpărăm clădiri și terenuri, dezvoltăm proiecte proprii și închiriem spații comerciale. Dacă dețineți o proprietate sau un teren și luați în considerare vânzarea sau un proiect comun, spuneți-ne despre el: amplasarea, suprafața și situația documentelor.",
        "Ce materiale să pregătiți și cum ne contactați — pe pagina «Propuneți o proprietate».",
        "#MEGAPARC #imobiliare #dezvoltare",
      ),
      en: join(
        "Offer MEGAPARC a property or land.",
        "We acquire buildings and land, develop our own projects and lease commercial space. If you own a property or a plot and are considering a sale or a joint project, tell us about it: location, area and the status of the documents.",
        "What to prepare and how to reach us — on the “Offer a property” page.",
        "#MEGAPARC #RealEstate #Development",
      ),
    })[lang],
  },
];
