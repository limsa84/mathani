# Sauvegarde et restauration

## Sauvegardes Supabase
- Offre gratuite : sauvegardes quotidiennes gérées par Supabase (rétention courte) — Dashboard → Database → Backups.
- Recommandé : une sauvegarde manuelle régulière des **contenus éditoriaux** (le corpus se réimporte à l’identique).

## Sauvegarde manuelle (pg_dump)
Utiliser la chaîne du *Session pooler* (Dashboard → Connect → Session pooler) :

```bash
# Schéma + données complètes
pg_dump "$DATABASE_URL" --no-owner --no-privileges -n public -n internal -Fc -f backups/mathani-$(date +%F).dump

# Contenus éditoriaux et utilisateurs uniquement (léger)
pg_dump "$DATABASE_URL" --data-only -Fc -f backups/editorial-$(date +%F).dump \
  -t public.sources -t public.bibliographic_references -t public.narrators -t public.narrations \
  -t public.narration_variants -t public.chains_of_transmission -t public.narration_sources \
  -t public.verse_narrations -t public.commentaries -t public.contextual_analyses -t public.word_relations \
  -t public.verse_relations -t public.thematic_groups -t public.thematic_group_items -t public.statistical_analyses \
  -t public.discovery_categories -t public.discoveries -t public.discovery_links -t public.discovery_edges \
  -t public.discovery_sources -t public.learning_paths -t public.learning_path_steps -t public.profiles \
  -t public.favorites -t public.user_notes -t public.saved_explorations -t public.user_progress \
  -t public.revision_history -t public.audit_logs
```

## Restauration
```bash
# Base vierge : recréer le schéma et le corpus
DATABASE_URL=... npm run db:setup
# Puis restaurer les contenus
pg_restore --data-only --disable-triggers -d "$DATABASE_URL" backups/editorial-AAAA-MM-JJ.dump
```

`--disable-triggers` évite de dupliquer le journal lors de la restauration (nécessite un rôle propriétaire ;
sur Supabase, utiliser l’utilisateur `postgres`).

## Restauration ponctuelle d’un contenu
Depuis `/admin/journal` : chaque modification ou suppression conserve l’état antérieur ; « Restaurer cette
version » le réapplique (correspondances, narrations, parcours, sources, analyses).
