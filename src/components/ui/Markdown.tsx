import Link from "next/link";
import type { ReactNode } from "react";

// Rendu Markdown minimal et sûr (aucun HTML brut) : titres ##/###, listes,
// citations, gras, italique, liens [texte](url), références « [[2:255]] ».
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[\[\d{1,3}:\d{1,3}\]\]|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const k = `${key}-${i++}`;
    if (t.startsWith("**")) out.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("[[")) {
      const r = t.slice(2, -2);
      const [s, a] = r.split(":");
      out.push(<Link key={k} href={`/sourate/${s}/${a}`}>{r}</Link>);
    } else if (t.startsWith("[")) {
      const mm = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const href = mm?.[2] ?? "#";
      const safe = /^(https?:\/\/|\/)/.test(href) ? href : "#";
      out.push(safe.startsWith("/") ? <Link key={k} href={safe}>{mm?.[1]}</Link> : <a key={k} href={safe} target="_blank" rel="noopener noreferrer">{mm?.[1]}</a>);
    } else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, className = "" }: { text: string | null | undefined; className?: string }) {
  if (!text?.trim()) return null;
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className={`prose-mathani ${className}`}>
      {blocks.map((b, bi) => {
        const lines = b.split("\n");
        const k = `b${bi}`;
        const isAr = /^[\s؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿.,؛،:!؟()«»"'-]+$/.test(b) && /[؀-ۿ]/.test(b);
        if (b.startsWith("### ")) return <h3 key={k}>{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k}>{inline(b.slice(3), k)}</h2>;
        if (lines.every((l) => /^\s*[-*] /.test(l))) return <ul key={k}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-*] /, ""), `${k}-${li}`)}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)] /.test(l))) return <ol key={k}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*\d+[.)] /, ""), `${k}-${li}`)}</li>)}</ol>;
        if (lines.every((l) => l.startsWith(">"))) return <blockquote key={k}>{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "), k)}</blockquote>;
        return (
          <p key={k} className={isAr ? "arabic text-xl text-ink" : undefined} dir={isAr ? "rtl" : undefined}>
            {lines.map((l, li) => (
              <span key={li}>{inline(l, `${k}-${li}`)}{li < lines.length - 1 && <br />}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
