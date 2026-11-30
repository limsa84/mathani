"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { contentChanged, editorDb, flash, num, resolveOccurrence, resolveRoot, resolveVerse, resolveWord, slugify, str } from "@/lib/admin";
import { STATUSES, VALIDATION_LEVELS } from "@/lib/labels";

const base = z.object({
  title: z.string().min(2).max(300),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Identifiant d’URL invalide (minuscules, chiffres, tirets)"),
  question: z.string().min(3).max(500),
  summary: z.string().max(5000).nullable(),
  first_observations: z.string().max(20000).nullable(),
  body: z.string().max(100000).nullable(),
  relation_explanation: z.string().max(20000).nullable(),
  documentary_justification: z.string().max(20000).nullable(),
  limits: z.string().max(20000).nullable(),
  category_id: z.number().int().nullable(),
  validation_level: z.enum(VALIDATION_LEVELS as [string, ...string[]]),
  status: z.enum(STATUSES as [string, ...string[]]),
});

function read(f: FormData) {
  const title = str(f, "title") ?? "";
  return {
    title,
    slug: str(f, "slug") ?? slugify(title),
    question: str(f, "question") ?? "",
    summary: str(f, "summary"),
    first_observations: str(f, "first_observations"),
    body: str(f, "body"),
    relation_explanation: str(f, "relation_explanation"),
    documentary_justification: str(f, "documentary_justification"),
    limits: str(f, "limits"),
    category_id: num(f, "category_id"),
    validation_level: str(f, "validation_level") ?? "observation",
    status: str(f, "status") ?? "brouillon",
  };
}

export async function createDiscovery(f: FormData) {
  const { db, viewer } = await editorDb();
  const p = base.safeParse({ ...read(f), status: "brouillon" });
  if (!p.success) flash("/admin/correspondances/nouvelle", p.error.issues[0].message, "erreur");
  const { data, error } = await db.from("discoveries").insert({ ...p.data, created_by: viewer.id }).select("id").single();
  if (error) flash("/admin/correspondances/nouvelle", error.code === "23505" ? "Cet identifiant d’URL existe déjà." : error.message, "erreur");
  contentChanged("/admin/correspondances");
  redirect(`/admin/correspondances/${data.id}?ok=${encodeURIComponent("Correspondance créée (brouillon).")}`);
}

export async function updateDiscovery(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const back = `/admin/correspondances/${id}`;
  const p = base.safeParse(read(f));
  if (!p.success) flash(back, p.error.issues[0].message, "erreur");
  const viz = { type: str(f, "viz_type") ?? "network", root_id: num(f, "viz_root_id") ?? undefined };
  const { error } = await db.from("discoveries").update({ ...p.data, visualization: viz }).eq("id", id);
  if (error) flash(back, error.message, "erreur");
  contentChanged("/correspondances", `/correspondances/${p.data.slug}`, "/");
  flash(back, "Modifications enregistrées.");
}

export async function setDiscoveryStatus(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const status = str(f, "status");
  if (!status || !(STATUSES as string[]).includes(status)) flash(`/admin/correspondances/${id}`, "Statut invalide", "erreur");
  const { error } = await db.from("discoveries").update({ status }).eq("id", id);
  if (error) flash(`/admin/correspondances/${id}`, error.message, "erreur");
  contentChanged("/correspondances", "/");
  flash(`/admin/correspondances/${id}`, status === "publie" ? "Correspondance publiée." : "Statut mis à jour.");
}

export async function deleteDiscovery(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "id")!;
  const { error } = await db.from("discoveries").delete().eq("id", id);
  if (error) flash(`/admin/correspondances/${id}`, error.message, "erreur");
  contentChanged("/correspondances", "/");
  flash("/admin/correspondances", "Correspondance supprimée (une copie reste dans l’historique des révisions).");
}

export async function addLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  const back = `/admin/correspondances/${id}#elements`;
  const kind = str(f, "kind");
  const ref = str(f, "ref");
  const row: Record<string, unknown> = { discovery_id: id, role: str(f, "role"), note: str(f, "note"), sort: num(f, "sort") ?? 0 };
  let target: number | null = null;
  if (kind === "verse") target = await resolveVerse(db, ref);
  else if (kind === "occurrence") target = await resolveOccurrence(db, ref);
  else if (kind === "root") target = await resolveRoot(db, ref);
  else if (kind === "word") target = await resolveWord(db, ref);
  else if (kind === "narration") target = ref && /^\d+$/.test(ref) ? Number(ref) : null;
  if (!target) flash(back, `Élément introuvable : « ${ref ?? ""} ». Formats : verset 2:255 · occurrence 2:255:3 · racine رحم / rHm · mot (lemme arabe ou n°) · narration n°.`, "erreur");
  row[`${kind}_id`] = target;
  const { error } = await db.from("discovery_links").insert(row);
  if (error) flash(back, error.message, "erreur");
  contentChanged();
  flash(back, "Élément ajouté.");
}

export async function updateLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  const { error } = await db.from("discovery_links").update({ role: str(f, "role"), note: str(f, "note"), sort: num(f, "sort") ?? 0 }).eq("id", num(f, "id")!);
  if (error) flash(`/admin/correspondances/${id}#elements`, error.message, "erreur");
  contentChanged();
  flash(`/admin/correspondances/${id}#elements`, "Élément mis à jour.");
}

export async function deleteLink(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  await db.from("discovery_links").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/correspondances/${id}#elements`, "Élément retiré.");
}

export async function addEdge(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  const a = num(f, "from_link_id"), b = num(f, "to_link_id");
  if (!a || !b || a === b) flash(`/admin/correspondances/${id}#relations`, "Choisissez deux éléments différents.", "erreur");
  const { error } = await db.from("discovery_edges").insert({ discovery_id: id, from_link_id: a, to_link_id: b, label: str(f, "label"), relation_type: str(f, "relation_type") });
  if (error) flash(`/admin/correspondances/${id}#relations`, error.message, "erreur");
  contentChanged();
  flash(`/admin/correspondances/${id}#relations`, "Relation ajoutée.");
}

export async function deleteEdge(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  await db.from("discovery_edges").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/correspondances/${id}#relations`, "Relation supprimée.");
}

export async function addDiscoverySource(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  const sid = num(f, "source_id"), dsid = num(f, "data_source_id");
  if (!sid && !dsid) flash(`/admin/correspondances/${id}#sources`, "Choisissez un ouvrage ou une source de données.", "erreur");
  const { error } = await db.from("discovery_sources").insert({ discovery_id: id, source_id: sid, data_source_id: dsid, citation: str(f, "citation"), note: str(f, "note") });
  if (error) flash(`/admin/correspondances/${id}#sources`, error.message, "erreur");
  contentChanged();
  flash(`/admin/correspondances/${id}#sources`, "Source ajoutée.");
}

export async function deleteDiscoverySource(f: FormData) {
  const { db } = await editorDb();
  const id = num(f, "discovery_id")!;
  await db.from("discovery_sources").delete().eq("id", num(f, "id")!);
  contentChanged();
  flash(`/admin/correspondances/${id}#sources`, "Source retirée.");
}
