import Link from "next/link";
import type { Metadata } from "next";
import { getSurahs } from "@/lib/data/corpus";
import { SearchBox } from "@/components/quran/SearchBox";
import { NotConfigured, PageHeader, Section } from "@/components/ui/bits";
import { arabicDigits } from "@/lib/arabic";

export const metadata: Metadata = { title: "Explorer le Coran" };
export const revalidate = 86400;

export default async function ExplorerPage() {
  const surahs = await getSurahs().catch(() => []);
  if (!surahs.length) return <NotConfigured />;
  return (
    <>
      <PageHeader eyebrow="Explorer" title="Explorer le Coran" lead="Choisissez une sourate, un verset, un mot ou une racine. Chaque mot du texte ouvre sa fiche d’occurrence : morphologie, contexte, autres occurrences, relations.">
        <div className="mt-6 max-w-3xl"><SearchBox /></div>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link href="/explorer/racines" className="chip hover:!text-ink">Index des racines</Link>
          <Link href="/comparer?v=2:255,3:2" className="chip hover:!text-ink">Comparateur de passages</Link>
          <Link href="/methode" className="chip hover:!text-ink">Méthode et règles de comptage</Link>
        </div>
      </PageHeader>
      <Section title="Les 114 sourates">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {surahs.map((s) => (
            <li key={s.id}>
              <Link href={`/sourate/${s.id}`} className="card flex items-center gap-4 p-4 transition hover:border-gold">
                <span className="display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-sm text-muted">{s.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.name_translit}</span>
                  <span className="block truncate text-xs text-muted">{s.name_en} · {s.verse_count} versets · {s.revelation_type === "Meccan" ? "mecquoise" : "médinoise"}</span>
                </span>
                <span className="arabic text-xl text-gold" aria-hidden>{s.name_ar}</span>
                <span className="sr-only">{arabicDigits(s.id)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
