import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABELS, VALIDATION_LABELS, VERIFICATION_LABELS, type ContentStatus, type ValidationLevel, type VerificationStatus } from "@/lib/labels";

export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-6">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">{eyebrow}</p>}
      <h1 className="display mt-2 text-3xl sm:text-4xl font-semibold text-ink">{title}</h1>
      {lead && <div className="mt-3 max-w-3xl text-muted leading-relaxed">{lead}</div>}
      {children}
    </header>
  );
}

export function Section({ title, subtitle, children, id, action }: { title?: ReactNode; subtitle?: ReactNode; children: ReactNode; id?: string; action?: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            {title && <h2 className="display text-2xl font-semibold">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const levelTone: Record<ValidationLevel, string> = {
  observation: "border-ok/40 text-ok",
  resultat_statistique: "border-gold/50 text-gold",
  relation_documentee: "border-copper/40 text-copper",
  hypothese: "border-muted/50 text-muted",
  conclusion_etayee: "border-ink/40 text-ink",
};

export function ValidationBadge({ level }: { level: ValidationLevel }) {
  const l = VALIDATION_LABELS[level];
  return (
    <span className={`chip ${levelTone[level]}`} title={`Niveau ${l.rank}/5 — ${l.label}`}>
      <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {l.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: ContentStatus }) {
  const tone = status === "publie" ? "text-ok border-ok/40" : status === "archive" ? "text-muted" : "text-copper border-copper/40";
  return <span className={`chip ${tone}`}>{STATUS_LABELS[status]}</span>;
}

export function VerificationBadge({ status, computed = false }: { status: VerificationStatus; computed?: boolean }) {
  const tone = status === "verifiee" || status === "publiee" ? "text-ok border-ok/40" : "text-copper border-copper/40";
  // Import automatique : la vérification est un calcul sur les jugements des narrateurs, pas une relecture humaine.
  if (computed && status === "verifiee") return <span className={`chip ${tone}`}>Chaîne jugée fiable (calcul)</span>;
  return <span className={`chip ${tone}`}>Vérification : {VERIFICATION_LABELS[status]}</span>;
}

export function EmptyState({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="card border-dashed p-8 text-center">
      <p className="display text-lg">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Pager({ page, total, pageSize, href }: { page: number; total: number; pageSize: number; href: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="mt-6 flex items-center justify-center gap-2 text-sm" aria-label="Pagination">
      {page > 1 ? <Link className="btn" href={href(page - 1)} prefetch={false}>← Précédent</Link> : <span className="btn opacity-40">← Précédent</span>}
      <span className="px-3 text-muted">Page {page} / {pages} · {total.toLocaleString("fr-FR")} résultats</span>
      {page < pages ? <Link className="btn" href={href(page + 1)} prefetch={false}>Suivant →</Link> : <span className="btn opacity-40">Suivant →</span>}
    </nav>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="display text-2xl font-semibold text-ink">{value}</p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}

export function NotConfigured() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <EmptyState title="Base de données non configurée">
        Les variables NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY ne sont pas définies pour cet environnement.
      </EmptyState>
    </div>
  );
}
