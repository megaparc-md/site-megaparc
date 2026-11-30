import Link from "next/link";
import { r3 } from "@/components/land-experience/copy-r3";
import { R3Label } from "@/components/r3";
import { Icon } from "@/components/ui";
import type { SiteLocale } from "@/lib/site-data";

/**
 * «ОБСУДИТЬ ЭКОНОМИКУ ВАШЕГО ПРОЕКТА» — the commercial block that stands where the calculator stands on the public site (OWNER «DROCHIA R3 ·
 * DESIGN PRODUCTION RELEASE», 2026-11-24 §3): Development Calculator 3.0 stays on the OWNER Preview until the independent Codex re-audit,
 * the 2.1 calculator is withdrawn, and the public page offers an individual consultation instead — no figure, no formula, no promise of a
 * return. Site-neutral: the place comes from the configuration.
 */
export function EconomicsConsult({ locale, place, discussHref, mailHref, phoneHref, phone }: { locale: SiteLocale; place: string; discussHref: string; mailHref: string; phoneHref: string; phone: string }) {
  const c = r3.consult;
  return (
    <section className="r3-sec lx-sec r3x-sec r3x-consult" id="model" aria-labelledby="r3x-consult-title">
      <div className="r3-shell r3x-consult__grid">
        <div data-reveal>
          <R3Label>{c.kicker[locale]}</R3Label>
          <h2 className="r3x-title" id="r3x-consult-title">{c.title[locale]}</h2>
          <p className="r3x-lead">{c.lead[locale].replaceAll("{place}", place)}</p>
          <div className="r3x-actions">
            <Link className="r3x-btn r3x-btn--dark" href={discussHref}><span>{c.book[locale]}</span><Icon size={16} /></Link>
            <a className="r3x-link r3x-link--dark" href={mailHref}><span>{c.send[locale]}</span><Icon size={16} /></a>
            <a className="r3x-link r3x-link--dark" href={phoneHref}><span>{phone}</span><Icon size={16} /></a>
          </div>
        </div>
        <div className="r3x-consult__card" data-reveal>
          <p className="r3x-consult__k">{c.together[locale]}</p>
          <ol className="r3x-consult__list">
            {c.points.map((x, i) => (
              <li key={x.title.en}>
                <span className="r3x-consult__no">{String(i + 1).padStart(2, "0")}</span>
                <p className="r3x-consult__t">{x.title[locale]}</p>
                <p className="r3x-consult__d">{x.text[locale]}</p>
              </li>
            ))}
          </ol>
          <p className="r3x-consult__note">{c.note[locale]}</p>
        </div>
      </div>
    </section>
  );
}
