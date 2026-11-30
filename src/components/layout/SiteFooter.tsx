import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 text-sm">
        <div>
          <p className="display text-lg">Mathânî <span className="arabic text-gold">مثاني</span></p>
          <p className="mt-2 text-muted leading-relaxed">
            Explorer l’architecture du texte coranique, en distinguant toujours l’observation, la relation documentée et l’interprétation.
          </p>
        </div>
        <div>
          <p className="font-semibold">Sources du corpus</p>
          <ul className="mt-2 space-y-1 text-muted">
            <li>Texte coranique : <a className="underline hover:text-ink" href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project</a> (Uthmani 1.1, copie verbatim)</li>
            <li>Morphologie : <a className="underline hover:text-ink" href="https://corpus.quran.com" target="_blank" rel="noopener">Quranic Arabic Corpus</a> v0.4 (GNU GPL)</li>
            <li><Link className="underline hover:text-ink" href="/methode">Méthode, sources et licences</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Explorer</p>
          <ul className="mt-2 grid grid-cols-2 gap-1 text-muted">
            <li><Link href="/explorer" className="hover:text-ink">Sourates</Link></li>
            <li><Link href="/explorer/racines" className="hover:text-ink">Racines</Link></li>
            <li><Link href="/correspondances" className="hover:text-ink">Correspondances</Link></li>
            <li><Link href="/bibliotheque" className="hover:text-ink">Bibliothèque</Link></li>
            <li><Link href="/parcours" className="hover:text-ink">Parcours</Link></li>
            <li><Link href="/comparer" className="hover:text-ink">Comparateur</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
