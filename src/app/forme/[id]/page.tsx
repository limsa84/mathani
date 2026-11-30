import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getFormOccurrences } from "@/lib/data/corpus";
import { OccurrenceList } from "@/components/quran/Kwic";
import { PageHeader, Pager, Section } from "@/components/ui/bits";

export const metadata: Metadata = { title: "Forme" };
export const revalidate = 3600;

export default async function FormPage({ params, searchParams }: PageProps<"/forme/[id]">) {
  const id = Number((await params).id);
  const page = Math.max(1, Number((await searchParams).p) || 1);
  const r = await getFormOccurrences(id, page);
  if (!r.form) notFound();
  return (
    <>
      <PageHeader eyebrow="Forme exacte (sans voyelles)" title={<span className="arabic">{r.form.form_search}</span>} lead={`${r.form.occurrence_count} occurrence(s) de cette graphie consonantique dans le texte.`} />
      <Section>
        <OccurrenceList rows={r.rows} startIndex={(page - 1) * 20 + 1} />
        <Pager page={page} total={r.total} pageSize={20} href={(n) => `/forme/${id}?p=${n}`} />
      </Section>
    </>
  );
}
