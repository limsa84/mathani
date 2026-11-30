import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { getDiscovery } from "@/lib/data/content";
import { DiscoveryView } from "@/components/discovery/DiscoveryView";
import type { Occ } from "@/lib/data/corpus";

export default async function PreviewDiscovery({ params }: PageProps<"/admin/correspondances/[id]/apercu">) {
  const { db } = await editorDb();
  const d = await getDiscovery("", db, Number((await params).id));
  if (!d) notFound();
  const ids = [...new Set(d.links.flatMap((l) => [l.verse?.id, l.occurrence?.verse.id]).filter(Boolean))] as number[];
  const map = new Map<number, Occ[]>();
  if (ids.length) {
    const { data } = await db.from("occurrences").select("id,verse_id,position,text,trailing_marks,root_id,word_id,pos,qac_match").in("verse_id", ids).order("id").limit(1000);
    for (const o of (data ?? []) as Occ[]) { if (!map.has(o.verse_id)) map.set(o.verse_id, []); map.get(o.verse_id)!.push(o); }
  }
  return <div className="-mx-4 sm:-mx-6"><DiscoveryView d={d} verseOcc={map} preview /></div>;
}
