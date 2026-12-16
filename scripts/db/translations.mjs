// Import des traductions fournies dans data/sources/translations/.
//
// Format d'un fichier .tsv (UTF-8) :
//   # métadonnées « # clé: valeur » (code, langue, nom, traducteur, numérotation, licence, source, url, notes)
//   sourate<TAB>numéro<TAB>texte
//
// numérotation = « reference » : rattachement verset par verset (table translations) ;
// numérotation = « edition »   : numérotation propre à l'édition, conservée telle quelle
//                                (table translation_passages), sans alignement verset par verset.
// L'import est idempotent : une ressource déjà présente avec le même nombre de lignes est ignorée.
import fs from 'node:fs';
import path from 'node:path';

const REQUIRED = ['code', 'langue', 'nom', 'numérotation', 'licence', 'source', 'url'];

export function parseTranslationFile(content) {
  const meta = {};
  const rows = [];
  const errors = [];
  content.replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    if (line.startsWith('#')) {
      const m = line.match(/^#\s*([^:]+):\s*(.*)$/);
      if (m) meta[m[1].trim().toLowerCase()] = m[2].trim();
      return;
    }
    const [s, n, ...rest] = line.split('\t');
    const surah = Number(s), number = Number(n), text = rest.join('\t').trim();
    if (!Number.isInteger(surah) || surah < 1 || surah > 114 || !Number.isInteger(number) || number < 1 || !text) {
      errors.push(`ligne ${i + 1} invalide`);
      return;
    }
    rows.push({ surah, number, text });
  });
  for (const k of REQUIRED) if (!meta[k]) errors.push(`métadonnée manquante : ${k}`);
  if (meta['numérotation'] && !['reference', 'edition'].includes(meta['numérotation'])) errors.push('numérotation : « reference » ou « edition »');
  const seen = new Set();
  for (const r of rows) {
    const k = `${r.surah}:${r.number}`;
    if (seen.has(k)) errors.push(`doublon ${k}`);
    seen.add(k);
  }
  return { meta, rows, errors };
}

export async function importTranslations(client, rootDir, log) {
  const dir = path.join(rootDir, 'data/sources/translations');
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.tsv')).sort()) {
    const { meta, rows, errors } = parseTranslationFile(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (errors.length) { log(`traduction ${f} ignorée : ${errors.slice(0, 3).join(' ; ')}`); continue; }
    const byEdition = meta['numérotation'] === 'edition';
    const existing = await client.query(
      `select r.id, (select count(*) from public.translation_passages p where p.resource_id = r.id)
              + (select count(*) from public.translations t where t.resource_id = r.id) as n
         from public.translation_resources r where r.code = $1`, [meta.code]);
    if (existing.rows[0] && Number(existing.rows[0].n) === rows.length) { log(`traduction ${meta.code} déjà importée (${rows.length} lignes).`); continue; }

    await client.query('begin');
    try {
      if (existing.rows[0]) await client.query('delete from public.translation_resources where id = $1', [existing.rows[0].id]);
      const ds = await client.query(
        `insert into public.data_sources (slug, name, url, author, version, imported_at, license, reuse_terms, restrictions, notes)
         values ($1, $2, $3, $4, $5, now(), $6, $7, $8, $9)
         on conflict (slug) do update set imported_at = now(), notes = excluded.notes returning id`,
        [`traduction-${meta.code}`, meta.nom, meta.url, meta['traducteur'] ?? null, meta['édition'] ?? null, meta.licence,
         meta['réutilisation'] ?? 'Œuvre du domaine public : réutilisation libre, avec mention de la source.',
         meta['restrictions'] ?? null, meta['notes'] ?? `Source : ${meta.source}`]);
      const res = await client.query(
        `insert into public.translation_resources (code, language, name, translator, data_source_id, numbering, notes)
         values ($1, $2, $3, $4, $5, $6, $7) returning id`,
        [meta.code, meta.langue, meta.nom, meta['traducteur'] ?? null, ds.rows[0].id, meta['numérotation'], meta['notes'] ?? null]);
      const rid = res.rows[0].id;
      for (let i = 0; i < rows.length; i += 1000) {
        const chunk = rows.slice(i, i + 1000);
        const params = [];
        const values = chunk.map((r) => {
          params.push(rid, r.surah, r.number, r.text);
          const b = params.length - 4;
          return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4})`;
        }).join(',');
        if (byEdition) {
          await client.query(`insert into public.translation_passages (resource_id, surah_id, number, text) values ${values}`, params);
        } else {
          await client.query(
            `insert into public.translations (resource_id, verse_id, text)
             select x.r, v.id, x.t from (values ${values}) as x(r, s, n, t)
             join public.verses v on v.surah_id = x.s::smallint and v.ayah = x.n::smallint`, params);
        }
      }
      await client.query('commit');
      log(`traduction ${meta.code} importée : ${rows.length} lignes (${byEdition ? 'numérotation de l’édition' : 'alignée verset par verset'}).`);
    } catch (e) {
      await client.query('rollback');
      throw e;
    }
  }
}
