import Link from "next/link";
import type { OccurrenceRow } from "@/lib/data/corpus";
import { verseBody, ayahMark } from "@/lib/quran";

const MARK = /^[ۖ-ۭـ]+$/u;

// Verset avec le mot ciblé mis en évidence (repéré par son rang, hors signes de pause)
export function HighlightedVerse({ text, basmala, position, ayah }: { text: string; basmala: boolean; position: number; ayah: number }) {
  const tokens = verseBody({ text_uthmani: text, basmala_prefix: basmala }).split(" ");
  // rang de chaque token parmi les mots (les signes de pause ne comptent pas)
  const ranks = tokens.reduce<number[]>((acc, t) => [...acc, (acc.at(-1) ?? 0) + (MARK.test(t) ? 0 : 1)], []);
  return (
    <p className="quran !text-2xl !leading-[2.1]" lang="ar">
      {tokens.map((t, i) => {
        if (MARK.test(t)) return <span key={i} className="text-gold">{t} </span>;
        return ranks[i] === position ? <mark key={i} className="word bg-transparent" data-hl="1">{t} </mark> : <span key={i}>{t} </span>;
      })}
      <span className="ayah-mark">{ayahMark(ayah)}</span>
    </p>
  );
}

export function OccurrenceList({ rows, startIndex }: { rows: OccurrenceRow[]; startIndex: number }) {
  return (
    <ol className="grid gap-3" start={startIndex}>
      {rows.map((r, i) => (
        <li key={r.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">#{startIndex + i} · <Link href={`/sourate/${r.verse.surah_id}/${r.verse.ayah}`} className="text-copper">{r.verse.surah_id}:{r.verse.ayah}</Link> · mot {r.position}</span>
            <Link href={`/occurrence/${r.id}`} prefetch={false} className="chip hover:!text-ink">Étudier cette occurrence →</Link>
          </div>
          <HighlightedVerse text={r.verse.text_uthmani} basmala={r.verse.ayah === 1 && r.verse.surah_id !== 1 && r.verse.surah_id !== 9} position={r.position} ayah={r.verse.ayah} />
        </li>
      ))}
    </ol>
  );
}
