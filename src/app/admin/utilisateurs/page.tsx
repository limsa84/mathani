import { requireAdmin } from "@/lib/auth";
import { sessionDb } from "@/lib/supabase/server";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { setRole } from "./actions";

export default async function AdminUsers({ searchParams }: PageProps<"/admin/utilisateurs">) {
  await requireAdmin();
  const db = await sessionDb();
  const { data } = await db.from("profiles").select("id,display_name,role,created_at").order("created_at", { ascending: false });
  return (
    <>
      <AdminTitle title="Utilisateurs" />
      <Flash sp={await searchParams} />
      <p className="mb-4 text-sm text-muted">Seules les informations nécessaires sont affichées (nom affiché, rôle, date d’inscription). Les favoris et notes des utilisateurs ne sont accessibles à personne d’autre qu’eux.</p>
      <table className="card w-full text-sm">
        <thead><tr className="text-left text-muted"><th className="p-3">Nom affiché</th><th className="p-3">Inscription</th><th className="p-3">Rôle</th></tr></thead>
        <tbody>
          {(data ?? []).map((p) => (
            <tr key={p.id} className="border-t border-line">
              <td className="p-3">{p.display_name ?? "—"}</td>
              <td className="p-3 text-muted">{new Date(p.created_at).toLocaleDateString("fr-FR")}</td>
              <td className="p-3">
                <form action={setRole} className="flex gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <select name="role" defaultValue={p.role} className="select !w-40 !py-1" aria-label="Rôle"><option value="user">Lecteur</option><option value="editor">Éditeur</option><option value="admin">Administrateur</option></select>
                  <button className="btn !py-1 text-xs">OK</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
