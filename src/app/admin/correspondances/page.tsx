import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { StatusBadge, ValidationBadge } from "@/components/ui/bits";
import { STATUSES, STATUS_LABELS, type ContentStatus, type ValidationLevel } from "@/lib/labels";

export default async function AdminDiscoveries({ searchParams }: PageProps<"/admin/correspondances">) {
  const { db } = await editorDb();
  const sp = await searchParams;
  const status = typeof sp.statut === "string" ? sp.statut : null;
  let q = db.from("discoveries").select("id,slug,title,question,status,validation_level,featured,updated_at,category:discovery_categories(name)").order("updated_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <AdminTitle title="Correspondances"><Link className="btn btn-primary" href="/admin/correspondances/nouvelle">Nouvelle correspondance</Link></AdminTitle>
      <Flash sp={sp} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/correspondances" className={`chip ${!status ? "!text-ink !border-gold" : ""}`}>Toutes</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/correspondances?statut=${s}`} className={`chip ${status === s ? "!text-ink !border-gold" : ""}`}>{STATUS_LABELS[s]}</Link>)}
      </div>
      <ul className="grid gap-2">
        {(data ?? []).map((d) => (
          <li key={d.id} className="card flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/admin/correspondances/${d.id}`} className="font-semibold hover:text-copper">{d.title}</Link>
              <p className="truncate text-sm text-muted">{d.question}</p>
            </div>
            {(d.category as unknown as { name: string } | null)?.name && <span className="chip">{(d.category as unknown as { name: string }).name}</span>}
            <ValidationBadge level={d.validation_level as ValidationLevel} />
            <StatusBadge status={d.status as ContentStatus} />
            {d.featured && <span className="chip !text-gold">à la une</span>}
            <span className="text-xs text-muted">{new Date(d.updated_at).toLocaleDateString("fr-FR")}</span>
          </li>
        ))}
        {!data?.length && <li className="text-sm text-muted">Aucune correspondance.</li>}
      </ul>
    </>
  );
}
