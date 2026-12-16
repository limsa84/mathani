import Link from "next/link";
import { getCorpusStats, getVerseByRef, topRoots } from "@/lib/data/corpus";
import { getPublishedDiscoveries, getPublishedPaths } from "@/lib/data/content";
import { VerseWords } from "@/components/quran/VerseWords";
import { SearchBox } from "@/components/quran/SearchBox";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { EmptyState, Section } from "@/components/ui/bits";
import { VALIDATION_LABELS, VALIDATION_LEVELS, PATH_FORMATS } from "@/lib/labels";

export const revalidate = 300;

export default async function Home() {
  const [stats, hero, featured, latest, paths, roots] = await Promise.all([
    getCorpusStats().catch(() => null),
    getVerseByRef(39, 23).catch(() => null),
    getPublishedDiscoveries({ featured: true, limit: 3 }).catch(() => []),
    getPublishedDiscoveries({ limit: 6 }).catch(() => []),
    getPublishedPaths(3).catch(() => []),
    topRoots(60).catch(() => []),
  ]);
  const highlight = hero?.occurrences.find((o) => o.text.includes("مَّثَانِىَ"))?.id;
  const shown = featured.length ? featured : latest.slice(0, 3);
  // Invitations à explorer : uniquement des comptages réels, sans conclusion
  const prompts = roots.filter((r) => r.occurrence_count >= 40 && r.occurrence_count <= 400).slice(0, 6);

  return (
    <>
      <section className="grain border-b border-line">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div className="rise">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-copper">Plateforme d’exploration multidimensionnelle</p>
            <h1 className="display mt-4 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
              Lire le Coran comme une architecture à explorer.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              Chaque mot y occupe une place. Mathânî permet d’en suivre les occurrences, les racines, les positions et les relations
              d’un passage à l’autre — puis de confronter ces observations aux sources linguistiques et aux narrations des Imams.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/correspondances" className="btn btn-primary">Découvrir les correspondances</Link>
              <Link href="/explorer" className="btn">Explorer le texte</Link>
            </div>
            <p className="mt-6 max-w-xl text-sm text-muted">
              Hypothèse de recherche : le texte possède une architecture intentionnelle. La plateforme sert à l’explorer et à la documenter —
              jamais à la présumer démontrée.
            </p>
          </div>
          <figure className="card rise self-center p-6 sm:p-8" style={{ animationDelay: "120ms" }}>
            {hero ? (
              <>
                <VerseWords occurrences={hero.occurrences} ayah={23} highlightOcc={highlight} className="!text-[1.65rem] text-center" />
                <figcaption className="mt-4 border-t border-line pt-4 text-sm text-muted">
                  <span className="arabic text-lg text-gold">مَثَانِيَ</span> — sourate 39, verset 23 : le nom de cette plateforme.
                  Touchez n’importe quel mot pour ouvrir son occurrence, sa racine et ses relations.{" "}
                  <Link className="text-copper underline" href="/sourate/39/23">Voir le verset</Link>
                </figcaption>
              </>
            ) : (
              <p className="text-muted">Le corpus est en cours d’installation.</p>
            )}
          </figure>
        </div>
      </section>

      <Section title="Correspondances" subtitle="Des questions, des passages, des preuves accessibles et des limites assumées." action={<Link href="/correspondances" className="btn">Toutes les correspondances</Link>}>
        {shown.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {shown.map((d, i) => <DiscoveryCard key={d.id} d={d} large={i === 0} />)}
          </div>
        ) : (
          <EmptyState title="Les premières correspondances sont en préparation">
            Elles sont rédigées, documentées et vérifiées avant publication. En attendant, le texte, les racines et les occurrences sont entièrement explorables.
          </EmptyState>
        )}
      </Section>

      {prompts.length > 0 && (
        <Section title="Questions pour commencer" subtitle="Des points de départ concrets : chaque chiffre est un comptage réel du corpus.">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {prompts.map((r) => (
              <li key={r.id}>
                <Link href={`/racine/${r.id}`} className="card flex h-full items-center gap-4 p-4 hover:border-gold">
                  <span className="arabic text-3xl text-copper">{r.root_ar}</span>
                  <span className="text-sm text-ink-soft">
                    Cette racine apparaît <b>{r.occurrence_count}</b> fois dans <b>{r.surah_count}</b> sourates. Où, sous quelles formes, et à côté de quels mots ?
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Lire ce que l’on observe" subtitle="Chaque contenu affiche son niveau de validation. Une corrélation n’est jamais présentée comme une preuve d’intention.">
        <ol className="grid gap-3 md:grid-cols-5">
          {VALIDATION_LEVELS.map((l) => (
            <li key={l} className="card p-4">
              <p className="text-xs text-muted">Niveau {VALIDATION_LABELS[l].rank}</p>
              <p className="mt-1 font-semibold">{VALIDATION_LABELS[l].label}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Parcours guidés" action={<Link href="/parcours" className="btn">Tous les parcours</Link>}>
        {paths.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {paths.map((p) => (
              <Link key={p.id} href={`/parcours/${p.slug}`} className="card block p-6 hover:border-gold">
                {p.format && <span className="chip">{PATH_FORMATS[p.format] ?? p.format}</span>}
                <p className="display mt-3 text-xl font-semibold">{p.title}</p>
                {p.summary && <p className="mt-2 text-sm text-muted line-clamp-3">{p.summary}</p>}
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="Parcours en préparation">Les parcours guidés seront publiés au fil de la documentation des correspondances.</EmptyState>
        )}
      </Section>

      <Section title="Explorer directement">
        <div className="card p-6">
          <SearchBox size="lg" />
          {stats && (
            <dl className="mt-6 grid grid-cols-2 gap-4 text-center sm:grid-cols-5">
              {[
                [stats.surahs, "sourates"], [stats.verses, "versets"], [stats.occurrences, "mots (occurrences)"],
                [stats.roots, "racines"], [stats.words, "mots différents"],
              ].map(([v, l]) => (
                <div key={String(l)}>
                  <dt className="sr-only">{l}</dt>
                  <dd><span className="display block text-2xl font-semibold">{Number(v).toLocaleString("fr-FR")}</span><span className="text-xs text-muted">{l}</span></dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Section>
    </>
  );
}
