import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { corpusDb } from "@/lib/supabase/public";
import { buckwalterToArabic, hasArabic, normalizeArabic, parseVerseRef } from "@/lib/arabic";

export type Surah = {
  id: number;
  name_ar: string;
  name_translit: string;
  name_en: string;
  name_fr: string | null;
  revelation_type: "Meccan" | "Medinan";
  revelation_order: number;
  verse_count: number;
  word_count: number;
  first_verse_id: number;
};
export type Verse = {
  id: number;
  surah_id: number;
  ayah: number;
  text_uthmani: string;
  basmala_prefix: boolean;
  word_count: number;
  juz: number | null;
  page: number | null;
  sajda: string | null;
};
export type Occ = {
  id: number;
  verse_id: number;
  position: number;
  text: string;
  trailing_marks: string | null;
  root_id: number | null;
  word_id: number | null;
  pos: string | null;
  qac_match: string;
};
export type Root = {
  id: number;
  root_ar: string;
  root_bw: string;
  letters: string;
  occurrence_count: number;
  lemma_count: number;
  surah_count: number;
  meaning_fr: string | null;
  notes: string | null;
};
export type Word = {
  id: number;
  lemma_ar: string;
  lemma_bw: string;
  root_id: number | null;
  pos: string | null;
  occurrence_count: number;
  definition_fr: string | null;
  notes: string | null;
};
export type Morph = {
  occurrence_id: number;
  segment: number;
  kind: "PREFIX" | "STEM" | "SUFFIX";
  form_ar: string;
  tag: string;
  features: Record<string, string | string[]>;
};

const VERSE_COLS = "id,surah_id,ayah,text_uthmani,basmala_prefix,word_count,juz,page,sajda";
const OCC_COLS = "id,verse_id,position,text,trailing_marks,root_id,word_id,pos,qac_match";
const PAGE = 1000; // limite max_rows de PostgREST

function db(): SupabaseClient | null {
  return corpusDb();
}

// Pagination transparente au-delà de la limite PostgREST
async function fetchAll<T>(make: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 20000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += PAGE) {
    const { data, error } = await make(from, from + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    out.push(...data);
    if (data.length < PAGE) break;
  }
  return out;
}

export async function getSurahs(): Promise<Surah[]> {
  const c = db();
  if (!c) return [];
  const { data, error } = await c.from("surahs").select("*").order("id");
  if (error) throw error;
  return data as Surah[];
}

export async function getSurah(id: number): Promise<Surah | null> {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("surahs").select("*").eq("id", id).maybeSingle();
  return (data as Surah) ?? null;
}

export async function getSurahText(id: number) {
  const c = db();
  if (!c) return { verses: [] as Verse[], occurrences: [] as Occ[] };
  const { data: verses, error } = await c.from("verses").select(VERSE_COLS).eq("surah_id", id).order("ayah");
  if (error) throw error;
  const vs = (verses ?? []) as Verse[];
  if (!vs.length) return { verses: vs, occurrences: [] as Occ[] };
  const first = vs[0].id;
  const last = vs[vs.length - 1].id;
  const occurrences = await fetchAll<Occ>((a, b) =>
    c.from("occurrences").select(OCC_COLS).gte("verse_id", first).lte("verse_id", last).order("id").range(a, b),
  );
  return { verses: vs, occurrences };
}

export type EditionTranslation = {
  resource: { code: string; name: string; language: string; translator: string | null; notes: string | null; source_url: string | null };
  passages: { number: number; text: string }[];
};

// Traductions conservées avec la numérotation de leur édition (non alignées verset par verset)
export async function getSurahEditionTranslations(id: number): Promise<EditionTranslation[]> {
  const c = db();
  if (!c) return [];
  const { data, error } = await c
    .from("translation_passages")
    .select("number, text, resource:translation_resources(code,name,language,translator,notes,source:data_sources(url))")
    .eq("surah_id", id)
    .order("resource_id")
    .order("number");
  if (error) return []; // table absente avant migration : on n'affiche rien
  const byCode = new Map<string, EditionTranslation>();
  for (const row of (data ?? []) as unknown as { number: number; text: string; resource: { code: string; name: string; language: string; translator: string | null; notes: string | null; source: { url: string } | null } }[]) {
    const r = row.resource;
    if (!byCode.has(r.code)) byCode.set(r.code, { resource: { code: r.code, name: r.name, language: r.language, translator: r.translator, notes: r.notes, source_url: r.source?.url ?? null }, passages: [] });
    byCode.get(r.code)!.passages.push({ number: row.number, text: row.text });
  }
  return [...byCode.values()];
}

export async function getVerseByRef(surah: number, ayah: number) {
  const c = db();
  if (!c) return null;
  const { data: verse } = await c.from("verses").select(VERSE_COLS).eq("surah_id", surah).eq("ayah", ayah).maybeSingle();
  if (!verse) return null;
  const v = verse as Verse;
  const [{ data: occ }, { data: neighbors }, { data: translations }] = await Promise.all([
    c.from("occurrences").select(OCC_COLS).eq("verse_id", v.id).order("position"),
    c.from("verses").select(VERSE_COLS).gte("id", v.id - 2).lte("id", v.id + 2).eq("surah_id", surah).order("id"),
    c.from("translations").select("text, resource:translation_resources(code,name,language,translator)").eq("verse_id", v.id),
  ]);
  const occurrences = (occ ?? []) as Occ[];
  const ids = occurrences.map((o) => o.id);
  const rootIds = [...new Set(occurrences.map((o) => o.root_id).filter(Boolean))] as number[];
  const wordIds = [...new Set(occurrences.map((o) => o.word_id).filter(Boolean))] as number[];
  const [{ data: morph }, { data: roots }, { data: words }] = await Promise.all([
    ids.length
      ? c.from("morphological_annotations").select("occurrence_id,segment,kind,form_ar,tag,features").in("occurrence_id", ids).order("occurrence_id").order("segment")
      : Promise.resolve({ data: [] }),
    rootIds.length ? c.from("roots").select("*").in("id", rootIds) : Promise.resolve({ data: [] }),
    wordIds.length ? c.from("words").select("*").in("id", wordIds) : Promise.resolve({ data: [] }),
  ]);
  return {
    verse: v,
    occurrences,
    morph: (morph ?? []) as Morph[],
    roots: new Map(((roots ?? []) as Root[]).map((r) => [r.id, r])),
    words: new Map(((words ?? []) as Word[]).map((w) => [w.id, w])),
    neighbors: (neighbors ?? []) as Verse[],
    translations: (translations ?? []) as unknown as { text: string; resource: { code: string; name: string; language: string; translator: string | null } }[],
  };
}

export async function getVersesByIds(ids: number[]): Promise<Verse[]> {
  const c = db();
  if (!c || !ids.length) return [];
  const { data } = await c.from("verses").select(VERSE_COLS).in("id", ids).order("id");
  return (data ?? []) as Verse[];
}

export async function getVersesByRefs(refs: { surah: number; ayah: number }[]) {
  const c = db();
  if (!c || !refs.length) return [];
  const out: { verse: Verse; occurrences: Occ[] }[] = [];
  for (const r of refs.slice(0, 6)) {
    const { data: v } = await c.from("verses").select(VERSE_COLS).eq("surah_id", r.surah).eq("ayah", r.ayah).maybeSingle();
    if (!v) continue;
    const { data: o } = await c.from("occurrences").select(OCC_COLS).eq("verse_id", (v as Verse).id).order("position");
    out.push({ verse: v as Verse, occurrences: (o ?? []) as Occ[] });
  }
  return out;
}

export async function getRoot(id: number): Promise<Root | null> {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("roots").select("*").eq("id", id).maybeSingle();
  return (data as Root) ?? null;
}

export async function getRootsByIds(ids: number[]): Promise<Root[]> {
  const c = db();
  if (!c || !ids.length) return [];
  const { data } = await c.from("roots").select("*").in("id", ids);
  return (data ?? []) as Root[];
}

export async function getRootDetails(id: number) {
  const c = db();
  if (!c) return null;
  const root = await getRoot(id);
  if (!root) return null;
  const [{ data: words }, { data: dist }, { data: co }] = await Promise.all([
    c.from("words").select("*").eq("root_id", id).order("occurrence_count", { ascending: false }),
    c.rpc("root_distribution", { p_root: id }, { get: true }),
    c.rpc("root_cooccurrences", { p_root: id, p_limit: 24 }, { get: true }),
  ]);
  return {
    root,
    words: (words ?? []) as Word[],
    distribution: (dist ?? []) as { surah_id: number; occurrences: number }[],
    cooccurrences: (co ?? []) as { root_id: number; root_ar: string; shared_verses: number; total_occurrences: number }[],
  };
}

export async function getRootPositions(id: number) {
  const c = db();
  if (!c) return [];
  return fetchAll<{ occurrence_id: number; surah_id: number; ayah: number; word_position: number; verse_word_count: number; surah_verse_count: number }>(
    (a, b) => c.rpc("root_positions", { p_root: id }, { get: true }).range(a, b),
    6000,
  );
}

export type OccurrenceRow = Occ & { verse: Pick<Verse, "id" | "surah_id" | "ayah" | "text_uthmani"> };

export async function getOccurrencesFor(kind: "root" | "word", id: number, page: number, pageSize = 20) {
  const c = db();
  if (!c) return { rows: [] as OccurrenceRow[], total: 0 };
  const from = (page - 1) * pageSize;
  const { data, count, error } = await c
    .from("occurrences")
    .select(`${OCC_COLS}, verse:verses(id,surah_id,ayah,text_uthmani)`, { count: "exact" })
    .eq(kind === "root" ? "root_id" : "word_id", id)
    .order("id")
    .range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: (data ?? []) as unknown as OccurrenceRow[], total: count ?? 0 };
}

export async function getWord(id: number) {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("words").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const word = data as Word;
  const [{ data: dist }, root] = await Promise.all([
    c.rpc("word_distribution", { p_word: id }, { get: true }),
    word.root_id ? getRoot(word.root_id) : Promise.resolve(null),
  ]);
  return { word, root, distribution: (dist ?? []) as { surah_id: number; occurrences: number }[] };
}

export async function getOccurrence(id: number) {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("occurrences").select(OCC_COLS).eq("id", id).maybeSingle();
  if (!data) return null;
  const occ = data as Occ;
  const sib = (col: "root_id" | "word_id", val: number | null, dir: "prev" | "next") =>
    val
      ? (dir === "prev"
          ? c.from("occurrences").select("id").eq(col, val).lt("id", id).order("id", { ascending: false }).limit(1)
          : c.from("occurrences").select("id").eq(col, val).gt("id", id).order("id").limit(1)
        ).maybeSingle()
      : Promise.resolve({ data: null });
  const [{ data: verse }, { data: morph }, rootPrev, rootNext, wordPrev, wordNext, rootRank, wordRank] = await Promise.all([
    c.from("verses").select(VERSE_COLS).eq("id", occ.verse_id).single(),
    c.from("morphological_annotations").select("occurrence_id,segment,kind,form_ar,tag,features").eq("occurrence_id", id).order("segment"),
    sib("root_id", occ.root_id, "prev"),
    sib("root_id", occ.root_id, "next"),
    sib("word_id", occ.word_id, "prev"),
    sib("word_id", occ.word_id, "next"),
    occ.root_id ? c.from("occurrences").select("id", { count: "exact", head: true }).eq("root_id", occ.root_id).lte("id", id) : Promise.resolve({ count: null }),
    occ.word_id ? c.from("occurrences").select("id", { count: "exact", head: true }).eq("word_id", occ.word_id).lte("id", id) : Promise.resolve({ count: null }),
  ]);
  const v = verse as Verse;
  const [{ data: context }, root, word] = await Promise.all([
    c.from("verses").select(VERSE_COLS).gte("id", v.id - 2).lte("id", v.id + 2).eq("surah_id", v.surah_id).order("id"),
    occ.root_id ? getRoot(occ.root_id) : Promise.resolve(null),
    occ.word_id ? c.from("words").select("*").eq("id", occ.word_id).maybeSingle().then((r) => r.data as Word | null) : Promise.resolve(null),
  ]);
  const { data: verseOcc } = await c.from("occurrences").select(OCC_COLS).eq("verse_id", v.id).order("position");
  return {
    occ,
    verse: v,
    verseOccurrences: (verseOcc ?? []) as Occ[],
    morph: (morph ?? []) as Morph[],
    context: (context ?? []) as Verse[],
    root,
    word,
    nav: {
      rootPrev: (rootPrev.data as { id: number } | null)?.id ?? null,
      rootNext: (rootNext.data as { id: number } | null)?.id ?? null,
      wordPrev: (wordPrev.data as { id: number } | null)?.id ?? null,
      wordNext: (wordNext.data as { id: number } | null)?.id ?? null,
      rootRank: rootRank.count ?? null,
      wordRank: wordRank.count ?? null,
    },
  };
}

export async function getCorpusStats() {
  const c = db();
  if (!c) return null;
  const { data } = await c.rpc("corpus_stats", {}, { get: true });
  return (data?.[0] ?? null) as null | { surahs: number; verses: number; occurrences: number; words: number; roots: number; morph: number };
}

export async function getDataSources() {
  const c = db();
  if (!c) return [];
  const { data } = await c.from("data_sources").select("*").order("id");
  return (data ?? []) as {
    id: number; slug: string; name: string; url: string; author: string | null; version: string | null;
    imported_at: string | null; license: string; reuse_terms: string; restrictions: string | null; notes: string | null;
  }[];
}

export async function topRoots(limit = 40) {
  const c = db();
  if (!c) return [];
  const { data } = await c.from("roots").select("id,root_ar,root_bw,occurrence_count,surah_count").order("occurrence_count", { ascending: false }).limit(limit);
  return (data ?? []) as Pick<Root, "id" | "root_ar" | "root_bw" | "occurrence_count" | "surah_count">[];
}

// ---------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------
export type SearchResult = {
  query: string;
  verseRef: { surah: number; ayah: number } | null;
  roots: Pick<Root, "id" | "root_ar" | "root_bw" | "occurrence_count">[];
  words: Pick<Word, "id" | "lemma_ar" | "pos" | "occurrence_count" | "root_id">[];
  forms: { id: number; form_search: string; occurrence_count: number }[];
  verses: Verse[];
  versesTotal: number;
  surahs: Pick<Surah, "id" | "name_ar" | "name_translit" | "name_en">[];
};

const escapeLike = (s: string) => s.replace(/[%_\\,()]/g, "");

export async function search(raw: string, versePage = 1): Promise<SearchResult> {
  const query = raw.trim().slice(0, 80);
  const empty: SearchResult = { query, verseRef: null, roots: [], words: [], forms: [], verses: [], versesTotal: 0, surahs: [] };
  const c = db();
  if (!c || !query) return empty;
  const verseRef = parseVerseRef(query);
  if (verseRef) return { ...empty, verseRef };

  if (!hasArabic(query)) {
    const q = escapeLike(query);
    const asRoot = /^[A-Za-z'$*<>&}{]{2,4}$/.test(query) ? buckwalterToArabic(query) : null;
    const [{ data: surahs }, rootsRes] = await Promise.all([
      c.from("surahs").select("id,name_ar,name_translit,name_en").or(`name_translit.ilike.%${q}%,name_en.ilike.%${q}%,name_fr.ilike.%${q}%`).limit(10),
      asRoot ? c.from("roots").select("id,root_ar,root_bw,occurrence_count").or(`root_bw.eq.${q},letters.eq.${asRoot}`).limit(5) : Promise.resolve({ data: [] }),
    ]);
    return { ...empty, surahs: (surahs ?? []) as SearchResult["surahs"], roots: (rootsRes.data ?? []) as SearchResult["roots"] };
  }

  const n = escapeLike(normalizeArabic(query));
  const letters = n.replace(/\s+/g, "");
  const pageSize = 20;
  const from = (versePage - 1) * pageSize;
  const [roots, words, forms, verses] = await Promise.all([
    letters.length >= 2 && letters.length <= 5
      ? c.from("roots").select("id,root_ar,root_bw,occurrence_count").or(`letters.eq.${letters},letters.eq.${letters.replace(/ا/g, "أ")}`).limit(5)
      : Promise.resolve({ data: [] }),
    c.from("words").select("id,lemma_ar,pos,occurrence_count,root_id").ilike("lemma_search", `%${n}%`).order("occurrence_count", { ascending: false }).limit(20),
    c.from("word_forms").select("id,form_search,occurrence_count").ilike("form_search", `${n}%`).order("occurrence_count", { ascending: false }).limit(20),
    c.from("verses").select(VERSE_COLS, { count: "exact" }).ilike("text_search", `%${n}%`).order("id").range(from, from + pageSize - 1),
  ]);
  return {
    ...empty,
    roots: (roots.data ?? []) as SearchResult["roots"],
    words: (words.data ?? []) as SearchResult["words"],
    forms: (forms.data ?? []) as SearchResult["forms"],
    verses: (verses.data ?? []) as Verse[],
    versesTotal: verses.count ?? 0,
  };
}

export async function getFormOccurrences(formId: number, page: number, pageSize = 20) {
  const c = db();
  if (!c) return { form: null, rows: [] as OccurrenceRow[], total: 0 };
  const from = (page - 1) * pageSize;
  const [{ data: form }, { data, count }] = await Promise.all([
    c.from("word_forms").select("id,form_search,occurrence_count").eq("id", formId).maybeSingle(),
    c.from("occurrences").select(`${OCC_COLS}, verse:verses(id,surah_id,ayah,text_uthmani)`, { count: "exact" }).eq("word_form_id", formId).order("id").range(from, from + pageSize - 1),
  ]);
  return { form: form as { id: number; form_search: string; occurrence_count: number } | null, rows: (data ?? []) as unknown as OccurrenceRow[], total: count ?? 0 };
}

export type RootDefinition = { source: string; headword: string | null; volume: number | null; page: string | null; text_ar: string };

// Article lexicographique (مقاييس اللغة) rattaché à la racine, s'il existe.
export async function getRootDefinition(rootId: number): Promise<RootDefinition | null> {
  const c = db();
  if (!c) return null;
  const { data } = await c.from("root_definitions").select("source,headword,volume,page,text_ar").eq("root_id", rootId).eq("source", "maqayis").maybeSingle();
  return (data as RootDefinition | null) ?? null;
}
