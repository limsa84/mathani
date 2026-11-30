// Analyse déterministe des sources du corpus (Tanzil + Quranic Arabic Corpus).
// Aucune modification du texte de référence : les mots affichés sont des
// découpages exacts (par espaces) du texte Tanzil ; les formes normalisées
// servent uniquement d'index de recherche.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const SRC = {
  tanzilUthmani: path.join(ROOT_DIR, 'data/sources/tanzil/quran-uthmani.txt'),
  tanzilClean: path.join(ROOT_DIR, 'data/sources/tanzil/quran-simple-clean.txt'),
  tanzilMeta: path.join(ROOT_DIR, 'data/sources/tanzil/quran-data.xml'),
  qac: path.join(ROOT_DIR, 'data/sources/qac/quranic-corpus-morphology-0.4.txt'),
};

// --- Translittération Buckwalter étendue du Quranic Arabic Corpus -> arabe
const BW = {
  "'": 'ء', '>': 'أ', '&': 'ؤ', '<': 'إ', '}': 'ئ', A: 'ا', b: 'ب',
  p: 'ة', t: 'ت', v: 'ث', j: 'ج', H: 'ح', x: 'خ', d: 'د', '*': 'ذ',
  r: 'ر', z: 'ز', s: 'س', $: 'ش', S: 'ص', D: 'ض', T: 'ط', Z: 'ظ',
  E: 'ع', g: 'غ', _: 'ـ', f: 'ف', q: 'ق', k: 'ك', l: 'ل', m: 'م',
  n: 'ن', h: 'ه', w: 'و', Y: 'ى', y: 'ي', F: 'ً', N: 'ٌ', K: 'ٍ',
  a: 'َ', u: 'ُ', i: 'ِ', '~': 'ّ', o: 'ْ', '^': 'ٓ', '#': 'ٔ',
  '`': 'ٰ', '{': 'ٱ', ':': 'ۜ', '@': '۟', '"': '۠', '[': 'ۢ', ';': 'ۣ',
  ',': 'ۥ', '.': 'ۦ', '!': 'ۨ', '-': '۪', '+': '۫', '%': '۬', ']': 'ۭ',
};
export function bw2ar(s) {
  let out = '';
  for (const ch of s) out += BW[ch] ?? ch;
  return out;
}

// Signes de pause / marques coraniques autonomes (tokens qui ne sont pas des mots)
const MARK_ONLY = /^[ۖ-ۭ۞۩ـ]+$/u;
export function isMarkToken(tok) {
  return MARK_ONLY.test(tok);
}

// Normalisation pour la recherche (n'altère jamais le texte stocké)
export function normalizeArabic(s) {
  return s
    .normalize('NFC')
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/gu, '') // diacritiques, marques, tatweel
    .replace(/[ٱآأإ]/gu, 'ا') // alif wasla / hamza -> alif
    .replace(/ى/gu, 'ي') // alif maqsura -> ya
    .replace(/ة/gu, 'ه') // ta marbuta -> ha
    .replace(/[ؤئ]/gu, 'ء')
    .trim();
}

function readLines(file) {
  return fs.readFileSync(file, 'utf8').split(/\r?\n/);
}

export function parseTanzil(file) {
  const verses = [];
  const header = [];
  for (const line of readLines(file)) {
    if (!line) continue;
    if (line.startsWith('#')) { header.push(line); continue; }
    const [s, a, ...rest] = line.split('|');
    verses.push({ surah: Number(s), ayah: Number(a), text: rest.join('|') });
  }
  return { verses, header: header.join('\n') };
}

export function parseMeta(file) {
  const xml = fs.readFileSync(file, 'utf8');
  const attrs = (tag) => {
    const out = [];
    const re = new RegExp(`<${tag}\\s([^>]*?)/?>`, 'g');
    let m;
    while ((m = re.exec(xml))) {
      const o = {};
      for (const a of m[1].matchAll(/(\w+)="([^"]*)"/g)) o[a[1]] = a[2];
      out.push(o);
    }
    return out;
  };
  return {
    suras: attrs('sura').map((o) => ({
      index: +o.index, ayas: +o.ayas, start: +o.start, name: o.name, tname: o.tname,
      ename: o.ename, type: o.type, order: +o.order, rukus: +o.rukus,
    })),
    juzs: attrs('juz').map((o) => ({ index: +o.index, sura: +o.sura, aya: +o.aya })),
    quarters: attrs('quarter').map((o) => ({ index: +o.index, sura: +o.sura, aya: +o.aya })),
    pages: attrs('page').map((o) => ({ index: +o.index, sura: +o.sura, aya: +o.aya })),
    sajdas: attrs('sajda').map((o) => ({ index: +o.index, sura: +o.sura, aya: +o.aya, type: o.type })),
  };
}

const QAC_POS = {
  N: 'Nom', PN: 'Nom propre', ADJ: 'Adjectif', IMPN: 'Nom verbal impératif', PRON: 'Pronom',
  DEM: 'Démonstratif', REL: 'Relatif', T: 'Adverbe de temps', LOC: 'Adverbe de lieu', V: 'Verbe',
  P: 'Préposition', EMPH: 'Lām d’emphase', IMPV: 'Lām impératif', PRP: 'Lām de but', CONJ: 'Conjonction',
  SUB: 'Subordonnant', ACC: 'Particule d’accusatif', AMD: 'Particule d’amendement', ANS: 'Particule de réponse',
  AVR: 'Particule d’aversion', CAUS: 'Particule de cause', CERT: 'Particule de certitude',
  CIRC: 'Particule circonstancielle', COM: 'Particule comitative', COND: 'Particule conditionnelle',
  EQ: 'Particule d’équalisation', EXH: 'Particule d’exhortation', EXL: 'Particule explicative',
  EXP: 'Particule d’exception', FUT: 'Particule du futur', INC: 'Particule inceptive',
  INT: 'Particule d’interprétation', INTG: 'Particule interrogative', NEG: 'Particule négative',
  PREV: 'Particule préventive', PRO: 'Particule prohibitive', REM: 'Particule de reprise',
  RES: 'Particule restrictive', RET: 'Particule de rétraction', RSLT: 'Particule de résultat',
  SUP: 'Particule supplémentaire', SUR: 'Particule de surprise', VOC: 'Particule vocative',
  INL: 'Lettres isolées (muqaṭṭaʿāt)', DET: 'Article défini',
};
export const POS_LABELS = QAC_POS;

export function parseQAC(file) {
  const segs = [];
  for (const line of readLines(file)) {
    if (!line || line.startsWith('#') || line.startsWith('LOCATION')) continue;
    const [loc, form, tag, feats] = line.split('\t');
    const [s, a, w, g] = loc.replace(/[()]/g, '').split(':').map(Number);
    const features = feats.split('|');
    const f = { kind: features[0] }; // PREFIX | STEM | SUFFIX
    for (const ft of features.slice(1)) {
      const i = ft.indexOf(':');
      if (i > 0) f[ft.slice(0, i)] = ft.slice(i + 1);
      else (f.flags ??= []).push(ft);
    }
    segs.push({ surah: s, ayah: a, word: w, seg: g, formBW: form, form: bw2ar(form), tag, raw: feats, f });
  }
  return segs;
}

function alignNorm(s) {
  return normalizeArabic(s).replace(/[\u0621\u0654\u0655\s]/gu, '').replace(/\u0649/gu, '\u064A').replace(/\u0627/gu, '');
}
function attach(w, q, match) {
  const ss = q.segs;
  w.qac_word = q.n;
  w.qac_match = match;
  w.segments = ss;
  const stem = ss.find((x) => x.f.kind === 'STEM') || ss[0];
  w.root_bw = stem?.f.ROOT ?? null;
  w.lemma_bw = stem?.f.LEM ?? null;
  w.pos = stem?.f.POS ?? stem?.tag ?? null;
  w.qac_form = ss.map((x) => x.form).join('');
}

const BASMALA_NORM = 'بسم الله الرحمن الرحيم';

// Construit le corpus complet aligné : mots Tanzil + segments QAC.
export function buildCorpus() {
  const { verses, header: tanzilHeader } = parseTanzil(SRC.tanzilUthmani);
  const clean = parseTanzil(SRC.tanzilClean).verses;
  const meta = parseMeta(SRC.tanzilMeta);
  const segs = parseQAC(SRC.qac);

  const segByWord = new Map();
  for (const sg of segs) {
    const k = `${sg.surah}:${sg.ayah}:${sg.word}`;
    if (!segByWord.has(k)) segByWord.set(k, []);
    segByWord.get(k).push(sg);
  }

  const words = [];
  const issues = [];
  let globalIndex = 0;
  verses.forEach((v, vi) => {
    v.cleanText = clean[vi].text;
    let toks = v.text.split(' ').filter(Boolean);
    // Tanzil préfixe la basmala au verset 1 des sourates (hors 1 et 9) : elle
    // n'appartient pas au verset dans la numérotation (QAC). On la signale.
    v.basmala_prefix = false;
    if (v.ayah === 1 && v.surah !== 1 && v.surah !== 9 && toks.length > 4 &&
        normalizeArabic(toks.slice(0, 4).join(' ')) === BASMALA_NORM) {
      v.basmala_prefix = true;
      toks = toks.slice(4);
    }
    let pos = 0;
    let pendingMarks = '';
    const vw = [];
    for (const tok of toks) {
      if (isMarkToken(tok)) {
        if (vw.length) vw[vw.length - 1].trailing_marks = (vw[vw.length - 1].trailing_marks || '') + tok;
        else pendingMarks += tok;
        continue;
      }
      pos += 1;
      globalIndex += 1;
      vw.push({ surah: v.surah, ayah: v.ayah, position: pos, global_index: globalIndex, text: tok, normalized: normalizeArabic(tok) });
    }
    v.word_count = vw.length;
    // Alignement Tanzil (v1.1) <-> QAC (basé sur Tanzil 1.0.2) : un mot QAC peut
    // couvrir deux tokens Tanzil (ex. « بعد ما » séparés dans Tanzil 1.1).
    const qWords = [];
    for (let k = 1; segByWord.has(`${v.surah}:${v.ayah}:${k}`); k++) {
      const ss = segByWord.get(`${v.surah}:${v.ayah}:${k}`);
      qWords.push({ n: k, segs: ss, norm: alignNorm(ss.map((x) => x.form).join('')) });
    }
    let j = 0;
    for (let i = 0; i < vw.length; i++) {
      const q = qWords[j];
      if (!q) { issues.push({ ref: `${v.surah}:${v.ayah}:${vw[i].position}`, reason: 'no-qac-word' }); continue; }
      const t1 = alignNorm(vw[i].text);
      if (t1 !== q.norm && vw[i + 1] && alignNorm(vw[i].text + vw[i + 1].text) === q.norm) {
        attach(vw[i], q, 'partial'); attach(vw[i + 1], q, 'partial'); i++; j++; continue;
      }
      if (t1 !== q.norm) issues.push({ ref: `${v.surah}:${v.ayah}:${vw[i].position}`, reason: 'form-diff', tanzil: vw[i].text, qac: q.segs.map((x) => x.form).join('') });
      attach(vw[i], q, 'exact'); j++;
    }
    if (j !== qWords.length) issues.push({ ref: `${v.surah}:${v.ayah}`, reason: 'qac-left', left: qWords.length - j });
    for (const w of vw) words.push(w);
  });
  return { verses, words, segs, meta, issues, tanzilHeader };
}
