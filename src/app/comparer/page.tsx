import Link from "next/link";
import type { Metadata } from "next";
import { getRootsByIds, getVersesByRefs } from "@/lib/data/corpus";
import { parseVerseRef } from "@/lib/arabic";
import { VerseWords } from "@/components/quran/VerseWords";
import { EmptyState, PageHeader, Section } from "@/components/ui/bits";
import { POS_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Comparateur de passages" };

export default async function ComparePage({ searchParams }: PageProps<"/comparer">) {
  const sp = await searchParams;
  const raw = typeof sp.v === "string" ? sp.v : "";
  const refs = raw.split(/[,;\s]+/).map((r) => parseVerseRef(r)).filter(Boolean) as { surah: number; ayah: number }[];
  const items = await getVersesByRefs(refs).catch(() => []);

  // Racines communes (présentes dans au moins deux des versets comparés)
  const rootVerses = new Map<number, Set<number>>();
  for (const it of items) for (const o of it.occurrences) if (o.root_id) {
    if (!rootVerses.has(o.root_id)) rootVerses.set(o.root_id, new Set());
    rootVerses.get(o.root_id)!.add(it.verse.id);
  }
  const shared = [...rootVerses.entries()].filter(([, s]) => s.size >= 2).map(([r]) => r);
  const roots = new Map((await getRootsByIds(shared).catch(() => [])).map((r) => [r.id, r]));
  const sharedSet = new Set(shared);

  return (
    <>
      <PageHeader eyebrow="Explorer" title="Comparateur de passages" lead="Affichez plusieurs versets côte à côte : les racines communes sont mises en évidence, avec les formes grammaticales employées dans chaque passage.">
        <form className="mt-5 flex max-w-2xl gap-2" method="get">
          <label htmlFor="v" className="sr-only">Références</label>
          <input id="v" name="v" defaultValue={raw} className="input" placeholder="Ex. 2:255, 3:2, 20:111" />
          <button className="btn btn-primary">Comparer</button>
        </form>
        <p className="help mt-2">Jusqu’à 6 références séparées par des virgules.</p>
      </PageHeader>
      {!items.length ? (
        <Section><EmptyState title="Saisissez au moins deux références">Par exemple : <Link className="underline" href="/comparer?v=2:255,3:2">2:255, 3:2</Link> ou <Link className="underline" href="/comparer?v=55:13,55:16,55:18">55:13, 55:16, 55:18</Link>.</EmptyState></Section>
      ) : (
        <>
          <Section>
            <div className={`grid gap-4 ${items.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {items.map((it) => (
                <div key={it.verse.id} className="card p-5">
                  <Link href={`/sourate/${it.verse.surah_id}/${it.verse.ayah}`} className="chip hover:!text-ink">{it.verse.surah_id}:{it.verse.ayah}</Link>
                  <VerseWords occurrences={it.occurrences} ayah={it.verse.ayah} highlightRoots={sharedSet} className="mt-2" />
                  <p className="mt-2 text-xs text-muted">{it.verse.word_count} mots</p>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Racines communes" subtitle={shared.length ? `${shared.length} racine(s) partagée(s) par au moins deux passages.` : "Aucune racine commune à au moins deux passages."}>
            {shared.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-muted"><th className="p-2">Racine</th>{items.map((it) => <th key={it.verse.id} className="p-2">{it.verse.surah_id}:{it.verse.ayah}</th>)}</tr></thead>
                  <tbody>
                    {shared.map((rid) => (
                      <tr key={rid} className="border-t border-line align-top">
                        <td className="p-2"><Link className="arabic text-xl text-copper" href={`/racine/${rid}`}>{roots.get(rid)?.root_ar ?? rid}</Link></td>
                        {items.map((it) => {
                          const os = it.occurrences.filter((o) => o.root_id === rid);
                          return (
                            <td key={it.verse.id} className="p-2">
                              {os.length ? os.map((o) => (
                                <Link key={o.id} href={`/occurrence/${o.id}`} className="mb-1 block">
                                  <span className="arabic text-lg">{o.text}</span> <span className="text-xs text-muted">mot {o.position} · {POS_LABELS[o.pos ?? ""] ?? o.pos}</span>
                                </Link>
                              )) : <span className="text-muted">—</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </>
  );
}
