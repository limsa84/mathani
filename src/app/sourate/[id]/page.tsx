import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSurah, getSurahEditionTranslations, getSurahText } from "@/lib/data/corpus";
import { VerseWords } from "@/components/quran/VerseWords";
import { BASMALA } from "@/lib/quran";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/sourate/[id]">): Promise<Metadata> {
  const s = await getSurah(Number((await params).id)).catch(() => null);
  return { title: s ? `Sourate ${s.id} — ${s.name_translit}` : "Sourate" };
}

export default async function SurahPage({ params }: PageProps<"/sourate/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 114) notFound();
  const [surah, text, editions] = await Promise.all([getSurah(id), getSurahText(id), getSurahEditionTranslations(id)]);
  if (!surah) notFound();
  const byVerse = new Map<number, typeof text.occurrences>();
  for (const o of text.occurrences) {
    if (!byVerse.has(o.verse_id)) byVerse.set(o.verse_id, []);
    byVerse.get(o.verse_id)!.push(o);
  }
  return (
    <article>
      <header className="grain border-b border-line">
        <div className="mx-auto max-w-5xl px-4 py-10 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-copper">Sourate {surah.id}</p>
          <h1 className="arabic mt-2 text-5xl text-ink">{surah.name_ar}</h1>
          <p className="display mt-2 text-2xl">{surah.name_translit} <span className="text-muted">· {surah.name_en}</span></p>
          <dl className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
            <div className="chip"><dt>Versets</dt><dd className="text-ink">{surah.verse_count}</dd></div>
            <div className="chip"><dt>Mots</dt><dd className="text-ink">{surah.word_count.toLocaleString("fr-FR")}</dd></div>
            <div className="chip"><dt>Période</dt><dd className="text-ink">{surah.revelation_type === "Meccan" ? "mecquoise" : "médinoise"}</dd></div>
            <div className="chip"><dt>Ordre de révélation</dt><dd className="text-ink">{surah.revelation_order}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">Période et ordre de révélation : métadonnées Tanzil (convention indicative, discutée dans les sources).</p>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {id !== 1 && id !== 9 && <p className="quran text-center text-gold">{BASMALA}</p>}
        <ol className="mt-4 divide-y divide-line">
          {text.verses.map((v) => (
            <li key={v.id} id={`v${v.ayah}`} className="group py-4">
              <div className="flex items-start gap-3">
                <Link href={`/sourate/${id}/${v.ayah}`} className="chip mt-3 shrink-0 hover:!text-ink" title="Analyse du verset">{id}:{v.ayah}</Link>
                <VerseWords occurrences={byVerse.get(v.id) ?? []} ayah={v.ayah} className="flex-1 text-right" />
              </div>
              {v.sajda && <p className="mt-1 text-right text-xs text-gold">۩ Verset de prosternation ({v.sajda === "obligatory" ? "obligatoire" : "recommandée"})</p>}
            </li>
          ))}
        </ol>
        {editions.map((t) => (
          <details key={t.resource.code} id={`traduction-${t.resource.code}`} className="card mt-10 p-5">
            <summary className="cursor-pointer font-semibold text-ink">
              Traduction française — {t.resource.name}{t.resource.translator ? ` (${t.resource.translator})` : ""}
              <span className="ml-2 text-xs font-normal text-muted">{t.passages.length} versets</span>
            </summary>
            <p className="mt-3 rounded border border-line bg-surface-2 p-3 text-xs text-muted">
              Numérotation propre à cette édition : elle ne correspond pas toujours à celle du texte arabe ci-dessus
              (comput koufi, Tanzil). Les versets ne sont donc pas rattachés un à un au texte de référence.
              {t.resource.notes ? <> {t.resource.notes}</> : null}
            </p>
            <ol className="mt-4 grid gap-2 text-[0.95rem] leading-relaxed">
              {t.passages.map((p) => (
                <li key={p.number} className="flex gap-3">
                  <span className="w-8 shrink-0 text-right text-xs tabular-nums text-muted">{p.number}</span>
                  <span>{p.text}</span>
                </li>
              ))}
            </ol>
            {t.resource.source_url && (
              <p className="mt-4 text-xs text-muted">Source : <a className="underline" href={t.resource.source_url} target="_blank" rel="noopener">{t.resource.source_url.replace(/^https?:\/\//, "")}</a> — œuvre du domaine public.</p>
            )}
          </details>
        ))}
        <nav className="mt-10 flex justify-between text-sm" aria-label="Sourates voisines">
          {id > 1 ? <Link className="btn" href={`/sourate/${id - 1}`}>← Sourate {id - 1}</Link> : <span />}
          {id < 114 ? <Link className="btn" href={`/sourate/${id + 1}`}>Sourate {id + 1} →</Link> : <span />}
        </nav>
        <p className="mt-8 text-center text-xs text-muted">Texte : Tanzil Uthmani 1.1 (copie verbatim) — <a className="underline" href="https://tanzil.net" target="_blank" rel="noopener">tanzil.net</a></p>
      </div>
    </article>
  );
}
