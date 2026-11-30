import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Field, Flash, Panel, StatusSelect, ValidationSelect } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import type { ContentStatus, ValidationLevel } from "@/lib/labels";
import { deleteContextualAnalysis, saveContextualAnalysis } from "../../lexique/actions";

export default async function AdminOccurrence({ params, searchParams }: PageProps<"/admin/occurrences/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const { data: o } = await db.from("occurrences").select("id,text,position,verse:verses(id,surah_id,ayah,text_uthmani)").eq("id", id).maybeSingle();
  if (!o) notFound();
  const v = o.verse as unknown as { id: number; surah_id: number; ayah: number; text_uthmani: string };
  const { data: analyses } = await db.from("contextual_analyses").select("*").eq("occurrence_id", id).order("id");
  return (
    <>
      <AdminTitle title={<>Occurrence <span className="arabic text-3xl">{o.text}</span> — {v.surah_id}:{v.ayah}, mot {o.position}</>} back={{ href: "/admin/lexique", label: "Lexique" }}>
        <Link className="btn" href={`/occurrence/${id}`} target="_blank">Page publique</Link>
        <Link className="btn" href={`/admin/narrations`}>Associer une narration</Link>
      </AdminTitle>
      <Flash sp={await searchParams} />
      <p className="quran card mb-6 p-4 !text-2xl">{v.text_uthmani}</p>
      <p className="mb-4 text-sm text-muted">Le texte de référence n’est pas modifiable ici. Les analyses ci-dessous constituent la couche éditoriale de l’occurrence.</p>
      <div className="grid gap-6">
        {[...(analyses ?? []), null].map((a, i) => (
          <Panel key={a?.id ?? "new"} title={a ? `Analyse n° ${a.id}` : "Nouvelle analyse contextuelle"}>
            <form action={saveContextualAnalysis} className="grid gap-3">
              <input type="hidden" name="occurrence_id" value={id} />
              {a && <input type="hidden" name="id" value={a.id} />}
              <Field label="Sens contextualisé" name="contextual_meaning" defaultValue={a?.contextual_meaning} textarea rows={3} />
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Fonction dans le discours" name="discourse_function" defaultValue={a?.discourse_function} />
                <Field label="Construction grammaticale" name="grammatical_note" defaultValue={a?.grammatical_note} />
              </div>
              <Field label="Notes de recherche" name="research_notes" defaultValue={a?.research_notes} textarea rows={2} />
              <div className="grid gap-3 md:grid-cols-2">
                <ValidationSelect value={(a?.validation_level as ValidationLevel) ?? "observation"} />
                <StatusSelect value={(a?.status as ContentStatus) ?? "brouillon"} />
              </div>
              <div><button className="btn btn-primary">Enregistrer</button></div>
            </form>
            {a && <form action={deleteContextualAnalysis} className="mt-2"><input type="hidden" name="id" value={a.id} /><input type="hidden" name="occurrence_id" value={id} /><ConfirmButton warning="Confirmer" /></form>}
            {i === -1 && null}
          </Panel>
        ))}
      </div>
    </>
  );
}
