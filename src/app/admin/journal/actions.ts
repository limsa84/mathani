"use server";
import { contentChanged, editorDb, flash, num } from "@/lib/admin";

const RESTORABLE = new Set(["discoveries", "narrations", "learning_paths", "sources", "contextual_analyses", "commentaries"]);
const SKIP = new Set(["id", "created_at", "updated_at", "published_at", "created_by"]);

// Restaure l'état antérieur d'un contenu à partir d'un instantané de l'historique
export async function restoreRevision(f: FormData) {
  const { db } = await editorDb();
  const rid = num(f, "id")!;
  const { data: rev } = await db.from("revision_history").select("*").eq("id", rid).maybeSingle();
  if (!rev || !RESTORABLE.has(rev.table_name)) flash("/admin/journal", "Restauration impossible pour ce type de contenu.", "erreur");
  const snap = rev.snapshot as Record<string, unknown>;
  const row = Object.fromEntries(Object.entries(snap).filter(([k]) => !SKIP.has(k)));
  const { data: exists } = await db.from(rev.table_name).select("id").eq("id", snap.id).maybeSingle();
  const { error } = exists
    ? await db.from(rev.table_name).update(row).eq("id", snap.id)
    : await db.from(rev.table_name).insert(row);
  if (error) flash("/admin/journal", error.message, "erreur");
  contentChanged("/");
  flash("/admin/journal", exists ? "Version antérieure restaurée." : "Contenu recréé à partir de l’historique (nouvel identifiant).");
}
