import { Field, StatusSelect } from "./ui";
import type { Imam, Narration, Source } from "@/lib/data/content";
import { LAYERS, LAYER_LABELS, VERIFICATION_LABELS, VERIFICATION_STATUSES } from "@/lib/labels";

export function NarrationFields({ n, imams, sources, withStatus = true }: { n?: Partial<Narration> & { source_id?: number | null }; imams: Imam[]; sources: Pick<Source, "id" | "title" | "author">[]; withStatus?: boolean }) {
  return (
    <div className="grid gap-4">
      <p className="rounded-xl border border-copper/40 bg-copper/5 p-3 text-sm text-copper">
        Ne jamais inventer une narration, une chaîne, une référence ou une attribution. Saisir le texte tel qu’il figure dans la source ; l’interprétation personnelle va dans son champ dédié.
      </p>
      <Field label="Titre (éditorial, facultatif)" name="title" defaultValue={n?.title} />
      <Field label="Texte arabe original" name="text_ar" defaultValue={n?.text_ar} textarea dir="rtl" required rows={6} />
      <Field label="Traduction française" name="text_fr" defaultValue={n?.text_fr} textarea />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="imam_id">Imam auquel elle est attribuée</label>
          <select id="imam_id" name="imam_id" defaultValue={n?.imam_id ?? ""} className="select">
            <option value="">— non renseigné —</option>
            {imams.map((i) => <option key={i.id} value={i.id}>{i.id}. {i.name_fr} ({i.title_fr})</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="source_id">Ouvrage source</label>
          <select id="source_id" name="source_id" defaultValue={n?.source_id ?? n?.source?.id ?? ""} className="select">
            <option value="">— à identifier —</option>
            {sources.map((s) => <option key={s.id} value={s.id}>{s.title}{s.author ? ` — ${s.author}` : ""}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Field label="Volume" name="volume" defaultValue={n?.volume} />
        <Field label="Chapitre" name="chapter" defaultValue={n?.chapter} />
        <Field label="Page" name="page" defaultValue={n?.page} />
        <Field label="N° de narration" name="number" defaultValue={n?.number} />
      </div>
      <Field label="Chaîne de transmission (telle que rapportée)" name="chain_text" defaultValue={n?.chain_text} textarea dir="rtl" rows={3} help="Vous pouvez aussi détailler la chaîne maillon par maillon après l’enregistrement." />
      <fieldset>
        <legend className="label">Dimensions interprétatives concernées</legend>
        <div className="flex flex-wrap gap-3">
          {LAYERS.map((l) => (
            <label key={l} className="chip !text-ink"><input type="checkbox" name="layers" value={l} defaultChecked={n?.layers?.includes(l)} /> <span className="arabic">{LAYER_LABELS[l].ar}</span> {LAYER_LABELS[l].fr}</label>
          ))}
        </div>
      </fieldset>
      <Field label="Explication éditoriale" name="editorial_explanation" defaultValue={n?.editorial_explanation} textarea />
      <Field label="Interprétation du chercheur" name="researcher_interpretation" defaultValue={n?.researcher_interpretation} textarea help="Affichée séparément, clairement identifiée comme interprétation personnelle." />
      <Field label="Évaluation de l’authenticité (documentée)" name="authenticity_assessment" defaultValue={n?.authenticity_assessment} textarea rows={3} help="Uniquement si elle est documentée dans les sources ; citer la référence." />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="verification_status">État de vérification documentaire</label>
          <select id="verification_status" name="verification_status" defaultValue={n?.verification_status ?? "a_documenter"} className="select">
            {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{VERIFICATION_LABELS[s]}</option>)}
          </select>
        </div>
        {withStatus && <StatusSelect value={n?.status ?? "brouillon"} />}
      </div>
    </div>
  );
}
