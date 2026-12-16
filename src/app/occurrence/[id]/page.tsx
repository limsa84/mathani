import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOccurrence } from "@/lib/data/corpus";
import { contextualAnalysesFor, discoveriesLinkedTo, narrationsForVerse } from "@/lib/data/content";
import { VerseWords } from "@/components/quran/VerseWords";
import { VerseText } from "@/components/quran/VerseText";
import { MorphologyTable } from "@/components/quran/MorphologyTable";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { Markdown } from "@/components/ui/Markdown";
import { ValidationBadge } from "@/components/ui/bits";
import { LAYER_LABELS } from "@/lib/labels";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/occurrence/[id]">): Promise<Metadata> {
  return { title: `Occurrence n° ${(await params).id}` };
}

function NavPair({ label, prev, next, rank, total }: { label: string; prev: number | null; next: number | null; rank: number | null; total?: number }) {
  return (
    <div className="card flex items-center justify-between gap-3 p-3 text-sm">
      {prev ? <Link className="btn !py-1" href={`/occurrence/${prev}`}>←</Link> : <span className="btn !py-1 opacity-30">←</span>}
      <span className="text-center text-muted">{label}<br /><b className="text-ink">{rank ?? "?"}{total ? ` / ${total}` : ""}</b></span>
      {next ? <Link className="btn !py-1" href={`/occurrence/${next}`}>→</Link> : <span className="btn !py-1 opacity-30">→</span>}
    </div>
  );
}

export default async function OccurrencePage({ params }: PageProps<"/occurrence/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const d = await getOccurrence(id);
  if (!d) notFound();
  const { occ, verse, verseOccurrences, morph, context, root, word, nav } = d;
  const [analyses, narrations, discoveries] = await Promise.all([
    contextualAnalysesFor(id).catch(() => []),
    narrationsForVerse(verse.id).catch(() => []),
    Promise.all([discoveriesLinkedTo("occurrence", id), discoveriesLinkedTo("verse", verse.id)]).then(([a, b]) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))]).catch(() => []),
  ]);
  const roots = new Map(root ? [[root.id, root]] : []);
  const words = new Map(word ? [[word.id, word]] : []);
  const wordNarr = narrations.filter((n) => n.occurrence_id === id);
  const verseNarr = narrations.filter((n) => n.occurrence_id !== id);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="text-sm text-muted" aria-label="Fil d’Ariane">
        <Link href={`/sourate/${verse.surah_id}`} className="hover:text-ink">Sourate {verse.surah_id}</Link> /{" "}
        <Link href={`/sourate/${verse.surah_id}/${verse.ayah}`} className="hover:text-ink">Verset {verse.ayah}</Link> /{" "}
        <span className="text-ink">Mot {occ.position}</span>
      </nav>

      <header className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="card p-6 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-copper">Occurrence n° {occ.id.toLocaleString("fr-FR")} du texte</p>
          <h1 className="quran mt-2 !text-6xl !leading-[1.6]">{occ.text}</h1>
          <p className="text-sm text-muted">Sourate {verse.surah_id}, verset {verse.ayah}, mot {occ.position} sur {verse.word_count}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
            {word && <Link className="chip hover:!text-ink" href={`/mot/${word.id}`}>forme de base <span className="arabic text-base text-ink">{word.lemma_ar}</span></Link>}
            {root && <Link className="chip hover:!text-ink" href={`/racine/${root.id}`}>racine <span className="arabic text-base text-copper">{root.root_ar}</span></Link>}
          </div>
        </div>
        <div className="grid content-start gap-3">
          {word && <NavPair label={`Autres passages du mot ${word.lemma_ar}`} prev={nav.wordPrev} next={nav.wordNext} rank={nav.wordRank} total={word.occurrence_count} />}
          {root && <NavPair label={`Occurrences de la racine ${root.root_ar}`} prev={nav.rootPrev} next={nav.rootNext} rank={nav.rootRank} total={root.occurrence_count} />}
          <div className="card p-4 text-sm text-muted">
            Position dans le Coran : mot {occ.id.toLocaleString("fr-FR")} sur 77 433 · position dans le verset : {occ.position}/{verse.word_count}
            {verse.juz ? ` · juzʾ ${verse.juz}` : ""}
          </div>
        </div>
      </header>

      <section className="mt-8">
        <h2 className="display text-xl font-semibold">Dans son verset</h2>
        <div className="card mt-3 p-5">
          <VerseWords occurrences={verseOccurrences} ayah={verse.ayah} highlightOcc={occ.id} highlightRoots={root ? new Set([root.id]) : undefined} className="text-center" />
        </div>
        <MorphologyTable occurrences={[occ]} morph={morph} roots={roots} words={words} />
      </section>

      <section className="mt-8">
        <h2 className="display text-xl font-semibold">Contexte du passage</h2>
        <ol className="mt-3 space-y-2">
          {context.map((v) => (
            <li key={v.id} className={`card p-3 ${v.id === verse.id ? "border-gold" : "opacity-80"}`}>
              <Link className="text-xs text-copper" href={`/sourate/${v.surah_id}/${v.ayah}`}>{v.surah_id}:{v.ayah}</Link>
              <VerseText verse={v} className="!text-xl !leading-[2.1]" />
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="display text-xl font-semibold">Sens contextualisé</h2>
          {analyses.length ? analyses.map((a) => (
            <div key={a.id} className="card mt-3 p-4">
              <ValidationBadge level={a.validation_level} />
              {a.contextual_meaning && <Markdown text={a.contextual_meaning} />}
              {a.discourse_function && <p className="text-sm text-muted">Fonction dans le discours : {a.discourse_function}</p>}
              {a.grammatical_note && <p className="text-sm text-muted">Construction : {a.grammatical_note}</p>}
            </div>
          )) : <p className="mt-3 text-sm text-muted">Aucune analyse contextuelle publiée pour cette occurrence.</p>}
        </div>
        <div>
          <h2 className="display text-xl font-semibold">Narrations</h2>
          {[...wordNarr, ...verseNarr].length ? (
            <ul className="mt-3 space-y-3">
              {[...wordNarr, ...verseNarr].map((n) => n.narration && (
                <li key={n.id} className="card p-4">
                  <div className="flex flex-wrap gap-2">
                    {n.occurrence_id === id && <span className="chip !text-copper">porte sur ce mot</span>}
                    {n.layer && <span className="chip">{LAYER_LABELS[n.layer].fr}</span>}
                  </div>
                  <p className="arabic mt-2 line-clamp-3 text-lg">{n.narration.text_ar}</p>
                  <Link className="text-sm text-copper" href={`/bibliotheque/${n.narration.id}`}>Lire la narration →</Link>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted">Aucune narration vérifiée n’est reliée à ce verset.</p>}
        </div>
      </section>

      {discoveries.length > 0 && (
        <section className="mt-8">
          <h2 className="display text-xl font-semibold">Correspondances</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">{discoveries.map((x) => <DiscoveryCard key={x.id} d={x} />)}</div>
        </section>
      )}
    </article>
  );
}
