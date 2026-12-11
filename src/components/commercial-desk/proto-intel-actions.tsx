"use client";

import type { Ctx } from "@/components/commercial-desk/cards";
import { useIntelCommonText } from "@/components/commercial-desk/proto-intel-common";

/**
 * COMMERCIAL DESK — «Search & Market Intelligence», the tabs «Контент и возможности» and «Рекомендации и действия» (OWNER 11.12.2026,
 * a UI prototype for the 12:00 presentation). Owner of this file: session d5. Imported only by proto-intel.tsx (behind prototypes.tsx).
 */
export function IntelContentTab({ ctx }: { ctx: Ctx }) {
  const w = useIntelCommonText();
  void ctx;
  return <p className="cd-muted">{w.tabs.content}</p>;
}

export function IntelActionsTab({ ctx }: { ctx: Ctx }) {
  const w = useIntelCommonText();
  void ctx;
  return <p className="cd-muted">{w.tabs.actions}</p>;
}
