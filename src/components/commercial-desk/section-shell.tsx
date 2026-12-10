"use client";

import { Icon } from "@/components/commercial-desk/icons";
import { Chip, PageHead, Panel } from "@/components/commercial-desk/ui";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";
import { linkTo, linkHref } from "@/components/commercial-desk/drill";
import type { DeskLink } from "@/components/commercial-desk/nav-state";

/**
 * The place of a section whose view is not built yet (OWNER «FINAL BUSINESS ARCHITECTURE», 10.12.2026: the navigation in five groups is
 * the structure for approval; the owner of each new section brings its prototype — 0b «Активный поиск» · «Договоры», 86 «Каналы привлечения»
 * · «Контент-план»). The shell says honestly what it is: a prototype place, what the section will hold, where it already works today —
 * no figures, no invented records, nothing saved. The demonstration cabinet only (PROTOTYPES_ON); the working cabinet never shows it.
 */
export type ShellKind = "search" | "contracts" | "channels" | "contentPlan";

export function SectionShell({ kind, title, related }: { kind: ShellKind; title: string; related: { label: string; link: DeskLink }[] }) {
  const w = useKitR2Text().nav.shell;
  const copy = w[kind];
  return (
    <>
      <PageHead title={title} lead={copy.lead}>
        <Chip tone="pending" icon="hourglass" label={w.badge} />
      </PageHead>
      <div className="cd-shell">
        <Panel title={w.plan} className="cd-shell__plan">
          <ul className="cd-shell__points">
            {copy.points.map((point) => <li key={point}><Icon name="check" size={16} /><span>{point}</span></li>)}
          </ul>
          <p className="cd-shell__empty"><Icon name="note" size={16} /><span>{w.empty}</span></p>
        </Panel>
        {related.length ? (
          <Panel title={w.related} className="cd-shell__related">
            <ul className="cd-shell__links">
              {related.map((item) => (
                <li key={item.label}>
                  <a className="cd-shell__link" href={linkHref(item.link)} onClick={(event) => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    linkTo(item.link, { from: title });
                  }}>
                    <span>{item.label}</span><Icon name="arrowRight" size={16} />
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </div>
    </>
  );
}
