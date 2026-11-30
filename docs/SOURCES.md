# Sources et licences

| Ressource | Version | Licence / conditions | Utilisation | Fichier |
|---|---|---|---|---|
| Tanzil — texte uthmani | 1.1 (fév. 2021), téléchargé le 30/11/2026 avec signes de pause, sajda et tatweel | Tanzil Terms of Use : copie verbatim autorisée, **modification interdite**, citation de Tanzil et lien vers tanzil.net obligatoires, bloc de copyright conservé | Texte de référence affiché | `data/sources/tanzil/quran-uthmani.txt` |
| Tanzil — texte simple (clean) | 1.1 | Idem | Index de recherche uniquement | `data/sources/tanzil/quran-simple-clean.txt` |
| Tanzil — métadonnées | 1.0 | CC BY | Noms des sourates, révélation, juzʾ, hizb, pages, sajdas | `data/sources/tanzil/quran-data.xml` |
| Quranic Arabic Corpus — morphologie | 0.4 (Kais Dukes, 2011) | GNU GPL ; copie verbatim, **modification interdite**, citation et lien vers corpus.quran.com | Segments, lemmes, racines, catégories | `data/sources/qac/quranic-corpus-morphology-0.4.txt` |

Les fichiers sont conservés **à l’identique** (blocs de copyright inclus). L’application en dérive des
représentations (conversion Buckwalter → arabe pour l’affichage, index normalisé pour la recherche) sans
jamais altérer le texte de référence affiché. Le fichier QAC provient d’une copie verbatim publiée sur GitHub
(`cltk/arabic_morphology_quranic-corpus`), identique au téléchargement officiel (bloc d’en-tête intact).

## Alignement Tanzil 1.1 / QAC 0.4

Le QAC est fondé sur Tanzil 1.0.2. `npm run corpus:check` vérifie l’alignement :
- 77 433 mots Tanzil 1.1 pour 77 429 mots QAC ;
- 4 versets (2:181, 8:6, 13:37, 37:130) où un mot QAC couvre deux mots Tanzil (« بعد ما », « إل ياسين ») ;
- 2 différences graphiques (12:39 et 12:41, يَـٰصَـٰحِبَىِ).

## Sources étudiées mais non importées

| Source | Raison |
|---|---|
| API Quran.com / Quran Foundation | Accès par clé (OAuth client credentials) et conditions propres ; le projet ne doit pas dépendre d’appels externes pour le texte. Les tafsirs y sont soumis aux droits de leurs éditeurs. |
| Traductions françaises (Hamidullah, Masson, etc., via Tanzil) | Protégées par le droit d’auteur ; Tanzil les diffuse pour un usage non commercial sans transférer les droits. Non importées. Piste : traduction du domaine public (ex. Kasimirski, 1840) ou traduction éditoriale propre saisie dans l’administration. |
| Treebank syntaxique QAC | Format distinct, couverture partielle ; table `syntactic_annotations` prête. |
| Fork `mustafa0x/quran-morphology` | Version modifiée du QAC (corrections de lemmes/racines) : non retenue, car les conditions du QAC interdisent les copies modifiées. |
