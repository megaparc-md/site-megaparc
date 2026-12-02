import { T } from "@/data/leasing-experience-model";

/**
 * MOSCOVA 9 · LOCATION — the public subset of the research layer docs/moscova-9/MOSCOVA9_LOCATION_INTELLIGENCE.md and
 * docs/moscova-9/data/location.json (2026-12-02). Only VERIFIED or explicitly modelled values, each with its basis:
 *   — distances: OSRM foot route over the OpenStreetMap pedestrian network from the middle of the boulevard frontage (the entrance
 *     positions are not in open data — accuracy ≈ ± 40 m; a GPS fix on site replaces it), rounded to 10 m;
 *   — routes: published only when two independent sources agree (an OSM route relation + the operator's official list): trolleybus
 *     10 (RTEC); buses 26, 28, 47, 48 at both platforms of «str. Miron Costin», bus 19 at the northbound platform. Never 11, 37 or 52
 *     (one source) or a minibus route;
 *   — walking catchment: OSRM foot table to a 50 m grid (≈ 4,5 km/h, traffic-light waits not modelled) — a model, not a count;
 *   — the sector population: the 2024 census (National Bureau of Statistics), the whole Rîșcani sector;
 *   — the ecosystem: OpenStreetMap points of interest (ODbL), straight-line rings from the building, as mapped on 2026-12-02.
 * No traffic, pedestrian or footfall figure is published: none has been counted (field method in the research document).
 */
export const m9Location = {
  stop: {
    name: "str. Miron Costin",
    walkM: 70,
    walkMin: 1,
    oppositeM: 200,
    oppositeMin: 3,
    routes: { trolleybus: ["10"], bus: ["19", "26", "28", "47", "48"] },
  },
  crossingM: 100,
  catchment: [
    { min: 5, reachM: 360, km2: 0.21 },
    { min: 10, reachM: 680, km2: 0.96 },
    { min: 15, reachM: 1080, km2: 2.18 },
  ],
  population: { value: 128319, year: 2024 },
  /** OSM counts within 400 / 800 m of the building */
  ecosystem: [
    { key: "grocery", label: T("Magazine alimentare și supermarketuri", "Продуктовые магазины и супермаркеты", "Grocery stores and supermarkets"), r400: 22, r800: 61 },
    { key: "food", label: T("Cafenele și restaurante", "Кафе и рестораны", "Cafés and restaurants"), r400: 28, r800: 66 },
    { key: "pharmacy", label: T("Farmacii", "Аптеки", "Pharmacies"), r400: 10, r800: 25 },
    { key: "medical", label: T("Clinici și cabinete medicale", "Клиники и медицинские кабинеты", "Clinics and medical practices"), r400: 6, r800: 19 },
    { key: "beauty", label: T("Saloane de frumusețe", "Салоны красоты", "Beauty salons"), r400: 7, r800: 28 },
    { key: "bank", label: T("Bănci", "Банки", "Banks"), r400: 8, r800: 15 },
    { key: "education", label: T("Școli, grădinițe, educație", "Школы, детские сады, образование", "Schools, kindergartens, education"), r400: 9, r800: 30 },
    { key: "sport", label: T("Sport", "Спорт", "Sport"), r400: 5, r800: 17 },
    { key: "optics", label: T("Optică", "Оптика", "Optics"), r400: 1, r800: 2 },
  ],
  copy: {
    stop: T("până la stația «str. Miron Costin» de pe partea clădirii · cca 1 minut pe jos", "до остановки «str. Miron Costin» на стороне здания · около 1 минуты пешком", "to the «str. Miron Costin» stop on the building's side · about a 1-minute walk"),
    opposite: T("stația din sens opus — prin trecerea semaforizată, cca 3 minute", "остановка в обратном направлении — через светофорный переход, около 3 минут", "the stop in the other direction — via the signalled crossing, about 3 minutes"),
    routes: T("Rute confirmate de două surse", "Маршруты, подтверждённые двумя источниками", "Routes confirmed by two sources"),
    trolleybus: T("troleibuzul", "троллейбус", "trolleybus"),
    bus: T("autobuzele", "автобусы", "buses"),
    crossing: T("până la trecerile semaforizate de la intersecția cu str. Miron Costin", "до светофорных переходов на перекрёстке с ул. Мирон Костин", "to the signalled crossings at the junction with str. Miron Costin"),
    catchment: T("Accesibilitate pietonală", "Пешая доступность", "Walking catchment"),
    catchmentNote: T("Model pe rețeaua pietonală OpenStreetMap (OSRM, cca 4,5 km/h, fără timpul de așteptare la semafoare): cât de departe ajunge un pieton în 5, 10 și 15 minute. Nu este o numărătoare de pietoni.", "Модель по пешеходной сети OpenStreetMap (OSRM, около 4,5 км/ч, без ожидания на светофорах): как далеко пешеход доходит за 5, 10 и 15 минут. Это не подсчёт пешеходов.", "A model on the OpenStreetMap pedestrian network (OSRM, about 4.5 km/h, without traffic-light waits): how far a pedestrian gets in 5, 10 and 15 minutes. Not a pedestrian count."),
    minutes: T("{n} min", "{n} мин", "{n} min"),
    reach: T("până la cca {m} m", "до ≈ {m} м", "up to ≈ {m} m"),
    population: T("locuitori în sectorul Rîșcani (recensământul 2024, tot sectorul)", "жителей сектора Рышкань (перепись 2024, весь сектор)", "residents of the Rîșcani sector (2024 census, whole sector)"),
    ecosystem: T("Ecosistemul din jur", "Коммерческое окружение", "The commercial ecosystem"),
    ecosystemNote: T("Puncte din OpenStreetMap în raza de 400 și 800 m în linie dreaptă, la 02.12.2026. Datele hărții pot fi incomplete.", "Объекты OpenStreetMap в радиусе 400 и 800 м по прямой на 02.12.2026. Данные карты могут быть неполными.", "OpenStreetMap points within 400 and 800 m in a straight line, as of 02.12.2026. Map data may be incomplete."),
    category: T("Categoria", "Категория", "Category"),
    distanceNote: T("Distanțele — pe rețeaua pietonală OpenStreetMap de la mijlocul fațadei, rotunjite la 10 m (precizie cca ± 40 m); nu sunt măsurători GPS.", "Расстояния — по пешеходной сети OpenStreetMap от середины фасада, округлены до 10 м (точность около ± 40 м); это не GPS-замер.", "Distances on the OpenStreetMap pedestrian network from the middle of the frontage, rounded to 10 m (accuracy about ± 40 m); not GPS measurements."),
  },
};
