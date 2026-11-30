# Architecture

## Vue d’ensemble

```
Navigateur ──► Vercel (Next.js, région cdg1)
                 ├─ pages publiques : client Supabase anonyme + cache de données Next (tags corpus / content)
                 ├─ espace personnel et /admin : client lié à la session (cookies), RLS appliquée
                 └─ build : scripts/db/setup.mjs ──► Supabase Postgres (pooler de session)
Supabase (Paris) : Postgres + Auth ; Data API restreinte aux droits explicitement accordés
```

- Aucune clé `service_role` dans l’application : les écritures éditoriales sont faites avec la session de
  l’éditeur et contrôlées par RLS (`is_editor()`, `is_admin()` en base) **et** côté serveur (`requireEditor()`).
- Le corpus (immuable) est mis en cache 24 h ; les contenus éditoriaux 5 min, invalidés immédiatement
  (`updateTag('content')`) à chaque enregistrement dans l’administration.
- Pagination systématique (limite PostgREST de 1 000 lignes) : occurrences par pages de 20, positions et
  distributions par fonctions SQL.

## Schéma (migrations `supabase/migrations`)

### Couche 1 — Corpus de référence (`0001_corpus.sql`)
| Table | Contenu |
|---|---|
| `data_sources` | Provenance : nom, URL, auteur, version, date d’import, licence, conditions, restrictions |
| `quran_text_versions` | Versions du texte (référence : `tanzil-uthmani-1.1`) |
| `surahs` | 114 sourates (noms, période et ordre de révélation Tanzil, nb de versets et de mots) |
| `verses` | 6 236 versets : texte uthmani verbatim, texte simple, index de recherche, juzʾ, hizb, page, sajda |
| `roots` | 1 642 racines QAC + annotation éditoriale (`meaning_fr`, `notes`) |
| `words` | 5 155 lemmes (lemme × catégorie) + définition éditoriale |
| `word_forms` | 14 624 graphies consonantiques normalisées |
| `occurrences` | 77 433 mots : verset, rang, token verbatim, signes de pause, forme, lemme, racine, catégorie, emplacement QAC |
| `morphological_annotations` | 128 219 segments (préfixe / radical / suffixe) avec traits QAC d’origine |
| `syntactic_annotations` | Prévue pour le Treebank QAC (non importé) |
| `translation_resources`, `translations` | Traductions (aucune importée en V1 ; ressources éditoriales possibles) |

Un déclencheur (`internal.forbid_reference_text_update`) refuse toute modification du texte des versets et
des occurrences, sauf pendant l’import versionné.

### Couche 2 — Analyse (`0002_editorial.sql`)
`contextual_analyses` (sens contextualisé par occurrence), `word_relations` (lemme↔lemme ou racine↔racine :
proche, opposé, dérivé, champ lexical…), `verse_relations`, `thematic_groups` + `thematic_group_items`,
`statistical_analyses` (méthode, version du corpus, règles de comptage, limites obligatoires).

*Choix* : `semantic_relations` et `structural_relations` du cahier des charges sont regroupées dans
`word_relations` / `verse_relations` via `relation_type`, pour éviter des tables quasi identiques.

### Couche 3 — Exégèse
`imams` (référentiel des 12), `narrators`, `sources` (ouvrages), `bibliographic_references`, `narrations`
(texte arabe, traduction, Imam, source, volume/page/chapitre/numéro, isnad, dimensions الظاهر/السياق/التأويل/الباطن,
explication éditoriale, interprétation du chercheur, évaluation documentée, état de vérification),
`narration_variants`, `chains_of_transmission`, `narration_sources`, `verse_narrations` (plusieurs-à-plusieurs
avec verset, occurrence et/ou lemme), `commentaries`.

Contrainte : une narration ne peut être publiée que si sa source est renseignée et son état « vérifiée ».

### Correspondances
`discovery_categories` (extensibles), `discoveries` (question, présentation vulgarisée, observations,
analyse, explication de la relation, justification, limites, niveau de validation, statut, mise en avant,
configuration de visualisation), `discovery_links` (verset | occurrence | lemme | racine | narration —
correspond aux `discovery_links` + `discovery_occurrences` du cahier des charges), `discovery_edges`
(relations explicites = arêtes du graphe), `discovery_sources`.

### Parcours et utilisateurs
`learning_paths`, `learning_path_steps` ; `profiles` (rôle user/editor/admin), `favorites`
(+ vue `saved_verses`), `user_notes`, `saved_explorations`, `user_progress`.

### Administration
`audit_logs` (qui, quoi, quand), `revision_history` (instantané avant chaque modification/suppression),
statuts via le type `content_status` (brouillon, à vérifier, validé, publié, archivé).

## Sécurité (`0003_security_functions.sql`)

- RLS activée sur toutes les tables ; droits accordés explicitement (rien par défaut).
- Corpus : lecture publique ; annotations éditoriales limitées à des colonnes précises.
- Contenus éditoriaux : le public ne voit que `status = 'publie'` ; les éditeurs voient et modifient tout.
- Tables liées : visibles seulement si le contenu parent est visible.
- Données personnelles : `user_id = auth.uid()` (lecture et écriture).
- Un utilisateur ne peut pas modifier son propre rôle (déclencheur).

## Fonctions SQL (RPC, lecture seule)
`root_distribution`, `word_distribution`, `root_cooccurrences`, `root_positions`, `corpus_stats`.
