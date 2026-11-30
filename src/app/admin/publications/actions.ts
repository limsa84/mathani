"use server";
import { contentChanged, editorDb, flash, num } from "@/lib/admin";

export async function setFeatured(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const featured = f.get("featured") === "on";
  const rank = num(f, "featured_rank");
  const { error } = await db.from("discoveries").update({ featured, featured_rank: featured ? rank : null }).eq("id", id);
  if (error) flash("/admin/publications", error.message, "erreur");
  contentChanged("/");
  flash("/admin/publications", "Mise en avant mise à jour.");
}
