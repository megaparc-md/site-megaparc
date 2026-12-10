"use client";

import type { Ctx } from "@/components/commercial-desk/cards";
import { chooseDeskLang, DESK_LANGS, useDeskLang, useDeskText, type DeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt } from "@/components/commercial-desk/labels";
import { Avatar, PageHead, Panel, setCompact, useCompact } from "@/components/commercial-desk/ui";
import { sendDesk, serverMode } from "@/components/visit-planner/remote";
import { useDeskRemote } from "@/components/visit-planner/use-store";
import { permissionsOf } from "@/lib/visits/engine";

/**
 * COMMERCIAL DESK — «НАСТРОЙКИ» (OWNER «PREMIUM REAL ESTATE WORKSPACE» §6, 04.12.2026): what the employee sets for themselves on this
 * device (the interface language, the compact menu), their account as the server knows it, and — for the administrator and management,
 * the only roles the server sends it to — the state of the system with its real reasons. Nothing here changes a right or a record, except
 * one shared setting (OWNER 10.12.2026): the working Telegram group's language RU / RO / EN — shown while the server sends it, changed by
 * the administrator only (staff.manage; the server checks it again and journals the change), the same setting as /lang in the group.
 */
type Area = { ready: boolean; reasons: string[] };
export type Readiness = { checkedAt: number; technical: Area; chat: Area; desk: Area; planner: Area; operations: Area };

/** P1-MON-001 — what keeps the work from running, with its real reasons (shown to the administrator and management only: the server sends it to them only) */
export function readinessLines(readiness: Readiness | null, t: DeskText) {
  if (!readiness) return [];
  const areas: [keyof DeskText["readiness"]["areas"], Readiness["planner"] | undefined][] = [["planner", readiness.planner], ["desk", readiness.desk], ["chat", readiness.chat], ["operations", readiness.operations], ["technical", readiness.technical]];
  const words = (reason: string) => {
    const at = reason.indexOf(":");
    const code = at >= 0 ? reason.slice(0, at) : reason;
    const arg = at >= 0 ? reason.slice(at + 1) : "";
    if (!t.readiness.words[code] && code.startsWith("telegram_")) return t.readiness.telegramCode(code);
    return t.readiness.words[code]?.(code === "no_conductors" || code === "no_slots_7d" || code === "schedule_missing" ? (arg === "moscova-20" ? "Moscova 20" : arg) : arg) ?? reason;
  };
  return areas.filter(([, area]) => area && !area.ready).map(([key, area]) => ({ key, label: t.readiness.areas[key], text: [...new Set(area?.reasons ?? [])].map(words).join("; ") }));
}
export function Settings({ ctx, readiness }: { ctx: Ctx; readiness: Readiness | null }) {
  const t = useDeskText();
  const lang = useDeskLang();
  const fmt = useFmt();
  const compact = useCompact();
  const s = t.settings;
  const lines = readinessLines(readiness, t);
  const remote = useDeskRemote();
  const groupLang = serverMode ? ((remote.state as { telegram?: { groupLang?: string } } | null)?.telegram?.groupLang ?? null) : null;
  const group = groupLang && (DESK_LANGS as readonly string[]).includes(groupLang) ? (groupLang as (typeof DESK_LANGS)[number]) : null;
  const admin = ctx.may("staff.manage");
  const setGroupLang = (code: (typeof DESK_LANGS)[number]) => {
    if (code !== group) void sendDesk([{ method: "PUT", path: "/v1/desk/telegram/lang", body: { lang: code }, label: s.groupLang }]);
  };
  return (
    <>
      <PageHead eyebrow={t.nav.settings} title={s.title} lead={s.lead} />
      <div className="cd-grid-half">
        <Panel title={s.language}>
          <div className="cd-choice" role="radiogroup" aria-label={s.language}>
            {DESK_LANGS.map((code) => (
              <button key={code} type="button" role="radio" aria-checked={lang === code} className="cd-choice__item" onClick={() => chooseDeskLang(code)}>
                <span className="cd-choice__code">{code.toUpperCase()}</span><span>{t.locale[code]}</span>{lang === code ? <Icon name="check" size={18} /> : null}
              </button>
            ))}
          </div>
          <p className="cd-muted">{s.languageNote}</p>
        </Panel>
        <Panel title={s.view}>
          <label className="cd-switch">
            <input type="checkbox" checked={compact} onChange={(event) => setCompact(event.target.checked)} />
            <span className="cd-switch__track" aria-hidden="true"><span /></span>
            <span className="cd-switch__text"><b>{s.compact}</b><span>{s.compactNote}</span></span>
          </label>
        </Panel>
      </div>
      <Panel title={s.account}>
        <div className="cd-account">
          <Avatar name={ctx.actor.name} size="lg" />
          <div>
            <p className="cd-account__name">{ctx.actor.name}</p>
            <p className="cd-account__roles">{ctx.actor.roles.map((role) => <span key={role} className="cd-tag">{t.role[role]}</span>)}</p>
            <p className="cd-muted">{s.rights(permissionsOf(ctx.actor.roles).length)}{serverMode ? ` · ${s.session}` : ""}</p>
          </div>
        </div>
      </Panel>
      {group ? (
        <Panel title={s.groupLang}>
          {admin ? (
            <div className="cd-choice" role="radiogroup" aria-label={s.groupLang}>
              {DESK_LANGS.map((code) => (
                <button key={code} type="button" role="radio" aria-checked={group === code} className="cd-choice__item" disabled={remote.busy > 0} onClick={() => setGroupLang(code)}>
                  <span className="cd-choice__code">{code.toUpperCase()}</span><span>{t.locale[code]}</span>{group === code ? <Icon name="check" size={18} /> : null}
                </button>
              ))}
            </div>
          ) : <p><span className="cd-tag">{group.toUpperCase()} · {t.locale[group]}</span></p>}
          <p className="cd-muted">{admin ? s.groupLangNote : s.groupLangReadOnly}</p>
        </Panel>
      ) : null}
      {serverMode ? (
        <Panel title={s.system}>
          {!readiness ? <p className="cd-muted">{t.readiness.notShared}</p> : lines.length ? (
            <ul className="cd-health">
              {lines.map((line) => <li key={line.key} className="is-warn"><Icon name="alert" size={18} /><span><b>{line.label}</b>{line.text}.</span></li>)}
            </ul>
          ) : <p className="cd-health-ok"><Icon name="checkCircle" size={18} /><span>{t.readiness.allReady}</span></p>}
          {readiness?.checkedAt ? <p className="cd-muted">{t.readiness.checkedAt(fmt.stamp(ctx.state, readiness.checkedAt))}</p> : null}
        </Panel>
      ) : null}
    </>
  );
}
