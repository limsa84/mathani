import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSurah, getVerseByRef } from "@/lib/data/corpus";
import { discoveriesLinkedTo, narrationsForVerse } from "@/lib/data/content";
import { VerseWords } from "@/components/quran/VerseWords";
import { VerseText } from "@/components/quran/VerseText";
import { MorphologyTable } from "@/components/quran/MorphologyTable";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { SaveButton } from "@/components/account/SaveButton";
import { LAYER_LABELS } from "@/lib/labels";
import { BASMALA } from "@/lib/quran";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/sourate/[id]/[ayah]">): Promise<Metadata> {
  const p = await params;
  return { title: `Verset ${p.id}:${p.ayah}` };
}

export default async function VersePage({ params }: PageProps<"/sourate/[id]/[ayah]">) {
  const p = await params;
  const s = Number(p.id), a = Number(p.ayah);
  if (!Number.isInteger(s) || !Number.isInteger(a)) notFound();
  const [surah, data] = await Promise.all([getSurah(s), getVerseByRef(s, a)]);
  if (!surah || !data) notFound();
  const { verse, occurrences, morph, roots, words, neighbors, translations } = data;
  const [narrations, discoveries] = await Promise.all([
    narrationsForVerse(verse.id).catch(() => []),
    discoveriesLinkedTo("verse", verse.id).catch(() => []),
  ]);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="Fil d’Ariane">
        <Link href="/explorer" className="hover:text-ink">Explorer</Link> /
        <Link href={`/sourate/${s}`} className="hover:text-ink">{s}. {surah.name_translit}</Link> /
        <span className="text-ink">Verset {a}</span>
      </nav>

      <header className="card mt-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="display text-2xl font-semibold">Sourate {surah.name_translit}, verset {a}</h1>
          <div className="flex flex-wrap gap-2">
            <SaveButton type="verse" itemKey={`${s}:${a}`} label={`${surah.name_translit} ${s}:${a}`} />
            <Link className="btn text-sm" href={`/comparer?v=${s}:${a}`}>Comparer</Link>
          </div>
        </div>
        {verse.basmala_prefix && <p className="quran mt-4 text-center text-gold !text-2xl">{BASMALA}</p>}
        <VerseWords occurrences={occurrences} ayah={a} className="mt-4 text-center" />
        <p className="mt-2 text-center text-xs text-muted">
          {verse.word_count} mots · juzʾ {verse.juz} · page {verse.page} du muṣḥaf de Médine
          {verse.sajda ? " · ۩ prosternation" : ""}
        </p>
        {translations.length > 0 ? (
          <div className="mt-6 space-y-3 border-t border-line pt-4">
            {translations.map((t) => (
              <blockquote key={t.resource.code} className="text-ink-soft">
                <p>{t.text}</p>
                <footer className="mt-1 text-xs text-muted">Traduction : {t.resource.name}{t.resource.translator ? ` (${t.resource.translator})` : ""}</footer>
              </blockquote>
            ))}
          </div>
        ) : (
          <p className="mt-6 border-t border-line pt-4 text-center text-xs text-muted">
            Pas de traduction française rattachée à ce verset. La traduction de Kazimirski (domaine public), qui suit sa propre numérotation, est consultable <Link className="underline" href={`/sourate/${verse.surah_id}#traduction-kazimirski-1869`}>au niveau de la sourate</Link> (voir <Link className="underline" href="/methode#traductions">Méthode</Link>).
          </p>
        )}
      </header>

      <section className="mt-8">
        <h2 className="display text-xl font-semibold">Analyse mot à mot</h2>
        <p className="mt-1 text-sm text-muted">Chaque mot du verset avec sa forme de base et sa racine. Cliquez sur le mot arabe pour l’étudier dans ce verset, ou sur sa forme de base ou sa racine pour voir tous les versets où elles apparaissent. (Analyse : Quranic Arabic Corpus v0.4.)</p>
        <MorphologyTable occurrences={occurrences} morph={morph} roots={roots} words={words} />
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="display text-xl font-semibold">Contexte</h2>
          <ol className="mt-3 space-y-2">
            {neighbors.map((n) => (
              <li key={n.id} className={`card p-3 ${n.id === verse.id ? "border-gold" : "opacity-80"}`}>
                <Link href={`/sourate/${n.surah_id}/${n.ayah}`} className="text-xs text-copper">{n.surah_id}:{n.ayah}</Link>
                <VerseText verse={n} className="!text-xl !leading-[2.1]" />
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="display text-xl font-semibold">Narrations associées</h2>
            {narrations.length ? (
              <ul className="mt-3 space-y-3">
                {narrations.map((n) => n.narration && (
                  <li key={n.id} className="card p-4">
                    {n.layer && <span className="chip">{LAYER_LABELS[n.layer].fr} · <span className="arabic">{LAYER_LABELS[n.layer].ar}</span></span>}
                    <p className="arabic mt-2 line-clamp-3 text-lg">{n.narration.text_ar}</p>
                    <Link href={`/bibliotheque/${n.narration.id}`} className="mt-2 inline-block text-sm text-copper">Lire la narration et sa source →</Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-muted">Aucune narration vérifiée n’est encore reliée à ce verset.</p>}
          </div>
          <div>
            <h2 className="display text-xl font-semibold">Correspondances</h2>
            {discoveries.length ? <div className="mt-3 grid gap-3">{discoveries.map((d) => <DiscoveryCard key={d.id} d={d} />)}</div> : <p className="mt-3 text-sm text-muted">Aucune correspondance publiée ne mentionne ce verset.</p>}
          </div>
        </div>
      </section>

      <nav className="mt-10 flex justify-between text-sm" aria-label="Versets voisins">
        {a > 1 ? <Link className="btn" href={`/sourate/${s}/${a - 1}`}>← {s}:{a - 1}</Link> : <span />}
        {a < surah.verse_count ? <Link className="btn" href={`/sourate/${s}/${a + 1}`}>{s}:{a + 1} →</Link> : <span />}
      </nav>
    </article>
  );
}
