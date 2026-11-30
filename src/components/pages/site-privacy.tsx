import type { ReactNode } from "react";
import { PageShell } from "@/components/page-shell";
import { R3Label } from "@/components/r3";
import { typeset } from "@/lib/careers";
import { sitePrivacyBody, sitePrivacyCopy, sitePrivacyReady, sitePrivacyVersion } from "@/lib/site-privacy";
import type { SiteLocale } from "@/lib/site-data";

/**
 * THE SITE'S PRIVACY POLICY — /privacy/ (RM, 30.11). The text of src/data/site-privacy.json rendered as written: «### 3.N.» headings
 * (shown as «N.», the page itself being the policy), paragraphs, lists with one nested level, the purposes table, **bold**, *italic*.
 * A bracketed placeholder is marked (`data-sp-pending`) on the OWNER preview; production builds the page only once none remains.
 */
type Block = { kind: "h2"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: { text: string; children: string[] }[] } | { kind: "table"; head: string[]; rows: string[][] };

function blocks(source: string): Block[] {
  const out: Block[] = [];
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  const flush = () => { if (paragraph.length) out.push({ kind: "p", text: paragraph.join(" ") }); paragraph = []; };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) { flush(); continue; }
    if (line.startsWith("### ")) { flush(); out.push({ kind: "h2", text: line.slice(4).replace(/^3\.(\d+)\.\s*/, "$1. ") }); continue; }
    if (line.startsWith("|")) {
      flush();
      const rows: string[][] = [];
      for (; i < lines.length && lines[i].startsWith("|"); i += 1) rows.push(lines[i].replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
      i -= 1;
      out.push({ kind: "table", head: rows[0], rows: rows.slice(1).filter((row) => !row.every((cell) => /^-+$/.test(cell))) });
      continue;
    }
    if (/^- /.test(line)) {
      flush();
      const items: { text: string; children: string[] }[] = [];
      for (; i < lines.length && (/^- /.test(lines[i]) || /^ {2,}- /.test(lines[i]) || /^ {2,}\S/.test(lines[i])); i += 1) {
        const current = lines[i];
        if (/^- /.test(current)) items.push({ text: current.slice(2), children: [] });
        else if (/^ {2,}- /.test(current)) items[items.length - 1].children.push(current.trim().slice(2));
        else {
          // a wrapped line continues the last item (or its last child)
          const last = items[items.length - 1];
          if (last.children.length) last.children[last.children.length - 1] += ` ${current.trim()}`;
          else last.text += ` ${current.trim()}`;
        }
      }
      i -= 1;
      out.push({ kind: "ul", items });
      continue;
    }
    paragraph.push(line.trim());
  }
  flush();
  return out;
}

/** **bold**, *italic* and the bracketed placeholders, typeset for the language */
function inline(text: string, locale: SiteLocale, key = "i"): ReactNode[] {
  const parts = typeset(text, locale).split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]\n]{1,120}\])/g).filter(Boolean);
  return parts.map((part, index) => {
    const id = `${key}-${index}`;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={id}>{inline(part.slice(2, -2), locale, id)}</strong>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={id}>{inline(part.slice(1, -1), locale, id)}</em>;
    if (part.startsWith("[") && part.endsWith("]")) return <mark key={id} className="cr-pending" data-sp-pending="">{part}</mark>;
    return part;
  });
}

export function SitePrivacyPage({ locale }: { locale: SiteLocale }) {
  const c = sitePrivacyCopy;
  return (
    <PageShell locale={locale} mainClassName="r3-page r4-page cr-page cr-privacy sp-page">
      <section className="r3-sec r3-sec--ivory">
        <div className="r3-shell cr-privacy__shell">
          <R3Label>{c.label[locale]}</R3Label>
          <h1 className="cr-privacy__title">{c.title[locale]}</h1>
          {!sitePrivacyReady ? <p className="cr-privacy__draft" role="note">{c.draft[locale]}</p> : null}
          <div className="sp-body">
            {blocks(sitePrivacyBody[locale]).map((block, index) => {
              const key = `b${index}`;
              if (block.kind === "h2") return <h2 key={key}>{inline(block.text, locale, key)}</h2>;
              if (block.kind === "p") return <p key={key}>{inline(block.text, locale, key)}</p>;
              if (block.kind === "ul") return (
                <ul key={key}>
                  {block.items.map((item, n) => (
                    <li key={`${key}-${n}`}>
                      {inline(item.text, locale, `${key}-${n}`)}
                      {item.children.length ? <ul>{item.children.map((child, m) => <li key={`${key}-${n}-${m}`}>{inline(child, locale, `${key}-${n}-${m}`)}</li>)}</ul> : null}
                    </li>
                  ))}
                </ul>
              );
              return (
                <div key={key} className="sp-table">
                  <table>
                    <thead><tr>{block.head.map((cell, n) => <th key={n} scope="col">{inline(cell, locale, `${key}-h${n}`)}</th>)}</tr></thead>
                    <tbody>{block.rows.map((row, n) => <tr key={n}>{row.map((cell, m) => <td key={m}>{inline(cell, locale, `${key}-${n}-${m}`)}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              );
            })}
          </div>
          {sitePrivacyVersion ? <p className="cr-privacy__law">{c.version[locale]} {sitePrivacyVersion}</p> : null}
        </div>
      </section>
    </PageShell>
  );
}
