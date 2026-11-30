"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserDb } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/env";

// Mémorise l'étape atteinte pour reprendre le parcours plus tard
export function PathProgress({ pathId, position, total }: { pathId: number; position: number; total: number }) {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = browserDb();
    (async () => {
      const { data: u } = await db.auth.getUser();
      if (!u.user) return setMsg("anon");
      const done = position >= total;
      const { data: existing } = await db.from("user_progress").select("last_position,completed_at").eq("path_id", pathId).maybeSingle();
      const last = Math.max(position, existing?.last_position ?? 0);
      await db.from("user_progress").upsert(
        { path_id: pathId, user_id: u.user.id, last_position: last, completed_at: existing?.completed_at ?? (done ? new Date().toISOString() : null), updated_at: new Date().toISOString() },
        { onConflict: "user_id,path_id" },
      );
      setMsg(done ? "Parcours terminé — enregistré dans votre espace." : "Progression enregistrée.");
    })();
  }, [pathId, position, total]);
  if (msg === "anon") return <p className="text-xs text-muted"><Link href="/connexion" className="underline">Connectez-vous</Link> pour enregistrer votre progression.</p>;
  return msg ? <p className="text-xs text-ok">{msg}</p> : null;
}
