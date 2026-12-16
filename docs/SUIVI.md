# Suivi des fonctionnalités — V1

Légende : ✅ testé en ligne · 🟡 développé, test partiel · ❌ non fait

État au 30/11/2026 — production : https://mathani-delta.vercel.app

## Infrastructure
| Élément | État | Notes |
|---|---|---|
| Dépôt Git | ✅ | `salimb-commits/mathani` (privé) — dépôt de référence, relié à Vercel. `limsa84/mathani` = copie d'origine. |
| Projet Supabase `mathani` (Paris, offre Free) | ✅ | Data API sans attribution automatique de droits (droits explicites dans les migrations) |
| Projet Vercel `mathani` (équipe salim-d329, Hobby) | ✅ | Déploiement automatique à chaque push sur `main` ; 4 variables (URL, clé publique, `DATABASE_URL`, `ADMIN_EMAILS`) |
| Authentification Supabase (URL du site, redirections) | ✅ | Site URL = production ; redirections production + `*-salim-d329.vercel.app` |
| Migrations SQL versionnées | ✅ | 3 migrations appliquées en production au build |
| Import reproductible du corpus | ✅ | En production : 114 sourates, 6 236 versets, 77 433 occurrences, 128 219 segments, 1 642 racines, 5 155 lemmes |

## Sécurité (testée en ligne)
| Contrôle | État | Test |
|---|---|---|
| Lecture publique du corpus, aucune écriture anonyme | ✅ | API REST avec la clé publique : écriture refusée (401) |
| Texte de référence non modifiable, même superutilisateur | ✅ | `update verses` depuis l'éditeur SQL : refusé par le déclencheur |
| Brouillons invisibles du public | ✅ | Correspondance, parcours, relation, analyse : 404 / absents en anonyme |
| Profils et paramètres internes non lisibles en anonyme | ✅ | API REST : 401 / table non exposée |
| Narration publiée sans source vérifiée refusée | ✅ | Refus affiché dans l'administration |
| Journal (audit), historique et restauration | ✅ | Restauration testée dans les deux sens |
| Protection de /admin (visiteur non connecté) | ✅ | Redirection |
| Promotion admin par `ADMIN_EMAILS` | ✅ | Compte promu au redéploiement |
| Compte simple sans accès à /admin | 🟡 | Validé en SQL local ; non retesté en ligne (second compte requis) |

## Interface publique
| Fonction | État |
|---|---|
| Accueil (verset 39:23 interactif, clic vers l'occurrence) | ✅ |
| Sourates, versets mot à mot | ✅ (1, 2, 55) |
| Fiche verset : morphologie, contexte, narrations, correspondances | ✅ (2:255) |
| Fiche occurrence : précédent/suivant (lemme et racine) | ✅ conforme au QAC |
| Racine : lemmes, carte des occurrences, carte positionnelle, occurrences paginées | ✅ (ر ح م, ا ل ه) |
| Recherche (arabe normalisé, racine latine, référence, nom de sourate) | ✅ |
| Comparateur de passages | ✅ (2:255,3:2) |
| Correspondances : liste, mode « Révéler » (9 étapes), graphe | ✅ |
| Parcours guidés (rendu des étapes et de la visualisation) | ✅ |
| Méthode, sources et licences | ✅ |
| Mode clair / sombre, RTL | ✅ |
| Responsive mobile | 🟡 menu mobile présent ; pas de test visuel réel sur petit écran |

## Performances (production)
| Page | Temps |
|---|---|
| Accueil, comparateur, recherche, correspondances | 0,1 – 0,2 s |
| Racine ر ح م (339 occ.) / ا ل ه (2 851 occ.) | 0,4 s / 0,65 s ; pages suivantes 0,25 s |
| Sourate 2 (2,2 Mo de HTML) | 0,9 s |

## Espace utilisateur
| Fonction | État |
|---|---|
| Inscription / confirmation e-mail / connexion | ✅ |
| Favoris (ajout, retrait, affichage dans /compte) | ✅ |
| Notes personnelles, explorations sauvegardées, progression des parcours | 🟡 affichés ; non testés en écriture |

## Administration
| Rubrique | État |
|---|---|
| Tableau de bord | ✅ |
| Correspondances : aperçu, publication, dépublication, statut | ✅ |
| Narrations : création, refus de publication sans source vérifiée, suppression | ✅ |
| Lexique : relation entre racines, analyse contextuelle par occurrence | ✅ |
| Parcours et étapes | ✅ |
| Journal, historique et restauration | ✅ |
| Sources, publications, corpus, utilisateurs, paramètres | 🟡 pages ouvertes, sans saisie |

Tous les contenus de test ont été marqués « [TEST – à supprimer] » et supprimés. L'exemple « refrain de la sourate 55 » est resté « À vérifier » (comptages vérifiés : 31 versets, 55:13–55:77 ; racine ا ل و : 37 occurrences dont 31 en sourate 55).

## Corrections après mise en ligne
| Défaut | Correction |
|---|---|
| Message de confirmation absent après l'enregistrement d'une étape de parcours (`#etapes` placé avant `?ok=`) | `flash()` place désormais le paramètre avant l'ancre |

## Ajouts V1.1 (30/11/2026)

| Élément | État |
|---|---|
| Traduction française Kazimirski (1869, domaine public, Wikisource) : 6 234 versets, affichée par sourate dans la numérotation de l’édition, avec avertissement | ✅ en ligne |
| Treebank syntaxique QAC : source NoorBayan analysée, **non importée** (licence MIT sur données GPL, colonne de dépendance non documentée) — voir docs/SOURCES.md | ✅ décision documentée |
| Tests unitaires (`npm test`) : normalisation arabe, références, Buckwalter, fichiers de traduction | ✅ 5/5 |
| Tests de bout en bout (`npm run test:e2e`) : pages, texte verbatim 2:255, recherche, navigation, accès, 404, refus d’écriture anonyme | ✅ en production |
| CI GitHub Actions : typage, lint, tests, contrôle du corpus, build à chaque push ; e2e quotidien sur la production | ✅ |
| 4 observations structurelles calculées (refrains 77, 54, 26 ; « Ô vous qui croyez ») en statut « à vérifier » | ✅ à valider par l’équipe |
| Narrations : 12 705 narrations (Basmala comprise) de sources primaires chiites (4 livres, Ṣadūq, Mufīd, Nahj, Iḥtijāj, etc.) liées aux versets, importées de Bab el-Madina avec référence, chaîne et jugement des narrateurs ; Imam déduit de l’isnād (« à vérifier ») ; publiées automatiquement seulement si tous les narrateurs sont identifiés et jugés ثقة et qu’un Imam est identifié, sinon « à vérifier ». Bibliothèque paginée (40 par page) ; badge « Chaîne jugée fiable (calcul) » | ✅ en ligne |

## Non réalisé en V1
| Élément | Raison |
|---|---|
| Traduction française alignée verset par verset | Kazimirski importé dans sa numérotation propre ; l’alignement demande une vérification humaine |
| Treebank syntaxique QAC | Non importé : licence et structure à clarifier (voir V1.1) |
| Variantes de lecture (qirāʾāt) | Pas de source documentée importée |
| Tests statistiques avancés (modèles de référence) | Structure `statistical_analyses` prête ; calculs à définir avec méthode |
