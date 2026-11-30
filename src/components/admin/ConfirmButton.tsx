"use client";
import { useState } from "react";

// Suppression protégée : il faut cocher la confirmation avant d'envoyer
export function ConfirmButton({ label = "Supprimer", warning }: { label?: string; warning: string }) {
  const [ok, setOk] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <label className="inline-flex items-center gap-1 text-muted"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> {warning}</label>
      <button className="btn btn-danger !py-1" disabled={!ok}>{label}</button>
    </span>
  );
}
