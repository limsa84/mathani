import "server-only";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { sessionDb } from "@/lib/supabase/server";
import { requireEditor } from "@/lib/auth";
import { buckwalterToArabic, hasArabic, normalizeArabic, parseVerseRef } from "@/lib/arabic";

// Client authentifié pour l'administration : toute écriture est soumise aux
// politiques RLS (rôle éditeur/admin vérifié en base) en plus de requireEditor().
export async function editorDb() {
  const viewer = await requireEditor();
  const db = await sessionDb();
  return { db, viewer };
}

export function flash(path: string, msg: string, tone: "ok" | "erreur" = "ok"): never {
  // Le paramètre doit précéder l'ancre (#…) pour être lu côté serveur.
  const [base, hash] = path.split("#");
  const sep = base.includes("?") ? "&" : "?";
  redirect(`${base}${sep}${tone}=${encodeURIComponent(msg)}${hash ? `#${hash}` : ""}`);
}

// Invalide le cache public des contenus éditoriaux après une modification
export function contentChanged(...paths: string[]) {
  updateTag("content");
  for (const p of paths) revalidatePath(p);
}

export const str = (f: FormData, k: string) => {
  const v = f.get(k);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
};
export const num = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

type Db = Awaited<ReturnType<typeof sessionDb>>;

export async function resolveVerse(db: Db, input: string | null) {
  if (!input) return null;
  const r = parseVerseRef(input);
  if (!r) return null;
  const { data } = await db.from("verses").select("id").eq("surah_id", r.surah).eq("ayah", r.ayah).maybeSingle();
  return (data?.id as number) ?? null;
}

// « 2:255:3 » -> occurrence (mot 3 du verset 2:255)
export async function resolveOccurrence(db: Db, input: string | null) {
  if (!input) return null;
  if (/^\d+$/.test(input)) return Number(input);
  const m = input.match(/^(\d{1,3}):(\d{1,3}):(\d{1,3})$/);
  if (!m) return null;
  const vid = await resolveVerse(db, `${m[1]}:${m[2]}`);
  if (!vid) return null;
  const { data } = await db.from("occurrences").select("id").eq("verse_id", vid).eq("position", Number(m[3])).maybeSingle();
  return (data?.id as number) ?? null;
}

export async function resolveRoot(db: Db, input: string | null) {
  if (!input) return null;
  if (/^#?\d+$/.test(input)) return Number(input.replace("#", ""));
  const letters = hasArabic(input) ? normalizeArabic(input).replace(/\s+/g, "") : buckwalterToArabic(input);
  const { data } = await db.from("roots").select("id").or(`letters.eq.${letters},root_bw.eq.${input.replace(/[^A-Za-z'$*<>&}{]/g, "")}`).limit(1).maybeSingle();
  return (data?.id as number) ?? null;
}

export async function resolveWord(db: Db, input: string | null) {
  if (!input) return null;
  if (/^#?\d+$/.test(input)) return Number(input.replace("#", ""));
  const { data } = await db.from("words").select("id").eq("lemma_search", normalizeArabic(input)).order("occurrence_count", { ascending: false }).limit(1).maybeSingle();
  return (data?.id as number) ?? null;
}

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "sans-titre";
}
