#!/usr/bin/env node
// Mise en place de la base Mathani :
//  1. applique les migrations SQL en attente (supabase/migrations, ordre alphabétique) ;
//  2. synchronise la liste des administrateurs (ADMIN_EMAILS) ;
//  3. importe le corpus de référence s'il est absent (ou si CORPUS_REIMPORT=1 sur base vide) ;
//  4. importe les traductions de data/sources/translations (si nouvelles ou modifiées) ;
//  5. exécute les données d'exemple idempotentes (supabase/seed).
// Exécuté automatiquement avant `next build` (Vercel) ; sans DATABASE_URL, il ne fait rien.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { buildCorpus, ROOT_DIR, normalizeArabic, bw2ar } from '../corpus/parse.mjs';
import { importTranslations } from './translations.mjs';
import { importNarrations } from './narrations.mjs';
import { importDefinitions } from './definitions.mjs';

const args = new Set(process.argv.slice(2));
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;

if (!url) {
  console.log('[db] Aucune DATABASE_URL : étape base de données ignorée.');
  process.exit(0);
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const client = new pg.Client({
  connectionString: url.replace(/[?&]sslmode=[^&]+/, ''),
  ssl: isLocal ? false : { rejectUnauthorized: false },
  application_name: 'mathani-setup',
});

const log = (...a) => console.log('[db]', ...a);

async function migrate() {
  await client.query(`create schema if not exists internal;
    create table if not exists internal.schema_migrations (name text primary key, applied_at timestamptz not null default now());`);
  const dir = path.join(ROOT_DIR, 'supabase/migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const { rows } = await client.query('select name from internal.schema_migrations');
  const done = new Set(rows.map((r) => r.name));
  for (const f of files) {
    if (done.has(f)) continue;
    log('migration', f);
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await client.query('begin');
    try {
      await client.query(sql);
      await client.query('insert into internal.schema_migrations (name) values ($1)', [f]);
      await client.query('commit');
    } catch (e) {
      await client.query('rollback');
      throw new Error(`Échec de la migration ${f} : ${e.message}`);
    }
  }
}

async function syncAdmins() {
  const emails = (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!emails.length) return;
  await client.query(
    `insert into internal.settings (key, value) values ('admin_emails', $1)
     on conflict (key) do update set value = excluded.value`, [emails.join(',')]);
  const r = await client.query(
    `update public.profiles p set role = 'admin' from auth.users u
     where u.id = p.id and lower(u.email) = any($1) and p.role <> 'admin'`, [emails]);
  log(`administrateurs configurés : ${emails.length} adresse(s), ${r.rowCount} profil(s) promu(s)`);
}

async function insertBatch(table, cols, rows, batch = 2000, extra = '') {
  for (let i = 0; i < rows.length; i += batch) {
    const chunk = rows.slice(i, i + batch);
    const params = [];
    const values = chunk.map((r) => '(' + r.map((v) => { params.push(v); return '$' + params.length; }).join(',') + ')').join(',');
    await client.query(`insert into ${table} (${cols.join(',')}) values ${values} ${extra}`, params);
  }
}

function spacedRoot(bw) {
  return [...bw2ar(bw)].join(' ');
}

async function importCorpus() {
  const { rows: [{ n }] } = await client.query('select count(*)::int as n from public.verses');
  if (n > 0) { log(`corpus déjà présent (${n} versets) : import ignoré.`); return; }

  log('analyse des sources…');
  const c = buildCorpus();
  if (c.verses.length !== 6236) throw new Error(`Nombre de versets inattendu : ${c.verses.length}`);
  const hard = c.issues.filter((i) => i.reason !== 'form-diff');
  if (hard.length) throw new Error(`Alignement Tanzil/QAC incomplet : ${JSON.stringify(hard.slice(0, 5))}`);

  await client.query('begin');
  try {
    await client.query("select set_config('mathani.corpus_import', 'on', true)");
    const today = new Date().toISOString();
    const ds = await client.query(`insert into public.data_sources (slug, name, url, author, version, imported_at, license, reuse_terms, restrictions, notes) values
      ('tanzil-uthmani', 'Tanzil — texte coranique uthmani', 'https://tanzil.net/', 'Tanzil Project', '1.1 (février 2021)', $1,
       'Tanzil Terms of Use (CC BY 3.0 avec interdiction de modification)',
       'Copie et diffusion de copies verbatim autorisées ; usage dans tout site ou application à condition de citer Tanzil et de faire un lien vers tanzil.net.',
       'Modification du texte interdite. Le bloc de copyright doit être conservé.',
       'Fichier verbatim : data/sources/tanzil/quran-uthmani.txt (signes de pause, sajda et tatweel inclus).'),
      ('tanzil-simple-clean', 'Tanzil — texte simple (clean)', 'https://tanzil.net/', 'Tanzil Project', '1.1 (février 2021)', $1,
       'Tanzil Terms of Use', 'Identiques au texte uthmani.', 'Utilisé uniquement pour la recherche.', 'data/sources/tanzil/quran-simple-clean.txt'),
      ('tanzil-metadata', 'Tanzil — métadonnées du Coran', 'https://tanzil.net/docs/quran_metadata', 'Tanzil Project', '1.0', $1,
       'CC BY', 'Réutilisation avec attribution.', null, 'Noms des sourates, ordre de révélation, juz, hizb, pages, sajdas.'),
      ('qac-morphology', 'Quranic Arabic Corpus — morphologie', 'https://corpus.quran.com/', 'Kais Dukes (University of Leeds)', '0.4', $1,
       'GNU General Public License',
       'Utilisable dans tout site ou application à condition d''indiquer la source (Quranic Arabic Corpus) et de faire un lien vers corpus.quran.com.',
       'Copies verbatim uniquement : le fichier n''est pas modifié ; les translittérations Buckwalter sont converties en arabe à l''affichage.',
       'Fichier verbatim : data/sources/qac/quranic-corpus-morphology-0.4.txt. Le Treebank syntaxique n''est pas importé en V1.')
      returning id, slug`, [today]);
    const dsId = Object.fromEntries(ds.rows.map((r) => [r.slug, r.id]));
    const tv = await client.query(`insert into public.quran_text_versions (code, data_source_id, script, description, is_reference)
      values ('tanzil-uthmani-1.1', $1, 'uthmani', 'Texte de référence (Hafs ʿan ʿĀṣim), Tanzil 1.1', true) returning id`, [dsId['tanzil-uthmani']]);
    const textVersionId = tv.rows[0].id;

    // Sourates
    const wordsPerSurah = new Map();
    for (const v of c.verses) wordsPerSurah.set(v.surah, (wordsPerSurah.get(v.surah) || 0) + v.word_count);
    await insertBatch('public.surahs', ['id', 'name_ar', 'name_translit', 'name_en', 'revelation_type', 'revelation_order', 'verse_count', 'word_count', 'rukus', 'first_verse_id'],
      c.meta.suras.map((s) => [s.index, s.name, s.tname, s.ename, s.type, s.order, s.ayas, wordsPerSurah.get(s.index), s.rukus, s.start + 1]));

    // Versets (+ juz, hizb, page, sajda)
    const keyOf = (s, a) => s * 1000 + a;
    const rangeIndex = (marks) => { const arr = marks.map((m) => keyOf(m.sura, m.aya)); return (k) => { let lo = 0; for (let i = 0; i < arr.length; i++) if (arr[i] <= k) lo = i; return lo + 1; }; };
    const juzOf = rangeIndex(c.meta.juzs), quarterOf = rangeIndex(c.meta.quarters), pageOf = rangeIndex(c.meta.pages);
    const sajda = new Map(c.meta.sajdas.map((s) => [keyOf(s.sura, s.aya), s.type]));
    await insertBatch('public.verses', ['id', 'surah_id', 'ayah', 'text_uthmani', 'text_clean', 'text_search', 'basmala_prefix', 'word_count', 'juz', 'hizb_quarter', 'page', 'sajda', 'text_version_id'],
      c.verses.map((v, i) => {
        const k = keyOf(v.surah, v.ayah);
        return [i + 1, v.surah, v.ayah, v.text, v.cleanText, normalizeArabic(v.cleanText), v.basmala_prefix, v.word_count, juzOf(k), quarterOf(k), pageOf(k), sajda.get(k) ?? null, textVersionId];
      }), 1000);
    log('versets :', c.verses.length);

    // Racines
    const rootBW = [...new Set(c.words.map((w) => w.root_bw).filter(Boolean))].sort();
    const rootRes = [];
    for (let i = 0; i < rootBW.length; i += 1000) {
      const chunk = rootBW.slice(i, i + 1000);
      const params = []; const vals = chunk.map((bw) => { params.push(spacedRoot(bw), bw, bw2ar(bw)); const k = params.length; return `($${k - 2},$${k - 1},$${k})`; });
      const r = await client.query(`insert into public.roots (root_ar, root_bw, letters) values ${vals.join(',')} returning id, root_bw`, params);
      rootRes.push(...r.rows);
    }
    const rootId = new Map(rootRes.map((r) => [r.root_bw, r.id]));
    log('racines :', rootId.size);

    // Lemmes (words)
    const lemmaKey = (w) => `${w.lemma_bw}\u0000${w.pos}`;
    const lemmas = new Map();
    for (const w of c.words) {
      if (!w.lemma_bw) continue;
      const k = lemmaKey(w);
      if (!lemmas.has(k)) lemmas.set(k, { bw: w.lemma_bw, pos: w.pos, root: w.root_bw });
    }
    const lemmaRows = [...lemmas.entries()];
    const lemmaId = new Map();
    for (let i = 0; i < lemmaRows.length; i += 1000) {
      const chunk = lemmaRows.slice(i, i + 1000);
      const params = []; const vals = chunk.map(([, l]) => {
        const ar = bw2ar(l.bw);
        params.push(ar, l.bw, l.root ? rootId.get(l.root) : null, l.pos, normalizeArabic(ar));
        const k = params.length; return `($${k - 4},$${k - 3},$${k - 2},$${k - 1},$${k})`;
      });
      const r = await client.query(`insert into public.words (lemma_ar, lemma_bw, root_id, pos, lemma_search) values ${vals.join(',')} returning id, lemma_bw, pos`, params);
      for (const row of r.rows) lemmaId.set(`${row.lemma_bw}\u0000${row.pos}`, row.id);
    }
    log('lemmes :', lemmaId.size);

    // Formes
    const forms = [...new Set(c.words.map((w) => w.normalized))];
    const formId = new Map();
    for (let i = 0; i < forms.length; i += 2000) {
      const chunk = forms.slice(i, i + 2000);
      const params = []; const vals = chunk.map((f) => { params.push(f); return `($${params.length})`; });
      const r = await client.query(`insert into public.word_forms (form_search) values ${vals.join(',')} returning id, form_search`, params);
      for (const row of r.rows) formId.set(row.form_search, row.id);
    }
    log('formes :', formId.size);

    // Occurrences
    const verseIdOf = new Map(c.verses.map((v, i) => [keyOf(v.surah, v.ayah), i + 1]));
    await insertBatch('public.occurrences', ['id', 'verse_id', 'position', 'text', 'trailing_marks', 'word_form_id', 'word_id', 'root_id', 'pos', 'qac_location', 'qac_match'],
      c.words.map((w) => [w.global_index, verseIdOf.get(keyOf(w.surah, w.ayah)), w.position, w.text, w.trailing_marks ?? null, formId.get(w.normalized),
        w.lemma_bw ? lemmaId.get(lemmaKey(w)) : null, w.root_bw ? rootId.get(w.root_bw) : null, w.pos, `${w.surah}:${w.ayah}:${w.qac_word}`, w.qac_match]), 3000);
    log('occurrences :', c.words.length);

    // Annotations morphologiques (un segment QAC peut être partagé par deux tokens « partial » : rattaché au premier)
    const morph = [];
    const seen = new Set();
    for (const w of c.words) {
      const k = `${w.surah}:${w.ayah}:${w.qac_word}`;
      if (seen.has(k)) continue;
      seen.add(k);
      for (const sg of w.segments) {
        const { kind, ...feat } = sg.f;
        morph.push([w.global_index, sg.seg, kind, sg.form, sg.formBW, sg.tag, JSON.stringify(feat), sg.raw, dsId['qac-morphology']]);
      }
    }
    await insertBatch('public.morphological_annotations', ['occurrence_id', 'segment', 'kind', 'form_ar', 'form_bw', 'tag', 'features', 'raw', 'data_source_id'], morph, 3000);
    log('segments morphologiques :', morph.length);

    // Agrégats
    await client.query(`
      update public.roots r set occurrence_count = x.n, surah_count = x.s from (
        select o.root_id, count(*) n, count(distinct v.surah_id) s from public.occurrences o join public.verses v on v.id = o.verse_id
        where o.root_id is not null group by o.root_id) x where x.root_id = r.id;
      update public.roots r set lemma_count = x.n from (select root_id, count(*) n from public.words where root_id is not null group by root_id) x where x.root_id = r.id;
      update public.words w set occurrence_count = x.n from (select word_id, count(*) n from public.occurrences where word_id is not null group by word_id) x where x.word_id = w.id;
      update public.word_forms f set occurrence_count = x.n from (select word_form_id, count(*) n from public.occurrences group by word_form_id) x where x.word_form_id = f.id;
    `);
    await client.query('commit');
    log('import du corpus terminé.');
  } catch (e) {
    await client.query('rollback');
    throw e;
  }
}

// Données d'exemple idempotentes (exécutées après l'import du corpus)
async function seeds() {
  const dir = path.join(ROOT_DIR, 'supabase/seed');
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    await client.query(fs.readFileSync(path.join(dir, f), 'utf8'));
    log('seed', f);
  }
}

try {
  await client.connect();
  await migrate();
  if (!args.has('--migrate-only')) {
    await syncAdmins();
    await importCorpus();
    await importTranslations(client, ROOT_DIR, log);
    await importNarrations(client, ROOT_DIR, log);
    await importDefinitions(client, ROOT_DIR, log);
    if (process.env.SKIP_SEED !== '1') await seeds();
    await client.query('analyze');
  }
  log('base prête.');
} catch (e) {
  console.error('[db] ERREUR :', e.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
