import Link from "next/link";
import type { DiscoverySummary } from "@/lib/data/content";
import { ValidationBadge } from "@/components/ui/bits";

export function DiscoveryCard({ d, large = false }: { d: DiscoverySummary; large?: boolean }) {
  return (
    <Link href={`/correspondances/${d.slug}`} className={`card group block p-6 transition hover:border-gold hover:-translate-y-0.5 ${large ? "md:p-8" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        {d.category && <span className="chip">{d.category.name}</span>}
        <ValidationBadge level={d.validation_level} />
      </div>
      <p className={`display mt-4 font-semibold text-ink group-hover:text-accent ${large ? "text-2xl" : "text-xl"}`}>{d.question}</p>
      <p className="mt-2 text-sm text-muted">{d.title}</p>
      {d.summary && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">{d.summary}</p>}
      <span className="mt-4 inline-block text-sm text-copper">Révéler la correspondance →</span>
    </Link>
  );
}
