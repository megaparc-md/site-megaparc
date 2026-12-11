"use client";

import type { Ctx } from "@/components/commercial-desk/cards";
import { PrototypeMark } from "@/components/commercial-desk/kit-v2";
import { useQueryParam } from "@/components/commercial-desk/nav-state";
import { IntelActionsTab, IntelContentTab } from "@/components/commercial-desk/proto-intel-actions";
import { INTEL_TABS, useIntelCommonText, type IntelTab } from "@/components/commercial-desk/proto-intel-common";
import { PageHead } from "@/components/commercial-desk/ui";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the workspace (OWNER 11.12.2026, a UI prototype for the 12:00 presentation). The second
 * part of «Аналитика» (`#analytics?part=intel&tab=…`), never a separate system: the tabs read the Desk's own sections by link (tasks,
 * active search, channels, content plan, the site, budgets). Owner of this file: session 6f (tabs overview · demand · competitors · seo ·
 * sources); the tabs content · actions live in proto-intel-actions.tsx (session d5). Imported only through prototypes.tsx.
 */
export function SearchIntelPrototype({ ctx }: { ctx: Ctx }) {
  const w = useIntelCommonText();
  const [tab, goTab] = useQueryParam<IntelTab>("tab", INTEL_TABS, "overview");
  return (
    <div className="cd-stack cd-intel">
      <PageHead eyebrow={w.parts.intel} title={w.tabs[tab]} lead={w.demo} />
      <PrototypeMark variant="band" />
      <div className="cd-tabs" role="tablist" aria-label={w.parts.intel}>
        {INTEL_TABS.map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => goTab(key)}>{w.tabs[key]}</button>
        ))}
      </div>
      {tab === "content" ? <IntelContentTab ctx={ctx} />
        : tab === "actions" ? <IntelActionsTab ctx={ctx} />
        : <p className="cd-muted">{w.tabs[tab]}</p>}
    </div>
  );
}
