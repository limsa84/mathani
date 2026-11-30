import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPath } from "@/lib/data/content";
import { getRootDetails, getSurahs } from "@/lib/data/corpus";
import { DistributionChart } from "@/components/charts/DistributionChart";
import { VerseText } from "@/components/quran/VerseText";
import { Markdown } from "@/components/ui/Markdown";
import { PathProgress } from "@/components/account/PathProgress";
import { PATH_FORMATS } from "@/lib/labels";

export const revalidate = 300;
export const metadata: Metadata = { title: "Parcours" };

export default async function PathPage({ params, searchParams }: PageProps<"/parcours/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getPath(slug);
  if (!data || data.path.status !== "publie") notFound();
  const { path, steps } = data;
  const total = steps.length;
  const pos = Math.min(Math.max(1, Number(sp.etape) || 1), Math.max(1, total));
  const step = steps[pos - 1];
  const rootViz = step?.root && step.visualization === "distribution" ? await getRootDetails(step.root.id) : null;
  const surahs = rootViz ? await getSurahs() : [];

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/parcours" className="chip hover:!text-ink">← Parcours</Link>
      {path.format && <span className="chip ml-2">{PATH_FORMATS[path.format] ?? path.format}</span>}
      <h1 className="display mt-4 text-3xl font-semibold">{path.title}</h1>
      {path.summary && <p className="mt-2 text-muted">{path.summary}</p>}
      {total === 0 ? <p className="mt-8 text-muted">Ce parcours ne contient pas encore d’étapes.</p> : (
        <>
          <ol className="mt-6 flex gap-1" aria-label="Progression">
            {steps.map((s, i) => (
              <li key={s.id} className="flex-1">
                <Link href={`/parcours/${slug}?etape=${i + 1}`} className={`block h-1.5 rounded-full ${i < pos ? "bg-gold" : "bg-line"}`} aria-label={`Étape ${i + 1} : ${s.title}`} aria-current={i + 1 === pos ? "step" : undefined} />
              </li>
            ))}
          </ol>
          <section className="card mt-6 p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Étape {pos} / {total}</p>
            <h2 className="display mt-2 text-2xl font-semibold">{step.title}</h2>
            <Markdown text={step.body} className="mt-3" />
            {step.verse && (
              <div className="mt-5 rounded-xl bg-surface-2 p-4">
                <Link className="text-sm text-copper" href={`/sourate/${step.verse.surah_id}/${step.verse.ayah}`}>{step.verse.surah_id}:{step.verse.ayah}</Link>
                <VerseText verse={step.verse} />
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              {step.root && <Link className="chip hover:!text-ink" href={`/racine/${step.root.id}`}>racine <span className="arabic text-base text-copper">{step.root.root_ar}</span></Link>}
              {step.word && <Link className="chip hover:!text-ink" href={`/mot/${step.word.id}`}>mot <span className="arabic text-base">{step.word.lemma_ar}</span></Link>}
              {step.discovery && step.discovery.status === "publie" && <Link className="chip hover:!text-ink" href={`/correspondances/${step.discovery.slug}`}>Correspondance : {step.discovery.title}</Link>}
              {step.narration && step.narration.status === "publie" && <Link className="chip hover:!text-ink" href={`/bibliotheque/${step.narration.id}`}>Narration liée</Link>}
            </div>
            {rootViz && <div className="mt-6"><DistributionChart counts={rootViz.distribution} surahs={surahs} label={`racine ${rootViz.root.root_ar}`} /></div>}
          </section>
          <nav className="mt-6 flex items-center justify-between">
            {pos > 1 ? <Link className="btn" href={`/parcours/${slug}?etape=${pos - 1}`}>← Étape précédente</Link> : <span />}
            <PathProgress pathId={path.id} position={pos} total={total} />
            {pos < total ? <Link className="btn btn-primary" href={`/parcours/${slug}?etape=${pos + 1}`}>Étape suivante →</Link> : <Link className="btn btn-primary" href="/parcours">Terminer</Link>}
          </nav>
        </>
      )}
    </article>
  );
}
