import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

// Clients anonymes, sans cookies, dont les requêtes passent par le cache de
// données de Next.js. Le corpus est immuable (cache long) ; les contenus
// éditoriaux publiés sont invalidés par tag lors des publications.
function cachedClient(revalidate: number, tags: string[]): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate, tags } }),
    },
  });
}

let corpus: SupabaseClient | null | undefined;
let content: SupabaseClient | null | undefined;

export function corpusDb() {
  if (corpus === undefined) corpus = cachedClient(60 * 60 * 24, ["corpus"]);
  return corpus;
}
export function contentDb() {
  if (content === undefined) content = cachedClient(300, ["content"]);
  return content;
}
