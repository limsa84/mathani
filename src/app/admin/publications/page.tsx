import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/bits";
import type { ContentStatus } from "@/lib/labels";
import { setFeatured } from "./actions";

export default async function AdminPublications({ searchParams }: PageProps<"/admin/publications">) {
  const { db } = await editorDb();
  const { data } = await db.from("discoveries").select("id,title,status,featured,featured_rank").order("featured", { ascending: false }).order("featured_rank", { ascending: true, nullsFirst: false }).order("updated_at", { ascending: false });
  return (
    <>
      <AdminTitle title="Publications et mise en avant" />
      <Flash sp={await searchParams} />
      <p className="mb-4 text-sm text-muted">Les correspondances « à la une » (publiées) apparaissent sur l’accueil, dans l’ordre du rang (1 = première). Sans mise en avant, l’accueil montre les plus récentes.</p>
      <ul className="grid gap-2">
        {(data ?? []).map((d) => (
          <li key={d.id} className="card p-3">
            <form action={setFeatured} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={d.id} />
              <Link href={`/admin/correspondances/${d.id}`} className="min-w-0 flex-1 font-semibold hover:text-copper">{d.title}</Link>
              <StatusBadge status={d.status as ContentStatus} />
              <label className="chip !text-ink"><input type="checkbox" name="featured" defaultChecked={d.featured} /> À la une</label>
              <input name="featured_rank" type="number" min={1} defaultValue={d.featured_rank ?? ""} className="input !w-20 !py-1" aria-label="Rang" />
              <button className="btn !py-1 text-sm">OK</button>
            </form>
            {d.featured && d.status !== "publie" && <p className="mt-1 text-xs text-copper">Non publiée : n’apparaîtra pas sur l’accueil tant qu’elle n’est pas publiée.</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
