import Link from "next/link";
import { redirect } from "next/navigation";
import { editorDb, resolveOccurrence } from "@/lib/admin";
import { hasArabic, normalizeArabic, buckwalterToArabic } from "@/lib/arabic";
import { AdminTitle, Field, Flash, Panel, StatusSelect, ValidationSelect } from "@/components/admin/ui";
import { StatusBadge, ValidationBadge } from "@/components/ui/bits";
import { POS_LABELS, RELATION_TYPES, type ContentStatus, type ValidationLevel } from "@/lib/labels";
import { addRelation, deleteRelation, setRelationStatus } from "./actions";

export default async function AdminLexicon({ searchParams }: PageProps<"/admin/lexique">) {
  const { db } = await editorDb();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  let roots: { id: number; root_ar: string; occurrence_count: number; meaning_fr: string | null }[] = [];
  let words: { id: number; lemma_ar: string; pos: string | null; occurrence_count: number; definition_fr: string | null }[] = [];
  if (q) {
    if (/^\d{1,3}:\d{1,3}:\d{1,3}$/.test(q)) {
      const occ = await resolveOccurrence(db, q);
      if (occ) redirect(`/admin/occurrences/${occ}`);
    }
    const n = hasArabic(q) ? normalizeArabic(q) : buckwalterToArabic(q);
    const letters = n.replace(/\s+/g, "");
    const [r, w] = await Promise.all([
      db.from("roots").select("id,root_ar,occurrence_count,meaning_fr").or(`letters.eq.${letters},root_bw.eq.${q.replace(/[^A-Za-z'$*<>&}{]/g, "") || "_"}`).limit(10),
      hasArabic(q) ? db.from("words").select("id,lemma_ar,pos,occurrence_count,definition_fr").ilike("lemma_search", `%${n}%`).order("occurrence_count", { ascending: false }).limit(30) : Promise.resolve({ data: [] }),
    ]);
    roots = (r.data ?? []) as typeof roots;
    words = (w.data ?? []) as typeof words;
  }
  const { data: relations } = await db.from("word_relations")
    .select("id,relation_type,description,status,validation_level,from_root:roots!word_relations_from_root_id_fkey(id,root_ar),to_root:roots!word_relations_to_root_id_fkey(id,root_ar),from_word:words!word_relations_from_word_id_fkey(id,lemma_ar),to_word:words!word_relations_to_word_id_fkey(id,lemma_ar)")
    .order("id", { ascending: false }).limit(100);
  type End = { id: number; root_ar?: string; lemma_ar?: string } | null;
  return (
    <>
      <AdminTitle title="Mots, racines et occurrences" />
      <Flash sp={sp} />
      <div className="grid gap-6">
        <Panel title="Rechercher" help="Racine (رحم, ر ح م, rHm), lemme arabe, ou occurrence au format sourate:verset:mot (ex. 2:255:3) pour son analyse contextuelle.">
          <form className="flex gap-2"><input name="q" defaultValue={q} className="input" dir="auto" aria-label="Recherche" /><button className="btn btn-primary">Chercher</button></form>
          {q && (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div><h3 className="label">Racines</h3><ul className="grid gap-1">{roots.map((r) => <li key={r.id}><Link className="hover:text-copper" href={`/admin/lexique/racine/${r.id}`}><span className="arabic text-xl">{r.root_ar}</span> <span className="text-xs text-muted">{r.occurrence_count} occ. {r.meaning_fr ? "· annotée" : ""}</span></Link></li>)}{!roots.length && <li className="text-sm text-muted">—</li>}</ul></div>
              <div><h3 className="label">Lemmes</h3><ul className="grid gap-1">{words.map((w) => <li key={w.id}><Link className="hover:text-copper" href={`/admin/lexique/mot/${w.id}`}><span className="arabic text-xl">{w.lemma_ar}</span> <span className="text-xs text-muted">{POS_LABELS[w.pos ?? ""] ?? w.pos} · {w.occurrence_count} {w.definition_fr ? "· définie" : ""}</span></Link></li>)}{!words.length && <li className="text-sm text-muted">—</li>}</ul></div>
            </div>
          )}
        </Panel>
        <Panel title="Nouvelle relation lexicale" help="Relations entre racines ou entre lemmes : proches, opposés, dérivés, champ lexical, associations. Toujours qualifier le niveau de validation.">
          <form action={addRelation} className="grid gap-3 md:grid-cols-3">
            <input type="hidden" name="back" value="/admin/lexique" />
            <div><label className="label" htmlFor="kind">Entre</label><select id="kind" name="kind" className="select"><option value="root">deux racines</option><option value="word">deux lemmes</option></select></div>
            <Field label="De" name="from" required dir="auto" placeholder="رحم / rHm / n°" />
            <Field label="Vers" name="to" required dir="auto" placeholder="غفر / gfr / n°" />
            <div><label className="label" htmlFor="relation_type">Type</label><select id="relation_type" name="relation_type" className="select">{RELATION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <ValidationSelect value="observation" />
            <StatusSelect value="brouillon" />
            <div className="md:col-span-3"><Field label="Description / justification" name="description" textarea rows={2} /></div>
            <div><button className="btn btn-primary">Enregistrer</button></div>
          </form>
        </Panel>
        <Panel title="Relations existantes">
          <ul className="grid gap-2 text-sm">
            {(relations ?? []).map((r) => {
              const a = (r.from_root ?? r.from_word) as unknown as End, b = (r.to_root ?? r.to_word) as unknown as End;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-2 border-b border-line py-2">
                  <span className="arabic text-lg">{a?.root_ar ?? a?.lemma_ar}</span><span className="chip">{r.relation_type}</span><span className="arabic text-lg">{b?.root_ar ?? b?.lemma_ar}</span>
                  <ValidationBadge level={r.validation_level as ValidationLevel} /><StatusBadge status={r.status as ContentStatus} />
                  <span className="text-muted">{r.description}</span>
                  <span className="ml-auto flex gap-2">
                    <form action={setRelationStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value="/admin/lexique" /><input type="hidden" name="status" value={r.status === "publie" ? "brouillon" : "publie"} /><button className="btn !py-1 text-xs">{r.status === "publie" ? "Dépublier" : "Publier"}</button></form>
                    <form action={deleteRelation}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value="/admin/lexique" /><button className="btn btn-danger !py-1 text-xs">Supprimer</button></form>
                  </span>
                </li>
              );
            })}
            {!relations?.length && <li className="text-muted">Aucune relation.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
}
