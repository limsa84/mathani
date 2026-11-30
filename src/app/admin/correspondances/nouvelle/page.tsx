import { editorDb } from "@/lib/admin";
import { getCategories } from "@/lib/data/content";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { DiscoveryFields } from "@/components/admin/DiscoveryFields";
import { createDiscovery } from "../actions";

export default async function NewDiscovery({ searchParams }: PageProps<"/admin/correspondances/nouvelle">) {
  const { db } = await editorDb();
  const cats = await getCategories(db);
  return (
    <>
      <AdminTitle title="Nouvelle correspondance" back={{ href: "/admin/correspondances", label: "Correspondances" }} />
      <Flash sp={await searchParams} />
      <form action={createDiscovery} className="card grid gap-4 p-5">
        <DiscoveryFields categories={cats} withStatus={false} />
        <p className="help">La correspondance est créée en brouillon. Vous ajouterez ensuite versets, mots, racines, occurrences, narrations et sources.</p>
        <div><button className="btn btn-primary">Créer</button></div>
      </form>
    </>
  );
}
