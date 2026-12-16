import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOccurrencesFor, getSurahs, getWord } from "@/lib/data/corpus";
import { discoveriesLinkedTo } from "@/lib/data/content";
import { DistributionChart } from "@/components/charts/DistributionChart";
import { OccurrenceList } from "@/components/quran/Kwic";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { SaveButton } from "@/components/account/SaveButton";
import { Pager, Section, Stat } from "@/components/ui/bits";
import { Collapsible } from "@/components/ui/Collapsible";
import { POS_LABELS } from "@/lib/labels";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/mot/[id]">): Promise<Metadata> {
  const d = await getWord(Number((await params).id)).catch(() => null);
  return { title: d ? `Mot ${d.word.lemma_ar}` : "Mot" };
}

export default async function WordPage({ params, searchParams }: PageProps<"/mot/[id]">) {
  const id = Number((await params).id);
  const page = Math.max(1, Number((await searchParams).p) || 1);
  if (!Number.isInteger(id)) notFound();
  const d = await getWord(id);
  if (!d) notFound();
  const [surahs, occ, discoveries] = await Promise.all([getSurahs(), getOccurrencesFor("word", id, page), discoveriesLinkedTo("word", id).catch(() => [])]);
  return (
    <article>
      <header className="grain border-b border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 py-10 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-copper">Mot · {POS_LABELS[d.word.pos ?? ""] ?? d.word.pos}</p>
            <h1 className="arabic mt-2 text-6xl">{d.word.lemma_ar}</h1>
            {d.word.definition_fr && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{d.word.definition_fr}</p>}
            {d.root && <p className="mt-3 text-sm">Tiré de la racine <Link className="arabic text-xl text-copper" href={`/racine/${d.root.id}`}>{d.root.root_ar}</Link> — voir son sens et les autres mots de la même famille.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={d.word.occurrence_count} label="fois dans le Coran" />
            <Stat value={d.distribution.length} label="sourates" />
          </div>
          <SaveButton type="word" itemKey={String(id)} label={`Mot ${d.word.lemma_ar}`} />
        </div>
      </header>
      <Section id="occurrences" title={`Les versets (${occ.total})`} subtitle="Tous les passages du Coran où apparaît ce mot ; il est surligné. « Étudier » ouvre l’analyse du mot dans son verset.">
        <OccurrenceList rows={occ.rows} startIndex={(page - 1) * 20 + 1} />
        <Pager page={page} total={occ.total} pageSize={20} href={(n) => `/mot/${id}?p=${n}#occurrences`} />
      </Section>
      <Section>
        <Collapsible title="Dans quelles sourates ?" hint="Une barre par sourate ; sa hauteur indique combien de fois le mot y apparaît.">
          <div className="p-4"><DistributionChart counts={d.distribution} surahs={surahs} label={`mot ${d.word.lemma_ar}`} /></div>
        </Collapsible>
      </Section>
      {discoveries.length > 0 && <Section title="Correspondances liées"><div className="grid gap-3 md:grid-cols-3">{discoveries.map((x) => <DiscoveryCard key={x.id} d={x} />)}</div></Section>}
    </article>
  );
}
