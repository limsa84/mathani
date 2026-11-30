"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sessionDb } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";

const noteSchema = z.object({
  body: z.string().trim().min(1).max(20000),
  target_type: z.enum(["verse", "discovery", "root", "word", "narration", "path", "free"]),
  target_key: z.string().trim().max(120).optional(),
});

export async function addNote(form: FormData) {
  const user = await requireUser();
  const parsed = noteSchema.safeParse({ body: form.get("body"), target_type: form.get("target_type") || "free", target_key: form.get("target_key") || undefined });
  if (!parsed.success) return;
  const db = await sessionDb();
  await db.from("user_notes").insert({ ...parsed.data, user_id: user.id });
  revalidatePath("/compte");
}

export async function deleteNote(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await sessionDb();
  await db.from("user_notes").delete().eq("id", id); // RLS : uniquement ses propres notes
  revalidatePath("/compte");
}

export async function removeFavorite(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await sessionDb();
  await db.from("favorites").delete().eq("id", id);
  revalidatePath("/compte");
}

const explorationSchema = z.object({ title: z.string().trim().min(1).max(200), path: z.string().trim().regex(/^\/[^\s]*$/).max(500) });

export async function saveExploration(form: FormData) {
  const user = await requireUser();
  const parsed = explorationSchema.safeParse({ title: form.get("title"), path: form.get("path") });
  if (!parsed.success) return;
  const db = await sessionDb();
  await db.from("saved_explorations").insert({ ...parsed.data, user_id: user.id });
  revalidatePath("/compte");
}

export async function deleteExploration(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await sessionDb();
  await db.from("saved_explorations").delete().eq("id", id);
  revalidatePath("/compte");
}

export async function updateDisplayName(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("display_name") ?? "").trim().slice(0, 80);
  const db = await sessionDb();
  await db.from("profiles").update({ display_name: name || null }).eq("id", user.id);
  revalidatePath("/compte");
}
