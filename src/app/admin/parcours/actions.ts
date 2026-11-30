"use server";
import { redirect } from "next/navigation";
import { contentChanged, editorDb, flash, num, resolveRoot, resolveVerse, resolveWord, slugify, str } from "@/lib/admin";
import { PATH_FORMATS, STATUSES } from "@/lib/labels";

export async function savePath(f: FormData) {
  const { db, viewer } = await editorDb();
  const id = num(f, "id");
  const title = str(f, "title");
  if (!title) flash(id ? `/admin/parcours/${id}` : "/admin/parcours", "Titre obligatoire.", "erreur");
  const status = str(f, "status") ?? "brouillon";
  const format = str(f, "format");
  const row = {
    title, slug: str(f, "slug") ?? slugify(title!), summary: str(f, "summary"),
    format: format && format in PATH_FORMATS ? format : null,
    status: (STATUSES as string[]).includes(status) ? status : "brouillon",
    featured: f.get("featured") === "on",
  };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug)) flash(id ? `/admin/parcours/${id}` : "/admin/parcours", "Identifiant d’URL invalide.", "erreur");
  if (id) {
    const { error } = await db.from("learning_paths").update(row).eq("id", id);
    if (error) flash(`/admin/parcours/${id}`, error.message, "erreur");
    contentChanged("/parcours", `/parcours/${row.slug}`, "/");
    flash(`/admin/parcours/${id}`, "Parcours enregistré.");
  }
  const { data, error } = await db.from("learning_paths").insert({ ...row, created_by: viewer.id }).select("id").single();
  if (error) flash("/admin/parcours", error.code === "23505" ? "Identifiant déjà utilisé." : error.message, "erreur");
  redirect(`/admin/parcours/${data.id}?ok=${encodeURIComponent("Parcours créé.")}`);
}

export async function deletePath(f: FormData) {
  const { db } = await editorDb();
  await db.from("learning_paths").delete().eq("id", num(f, "id")!);
  contentChanged("/parcours", "/");
  flash("/admin/parcours", "Parcours supprimé.");
}

export async function saveStep(f: FormData) {
  const { db } = await editorDb();
  const pathId = num(f, "path_id")!;
  const back = `/admin/parcours/${pathId}#etapes`;
  const id = num(f, "id");
  const title = str(f, "title");
  if (!title) flash(back, "Titre d’étape obligatoire.", "erreur");
  const verseRef = str(f, "verse_ref"), rootRef = str(f, "root_ref"), wordRef = str(f, "word_ref");
  const row = {
    path_id: pathId, title, body: str(f, "body"),
    verse_id: verseRef ? await resolveVerse(db, verseRef) : null,
    root_id: rootRef ? await resolveRoot(db, rootRef) : null,
    word_id: wordRef ? await resolveWord(db, wordRef) : null,
    discovery_id: num(f, "discovery_id"),
    narration_id: num(f, "narration_id"),
    visualization: str(f, "visualization"),
  };
  if ((verseRef && !row.verse_id) || (rootRef && !row.root_id) || (wordRef && !row.word_id)) flash(back, "Référence de verset, racine ou mot introuvable.", "erreur");
  if (id) {
    const { error } = await db.from("learning_path_steps").update(row).eq("id", id);
    if (error) flash(back, error.message, "erreur");
  } else {
    const { data: last } = await db.from("learning_path_steps").select("position").eq("path_id", pathId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await db.from("learning_path_steps").insert({ ...row, position: (last?.position ?? 0) + 1 });
    if (error) flash(back, error.message, "erreur");
  }
  contentChanged();
  flash(back, "Étape enregistrée.");
}

export async function moveStep(f: FormData) {
  const { db } = await editorDb();
  const pathId = num(f, "path_id")!;
  const id = num(f, "id")!;
  const dir = str(f, "dir") === "up" ? -1 : 1;
  const { data: steps } = await db.from("learning_path_steps").select("id,position").eq("path_id", pathId).order("position");
  const list = steps ?? [];
  const i = list.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) flash(`/admin/parcours/${pathId}#etapes`, "Déplacement impossible.", "erreur");
  // échange via une position temporaire (contrainte d'unicité)
  await db.from("learning_path_steps").update({ position: -1 }).eq("id", list[i].id);
  await db.from("learning_path_steps").update({ position: list[i].position }).eq("id", list[j].id);
  await db.from("learning_path_steps").update({ position: list[j].position }).eq("id", list[i].id);
  contentChanged();
  flash(`/admin/parcours/${pathId}#etapes`, "Ordre mis à jour.");
}

export async function deleteStep(f: FormData) {
  const { db } = await editorDb();
  const pathId = num(f, "path_id")!;
  await db.from("learning_path_steps").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/parcours/${pathId}#etapes`, "Étape supprimée.");
}
