import Link from "next/link";
import type { Metadata } from "next";
import { getPublishedPaths } from "@/lib/data/content";
import { EmptyState, PageHeader, Section } from "@/components/ui/bits";
import { PATH_FORMATS } from "@/lib/labels";

export const metadata: Metadata = { title: "Parcours thématiques" };
export const revalidate = 300;

export default async function PathsPage() {
  const paths = await getPublishedPaths().catch(() => []);
  return (
    <>
      <PageHeader eyebrow="Parcours" title="Parcours guidés" lead="Des itinéraires pas à pas : une racine, deux termes en regard, un mot à travers les sourates, un passage et ses correspondances, une narration et le texte." />
      <Section>
        {paths.length ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {paths.map((p) => (
              <li key={p.id}>
                <Link href={`/parcours/${p.slug}`} className="card block h-full p-6 hover:border-gold">
                  {p.format && <span className="chip">{PATH_FORMATS[p.format] ?? p.format}</span>}
                  <p className="display mt-3 text-xl font-semibold">{p.title}</p>
                  {p.summary && <p className="mt-2 text-sm text-muted">{p.summary}</p>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="Parcours en préparation">Les parcours sont composés dans l’administration à partir des correspondances et narrations vérifiées.</EmptyState>}
      </Section>
    </>
  );
}
