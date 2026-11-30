import Link from "next/link";
import type { ReactNode } from "react";
import { STATUSES, STATUS_LABELS, VALIDATION_LABELS, VALIDATION_LEVELS, type ContentStatus, type ValidationLevel } from "@/lib/labels";

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const ok = typeof sp.ok === "string" ? sp.ok : null;
  const err = typeof sp.erreur === "string" ? sp.erreur : null;
  if (!ok && !err) return null;
  return <p role="status" className={`mb-4 rounded-xl border p-3 text-sm ${err ? "border-danger/50 text-danger" : "border-ok/50 text-ok"}`}>{err ?? ok}</p>;
}

export function AdminTitle({ title, children, back }: { title: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        {back && <Link href={back.href} className="text-sm text-muted hover:text-ink">← {back.label}</Link>}
        <h1 className="display text-2xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Field({ label, name, defaultValue, help, type = "text", required, textarea, rows, dir, placeholder }: {
  label: string; name: string; defaultValue?: string | number | null; help?: string; type?: string; required?: boolean; textarea?: boolean; rows?: number; dir?: "rtl" | "ltr" | "auto"; placeholder?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}{required && <span className="text-danger"> *</span>}</label>
      {textarea ? (
        <textarea id={name} name={name} defaultValue={defaultValue ?? ""} required={required} rows={rows ?? 5} dir={dir} placeholder={placeholder} className={`textarea ${dir === "rtl" ? "arabic !text-lg" : ""}`} />
      ) : (
        <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} dir={dir} placeholder={placeholder} className={`input ${dir === "rtl" ? "arabic !text-lg" : ""}`} />
      )}
      {help && <p className="help">{help}</p>}
    </div>
  );
}

export function StatusSelect({ value, name = "status" }: { value: ContentStatus; name?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>Statut de publication</label>
      <select id={name} name={name} defaultValue={value} className="select">
        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
      </select>
    </div>
  );
}

export function ValidationSelect({ value, name = "validation_level" }: { value: ValidationLevel; name?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>Niveau de validation</label>
      <select id={name} name={name} defaultValue={value} className="select">
        {VALIDATION_LEVELS.map((s) => <option key={s} value={s}>{VALIDATION_LABELS[s].rank}. {VALIDATION_LABELS[s].label}</option>)}
      </select>
    </div>
  );
}

export function Panel({ title, children, help }: { title: ReactNode; children: ReactNode; help?: ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="display text-lg font-semibold">{title}</h2>
      {help && <p className="help !mt-1">{help}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
