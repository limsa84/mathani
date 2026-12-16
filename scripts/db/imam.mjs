// Déduction de l'Imam auteur d'une narration à partir du texte (isnād + début du matn).
// Règle : on prend la première formule de bénédiction (عليه السلام / عليهما السلام / صلى الله عليه…)
// et on identifie la personne nommée juste avant. Désignations ambiguës (أبي الحسن seul,
// الحسن بن علي, القائم…) et Prophète : aucun Imam n'est retenu.
// Le résultat est une DÉDUCTION, à vérifier : il est signalé comme tel dans l'application.

const strip = (s) =>
  s.replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[()\[\]«»"]/g, ' ').replace(/\s+/g, ' ')
    .replace(/(^|\s|[لو])اب[وا](?=\s)/g, '$1ابي').replace(/(\s)ابن(?=\s)/g, '$1بن');

// Du plus précis au plus général : le premier motif trouvé à la fin du contexte l'emporte.
const RULES = [
  [/(ابي جعفر الثاني|ابي جعفر محمد بن علي الثاني|محمد بن علي الجواد|الجواد)$/, 9],
  [/(ابي الحسن الثالث|علي بن محمد الهادي|ابي الحسن العسكري|الهادي)$/, 10],
  [/(ابي محمد العسكري|الحسن بن علي العسكري|العسكري|ابي محمد)$/, 11],
  [/(ابي الحسن الرضا|ابي الحسن الثاني|علي بن موسي الرضا|علي بن موسي|الرضا)$/, 8],
  [/(ابي الحسن موسي|موسي بن جعفر|العبد الصالح|ابي ابراهيم|ابي الحسن الاول|الكاظم)$/, 7],
  [/(علي بن الحسين|زين العابدين)$/, 4],
  [/(ابي عبد الله الحسين|الحسين بن علي|الحسين)$/, 3],
  [/(ابي جعفر محمد بن علي الباقر|ابي جعفر|الباقر)$/, 5],
  [/(ابي عبد الله جعفر بن محمد|ابي عبد الله|جعفر بن محمد|الصادق)$/, 6],
  [/(امير المؤمنين|علي بن ابي طالب)$/, 1],
  [/(الحسن بن علي المجتبي|المجتبي)$/, 2],
];

export function deduceImam(text) {
  const t = strip(text);
  const m = t.match(/(عليهما السلام|عليه السلام|عليهم السلام|صلي الله عليه)/);
  if (!m || m[1] === 'صلي الله عليه' || m[1] === 'عليهم السلام') return null;
  const before = t.slice(0, m.index).replace(/[\s،,:]+$/, '').slice(-60);
  for (const [re, id] of RULES) if (re.test(before)) return id;
  return null;
}
