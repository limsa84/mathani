import Link from "next/link";
import type { Metadata } from "next";
import { corpusDb } from "@/lib/supabase/public";
import { NotConfigured, PageHeader, Section } from "@/components/ui/bits";

export const metadata: Metadata = { title: "Index des racines" };
export const revalidate = 86400;

type R = { id: number; root_ar: string; root_bw: string; occurrence_count: number; letters: string };

async function allRoots(): Promise<R[]> {
  const c = corpusDb();
  if (!c) return [];
  const out: R[] = [];
  for (let from = 0; from < 5000; from += 1000) {
    const { data } = await c.from("roots").select("id,root_ar,root_bw,occurrence_count,letters").order("letters").range(from, from + 999);
    if (!data?.length) break;
    out.push(...(data as R[]));
    if (data.length < 1000) break;
  }
  return out;
}

export default async function RootsIndex() {
  const roots = await allRoots().catch(() => []);
  if (!roots.length) return <NotConfigured />;
  const groups = new Map<string, R[]>();
  for (const r of roots) {
    const k = r.letters[0];
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  return (
    <>
      <PageHeader eyebrow="Explorer" title="Index des racines" lead={`${roots.length.toLocaleString("fr-FR")} racines identifiées par le Quranic Arabic Corpus. Le chiffre indique le nombre d’occurrences dans le texte.`} />
      <nav className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Lettres">
        <ul className="flex flex-wrap gap-1" dir="rtl">
          {[...groups.keys()].map((k) => (
            <li key={k}><a href={`#l-${k}`} className="arabic chip !text-lg hover:!text-ink">{k}</a></li>
          ))}
        </ul>
      </nav>
      {[...groups.entries()].map(([k, rs]) => (
        <Section key={k} id={`l-${k}`} title={<span className="arabic text-3xl text-gold">{k}</span>}>
          <ul className="flex flex-wrap gap-2" dir="rtl">
            {rs.map((r) => (
              <li key={r.id}>
                <Link href={`/racine/${r.id}`} prefetch={false} className="card inline-flex items-baseline gap-2 px-3 py-1.5 hover:border-gold">
                  <span className="arabic text-lg">{r.root_ar}</span>
                  <span className="text-xs text-muted" dir="ltr">{r.occurrence_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
