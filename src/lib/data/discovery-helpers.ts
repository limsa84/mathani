import "server-only";
import { corpusDb } from "@/lib/supabase/public";
import type { Discovery } from "./content";
import type { Occ } from "./corpus";

export async function versesOccurrencesForDiscovery(d: Discovery) {
  const ids = [...new Set(d.links.flatMap((l) => [l.verse?.id, l.occurrence?.verse.id]).filter(Boolean))] as number[];
  const map = new Map<number, Occ[]>();
  const c = corpusDb();
  if (!c || !ids.length) return map;
  const { data } = await c.from("occurrences").select("id,verse_id,position,text,trailing_marks,root_id,word_id,pos,qac_match").in("verse_id", ids.slice(0, 40)).order("id").limit(1000);
  for (const o of (data ?? []) as Occ[]) {
    if (!map.has(o.verse_id)) map.set(o.verse_id, []);
    map.get(o.verse_id)!.push(o);
  }
  return map;
}
