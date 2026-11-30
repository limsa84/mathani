# Suivi des fonctionnalités — V1

Légende : ✅ développé et testé · 🟡 développé, test partiel · ⏳ en attente de déploiement · ❌ non fait

État au 30/11/2026.

## Infrastructure
| Élément | État | Notes |
|---|---|---|
| Dépôt Git versionné | 🟡 | Historique local complet ; envoi vers GitHub en attente d’un dépôt accessible à la session (voir rapport) |
| Projet Supabase `mathani` (Paris, offre Free) | ✅ | Créé ; Data API sans attribution automatique de droits (droits explicites dans les migrations) |
| Projet Vercel | ⏳ | À relier au dépôt |
| Migrations SQL versionnées | ✅ | Testées sur PostgreSQL 16 local avec émulation Supabase (`scripts/db/local-shim.sql`) |
| Import reproductible du corpus | ✅ | 6 236 versets, 77 433 occurrences, 128 219 segments, 1 642 racines, 5 155 lemmes — 9 s en local |

## Sécurité (testée en SQL local)
| Contrôle | État |
|---|---|
| Lecture publique du corpus, aucune écriture anonyme | ✅ |
| Texte de référence non modifiable (même superutilisateur hors import) | ✅ |
| Brouillons invisibles du public | ✅ |
| Lecteur : ne peut ni créer de contenu ni changer son rôle | ✅ |
| Données personnelles isolées par utilisateur | ✅ |
| Narration publiée sans source vérifiée refusée | ✅ |
| Journal (audit) et historique des révisions | ✅ |
| Protection des routes /admin et /compte (proxy + vérification serveur) | 🟡 build OK, à tester en ligne |

## Interface publique
| Fonction | État |
|---|---|
| Accueil éditorial (verset 39:23 interactif, correspondances, questions, niveaux de validation, parcours) | ⏳ |
| Sourates, versets mot à mot, basmala séparée, sajdas | ⏳ |
| Fiche verset : analyse morphologique, contexte, narrations, correspondances | ⏳ |
| Fiche occurrence : navigation précédente/suivante (lemme et racine), contexte, analyses | ⏳ |
| Racine : lemmes, carte des occurrences, carte positionnelle, graphe de cooccurrences, occurrences paginées | ⏳ |
| Lemme, forme, recherche (arabe normalisé, racine latine, référence, nom de sourate) | ⏳ |
| Comparateur de passages (racines communes, formes grammaticales) | ⏳ |
| Correspondances : liste, catégories, mode « Révéler », graphe | ⏳ |
| Bibliothèque exégétique (filtres Imam / dimension), fiche narration | ⏳ |
| Parcours guidés avec progression | ⏳ |
| Méthode, règles de comptage, sources et licences | ⏳ |
| Mode clair / sombre, RTL, responsive | 🟡 build OK |

## Espace utilisateur
| Fonction | État |
|---|---|
| Inscription / connexion e-mail (Supabase Auth) | ⏳ |
| Favoris (versets, racines, mots, correspondances) | ⏳ |
| Notes personnelles, explorations sauvegardées, progression des parcours | ⏳ |

## Administration
| Rubrique | État |
|---|---|
| Tableau de bord | ⏳ |
| Correspondances : création, éléments, relations, sources, aperçu, publication, suppression confirmée | ⏳ |
| Narrations : texte, source, chaîne, variantes, versets/mots, dimensions, aperçu | ⏳ |
| Sources et narrateurs | ⏳ |
| Lexique : annotations racines/lemmes, relations, analyses contextuelles par occurrence | ⏳ |
| Parcours et étapes (ordre) | ⏳ |
| Publications (mise en avant) | ⏳ |
| Journal, historique et restauration | ⏳ |
| Utilisateurs et rôles (administrateur seulement) | ⏳ |
| Paramètres (catégories) | ⏳ |

## Non réalisé en V1
| Élément | Raison |
|---|---|
| Traduction française | Aucune source librement réutilisable importée (voir docs/SOURCES.md) |
| Treebank syntaxique QAC | Table prévue, import à développer |
| Variantes de lecture (qirāʾāt) | Pas de source documentée importée |
| Tests statistiques avancés (modèles de référence) | Structure `statistical_analyses` prête ; calculs à définir avec méthode |
| Tests automatisés (unitaires / E2E) | Contrôles par typage, lint, SQL et vérification manuelle |
