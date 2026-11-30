import type { Category } from "@/lib/data/content";
import { Field, StatusSelect, ValidationSelect } from "./ui";
import type { ContentStatus, ValidationLevel } from "@/lib/labels";

type D = Partial<{ title: string; slug: string; question: string; summary: string | null; first_observations: string | null; body: string | null; relation_explanation: string | null; documentary_justification: string | null; limits: string | null; category_id: number | null; validation_level: ValidationLevel; status: ContentStatus; visualization: { type?: string; root_id?: number } | null }>;

export function DiscoveryFields({ d = {}, categories, withStatus = true }: { d?: D; categories: Category[]; withStatus?: boolean }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Titre" name="title" defaultValue={d.title} required />
        <Field label="Identifiant d’URL" name="slug" defaultValue={d.slug} help="Minuscules, chiffres, tirets. Laisser vide pour le générer depuis le titre." />
      </div>
      <Field label="1. Question de départ (intrigante)" name="question" defaultValue={d.question} required />
      <Field label="2. Présentation vulgarisée" name="summary" defaultValue={d.summary} textarea rows={3} help="Accessible sans connaissance préalable. Ne jamais déformer les sources." />
      <Field label="3. Premières observations" name="first_observations" defaultValue={d.first_observations} textarea help="Observations vérifiables. Markdown : **gras**, *italique*, listes « - », liens, références [[2:255]]." />
      <Field label="7. Recoupement des dimensions / explication de la relation" name="relation_explanation" defaultValue={d.relation_explanation} textarea />
      <Field label="9. Analyse approfondie" name="body" defaultValue={d.body} textarea rows={10} />
      <Field label="10. Justification documentaire" name="documentary_justification" defaultValue={d.documentary_justification} textarea />
      <Field label="11. Limites et questions ouvertes" name="limits" defaultValue={d.limits} textarea />
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="category_id">Catégorie</label>
          <select id="category_id" name="category_id" defaultValue={d.category_id ?? ""} className="select">
            <option value="">—</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <ValidationSelect value={d.validation_level ?? "observation"} />
        {withStatus && <StatusSelect value={d.status ?? "brouillon"} />}
      </div>
      {withStatus && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="viz_type">Visualisation</label>
            <select id="viz_type" name="viz_type" defaultValue={d.visualization?.type ?? "network"} className="select">
              <option value="network">Graphe des relations (éléments ajoutés)</option>
              <option value="none">Aucune</option>
            </select>
          </div>
          <Field label="Racine pour une carte de distribution (n°, facultatif)" name="viz_root_id" defaultValue={d.visualization?.root_id ?? ""} />
        </div>
      )}
    </div>
  );
}
