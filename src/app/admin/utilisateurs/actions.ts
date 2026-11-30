"use server";
import { requireAdmin } from "@/lib/auth";
import { sessionDb } from "@/lib/supabase/server";
import { flash, num, str } from "@/lib/admin";

export async function setRole(f: FormData) {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const role = str(f, "role");
  if (!id || !role || !["user", "editor", "admin"].includes(role)) flash("/admin/utilisateurs", "Données invalides.", "erreur");
  if (id === admin.id && role !== "admin") flash("/admin/utilisateurs", "Vous ne pouvez pas retirer vos propres droits d’administrateur.", "erreur");
  const db = await sessionDb();
  const { error } = await db.from("profiles").update({ role }).eq("id", id);
  if (error) flash("/admin/utilisateurs", error.message, "erreur");
  void num;
  flash("/admin/utilisateurs", "Rôle mis à jour.");
}
