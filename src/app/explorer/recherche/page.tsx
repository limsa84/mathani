import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { search } from "@/lib/data/corpus";
import { SearchBox } from "@/components/quran/SearchBox";
import { EmptyState, PageHeader, Pager, Section } from "@/components/ui/bits";
import { VerseText } from "@/components/quran/VerseText";
import { POS_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Recherche" };

export default async function SearchPage({ searchParams }: PageProps<"/explorer/recherche">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const p = Math.max(1, Number(sp.p) || 1);
  const r = q ? await search(q, p) : null;
  if (r?.verseRef) redirect(`/sourate/${r.verseRef.surah}/${r.verseRef.ayah}`);
  const nothing = r && !r.roots.length && !r.words.length && !r.forms.length && !r.verses.length && !r.surahs.length;

  return (
    <>
      <PageHeader eyebrow="Explorer" title="Recherche">
        <div className="mt-5 max-w-3xl"><SearchBox defaultValue={q} autoFocus={!q} /></div>
        <p className="mt-3 text-xs text-muted">
          La recherche arabe ignore les voyelles et signes coraniques, et unifie les formes d’alif, de hamza, de tāʾ marbūṭa et d’alif maqṣūra (index dérivé ; le texte affiché reste le texte de référence).
        </p>
      </PageHeader>
      {nothing && <Section><EmptyState title="Aucun résultat">Essayez une racine (ex. « ر ح م » ou « rHm »), un mot sans voyelles, ou une référence (« 2:255 »).</EmptyState></Section>}
      {r && r.surahs.length > 0 && (
        <Section title="Sourates">
          <ul className="flex flex-wrap gap-2">{r.surahs.map((s) => <li key={s.id}><Link className="card inline-flex gap-3 px-4 py-2 hover:border-gold" href={`/sourate/${s.id}`}>{s.id}. {s.name_translit} <span className="arabic text-gold">{s.name_ar}</span></Link></li>)}</ul>
        </Section>
      )}
      {r && r.roots.length > 0 && (
        <Section title="Racines">
          <ul className="flex flex-wrap gap-3">{r.roots.map((x) => <li key={x.id}><Link className="card inline-flex items-baseline gap-3 px-4 py-3 hover:border-gold" href={`/racine/${x.id}`}><span className="arabic text-2xl text-copper">{x.root_ar}</span><span className="text-sm text-muted">{x.occurrence_count} occurrences</span></Link></li>)}</ul>
        </Section>
      )}
      {r && r.words.length > 0 && (
        <Section title="Mots (lemmes)">
          <ul className="flex flex-wrap gap-2">{r.words.map((w) => <li key={w.id}><Link className="card inline-flex items-baseline gap-3 px-3 py-2 hover:border-gold" href={`/mot/${w.id}`}><span className="arabic text-xl">{w.lemma_ar}</span><span className="text-xs text-muted">{POS_LABELS[w.pos ?? ""] ?? w.pos} · {w.occurrence_count}</span></Link></li>)}</ul>
        </Section>
      )}
      {r && r.forms.length > 0 && (
        <Section title="Formes exactes rencontrées dans le texte">
          <ul className="flex flex-wrap gap-2" dir="rtl">{r.forms.map((f) => <li key={f.id}><Link className="card inline-flex items-baseline gap-2 px-3 py-1.5 hover:border-gold" href={`/forme/${f.id}`}><span className="arabic text-lg">{f.form_search}</span><span className="text-xs text-muted" dir="ltr">{f.occurrence_count}</span></Link></li>)}</ul>
        </Section>
      )}
      {r && r.verses.length > 0 && (
        <Section title={`Versets contenant « ${q} »`} subtitle={`${r.versesTotal.toLocaleString("fr-FR")} verset(s)`}>
          <ul className="grid gap-3">
            {r.verses.map((v) => (
              <li key={v.id} className="card p-4">
                <Link href={`/sourate/${v.surah_id}/${v.ayah}`} className="text-sm text-copper">{v.surah_id}:{v.ayah}</Link>
                <VerseText verse={v} className="!text-2xl" />
              </li>
            ))}
          </ul>
          <Pager page={p} total={r.versesTotal} pageSize={20} href={(n) => `/explorer/recherche?q=${encodeURIComponent(q)}&p=${n}`} />
        </Section>
      )}
    </>
  );
}
