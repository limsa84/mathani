import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOccurrencesFor, getRootDefinition, getRootDetails, getRootPositions, getSurahs } from "@/lib/data/corpus";
import { discoveriesLinkedTo, relationsForRoot } from "@/lib/data/content";
import { DistributionChart } from "@/components/charts/DistributionChart";
import { PositionMap } from "@/components/charts/PositionMap";
import { RelationGraph, type GraphLink, type GraphNode } from "@/components/charts/RelationGraph";
import { OccurrenceList } from "@/components/quran/Kwic";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { SaveButton } from "@/components/account/SaveButton";
import { Pager, Section, Stat, ValidationBadge } from "@/components/ui/bits";
import { Collapsible } from "@/components/ui/Collapsible";
import { POS_LABELS } from "@/lib/labels";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/racine/[id]">): Promise<Metadata> {
  const d = await getRootDetails(Number((await params).id)).catch(() => null);
  return { title: d ? `Racine ${d.root.root_ar}` : "Racine" };
}

export default async function RootPage({ params, searchParams }: PageProps<"/racine/[id]">) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.p) || 1);
  if (!Number.isInteger(id)) notFound();
  const details = await getRootDetails(id);
  if (!details) notFound();
  const { root, words, distribution, cooccurrences } = details;
  const [surahs, positions, occ, discoveries, relations, definition] = await Promise.all([
    getSurahs(), getRootPositions(id), getOccurrencesFor("root", id, page),
    discoveriesLinkedTo("root", id).catch(() => []), relationsForRoot(id).catch(() => []),
    getRootDefinition(id).catch(() => null),
  ]);
  // Article de مقاييس اللغة : le premier paragraphe énonce le ou les sens fondamentaux de la racine.
  const paragraphs = definition ? definition.text_ar.split(/\n+/).map((t) => t.trim()).filter(Boolean) : [];

  // Graphe : racine, lemmes dérivés, racines co-présentes (mêmes versets)
  const nodes: GraphNode[] = [{ id: `r${root.id}`, label: root.root_ar, type: "root", weight: root.occurrence_count, ar: true, detail: `${root.occurrence_count} occurrences` }];
  const links: GraphLink[] = [];
  for (const w of words.slice(0, 12)) {
    nodes.push({ id: `w${w.id}`, label: w.lemma_ar, type: "word", weight: w.occurrence_count, href: `/mot/${w.id}`, ar: true, detail: `${POS_LABELS[w.pos ?? ""] ?? w.pos ?? ""} · ${w.occurrence_count} occurrences` });
    links.push({ source: `r${root.id}`, target: `w${w.id}`, weight: 2 });
  }
  for (const c of cooccurrences.slice(0, 16)) {
    nodes.push({ id: `r${c.root_id}`, label: c.root_ar, type: "root", weight: Number(c.shared_verses), href: `/racine/${c.root_id}`, ar: true, detail: `présente dans ${c.shared_verses} verset(s) communs · ${c.total_occurrences} occurrences au total` });
    links.push({ source: `r${root.id}`, target: `r${c.root_id}`, weight: Number(c.shared_verses), label: String(c.shared_verses) });
  }
  const thirds = [0, 0, 0];
  for (const p of positions) {
    const r = p.surah_verse_count <= 1 ? 0.5 : (p.ayah - 1) / p.surah_verse_count;
    thirds[r < 1 / 3 ? 0 : r < 2 / 3 ? 1 : 2]++;
  }

  return (
    <article>
      <header className="grain border-b border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 py-10 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-copper">Racine</p>
            <h1 className="arabic mt-2 text-6xl text-ink">{root.root_ar}</h1>
            <p className="mt-2 text-sm text-muted">Racine arabe (trois lettres) dont dérivent les mots ci-dessous · transcription <code>{root.root_bw}</code></p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Stat value={root.occurrence_count} label="occurrences" />
            <Stat value={root.lemma_count} label="mots différents" />
            <Stat value={root.surah_count} label="sourates" />
          </div>
          <SaveButton type="root" itemKey={String(root.id)} label={`Racine ${root.root_ar}`} />
        </div>
      </header>

      <Section title="Sens de la racine">
        {root.meaning_fr && <p className="mb-4 max-w-3xl text-lg text-ink-soft">{root.meaning_fr}</p>}
        {definition && paragraphs.length ? (
          <div className="card p-5">
            <p className="arabic text-2xl leading-loose" dir="rtl" lang="ar">{paragraphs[0]}</p>
            {paragraphs.length > 1 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-copper">Lire l’article complet ({paragraphs.length} paragraphes)</summary>
                <div className="mt-3 grid gap-3" dir="rtl" lang="ar">
                  {paragraphs.slice(1).map((t, i) => <p key={i} className="arabic text-xl leading-loose">{t}</p>)}
                </div>
              </details>
            )}
            <p className="mt-3 text-xs text-muted">
              Ibn Fāris (m. 395 H), <span className="arabic">مقاييس اللغة</span>{definition.headword ? <>, entrée <span className="arabic">{definition.headword}</span></> : null}
              {definition.volume ? `, vol. ${definition.volume}` : ""}{definition.page ? `, p. ${definition.page}` : ""} — texte numérisé par Bab el-Madina. Le premier paragraphe donne le ou les sens fondamentaux de la racine.
            </p>
          </div>
        ) : !root.meaning_fr && <p className="text-sm text-muted">Aucune définition n’est encore disponible pour cette racine.</p>}
      </Section>

      <Section title="Les mots de cette racine" subtitle="Chaque mot est une forme tirée de la racine. Le chiffre indique combien de fois il apparaît dans le Coran.">
        <ul className="flex flex-wrap gap-2" dir="rtl">
          {words.map((w) => (
            <li key={w.id}>
              <Link href={`/mot/${w.id}`} className="card inline-flex flex-col items-end gap-1 px-3 py-2 hover:border-gold">
                <span className="flex items-baseline gap-2">
                  <span className="arabic text-xl">{w.lemma_ar}</span>
                  <span className="text-xs text-muted" dir="ltr">{POS_LABELS[w.pos ?? ""] ?? w.pos} · {w.occurrence_count} fois</span>
                </span>
                {w.definition_fr && <span className="text-sm text-ink-soft" dir="ltr">{w.definition_fr}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="occurrences" title={`Les versets (${occ.total})`} subtitle="Tous les passages du Coran où apparaît un mot de cette racine ; le mot est surligné. « Étudier » ouvre l’analyse détaillée du mot dans son verset.">
        <OccurrenceList rows={occ.rows} startIndex={(page - 1) * 20 + 1} />
        <Pager page={page} total={occ.total} pageSize={20} href={(n) => `/racine/${id}?p=${n}#occurrences`} />
      </Section>

      <Section>
        <Collapsible title="Analyse détaillée" hint="Répartition dans les sourates, position dans chaque sourate et racines voisines — pour aller plus loin.">
          <Section title="Dans quelles sourates ?" subtitle="Une barre par sourate ; sa hauteur indique le nombre d’occurrences. Cliquer sur une barre ouvre la sourate.">
            <DistributionChart counts={distribution} surahs={surahs} label={`racine ${root.root_ar}`} />
          </Section>
          <Section title="À quel endroit de la sourate ?" subtitle="Chaque point est une occurrence : la sourate en horizontal, et en vertical l’endroit où elle se trouve, du début (en haut) à la fin (en bas).">
            <PositionMap points={positions} label={`racine ${root.root_ar}`} />
            <p className="mt-3 text-sm text-muted">Au début des sourates : {thirds[0]} · au milieu : {thirds[1]} · à la fin : {thirds[2]}.</p>
          </Section>
          <Section title="Avec quelles autres racines ?" subtitle="Les racines qui apparaissent dans les mêmes versets. Le chiffre sur chaque lien indique le nombre de versets en commun.">
            <RelationGraph nodes={nodes} links={links} caption="Apparaître ensemble ne veut pas dire avoir le même sens : ces liens sont des pistes à vérifier dans les versets." />
            {relations.length > 0 && (
              <ul className="mt-4 grid gap-2">
                {relations.map((r) => (
                  <li key={r.id} className="card flex flex-wrap items-center gap-3 p-3 text-sm">
                    <Link href={`/racine/${r.from_root.id}`} className="arabic text-lg">{r.from_root.root_ar}</Link>
                    <span className="chip">{r.relation_type}</span>
                    <Link href={`/racine/${r.to_root.id}`} className="arabic text-lg">{r.to_root.root_ar}</Link>
                    <ValidationBadge level={r.validation_level} />
                    {r.description && <span className="text-muted">{r.description}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </Collapsible>
      </Section>

      {discoveries.length > 0 && (
        <Section title="Correspondances liées">
          <div className="grid gap-3 md:grid-cols-3">{discoveries.map((d) => <DiscoveryCard key={d.id} d={d} />)}</div>
        </Section>
      )}
    </article>
  );
}
