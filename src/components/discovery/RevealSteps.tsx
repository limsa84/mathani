"use client";
import { useState, type ReactNode } from "react";

// Mode « Révéler » : lecture progressive, sans jamais masquer définitivement
// les preuves — « Tout afficher » donne accès immédiat à toutes les étapes.
export function RevealSteps({ steps }: { steps: { id: string; title: string; content: ReactNode }[] }) {
  const [shown, setShown] = useState(1);
  const all = shown >= steps.length;
  return (
    <div>
      <div className="sticky top-16 z-10 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-full sm:border">
        <span className="text-xs text-muted">Étape {Math.min(shown, steps.length)} / {steps.length}</span>
        <ol className="hidden flex-1 items-center gap-1 md:flex" aria-label="Étapes">
          {steps.map((s, i) => (
            <li key={s.id} className="flex-1">
              <button type="button" onClick={() => { setShown(Math.max(shown, i + 1)); setTimeout(() => document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); }}
                className={`h-1.5 w-full rounded-full ${i < shown ? "bg-gold" : "bg-line"}`} title={s.title} aria-label={s.title} />
            </li>
          ))}
        </ol>
        {!all && <button type="button" className="btn !py-1 text-sm" onClick={() => setShown(steps.length)}>Tout afficher</button>}
      </div>
      <ol className="space-y-10">
        {steps.slice(0, shown).map((s, i) => (
          <li key={s.id} id={s.id} className="rise scroll-mt-32">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">{String(i + 1).padStart(2, "0")} · {s.title}</p>
            <div className="mt-3">{s.content}</div>
          </li>
        ))}
      </ol>
      {!all && (
        <div className="mt-10 text-center">
          <button type="button" className="btn btn-primary" onClick={() => { const next = steps[shown]; setShown(shown + 1); setTimeout(() => document.getElementById(next.id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); }}>
            Révéler : {steps[shown].title} →
          </button>
        </div>
      )}
    </div>
  );
}
