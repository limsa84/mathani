import Link from "next/link";
import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { getImams, getNarration } from "@/lib/data/content";
import { AdminTitle, Field, Flash, Panel } from "@/components/admin/ui";
import { NarrationFields } from "@/components/admin/NarrationFields";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { StatusBadge } from "@/components/ui/bits";
import { LAYERS, LAYER_LABELS } from "@/lib/labels";
import { addChainLink, addVariant, addVerseLink, deleteChainLink, deleteNarration, deleteVariant, deleteVerseLink, updateNarration } from "../actions";

export default async function EditNarration({ params, searchParams }: PageProps<"/admin/narrations/[id]">) {
  const { db } = await editorDb();
  const id = Number((await params).id);
  const n = await getNarration(id, db);
  if (!n) notFound();
  const [imams, { data: sources }, { data: narrators }, { data: chainRows }] = await Promise.all([
    getImams(db), db.from("sources").select("id,title,author").order("title"), db.from("narrators").select("id,name_ar,name_fr").order("name_ar").limit(1000),
    db.from("chains_of_transmission").select("id,position,link_note,narrator:narrators(name_ar)").eq("narration_id", id).order("position"),
  ]);
  return (
    <>
      <AdminTitle title={`Narration n° ${id}`} back={{ href: "/admin/narrations", label: "Narrations" }}>
        <StatusBadge status={n.status} />
        <Link className="btn" href={`/admin/narrations/${id}/apercu`} target="_blank">Prévisualiser</Link>
      </AdminTitle>
      <Flash sp={await searchParams} />
      <div className="grid gap-6">
        <Panel title="Narration">
          <form action={updateNarration} className="grid gap-4">
            <input type="hidden" name="id" value={id} />
            <NarrationFields n={{ ...n, source_id: n.source?.id ?? null }} imams={imams} sources={sources ?? []} />
            <div><button className="btn btn-primary">Enregistrer</button></div>
          </form>
        </Panel>

        <section id="versets" className="scroll-mt-24">
          <Panel title="Versets et mots concernés" help="Une narration peut porter sur plusieurs versets et plusieurs mots.">
            <ul className="grid gap-1 text-sm">
              {n.verseLinks.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2 border-b border-line py-1">
                  <span>{l.verse.surah_id}:{l.verse.ayah}{l.occurrence && <> · mot <span className="arabic">{l.occurrence.text}</span></>}{l.word && <> · lemme <span className="arabic">{l.word.lemma_ar}</span></>}{l.layer && ` · ${LAYER_LABELS[l.layer].fr}`}{l.note && <span className="text-muted"> · {l.note}</span>}</span>
                  <form action={deleteVerseLink}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="narration_id" value={id} /><button className="text-xs text-muted hover:text-danger">Retirer</button></form>
                </li>
              ))}
            </ul>
            <form action={addVerseLink} className="mt-3 grid items-end gap-2 rounded-xl bg-surface-2 p-3 md:grid-cols-[110px_110px_120px_150px_1fr_auto]">
              <input type="hidden" name="narration_id" value={id} />
              <Field label="Verset" name="verse_ref" required placeholder="2:255" />
              <Field label="Rang du mot" name="occurrence_ref" placeholder="3" />
              <Field label="Lemme" name="word_ref" placeholder="رحمة" dir="rtl" />
              <div><label className="label" htmlFor="layer">Dimension</label><select id="layer" name="layer" className="select"><option value="">—</option>{LAYERS.map((l) => <option key={l} value={l}>{LAYER_LABELS[l].fr}</option>)}</select></div>
              <Field label="Note" name="note" />
              <button className="btn btn-primary">Associer</button>
            </form>
          </Panel>
        </section>

        <section id="chaine" className="scroll-mt-24">
          <Panel title="Chaîne de transmission (maillon par maillon)">
            <ol className="grid gap-1 text-sm">
              {(chainRows ?? []).map((c) => (
                <li key={c.id} className="flex items-center justify-between border-b border-line py-1">
                  <span>{c.position}. <span className="arabic text-lg">{(c.narrator as unknown as { name_ar: string }).name_ar}</span> {c.link_note && <span className="text-muted">— {c.link_note}</span>}</span>
                  <form action={deleteChainLink}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="narration_id" value={id} /><button className="text-xs text-muted hover:text-danger">Retirer</button></form>
                </li>
              ))}
            </ol>
            <form action={addChainLink} className="mt-3 grid items-end gap-2 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
              <input type="hidden" name="narration_id" value={id} />
              <div><label className="label" htmlFor="narrator_id">Narrateur existant</label><select id="narrator_id" name="narrator_id" className="select"><option value="">—</option>{(narrators ?? []).map((r) => <option key={r.id} value={r.id}>{r.name_ar}{r.name_fr ? ` (${r.name_fr})` : ""}</option>)}</select></div>
              <Field label="ou nouveau (arabe)" name="new_narrator_ar" dir="rtl" />
              <Field label="nouveau (translittération)" name="new_narrator_fr" />
              <Field label="Note sur le maillon" name="link_note" />
              <button className="btn">Ajouter</button>
            </form>
          </Panel>
        </section>

        <section id="variantes" className="scroll-mt-24">
          <Panel title="Variantes du texte">
            <ul className="grid gap-2">
              {n.variants.map((v) => (
                <li key={v.id} className="rounded-xl border border-line p-3">
                  <p className="arabic text-lg">{v.text_ar}</p>
                  <p className="text-xs text-muted">{[v.source?.title, v.volume && `vol. ${v.volume}`, v.page && `p. ${v.page}`].filter(Boolean).join(", ")}</p>
                  <form action={deleteVariant} className="text-right"><input type="hidden" name="id" value={v.id} /><input type="hidden" name="narration_id" value={id} /><button className="text-xs text-muted hover:text-danger">Supprimer</button></form>
                </li>
              ))}
            </ul>
            <form action={addVariant} className="mt-3 grid gap-2">
              <input type="hidden" name="narration_id" value={id} />
              <Field label="Texte arabe de la variante" name="text_ar" textarea dir="rtl" rows={3} required />
              <Field label="Traduction" name="text_fr" textarea rows={2} />
              <div className="grid gap-2 md:grid-cols-4">
                <select name="source_id" className="select" aria-label="Source"><option value="">Source…</option>{(sources ?? []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
                <input name="volume" className="input" placeholder="Volume" aria-label="Volume" />
                <input name="page" className="input" placeholder="Page" aria-label="Page" />
                <input name="notes" className="input" placeholder="Notes" aria-label="Notes" />
              </div>
              <div><button className="btn">Ajouter la variante</button></div>
            </form>
          </Panel>
        </section>

        <Panel title="Zone sensible">
          <form action={deleteNarration}><input type="hidden" name="id" value={id} /><ConfirmButton warning="Je confirme la suppression de cette narration." /></form>
        </Panel>
      </div>
    </>
  );
}
