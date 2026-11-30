"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserDb } from "@/lib/supabase/browser";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setMsg(null);
    const db = browserDb();
    if (mode === "in") {
      const { error } = await db.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ tone: "err", text: "Identifiants incorrects ou adresse non confirmée." });
      router.replace(next);
      router.refresh();
    } else {
      if (password.length < 10) { setBusy(false); return setMsg({ tone: "err", text: "Le mot de passe doit contenir au moins 10 caractères." }); }
      const { error } = await db.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(next)}`, data: { display_name: String(f.get("name") ?? "").trim() || undefined } },
      });
      setBusy(false);
      if (error) return setMsg({ tone: "err", text: error.message });
      setMsg({ tone: "ok", text: "Compte créé. Confirmez votre adresse via le lien reçu par e-mail, puis connectez-vous." });
    }
  }

  return (
    <div className="card mx-auto max-w-md p-6">
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-full border border-line p-1 text-sm">
        <button type="button" onClick={() => setMode("in")} className={`rounded-full py-1.5 ${mode === "in" ? "bg-ink text-bg" : ""}`}>Connexion</button>
        <button type="button" onClick={() => setMode("up")} className={`rounded-full py-1.5 ${mode === "up" ? "bg-ink text-bg" : ""}`}>Créer un compte</button>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {mode === "up" && (
          <div><label className="label" htmlFor="name">Nom affiché (facultatif)</label><input id="name" name="name" className="input" autoComplete="nickname" /></div>
        )}
        <div><label className="label" htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" required className="input" autoComplete="email" /></div>
        <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" required minLength={mode === "up" ? 10 : 6} className="input" autoComplete={mode === "in" ? "current-password" : "new-password"} /></div>
        {msg && <p className={`text-sm ${msg.tone === "ok" ? "text-ok" : "text-danger"}`} role="status">{msg.text}</p>}
        <button className="btn btn-primary w-full justify-center" disabled={busy}>{busy ? "…" : mode === "in" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      <p className="help mt-4">Vos favoris, notes et parcours sont privés : vous seul y avez accès.</p>
    </div>
  );
}
