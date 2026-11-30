import "server-only";
import { redirect } from "next/navigation";
import { sessionDb } from "@/lib/supabase/server";

export type Viewer = { id: string; email: string | null; role: "user" | "editor" | "admin"; displayName: string | null };

export async function getViewer(): Promise<Viewer | null> {
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await db.from("profiles").select("role,display_name").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email ?? null, role: (p?.role as Viewer["role"]) ?? "user", displayName: p?.display_name ?? null };
}

export async function requireUser(next = "/compte") {
  const v = await getViewer();
  if (!v) redirect(`/connexion?suite=${encodeURIComponent(next)}`);
  return v;
}

// Vérification serveur des droits éditoriaux (en plus des politiques RLS)
export async function requireEditor() {
  const v = await requireUser("/admin");
  if (v.role !== "editor" && v.role !== "admin") redirect("/compte?refus=1");
  return v;
}

export async function requireAdmin() {
  const v = await requireEditor();
  if (v.role !== "admin") redirect("/admin?refus=1");
  return v;
}
