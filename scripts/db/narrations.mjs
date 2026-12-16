// Import des narrations extraites de Bab el-Madina (data/sources/babelmadina/).
//
// Fichiers :
//   books.json            [{ b, ar, by, d }]                 ouvrages
//   narrators.jsonl       { p, name, cls, lbl, verdict, src } narrateurs et jugements (rijal)
//   narrations-*.jsonl    { b, h, n, bab, ch, vol, page, t, chain:[{p,s,l,k,alt}], v:[[sourate, verset]] }
//
// Règles (décidées par le responsable du projet) :
//   - texte arabe repris tel quel ; référence complète (ouvrage, volume, page, chapitre, numéro) ;
//   - Imam déduit de l'isnād (scripts/db/imam.mjs), signalé « à vérifier » ;
//   - publiée seulement si chaque maillon de la chaîne est identifié sans ambiguïté et jugé ثقة,
//     et si un Imam est identifié dans le texte ;
//     sinon statut « à vérifier ». L'évaluation est calculée et présentée comme telle.
// Idempotent : les narrations déjà présentes (external_ref) ne sont ni recréées ni modifiées.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { deduceImam } from './imam.mjs';

const readJsonl = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));

export function assessChain(chain, narrators) {
  const links = chain ?? [];
  const identified = links.length > 0 && links.every((c) => c.k === 'r' && c.p > 0 && !(c.alt && c.alt.length));
  const judged = links.map((c) => narrators.get(c.p));
  const allThiqa = identified && judged.every((n) => n && typeof n.cls === 'string' && n.cls.startsWith('thiqa'));
  let text;
  if (allThiqa) {
    text = `Chaîne de ${links.length} narrateurs, tous identifiés et jugés ثقة dans les ouvrages de rijāl (selon Bab el-Madina). `
      + 'Évaluation calculée d’après les jugements des narrateurs ; elle n’est pas attribuée à un savant.';
  } else {
    const parts = [];
    const unknown = links.filter((c) => !(c.k === 'r' && c.p > 0) || (c.alt && c.alt.length)).length;
    if (!links.length) parts.push('chaîne non analysée');
    if (unknown) parts.push(`${unknown} maillon(s) non identifié(s) ou ambigu(s)`);
    const weak = judged.filter((n) => n && !(typeof n.cls === 'string' && n.cls.startsWith('thiqa')))
      .map((n) => `${n.name} (${n.lbl || 'sans jugement'})`);
    if (weak.length) parts.push(`narrateur(s) non jugé(s) ثقة : ${weak.join('، ')}`);
    text = `Chaîne non validée automatiquement : ${parts.join(' ; ')}. Évaluation calculée d’après les jugements des narrateurs (Bab el-Madina) ; à vérifier.`;
  }
  return { publish: allThiqa, text };
}

// Recalcul de l'Imam déduit quand les règles évoluent (seulement là où aucun Imam n'est renseigné).
const IMAM_RULES_VERSION = 'babelmadina_imam_v3';
const NO_IMAM = ' Aucun Imam identifié dans le texte : narration non publiée automatiquement.';
async function refreshImams(client, log) {
  const done = await client.query('select 1 from internal.settings where key = $1', [IMAM_RULES_VERSION]);
  if (done.rowCount) return;
  const { rows } = await client.query(
    "select id, text_ar from public.narrations where external_ref like 'babelmadina:%' and imam_id is null");
  const upd = rows.map((r) => [r.id, deduceImam(r.text_ar)]).filter(([, i]) => i);
  for (let i = 0; i < upd.length; i += 1000) {
    const part = upd.slice(i, i + 1000);
    await client.query(
      `update public.narrations n set imam_id = v.imam,
         editorial_explanation = coalesce(n.editorial_explanation, 'Imam déduit automatiquement de l’isnād et du début du texte — à vérifier.')
       from (select unnest($1::bigint[]) as id, unnest($2::smallint[]) as imam) v where n.id = v.id`,
      [part.map((x) => x[0]), part.map((x) => x[1])]);
  }
  // Une narration n'est publiée automatiquement que si un Imam est identifié dans le texte.
  const demoted = await client.query(
    `update public.narrations set status = 'a_verifier', verification_status = 'a_verifier',
       authenticity_assessment = authenticity_assessment || $1
     where external_ref like 'babelmadina:%' and status = 'publie' and imam_id is null`, [NO_IMAM]);
  if (demoted.rowCount) log(`${demoted.rowCount} narrations sans Imam identifié repassées « à vérifier ».`);
  await client.query('insert into internal.settings (key, value) values ($1, now()::text) on conflict (key) do nothing', [IMAM_RULES_VERSION]);
  if (rows.length) log(`Imam déduit pour ${upd.length} narrations supplémentaires.`);
}

export async function importNarrations(client, rootDir, log) {
  const dir = path.join(rootDir, 'data/sources/babelmadina');
  if (!fs.existsSync(path.join(dir, 'books.json'))) return;
  const files = fs.readdirSync(dir).filter((f) => /^narrations-.*\.jsonl$/.test(f)).sort();
  await refreshImams(client, log);
  // Empreinte des fichiers : l'import n'est rejoué que si les données ont changé.
  const hash = crypto.createHash('sha256');
  for (const f of ['books.json', 'narrators.jsonl', ...files]) hash.update(fs.readFileSync(path.join(dir, f)));
  const digest = hash.digest('hex');
  const seen = await client.query("select value from internal.settings where key = 'babelmadina_data_hash'");
  if (seen.rows[0]?.value === digest) { log('narrations Bab el-Madina à jour.'); return; }
  const items = files.flatMap((f) => readJsonl(path.join(dir, f)));

  const books = JSON.parse(fs.readFileSync(path.join(dir, 'books.json'), 'utf8'));
  const narrators = new Map(readJsonl(path.join(dir, 'narrators.jsonl')).map((n) => [n.p, n]));
  const { rows: vrows } = await client.query('select id, surah_id, ayah from public.verses');
  const verseId = new Map(vrows.map((r) => [`${r.surah_id}:${r.ayah}`, r.id]));

  await client.query('begin');
  try {
    await client.query(
      `insert into public.data_sources (slug, name, url, author, imported_at, license, reuse_terms, notes)
       values ('babelmadina-hadith', 'Bab el-Madina — corpus de hadiths et de rijāl', 'https://babelmadina.com/hadith', 'Bab el-Madina', now(),
               'Textes classiques (domaine public), numérisation Bab el-Madina', 'Citation de la source et de l’ouvrage d’origine.',
               'Liens narration–verset détectés par Bab el-Madina ; jugements des narrateurs issus des ouvrages de rijāl qu’il publie.')
       on conflict (slug) do update set imported_at = now()`);

    const sourceId = new Map();
    for (const b of books) {
      const r = await client.query(
        `insert into public.sources (title, title_ar, author_ar, url, description, status, external_ref)
         values ($1, $1, $2, 'https://babelmadina.com/hadith', $3, 'publie', $4)
         on conflict (external_ref) do update set title_ar = excluded.title_ar returning id`,
        [b.ar, b.by ?? null, `Texte numérisé publié par Bab el-Madina${b.d ? ` (auteur mort en ${b.d} H)` : ''}.`, `babelmadina:book:${b.b}`]);
      sourceId.set(b.b, r.rows[0].id);
    }

    const narratorId = new Map();
    const nlist = [...narrators.values()];
    for (let i = 0; i < nlist.length; i += 500) {
      const chunk = nlist.slice(i, i + 500);
      const params = [];
      const vals = chunk.map((n) => {
        params.push(n.name, n.verdict ?? null, n.cls ?? null, n.lbl ?? null, (n.src ?? []).join('، ') || null, `babelmadina:rawi:${n.p}`);
        const k = params.length - 6;
        return `($${k + 1}, $${k + 2}, $${k + 3}, $${k + 4}, $${k + 5}, $${k + 6})`;
      });
      const r = await client.query(
        `insert into public.narrators (name_ar, notes, reliability, reliability_label, reliability_sources, external_ref)
         values ${vals.join(',')}
         on conflict (external_ref) do update set reliability = excluded.reliability, reliability_label = excluded.reliability_label
         returning id, external_ref`, params);
      r.rows.forEach((x) => narratorId.set(Number(x.external_ref.split(':')[2]), x.id));
    }

    let published = 0, drafts = 0, links = 0;
    for (let i = 0; i < items.length; i += 300) {
      const chunk = items.slice(i, i + 300);
      const params = [];
      const vals = chunk.map((it) => {
        const book = books.find((b) => b.b === it.b);
        const imam = deduceImam(it.t);
        const assessed = assessChain(it.chain, narrators);
        const publish = assessed.publish && imam != null;
        const text = assessed.publish && imam == null ? assessed.text + NO_IMAM : assessed.text;
        it._publish = publish;
        const end = (it.chain ?? []).reduce((m, c) => Math.max(m, (c.s ?? 0) + (c.l ?? 0)), 0);
        params.push(
          [book?.ar, it.ch, it.n ? `ح ${it.n}` : null].filter(Boolean).join('، '),
          it.t, imam, sourceId.get(it.b) ?? null,
          it.vol != null ? String(it.vol) : null, it.page != null ? String(it.page) : null,
          it.ch ?? null, it.n ? String(it.n) : null,
          end > 0 ? it.t.slice(0, end).trim() : null,
          imam ? 'Imam déduit automatiquement de l’isnād et du début du texte — à vérifier.' : null,
          text, publish ? 'verifiee' : 'a_verifier', publish ? 'publie' : 'a_verifier',
          `babelmadina:${it.b}:${it.h}`);
        const k = params.length - 14;
        return `(${Array.from({ length: 14 }, (_, j) => `$${k + j + 1}`).join(',')})`;
      });
      const r = await client.query(
        `insert into public.narrations (title, text_ar, imam_id, source_id, volume, page, chapter, number, chain_text,
           editorial_explanation, authenticity_assessment, verification_status, status, external_ref)
         values ${vals.join(',')}
         on conflict (external_ref) do nothing returning id, external_ref`, params);
      const created = new Set(r.rows.map((x) => x.external_ref));
      const all = await client.query('select id, external_ref from public.narrations where external_ref = any($1)',
        [chunk.map((it) => `babelmadina:${it.b}:${it.h}`)]);
      const ids = new Map(all.rows.map((x) => [x.external_ref, x.id]));

      const chainRows = [], verseRows = [];
      for (const it of chunk) {
        const ref = `babelmadina:${it.b}:${it.h}`;
        const id = ids.get(ref);
        if (!id) continue;
        if (created.has(ref)) {
          if (it._publish) published++; else drafts++;
        }
        if (created.has(ref)) (it.chain ?? []).forEach((c, pos) => {
          const nid = c.k === 'r' && c.p > 0 ? narratorId.get(c.p) : null;
          if (nid) chainRows.push([id, pos + 1, nid, c.alt && c.alt.length ? 'identification ambiguë' : null]);
        });
        for (const [s, a] of it.v) {
          const vid = verseId.get(`${s}:${a}`);
          if (vid) verseRows.push([id, vid, 'Citation du verset détectée par Bab el-Madina']);
        }
      }
      for (const [table, cols, rows] of [
        ['chains_of_transmission', ['narration_id', 'position', 'narrator_id', 'link_note'], chainRows],
        ['verse_narrations', ['narration_id', 'verse_id', 'note'], verseRows],
      ]) {
        for (let j = 0; j < rows.length; j += 2000) {
          const part = rows.slice(j, j + 2000);
          const p = [];
          const v = part.map((row) => { const k = p.length; p.push(...row); return `(${row.map((_, x) => `$${k + x + 1}`).join(',')})`; });
          await client.query(`insert into public.${table} (${cols.join(',')}) values ${v.join(',')} on conflict do nothing`, p);
        }
        if (table === 'verse_narrations') links += rows.length; // liens proposés (doublons ignorés)
      }
    }
    await client.query(
      "insert into internal.settings (key, value) values ('babelmadina_data_hash', $1) on conflict (key) do update set value = excluded.value",
      [digest]);
    await client.query('commit');
    log(`narrations Bab el-Madina importées : ${published} nouvelles publiées, ${drafts} nouvelles à vérifier, ${links} liens verset–narration traités.`);
  } catch (e) {
    await client.query('rollback');
    throw e;
  }
}
