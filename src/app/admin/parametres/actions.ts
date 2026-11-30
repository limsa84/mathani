"use server";
import { contentChanged, editorDb, flash, num, slugify, str } from "@/lib/admin";

export async function saveCategory(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id");
  const name = str(f, "name");
  if (!name) flash("/admin/parametres", "Nom obligatoire.", "erreur");
  const row = { name, slug: str(f, "slug") ?? slugify(name!), description: str(f, "description"), sort: num(f, "sort") ?? 0 };
  const { error } = id ? await db.from("discovery_categories").update(row).eq("id", id) : await db.from("discovery_categories").insert(row);
  if (error) flash("/admin/parametres", error.message, "erreur");
  contentChanged("/correspondances");
  flash("/admin/parametres", "Catégorie enregistrée.");
}

export async function deleteCategory(f: FormData) {
  const { db } = await editorDb();
  const { error } = await db.from("discovery_categories").delete().eq("id", num(f, "id")!);
  if (error) flash("/admin/parametres", error.code === "23503" ? "Catégorie utilisée par des correspondances." : error.message, "erreur");
  contentChanged("/correspondances");
  flash("/admin/parametres", "Catégorie supprimée.");
}
