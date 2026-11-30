import { editorDb } from "@/lib/admin";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { STATUS_LABELS, VALIDATION_LABELS, VERIFICATION_LABELS } from "@/lib/labels";
import { deleteCategory, saveCategory } from "./actions";

export default async function AdminSettings({ searchParams }: PageProps<"/admin/parametres">) {
  const { db } = await editorDb();
  const { data: cats } = await db.from("discovery_categories").select("*").order("sort");
  return (
    <>
      <AdminTitle title="Paramètres" />
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Catégories de correspondances" help="Extensibles : ajoutez, renommez ou réordonnez librement.">
          <ul className="grid gap-2">
            {(cats ?? []).map((c) => (
              <li key={c.id} className="rounded-xl border border-line p-2">
                <form action={saveCategory} className="grid items-end gap-2 md:grid-cols-[70px_1fr_1fr_2fr_auto]">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="sort" type="number" defaultValue={c.sort} className="input !py-1" aria-label="Ordre" />
                  <input name="name" defaultValue={c.name} className="input !py-1" aria-label="Nom" />
                  <input name="slug" defaultValue={c.slug} className="input !py-1" aria-label="Identifiant" />
                  <input name="description" defaultValue={c.description ?? ""} className="input !py-1" aria-label="Description" />
                  <button className="btn !py-1 text-xs">OK</button>
                </form>
                <form action={deleteCategory} className="text-right"><input type="hidden" name="id" value={c.id} /><button className="text-xs text-muted hover:text-danger">Supprimer</button></form>
              </li>
            ))}
          </ul>
          <form action={saveCategory} className="mt-3 grid items-end gap-2 md:grid-cols-[1fr_2fr_auto]">
            <Field label="Nouvelle catégorie" name="name" required /><Field label="Description" name="description" /><button className="btn btn-primary">Ajouter</button>
          </form>
        </Panel>
        <Panel title="Référentiels (fixés par le schéma)">
          <div className="grid gap-4 text-sm md:grid-cols-3">
            <div><h3 className="label">Statuts de publication</h3><ul>{Object.values(STATUS_LABELS).map((s) => <li key={s}>{s}</li>)}</ul></div>
            <div><h3 className="label">Niveaux de validation</h3><ol>{Object.values(VALIDATION_LABELS).map((s) => <li key={s.rank}>{s.rank}. {s.label}</li>)}</ol></div>
            <div><h3 className="label">Vérification des narrations</h3><ul>{Object.values(VERIFICATION_LABELS).map((s) => <li key={s}>{s}</li>)}</ul></div>
          </div>
        </Panel>
      </div>
    </>
  );
}
