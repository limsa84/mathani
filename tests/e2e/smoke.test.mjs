// Tests de bout en bout (HTTP) sur un déploiement : BASE_URL=https://… node --test tests/e2e
// Par défaut : la production. Les vérifications de sécurité de la base utilisent la clé publique
// (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY) et sont ignorées si elle est absente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Mots attendus lus dans le fichier de référence (aucune saisie manuelle de texte coranique)
const TANZIL = fs.readFileSync(new URL('../../data/sources/tanzil/quran-uthmani.txt', import.meta.url), 'utf8').split('\n');
const verseWords = (s, a) => (TANZIL.find((l) => l.startsWith(`${s}|${a}|`)) ?? '').split('|')[2]?.split(' ').filter((w) => /[\u0621-\u064A]/.test(w)) ?? [];

const BASE = (process.env.BASE_URL || 'https://mathani-delta.vercel.app').replace(/\/$/, '');
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function get(path, init = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...init });
  const body = res.status >= 300 && res.status < 400 ? '' : await res.text();
  return { res, body };
}

test('pages publiques principales', async () => {
  for (const p of ['/', '/explorer', '/explorer/racines', '/sourate/1', '/sourate/2/255', '/correspondances', '/parcours', '/bibliotheque', '/methode', '/connexion']) {
    const { res } = await get(p);
    assert.equal(res.status, 200, p);
  }
});

test('texte coranique : sourate 1 et verset 2:255 conformes au fichier Tanzil', async () => {
  const s1 = await get('/sourate/1');
  assert.match(s1.body, /tanzil\.net/);
  const words255 = verseWords(2, 255);
  assert.equal(words255.length > 40, true);
  const v = await get('/sourate/2/255');
  const missing = words255.filter((w) => !v.body.includes(w));
  assert.deepEqual(missing, [], 'chaque mot du fichier Tanzil doit figurer verbatim dans la page');
  assert.match(v.body, /Mot 50/);
  assert.doesNotMatch(v.body, /Mot 51/);
});

test('recherche : racine latine, arabe, référence, nom de sourate', async () => {
  assert.match((await get('/explorer/recherche?q=rHm')).body, /ر ح م/);
  assert.match((await get('/explorer/recherche?q=' + encodeURIComponent('رحمة'))).body, /رَحْمَة|رحمة/);
  const ref = await get('/explorer/recherche?q=2:255');
  assert.ok(ref.res.status === 200 || ref.res.status === 307 || ref.res.status === 308);
  assert.match((await get('/explorer/recherche?q=Maryam')).body, /Maryam/);
});

test('occurrence : navigation précédente / suivante par lemme et par racine', async () => {
  const { body } = await get('/occurrence/9');
  assert.match(body, /href="\/occurrence\/3"/);
  assert.match(body, /href="\/occurrence\/10"/);
});

test('racine fréquente (ا ل ه) : page servie rapidement et paginée', async () => {
  const t = Date.now();
  const { res, body } = await get('/explorer/recherche?q=Alh');
  const id = body.match(/\/racine\/(\d+)/)?.[1];
  assert.ok(id, 'racine trouvée');
  const r = await get(`/racine/${id}`);
  assert.equal(r.res.status, 200);
  assert.equal((await get(`/racine/${id}?page=5`)).res.status, 200);
  assert.ok(Date.now() - t < 15000, 'temps de réponse raisonnable');
  assert.equal(res.status, 200);
});

test('administration : visiteur non connecté redirigé', async () => {
  for (const p of ['/admin', '/admin/correspondances', '/compte']) {
    const { res } = await get(p);
    assert.ok([302, 303, 307, 308].includes(res.status), `${p} -> ${res.status}`);
  }
});

test('contenus inexistants ou non publiés : 404', async () => {
  assert.equal((await get('/correspondances/contenu-inexistant-test')).res.status, 404);
  assert.equal((await get('/parcours/contenu-inexistant-test')).res.status, 404);
  assert.equal((await get('/sourate/115')).res.status, 404);
});

test('base : aucune écriture anonyme, texte de référence en lecture seule', { skip: !SB_URL || !SB_KEY }, async () => {
  const h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  const read = await fetch(`${SB_URL}/rest/v1/verses?select=id&limit=1`, { headers: h });
  assert.equal(read.status, 200);
  const write = await fetch(`${SB_URL}/rest/v1/narrations`, { method: 'POST', headers: h, body: JSON.stringify({ text_ar: 'x' }) });
  assert.ok([401, 403].includes(write.status), `écriture narration -> ${write.status}`);
  const patch = await fetch(`${SB_URL}/rest/v1/verses?id=eq.1`, { method: 'PATCH', headers: h, body: JSON.stringify({ text_uthmani: 'x' }) });
  assert.ok([401, 403].includes(patch.status), `modification verset -> ${patch.status}`);
  const profiles = await fetch(`${SB_URL}/rest/v1/profiles?select=id`, { headers: h });
  assert.ok([401, 403].includes(profiles.status), `lecture profils -> ${profiles.status}`);
  const drafts = await fetch(`${SB_URL}/rest/v1/discoveries?select=id&status=neq.publie`, { headers: h });
  assert.deepEqual(await drafts.json(), [], 'aucun brouillon visible');
});
