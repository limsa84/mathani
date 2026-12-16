import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { contentDb } from "@/lib/supabase/public";
import type { ContentStatus, Layer, ValidationLevel, VerificationStatus } from "@/lib/labels";

export type Category = { id: number; slug: string; name: string; description: string | null; sort: number };

export type DiscoverySummary = {
  id: number;
  slug: string;
  title: string;
  question: string;
  summary: string | null;
  validation_level: ValidationLevel;
  status: ContentStatus;
  featured: boolean;
  featured_rank: number | null;
  published_at: string | null;
  updated_at: string;
  category: Pick<Category, "slug" | "name"> | null;
};

export type DiscoveryLink = {
  id: number;
  role: string | null;
  note: string | null;
  sort: number;
  verse: { id: number; surah_id: number; ayah: number; text_uthmani: string; basmala_prefix: boolean } | null;
  root: { id: number; root_ar: string; root_bw: string; occurrence_count: number } | null;
  word: { id: number; lemma_ar: string; pos: string | null; occurrence_count: number; root_id: number | null } | null;
  occurrence: { id: number; text: string; position: number; verse: { id: number; surah_id: number; ayah: number; text_uthmani: string; basmala_prefix: boolean } } | null;
  narration: { id: number; title: string | null; text_ar: string; text_fr: string | null; imam_id: number | null } | null;
};

export type Discovery = DiscoverySummary & {
  first_observations: string | null;
  body: string | null;
  relation_explanation: string | null;
  documentary_justification: string | null;
  limits: string | null;
  visualization: { type?: string; root_id?: number } | null;
  links: DiscoveryLink[];
  edges: { id: number; from_link_id: number; to_link_id: number; label: string | null; relation_type: string | null }[];
  sources: { id: number; citation: string | null; note: string | null; source: { id: number; title: string; author: string | null; url: string | null } | null; data_source: { id: number; name: string; url: string } | null }[];
};

const SUMMARY_COLS = "id,slug,title,question,summary,validation_level,status,featured,featured_rank,published_at,updated_at,category:discovery_categories(slug,name)";
const VERSE_EMBED = "id,surah_id,ayah,text_uthmani,basmala_prefix";
const LINK_COLS = `id,role,note,sort,verse:verses(${VERSE_EMBED}),root:roots(id,root_ar,root_bw,occurrence_count),word:words(id,lemma_ar,pos,occurrence_count,root_id),occurrence:occurrences(id,text,position,verse:verses(${VERSE_EMBED})),narration:narrations(id,title,text_ar,text_fr,imam_id)`;

const pub = () => contentDb();

export async function getCategories(c: SupabaseClient | null = pub()): Promise<Category[]> {
  if (!c) return [];
  const { data } = await c.from("discovery_categories").select("*").order("sort");
  return (data ?? []) as Category[];
}

export async function getPublishedDiscoveries(opts: { category?: string; featured?: boolean; limit?: number } = {}) {
  const c = pub();
  if (!c) return [];
  let q = c.from("discoveries").select(SUMMARY_COLS).eq("status", "publie");
  if (opts.featured) q = q.eq("featured", true).order("featured_rank", { ascending: true, nullsFirst: false });
  q = q.order("published_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  let rows = (data ?? []) as unknown as DiscoverySummary[];
  if (opts.category) rows = rows.filter((d) => d.category?.slug === opts.category);
  return rows;
}

export async function getDiscovery(slug: string, c: SupabaseClient | null = pub(), byId?: number): Promise<Discovery | null> {
  if (!c) return null;
  const base = c.from("discoveries").select(`*, category:discovery_categories(slug,name)`);
  const { data } = await (byId ? base.eq("id", byId) : base.eq("slug", slug)).maybeSingle();
  if (!data) return null;
  const d = data as unknown as Discovery;
  const [{ data: links }, { data: edges }, { data: sources }] = await Promise.all([
    c.from("discovery_links").select(LINK_COLS).eq("discovery_id", d.id).order("sort").order("id"),
    c.from("discovery_edges").select("id,from_link_id,to_link_id,label,relation_type").eq("discovery_id", d.id),
    c.from("discovery_sources").select("id,citation,note,source:sources(id,title,author,url),data_source:data_sources(id,name,url)").eq("discovery_id", d.id),
  ]);
  d.links = (links ?? []) as unknown as DiscoveryLink[];
  d.edges = (edges ?? []) as Discovery["edges"];
  d.sources = (sources ?? []) as unknown as Discovery["sources"];
  return d;
}

export async function discoveriesLinkedTo(kind: "verse" | "root" | "word" | "occurrence" | "narration", id: number) {
  const c = pub();
  if (!c) return [];
  const col = `${kind}_id`;
  const { data } = await c.from("discovery_links").select(`discovery:discoveries(${SUMMARY_COLS})`).eq(col, id).limit(30);
  const seen = new Set<number>();
  const out: DiscoverySummary[] = [];
  for (const row of (data ?? []) as unknown as { discovery: DiscoverySummary | null }[]) {
    if (row.discovery && row.discovery.status === "publie" && !seen.has(row.discovery.id)) {
      seen.add(row.discovery.id);
      out.push(row.discovery);
    }
  }
  return out;
}

// ---------------------------------------------------------------------
// Bibliothèque exégétique
// ---------------------------------------------------------------------
export type Imam = { id: number; name_ar: string; name_fr: string; title_ar: string | null; title_fr: string | null };
export type Source = { id: number; title: string; title_ar: string | null; author: string | null; author_ar: string | null; editor: string | null; edition: string | null; year: string | null; url: string | null; description: string | null; status: ContentStatus };
export type NarrationSummary = {
  id: number;
  external_ref: string | null;
  title: string | null;
  text_ar: string;
  text_fr: string | null;
  imam_id: number | null;
  layers: Layer[];
  verification_status: VerificationStatus;
  status: ContentStatus;
  volume: string | null;
  page: string | null;
  number: string | null;
  source: Pick<Source, "id" | "title" | "author"> | null;
};
export type Narration = NarrationSummary & {
  chapter: string | null;
  chain_text: string | null;
  editorial_explanation: string | null;
  researcher_interpretation: string | null;
  authenticity_assessment: string | null;
  variants: { id: number; text_ar: string; text_fr: string | null; volume: string | null; page: string | null; notes: string | null; source: Pick<Source, "id" | "title"> | null }[];
  chain: { position: number; link_note: string | null; narrator: { id: number; name_ar: string; name_fr: string | null; reliability_label: string | null } }[];
  verseLinks: { id: number; layer: Layer | null; note: string | null; verse: { id: number; surah_id: number; ayah: number; text_uthmani: string; basmala_prefix: boolean }; occurrence: { id: number; text: string } | null; word: { id: number; lemma_ar: string } | null }[];
};

const NARR_SUMMARY = "id,title,text_ar,text_fr,imam_id,layers,verification_status,status,volume,page,number,external_ref,source:sources(id,title,author)";

export async function getImams(c: SupabaseClient | null = pub()): Promise<Imam[]> {
  if (!c) return [];
  const { data } = await c.from("imams").select("*").order("id");
  return (data ?? []) as Imam[];
}

export const NARRATIONS_PAGE_SIZE = 40;

export async function getPublishedNarrations(opts: { imam?: number; layer?: string; page?: number } = {}) {
  const c = pub();
  if (!c) return { items: [] as NarrationSummary[], total: 0 };
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * NARRATIONS_PAGE_SIZE;
  let q = c.from("narrations").select(NARR_SUMMARY, { count: "exact" }).eq("status", "publie")
    .order("id", { ascending: false }).range(from, from + NARRATIONS_PAGE_SIZE - 1);
  if (opts.imam) q = q.eq("imam_id", opts.imam);
  if (opts.layer) q = q.contains("layers", [opts.layer]);
  const { data, count } = await q;
  return { items: (data ?? []) as unknown as NarrationSummary[], total: count ?? 0 };
}

export async function getNarration(id: number, c: SupabaseClient | null = pub()): Promise<Narration | null> {
  if (!c) return null;
  const { data } = await c.from("narrations").select(`*, source:sources(id,title,author)`).eq("id", id).maybeSingle();
  if (!data) return null;
  const n = data as unknown as Narration;
  const [{ data: variants }, { data: chain }, { data: links }] = await Promise.all([
    c.from("narration_variants").select("id,text_ar,text_fr,volume,page,notes,source:sources(id,title)").eq("narration_id", id).order("id"),
    c.from("chains_of_transmission").select("position,link_note,narrator:narrators(id,name_ar,name_fr,reliability_label)").eq("narration_id", id).order("position"),
    c.from("verse_narrations").select(`id,layer,note,verse:verses(${VERSE_EMBED}),occurrence:occurrences(id,text),word:words(id,lemma_ar)`).eq("narration_id", id).order("verse_id"),
  ]);
  n.variants = (variants ?? []) as unknown as Narration["variants"];
  n.chain = (chain ?? []) as unknown as Narration["chain"];
  n.verseLinks = (links ?? []) as unknown as Narration["verseLinks"];
  return n;
}

export async function narrationsForVerse(verseId: number) {
  const c = pub();
  if (!c) return [];
  const { data } = await c.from("verse_narrations").select(`id,layer,note,occurrence_id,narration:narrations!inner(${NARR_SUMMARY})`)
    .eq("verse_id", verseId).eq("narration.status", "publie").limit(300);
  return ((data ?? []) as unknown as { id: number; layer: Layer | null; note: string | null; occurrence_id: number | null; narration: NarrationSummary | null }[])
    .filter((r) => r.narration && r.narration.status === "publie");
}

export async function getPublishedSources() {
  const c = pub();
  if (!c) return [];
  const { data } = await c.from("sources").select("*").eq("status", "publie").order("title");
  return (data ?? []) as Source[];
}

export async function contextualAnalysesFor(occurrenceId: number) {
  const c = pub();
  if (!c) return [];
  const { data } = await c.from("contextual_analyses").select("id,contextual_meaning,discourse_function,grammatical_note,research_notes,validation_level").eq("occurrence_id", occurrenceId).eq("status", "publie");
  return (data ?? []) as { id: number; contextual_meaning: string | null; discourse_function: string | null; grammatical_note: string | null; research_notes: string | null; validation_level: ValidationLevel }[];
}

export async function relationsForRoot(rootId: number) {
  const c = pub();
  if (!c) return [];
  const { data } = await c
    .from("word_relations")
    .select("id,relation_type,description,validation_level,from_root:roots!word_relations_from_root_id_fkey(id,root_ar),to_root:roots!word_relations_to_root_id_fkey(id,root_ar)")
    .eq("status", "publie")
    .or(`from_root_id.eq.${rootId},to_root_id.eq.${rootId}`);
  return (data ?? []) as unknown as { id: number; relation_type: string; description: string | null; validation_level: ValidationLevel; from_root: { id: number; root_ar: string }; to_root: { id: number; root_ar: string } }[];
}

// ---------------------------------------------------------------------
// Parcours
// ---------------------------------------------------------------------
export type PathSummary = { id: number; slug: string; title: string; summary: string | null; format: string | null; status: ContentStatus; featured: boolean };
export type PathStep = {
  id: number; position: number; title: string; body: string | null; visualization: string | null;
  verse: { id: number; surah_id: number; ayah: number; text_uthmani: string; basmala_prefix: boolean } | null;
  root: { id: number; root_ar: string; occurrence_count: number } | null;
  word: { id: number; lemma_ar: string; occurrence_count: number } | null;
  discovery: { id: number; slug: string; title: string; question: string; status: ContentStatus } | null;
  narration: { id: number; title: string | null; text_ar: string; status: ContentStatus } | null;
};

export async function getPublishedPaths(limit?: number) {
  const c = pub();
  if (!c) return [];
  let q = c.from("learning_paths").select("id,slug,title,summary,format,status,featured").eq("status", "publie").order("featured", { ascending: false }).order("id");
  if (limit) q = q.limit(limit);
  const { data } = await q;
  return (data ?? []) as PathSummary[];
}

export async function getPath(slug: string, c: SupabaseClient | null = pub(), byId?: number) {
  if (!c) return null;
  const base = c.from("learning_paths").select("id,slug,title,summary,format,status,featured");
  const { data } = await (byId ? base.eq("id", byId) : base.eq("slug", slug)).maybeSingle();
  if (!data) return null;
  const { data: steps } = await c
    .from("learning_path_steps")
    .select(`id,position,title,body,visualization,verse:verses(${VERSE_EMBED}),root:roots(id,root_ar,occurrence_count),word:words(id,lemma_ar,occurrence_count),discovery:discoveries(id,slug,title,question,status),narration:narrations(id,title,text_ar,status)`)
    .eq("path_id", (data as PathSummary).id)
    .order("position");
  return { path: data as PathSummary, steps: (steps ?? []) as unknown as PathStep[] };
}
