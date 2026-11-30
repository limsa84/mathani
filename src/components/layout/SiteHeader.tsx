import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { AccountLink } from "./AccountLink";
import { MobileNav } from "./MobileNav";

export const NAV = [
  { href: "/", label: "Découvertes" },
  { href: "/explorer", label: "Explorer le Coran" },
  { href: "/correspondances", label: "Correspondances" },
  { href: "/bibliotheque", label: "Bibliothèque exégétique" },
  { href: "/parcours", label: "Parcours" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2 shrink-0" aria-label="Mathânî — accueil">
          <span className="arabic text-2xl text-gold leading-none">مثاني</span>
          <span className="display text-xl font-semibold tracking-tight">Mathânî</span>
        </Link>
        <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-1 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-ink-soft hover:bg-surface-2 hover:text-ink transition-colors">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/explorer/recherche" className="btn !px-3 !py-1.5 text-sm" aria-label="Rechercher">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <span className="hidden sm:inline">Rechercher</span>
          </Link>
          <ThemeToggle />
          <AccountLink />
          <MobileNav items={NAV} />
        </div>
      </div>
    </header>
  );
}
