# Sources et licences

| Ressource | Version | Licence / conditions | Utilisation | Fichier |
|---|---|---|---|---|
| Tanzil — texte uthmani | 1.1 (fév. 2021), téléchargé le 30/11/2026 avec signes de pause, sajda et tatweel | Tanzil Terms of Use : copie verbatim autorisée, **modification interdite**, citation de Tanzil et lien vers tanzil.net obligatoires, bloc de copyright conservé | Texte de référence affiché | `data/sources/tanzil/quran-uthmani.txt` |
| Tanzil — texte simple (clean) | 1.1 | Idem | Index de recherche uniquement | `data/sources/tanzil/quran-simple-clean.txt` |
| Tanzil — métadonnées | 1.0 | CC BY | Noms des sourates, révélation, juzʾ, hizb, pages, sajdas | `data/sources/tanzil/quran-data.xml` |
| Quranic Arabic Corpus — morphologie | 0.4 (Kais Dukes, 2011) | GNU GPL ; copie verbatim, **modification interdite**, citation et lien vers corpus.quran.com | Segments, lemmes, racines, catégories | `data/sources/qac/quranic-corpus-morphology-0.4.txt` |
| Kazimirski — *Le Koran*, traduction française | Édition Charpentier 1869, transcription Wikisource (relue à 75 %), récupérée le 30/11/2026 | **Domaine public** (Albin de Kazimirski, mort en 1887) ; citation de Wikisource | Traduction affichée par sourate, **numérotation de l’édition** conservée (non rattachée verset par verset) | `data/sources/translations/kazimirski-1869.tsv` |
| Bab el-Madina — narrations et rijāl | API publique `hadith.php` / `ruwat.php` de babelmadina.com, extraction du 30/11/2026 | Textes classiques (domaine public), numérisation Bab el-Madina (site du responsable du projet) ; citation de l’ouvrage d’origine | 12 705 narrations des sources primaires chiites (al-Kāfī, al-Faqīh, al-Tahdhīb, al-Istibṣār, œuvres d’al-Ṣadūq et d’al-Mufīd, Nahj al-balāgha, al-Ṣaḥīfa, al-Iḥtijāj, etc.) qui citent un verset (Basmala 1:1 comprise ; 21:87, 37:35 et 47:19 interrogés par groupe d’ouvrages pour contourner la limite de 600 résultats de l’API), avec volume, page, chapitre, chaîne et jugements des narrateurs. Les liens verset–narration sont ceux détectés par Bab el-Madina ; l’Imam est déduit de l’isnād ; l’évaluation de la chaîne est calculée | `data/sources/babelmadina/` |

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
| Traductions françaises (Hamidullah, Masson, etc., via Tanzil) | Protégées par le droit d’auteur ; Tanzil les diffuse pour un usage non commercial sans transférer les droits. Non importées (Kazimirski, du domaine public, est importé : voir ci-dessus). |
| Treebank syntaxique QAC | Non publié en téléchargement par le QAC. La version complète diffusée par NoorBayan (« Quranic Treebank », GitHub, 139 376 lignes) est déclarée sous licence MIT alors qu’elle dérive de données sous GPL, et la colonne `ref_token_id` (tête de dépendance) n’est pas documentée (liens incohérents observés, ex. l’article « ٱل » rattaché à un jeton éloigné). **Non importée** : licence et structure à clarifier avec les auteurs. Table `syntactic_annotations` prête. |
| Fork `mustafa0x/quran-morphology` | Version modifiée du QAC (corrections de lemmes/racines) : non retenue, car les conditions du QAC interdisent les copies modifiées. |

## Traduction de Kazimirski : numérotation

Le fichier contient 6 234 versets répartis sur les 114 chapitres, dans la numérotation de l’édition de 1869.
Sur 100 chapitres, le nombre de versets est égal à celui du texte de référence, mais l’alignement n’est pas
garanti pour autant : en sourate 1, le verset 1 de Kazimirski correspond à 1:2 (la basmala n’est pas numérotée) ;
en sourates 3, 19 et 55, les lettres isolées ou le découpage diffèrent (55:13 chez Kazimirski = 55:14).
Les versets ne sont donc **pas rattachés** au texte arabe ; un rattachement verset par verset demanderait une
vérification humaine. Deux versets sont vides dans la transcription Wikisource (2:7 et 36:35) et ne figurent
pas dans le fichier. Format : `sourate<TAB>numéro<TAB>texte`, en-tête de métadonnées `# clé: valeur`.
