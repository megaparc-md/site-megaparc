"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/commercial-desk/icons";
import { useKitNumbers } from "@/components/commercial-desk/cards-v2";
import { useKitR2Text } from "@/components/commercial-desk/kit-r2-text";

/**
 * COMMERCIAL DESK — the visual card of a property (OWNER R2, 10.12.2026; docs/DESK_DESIGN_SYSTEM.md §8). ONE card for «Главная»,
 * «Объекты», «Сайт», the media library and the offer builder: a real photograph of the property (22's `objectFrames(slug).main` — never a
 * stock picture), the name in bold, the place, the status, two to four facts with bold values and, where the section has it, the
 * occupancy on an absolute 0–100 % meter. Without an approved photograph the card shows its own graphite field with the name — never a
 * grey «no photo».
 *
 * The whole card opens the property (`onOpen`); a secondary `action` inside stays its own button. With `selected` the card is a choice
 * (role="radio") — place such cards inside <ObjectPicker>.
 */
export type ObjectFact = { label: string; value: ReactNode };

export function ObjectCard({ name, photo, icon, facts = [], status, occupancy, meta, size = "md", selected, onOpen, action, openLabel }: {
  name: string;
  /** a thing without a photograph by nature (a channel, a source): an icon tile and the status, no media block — a property never uses it */
  icon?: IconName;
  photo?: { src: string; alt?: string } | null;
  facts?: ObjectFact[];
  status?: ReactNode;
  /** per cent of the area let, as the server gives it; null = not known (the meter is not drawn) */
  occupancy?: { pct: number | null; note?: ReactNode } | null;
  meta?: ReactNode;
  size?: "lg" | "md" | "sm";
  selected?: boolean;
  onOpen?: () => void;
  action?: ReactNode;
  openLabel?: string;
}) {
  const w = useKitR2Text().object;
  const n = useKitNumbers();
  // a photograph that does not open falls back to the graphite field (a new src starts clean)
  const [failed, setFailed] = useState<string | null>(null);
  const src = photo?.src && failed !== photo.src ? photo.src : null;
  const choice = selected !== undefined;
  const pct = occupancy && occupancy.pct !== null ? Math.max(0, Math.min(100, occupancy.pct)) : null;

  const visual = icon && !photo ? (
    <span className="cd-objcard__lead">
      <span className="cd-objcard__icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      {status ? <span className="cd-objcard__state">{status}</span> : null}
    </span>
  ) : (
    <span className="cd-objcard__photo">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- the Desk shows the approved frames of the media library as stored
        <img src={src} alt={photo?.alt ?? name} loading="lazy" decoding="async" onError={() => setFailed(photo?.src ?? null)} />
      ) : (
        <span className="cd-objcard__field" aria-hidden="true"><span>{name}</span></span>
      )}
      {status ? <span className="cd-objcard__status">{status}</span> : null}
    </span>
  );
  const body = (
    <>
      {visual}
      <span className="cd-objcard__body">
        <span className="cd-objcard__head">
          <span className="cd-objcard__name">{name}</span>
          {choice ? <span className={`cd-objcard__check${selected ? " is-on" : ""}`} aria-hidden="true">{selected ? <Icon name="check" size={14} /> : null}</span> : onOpen ? <Icon name="arrowRight" size={16} className="cd-objcard__go" /> : null}
        </span>
        {meta ? <span className="cd-objcard__meta">{meta}</span> : null}
        {facts.length ? (
          <span className="cd-objcard__facts">
            {facts.map((fact) => <span key={fact.label} className="cd-objcard__fact"><span className="cd-objcard__flabel">{fact.label}</span><b className="cd-objcard__fvalue">{fact.value}</b></span>)}
          </span>
        ) : null}
        {occupancy ? (
          <span className="cd-objcard__occ">
            <span className="cd-objcard__occhead"><span>{w.occupancy}</span><b>{pct === null ? "—" : n.pct(pct)}</b></span>
            {pct !== null ? <span className="cd-objcard__meter" role="meter" aria-label={w.occupancy} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></span> : null}
            {occupancy.note ? <span className="cd-objcard__occnote">{occupancy.note}</span> : null}
          </span>
        ) : null}
      </span>
    </>
  );
  const className = `cd-objcard is-${size}${icon && !photo ? " is-plain" : ""}${choice ? " is-choice" : ""}${selected ? " is-selected" : ""}${onOpen ? " is-open" : ""}`;
  if (choice) {
    return <button type="button" role="radio" aria-checked={selected} className={className} onClick={onOpen}>{body}</button>;
  }
  if (onOpen && !action) {
    return <button type="button" className={className} onClick={onOpen} aria-label={openLabel ? `${openLabel}: ${name}` : undefined}>{body}</button>;
  }
  return (
    <article className={className}>
      {body}
      {onOpen ? <button type="button" className="cd-objcard__stretch" onClick={onOpen} aria-label={`${openLabel ?? w.open}: ${name}`} /> : null}
      {action ? <span className="cd-objcard__action">{action}</span> : null}
    </article>
  );
}

/** a choice of one property among cards (the media library, the offer builder): a radio group, the cards in one row that wraps */
export function ObjectPicker({ label, children }: { label?: string; children: ReactNode }) {
  const w = useKitR2Text().object;
  return <div className="cd-objpicker" role="radiogroup" aria-label={label ?? w.pick}>{children}</div>;
}
