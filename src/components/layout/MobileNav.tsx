"use client";
import Link from "next/link";
import { useState } from "react";

export function MobileNav({ items }: { items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button type="button" className="btn !px-2.5 !py-1.5" aria-expanded={open} aria-controls="menu-mobile" aria-label="Menu" onClick={() => setOpen(!open)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      {open && (
        <nav id="menu-mobile" className="absolute inset-x-0 top-16 border-b border-line bg-surface p-4 shadow-lg">
          <ul className="grid gap-1">
            {items.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-surface-2">{n.label}</Link>
              </li>
            ))}
            <li><Link href="/methode" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-surface-2">Méthode et sources</Link></li>
          </ul>
        </nav>
      )}
    </div>
  );
}
