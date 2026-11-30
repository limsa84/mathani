import Link from "next/link";
import type { Discovery } from "@/lib/data/content";
import type { Occ } from "@/lib/data/corpus";
import { Markdown } from "@/components/ui/Markdown";
import { ValidationBadge } from "@/components/ui/bits";
import { RevealSteps } from "./RevealSteps";
import { RelationGraph, type GraphLink, type GraphNode } from "@/components/charts/RelationGraph";
import { VerseWords } from "@/components/quran/VerseWords";
import { HighlightedVerse } from "@/components/quran/Kwic";
import { VerseText } from "@/components/quran/VerseText";
import { VALIDATION_LABELS } from "@/lib/labels";
import { SaveButton } from "@/components/account/SaveButton";

export function buildDiscoveryGraph(d: Discovery, verseOcc: Map<number, Occ[]>) {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const idOf = new Map<number, string>();
  const add = (n: GraphNode) => { if (!nodes.some((x) => x.id === n.id)) nodes.push(n); return n.id; };
  for (const l of d.links) {
    let nid = "";
    if (l.verse) nid = add({ id: `v${l.verse.id}`, label: `${l.verse.surah_id}:${l.verse.ayah}`, type: "verse", href: `/sourate/${l.verse.surah_id}/${l.verse.ayah}`, detail: l.role ?? undefined, weight: 4 });
    else if (l.root) nid = add({ id: `r${l.root.id}`, label: l.root.root_ar, type: "root", href: `/racine/${l.root.id}`, ar: true, weight: 6, detail: `${l.root.occurrence_count} occurrences` });
    else if (l.word) nid = add({ id: `w${l.word.id}`, label: l.word.lemma_ar, type: "word", href: `/mot/${l.word.id}`, ar: true, weight: 5 });
    else if (l.occurrence) {
      nid = add({ id: `o${l.occurrence.id}`, label: l.occurrence.text, type: "occurrence", href: `/occurrence/${l.occurrence.id}`, ar: true, weight: 3, detail: `${l.occurrence.verse.surah_id}:${l.occurrence.verse.ayah}, mot ${l.occurrence.position}` });
      const vid = add({ id: `v${l.occurrence.verse.id}`, label: `${l.occurrence.verse.surah_id}:${l.occurrence.verse.ayah}`, type: "verse", href: `/sourate/${l.occurrence.verse.surah_id}/${l.occurrence.verse.ayah}`, weight: 3 });
      links.push({ source: nid, target: vid });
    } else if (l.narration) nid = add({ id: `n${l.narration.id}`, label: l.narration.title ?? "Narration", type: "narration", href: `/bibliotheque/${l.narration.id}`, weight: 4 });
    if (nid) idOf.set(l.id, nid);
  }
  for (const e of d.edges) {
    const a = idOf.get(e.from_link_id), b = idOf.get(e.to_link_id);
    if (a && b) links.push({ source: a, target: b, label: e.label ?? e.relation_type ?? undefined, weight: 2 });
  }
  // Liens implicites vérifiables : une racine ou un lemme présent dans un verset lié
  for (const n of nodes.filter((x) => x.type === "verse")) {
    const vid = Number(n.id.slice(1));
    const occ = verseOcc.get(vid) ?? [];
    for (const r of nodes.filter((x) => x.type === "root")) if (occ.some((o) => o.root_id === Number(r.id.slice(1)))) links.push({ source: r.id, target: n.id });
    for (const w of nodes.filter((x) => x.type === "word")) if (occ.some((o) => o.word_id === Number(w.id.slice(1)))) links.push({ source: w.id, target: n.id });
  }
  return { nodes, links };
}

export function DiscoveryView({ d, verseOcc, preview = false }: { d: Discovery; verseOcc: Map<number, Occ[]>; preview?: boolean }) {
  const passages = d.links.filter((l) => l.verse || l.occurrence);
  const terms = d.links.filter((l) => l.root || l.word);
  const narrations = d.links.filter((l) => l.narration);
  const rootIds = new Set(terms.filter((t) => t.root).map((t) => t.root!.id));
  const wordIds = new Set(terms.filter((t) => t.word).map((t) => t.word!.id));
  const graph = buildDiscoveryGraph(d, verseOcc);

  const steps = [
    { id: "question", title: "La question", content: (
      <div>
        <p className="display text-3xl font-semibold leading-tight sm:text-4xl">{d.question}</p>
        {d.summary && <p className="mt-4 text-lg leading-relaxed text-ink-soft">{d.summary}</p>}
      </div>
    ) },
    { id: "observations", title: "Premières observations", content: (
      <div>
        <Markdown text={d.first_observations} />
        {terms.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {terms.map((t) => t.root ? (
              <li key={t.id}><Link href={`/racine/${t.root.id}`} className="card inline-flex items-baseline gap-2 px-3 py-2 hover:border-gold"><span className="arabic text-2xl text-copper">{t.root.root_ar}</span><span className="text-xs text-muted">racine · {t.root.occurrence_count} occ.{t.role ? ` · ${t.role}` : ""}</span></Link></li>
            ) : t.word ? (
              <li key={t.id}><Link href={`/mot/${t.word.id}`} className="card inline-flex items-baseline gap-2 px-3 py-2 hover:border-gold"><span className="arabic text-2xl">{t.word.lemma_ar}</span><span className="text-xs text-muted">mot · {t.word.occurrence_count} occ.{t.role ? ` · ${t.role}` : ""}</span></Link></li>
            ) : null)}
          </ul>
        )}
      </div>
    ) },
    { id: "passages", title: "Les passages concernés et leur contexte", content: (
      <ol className="grid gap-4">
        {passages.length ? passages.map((l) => {
          const v = l.verse ?? l.occurrence!.verse;
          const occ = verseOcc.get(v.id);
          return (
            <li key={l.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Link href={`/sourate/${v.surah_id}/${v.ayah}`} className="chip hover:!text-ink">{v.surah_id}:{v.ayah}</Link>
                {l.role && <span className="chip !text-copper">{l.role}</span>}
                {l.occurrence && <Link href={`/occurrence/${l.occurrence.id}`} className="chip hover:!text-ink">occurrence étudiée : mot {l.occurrence.position}</Link>}
              </div>
              {l.occurrence ? (
                <HighlightedVerse text={v.text_uthmani} basmala={v.basmala_prefix} position={l.occurrence.position} ayah={v.ayah} />
              ) : occ ? (
                <VerseWords occurrences={occ} ayah={v.ayah} highlightRoots={rootIds} highlightWords={wordIds} className="mt-2 !text-[1.7rem]" />
              ) : <VerseText verse={v} />}
              {l.note && <Markdown text={l.note} className="mt-2 text-sm" />}
            </li>
          );
        }) : <p className="text-muted">Aucun passage n’est encore associé.</p>}
      </ol>
    ) },
    { id: "visualisation", title: "Visualisation", content: (
      graph.nodes.length > 1
        ? <RelationGraph nodes={graph.nodes} links={graph.links} caption="Graphe construit à partir des éléments documentés de cette correspondance. Les liens racine/mot → verset sont vérifiés dans le texte." />
        : <p className="text-muted">Pas encore de visualisation pour cette correspondance.</p>
    ) },
    { id: "recoupement", title: "Le recoupement des dimensions", content: <Markdown text={d.relation_explanation} /> },
    { id: "narrations", title: "Narrations et commentaires", content: (
      narrations.length ? (
        <ul className="grid gap-3">
          {narrations.map((l) => l.narration && (
            <li key={l.id} className="card p-5">
              <p className="arabic text-xl leading-loose">{l.narration.text_ar}</p>
              {l.narration.text_fr && <p className="mt-2 text-ink-soft">{l.narration.text_fr}</p>}
              <Link className="mt-2 inline-block text-sm text-copper" href={`/bibliotheque/${l.narration.id}`}>Source, chaîne et vérification →</Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">Aucune narration vérifiée n’est associée à cette correspondance.</p>
    ) },
    { id: "analyse", title: "Analyse approfondie", content: <Markdown text={d.body} /> },
    { id: "sources", title: "Sources et références", content: (
      <div>
        <Markdown text={d.documentary_justification} />
        <ul className="mt-3 space-y-2 text-sm">
          {d.sources.map((s) => (
            <li key={s.id} className="card p-3">
              {s.source ? <span><b>{s.source.title}</b>{s.source.author ? ` — ${s.source.author}` : ""}</span> : s.data_source ? <a className="underline" href={s.data_source.url} target="_blank" rel="noopener">{s.data_source.name}</a> : null}
              {s.citation && <span className="text-muted"> · {s.citation}</span>}
              {s.note && <p className="text-muted">{s.note}</p>}
            </li>
          ))}
          <li className="text-xs text-muted">Corpus : texte Tanzil Uthmani 1.1 ; morphologie Quranic Arabic Corpus v0.4.</li>
        </ul>
      </div>
    ) },
    { id: "limites", title: "Limites et questions ouvertes", content: <Markdown text={d.limits || "Aucune limite n’a encore été documentée pour cette correspondance — ce qui est en soi une limite."} /> },
  ];

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {preview && <p className="mb-6 rounded-xl border border-copper/50 bg-copper/10 p-3 text-sm text-copper">Prévisualisation — statut actuel : <b>{d.status}</b>. Ce rendu est celui que verra le public après publication.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/correspondances" className="chip hover:!text-ink">← Correspondances</Link>
        {d.category && <span className="chip">{d.category.name}</span>}
        <ValidationBadge level={d.validation_level} />
        {!preview && <span className="ml-auto"><SaveButton type="discovery" itemKey={d.slug} label={d.title} /></span>}
      </div>
      <h1 className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-muted">{d.title}</h1>
      <p className="mt-1 text-xs text-muted">Niveau de validation : {VALIDATION_LABELS[d.validation_level].label} ({VALIDATION_LABELS[d.validation_level].rank}/5)</p>
      <div className="mt-6"><RevealSteps steps={steps} /></div>
    </article>
  );
}
