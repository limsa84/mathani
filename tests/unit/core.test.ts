// Tests unitaires (sans dépendance) : node --experimental-strip-types --test tests/unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { arabicDigits, buckwalterToArabic, hasArabic, normalizeArabic, parseVerseRef } from "../../src/lib/arabic.ts";
// @ts-expect-error module JavaScript sans déclaration de types
import { normalizeArabic as normalizeImport } from "../../scripts/corpus/parse.mjs";
// @ts-expect-error module JavaScript sans déclaration de types
import { parseTranslationFile } from "../../scripts/db/translations.mjs";

test("normalisation arabe : voyelles, alifs, tā’ marbūṭa, alif maqṣūra", () => {
  assert.equal(normalizeArabic("رَحْمَةٌ"), "رحمه");
  assert.equal(normalizeArabic("ٱلْقُرْءَانُ"), "القرءان");
  assert.equal(normalizeArabic("أَحْسَنَ"), "احسن");
  assert.equal(normalizeArabic("هُدًى"), "هدي");
  assert.equal(normalizeArabic("مُؤْمِنٌ"), "مءمن");
});

test("la normalisation de l'application et celle de l'import sont identiques", () => {
  for (const w of ["فَبِأَيِّ", "ءَالَآءِ", "رَبِّكُمَا", "تُكَذِّبَانِ", "ٱلرَّحْمَـٰنِ", "يَـُٔودُهُۥ", "إِلَـٰهَ", "مَرْيَمَ"]) {
    assert.equal(normalizeArabic(w), normalizeImport(w), w);
  }
});

test("référence de verset : formats acceptés et refusés", () => {
  assert.deepEqual(parseVerseRef("2:255"), { surah: 2, ayah: 255 });
  assert.deepEqual(parseVerseRef(" 2.255 "), { surah: 2, ayah: 255 });
  assert.deepEqual(parseVerseRef("39 23"), { surah: 39, ayah: 23 });
  assert.equal(parseVerseRef("115:1"), null);
  assert.equal(parseVerseRef("0:1"), null);
  assert.equal(parseVerseRef("2:0"), null);
  assert.equal(parseVerseRef("Maryam"), null);
});

test("translittération Buckwalter et détection de l'arabe", () => {
  assert.equal(buckwalterToArabic("rHm"), "رحم");
  assert.equal(buckwalterToArabic("Elm"), "علم");
  assert.equal(buckwalterToArabic("Alh"), "اله");
  assert.equal(hasArabic("rHm"), false);
  assert.equal(hasArabic("رحمة"), true);
  assert.equal(arabicDigits(255), "٢٥٥");
});

test("fichier de traduction : métadonnées, lignes et erreurs", () => {
  const ok = parseTranslationFile(
    "# code: test\n# langue: fr\n# nom: Test\n# numérotation: edition\n# licence: Domaine public\n# source: x\n# url: https://example.org\n1\t1\tLouange à Dieu\n1\t2\tLe clément\n",
  );
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.rows.length, 2);
  assert.equal(ok.meta["numérotation"], "edition");

  const bad = parseTranslationFile("# code: x\n1\t1\tA\n1\t1\tB\n115\t1\tC\n");
  assert.ok(bad.errors.some((e: string) => e.includes("doublon 1:1")));
  assert.ok(bad.errors.some((e: string) => e.includes("invalide")));
  assert.ok(bad.errors.some((e: string) => e.includes("licence")));
});
