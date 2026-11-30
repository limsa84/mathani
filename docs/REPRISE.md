# Prompt de reprise — projet Mathânî

Copie ce texte dans une nouvelle session Claude (Claude Code de préférence, avec accès au terminal, à GitHub et à un navigateur).

---

Tu reprends le projet **Mathânî (مثاني)**, une plateforme web d'exploration multidimensionnelle du Coran. Le cahier des charges complet a déjà été appliqué. La V1 est développée, mais **pas encore déployée ni testée en ligne**. Réponds-moi toujours en français, de façon concise. Travaille en autonomie et ne me sollicite que pour un secret ou une autorisation que tu ne peux pas obtenir toi-même. Ne prétends jamais qu'une fonctionnalité est terminée tant qu'elle n'a pas été testée.

## Accès et ressources

- **Dépôt GitHub** : `limsa84/mathani` (branche `main`, actuellement public, à repasser en privé). Le dépôt `salimb-commits/mathani` est obsolète : ne pas l'utiliser.
- **Supabase** : projet `mathani`, réf. `sahsyevgyqwthsoakysw`, région Paris, offre Free (organisation « salimb-commits's OrgMathani »).
  - URL : `https://sahsyevgyqwthsoakysw.supabase.co`
  - Clé publique : `sb_publishable_egZplTY7UKPEIBkrVfXR7Q_s1qdZU41`
  - Connexion base (session pooler IPv4) : `postgresql://postgres.sahsyevgyqwthsoakysw:<MOT_DE_PASSE>@aws-0-eu-west-3.pooler.supabase.com:5432/postgres`. Le mot de passe a été régénéré par Salim : demande-le-lui s'il n'est pas déjà dans Vercel.
  - La Data API n'attribue aucun droit automatiquement : tous les droits sont déclarés explicitement dans les migrations.
- **Vercel** : équipe `salim-d329` (Hobby), compte relié à GitHub via **salimb-commits**. salimb-commits doit être collaborateur (écriture) de `limsa84/mathani` pour que l'import fonctionne. L'application GitHub Vercel est déjà autorisée sur `limsa84/mathani`. Aucun domaine personnalisé, aucune dépense.

## Variables d'environnement Vercel (Production et Preview)

- `NEXT_PUBLIC_SUPABASE_URL` = `https://sahsyevgyqwthsoakysw.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_egZplTY7UKPEIBkrVfXR7Q_s1qdZU41`
- `DATABASE_URL` = chaîne du pooler ci-dessus (variable sensible)
- `ADMIN_EMAILS` = adresse(s) e-mail de l'administrateur

La clé `service_role` n'est pas utilisée et ne doit jamais l'être côté client ni dans le dépôt.

## Pile et architecture (déjà en place)

- Next.js **16.4** (App Router, Turbopack, `cacheComponents: false`, `proxy.ts` à la place de middleware), React 19, TypeScript, Tailwind 4, D3, ECharts 6, Supabase (`@supabase/ssr`). **Lis `AGENTS.md` et `node_modules/next/dist/docs/` avant de modifier du code Next.**
- `npm run build` = `node scripts/db/setup.mjs && next build` :
  1. applique les migrations de `supabase/migrations` (suivies dans `internal.schema_migrations`) ;
  2. synchronise `ADMIN_EMAILS` (promotion automatique en admin à l'inscription) ;
  3. importe le corpus s'il est absent ;
  4. exécute `supabase/seed/*.sql` (seeds idempotents, une seule fois).
  Sans `DATABASE_URL`, cette étape est ignorée.
- **Corpus** : sources verbatim dans `data/sources/` (Tanzil Uthmani 1.1 et simple-clean, métadonnées Tanzil, QAC morphologie 0.4 original). Analyse et alignement dans `scripts/corpus/parse.mjs` (`npm run corpus:check`). Résultat : 6 236 versets, 77 433 occurrences, 128 219 segments, 1 642 racines, 5 155 lemmes, 14 624 formes. La basmala préfixée par Tanzil au verset 1 est détectée et non comptée.
- **Schéma** : 3 couches (corpus protégé par déclencheur, analyse, exégèse), plus correspondances, parcours, utilisateurs, audit et historique, avec RLS partout. Détails dans `docs/ARCHITECTURE.md`.
- **Pages publiques** : `/`, `/explorer`, `/explorer/racines`, `/explorer/recherche`, `/sourate/[id]`, `/sourate/[id]/[ayah]`, `/racine/[id]`, `/mot/[id]`, `/forme/[id]`, `/occurrence/[id]`, `/comparer`, `/correspondances(/[slug])`, `/bibliotheque(/[id])`, `/parcours(/[slug])`, `/methode`, `/connexion`, `/compte`.
- **Administration** : `/admin` (tableau de bord), puis correspondances (éléments, relations, sources, aperçu, publication), narrations (versets, chaîne, variantes), sources et narrateurs, lexique et analyses contextuelles, parcours, publications, corpus, journal avec restauration, utilisateurs, paramètres.
- **Tests locaux** : PostgreSQL 16 avec `scripts/db/local-shim.sql` (émule `auth.users`, `auth.uid()` et les rôles Supabase). Migrations, import, RLS, protection du texte, isolation des données utilisateur et contrainte de publication des narrations : tout est validé en SQL. Typage, lint et build de production (43 routes) : OK.

## Ce qui reste à faire, dans l'ordre

1. Vérifier que salimb-commits est collaborateur de `limsa84/mathani`. Créer le projet Vercel `mathani` à partir de ce dépôt avec les 4 variables, puis déployer. Contrôler les logs de build : migrations, import (`[db] import du corpus terminé`), seed, build Next.
2. Dans Supabase → Authentication → URL Configuration : Site URL = URL Vercel de production, Redirect URLs = `https://<url-vercel>/auth/callback` (et `https://*-salim-d329.vercel.app/auth/callback` pour les previews).
3. Tester en ligne, en clair, en sombre et sur mobile : accueil (verset 39:23 interactif), sourates 1, 2, 9 et 55, verset 2:255 (morphologie), racine ر ح م (`rHm`) avec ses trois visualisations, occurrence avec navigation précédente/suivante, recherche (« رحمة », « rHm », « 2:255 », « Maryam »), comparateur `2:255,3:2`, méthode, lisibilité de l'arabe, RTL.
4. Après l'inscription de l'administrateur via `/connexion` : tester le back-office (prévisualiser et publier l'exemple « refrain de la sourate 55 », créer une narration avec une source vérifiée, un parcours, une relation entre racines, une analyse contextuelle, la restauration via le journal, les rôles). Vérifier qu'un compte simple n'accède pas à `/admin` et ne voit pas les brouillons.
5. Vérifier les performances (pages racine des racines fréquentes comme ا ل ه, ~2 850 occurrences) et la pagination.
6. Corriger les défauts trouvés, mettre à jour `docs/SUIVI.md` (statuts réels), committer et pousser.
7. Repasser `limsa84/mathani` en privé. Supprimer `salimb-commits/mathani` et révoquer le jeton GitHub `claude-mathani-push` (compte salimb-commits).
8. Livrer un compte rendu concis : ce qui fonctionne réellement, l'URL, les accès, ce qui reste à faire, les blocages.

## Pistes après la V1 (non faites)

- Traduction française au statut juridique clair (domaine public, par ex. Kasimirski, ou traduction éditoriale propre).
- Treebank syntaxique QAC (table `syntactic_annotations` prête).
- Analyses statistiques avec modèles de référence (table `statistical_analyses`).
- Tests automatisés (Playwright).

## Règles à respecter

- Ne jamais modifier le texte coranique de référence.
- Ne jamais inventer une narration, une référence ou une attribution.
- Toujours distinguer observation, résultat statistique, relation documentée, hypothèse et conclusion étayée.
- Ne pas importer une ressource sans licence claire.
- Aucune API d'IA dans l'application.
- Aucune dépense ni abonnement sans autorisation.
- Ne jamais committer de secrets.
