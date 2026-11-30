import { ayahMark, verseBody } from "@/lib/quran";

export function VerseText({ verse, className = "" }: { verse: { text_uthmani: string; basmala_prefix: boolean; ayah: number }; className?: string }) {
  return (
    <p className={`quran ${className}`} lang="ar">
      {verseBody(verse)} <span className="ayah-mark">{ayahMark(verse.ayah)}</span>
    </p>
  );
}
