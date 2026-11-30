import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { getPath, type PathStep } from "@/lib/data/content";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { PathFields } from "@/components/admin/PathForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePath, deleteStep, moveStep, savePath, saveStep } from "../actions";

function StepFields({ s, discoveries, narrations }: { s?: PathStep; discoveries: { id: number; title: string }[]; narrations: { id: number; title: string | null }[] }) {
  return (
    <div className="grid gap-3">
      <Field label="Titre de l’étape" name="title" defaultValue={s?.title} required />
      <Field label="Texte" name="body" defaultValue={s?.body} textarea rows={4} />
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Verset" name="verse_ref" defaultValue={s?.verse ? `${s.verse.surah_id}:${s.verse.ayah}` : ""} placeholder="2:255" />
        <Field label="Racine" name="root_ref" defaultValue={s?.root ? String(s.root.id) : ""} placeholder="رحم ou n°" dir="auto" />
        <Field label="Mot (lemme)" name="word_ref" defaultValue={s?.word ? String(s.word.id) : ""} placeholder="رحمة ou n°" dir="auto" />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div><label className="label">Correspondance</label><select name="discovery_id" defaultValue={s?.discovery?.id ?? ""} className="select"><option value="">—</option>{discoveries.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></div>
        <div><label className="label">Narration</label><select name="narration_id" defaultValue={s?.narration?.id ?? ""} className="select"><option value="">—</option>{narrations.map((n) => <option key={n.id} value={n.id}>n° {n.id} {n.title ?? ""}</option>)}</select></div>
        <div><label className="label">Visualisation</label><select name="visualization" defaultValue={s?.visualization ?? ""} className="select"><option value="">Aucune</option><option value="distribution">Carte des occurrences (racine)</option></select></div>
      </div>
    </div>
  );
}

export default async function EditPath({ params, searchParams }: PageProps<"/admin/parcours/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const data = await getPath("", db, id);
  if (!data) notFound();
  const [{ data: discoveries }, { data: narrations }] = await Promise.all([
    db.from("discoveries").select("id,title").order("title"), db.from("narrations").select("id,title").order("id", { ascending: false }).limit(300),
  ]);
  const D = discoveries ?? [], N = narrations ?? [];
  return (
    <>
      <AdminTitle title={data.path.title} back={{ href: "/admin/parcours", label: "Parcours" }}>
        {data.path.status === "publie" && <Link className="btn" href={`/parcours/${data.path.slug}`} target="_blank">Voir en ligne</Link>}
      </AdminTitle>
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Parcours"><form action={savePath} className="grid gap-3"><PathFields p={data.path} /><div><button className="btn btn-primary">Enregistrer</button></div></form></Panel>
        <section id="etapes" className="scroll-mt-24 grid gap-4">
          {data.steps.map((s, i) => (
            <Panel key={s.id} title={`Étape ${i + 1}`}>
              <form action={saveStep} className="grid gap-3"><input type="hidden" name="path_id" value={id} /><input type="hidden" name="id" value={s.id} /><StepFields s={s} discoveries={D} narrations={N} /><div><button className="btn btn-primary">Enregistrer l’étape</button></div></form>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["up", "down"] as const).map((dir) => <form key={dir} action={moveStep}><input type="hidden" name="path_id" value={id} /><input type="hidden" name="id" value={s.id} /><input type="hidden" name="dir" value={dir} /><button className="btn !py-1 text-xs">{dir === "up" ? "↑ Monter" : "↓ Descendre"}</button></form>)}
                <form action={deleteStep}><input type="hidden" name="path_id" value={id} /><input type="hidden" name="id" value={s.id} /><button className="btn btn-danger !py-1 text-xs">Supprimer l’étape</button></form>
              </div>
            </Panel>
          ))}
          <Panel title="Ajouter une étape">
            <form action={saveStep} className="grid gap-3"><input type="hidden" name="path_id" value={id} /><StepFields discoveries={D} narrations={N} /><div><button className="btn btn-primary">Ajouter</button></div></form>
          </Panel>
        </section>
        <Panel title="Zone sensible"><form action={deletePath}><input type="hidden" name="id" value={id} /><ConfirmButton warning="Supprimer ce parcours et ses étapes" /></form></Panel>
      </div>
    </>
  );
}
