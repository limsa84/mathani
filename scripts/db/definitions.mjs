// Import des articles de مقاييس اللغة (Ibn Fāris, m. 395 H, domaine public) rattachés aux racines du corpus.
// Fichier : data/sources/maqayis/maqayis.jsonl — { root_bw, headword, vol, page, text }
// Le texte est repris tel que publié par Bab el-Madina ; l'import n'est rejoué que si le fichier change.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export async function importDefinitions(client, rootDir, log) {
  const file = path.join(rootDir, 'data/sources/maqayis/maqayis.jsonl');
  if (!fs.existsSync(file)) return;
  const raw = fs.readFileSync(file);
  const digest = crypto.createHash('sha256').update(raw).digest('hex');
  const seen = await client.query("select value from internal.settings where key = 'maqayis_data_hash'");
  if (seen.rows[0]?.value === digest) { log('définitions مقاييس اللغة à jour.'); return; }
  const rows = raw.toString('utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
  const { rows: roots } = await client.query('select id, root_bw from public.roots');
  const rootId = new Map(roots.map((r) => [r.root_bw, r.id]));
  await client.query('begin');
  try {
    await client.query(
      `insert into public.data_sources (slug, name, url, author, imported_at, license, reuse_terms, notes)
       values ('maqayis-al-lugha', 'Ibn Fāris — مقاييس اللغة', 'https://babelmadina.com/qawamis', 'Ibn Fāris (m. 395 H)', now(),
               'Domaine public (texte classique), numérisation Bab el-Madina', 'Citation de l’ouvrage, du volume et de la page.',
               'Article rattaché à la racine du corpus par les noms de lettres en tête d’article (ex. الحاء والواو والراء).')
       on conflict (slug) do update set imported_at = now()`);
    let n = 0;
    for (const r of rows) {
      const id = rootId.get(r.root_bw);
      if (!id) continue;
      await client.query(
        `insert into public.root_definitions (root_id, source, headword, volume, page, text_ar)
         values ($1, 'maqayis', $2, $3, $4, $5)
         on conflict (root_id, source) do update set headword = excluded.headword, volume = excluded.volume,
           page = excluded.page, text_ar = excluded.text_ar`,
        [id, r.headword ?? null, r.vol ?? null, r.page != null ? String(r.page) : null, r.text]);
      n++;
    }
    await client.query(
      "insert into internal.settings (key, value) values ('maqayis_data_hash', $1) on conflict (key) do update set value = excluded.value",
      [digest]);
    await client.query('commit');
    log(`définitions مقاييس اللغة importées : ${n} racines.`);
  } catch (e) {
    await client.query('rollback');
    throw e;
  }
}
