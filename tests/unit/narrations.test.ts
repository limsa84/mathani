import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error module JavaScript sans déclaration de types
import { deduceImam } from "../../scripts/db/imam.mjs";
// @ts-expect-error module JavaScript sans déclaration de types
import { assessChain } from "../../scripts/db/narrations.mjs";

test("Imam déduit de la première formule de bénédiction", () => {
  assert.equal(deduceImam("عن أبي بصير قال: جاء رجل إلى أبي جعفر عليه السلام فقال"), 5);
  assert.equal(deduceImam("عَنْ أَبِي عَبْدِ اللَّهِ عَلَيْهِ السَّلَامُ قَالَ"), 6);
  assert.equal(deduceImam("عن علي بن الحسين عليهما السلام"), 4);
  assert.equal(deduceImam("عن الحسين بن علي عليهما السلام"), 3);
  assert.equal(deduceImam("عن أبي الحسن الرضا عليه السلام"), 8);
  assert.equal(deduceImam("عن أبي جعفر الثاني عليه السلام"), 9);
  assert.equal(deduceImam("عن أمير المؤمنين عليه السلام"), 1);
  assert.equal(deduceImam("عن العبد الصالح عليه السلام"), 7);
});

test("Imam : désignations ambiguës et Prophète non attribués", () => {
  assert.equal(deduceImam("عن أبي الحسن عليه السلام"), null);
  assert.equal(deduceImam("قال رسول الله صلى الله عليه وآله"), null);
  assert.equal(deduceImam("حدثنا محمد بن يحيى"), null);
});

test("évaluation de la chaîne : publiée seulement si tous identifiés et ثقة", () => {
  const n = new Map([
    [1, { name: "أ", cls: "thiqa_imami", lbl: "ثقة" }],
    [2, { name: "ب", cls: "thiqa", lbl: "ثقة" }],
    [3, { name: "ج", cls: "daif", lbl: "ضعيف" }],
  ]);
  assert.equal(assessChain([{ k: "r", p: 1 }, { k: "r", p: 2 }], n).publish, true);
  assert.equal(assessChain([{ k: "r", p: 1 }, { k: "r", p: 3 }], n).publish, false);
  assert.equal(assessChain([{ k: "r", p: 1 }, { k: "n", p: 0 }], n).publish, false);
  assert.equal(assessChain([{ k: "r", p: 1, alt: [5] }], n).publish, false);
  assert.equal(assessChain([], n).publish, false);
  assert.match(assessChain([{ k: "r", p: 3 }], n).text, /ضعيف/);
});

test("Imam : formes أبو / أبا et ابن", () => {
  assert.equal(deduceImam("قال: قال أبو عبد الله عليه السلام"), 6);
  assert.equal(deduceImam("سمعت أبا جعفر عليه السلام يقول"), 5);
  assert.equal(deduceImam("قلت لأبي الحسن يعني موسى ابن جعفر عليهما السلام"), 7);
});

test("Imam : formule entre parenthèses", () => {
  assert.equal(deduceImam("دخل الحكم بن عتيبة على أبي جعفر (عليه السلام) فسأله"), 5);
});
