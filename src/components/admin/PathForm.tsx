import { Field, StatusSelect } from "./ui";
import { PATH_FORMATS, type ContentStatus } from "@/lib/labels";

export function PathFields({ p }: { p?: { id?: number; title?: string; slug?: string; summary?: string | null; format?: string | null; status?: ContentStatus; featured?: boolean } }) {
  return (
    <div className="grid gap-3">
      {p?.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Titre" name="title" defaultValue={p?.title} required />
        <Field label="Identifiant d’URL" name="slug" defaultValue={p?.slug} help="Vide = généré depuis le titre." />
      </div>
      <Field label="Présentation" name="summary" defaultValue={p?.summary} textarea rows={3} />
      <div className="grid gap-3 md:grid-cols-3">
        <div><label className="label" htmlFor="format">Format</label><select id="format" name="format" defaultValue={p?.format ?? ""} className="select"><option value="">—</option>{Object.entries(PATH_FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <StatusSelect value={p?.status ?? "brouillon"} />
        <label className="chip mt-6 !text-ink"><input type="checkbox" name="featured" defaultChecked={p?.featured} /> Mis en avant</label>
      </div>
    </div>
  );
}
