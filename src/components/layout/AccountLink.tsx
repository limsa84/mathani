"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserDb } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/env";

type State = { signedIn: boolean; editor: boolean } | null;

export function AccountLink() {
  const [state, setState] = useState<State>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = browserDb();
    let alive = true;
    const load = async () => {
      const { data } = await db.auth.getUser();
      if (!alive) return;
      if (!data.user) return setState({ signedIn: false, editor: false });
      const { data: editor } = await db.rpc("is_editor");
      if (alive) setState({ signedIn: true, editor: Boolean(editor) });
    };
    load();
    const { data: sub } = db.auth.onAuthStateChange(() => load());
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  if (!state?.signedIn) {
    return <Link href="/connexion" className="btn !px-3 !py-1.5 text-sm">Connexion</Link>;
  }
  return (
    <div className="flex items-center gap-2">
      {state.editor && <Link href="/admin" className="btn !px-3 !py-1.5 text-sm">Administration</Link>}
      <Link href="/compte" className="btn btn-primary !px-3 !py-1.5 text-sm">Mon espace</Link>
    </div>
  );
}
