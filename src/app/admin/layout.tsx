import Link from "next/link";
import type { Metadata } from "next";
import { requireEditor } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Administration Mathânî" }, robots: { index: false } };

const NAV = [
  ["/admin", "Tableau de bord"],
  ["/admin/correspondances", "Correspondances"],
  ["/admin/narrations", "Narrations"],
  ["/admin/sources", "Sources et narrateurs"],
  ["/admin/lexique", "Mots, racines, occurrences"],
  ["/admin/parcours", "Parcours"],
  ["/admin/publications", "Publications"],
  ["/admin/corpus", "Corpus"],
  ["/admin/journal", "Journal et historique"],
  ["/admin/utilisateurs", "Utilisateurs"],
  ["/admin/parametres", "Paramètres"],
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const viewer = await requireEditor();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Administration</p>
        <p className="mt-1 text-xs text-muted">{viewer.email} · {viewer.role === "admin" ? "administrateur" : "éditeur"}</p>
        <nav className="mt-4" aria-label="Administration">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map(([href, label]) => (
              <li key={href}><Link href={href} className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-surface-2">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
