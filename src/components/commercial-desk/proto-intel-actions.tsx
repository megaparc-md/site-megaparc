"use client";

import "@/components/commercial-desk/proto-intel-actions.css";
import { useState } from "react";
import type { Ctx } from "@/components/commercial-desk/cards";
import { useDeskLang } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { intelAssignmentStage, putIntelAssignment } from "@/components/commercial-desk/proto-assignments";
import { TrustTag } from "@/components/commercial-desk/proto-intel-common";
import { intelAssignmentWords, useIntelActionsText, type Item } from "@/components/commercial-desk/proto-intel-actions-text";
import { Panel } from "@/components/commercial-desk/ui";
import { setAddress } from "@/components/visit-planner/use-store";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the tabs «Контент и возможности» and «Рекомендации и действия» (OWNER 11.12.2026,
 * a UI prototype for the 12:00 presentation). Owner of this file: session d5. Imported only by proto-intel.tsx (behind prototypes.tsx).
 * Demonstration only: conditional data, every figure with its kind (TrustTag); nothing is saved, sent or published. The assignment is a card
 * of this tab (the «Поручения» prototype keeps its records in its own state) with a link to «Задачи → Поручения».
 */

const go = (hash: string, query: Record<string, string | null> = {}) => setAddress({ hash, query: { part: null, tab: null, ...query }, push: true });

function ItemList({ rows }: { rows: Item[] }) {
  return (
    <ul className="cd-ia-list">
      {rows.map((row) => (
        <li key={row.id} className="cd-ia-item">
          <div className="cd-ia-item__head">
            <b>{row.title}</b>
            <TrustTag kind={row.trust} />
          </div>
          <p>{row.why}</p>
          {row.property ? <span className="cd-ia-item__prop"><Icon name="building" size={14} />{row.property}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function IntelContentTab({ ctx }: { ctx: Ctx }) {
  const words = useIntelActionsText();
  const T = words.content;
  const lang = useDeskLang();
  const n = (value: number) => value.toLocaleString(lang === "ro" ? "ro-RO" : "ru-RU");
  const [topic, setTopic] = useState<string>("m1");
  const [draft, setDraft] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  void ctx;
  const d = draft ? T.assistant.drafts[draft] : null;
  return (
    <div className="cd-stack cd-ia">
      <Panel title={T.gaps.title} count={T.gapRows.length}>
        <p className="cd-muted cd-ia__lead">{T.gaps.lead}</p>
        <ul className="cd-ia-gaps">
          {T.gapRows.map((row) => (
            <li key={row.id} className="cd-ia-gap">
              <span className="cd-ia-gap__lang" title={T.gaps.lang}>{words.lang[row.lang]}</span>
              <span className="cd-ia-gap__query">«{row.query}»</span>
              <span className="cd-ia-gap__vol"><b>≈ {n(row.volume)}</b><small>{T.gaps.volume}</small></span>
              <span className="cd-ia-gap__page"><Icon name="arrowRight" size={14} /><span>{row.page}</span></span>
              <span className="cd-ia-gap__tag"><TrustTag kind={row.trust} /></span>
            </li>
          ))}
        </ul>
      </Panel>
      <div className="cd-grid-half">
        <Panel title={T.pages.title}><p className="cd-muted cd-ia__lead">{T.pages.lead}</p><ItemList rows={T.pageRows} /></Panel>
        <Panel title={T.materials.title}><p className="cd-muted cd-ia__lead">{T.materials.lead}</p><ItemList rows={T.materialRows} /></Panel>
      </div>
      <div className="cd-grid-half">
        <Panel title={T.improve.title}><p className="cd-muted cd-ia__lead">{T.improve.lead}</p><ItemList rows={T.improveRows} /></Panel>
        <Panel title={T.assistant.title} className="cd-ia-ai" action={<TrustTag kind="ai" />}>
          <p className="cd-muted cd-ia__lead">{T.assistant.lead}</p>
          <span className="cd-ia-task__label">{T.assistant.pick}</span>
          <div className="cd-ia-ai__pick" role="radiogroup" aria-label={T.assistant.pick}>
            {T.materialRows.map((row) => (
              <button key={row.id} type="button" role="radio" aria-checked={topic === row.id} className={`cd-ia-ai__topic${topic === row.id ? " is-on" : ""}`} onClick={() => { setTopic(row.id); setDraft(null); setSent(false); }}>{row.title}</button>
            ))}
          </div>
          <div className="cd-ia-ai__actions">
            <button type="button" className="cd-btn is-secondary" onClick={() => { setDraft(topic); setSent(false); }}><Icon name="note" size={16} />{draft ? T.assistant.again : T.assistant.make}</button>
            {d && !sent ? <button type="button" className="cd-btn is-primary" onClick={() => setSent(true)}><Icon name="arrowRight" size={16} />{T.assistant.send}</button> : null}
          </div>
          {d ? (
            <article className="cd-ia-ai__draft" aria-label={T.assistant.draft}>
              <div className="cd-ia-ai__drafthead"><span>{T.assistant.draft}</span><TrustTag kind="ai" /></div>
              <h4>{d.title}</h4>
              <p>{d.lead}</p>
              <span className="cd-ia-task__label">{T.assistant.outline}</span>
              <ol>{d.outline.map((line) => <li key={line}>{line}</li>)}</ol>
              {sent ? <p className="cd-ia-ai__sent"><Icon name="hourglass" size={16} /><span><b>{T.assistant.sent}.</b> {T.assistant.sentNote}</span></p> : null}
            </article>
          ) : <p className="cd-muted cd-ia-ai__empty">{T.assistant.empty}</p>}
        </Panel>
      </div>
      <div className="cd-ia-links">
        <button type="button" className="cd-btn is-tertiary" onClick={() => go("contentPlan")}>{T.links.plan}<Icon name="arrowRight" size={16} /></button>
        <button type="button" className="cd-btn is-tertiary" onClick={() => go("site")}>{T.links.site}<Icon name="arrowRight" size={16} /></button>
      </div>
    </div>
  );
}

export function IntelActionsTab({ ctx }: { ctx: Ctx }) {
  const W = useIntelActionsText().actions;
  const lang = useDeskLang();
  // one record with «Задачи → Поручения» (RM 11.12.2026): created here, it is the same assignment there, with the same status
  const [created, setCreated] = useState(() => intelAssignmentStage() !== null);
  const [stage, setStage] = useState(() => intelAssignmentStage() ?? 0);
  const put = (next: number) => {
    const words = intelAssignmentWords();
    putIntelAssignment({ stage: next, now: Date.now(), title: words.title, text: words.text, criteria: words.criteria, personId: "s-m1", byId: ctx.actor.id, propertyId: "moscova-20", due: ctx.now + 14 * 86_400_000 });
  };
  const A = W.assignment;
  const due = new Date(ctx.now + 14 * 86_400_000).toLocaleDateString(lang === "ro" ? "ro-RO" : "ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Chisinau" });
  const last = stage >= A.statuses.length - 1;
  // the chain: up to the strategy it has happened; the assignment is «now» until created, then the tenants, then Active Leasing
  const current = !created ? 4 : last ? 6 : 5;
  return (
    <div className="cd-stack cd-ia">
      <Panel title={W.chain.title} className="cd-ia-chainbox">
        <p className="cd-muted cd-ia__lead">{W.chain.lead}</p>
        <ol className="cd-ia-chain">
          {W.steps.map((step, i) => {
            const state = i < current ? "done" : i === current ? "now" : "next";
            return (
              <li key={step.id} className={`cd-ia-step is-${state}`}>
                <span className="cd-ia-step__no" aria-hidden="true">{state === "done" ? <Icon name="check" size={14} /> : i + 1}</span>
                <div className="cd-ia-step__body">
                  <span className="cd-ia-step__state">{W.chain[state]}</span>
                  <b>{step.title}</b>
                  <p>{step.value}</p>
                  {step.note ? <p className="cd-ia-step__note"><Icon name="alert" size={14} /><span>{step.note}</span></p> : null}
                  <TrustTag kind={step.id === "assignment" && !created ? "ai" : step.trust} />
                </div>
              </li>
            );
          })}
        </ol>
      </Panel>

      <div className="cd-grid-half">
        <Panel title={A.title} className="cd-ia-task" action={<TrustTag kind={created ? "fact" : "ai"} />}>
          <blockquote className="cd-ia-task__text">{A.text}</blockquote>
          <dl className="cd-ia-task__facts">
            <div><dt>{A.property}</dt><dd>{A.propertyValue}</dd></div>
            <div><dt>{A.who}</dt><dd>{A.whoValue}</dd></div>
            <div><dt>{A.due}</dt><dd>{due}</dd></div>
          </dl>
          <span className="cd-ia-task__label">{A.criteria}</span>
          <ul className="cd-ia-task__criteria">
            {A.criteriaRows.map((row) => <li key={row} className={created && last ? "is-met" : undefined}><Icon name={created && last ? "checkCircle" : "dot"} size={14} /><span>{row}</span></li>)}
          </ul>
          {!created ? (
            <div className="cd-ia-task__go">
              <p className="cd-muted">{A.notCreated}</p>
              <button type="button" className="cd-btn is-primary" onClick={() => { put(0); setCreated(true); setStage(0); }}><Icon name="plus" size={16} />{A.create}</button>
            </div>
          ) : (
            <>
              <p className="cd-ia-task__created"><Icon name="checkCircle" size={16} /><span>{A.created}</span></p>
              <span className="cd-ia-task__label">{A.control}</span>
              <ol className="cd-ia-task__status">
                {A.statuses.map((label, i) => <li key={label} className={i < stage ? "is-done" : i === stage ? "is-now" : undefined}>{label}</li>)}
              </ol>
              {!last ? <button type="button" className="cd-btn is-secondary" onClick={() => { const next = Math.min(A.statuses.length - 1, stage + 1); put(next); setStage(next); }}><Icon name="arrowRight" size={16} />{A.advance}</button> : (
                <div className="cd-ia-task__result"><div className="cd-ia-item__head"><b>{A.result}</b><TrustTag kind="hypothesis" /></div><p>{A.resultText}</p></div>
              )}
            </>
          )}
          <div className="cd-ia-links">
            <button type="button" className="cd-btn is-tertiary" onClick={() => go("tasks", { part: "assignments" })}>{A.openTasks}<Icon name="arrowRight" size={16} /></button>
            <button type="button" className="cd-btn is-tertiary" onClick={() => go("search")}>{A.openSearch}<Icon name="arrowRight" size={16} /></button>
            <button type="button" className="cd-btn is-tertiary" onClick={() => go("today")}>{A.openHome}<Icon name="arrowRight" size={16} /></button>
          </div>
        </Panel>
        <Panel title={W.segments.title}>
          <p className="cd-muted cd-ia__lead">{W.segments.lead}</p>
          <ul className="cd-ia-list">
            {W.segmentRows.map((row) => (
              <li key={row.id} className="cd-ia-item">
                <div className="cd-ia-item__head"><b>{row.name}</b><span className="cd-ia-seg__change">{row.change}</span></div>
                <p>{row.note}</p>
                <TrustTag kind={row.trust} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="cd-grid-half">
        <Panel title={W.promo.title}><p className="cd-muted cd-ia__lead">{W.promo.lead}</p><ItemList rows={W.promoRows} /></Panel>
        <Panel title={W.sales.title}><p className="cd-muted cd-ia__lead">{W.sales.lead}</p><ItemList rows={W.salesRows} /></Panel>
      </div>
    </div>
  );
}
