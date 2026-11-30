import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { POS_LABELS } from "@/lib/labels";
import { annotateWord } from "../../actions";

export default async function AdminWord({ params, searchParams }: PageProps<"/admin/lexique/mot/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const { data: w } = await db.from("words").select("*, root:roots(id,root_ar)").eq("id", id).maybeSingle();
  if (!w) notFound();
  const { data: occ } = await db.from("occurrences").select("id,text,position,verse:verses(surah_id,ayah)").eq("word_id", id).order("id").limit(200);
  const root = w.root as { id: number; root_ar: string } | null;
  return (
    <>
      <AdminTitle title={<span className="arabic text-4xl">{w.lemma_ar}</span>} back={{ href: "/admin/lexique", label: "Lexique" }}>
        <Link className="btn" href={`/mot/${id}`} target="_blank">Page publique</Link>
      </AdminTitle>
      <Flash sp={await searchParams} />
      <p className="mb-4 text-sm text-muted">{POS_LABELS[w.pos ?? ""] ?? w.pos} · {w.occurrence_count} occurrences {root && <>· racine <Link className="arabic text-lg text-copper" href={`/admin/lexique/racine/${root.id}`}>{root.root_ar}</Link></>}</p>
      <div className="grid gap-6">
        <Panel title="Définition éditoriale">
          <form action={annotateWord} className="grid gap-3">
            <input type="hidden" name="id" value={id} />
            <Field label="Définition / sens" name="definition_fr" defaultValue={w.definition_fr} textarea rows={3} />
            <Field label="Notes et sources" name="notes" defaultValue={w.notes} textarea rows={3} />
            <div><button className="btn btn-primary">Enregistrer</button></div>
          </form>
        </Panel>
        <Panel title="Occurrences (analyse contextuelle individuelle)">
          <ul className="flex flex-wrap gap-2">{(occ ?? []).map((o) => { const v = o.verse as unknown as { surah_id: number; ayah: number }; return <li key={o.id}><Link className="chip hover:!text-ink" href={`/admin/occurrences/${o.id}`}>{v.surah_id}:{v.ayah}:{o.position} <span className="arabic text-base">{o.text}</span></Link></li>; })}</ul>
        </Panel>
      </div>
    </>
  );
}
