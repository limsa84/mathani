# Mathânî — مثاني

Plateforme web d’exploration multidimensionnelle du texte coranique : occurrences, racines,
positions, relations, correspondances documentées et bibliothèque exégétique des douze Imams.

> Hypothèse de recherche : le Coran possède une architecture intentionnelle. La plateforme sert
> à **explorer** et **documenter** cette hypothèse — jamais à la présumer démontrée. Chaque contenu
> affiche son niveau de validation (observation, résultat statistique, relation documentée,
> hypothèse, conclusion étayée).

## Pile technique

| Fonction | Technologie |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) · React 19 · TypeScript |
| Styles | Tailwind CSS 4 (thème clair ivoire / sombre bleu nuit) |
| Visualisations | D3.js (graphes, carte positionnelle) · Apache ECharts (distributions) |
| Données | Supabase PostgreSQL (RLS), Supabase Auth |
| Hébergement | Vercel (région `cdg1`) |

Aucune API d’intelligence artificielle n’est utilisée.

## Démarrer en local

```bash
npm install
cp .env.example .env.local          # renseigner les variables
npm run db:setup                    # migrations + import du corpus (si DATABASE_URL)
npm run dev                         # http://localhost:3000
```

Sans variables Supabase, l’application démarre et affiche des états « non configuré ».

### Tester les migrations sur un PostgreSQL local

```bash
createdb mathani
psql -d mathani -f scripts/db/local-shim.sql   # émule auth.users / auth.uid() / rôles Supabase
DATABASE_URL=postgresql://postgres:***@localhost:5432/mathani ADMIN_EMAILS=moi@exemple.fr npm run db:setup
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run build` | `db:setup` puis `next build` (utilisé par Vercel) |
| `npm run db:setup` | Applique les migrations en attente, synchronise `ADMIN_EMAILS`, importe le corpus s’il est absent |
| `npm run db:migrate` | Migrations seulement |
| `npm run corpus:check` | Vérifie l’alignement Tanzil ↔ Quranic Arabic Corpus sans base |
| `npm run typecheck` / `npm run lint` | Contrôles statiques |

## Organisation

```
data/sources/            sources verbatim (Tanzil, Quranic Arabic Corpus) — jamais modifiées
scripts/corpus/          analyse et alignement déterministes des sources
scripts/db/setup.mjs     migrations versionnées + import reproductible
supabase/migrations/     schéma SQL, RLS, fonctions d’analyse
src/app/                 pages publiques, espace utilisateur, back-office (/admin)
src/lib/data/            accès aux données (corpus, contenus éditoriaux)
src/components/          interface, visualisations, back-office
docs/                    architecture, sources et licences, sauvegarde, suivi
```

## Les trois couches

1. **Corpus de référence** — sourates, versets, occurrences (77 433 mots), lemmes, racines, morphologie.
   Lecture seule pour tous : aucune politique d’écriture et un déclencheur refuse toute modification du texte.
2. **Couche analytique** — analyses contextuelles, relations entre mots/racines/versets, groupes thématiques,
   statistiques, correspondances.
3. **Couche exégétique** — narrations, variantes, narrateurs et chaînes, ouvrages, commentaires.

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Administration

- Créer un compte via `/connexion` avec une adresse listée dans `ADMIN_EMAILS` : le rôle administrateur
  est attribué automatiquement (déclencheur en base). Les administrateurs peuvent ensuite nommer des éditeurs
  dans `/admin/utilisateurs`.
- Toutes les écritures passent par la session de l’utilisateur : les politiques RLS vérifient le rôle en base.
- Chaque modification est journalisée (`audit_logs`) et l’état antérieur conservé (`revision_history`),
  restaurable depuis `/admin/journal`.

## Sources et licences

Texte : [Tanzil Project](https://tanzil.net) (Uthmani 1.1, copie verbatim) · Morphologie :
[Quranic Arabic Corpus](https://corpus.quran.com) v0.4 (GNU GPL). Détails : [docs/SOURCES.md](docs/SOURCES.md).

## Documents

- [Architecture et schéma](docs/ARCHITECTURE.md)
- [Sources et licences](docs/SOURCES.md)
- [Sauvegarde et restauration](docs/SAUVEGARDE.md)
- [Suivi des fonctionnalités](docs/SUIVI.md)
