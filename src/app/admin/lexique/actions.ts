"use server";
import { contentChanged, editorDb, flash, num, resolveRoot, resolveWord, str } from "@/lib/admin";
import { STATUSES, VALIDATION_LEVELS } from "@/lib/labels";
import { revalidateTag } from "next/cache";

export async function annotateRoot(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const { error } = await db.from("roots").update({ meaning_fr: str(f, "meaning_fr"), notes: str(f, "notes") }).eq("id", id);
  if (error) flash(`/admin/lexique/racine/${id}`, error.message, "erreur");
  revalidateTag("corpus", "max");
  flash(`/admin/lexique/racine/${id}`, "Annotation enregistrée (visible après actualisation du cache).");
}

export async function annotateWord(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const { error } = await db.from("words").update({ definition_fr: str(f, "definition_fr"), notes: str(f, "notes") }).eq("id", id);
  if (error) flash(`/admin/lexique/mot/${id}`, error.message, "erreur");
  revalidateTag("corpus", "max");
  flash(`/admin/lexique/mot/${id}`, "Définition enregistrée (visible après actualisation du cache).");
}

const pick = <T extends string>(v: string | null, list: readonly T[], d: T) => (v && (list as readonly string[]).includes(v) ? (v as T) : d);

export async function addRelation(f: FormData) {
  const { db, viewer } = await editorDb();
  const back = str(f, "back") ?? "/admin/lexique";
  const kind = str(f, "kind");
  const row: Record<string, unknown> = {
    relation_type: str(f, "relation_type") ?? "associe",
    description: str(f, "description"),
    validation_level: pick(str(f, "validation_level"), VALIDATION_LEVELS, "observation"),
    status: pick(str(f, "status"), STATUSES, "brouillon"),
    created_by: viewer.id,
  };
  if (kind === "root") {
    row.from_root_id = await resolveRoot(db, str(f, "from"));
    row.to_root_id = await resolveRoot(db, str(f, "to"));
    if (!row.from_root_id || !row.to_root_id) flash(back, "Racine introuvable.", "erreur");
  } else {
    row.from_word_id = await resolveWord(db, str(f, "from"));
    row.to_word_id = await resolveWord(db, str(f, "to"));
    if (!row.from_word_id || !row.to_word_id) flash(back, "Mot introuvable.", "erreur");
  }
  const { error } = await db.from("word_relations").insert(row);
  if (error) flash(back, error.message, "erreur");
  contentChanged();
  flash(back, "Relation enregistrée.");
}

export async function setRelationStatus(f: FormData) {
  const { db } = await editorDb();
  const back = str(f, "back") ?? "/admin/lexique";
  const status = pick(str(f, "status"), STATUSES, "brouillon");
  await db.from("word_relations").update({ status }).eq("id", num(f, "id")!);
  contentChanged();
  flash(back, "Relation mise à jour.");
}

export async function deleteRelation(f: FormData) {
  const { db } = await editorDb();
  const back = str(f, "back") ?? "/admin/lexique";
  await db.from("word_relations").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(back, "Relation supprimée.");
}

export async function saveContextualAnalysis(f: FormData) {
  const { db, viewer } = await editorDb();
  const occ = num(f, "occurrence_id")!;
  const id = num(f, "id");
  const back = `/admin/occurrences/${occ}`;
  const row = {
    occurrence_id: occ,
    contextual_meaning: str(f, "contextual_meaning"),
    discourse_function: str(f, "discourse_function"),
    grammatical_note: str(f, "grammatical_note"),
    research_notes: str(f, "research_notes"),
    validation_level: pick(str(f, "validation_level"), VALIDATION_LEVELS, "observation"),
    status: pick(str(f, "status"), STATUSES, "brouillon"),
  };
  const { error } = id ? await db.from("contextual_analyses").update(row).eq("id", id) : await db.from("contextual_analyses").insert({ ...row, created_by: viewer.id });
  if (error) flash(back, error.message, "erreur");
  contentChanged(`/occurrence/${occ}`);
  flash(back, "Analyse enregistrée.");
}

export async function deleteContextualAnalysis(f: FormData) {
  const { db } = await editorDb();
  const occ = num(f, "occurrence_id")!;
  await db.from("contextual_analyses").delete().eq("id", num(f, "id")!);
  contentChanged(`/occurrence/${occ}`);
  flash(`/admin/occurrences/${occ}`, "Analyse supprimée.");
}
