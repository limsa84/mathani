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
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-copper">Mot (lemme) · {POS_LABELS[d.word.pos ?? ""] ?? d.word.pos}</p>
            <h1 className="arabic mt-2 text-6xl">{d.word.lemma_ar}</h1>
            {d.root && <p className="mt-3 text-sm">Racine : <Link className="arabic text-xl text-copper" href={`/racine/${d.root.id}`}>{d.root.root_ar}</Link></p>}
            {d.word.definition_fr && <p className="mt-3 max-w-2xl text-ink-soft">{d.word.definition_fr}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={d.word.occurrence_count} label="occurrences" />
            <Stat value={d.distribution.length} label="sourates" />
          </div>
          <SaveButton type="word" itemKey={String(id)} label={`Mot ${d.word.lemma_ar}`} />
        </div>
      </header>
      <Section title="Carte des occurrences">
        <DistributionChart counts={d.distribution} surahs={surahs} label={`lemme ${d.word.lemma_ar}`} />
      </Section>
      {discoveries.length > 0 && <Section title="Correspondances liées"><div className="grid gap-3 md:grid-cols-3">{discoveries.map((x) => <DiscoveryCard key={x.id} d={x} />)}</div></Section>}
      <Section id="occurrences" title="Occurrences">
        <OccurrenceList rows={occ.rows} startIndex={(page - 1) * 20 + 1} />
        <Pager page={page} total={occ.total} pageSize={20} href={(n) => `/mot/${id}?p=${n}#occurrences`} />
      </Section>
    </article>
  );
}
