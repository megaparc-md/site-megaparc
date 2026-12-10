"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Drawer, type Ctx } from "@/components/commercial-desk/cards";
import { KpiCard, useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { propertyLabel, propertyName, useFmt } from "@/components/commercial-desk/labels";
import { DueField, Field, FormActions, useUnsavedGuard } from "@/components/commercial-desk/kit-v2";
import { useMktText } from "@/components/commercial-desk/marketing-text";
import { openLink, useQueryParam, useQueryValue } from "@/components/commercial-desk/nav-state";
import { reasonWords, usePartnersText, type PartnersText } from "@/components/commercial-desk/partners-text";
import {
  COOP_STATUSES, INTERACTION_KINDS, analyticsOf, leadersOf, partnersWrite, sourceKey, usePartners,
  type Attribution, type CoopStatus, type Figure, type Partner, type PartnersApi, type PartnersData, type Referral, type ReferralAnswer, type ReferralInput,
} from "@/components/commercial-desk/partners-adapter";
import { Chip, PageHead, Panel, type Tone } from "@/components/commercial-desk/ui";
import { serverMode } from "@/components/visit-planner/remote";
import { setAddress } from "@/components/visit-planner/use-store";
import { addDays, fromZoned, toZoned } from "@/lib/visits/engine";
import { SOURCES, SOURCE_GROUPS, SOURCE_GROUP_LABEL, isSourceCode, sourceGroup, sourceLabel, type SourceLang } from "@/lib/visits/sources";

/**
 * COMMERCIAL DESK — «Риелторы и партнёры» (RM 10.12.2026, in the group «Маркетинг и финансы»; components and styles of d5's kit only):
 *   · the register of brokerage companies — list and card: company, representative, contacts, the MEGAPARC owner, terms, the clients
 *     referred, properties, stages, results, history;
 *   · a client registered from a partner: the SERVER checks the matches (phone · e-mail · company); a match is never assigned — the
 *     referral waits «на согласовании» and a person decides, with a reason that goes to the attribution history;
 *   · the partner's analytics: referred · qualified · viewings · offers · negotiations · contracts · financial result, each figure with its
 *     data status (a figure the server does not send is said in words);
 *   · the commission ONLY as a linked obligation in «Маркетинг и финансы» marked «требует OWNER GO» — no amount, no accrual, no action;
 *   · the source dictionary: the choice in the registration, the filter of the referred clients, the dictionary itself.
 * Every read and change goes through ONE adapter (partners-adapter.ts); until Codex's handoff the demonstration runs on the seed.
 */
const TABS = ["partners", "referrals", "sources"] as const;
type TabKey = (typeof TABS)[number];
type AttributionFilter = "all" | "review" | "accepted" | "rejected";

const COOP_TONE: Record<CoopStatus, [Tone, IconName]> = { prospect: ["info", "dot"], active: ["success", "checkCircle"], paused: ["pending", "hourglass"], closed: ["neutral", "ban"] };
const ATTR_TONE: Record<Attribution, [Tone, IconName]> = { pending: ["attention", "hourglass"], disputed: ["attention", "alert"], accepted: ["success", "check"], rejected: ["neutral", "xCircle"] };
const FIGURES: [keyof ReturnType<typeof analyticsOf>, IconName][] = [["brought", "users"], ["qualified", "checklist"], ["viewings", "eye"], ["offers", "offer"], ["negotiations", "deals"], ["contracts", "checkCircle"]];

function CoopChip({ status }: { status: CoopStatus }) {
  const p = usePartnersText();
  const [tone, icon] = COOP_TONE[status];
  return <Chip tone={tone} icon={icon} label={p.coop[status]} />;
}
function AttributionChip({ status }: { status: Attribution }) {
  const p = usePartnersText();
  const [tone, icon] = ATTR_TONE[status];
  return <Chip tone={tone} icon={icon} label={p.attribution[status]} />;
}

/** the words of a source come from the ONE dictionary (src/lib/visits/sources.ts) in the Desk's language — RO by default (LANGUAGE POLICY) */
const useSourceLang = (): SourceLang => (useDeskLang() === "ru" ? "ru" : "ro");
const signed = (referral: Referral) => referral.outcome === "won" || referral.stage === "contract_signed";
const awaiting = (referral: Referral) => referral.attribution === "pending" || referral.attribution === "disputed";
function stageLabel(p: PartnersText, referral: Referral, supplied: boolean): string {
  if (referral.outcome === "won") return p.outcome.won;
  if (referral.outcome === "postponed") return p.outcome.postponed;
  if (referral.outcome) return p.outcomeClosed;
  if (!referral.opportunityId && !referral.stage) return p.stageNoOpportunity;
  if (!supplied || !referral.stage) return p.stageNone;
  return p.stage[referral.stage] ?? referral.stage;
}
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
/** the default term of a first action / a next step: tomorrow 10:00 in the Desk's time zone */
const tomorrow = (ctx: Ctx) => addDays(toZoned(ctx.now, ctx.state.config.timezone).date, 1);
const dueOf = (ctx: Ctx, date: string, time: string) => (date && time ? fromZoned(date, time, ctx.state.config.timezone) : null);

export function Partners({ ctx, marketing }: { ctx: Ctx; marketing: boolean }) {
  const p = usePartnersText();
  const n = useKitNumbers();
  const { state, reload, api } = usePartners(ctx);
  const write = partnersWrite(ctx.may);
  const [tab, setTab] = useQueryParam<TabKey>("tab", TABS, "partners");
  const [filter, setFilter] = useState<AttributionFilter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [registerFor, setRegisterFor] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const head = (
    <PageHead eyebrow={p.eyebrow} title={p.title} lead={p.lead}>
      {write && state.phase === "ready" ? <button type="button" className="cd-btn is-primary" onClick={() => { setNotice(null); setCreating(true); }}><Icon name="plus" size={18} />{p.newPartner}</button> : null}
    </PageHead>
  );
  const band = serverMode ? null : <p className="cd-band cd-band--quiet" role="note"><Icon name="flag" size={16} /><span>{p.prototype}</span></p>;

  if (state.phase === "loading") return <>{head}{band}<Panel><p className="cd-muted">{p.loading}</p></Panel></>;
  if (state.phase === "forbidden") return <>{head}<p className="cd-notice"><Icon name="lock" size={16} /><span>{p.noRead}</span></p></>;
  if (state.phase === "off") return <>{head}<p className="cd-notice"><Icon name="lock" size={16} /><span>{p.off}</span></p></>;
  if (state.phase === "error") {
    return (
      <>
        {head}
        <p className="cd-band cd-band--error" role="alert"><Icon name="alert" size={16} /><span>{reasonWords(p, state.code)}</span></p>
        <div className="cd-actions"><button type="button" className="cd-btn is-secondary is-sm" onClick={reload}>{p.retry}</button></div>
      </>
    );
  }

  const { data } = state;
  const all = analyticsOf(data, data.referrals, data.partners);
  const active = data.partners.filter((partner) => partner.status === "active").length;
  const figure = (value: Figure) => (value.value === null ? null : n.number(value.value));
  const partner = openId ? data.partners.find((item) => item.id === openId) ?? null : null;
  const edited = editing ? data.partners.find((item) => item.id === editing) ?? null : null;
  const referFor = registerFor ? data.partners.find((item) => item.id === registerFor) ?? null : null;
  const resolve = resolving ? data.referrals.find((item) => item.id === resolving) ?? null : null;
  const done = (text: string) => { setNotice(text); };

  return (
    <>
      {head}
      {band}
      {notice ? (
        <p className="cd-band cd-band--ok cd-band--inline" role="status"><Icon name="checkCircle" size={16} /><span>{notice}</span></p>
      ) : null}
      <div className="cd-kgrid">
        <KpiCard icon="briefcase" label={p.kpi.active} value={n.number(active)} raw={active} note={p.kpi.activeNote(n.number(data.partners.length))} onOpen={() => setTab("partners")} />
        <KpiCard icon="users" label={p.kpi.brought} value={figure(all.brought)} status={all.brought.status} note={p.kpi.broughtNote} onOpen={() => { setFilter("all"); setTab("referrals"); }} />
        <KpiCard icon="hourglass" label={p.kpi.review} value={figure(all.review)} status={all.review.status} note={p.kpi.reviewNote} onOpen={() => { setFilter("review"); setTab("referrals"); }} />
        <KpiCard icon="checkCircle" label={p.kpi.contracts} value={figure(all.contracts)} status={all.contracts.status} note={p.kpi.contractsNote} />
      </div>
      <div className="cd-tabs" role="tablist" aria-label={p.title}>
        {TABS.map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setNotice(null); setTab(key); }}>
            {p.tabs[key]}
            {key === "referrals" && all.review.value ? <span className="cd-count" title={p.reviewBadge(n.number(all.review.value))}><span aria-hidden="true">{n.number(all.review.value)}</span><span className="cd-visually-hidden">{p.reviewBadge(n.number(all.review.value))}</span></span> : null}
          </button>
        ))}
      </div>
      {tab === "partners" ? <PartnersTable ctx={ctx} data={data} onOpen={(id) => setOpenId(id)} />
        : tab === "referrals" ? <ReferralsTab ctx={ctx} data={data} write={write} filter={filter} setFilter={setFilter} onResolve={setResolving} onPartner={setOpenId} />
        : <SourcesTab data={data} onSource={(code) => { setFilter("all"); setAddress({ query: { source: code } }); setTab("referrals"); }} />}

      {partner ? (
        <PartnerCard
          ctx={ctx} data={data} partner={partner} api={api} write={write} marketing={marketing}
          onClose={() => setOpenId(null)} onEdit={() => setEditing(partner.id)} onRegister={() => setRegisterFor(partner.id)} onResolve={setResolving} onDone={done}
        />
      ) : null}
      {creating ? <PartnerForm ctx={ctx} data={data} partner={null} api={api} onClose={() => setCreating(false)} onDone={(text, id) => { setCreating(false); done(text); setOpenId(id); }} /> : null}
      {edited ? <PartnerForm ctx={ctx} data={data} partner={edited} api={api} onClose={() => setEditing(null)} onDone={(text) => { setEditing(null); done(text); }} /> : null}
      {referFor ? <ReferralForm ctx={ctx} partner={referFor} api={api} onClose={() => setRegisterFor(null)} /> : null}
      {resolve ? <ResolveForm ctx={ctx} data={data} referral={resolve} api={api} onClose={() => setResolving(null)} onDone={(text) => { setResolving(null); done(text); }} /> : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the register                                                        */
/* ------------------------------------------------------------------ */
function PartnersTable({ ctx, data, onOpen }: { ctx: Ctx; data: PartnersData; onOpen: (id: string) => void }) {
  const p = usePartnersText();
  const fmt = useFmt();
  const n = useKitNumbers();
  const [status, setStatus] = useState<"all" | CoopStatus>("all");
  const [owner, setOwner] = useState("all");
  const [search, setSearch] = useState("");
  const owners = useMemo(() => [...new Set(data.partners.map((partner) => partner.ownerId))], [data.partners]);
  const query = search.trim().toLowerCase();
  const rows = data.partners.filter((partner) => (status === "all" || partner.status === status) && (owner === "all" || partner.ownerId === owner) && (!query || partner.company.toLowerCase().includes(query) || (partner.representative ?? "").toLowerCase().includes(query)));
  return (
    <Panel title={p.tabs.partners} count={rows.length} className="cd-panelbox--table">
      <div className="cd-toolbar">
        <select className="cd-select cd-select--auto cd-select--sm" aria-label={p.filters.status} value={status} onChange={(event) => setStatus(event.target.value as "all" | CoopStatus)}>
          <option value="all">{p.filters.status}: {p.filters.all}</option>
          {COOP_STATUSES.map((value) => <option key={value} value={value}>{p.coop[value]}</option>)}
        </select>
        <select className="cd-select cd-select--auto cd-select--sm" aria-label={p.filters.owner} value={owner} onChange={(event) => setOwner(event.target.value)}>
          <option value="all">{p.filters.owner}: {p.filters.all}</option>
          {owners.map((id) => <option key={id} value={id}>{fmt.staffName(ctx.state, id)}</option>)}
        </select>
        <label className="cd-search"><Icon name="search" size={16} /><input type="search" value={search} placeholder={p.filters.search} aria-label={p.filters.search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      {!rows.length ? <p className="cd-muted">{data.partners.length ? p.empty.partners : p.empty.register}</p> : (
        <div className="cd-scroll">
          <table className="cd-table">
            <thead>
              <tr>
                <th scope="col">{p.cols.company}</th><th scope="col">{p.cols.status}</th><th scope="col">{p.cols.owner}</th><th scope="col">{p.cols.properties}</th>
                <th scope="col" className="is-num">{p.cols.brought}</th><th scope="col" className="is-num">{p.cols.review}</th><th scope="col" className="is-num">{p.cols.contracts}</th><th scope="col">{p.cols.lastContact}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((partner) => {
                const own = data.referrals.filter((referral) => referral.partnerId === partner.id);
                const last = data.interactions.filter((item) => item.partnerId === partner.id).reduce((max, item) => Math.max(max, item.at), 0);
                return (
                  <tr key={partner.id}>
                    <th scope="row">
                      <button type="button" className="cd-link" onClick={() => onOpen(partner.id)}>{partner.company}</button>
                      {partner.representative ? <span className="cd-people__meta"><span>{partner.representative}</span></span> : null}
                    </th>
                    <td><CoopChip status={partner.status} /></td>
                    <td>{fmt.staffName(ctx.state, partner.ownerId)}</td>
                    <td>{partner.properties.length ? partner.properties.map(propertyName).join(", ") : <span className="cd-muted">{p.noProperties}</span>}</td>
                    <td className="is-num">{n.number(own.length)}</td>
                    <td className="is-num">{data.supplied.clients && partner.clients ? n.number(partner.clients.pending + partner.clients.disputed) : <span className="cd-muted">{p.countNone}</span>}</td>
                    <td className="is-num">{data.supplied.stage ? n.number(own.filter((referral) => referral.attribution === "accepted" && signed(referral)).length) : <span className="cd-muted">{p.stageNone}</span>}</td>
                    <td>{last ? fmt.stamp(ctx.state, last) : <span className="cd-muted">{p.never}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* the referred clients                                                */
/* ------------------------------------------------------------------ */
function ReferralsTab({ ctx, data, write, filter, setFilter, onResolve, onPartner }: {
  ctx: Ctx; data: PartnersData; write: boolean; filter: AttributionFilter; setFilter: (next: AttributionFilter) => void; onResolve: (id: string) => void; onPartner: (id: string) => void;
}) {
  const p = usePartnersText();
  const source = useQueryValue("source");
  const [partnerId, setPartnerId] = useState("all");
  const rows = data.referrals.filter((referral) =>
    (filter === "all" || (filter === "review" ? awaiting(referral) : referral.attribution === filter))
    && (!source || (source === "none" ? !referral.source : sourceKey(referral.source) === source))
    && (partnerId === "all" || referral.partnerId === partnerId));
  const segments: [AttributionFilter, string][] = [["all", p.filters.all], ["review", p.filters.review], ["accepted", p.attribution.accepted], ["rejected", p.attribution.rejected]];
  return (
    <Panel title={p.tabs.referrals} count={rows.length} className="cd-panelbox--table">
      <div className="cd-toolbar">
        <div className="cd-segment" role="group" aria-label={p.filters.attribution}>
          {segments.map(([key, label]) => <button key={key} type="button" className="cd-segment__item" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
        </div>
        <SourceSelect value={source ?? ""} onChange={(code) => setAddress({ query: { source: code || null } })} withAll withNone disabled={!data.supplied.source} />
        <select className="cd-select cd-select--auto cd-select--sm" aria-label={p.filters.partner} value={partnerId} onChange={(event) => setPartnerId(event.target.value)}>
          <option value="all">{p.filters.partner}: {p.filters.all}</option>
          {data.partners.map((partner) => <option key={partner.id} value={partner.id}>{partner.company}</option>)}
        </select>
      </div>
      {!data.supplied.source ? <p className="cd-muted">{p.sources.noSource}</p> : null}
      {!rows.length ? <p className="cd-muted">{p.empty.referrals}</p> : <ReferralTable ctx={ctx} data={data} rows={rows} write={write} showPartner onResolve={onResolve} onPartner={onPartner} />}
    </Panel>
  );
}

/** the source choice: the dictionary in its groups (one list for the registration and the filters; the server and marketing read the same file) */
function SourceSelect({ value, onChange, withAll, withNone, disabled, id, required }: { value: string; onChange: (code: string) => void; withAll?: boolean; withNone?: boolean; disabled?: boolean; id?: string; required?: boolean }) {
  const p = usePartnersText();
  const lang = useSourceLang();
  return (
    <select id={id} className={withAll ? "cd-select cd-select--auto cd-select--sm" : "cd-select"} aria-label={withAll ? p.filters.source : undefined} value={value} disabled={disabled} required={required} onChange={(event) => onChange(event.target.value)}>
      {withAll ? <option value="">{p.filters.source}: {p.filters.all}</option> : <option value="" disabled>{p.form.choose}</option>}
      {SOURCE_GROUPS.map((group) => (
        <optgroup key={group} label={SOURCE_GROUP_LABEL[group][lang]}>
          {SOURCES.filter((entry) => entry.group === group).map((entry) => <option key={entry.code} value={entry.code}>{entry.label[lang]}</option>)}
        </optgroup>
      ))}
      {withAll && value && value !== "none" && !isSourceCode(value) ? <option value={value}>{sourceLabel(value, lang)}</option> : null}
      {withNone ? <option value="none">{p.sourceUnknown}</option> : null}
    </select>
  );
}

function ReferralTable({ ctx, data, rows, write, showPartner, onResolve, onPartner }: {
  ctx: Ctx; data: PartnersData; rows: Referral[]; write: boolean; showPartner?: boolean; onResolve: (id: string) => void; onPartner?: (id: string) => void;
}) {
  const p = usePartnersText();
  const fmt = useFmt();
  const lang = useSourceLang();
  const partners = new Map(data.partners.map((partner) => [partner.id, partner]));
  return (
    <div className="cd-scroll">
      <table className="cd-table">
        <thead>
          <tr>
            <th scope="col">{p.cols.client}</th>{showPartner ? <th scope="col">{p.cols.partner}</th> : null}<th scope="col">{p.cols.property}</th><th scope="col">{p.cols.source}</th>
            <th scope="col">{p.cols.attribution}</th><th scope="col">{p.cols.stage}</th><th scope="col">{p.cols.date}</th>{write ? <th scope="col"><span className="cd-visually-hidden">{p.cols.actions}</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((referral) => {
            const client = referral.clientId ? ctx.state.clients.find((item) => item.id === referral.clientId) ?? null : null;
            const partner = partners.get(referral.partnerId);
            const reason = referral.attributionReason ? p.attributionReason[referral.attributionReason] ?? referral.attributionReason : null;
            return (
              <tr key={referral.id}>
                <th scope="row">
                  {client ? <button type="button" className="cd-link" onClick={() => ctx.open({ client: client.id })}>{referral.company ?? referral.contactName}</button> : <b>{referral.company ?? referral.contactName}</b>}
                  {referral.company && referral.contactName ? <span className="cd-people__meta"><span>{referral.contactName}</span></span> : null}
                </th>
                {showPartner ? <td>{partner ? (onPartner ? <button type="button" className="cd-link" onClick={() => onPartner(partner.id)}>{partner.company}</button> : partner.company) : referral.partnerId}</td> : null}
                <td>{referral.propertyId ? propertyName(referral.propertyId) : <span className="cd-muted">{p.card.notSet}</span>}</td>
                <td>{data.supplied.source ? sourceLabel(referral.source, lang) : <span className="cd-muted">{p.sourceUnknown}</span>}</td>
                <td><AttributionChip status={referral.attribution} />{reason ? <span className="cd-people__meta"><span>{reason}</span></span> : null}</td>
                <td>{stageLabel(p, referral, data.supplied.stage)}</td>
                <td>{fmt.stamp(ctx.state, referral.createdAt)}</td>
                {write ? <td>{awaiting(referral) ? <button type="button" className="cd-btn is-secondary is-sm" onClick={() => onResolve(referral.id)}>{p.resolve.action}</button> : null}</td> : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* the source dictionary                                               */
/* ------------------------------------------------------------------ */
function SourcesTab({ data, onSource }: { data: PartnersData; onSource: (code: string) => void }) {
  const p = usePartnersText();
  const n = useKitNumbers();
  const m = useMktText();
  const lang = useSourceLang();
  const counts = new Map<string, number>();
  for (const referral of data.referrals) { const key = sourceKey(referral.source) ?? "none"; counts.set(key, (counts.get(key) ?? 0) + 1); }
  // stored values without a dictionary code (outbound without the searcher, telegram, a code the dictionary does not know): shown, never hidden
  const earlier = [...counts.keys()].filter((key) => key !== "none" && !isSourceCode(key)).sort();
  const count = (code: string) => {
    if (!data.supplied.source) return <span className="cd-muted">{p.stageNone}</span>;
    const value = counts.get(code) ?? 0;
    return value ? <button type="button" className="cd-link" onClick={() => onSource(code)}>{n.number(value)}</button> : n.number(0);
  };
  return (
    <Panel title={p.sources.title} count={SOURCES.length} className="cd-panelbox--table">
      <p className="cd-muted">{p.sources.lead}</p>
      {!data.supplied.source ? <p className="cd-muted">{p.sources.noSource}</p> : null}
      <div className="cd-scroll">
        <table className="cd-table">
          <thead><tr><th scope="col">{p.cols.source}</th><th scope="col">{p.cols.group}</th><th scope="col">{p.cols.channel}</th><th scope="col">{p.cols.code}</th><th scope="col" className="is-num">{p.cols.count}</th></tr></thead>
          <tbody>
            {SOURCES.map((entry) => (
              <tr key={entry.code}>
                <th scope="row">{entry.label[lang]}</th>
                <td>{SOURCE_GROUP_LABEL[entry.group][lang]}</td>
                <td>{entry.channel ? m.channel[entry.channel] : <span className="cd-muted">{p.sources.noChannel}</span>}</td>
                <td><code>{entry.code}</code></td>
                <td className="is-num">{count(entry.code)}</td>
              </tr>
            ))}
            {data.supplied.source ? earlier.map((key) => {
              const group = sourceGroup(key);
              return (
                <tr key={key}>
                  <th scope="row">{sourceLabel(key, lang)} <span className="cd-tag">{p.sources.earlier}</span></th>
                  <td>{group ? SOURCE_GROUP_LABEL[group][lang] : "—"}</td>
                  <td>{group ? <span className="cd-muted">{p.sources.noChannel}</span> : "—"}</td>
                  <td><code>{key}</code></td>
                  <td className="is-num">{count(key)}</td>
                </tr>
              );
            }) : null}
            {data.supplied.source && counts.get("none") ? (
              <tr><th scope="row">{p.sourceUnknown}</th><td /><td /><td /><td className="is-num">{count("none")}</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* the partner's card                                                  */
/* ------------------------------------------------------------------ */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function PartnerCard({ ctx, data, partner, api, write, marketing, onClose, onEdit, onRegister, onResolve, onDone }: {
  ctx: Ctx; data: PartnersData; partner: Partner; api: PartnersApi; write: boolean; marketing: boolean;
  onClose: () => void; onEdit: () => void; onRegister: () => void; onResolve: (id: string) => void; onDone: (text: string) => void;
}) {
  const p = usePartnersText();
  const fmt = useFmt();
  const n = useKitNumbers();
  const referrals = data.referrals.filter((referral) => referral.partnerId === partner.id);
  const a = analyticsOf(data, referrals, [partner]);
  const notSet = <span className="cd-muted">{p.card.notSet}</span>;
  const linked = referrals.filter((referral) => referral.financeLink).length;
  return (
    <Drawer title={partner.company} kicker={p.card.kicker} onClose={onClose} size="xl" head={<CoopChip status={partner.status} />}>
      <Panel title={p.card.facts} action={write ? <button type="button" className="cd-btn is-secondary is-sm" onClick={onEdit}><Icon name="note" size={16} />{p.card.edit}</button> : undefined}>
        <dl className="cd-facts">
          <Fact label={p.card.representative}>{partner.representative ?? notSet}</Fact>
          <Fact label={p.card.phone}>{partner.phone ? <a className="cd-link" href={telHref(partner.phone)}>{partner.phone}</a> : notSet}</Fact>
          <Fact label={p.card.email}>{partner.email ? <a className="cd-link" href={`mailto:${partner.email}`}>{partner.email}</a> : notSet}</Fact>
          <Fact label={p.card.owner}>{fmt.staffName(ctx.state, partner.ownerId)}</Fact>
          <Fact label={p.card.status}><CoopChip status={partner.status} /></Fact>
          <Fact label={p.card.properties}>{partner.properties.length ? partner.properties.map(propertyName).join(", ") : notSet}</Fact>
          <Fact label={p.card.terms}>{data.supplied.terms ? partner.terms ?? notSet : <span className="cd-muted">{p.card.termsMissing}</span>}</Fact>
          <Fact label={p.card.result}>{partner.result ?? notSet}</Fact>
          <Fact label={p.card.created}>{partner.createdAt ? `${fmt.stamp(ctx.state, partner.createdAt)} · ${p.card.updated} ${fmt.stamp(ctx.state, partner.updatedAt)}` : notSet}</Fact>
        </dl>
      </Panel>

      <Panel title={p.card.analytics}>
        <p className="cd-muted">{p.card.analyticsNote}</p>
        <div className="cd-kgrid">
          {FIGURES.map(([key, icon]) => {
            const value = a[key] as Figure;
            return <KpiCard key={key} icon={icon} label={p.figures[key as keyof PartnersText["figures"]]} value={value.value === null ? null : n.number(value.value)} status={value.status} />;
          })}
          {a.result.lines.length
            ? a.result.lines.map((line) => <KpiCard key={line.currency} icon="wallet" label={p.figures.result} value={n.money(line.minor, line.currency)} status={a.result.status} note={p.figures.resultNote} />)
            : <KpiCard icon="wallet" label={p.figures.result} value={null} status={a.result.status} note={p.figures.resultNote} />}
        </div>
      </Panel>

      <Panel title={p.commission.title} action={<Chip tone="pending" icon="lock" label={p.commission.chip} />}>
        <p className="cd-notice"><Icon name="lock" size={16} /><span>{p.commission.text}</span></p>
        <p className="cd-muted">{p.commission.status[data.commission.status] ?? data.commission.status}{linked ? ` · ${p.commission.linked(n.number(linked))}` : ""}</p>
        {marketing ? <div className="cd-actions"><button type="button" className="cd-btn is-tertiary is-sm" onClick={() => openLink({ section: "marketing" })}>{p.commission.open}<Icon name="arrowRight" size={16} /></button></div> : null}
      </Panel>

      <Panel title={p.card.referrals} count={referrals.length} className="cd-panelbox--table" action={write ? <button type="button" className="cd-btn is-primary is-sm" onClick={onRegister}><Icon name="plus" size={16} />{p.card.register}</button> : undefined}>
        {!referrals.length ? <p className="cd-muted">{p.empty.referrals}</p> : <ReferralTable ctx={ctx} data={data} rows={referrals} write={write} onResolve={onResolve} />}
      </Panel>

      <PartnerHistory ctx={ctx} data={data} partner={partner} api={api} write={write} onDone={onDone} />
    </Drawer>
  );
}

function PartnerHistory({ ctx, data, partner, api, write, onDone }: { ctx: Ctx; data: PartnersData; partner: Partner; api: PartnersApi; write: boolean; onDone: (text: string) => void }) {
  const p = usePartnersText();
  const fmt = useFmt();
  const events = [
    ...data.interactions.filter((item) => item.partnerId === partner.id).map((item) => ({
      key: item.id, at: item.at, who: item.staffId, label: p.kinds[item.kind] ?? item.kind, text: item.result,
      next: item.nextAction ? p.history.next(item.nextAction, item.nextDue ? fmt.stamp(ctx.state, item.nextDue) : p.card.notSet) : null, client: false,
    })),
    ...data.referrals.filter((referral) => referral.partnerId === partner.id).flatMap((referral) => [
      { key: `${referral.id}:c`, at: referral.createdAt, who: referral.createdBy ?? "", label: p.cols.client, text: p.history.referral(referral.company ?? referral.contactName), next: null, client: true },
      ...(referral.resolvedAt ? [{ key: `${referral.id}:r`, at: referral.resolvedAt, who: referral.resolvedBy ?? "", label: p.cols.attribution, text: p.history.resolved(p.attribution[referral.attribution]), next: referral.attributionReason ? p.attributionReason[referral.attributionReason] ?? referral.attributionReason : null, client: true }] : []),
    ]),
  ].sort((x, y) => y.at - x.at);
  return (
    <Panel title={p.card.history} count={events.length}>
      {write ? <InteractionForm ctx={ctx} partner={partner} api={api} onDone={onDone} /> : null}
      {!events.length ? <p className="cd-muted">{p.empty.history}</p> : (
        <ol className="cd-timeline cd-timeline--wide">
          {events.map((event) => (
            <li key={event.key} className={event.client ? "is-client" : undefined}>
              <p className="cd-timeline__meta"><span>{fmt.stamp(ctx.state, event.at)}</span><span>· {event.label}</span>{event.who ? <span>· {fmt.staffName(ctx.state, event.who)}</span> : null}</p>
              <p className="cd-timeline__text">{event.text}</p>
              {event.next ? <p className="cd-timeline__meta">{event.next}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function InteractionForm({ ctx, partner, api, onDone }: { ctx: Ctx; partner: Partner; api: PartnersApi; onDone: (text: string) => void }) {
  const p = usePartnersText();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>("call");
  const [result, setResult] = useState("");
  const [next, setNext] = useState("");
  const [date, setDate] = useState(() => tomorrow(ctx));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!open) return <div className="cd-actions"><button type="button" className="cd-btn is-secondary is-sm" onClick={() => setOpen(true)}><Icon name="plus" size={16} />{p.interaction.title}</button></div>;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const outcome = await api.interact(partner.id, { kind, result, nextAction: next, nextDue: next.trim() ? dueOf(ctx, date, "10:00") : null });
    setBusy(false);
    if (outcome.ok) { setResult(""); setNext(""); setOpen(false); onDone(p.interaction.saved); } else if (!outcome.waiting) setError(reasonWords(p, outcome.code));
  };
  return (
    <form onSubmit={(event) => void submit(event)} aria-label={p.interaction.title}>
      <div className="cd-grid2">
        <label className="cd-field"><span className="cd-field__label">{p.interaction.kind}</span>
          <select className="cd-select" value={kind} onChange={(event) => setKind(event.target.value)}>{INTERACTION_KINDS.map((value) => <option key={value} value={value}>{p.kinds[value]}</option>)}</select>
        </label>
        <label className="cd-field cd-grid2__full"><span className="cd-field__label">{p.interaction.result}</span><textarea value={result} required minLength={2} maxLength={1200} onChange={(event) => setResult(event.target.value)} /></label>
        <label className="cd-field"><span className="cd-field__label">{p.interaction.next}</span><input value={next} maxLength={300} onChange={(event) => setNext(event.target.value)} /></label>
        <label className="cd-field"><span className="cd-field__label">{p.interaction.due}</span><input type="date" value={date} disabled={!next.trim()} onChange={(event) => setDate(event.target.value)} /></label>
      </div>
      {error ? <p className="cd-band cd-band--error cd-band--inline" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
      <div className="cd-actions">
        <button type="submit" className="cd-btn is-primary is-sm" disabled={busy}>{p.interaction.save}</button>
        <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => setOpen(false)}>{p.form.cancel}</button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* the forms                                                           */
/* ------------------------------------------------------------------ */
function PropertyChecks({ value, onChange, legend }: { value: string[]; onChange: (next: string[]) => void; legend: string }) {
  return (
    <fieldset className="cd-roles cd-roles--inline">
      <legend>{legend}</legend>
      {Object.keys(propertyLabel).map((slug) => (
        <label key={slug} className={`cd-role${value.includes(slug) ? " is-on" : ""}`}>
          <input type="checkbox" checked={value.includes(slug)} onChange={(event) => onChange(event.target.checked ? [...value, slug] : value.filter((item) => item !== slug))} />
          <span><b>{propertyName(slug)}</b></span>
        </label>
      ))}
    </fieldset>
  );
}

function OwnerSelect({ ctx, value, onChange, id }: { ctx: Ctx; value: string; onChange: (id: string) => void; id: string }) {
  const p = usePartnersText();
  const fmt = useFmt();
  return (
    <select id={id} className="cd-select" value={value} required onChange={(event) => onChange(event.target.value)}>
      <option value="" disabled>{p.form.choose}</option>
      {leadersOf(ctx).map((person) => <option key={person.id} value={person.id}>{fmt.person(person.name)}</option>)}
    </select>
  );
}

function PartnerForm({ ctx, data, partner, api, onClose, onDone }: { ctx: Ctx; data: PartnersData; partner: Partner | null; api: PartnersApi; onClose: () => void; onDone: (text: string, id: string) => void }) {
  const p = usePartnersText();
  const leaders = leadersOf(ctx);
  const [company, setCompany] = useState(partner?.company ?? "");
  const [representative, setRepresentative] = useState(partner?.representative ?? "");
  const [phone, setPhone] = useState(partner?.phone ?? "");
  const [email, setEmail] = useState(partner?.email ?? "");
  const [ownerId, setOwnerId] = useState(partner?.ownerId ?? (leaders.some((person) => person.id === ctx.actor.id) ? ctx.actor.id : ""));
  const [status, setStatus] = useState<CoopStatus>(partner?.status ?? "prospect");
  const [properties, setProperties] = useState<string[]>(partner?.properties ?? []);
  const [terms, setTerms] = useState(partner?.terms ?? "");
  const [result, setResult] = useState(partner?.result ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const termsField = data.supplied.terms ? { terms } : {};
    const outcome = partner
      ? await api.update(partner.id, {
        ...(representative !== (partner.representative ?? "") ? { representative } : {}), ...(phone !== (partner.phone ?? "") ? { phone } : {}),
        ...(email !== (partner.email ?? "") ? { email } : {}), ...(ownerId !== partner.ownerId ? { ownerId } : {}), ...(status !== partner.status ? { status } : {}),
        ...(properties.join() !== partner.properties.join() ? { properties } : {}), ...(data.supplied.terms && terms !== (partner.terms ?? "") ? { terms } : {}),
        ...(result !== (partner.result ?? "") ? { result } : {}),
      })
      : await api.create({ company, representative, phone, email, ownerId, status, properties, terms: "", result, ...termsField });
    setBusy(false);
    if (outcome.ok) onDone(partner ? p.saved : p.created, outcome.data.id);
    else if (!outcome.waiting) setError(reasonWords(p, outcome.code));
  };
  return (
    <Drawer title={partner ? partner.company : p.form.titleNew} kicker={partner ? p.form.titleEdit : p.card.kicker} onClose={onClose} size="lg">
      <form onSubmit={(event) => void submit(event)}>
        <div className="cd-grid2">
          <label className="cd-field cd-grid2__full">
            <span className="cd-field__label">{p.form.company}{partner ? <em>{p.form.companyLocked}</em> : null}</span>
            <input value={company} readOnly={Boolean(partner)} required minLength={2} maxLength={160} onChange={(event) => setCompany(event.target.value)} />
          </label>
          <label className="cd-field"><span className="cd-field__label">{p.form.representative}</span><input value={representative} maxLength={120} onChange={(event) => setRepresentative(event.target.value)} /></label>
          <label className="cd-field"><span className="cd-field__label">{p.form.phone}</span><input type="tel" value={phone} maxLength={40} onChange={(event) => setPhone(event.target.value)} /></label>
          <label className="cd-field"><span className="cd-field__label">{p.form.email}</span><input type="email" value={email} maxLength={160} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="cd-field" htmlFor="partner-owner"><span className="cd-field__label">{p.form.owner}<em>{p.form.ownerHint}</em></span><OwnerSelect ctx={ctx} id="partner-owner" value={ownerId} onChange={setOwnerId} /></label>
          <label className="cd-field"><span className="cd-field__label">{p.form.status}</span>
            <select className="cd-select" value={status} onChange={(event) => setStatus(event.target.value as CoopStatus)}>{COOP_STATUSES.map((value) => <option key={value} value={value}>{p.coop[value]}</option>)}</select>
          </label>
          <div className="cd-grid2__full"><PropertyChecks legend={p.form.properties} value={properties} onChange={setProperties} /></div>
          {data.supplied.terms ? <label className="cd-field cd-grid2__full"><span className="cd-field__label">{p.form.terms}<em>{p.form.termsHint}</em></span><textarea value={terms} maxLength={1000} onChange={(event) => setTerms(event.target.value)} /></label> : null}
          <label className="cd-field cd-grid2__full"><span className="cd-field__label">{p.form.result}</span><textarea value={result} maxLength={1000} onChange={(event) => setResult(event.target.value)} /></label>
        </div>
        {error ? <p className="cd-band cd-band--error cd-band--inline" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
        <div className="cd-actions">
          <button type="submit" className="cd-btn is-primary" disabled={busy}>{partner ? p.form.save : p.form.create}</button>
          <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{p.form.cancel}</button>
        </div>
      </form>
    </Drawer>
  );
}

/**
 * A client registered from a partner — the same form as 0b's «Новый потенциальный арендатор» (d5's kit v2: Field marks, DueField in the
 * Desk's zone, FormActions sticky at the bottom, the question before closing unsaved changes) and the same words for the same fields.
 */
function ReferralForm({ ctx, partner, api, onClose }: { ctx: Ctx; partner: Partner; api: PartnersApi; onClose: () => void }) {
  const p = usePartnersText();
  const leaders = leadersOf(ctx);
  const [blank] = useState<ReferralInput>(() => ({
    company: "", businessSegment: "", contactName: "", phone: "", email: "", propertyId: partner.properties[0] ?? "", needs: "", source: "brokers", sourceDetail: "",
    ownerId: leaders.some((person) => person.id === partner.ownerId) ? partner.ownerId : "", firstAction: "", firstActionDue: dueOf(ctx, tomorrow(ctx), "10:00"),
  }));
  const [form, setForm] = useState<ReferralInput>(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<ReferralAnswer | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const dirty = !answer && (Object.keys(blank) as (keyof ReferralInput)[]).some((key) => form[key] !== blank[key]);
  const guard = useUnsavedGuard(dirty);
  const close = () => { if (guard.confirmLeave()) onClose(); };
  const set = <K extends keyof ReferralInput>(key: K) => (value: ReferralInput[K]) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    // the browser's own checks (required, lengths, e-mail) first; the due moment is not a native field — said in words
    if (formRef.current && !formRef.current.reportValidity()) return;
    if (form.firstActionDue === null) { setError(p.reason.next_due); return; }
    setBusy(true);
    setError("");
    const outcome = await api.refer(partner.id, form);
    setBusy(false);
    if (outcome.ok) setAnswer(outcome.data);
    else if (!outcome.waiting) setError(reasonWords(p, outcome.code));
  };
  if (answer) {
    const client = answer.clientId ? ctx.state.clients.find((item) => item.id === answer.clientId) ?? null : null;
    const disputed = answer.attribution === "disputed";
    return (
      <Drawer title={p.refer.title} kicker={partner.company} onClose={onClose} size="lg">
        <p className={`cd-band ${disputed ? "cd-band--warn" : "cd-band--ok"}`} role="status">
          <Icon name={disputed ? "alert" : "checkCircle"} size={18} />
          <span>{disputed ? p.refer.disputed(answer.matches.map((kind) => p.match[kind] ?? kind).join(", ")) : p.refer.created}</span>
        </p>
        {!disputed && !serverMode ? <p className="cd-muted">{p.refer.createdDemo}</p> : null}
        <div className="cd-actions">
          <button type="button" className="cd-btn is-primary" onClick={onClose}>{p.refer.done}</button>
          {client ? <button type="button" className="cd-btn is-secondary" onClick={() => ctx.open({ client: client.id })}>{p.refer.openClient}</button> : null}
          <button type="button" className="cd-btn is-tertiary" onClick={() => { setAnswer(null); setForm(blank); }}>{p.refer.another}</button>
        </div>
      </Drawer>
    );
  }
  return (
    <Drawer title={p.refer.title} kicker={partner.company} onClose={close} size="lg">
      <p className="cd-notice"><Icon name="shield" size={16} /><span>{p.refer.lead}</span></p>
      <form ref={formRef} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <div className="cd-grid2">
          <Field label={p.refer.company} required>{(control) => <input {...control} value={form.company} required minLength={2} maxLength={160} onChange={(event) => set("company")(event.target.value)} />}</Field>
          <Field label={p.refer.segment} required>{(control) => <input {...control} value={form.businessSegment} required minLength={2} maxLength={100} onChange={(event) => set("businessSegment")(event.target.value)} />}</Field>
          <Field label={p.refer.contact} required>{(control) => <input {...control} value={form.contactName} required minLength={2} maxLength={120} onChange={(event) => set("contactName")(event.target.value)} />}</Field>
          <Field label={p.refer.phone} hint={p.refer.contactHint}>{(control) => <input {...control} type="tel" value={form.phone} maxLength={40} onChange={(event) => set("phone")(event.target.value)} />}</Field>
          <Field label={p.refer.email}>{(control) => <input {...control} type="email" value={form.email} maxLength={160} onChange={(event) => set("email")(event.target.value)} />}</Field>
          <Field label={p.refer.property} required>{(control) => (
            <select {...control} className="cd-select" value={form.propertyId} required onChange={(event) => set("propertyId")(event.target.value)}>
              <option value="" disabled>{p.form.choose}</option>
              {Object.keys(propertyLabel).map((slug) => <option key={slug} value={slug}>{propertyName(slug)}</option>)}
            </select>
          )}</Field>
        </div>
        <Field label={p.refer.needs} hint={p.refer.needsHint} required>{(control) => <textarea {...control} rows={2} value={form.needs} required minLength={2} maxLength={1200} onChange={(event) => set("needs")(event.target.value)} />}</Field>
        <div className="cd-grid2">
          <Field label={p.refer.source} required>{(control) => <SourceSelect id={control.id} value={form.source} onChange={set("source")} required />}</Field>
          <Field label={p.refer.sourceDetail} optional>{(control) => <input {...control} value={form.sourceDetail} maxLength={300} onChange={(event) => set("sourceDetail")(event.target.value)} />}</Field>
          <Field label={p.refer.owner} required>{(control) => <OwnerSelect ctx={ctx} id={control.id} value={form.ownerId} onChange={set("ownerId")} />}</Field>
        </div>
        <Field label={p.refer.action} required>{(control) => <input {...control} value={form.firstAction} required minLength={2} maxLength={300} onChange={(event) => set("firstAction")(event.target.value)} />}</Field>
        <DueField label={p.refer.due} value={form.firstActionDue} onChange={set("firstActionDue")} min={ctx.now} required />
        <FormActions onSave={() => void submit()} onCancel={close} busy={busy} dirty={dirty} error={error || null} saveLabel={p.refer.submit} />
      </form>
    </Drawer>
  );
}

function ResolveForm({ ctx, data, referral, api, onClose, onDone }: { ctx: Ctx; data: PartnersData; referral: Referral; api: PartnersApi; onClose: () => void; onDone: (text: string) => void }) {
  const p = usePartnersText();
  const fmt = useFmt();
  const partner = data.partners.find((item) => item.id === referral.partnerId) ?? null;
  const matched = referral.matchedClientId ? ctx.state.clients.find((item) => item.id === referral.matchedClientId) ?? null : null;
  const canAccept = Boolean(referral.clientId || referral.matchedClientId);
  const options: [Exclude<Attribution, "pending">, string][] = [
    ["accepted", referral.matchedClientId && !referral.clientId ? p.resolve.acceptMatch : p.resolve.accept],
    ...(referral.attribution === "pending" ? [["disputed", p.resolve.keep] as [Exclude<Attribution, "pending">, string]] : []),
    ["rejected", p.resolve.reject],
  ];
  const [status, setStatus] = useState<Exclude<Attribution, "pending">>(canAccept ? "accepted" : "rejected");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reasonCode = referral.attributionReason ? p.attributionReason[referral.attributionReason] ?? referral.attributionReason : null;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const outcome = await api.resolve(referral.id, { status, reason });
    setBusy(false);
    if (outcome.ok) onDone(p.resolve.done(p.attribution[outcome.data.attribution]));
    else if (!outcome.waiting) setError(reasonWords(p, outcome.code));
  };
  return (
    <Drawer title={referral.company ?? referral.contactName} kicker={p.resolve.title} onClose={onClose} size="md" head={<AttributionChip status={referral.attribution} />}>
      <dl className="cd-facts">
        <Fact label={p.cols.partner}>{partner?.company ?? referral.partnerId}</Fact>
        <Fact label={p.refer.contact}>{referral.contactName || p.card.notSet}</Fact>
        <Fact label={p.cols.property}>{referral.propertyId ? propertyName(referral.propertyId) : p.card.notSet}</Fact>
        <Fact label={p.cols.date}>{fmt.stamp(ctx.state, referral.createdAt)}</Fact>
        {reasonCode ? <Fact label={p.cols.attribution}>{reasonCode}</Fact> : null}
        {referral.matchedClientId ? (
          <Fact label={p.resolve.match}>
            {matched ? <button type="button" className="cd-link" onClick={() => ctx.open({ client: matched.id })}>{matched.company || matched.name} · {p.resolve.openMatch}</button> : <span className="cd-muted">{p.resolve.matchHidden}</span>}
          </Fact>
        ) : null}
      </dl>
      <p className="cd-notice"><Icon name="lock" size={16} /><span>{p.resolve.lead}</span></p>
      <form onSubmit={(event) => void submit(event)}>
        <div className="cd-choice" role="radiogroup" aria-label={p.resolve.title}>
          {options.map(([value, label]) => (
            <button key={value} type="button" role="radio" aria-checked={status === value} className="cd-choice__item" disabled={value === "accepted" && !canAccept} onClick={() => setStatus(value)}>
              <span>{label}</span>{status === value ? <Icon name="check" size={16} /> : null}
            </button>
          ))}
        </div>
        {!canAccept ? <p className="cd-muted">{p.resolve.noClient}</p> : null}
        <label className="cd-field"><span className="cd-field__label">{p.resolve.reason}<em>{p.resolve.reasonHint}</em></span><textarea value={reason} required minLength={2} maxLength={800} onChange={(event) => setReason(event.target.value)} /></label>
        {error ? <p className="cd-band cd-band--error cd-band--inline" role="alert"><Icon name="alert" size={16} /><span>{error}</span></p> : null}
        <div className="cd-actions">
          <button type="submit" className="cd-btn is-primary" disabled={busy}>{p.resolve.submit}</button>
          <button type="button" className="cd-btn is-tertiary" onClick={onClose}>{p.form.cancel}</button>
        </div>
      </form>
    </Drawer>
  );
}
