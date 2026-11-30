import { arabicDigits } from "@/lib/arabic";

export const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";

// Le texte Tanzil préfixe la basmala au verset 1 (hors sourates 1 et 9) :
// on l'affiche séparément, sans altérer le texte stocké.
export function verseBody(v: { text_uthmani: string; basmala_prefix: boolean }) {
  if (!v.basmala_prefix) return v.text_uthmani;
  return v.text_uthmani.split(" ").slice(4).join(" ");
}

export const ayahMark = (n: number) => `﴿${arabicDigits(n)}﴾`;
export const ref = (s: number, a: number) => `${s}:${a}`;
export const verseHref = (s: number, a: number) => `/sourate/${s}/${a}`;
