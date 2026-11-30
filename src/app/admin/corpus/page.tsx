import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Panel } from "@/components/admin/ui";

export default async function AdminCorpus() {
  const { db } = await editorDb();
  const [{ data: sources }, { data: versions }, { data: migrations }] = await Promise.all([
    db.from("data_sources").select("*").order("id"),
    db.from("quran_text_versions").select("*"),
    db.rpc("corpus_stats"),
  ]);
  const s = migrations?.[0];
  return (
    <>
      <AdminTitle title="Corpus de référence" />
      <div className="grid gap-6">
        <Panel title="Protection du texte" help="Le texte coranique et ses occurrences ne sont modifiables par aucune interface : aucune politique d’écriture n’existe et un déclencheur en base refuse toute modification. Les mises à jour passent par le script d’import versionné (voir README).">
          <ul className="text-sm text-muted">
            <li>Versets : {s?.verses ?? "—"} · Occurrences : {s?.occurrences ?? "—"} · Segments morphologiques : {s?.morph ?? "—"}</li>
            {(versions ?? []).map((v) => <li key={v.id}>Version du texte : <b className="text-ink">{v.code}</b> {v.is_reference && "(référence)"} — {v.description}</li>)}
          </ul>
          <p className="mt-3 text-sm"><Link className="underline" href="/explorer">Consulter le corpus</Link> · <Link className="underline" href="/admin/lexique">Annoter mots et racines</Link></p>
        </Panel>
        <Panel title="Provenance et licences">
          <ul className="grid gap-3">
            {(sources ?? []).map((d) => (
              <li key={d.id} className="rounded-xl border border-line p-4 text-sm">
                <p className="font-semibold"><a className="underline" href={d.url} target="_blank" rel="noopener">{d.name}</a> <span className="text-muted">v{d.version}</span></p>
                <p className="text-muted">{d.author} · importé le {d.imported_at ? new Date(d.imported_at).toLocaleString("fr-FR") : "—"}</p>
                <p className="mt-1"><b>Licence :</b> {d.license}</p>
                <p><b>Conditions :</b> {d.reuse_terms}</p>
                {d.restrictions && <p><b>Restrictions :</b> {d.restrictions}</p>}
                {d.notes && <p className="text-muted">{d.notes}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
