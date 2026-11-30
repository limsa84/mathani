import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { POS_LABELS } from "@/lib/labels";
import { annotateRoot } from "../../actions";

export default async function AdminRoot({ params, searchParams }: PageProps<"/admin/lexique/racine/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const { data: root } = await db.from("roots").select("*").eq("id", id).maybeSingle();
  if (!root) notFound();
  const { data: words } = await db.from("words").select("id,lemma_ar,pos,occurrence_count,definition_fr").eq("root_id", id).order("occurrence_count", { ascending: false });
  return (
    <>
      <AdminTitle title={<span className="arabic text-4xl">{root.root_ar}</span>} back={{ href: "/admin/lexique", label: "Lexique" }}>
        <Link className="btn" href={`/racine/${id}`} target="_blank">Page publique</Link>
      </AdminTitle>
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Annotation éditoriale" help="Les données morphologiques importées (racine, lemmes, comptages) ne sont pas modifiables ; seules les annotations éditoriales le sont.">
          <form action={annotateRoot} className="grid gap-3">
            <input type="hidden" name="id" value={id} />
            <Field label="Signification(s) — présentation" name="meaning_fr" defaultValue={root.meaning_fr} textarea rows={3} help="Indiquer la source lexicographique dans les notes." />
            <Field label="Notes de recherche / sources" name="notes" defaultValue={root.notes} textarea rows={3} />
            <div><button className="btn btn-primary">Enregistrer</button></div>
          </form>
        </Panel>
        <Panel title={`Dérivations : ${words?.length ?? 0} lemme(s) · ${root.occurrence_count} occurrences`}>
          <ul className="grid gap-1 md:grid-cols-2">{(words ?? []).map((w) => <li key={w.id}><Link href={`/admin/lexique/mot/${w.id}`} className="hover:text-copper"><span className="arabic text-xl">{w.lemma_ar}</span> <span className="text-xs text-muted">{POS_LABELS[w.pos ?? ""] ?? w.pos} · {w.occurrence_count} {w.definition_fr ? "· définie" : ""}</span></Link></li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
