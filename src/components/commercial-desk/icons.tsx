/**
 * COMMERCIAL DESK — one icon family (OWNER «PREMIUM REAL ESTATE WORKSPACE» §12): 24-unit grid, 1.6 stroke, round caps and joins,
 * currentColor. Icons always sit beside a word or carry an accessible name on their button — never the only meaning.
 */
const PATHS = {
  home: "M3.5 10.5 12 3.8l8.5 6.7M5.5 9v10.5h4.8v-6h3.4v6h4.8V9",
  inbox: "M4 5.5h16v10.2a1.3 1.3 0 0 1-1.3 1.3H13l-4.2 3.3V17H5.3A1.3 1.3 0 0 1 4 15.7V5.5ZM8 9.5h8M8 12.8h5",
  requests: "M8.5 4.5h7M9 3h6v3H9zM6.5 4.5H5.8A1.3 1.3 0 0 0 4.5 5.8v13.9A1.3 1.3 0 0 0 5.8 21h12.4a1.3 1.3 0 0 0 1.3-1.3V5.8a1.3 1.3 0 0 0-1.3-1.3h-.7M8 11h8M8 14.5h8M8 18h4.5",
  deals: "M3 12.5 7 8.5l3.2 1.6L13.5 7l3 .8L21 12.5M7 8.5l-4 4 4.2 4.2a1.6 1.6 0 0 0 2.3 0l.5-.5M21 12.5l-4.4 4.4a1.6 1.6 0 0 1-2.3 0L10.2 13a1.4 1.4 0 0 1 0-2l3.3-3",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  visits: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4M9 15l2 2 4-4",
  building: "M5 20.5V5.3A1.3 1.3 0 0 1 6.3 4h7.4A1.3 1.3 0 0 1 15 5.3v15.2M15 10h3.7a1.3 1.3 0 0 1 1.3 1.3v9.2M3 20.5h18M8.5 8h3M8.5 11.5h3M8.5 15h3",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.8 20c.6-3.4 3.1-5.5 6.2-5.5s5.6 2.1 6.2 5.5M15.5 4.3a3.5 3.5 0 0 1 0 6.4M17.6 14.8c1.9.7 3.2 2.6 3.6 5.2",
  offer: "M6.5 3.5h7.8l4.2 4.2v12.8H6.5zM14 3.5v4.4h4.4M9.5 12h6M9.5 15.5h6M9.5 8.5h2.5",
  megaphone: "M4 9.8v4.4h3.2L14 18V6L7.2 9.8H4ZM17.4 9.2a3.6 3.6 0 0 1 0 5.6M7.6 14.2l1.2 5.3h2.6l-1.1-4.6",
  chart: "M4 20h16M6.5 16.5v-5M11 16.5V7.5M15.5 16.5v-3.5M20 16.5V9",
  log: "M4.2 12A7.8 7.8 0 1 0 6.5 6.5M4 4.5v3.8h3.8M12 8v4.3l2.8 1.8",
  team: "M12 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2ZM5.5 20.5c.6-3.7 3.2-6 6.5-6s5.9 2.3 6.5 6M18.8 7.8l1.3-.8M19.6 10.5h1.6M3.6 10.5h1.6M5.2 7l-1.3-.8",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 13.5l1.4 1.1-1.8 3.1-1.7-.6a7 7 0 0 1-1.9 1.1l-.3 1.8h-3.6l-.3-1.8a7 7 0 0 1-1.9-1.1l-1.7.6-1.8-3.1 1.4-1.1a7 7 0 0 1 0-2.2l-1.4-1.1 1.8-3.1 1.7.6a7 7 0 0 1 1.9-1.1l.3-1.8h3.6l.3 1.8a7 7 0 0 1 1.9 1.1l1.7-.6 1.8 3.1-1.4 1.1a7 7 0 0 1 0 2.2Z",
  plus: "M12 5v14M5 12h14",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM20 20l-4.4-4.4",
  chevronLeft: "M14.5 5.5 8 12l6.5 6.5",
  chevronRight: "M9.5 5.5 16 12l-6.5 6.5",
  chevronDown: "M5.5 9.5 12 16l6.5-6.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  checkCircle: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM8.3 12.3l2.5 2.5 4.9-5",
  xCircle: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6",
  phone: "M7.6 3.8 9.9 4.3l1.2 4.1-2 1.4a12 12 0 0 0 5.1 5.1l1.4-2 4.1 1.2.5 2.3a2 2 0 0 1-2 2.4A15.8 15.8 0 0 1 3.4 5.8a2 2 0 0 1 2.4-2Z",
  telegram: "M20.6 4.2 3.4 10.9c-1 .4-1 1.1-.2 1.4l4.4 1.4 1.7 5.3c.2.6.4.7.8.7.4 0 .6-.2.9-.5l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l3-14.2c.3-1.2-.4-1.8-1.7-1.2ZM7.6 13.7l9.6-6.1",
  globe: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM3.5 12h17M12 3.5c2.3 2.3 3.4 5.2 3.4 8.5s-1.1 6.2-3.4 8.5c-2.3-2.3-3.4-5.2-3.4-8.5S9.7 5.8 12 3.5Z",
  classified: "M4.5 5.5h15v13h-15zM8 9.5h8M8 12.5h8M8 15.5h4",
  desk: "M4 5.5h16v10H4zM9 19.5h6M12 15.5v4",
  mail: "M4 6h16v12H4zM4.5 6.5l7.5 6 7.5-6",
  arrowRight: "M5 12h14m-6-6 6 6-6 6",
  arrowLeft: "M19 12H5m6-6-6 6 6 6",
  sidebar: "M4 5h16v14H4zM9.5 5v14",
  logout: "M10 4.5H5.5v15H10M15 8l4 4-4 4M19 12H9.5",
  alert: "M12 4 21 19.5H3L12 4ZM12 10v4.5M12 17.2v.1",
  lock: "M7 10.5V8a5 5 0 0 1 10 0v2.5M5.5 10.5h13v10h-13zM12 14.5v2.5",
  eye: "M2.8 12S6.2 5.5 12 5.5 21.2 12 21.2 12 17.8 18.5 12 18.5 2.8 12 2.8 12ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z",
  user: "M12 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6ZM4.8 20.5c.7-3.9 3.6-6.3 7.2-6.3s6.5 2.4 7.2 6.3",
  external: "M14 4.5h5.5V10M19.5 4.5 11 13M18 14v5.5H4.5V6H10",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15",
  dot: "M12 12.01v-.02",
  more: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  note: "M5 4.5h14v11l-4 4H5zM15 19.5v-4h4",
  hourglass: "M7 3.5h10M7 20.5h10M8 3.5c0 4.2 4 5.3 4 8.5s-4 4.3-4 8.5M16 3.5c0 4.2-4 5.3-4 8.5s4 4.3 4 8.5",
  ban: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM6 6l12 12",
  flag: "M5.5 20.5V4M5.5 4.5h11l-2 4 2 4h-11",
  map: "M12 20.5s-6.5-5.8-6.5-10.8a6.5 6.5 0 0 1 13 0c0 5-6.5 10.8-6.5 10.8ZM12 12a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z",
  key: "M14.5 9.5a4.5 4.5 0 1 1-1.3-3.2M13.2 12.7 20 19.5M17 16.5l2-2M18.5 18l1.5-1.5",
  shield: "M12 3.5 19 6v6c0 4.2-3 7.4-7 8.5-4-1.1-7-4.3-7-8.5V6l7-2.5ZM9 12l2 2 4-4",
  // Desk v2 (10.12.2026): partners and agents · tasks · the media library · money · activity
  briefcase: "M4 8h16v11.5H4zM9 8V5.5h6V8M4 13h16M11 13v2h2v-2",
  checklist: "M10.5 6.5H20M10.5 12H20M10.5 17.5H20M4 6.5l1.3 1.3L7.8 5.3M4 12l1.3 1.3 2.5-2.5M4 17.5l1.3 1.3 2.5-2.5",
  image: "M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17.5M15.5 9.5h.01",
  wallet: "M17 4.5H5.5A1.5 1.5 0 0 0 4 6v12.5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9a1.5 1.5 0 0 0-1.5-1.5H4M16 13.5h.01",
  pulse: "M3 12h4l2.5-6 5 12 2.5-6H21",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className, title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg className={className ? `cd-icon ${className}` : "cd-icon"} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "dot" || name === "more" ? 3 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}
