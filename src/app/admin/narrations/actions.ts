"use server";
import { redirect } from "next/navigation";
import { contentChanged, editorDb, flash, num, resolveOccurrence, resolveVerse, resolveWord, str } from "@/lib/admin";
import { LAYERS, STATUSES, VERIFICATION_STATUSES } from "@/lib/labels";

function read(f: FormData) {
  const layers = f.getAll("layers").map(String).filter((l) => (LAYERS as string[]).includes(l));
  const verification = str(f, "verification_status") ?? "a_documenter";
  const status = str(f, "status") ?? "brouillon";
  return {
    title: str(f, "title"),
    text_ar: str(f, "text_ar") ?? "",
    text_fr: str(f, "text_fr"),
    imam_id: num(f, "imam_id"),
    source_id: num(f, "source_id"),
    volume: str(f, "volume"),
    page: str(f, "page"),
    chapter: str(f, "chapter"),
    number: str(f, "number"),
    chain_text: str(f, "chain_text"),
    layers,
    editorial_explanation: str(f, "editorial_explanation"),
    researcher_interpretation: str(f, "researcher_interpretation"),
    authenticity_assessment: str(f, "authenticity_assessment"),
    verification_status: (VERIFICATION_STATUSES as string[]).includes(verification) ? verification : "a_documenter",
    status: (STATUSES as string[]).includes(status) ? status : "brouillon",
  };
}

function check(row: ReturnType<typeof read>, back: string) {
  if (!row.text_ar) flash(back, "Le texte arabe original est obligatoire.", "erreur");
  if (row.status === "publie" && (!row.source_id || !["verifiee", "publiee"].includes(row.verification_status)))
    flash(back, "Publication impossible : la source doit être renseignée et la narration vérifiée.", "erreur");
}

export async function createNarration(f: FormData) {
  const { db, viewer } = await editorDb();
  const row = { ...read(f), status: "brouillon" };
  check(row, "/admin/narrations/nouvelle");
  const { data, error } = await db.from("narrations").insert({ ...row, created_by: viewer.id }).select("id").single();
  if (error) flash("/admin/narrations/nouvelle", error.message, "erreur");
  redirect(`/admin/narrations/${data.id}?ok=${encodeURIComponent("Narration enregistrée (brouillon).")}`);
}

export async function updateNarration(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const back = `/admin/narrations/${id}`;
  const row = read(f);
  check(row, back);
  const { error } = await db.from("narrations").update(row).eq("id", id);
  if (error) flash(back, error.message, "erreur");
  contentChanged("/bibliotheque", `/bibliotheque/${id}`);
  flash(back, "Narration enregistrée.");
}

export async function deleteNarration(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const { error } = await db.from("narrations").delete().eq("id", id);
  if (error) flash(`/admin/narrations/${id}`, error.message, "erreur");
  contentChanged("/bibliotheque");
  flash("/admin/narrations", "Narration supprimée (copie conservée dans l’historique).");
}

export async function addVerseLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  const back = `/admin/narrations/${id}#versets`;
  const verseId = await resolveVerse(db, str(f, "verse_ref"));
  if (!verseId) flash(back, "Verset introuvable (format 2:255).", "erreur");
  const occRef = str(f, "occurrence_ref");
  const occurrenceId = occRef ? await resolveOccurrence(db, /^\d+$/.test(occRef) ? `${str(f, "verse_ref")}:${occRef}` : occRef) : null;
  if (occRef && !occurrenceId) flash(back, "Mot introuvable : indiquez son rang dans le verset (ex. 3) ou 2:255:3.", "erreur");
  const wordId = await resolveWord(db, str(f, "word_ref"));
  const layer = str(f, "layer");
  const { error } = await db.from("verse_narrations").insert({ narration_id: id, verse_id: verseId, occurrence_id: occurrenceId, word_id: wordId, layer: layer && (LAYERS as string[]).includes(layer) ? layer : null, note: str(f, "note") });
  if (error) flash(back, error.message, "erreur");
  contentChanged();
  flash(back, "Verset associé.");
}

export async function deleteVerseLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  await db.from("verse_narrations").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/narrations/${id}#versets`, "Association retirée.");
}

export async function addChainLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  const back = `/admin/narrations/${id}#chaine`;
  let narratorId = num(f, "narrator_id");
  const newName = str(f, "new_narrator_ar");
  if (!narratorId && newName) {
    const { data, error } = await db.from("narrators").insert({ name_ar: newName, name_fr: str(f, "new_narrator_fr") }).select("id").single();
    if (error) flash(back, error.message, "erreur");
    narratorId = data.id;
  }
  if (!narratorId) flash(back, "Choisissez ou créez un narrateur.", "erreur");
  const { data: last } = await db.from("chains_of_transmission").select("position").eq("narration_id", id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("chains_of_transmission").insert({ narration_id: id, narrator_id: narratorId, position: (last?.position ?? 0) + 1, link_note: str(f, "link_note") });
  if (error) flash(back, error.message, "erreur");
  contentChanged();
  flash(back, "Maillon ajouté.");
}

export async function deleteChainLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  await db.from("chains_of_transmission").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/narrations/${id}#chaine`, "Maillon retiré.");
}

export async function addVariant(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  const text = str(f, "text_ar");
  if (!text) flash(`/admin/narrations/${id}#variantes`, "Texte arabe requis.", "erreur");
  const { error } = await db.from("narration_variants").insert({ narration_id: id, text_ar: text, text_fr: str(f, "text_fr"), source_id: num(f, "source_id"), volume: str(f, "volume"), page: str(f, "page"), notes: str(f, "notes") });
  if (error) flash(`/admin/narrations/${id}#variantes`, error.message, "erreur");
  contentChanged();
  flash(`/admin/narrations/${id}#variantes`, "Variante ajoutée.");
}

export async function deleteVariant(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "narration_id")!;
  await db.from("narration_variants").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/narrations/${id}#variantes`, "Variante supprimée.");
}
