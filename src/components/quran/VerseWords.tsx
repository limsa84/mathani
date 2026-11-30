import Link from "next/link";
import type { Occ } from "@/lib/data/corpus";
import { ayahMark } from "@/lib/quran";

// Affiche un verset mot à mot ; chaque mot ouvre sa fiche d'occurrence.
export function VerseWords({
  occurrences,
  ayah,
  highlightRoots,
  highlightOcc,
  highlightWords,
  className = "",
}: {
  occurrences: Occ[];
  ayah?: number;
  highlightRoots?: Set<number>;
  highlightOcc?: number;
  highlightWords?: Set<number>;
  className?: string;
}) {
  return (
    <p className={`quran ${className}`} lang="ar">
      {occurrences.map((o) => {
        const hl = o.id === highlightOcc ? "2" : (o.root_id && highlightRoots?.has(o.root_id)) || (o.word_id && highlightWords?.has(o.word_id)) ? "1" : undefined;
        return (
          <span key={o.id}>
            <Link href={`/occurrence/${o.id}`} prefetch={false} className="word" data-hl={hl} title={`Mot ${o.position}`}>
              {o.text}
            </Link>
            {o.trailing_marks ? <span className="text-gold">{" " + o.trailing_marks}</span> : null}{" "}
          </span>
        );
      })}
      {ayah ? <span className="ayah-mark" aria-label={`verset ${ayah}`}>{ayahMark(ayah)}</span> : null}
    </p>
  );
}
