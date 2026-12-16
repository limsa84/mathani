import Link from "next/link";
import type { Morph, Occ, Root, Word } from "@/lib/data/corpus";
import { FEATURE_LABELS, POS_LABELS } from "@/lib/labels";

function featureText(m: Morph) {
  const f = m.features as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof f.POS === "string") parts.push(POS_LABELS[f.POS] ?? f.POS);
  else parts.push(POS_LABELS[m.tag] ?? m.tag);
  const flags = Array.isArray(f.flags) ? (f.flags as string[]) : [];
  for (const fl of flags) {
    if (/[+]/.test(fl) || fl === m.tag) continue; // segments Buckwalter (« bi+ ») et étiquette déjà affichée
    const vf = fl.match(/^\(([IVX]+)\)$/);
    parts.push(vf ? `forme ${vf[1]}` : FEATURE_LABELS[fl] ?? fl);
  }
  if (typeof f.MOOD === "string") parts.push(({ IND: "indicatif", SUBJ: "subjonctif", JUS: "apocopé" } as Record<string, string>)[f.MOOD] ?? f.MOOD);
  return parts.join(" · ");
}

export function MorphologyTable({ occurrences, morph, roots, words }: { occurrences: Occ[]; morph: Morph[]; roots: Map<number, Root>; words: Map<number, Word> }) {
  const byOcc = new Map<number, Morph[]>();
  for (const m of morph) {
    if (!byOcc.has(m.occurrence_id)) byOcc.set(m.occurrence_id, []);
    byOcc.get(m.occurrence_id)!.push(m);
  }
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" dir="rtl">
      {occurrences.map((o) => {
        const root = o.root_id ? roots.get(o.root_id) : null;
        const word = o.word_id ? words.get(o.word_id) : null;
        const segs = byOcc.get(o.id) ?? [];
        return (
          <div key={o.id} className="card p-4" dir="ltr">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs text-muted">Mot {o.position}</span>
              <Link href={`/occurrence/${o.id}`} className="quran !text-3xl !leading-tight hover:text-copper" prefetch={false}>{o.text}</Link>
            </div>
            {segs.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">
                {segs.map((m) => (
                  <li key={m.segment} className="flex items-baseline justify-between gap-3">
                    <span className="text-muted">{m.kind === "STEM" ? "mot" : m.kind === "PREFIX" ? "préfixe" : "suffixe"} — {featureText(m)}</span>
                    <span className="arabic text-lg">{m.form_ar}</span>
                  </li>
                ))}
              </ul>
            )}
            {o.qac_match === "partial" && <p className="mt-2 text-xs text-copper">Ce mot partage une même unité d’annotation QAC avec le mot voisin (graphie Tanzil 1.1).</p>}
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {word && <Link href={`/mot/${word.id}`} prefetch={false} className="chip hover:!text-ink" title="Forme de base (dictionnaire) et nombre d’apparitions dans le Coran">forme de base <span className="arabic text-base text-ink">{word.lemma_ar}</span> · {word.occurrence_count} fois</Link>}
              {root && <Link href={`/racine/${root.id}`} prefetch={false} className="chip hover:!text-ink" title="Racine de trois lettres et nombre de mots du Coran qui en dérivent">racine <span className="arabic text-base text-copper">{root.root_ar}</span> · {root.occurrence_count} fois</Link>}
            </div>
            {word?.definition_fr && <p className="mt-2 text-sm text-ink-soft">{word.definition_fr}</p>}
          </div>
        );
      })}
    </div>
  );
}
