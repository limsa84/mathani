import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { sessionDb } from "@/lib/supabase/server";
import { EmptyState, PageHeader, Section } from "@/components/ui/bits";
import { addNote, deleteExploration, deleteNote, removeFavorite, saveExploration, updateDisplayName } from "./actions";

export const metadata: Metadata = { title: "Mon espace" };

const TYPE_LABEL: Record<string, string> = { verse: "Versets", discovery: "Correspondances", root: "Racines", word: "Mots", narration: "Narrations", path: "Parcours" };
function hrefFor(type: string, key: string) {
  if (type === "verse") { const [s, a] = key.split(":"); return `/sourate/${s}/${a}`; }
  if (type === "discovery") return `/correspondances/${key}`;
  if (type === "root") return `/racine/${key}`;
  if (type === "word") return `/mot/${key}`;
  if (type === "narration") return `/bibliotheque/${key}`;
  if (type === "path") return `/parcours/${key}`;
  return "/";
}

export default async function AccountPage({ searchParams }: PageProps<"/compte">) {
  const viewer = await requireUser();
  const sp = await searchParams;
  const db = await sessionDb();
  const [{ data: favs }, { data: notes }, { data: progress }, { data: explorations }] = await Promise.all([
    db.from("favorites").select("id,item_type,item_key,label,created_at").order("created_at", { ascending: false }),
    db.from("user_notes").select("id,target_type,target_key,body,created_at").order("created_at", { ascending: false }),
    db.from("user_progress").select("id,last_position,completed_at,updated_at,path:learning_paths(slug,title)").order("updated_at", { ascending: false }),
    db.from("saved_explorations").select("id,title,path,created_at").order("created_at", { ascending: false }),
  ]);
  const groups = new Map<string, NonNullable<typeof favs>>();
  for (const f of favs ?? []) { if (!groups.has(f.item_type)) groups.set(f.item_type, []); groups.get(f.item_type)!.push(f); }

  return (
    <>
      <PageHeader eyebrow="Espace personnel" title={`Bonjour ${viewer.displayName ?? ""}`.trim()} lead={<>Connecté avec {viewer.email}. Ces données ne sont visibles que par vous.</>}>
        {sp.refus && <p className="mt-3 text-sm text-danger">L’administration est réservée aux comptes autorisés.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={updateDisplayName} className="flex gap-2"><input name="display_name" defaultValue={viewer.displayName ?? ""} className="input !py-1.5" aria-label="Nom affiché" /><button className="btn">Renommer</button></form>
          <form action="/auth/deconnexion" method="post"><button className="btn">Se déconnecter</button></form>
        </div>
      </PageHeader>

      <Section title="Parcours">
        {progress?.length ? (
          <ul className="grid gap-2 md:grid-cols-2">{progress.map((p) => {
            const path = p.path as unknown as { slug: string; title: string } | null;
            return path && (
              <li key={p.id} className="card flex items-center justify-between p-4">
                <span><b>{path.title}</b><br /><span className="text-xs text-muted">{p.completed_at ? "Terminé" : `Arrêté à l’étape ${p.last_position}`}</span></span>
                <Link className="btn" href={`/parcours/${path.slug}?etape=${p.last_position}`}>{p.completed_at ? "Revoir" : "Reprendre"}</Link>
              </li>
            );
          })}</ul>
        ) : <EmptyState title="Aucun parcours commencé"><Link className="underline" href="/parcours">Découvrir les parcours</Link></EmptyState>}
      </Section>

      <Section title="Favoris">
        {groups.size ? [...groups.entries()].map(([t, list]) => (
          <div key={t} className="mb-5">
            <h3 className="mb-2 text-sm font-semibold text-muted">{TYPE_LABEL[t] ?? t}</h3>
            <ul className="flex flex-wrap gap-2">{list.map((f) => (
              <li key={f.id} className="card flex items-center gap-2 px-3 py-1.5">
                <Link href={hrefFor(f.item_type, f.item_key)} className="hover:text-copper">{f.label ?? f.item_key}</Link>
                <form action={removeFavorite}><input type="hidden" name="id" value={f.id} /><button className="text-xs text-muted hover:text-danger" aria-label="Retirer">✕</button></form>
              </li>
            ))}</ul>
          </div>
        )) : <EmptyState title="Aucun favori">Utilisez « ☆ Enregistrer » sur un verset, une racine ou une correspondance.</EmptyState>}
      </Section>

      <Section title="Explorations sauvegardées" subtitle="Gardez l’adresse d’une exploration en cours pour la reprendre plus tard.">
        <form action={saveExploration} className="card grid gap-3 p-4 md:grid-cols-[1fr_1fr_auto]">
          <input name="title" required maxLength={200} placeholder="Titre (ex. Racine ر ح م, sourates mecquoises)" className="input" />
          <input name="path" required placeholder="/racine/123?p=2" pattern="^/.*" className="input" />
          <button className="btn btn-primary">Enregistrer</button>
        </form>
        <ul className="mt-3 grid gap-2">{(explorations ?? []).map((e) => (
          <li key={e.id} className="card flex items-center justify-between gap-3 p-3">
            <Link href={e.path} className="hover:text-copper">{e.title} <span className="text-xs text-muted">{e.path}</span></Link>
            <form action={deleteExploration}><input type="hidden" name="id" value={e.id} /><button className="text-xs text-muted hover:text-danger">Supprimer</button></form>
          </li>
        ))}</ul>
      </Section>

      <Section title="Notes personnelles">
        <form action={addNote} className="card grid gap-3 p-4">
          <div className="grid gap-3 md:grid-cols-[200px_1fr]">
            <select name="target_type" className="select" defaultValue="free" aria-label="Type de cible">
              <option value="free">Note libre</option><option value="verse">Verset</option><option value="root">Racine</option><option value="discovery">Correspondance</option><option value="narration">Narration</option>
            </select>
            <input name="target_key" className="input" placeholder="Référence (ex. 2:255, id de racine, slug)…" />
          </div>
          <textarea name="body" required maxLength={20000} className="textarea" placeholder="Votre note…" />
          <div><button className="btn btn-primary">Ajouter la note</button></div>
        </form>
        <ul className="mt-3 grid gap-3">{(notes ?? []).map((n) => (
          <li key={n.id} className="card p-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{n.target_type !== "free" && n.target_key ? <Link className="text-copper" href={hrefFor(n.target_type, n.target_key)}>{TYPE_LABEL[n.target_type]} · {n.target_key}</Link> : "Note libre"} · {new Date(n.created_at).toLocaleDateString("fr-FR")}</span>
              <form action={deleteNote}><input type="hidden" name="id" value={n.id} /><button className="hover:text-danger">Supprimer</button></form>
            </div>
            <p className="mt-2 whitespace-pre-wrap">{n.body}</p>
          </li>
        ))}</ul>
      </Section>
    </>
  );
}
