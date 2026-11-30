import Link from "next/link";
import type { Metadata } from "next";
import { getImams, getPublishedNarrations, getPublishedSources } from "@/lib/data/content";
import { EmptyState, PageHeader, Section, VerificationBadge } from "@/components/ui/bits";
import { LAYERS, LAYER_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Bibliothèque exégétique" };

export default async function LibraryPage({ searchParams }: PageProps<"/bibliotheque">) {
  const sp = await searchParams;
  const imam = Number(sp.imam) || undefined;
  const layer = typeof sp.couche === "string" && (LAYERS as string[]).includes(sp.couche) ? sp.couche : undefined;
  const [imams, list, sources] = await Promise.all([getImams().catch(() => []), getPublishedNarrations({ imam, layer }).catch(() => []), getPublishedSources().catch(() => [])]);
  const imamName = new Map(imams.map((i) => [i.id, i]));
  const qs = (o: Record<string, string | number | undefined>) => "?" + Object.entries({ imam, couche: layer, ...o }).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${v}`).join("&");
  return (
    <>
      <PageHeader eyebrow="Couche exégétique" title="Bibliothèque exégétique" lead={<>Narrations des douze Imams (عليهم السلام) reliées aux versets et aux mots. Seules les narrations dont la source est identifiée <b>et vérifiée</b> sont publiées. Texte original, traduction, explication éditoriale et interprétation du chercheur sont toujours distingués.</>} />
      <Section>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={qs({ imam: undefined })} className={`chip ${!imam ? "!text-ink !border-gold" : ""}`}>Tous les Imams</Link>
          {imams.map((i) => <Link key={i.id} href={qs({ imam: i.id })} className={`chip ${imam === i.id ? "!text-ink !border-gold" : ""}`}>{i.id}. {i.title_fr ?? i.name_fr}</Link>)}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          <Link href={qs({ couche: "" })} className={`chip ${!layer ? "!text-ink !border-gold" : ""}`}>Toutes les dimensions</Link>
          {LAYERS.map((l) => <Link key={l} href={qs({ couche: l })} className={`chip ${layer === l ? "!text-ink !border-gold" : ""}`}><span className="arabic">{LAYER_LABELS[l].ar}</span> {LAYER_LABELS[l].fr}</Link>)}
        </div>
        <p className="help mt-2">الظاهر, السياق, التأويل, الباطن : catégories de recherche, non une hiérarchie imposée à chaque verset.</p>
      </Section>
      <Section title="Narrations">
        {list.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {list.map((n) => (
              <li key={n.id}>
                <Link href={`/bibliotheque/${n.id}`} className="card block h-full p-5 hover:border-gold">
                  <div className="flex flex-wrap gap-2">
                    {n.imam_id && <span className="chip">{imamName.get(n.imam_id)?.title_fr ?? `Imam ${n.imam_id}`}</span>}
                    {n.layers.map((l) => <span key={l} className="chip">{LAYER_LABELS[l].fr}</span>)}
                    <VerificationBadge status={n.verification_status} />
                  </div>
                  {n.title && <p className="display mt-3 text-lg font-semibold">{n.title}</p>}
                  <p className="arabic mt-2 line-clamp-3 text-xl leading-loose">{n.text_ar}</p>
                  {n.source && <p className="mt-2 text-xs text-muted">{n.source.title}{n.volume ? `, vol. ${n.volume}` : ""}{n.page ? `, p. ${n.page}` : ""}{n.number ? `, n° ${n.number}` : ""}</p>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="La bibliothèque est en cours de constitution">Les narrations sont saisies depuis leurs sources originales puis vérifiées avant publication. Aucune narration n’est publiée sans référence vérifiée.</EmptyState>}
      </Section>
      {sources.length > 0 && (
        <Section title="Ouvrages de référence">
          <ul className="grid gap-2 md:grid-cols-2">
            {sources.map((s) => (
              <li key={s.id} className="card p-4 text-sm">
                <p className="font-semibold">{s.title} {s.title_ar && <span className="arabic text-lg font-normal">— {s.title_ar}</span>}</p>
                <p className="text-muted">{[s.author, s.editor, s.edition, s.year].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
