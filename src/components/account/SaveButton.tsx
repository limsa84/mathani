"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserDb } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/env";

type ItemType = "verse" | "discovery" | "root" | "word" | "narration" | "path";

// Ajout / retrait d'un favori (données strictement privées, protégées par RLS)
export function SaveButton({ type, itemKey, label }: { type: ItemType; itemKey: string; label: string }) {
  const [state, setState] = useState<"loading" | "anon" | "saved" | "unsaved">("loading");
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = browserDb();
    (async () => {
      const { data: u } = await db.auth.getUser();
      if (!u.user) return setState("anon");
      const { data } = await db.from("favorites").select("id").eq("item_type", type).eq("item_key", itemKey).maybeSingle();
      setState(data ? "saved" : "unsaved");
    })();
  }, [type, itemKey]);
  if (state === "anon") return <Link href="/connexion" className="btn text-sm" title="Connectez-vous pour enregistrer">☆ Enregistrer</Link>;
  const toggle = async () => {
    const db = browserDb();
    if (state === "saved") {
      await db.from("favorites").delete().eq("item_type", type).eq("item_key", itemKey);
      setState("unsaved");
    } else {
      const { error } = await db.from("favorites").insert({ item_type: type, item_key: itemKey, label });
      if (!error) setState("saved");
    }
  };
  return (
    <button type="button" className="btn text-sm" onClick={toggle} disabled={state === "loading"} aria-pressed={state === "saved"}>
      {state === "saved" ? "★ Enregistré" : "☆ Enregistrer"}
    </button>
  );
}
