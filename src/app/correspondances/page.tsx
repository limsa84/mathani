import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, getPublishedDiscoveries } from "@/lib/data/content";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { EmptyState, PageHeader, Section } from "@/components/ui/bits";

export const metadata: Metadata = { title: "Correspondances" };

export default async function DiscoveriesPage({ searchParams }: PageProps<"/correspondances">) {
  const sp = await searchParams;
  const cat = typeof sp.categorie === "string" ? sp.categorie : undefined;
  const [cats, list] = await Promise.all([getCategories().catch(() => []), getPublishedDiscoveries({ category: cat }).catch(() => [])]);
  return (
    <>
      <PageHeader eyebrow="Correspondances" title="Ce que le texte met en relation" lead="Chaque correspondance part d’une question, réunit des passages, des mots et des racines, affiche ses sources et ses limites, et indique clairement son niveau de validation." />
      <nav className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Catégories">
        <ul className="flex flex-wrap gap-2 text-sm">
          <li><Link href="/correspondances" className={`chip ${!cat ? "!text-ink !border-gold" : ""}`}>Toutes</Link></li>
          {cats.map((c) => <li key={c.id}><Link href={`/correspondances?categorie=${c.slug}`} className={`chip ${cat === c.slug ? "!text-ink !border-gold" : ""}`}>{c.name}</Link></li>)}
        </ul>
      </nav>
      <Section>
        {list.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map((d) => <DiscoveryCard key={d.id} d={d} />)}</div>
          : <EmptyState title={cat ? "Aucune correspondance publiée dans cette catégorie" : "Les premières correspondances sont en préparation"}>Elles sont documentées et vérifiées avant publication.</EmptyState>}
      </Section>
    </>
  );
}
