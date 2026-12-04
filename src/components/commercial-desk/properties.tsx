"use client";

import Link from "next/link";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useDeskLang, useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { Empty, PageHead } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";
import type { DealStage } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «ОБЪЕКТЫ» (OWNER «PREMIUM REAL ESTATE WORKSPACE» §10, 04.12.2026). The properties the commercial department works
 * with, each identified by its own photograph. Every characteristic (place, area, status, what is on offer, availability) is read on
 * the server page from the same property records the website publishes — never typed again, never a figure the site does not show;
 * the commercial activity (clients in work, negotiations, coming viewings) is counted from the employee's own record. A property
 * without online booking says so plainly: the Desk keeps its enquiries and viewings only for properties with the planner.
 */
type Localized = { ro: string; ru: string; en: string };
export type DeskProperty = {
  slug: string;
  name: string;
  place: Localized;
  size: Localized;
  status: Localized;
  /** the card photograph of the property (base path applied) — null when the site has none */
  image: string | null;
  /** the planner is open for this property (the Desk keeps its enquiries and viewings) */
  online: boolean;
  pageHref: Localized;
  plannerHref: Localized | null;
  /** the published offer of the property: the units the website shows, with the website's own wording */
  spaces: { id: string; code: string; unit: Localized; area: Localized | null; availability: Localized }[];
};

const ACTIVE: DealStage[] = ["visit_planned", "visited", "offer_sent", "negotiation"];

export function Properties({ ctx, properties }: { ctx: Ctx; properties: DeskProperty[] }) {
  const { state, now } = ctx;
  const t = useDeskText();
  const lang = useDeskLang();
  const p = t.properties;
  return (
    <>
      <PageHead eyebrow={t.nav.properties} title={p.title} lead={p.lead} />
      {properties.length ? (
        <div className="cd-props">
          {properties.map((item) => {
            const clients = state.clients.filter((client) => client.propertyId === item.slug && !["won", "lost"].includes(client.stage)).length;
            const deals = state.clients.filter((client) => client.propertyId === item.slug && ACTIVE.includes(client.stage)).length;
            const visits = state.visits.filter((visit) => visit.propertyId === item.slug && ["requested", "confirmed"].includes(visit.status) && visit.endUtc >= now).length;
            return (
              <article key={item.slug} className={`cd-prop-card${item.online ? " is-online" : ""}`}>
                <div className="cd-prop-card__media">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the card derivative is already sized (scripts/photo-grade.mjs) */}
                  {item.image ? <img src={item.image} alt="" loading="lazy" decoding="async" /> : <span className="cd-prop-card__placeholder"><Icon name="building" size={32} /></span>}
                  <span className={`cd-prop-card__badge${item.online ? " is-on" : ""}`}><Icon name={item.online ? "checkCircle" : "dot"} size={14} />{item.online ? p.online : p.offline}</span>
                </div>
                <div className="cd-prop-card__body">
                  <header>
                    <h2 className="cd-prop-card__name">{item.name}</h2>
                    <p className="cd-prop-card__place"><Icon name="map" size={14} />{item.place[lang]}</p>
                    <p className="cd-prop-card__facts"><span className="cd-mono">{item.size[lang]}</span><span>{item.status[lang]}</span></p>
                  </header>
                  <div className="cd-prop-card__offer">
                    <p className="cd-eyebrow">{p.offered}</p>
                    {item.spaces.length ? (
                      <ul>
                        {item.spaces.map((space) => (
                          <li key={space.id}><span className="cd-mono cd-prop-card__code">{space.code}</span><span className="cd-prop-card__unit">{space.unit[lang]}</span>{space.area ? <b className="cd-mono">{space.area[lang]}</b> : null}<span className="cd-prop-card__avail">{space.availability[lang]}</span></li>
                        ))}
                      </ul>
                    ) : <p className="cd-muted">{p.noOffer}</p>}
                  </div>
                  {item.online ? (
                    <dl className="cd-prop-card__stats">
                      <div><dt>{p.clients}</dt><dd>{clients}</dd></div>
                      <div><dt>{p.deals}</dt><dd>{deals}</dd></div>
                      <div><dt>{p.visits}</dt><dd>{visits}</dd></div>
                    </dl>
                  ) : null}
                  <div className="cd-prop-card__actions">
                    <Link className="cd-btn is-secondary is-sm" href={item.pageHref[lang]} target="_blank" rel="noopener"><Icon name="external" size={16} /><span>{p.page}</span></Link>
                    {item.online ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setAddress({ hash: "calendar" })}><Icon name="calendar" size={16} /><span>{p.calendar}</span></button> : null}
                    {item.plannerHref ? <Link className="cd-btn is-tertiary is-sm" href={item.plannerHref[lang]} target="_blank" rel="noopener"><span>{p.planner}</span></Link> : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : <Empty text={t.common.emptyHere} icon="building" />}
      {/* the activity of each card is counted only within the employee's scope — the same set every other section shows */}
      <p className="cd-muted cd-muted--note"><Icon name="alert" size={14} />{p.deskOnly}</p>
    </>
  );
}
