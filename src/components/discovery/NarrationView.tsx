import Link from "next/link";
import type { Imam, Narration } from "@/lib/data/content";
import { HighlightedVerse } from "@/components/quran/Kwic";
import { VerseText } from "@/components/quran/VerseText";
import { Markdown } from "@/components/ui/Markdown";
import { StatusBadge, VerificationBadge } from "@/components/ui/bits";
import { LAYER_LABELS } from "@/lib/labels";

export function NarrationView({ n, imam, preview = false }: { n: Narration; imam: Imam | null; preview?: boolean }) {
  const ref = [n.source?.title, n.source?.author, n.volume && `vol. ${n.volume}`, n.chapter && `chap. ${n.chapter}`, n.page && `p. ${n.page}`, n.number && `n° ${n.number}`].filter(Boolean).join(", ");
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {preview && <p className="mb-6 rounded-xl border border-copper/50 bg-copper/10 p-3 text-sm text-copper">Prévisualisation — <StatusBadge status={n.status} /></p>}
      <Link href="/bibliotheque" className="chip hover:!text-ink">← Bibliothèque</Link>
      <header className="mt-4">
        <div className="flex flex-wrap gap-2">
          {imam && <span className="chip">Attribuée à : {imam.name_fr} <span className="arabic">({imam.title_ar})</span></span>}
          {n.layers.map((l) => <span key={l} className="chip">{LAYER_LABELS[l].fr} · <span className="arabic">{LAYER_LABELS[l].ar}</span></span>)}
          <VerificationBadge status={n.verification_status} computed={!!n.external_ref} />
        </div>
        {n.title && <h1 className="display mt-4 text-3xl font-semibold">{n.title}</h1>}
      </header>

      <section className="card mt-6 p-6" aria-labelledby="txt">
        <h2 id="txt" className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Texte de la narration</h2>
        <p className="arabic mt-3 text-2xl leading-[2.1]">{n.text_ar}</p>
        {n.text_fr && (
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Traduction</h3>
            <p className="mt-2 leading-relaxed text-ink-soft">{n.text_fr}</p>
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Source originale</h2>
          <p className="mt-2 text-sm">{ref || "Non renseignée"}</p>
          {n.authenticity_assessment && <><h3 className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Évaluation de l’authenticité</h3><Markdown text={n.authenticity_assessment} className="text-sm" /></>}
        </div>
        <div className="card p-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Chaîne de transmission</h2>
          {n.chain.length ? (
            <ol className="mt-2 space-y-1" dir="rtl">
              {n.chain.map((c) => <li key={c.position} className="arabic text-lg">{c.narrator.name_ar}{c.narrator.reliability_label ? <span className="text-sm text-muted"> ({c.narrator.reliability_label})</span> : null}{c.link_note ? <span className="text-sm text-muted"> — {c.link_note}</span> : null}</li>)}
            </ol>
          ) : n.chain_text ? <p className="arabic mt-2 text-lg leading-loose">{n.chain_text}</p> : <p className="mt-2 text-sm text-muted">Non renseignée.</p>}
        </div>
      </section>

      {n.editorial_explanation && <section className="mt-6"><h2 className="display text-xl font-semibold">Explication éditoriale</h2><Markdown text={n.editorial_explanation} /></section>}
      {n.researcher_interpretation && (
        <section className="mt-6 rounded-2xl border border-dashed border-line p-5">
          <h2 className="display text-xl font-semibold">Interprétation du chercheur</h2>
          <p className="text-xs text-muted">Lecture personnelle, distincte du texte de la narration et de toute parole attribuée à l’Imam.</p>
          <Markdown text={n.researcher_interpretation} />
        </section>
      )}

      {n.variants.length > 0 && (
        <section className="mt-6">
          <h2 className="display text-xl font-semibold">Variantes</h2>
          <ul className="mt-3 space-y-3">{n.variants.map((v) => (
            <li key={v.id} className="card p-4">
              <p className="arabic text-xl leading-loose">{v.text_ar}</p>
              {v.text_fr && <p className="mt-2 text-ink-soft">{v.text_fr}</p>}
              <p className="mt-2 text-xs text-muted">{[v.source?.title, v.volume && `vol. ${v.volume}`, v.page && `p. ${v.page}`].filter(Boolean).join(", ")}{v.notes ? ` — ${v.notes}` : ""}</p>
            </li>
          ))}</ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="display text-xl font-semibold">Versets et mots concernés</h2>
        {n.verseLinks.length ? (
          <ul className="mt-3 space-y-3">
            {n.verseLinks.map((l) => (
              <li key={l.id} className="card p-4">
                <div className="flex flex-wrap gap-2 text-sm">
                  <Link className="chip hover:!text-ink" href={`/sourate/${l.verse.surah_id}/${l.verse.ayah}`}>{l.verse.surah_id}:{l.verse.ayah}</Link>
                  {l.layer && <span className="chip">{LAYER_LABELS[l.layer].fr}</span>}
                  {l.occurrence && <Link className="chip hover:!text-ink" href={`/occurrence/${l.occurrence.id}`}>mot : <span className="arabic">{l.occurrence.text}</span></Link>}
                  {l.word && <Link className="chip hover:!text-ink" href={`/mot/${l.word.id}`}>mot : <span className="arabic">{l.word.lemma_ar}</span></Link>}
                </div>
                <VerseText verse={l.verse} className="!text-2xl" />
                {l.note && <p className="text-sm text-muted">{l.note}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">Aucun verset associé.</p>}
      </section>
    </article>
  );
}
// HighlightedVerse réexporté pour usages futurs (surlignage d'un mot visé)
export { HighlightedVerse };
