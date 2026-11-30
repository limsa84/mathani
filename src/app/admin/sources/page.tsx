import { editorDb } from "@/lib/admin";
import { AdminTitle, Field, Flash, Panel, StatusSelect } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { StatusBadge } from "@/components/ui/bits";
import type { ContentStatus } from "@/lib/labels";
import { deleteSource, saveNarrator, saveSource } from "./actions";

export default async function AdminSources({ searchParams }: PageProps<"/admin/sources">) {
  const { db } = await editorDb();
  const [{ data: sources }, { data: narrators }] = await Promise.all([
    db.from("sources").select("*").order("title"),
    db.from("narrators").select("*").order("name_ar").limit(1000),
  ]);
  return (
    <>
      <AdminTitle title="Sources bibliographiques et narrateurs" />
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Ajouter un ouvrage" help="Ouvrages de hadith, de tafsir, dictionnaires, études. Un ouvrage doit être « publié » pour apparaître dans la bibliothèque publique.">
          <form action={saveSource} className="grid gap-3 md:grid-cols-2">
            <Field label="Titre" name="title" required /><Field label="Titre arabe" name="title_ar" dir="rtl" />
            <Field label="Auteur" name="author" /><Field label="Auteur (arabe)" name="author_ar" dir="rtl" />
            <Field label="Éditeur" name="editor" /><Field label="Édition" name="edition" />
            <Field label="Année" name="year" /><Field label="URL" name="url" type="url" />
            <div className="md:col-span-2"><Field label="Description" name="description" textarea rows={2} /></div>
            <StatusSelect value="publie" />
            <div className="self-end"><button className="btn btn-primary">Ajouter</button></div>
          </form>
        </Panel>
        <Panel title={`Ouvrages (${sources?.length ?? 0})`}>
          <ul className="grid gap-3">
            {(sources ?? []).map((s) => (
              <li key={s.id}>
                <details className="rounded-xl border border-line p-3">
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2"><b>{s.title}</b><span className="text-sm text-muted">{s.author}</span><StatusBadge status={s.status as ContentStatus} /></summary>
                  <form action={saveSource} className="mt-3 grid gap-3 md:grid-cols-2">
                    <input type="hidden" name="id" value={s.id} />
                    <Field label="Titre" name="title" defaultValue={s.title} required /><Field label="Titre arabe" name="title_ar" defaultValue={s.title_ar} dir="rtl" />
                    <Field label="Auteur" name="author" defaultValue={s.author} /><Field label="Auteur (arabe)" name="author_ar" defaultValue={s.author_ar} dir="rtl" />
                    <Field label="Éditeur" name="editor" defaultValue={s.editor} /><Field label="Édition" name="edition" defaultValue={s.edition} />
                    <Field label="Année" name="year" defaultValue={s.year} /><Field label="URL" name="url" defaultValue={s.url} />
                    <div className="md:col-span-2"><Field label="Description" name="description" defaultValue={s.description} textarea rows={2} /></div>
                    <StatusSelect value={s.status as ContentStatus} />
                    <div className="self-end"><button className="btn btn-primary">Enregistrer</button></div>
                  </form>
                  <form action={deleteSource} className="mt-2"><input type="hidden" name="id" value={s.id} /><ConfirmButton warning="Confirmer la suppression" /></form>
                </details>
              </li>
            ))}
          </ul>
        </Panel>
        <section id="narrateurs"><Panel title={`Narrateurs (${narrators?.length ?? 0})`}>
          <form action={saveNarrator} className="grid items-end gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
            <Field label="Nom (arabe)" name="name_ar" dir="rtl" required /><Field label="Translittération" name="name_fr" /><Field label="Notes" name="notes" />
            <button className="btn btn-primary">Ajouter</button>
          </form>
          <ul className="mt-3 grid gap-1 text-sm md:grid-cols-2">
            {(narrators ?? []).map((r) => <li key={r.id} className="border-b border-line py-1"><span className="arabic text-lg">{r.name_ar}</span> {r.name_fr && <span className="text-muted">— {r.name_fr}</span>}</li>)}
          </ul>
        </Panel></section>
      </div>
    </>
  );
}
