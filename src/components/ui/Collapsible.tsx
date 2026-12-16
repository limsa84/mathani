"use client";
import { useState, type ReactNode } from "react";

// Section repliable : le contenu (graphiques) n'est monté qu'à l'ouverture, pour être mesuré correctement.
export function Collapsible({ title, hint, children }: { title: ReactNode; hint?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="card p-0" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer select-none px-5 py-4">
        <span className="display text-xl font-semibold">{title}</span>
        {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      </summary>
      {open && <div className="border-t border-line px-1 pb-4">{children}</div>}
    </details>
  );
}
