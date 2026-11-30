import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { Stat } from "@/components/ui/bits";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { STATUS_LABELS, type ContentStatus } from "@/lib/labels";

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const { db } = await editorDb();
  const sp = await searchParams;
  const { data: stats } = await db.rpc("corpus_stats");
  const s = stats?.[0];
  const statusCount = async (table: string) => {
    const { data } = await db.from(table).select("status");
    const out: Record<string, number> = {};
    for (const r of (data ?? []) as { status: ContentStatus }[]) out[r.status] = (out[r.status] ?? 0) + 1;
    return out;
  };
  const [disc, narr, paths, recent] = await Promise.all([
    statusCount("discoveries"), statusCount("narrations"), statusCount("learning_paths"),
    db.from("audit_logs").select("id,action,table_name,record_id,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const table = (label: string, href: string, o: Record<string, number>) => (
    <tr className="border-t border-line">
      <td className="p-2 font-semibold"><Link href={href} className="hover:text-copper">{label}</Link></td>
      <td className="p-2">{sum(o)}</td>
      {(["brouillon", "a_verifier", "valide", "publie", "archive"] as ContentStatus[]).map((k) => <td key={k} className="p-2">{o[k] ?? 0}</td>)}
    </tr>
  );
  return (
    <>
      <AdminTitle title="Tableau de bord"><Link href="/admin/correspondances/nouvelle" className="btn btn-primary">Nouvelle correspondance</Link></AdminTitle>
      {sp.refus && <p className="mb-4 text-sm text-danger">Cette rubrique est réservée aux administrateurs.</p>}
      <Flash sp={sp} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Stat value={s?.surahs ?? "—"} label="sourates" />
        <Stat value={s ? Number(s.verses).toLocaleString("fr-FR") : "—"} label="versets importés" />
        <Stat value={s ? Number(s.occurrences).toLocaleString("fr-FR") : "—"} label="occurrences (mots)" />
        <Stat value={s ? Number(s.words).toLocaleString("fr-FR") : "—"} label="lemmes" />
        <Stat value={s ? Number(s.roots).toLocaleString("fr-FR") : "—"} label="racines" />
        <Stat value={s ? Number(s.morph).toLocaleString("fr-FR") : "—"} label="segments morphologiques" />
      </div>
      <div className="card mt-6 overflow-x-auto p-4">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted"><th className="p-2">Contenus</th><th className="p-2">Total</th>{(["brouillon", "a_verifier", "valide", "publie", "archive"] as ContentStatus[]).map((k) => <th key={k} className="p-2">{STATUS_LABELS[k]}</th>)}</tr></thead>
          <tbody>
            {table("Correspondances", "/admin/correspondances", disc)}
            {table("Narrations", "/admin/narrations", narr)}
            {table("Parcours", "/admin/parcours", paths)}
          </tbody>
        </table>
      </div>
      <div className="card mt-6 p-4">
        <h2 className="display text-lg font-semibold">Dernières opérations</h2>
        <ul className="mt-2 text-sm">{(recent.data ?? []).map((r) => <li key={r.id} className="border-t border-line py-1.5 text-muted">{new Date(r.created_at).toLocaleString("fr-FR")} — {r.action} · {r.table_name} #{r.record_id}</li>)}</ul>
        <Link href="/admin/journal" className="mt-2 inline-block text-sm text-copper">Journal complet →</Link>
      </div>
    </>
  );
}
