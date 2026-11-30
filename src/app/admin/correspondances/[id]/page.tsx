import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { getCategories, getDiscovery, type DiscoveryLink } from "@/lib/data/content";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { DiscoveryFields } from "@/components/admin/DiscoveryFields";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { StatusBadge } from "@/components/ui/bits";
import { RELATION_TYPES } from "@/lib/labels";
import { addDiscoverySource, addEdge, addLink, deleteDiscovery, deleteDiscoverySource, deleteEdge, deleteLink, setDiscoveryStatus, updateDiscovery, updateLink } from "../actions";

function linkLabel(l: DiscoveryLink) {
  if (l.verse) return `Verset ${l.verse.surah_id}:${l.verse.ayah}`;
  if (l.occurrence) return `Occurrence ${l.occurrence.verse.surah_id}:${l.occurrence.verse.ayah}:${l.occurrence.position} (${l.occurrence.text})`;
  if (l.root) return `Racine ${l.root.root_ar}`;
  if (l.word) return `Mot ${l.word.lemma_ar}`;
  if (l.narration) return `Narration n° ${l.narration.id}${l.narration.title ? ` — ${l.narration.title}` : ""}`;
  return "Élément non visible";
}

export default async function EditDiscovery({ params, searchParams }: PageProps<"/admin/correspondances/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const sp = await searchParams;
  const d = await getDiscovery("", db, id);
  if (!d) notFound();
  const [cats, { data: sources }, { data: dataSources }] = await Promise.all([
    getCategories(db),
    db.from("sources").select("id,title,author").order("title"),
    db.from("data_sources").select("id,name").order("id"),
  ]);
  return (
    <>
      <AdminTitle title={d.title} back={{ href: "/admin/correspondances", label: "Correspondances" }}>
        <StatusBadge status={d.status} />
        <Link className="btn" href={`/admin/correspondances/${id}/apercu`} target="_blank">Prévisualiser</Link>
        {d.status === "publie" && <Link className="btn" href={`/correspondances/${d.slug}`} target="_blank">Voir en ligne</Link>}
        <form action={setDiscoveryStatus}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={d.status === "publie" ? "valide" : "publie"} />
          <button className="btn btn-primary">{d.status === "publie" ? "Dépublier" : "Publier"}</button>
        </form>
      </AdminTitle>
      <Flash sp={sp} />
      <div className="grid gap-6">
        <Panel title="Contenu éditorial" help="Structure : question · introduction · observations · passages · contexte · visualisation · recoupement · narrations · analyse · sources · limites.">
          <form action={updateDiscovery} className="grid gap-4">
            <input type="hidden" name="id" value={id} />
            <DiscoveryFields d={d} categories={cats} />
            <div><button className="btn btn-primary">Enregistrer</button></div>
          </form>
        </Panel>

        <section id="elements" className="scroll-mt-24">
          <Panel title={`Éléments associés (${d.links.length})`} help="Versets, occurrences, mots, racines et narrations. Ils alimentent les passages, la visualisation et les liens croisés du site.">
            <ul className="grid gap-2">
              {d.links.map((l) => (
                <li key={l.id} className="rounded-xl border border-line p-3">
                  <form action={updateLink} className="grid items-end gap-2 md:grid-cols-[1fr_160px_1fr_70px_auto]">
                    <input type="hidden" name="id" value={l.id} /><input type="hidden" name="discovery_id" value={id} />
                    <p className="text-sm font-semibold">{linkLabel(l)}</p>
                    <input name="role" defaultValue={l.role ?? ""} placeholder="Rôle (ex. passage A)" className="input !py-1.5 text-sm" aria-label="Rôle" />
                    <input name="note" defaultValue={l.note ?? ""} placeholder="Note / contexte" className="input !py-1.5 text-sm" aria-label="Note" />
                    <input name="sort" type="number" defaultValue={l.sort} className="input !py-1.5 text-sm" aria-label="Ordre" />
                    <button className="btn !py-1.5 text-sm">OK</button>
                  </form>
                  <form action={deleteLink} className="mt-1 text-right"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="discovery_id" value={id} /><button className="text-xs text-muted hover:text-danger">Retirer</button></form>
                </li>
              ))}
            </ul>
            <form action={addLink} className="mt-4 grid items-end gap-2 rounded-xl bg-surface-2 p-3 md:grid-cols-[150px_1fr_160px_1fr_auto]">
              <input type="hidden" name="discovery_id" value={id} />
              <div><label className="label" htmlFor="kind">Type</label>
                <select id="kind" name="kind" className="select">
                  <option value="verse">Verset</option><option value="occurrence">Occurrence</option><option value="root">Racine</option><option value="word">Mot (lemme)</option><option value="narration">Narration</option>
                </select></div>
              <Field label="Référence" name="ref" required placeholder="2:255 · 2:255:3 · رحم · rHm · n°" />
              <Field label="Rôle" name="role" />
              <Field label="Note" name="note" />
              <button className="btn btn-primary">Ajouter</button>
            </form>
          </Panel>
        </section>

        <section id="relations" className="scroll-mt-24">
          <Panel title="Relations explicites entre éléments" help="Arêtes du graphe (ex. symétrie entre deux passages). Les liens racine/mot → verset sont ajoutés automatiquement s’ils sont vérifiés dans le texte.">
            <ul className="grid gap-1 text-sm">
              {d.edges.map((e) => {
                const a = d.links.find((l) => l.id === e.from_link_id), b = d.links.find((l) => l.id === e.to_link_id);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-2 border-b border-line py-1">
                    <span>{a ? linkLabel(a) : "?"} — <b>{e.relation_type ?? ""} {e.label ?? ""}</b> — {b ? linkLabel(b) : "?"}</span>
                    <form action={deleteEdge}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="discovery_id" value={id} /><button className="text-xs text-muted hover:text-danger">Supprimer</button></form>
                  </li>
                );
              })}
            </ul>
            {d.links.length >= 2 ? (
              <form action={addEdge} className="mt-3 grid items-end gap-2 md:grid-cols-[1fr_160px_1fr_1fr_auto]">
                <input type="hidden" name="discovery_id" value={id} />
                <select name="from_link_id" className="select" aria-label="De">{d.links.map((l) => <option key={l.id} value={l.id}>{linkLabel(l)}</option>)}</select>
                <select name="relation_type" className="select" aria-label="Type de relation">{RELATION_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
                <select name="to_link_id" className="select" aria-label="Vers">{d.links.map((l) => <option key={l.id} value={l.id}>{linkLabel(l)}</option>)}</select>
                <input name="label" className="input" placeholder="Libellé (facultatif)" aria-label="Libellé" />
                <button className="btn">Relier</button>
              </form>
            ) : <p className="help">Ajoutez au moins deux éléments pour définir des relations.</p>}
          </Panel>
        </section>

        <section id="sources" className="scroll-mt-24">
          <Panel title="Sources et références">
            <ul className="grid gap-1 text-sm">
              {d.sources.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 border-b border-line py-1">
                  <span>{s.source?.title ?? s.data_source?.name} {s.citation && <span className="text-muted">· {s.citation}</span>}</span>
                  <form action={deleteDiscoverySource}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="discovery_id" value={id} /><button className="text-xs text-muted hover:text-danger">Retirer</button></form>
                </li>
              ))}
            </ul>
            <form action={addDiscoverySource} className="mt-3 grid items-end gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
              <input type="hidden" name="discovery_id" value={id} />
              <select name="source_id" className="select" aria-label="Ouvrage"><option value="">Ouvrage…</option>{(sources ?? []).map((s) => <option key={s.id} value={s.id}>{s.title}{s.author ? ` — ${s.author}` : ""}</option>)}</select>
              <select name="data_source_id" className="select" aria-label="Source de données"><option value="">ou source de données…</option>{(dataSources ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <input name="citation" className="input" placeholder="Référence précise (vol., p.)" aria-label="Citation" />
              <button className="btn">Ajouter</button>
            </form>
            <p className="help mt-2">Un ouvrage manquant ? <Link href="/admin/sources" className="underline">Ajoutez-le dans Sources</Link>.</p>
          </Panel>
        </section>

        <Panel title="Zone sensible">
          <form action={deleteDiscovery}>
            <input type="hidden" name="id" value={id} />
            <ConfirmButton warning="Je confirme la suppression définitive de cette correspondance." />
          </form>
        </Panel>
      </div>
    </>
  );
}
