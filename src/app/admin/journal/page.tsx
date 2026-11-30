import { editorDb } from "@/lib/admin";
import { AdminTitle, Flash, Panel } from "@/components/admin/ui";
import { restoreRevision } from "./actions";

export default async function AdminJournal({ searchParams }: PageProps<"/admin/journal">) {
  const { db } = await editorDb();
  const [{ data: logs }, { data: revs }] = await Promise.all([
    db.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(150),
    db.from("revision_history").select("id,table_name,record_id,operation,created_at,snapshot").order("created_at", { ascending: false }).limit(60),
  ]);
  const { data: actors } = await db.from("profiles").select("id,display_name");
  const name = new Map((actors ?? []).map((a) => [a.id, a.display_name]));
  return (
    <>
      <AdminTitle title="Journal et historique" />
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Historique des révisions" help="État de chaque contenu avant modification ou suppression. Restaurer remplace la version actuelle par cet instantané (l’opération est elle-même journalisée).">
          <ul className="grid gap-2 text-sm">
            {(revs ?? []).map((r) => {
              const s = r.snapshot as Record<string, unknown>;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-2 border-b border-line py-2">
                  <span className="text-muted">{new Date(r.created_at).toLocaleString("fr-FR")}</span>
                  <span className="chip">{r.operation === "delete" ? "supprimé" : "modifié"}</span>
                  <span>{r.table_name} #{r.record_id}</span>
                  <span className="truncate text-muted">{String(s.title ?? s.question ?? s.text_ar ?? "").slice(0, 80)}</span>
                  <form action={restoreRevision} className="ml-auto"><input type="hidden" name="id" value={r.id} /><button className="btn !py-1 text-xs">Restaurer cette version</button></form>
                </li>
              );
            })}
            {!revs?.length && <li className="text-muted">Aucune révision.</li>}
          </ul>
        </Panel>
        <Panel title="Journal des opérations">
          <table className="w-full text-sm"><tbody>
            {(logs ?? []).map((l) => (
              <tr key={l.id} className="border-t border-line"><td className="py-1 text-muted">{new Date(l.created_at).toLocaleString("fr-FR")}</td><td>{name.get(l.actor_id) ?? (l.actor_id ? "utilisateur" : "système")}</td><td>{l.action}</td><td>{l.table_name}</td><td>#{l.record_id}</td></tr>
            ))}
          </tbody></table>
        </Panel>
      </div>
    </>
  );
}
