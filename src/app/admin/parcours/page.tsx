import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Flash, Panel } from "@/components/admin/ui";
import { PathFields } from "@/components/admin/PathForm";
import { StatusBadge } from "@/components/ui/bits";
import type { ContentStatus } from "@/lib/labels";
import { savePath } from "./actions";

export default async function AdminPaths({ searchParams }: PageProps<"/admin/parcours">) {
  const { db } = await editorDb();
  const { data } = await db.from("learning_paths").select("id,title,slug,status,featured").order("updated_at", { ascending: false });
  return (
    <>
      <AdminTitle title="Parcours" />
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <ul className="grid gap-2">
          {(data ?? []).map((p) => (
            <li key={p.id} className="card flex items-center gap-3 p-4">
              <Link href={`/admin/parcours/${p.id}`} className="flex-1 font-semibold hover:text-copper">{p.title}</Link>
              {p.featured && <span className="chip !text-gold">mis en avant</span>}
              <StatusBadge status={p.status as ContentStatus} />
            </li>
          ))}
          {!data?.length && <li className="text-sm text-muted">Aucun parcours.</li>}
        </ul>
        <Panel title="Nouveau parcours">
          <form action={savePath} className="grid gap-3"><PathFields /><div><button className="btn btn-primary">Créer</button></div></form>
        </Panel>
      </div>
    </>
  );
}
