"use server";
import { contentChanged, editorDb, flash, num, str } from "@/lib/admin";
import { STATUSES } from "@/lib/labels";

export async function saveSource(f: FormData) {
  const { db, viewer } = await editorDb();
  const id = num(f, "id");
  const title = str(f, "title");
  if (!title) flash("/admin/sources", "Titre obligatoire.", "erreur");
  const status = str(f, "status") ?? "brouillon";
  const row = {
    title, title_ar: str(f, "title_ar"), author: str(f, "author"), author_ar: str(f, "author_ar"), editor: str(f, "editor"),
    edition: str(f, "edition"), year: str(f, "year"), url: str(f, "url"), description: str(f, "description"),
    status: (STATUSES as string[]).includes(status) ? status : "brouillon",
  };
  if (row.url && !/^https?:\/\//.test(row.url)) flash("/admin/sources", "URL invalide.", "erreur");
  const { error } = id ? await db.from("sources").update(row).eq("id", id) : await db.from("sources").insert({ ...row, created_by: viewer.id });
  if (error) flash("/admin/sources", error.message, "erreur");
  contentChanged("/bibliotheque");
  flash("/admin/sources", id ? "Ouvrage mis à jour." : "Ouvrage ajouté.");
}

export async function deleteSource(f: FormData) {
  const { db } = await editorDb();
  const { error } = await db.from("sources").delete().eq("id", num(f, "id")!);
  if (error) flash("/admin/sources", error.code === "23503" ? "Impossible : cet ouvrage est cité par des narrations ou correspondances." : error.message, "erreur");
  contentChanged("/bibliotheque");
  flash("/admin/sources", "Ouvrage supprimé.");
}

export async function saveNarrator(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id");
  const name = str(f, "name_ar");
  if (!name) flash("/admin/sources#narrateurs", "Nom arabe obligatoire.", "erreur");
  const row = { name_ar: name, name_fr: str(f, "name_fr"), notes: str(f, "notes") };
  const { error } = id ? await db.from("narrators").update(row).eq("id", id) : await db.from("narrators").insert(row);
  if (error) flash("/admin/sources#narrateurs", error.message, "erreur");
  contentChanged();
  flash("/admin/sources#narrateurs", "Narrateur enregistré.");
}
