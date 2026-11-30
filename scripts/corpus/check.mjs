#!/usr/bin/env node
// Vérifie l'alignement Tanzil <-> Quranic Arabic Corpus sans base de données.
import { buildCorpus } from './parse.mjs';
const c = buildCorpus();
const byReason = {};
for (const i of c.issues) byReason[i.reason] = (byReason[i.reason] || 0) + 1;
console.log(`versets: ${c.verses.length} | mots (tokens Tanzil): ${c.words.length} | segments QAC: ${c.segs.length}`);
console.log('écarts:', byReason);
for (const i of c.issues) console.log(' -', JSON.stringify(i));
console.log('mots couvrant un mot QAC partagé:', c.words.filter((w) => w.qac_match === 'partial').map((w) => `${w.surah}:${w.ayah}:${w.position}`).join(' '));
if (c.issues.some((i) => i.reason !== 'form-diff')) process.exit(1);
