"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { initialsOf } from "@/components/commercial-desk/labels";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { usePremiumText } from "@/components/commercial-desk/premium-text";
import type { ChatStatus, DemoVisit } from "@/components/visit-planner/store";
import type { DealStage } from "@/lib/visits/engine";
import { useFunnelText } from "@/components/commercial-desk/funnel-text";

/**
 * COMMERCIAL DESK — the shared pieces of the workspace (OWNER «PREMIUM REAL ESTATE WORKSPACE» §12–§13): page headings, panels, key
 * figures, empty states, avatars and the status chips. A status is always colour + icon + word — never colour alone.
 */

export function PageHead({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="cd-head">
      <div className="cd-head__text">
        {eyebrow ? <p className="cd-eyebrow">{eyebrow}</p> : null}
        <h1 className="cd-title">{title}</h1>
        {lead ? <p className="cd-lead">{lead}</p> : null}
      </div>
      {children ? <div className="cd-head__aside">{children}</div> : null}
    </header>
  );
}

export function Panel({ title, count, action, children, className, id }: { title?: string; count?: number; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section className={className ? `cd-panelbox ${className}` : "cd-panelbox"} aria-label={title} id={id}>
      {title ? (
        <header className="cd-panelbox__head">
          <h2 className="cd-panelbox__title">{title}{count !== undefined ? <span className="cd-count">{count}</span> : null}</h2>
          {action ? <div className="cd-panelbox__action">{action}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ text, icon = "check" }: { text: string; icon?: IconName }) {
  return <p className="cd-empty"><Icon name={icon} size={18} /><span>{text}</span></p>;
}

export function Kpi({ label, value, note, tone, icon, onClick }: { label: string; value: ReactNode; note?: string; tone?: "attention" | "success" | "info" | "pending"; icon: IconName; onClick?: () => void }) {
  // a figure the Desk cannot know («—») is said in words — never read as a zero (premium UI pass, 09.12.2026)
  const noData = usePremiumText().noData;
  const empty = value === "—" || value === null || value === undefined;
  const body = (
    <>
      <span className="cd-kpi__top"><span className="cd-kpi__icon"><Icon name={icon} size={18} /></span><span className="cd-kpi__label">{label}</span></span>
      <b className="cd-kpi__value">{empty ? <><span aria-hidden="true">—</span><span className="cd-kpi__nodata">{noData}</span></> : value}</b>
      {note ? <span className="cd-kpi__note">{note}</span> : null}
    </>
  );
  const className = `cd-kpi${tone && !empty ? ` is-${tone}` : ""}${empty ? " is-empty" : ""}`;
  return onClick ? <button type="button" className={className} onClick={onClick}>{body}</button> : <div className={className}>{body}</div>;
}

/** the empty column of a board: a calm word instead of a dash */
export function BoardEmpty() {
  return <p className="cd-board__empty">{usePremiumText().boardEmpty}</p>;
}

export function Avatar({ name, size = "md", tone }: { name: string; size?: "sm" | "md" | "lg"; tone?: "dark" | "light" }) {
  return <span className={`cd-avatar is-${size}${tone ? ` is-${tone}` : ""}`} aria-hidden="true">{initialsOf(name)}</span>;
}

export type Tone = "attention" | "success" | "info" | "pending" | "neutral" | "done";

export function Chip({ tone, icon, label }: { tone: Tone; icon: IconName; label: string }) {
  return <span className={`cd-chip is-${tone}`}><Icon name={icon} size={14} /><span>{label}</span></span>;
}

const visitTone: Record<DemoVisit["status"], [Tone, IconName]> = {
  requested: ["attention", "hourglass"], confirmed: ["success", "check"], completed: ["done", "checkCircle"], no_show: ["neutral", "ban"], cancelled: ["neutral", "xCircle"], declined: ["neutral", "xCircle"],
};
const stageTone: Record<DealStage, [Tone, IconName]> = {
  new: ["attention", "dot"], visit_planned: ["info", "calendar"], visited: ["info", "eye"], offer_sent: ["pending", "offer"], negotiation: ["pending", "deals"], won: ["success", "checkCircle"], lost: ["neutral", "xCircle"],
};
const chatTone: Record<ChatStatus, [Tone, IconName]> = {
  new: ["attention", "dot"], progress: ["info", "clock"], viewing: ["success", "calendar"], negotiation: ["pending", "deals"], closed: ["neutral", "check"],
};

export function StatusChip({ status }: { status: DemoVisit["status"] }) {
  const t = useDeskText();
  const [tone, icon] = visitTone[status];
  return <Chip tone={tone} icon={icon} label={t.visitStatus[status]} />;
}

export function StageChip({ stage }: { stage: DealStage }) {
  const t = useDeskText();
  const F = useFunnelText();
  // the client card summarises the Active Leasing funnel (Codex 0019): a stage the earlier list does not know (qualification, presentation …) reads from the funnel's words
  const [tone, icon] = stageTone[stage] ?? ["info", "deals"];
  return <Chip tone={tone} icon={icon} label={t.stage[stage] ?? F.stage[stage] ?? String(stage)} />;
}

export function ChatStatusChip({ status }: { status: ChatStatus }) {
  const t = useDeskText();
  const [tone, icon] = chatTone[status];
  return <Chip tone={tone} icon={icon} label={t.chatStatus[status]} />;
}

/** where a dialogue or an enquiry comes from — an icon of its own per channel, always with its name */
const channelIcon: Record<string, IconName> = { site: "globe", assistant: "globe", telegram: "telegram", "999": "classified", "999-call": "phone", phone: "phone", desk: "desk", tour: "eye", terms: "offer" };
export function SourceTag({ source, label }: { source: string; label: string }) {
  return <span className={`cd-source is-${source.replace(/[^a-z0-9-]/g, "")}`}><Icon name={channelIcon[source] ?? "dot"} size={14} /><span>{label}</span></span>;
}

/* ---------------- the compact sidebar: one remembered choice of this browser ---------------- */
const COMPACT_KEY = "megaparc:desk:compact";
let memoryCompact: boolean | null = null;
const compactListeners = new Set<() => void>();
const readCompact = () => {
  if (memoryCompact !== null) return memoryCompact;
  try { return window.localStorage.getItem(COMPACT_KEY) === "1"; } catch { return false; }
};
export function setCompact(next: boolean) {
  memoryCompact = next;
  try { window.localStorage.setItem(COMPACT_KEY, next ? "1" : "0"); } catch { /* this page only */ }
  compactListeners.forEach((listener) => listener());
}
export function useCompact(): boolean {
  return useSyncExternalStore((listener) => { compactListeners.add(listener); return () => { compactListeners.delete(listener); }; }, readCompact, () => false);
}
