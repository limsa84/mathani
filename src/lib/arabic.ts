// Normalisation identique à scripts/corpus/parse.mjs (index de recherche uniquement).
export function normalizeArabic(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/gu, "")
    .replace(/[ٱآأإ]/gu, "ا")
    .replace(/ى/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/[ؤئ]/gu, "ء")
    .trim();
}

export const hasArabic = (s: string) => /[؀-ۿ]/.test(s);

// Translittération Buckwalter simple -> arabe (pour saisir une racine en latin, ex. « rHm »)
const BW: Record<string, string> = {
  "'": "ء", ">": "أ", "&": "ؤ", "<": "إ", "}": "ئ", A: "ا", b: "ب", p: "ة", t: "ت", v: "ث", j: "ج", H: "ح",
  x: "خ", d: "د", "*": "ذ", r: "ر", z: "ز", s: "س", $: "ش", S: "ص", D: "ض", T: "ط", Z: "ظ", E: "ع", g: "غ",
  f: "ف", q: "ق", k: "ك", l: "ل", m: "م", n: "ن", h: "ه", w: "و", Y: "ى", y: "ي",
};
export function buckwalterToArabic(s: string): string {
  return [...s].map((c) => BW[c] ?? c).join("");
}

// « 2:255 », « 2.255 », « 2 255 »
export function parseVerseRef(q: string): { surah: number; ayah: number } | null {
  const m = q.trim().match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/);
  if (!m) return null;
  const surah = Number(m[1]);
  const ayah = Number(m[2]);
  if (surah < 1 || surah > 114 || ayah < 1) return null;
  return { surah, ayah };
}

export const arabicDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
