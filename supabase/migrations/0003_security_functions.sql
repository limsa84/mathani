-- =====================================================================
-- Mathani — Migration 0003 : droits, RLS, fonctions d'analyse, référentiels
-- =====================================================================

-- ---------------------------------------------------------------------
-- Droits de base (le projet n'accorde pas automatiquement l'accès API)
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on schema internal from anon, authenticated;

-- Activation de RLS sur toutes les tables publiques
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Corpus : lecture publique, aucune écriture client (sauf annotations
-- éditoriales sur racines / lemmes et traductions éditoriales).
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['data_sources','quran_text_versions','surahs','verses','roots','words','word_forms',
    'occurrences','morphological_annotations','syntactic_annotations','translation_resources','translations','imams',
    'discovery_categories']
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
  end loop;
end $$;

grant update (meaning_fr, notes) on public.roots to authenticated;
grant update (definition_fr, notes) on public.words to authenticated;
create policy roots_editor_update on public.roots for update to authenticated using (public.is_editor()) with check (public.is_editor());
create policy words_editor_update on public.words for update to authenticated using (public.is_editor()) with check (public.is_editor());

grant insert, update, delete on public.translations to authenticated;
create policy translations_editor_write on public.translations for all to authenticated
  using (public.is_editor() and exists (select 1 from public.translation_resources r where r.id = resource_id and r.is_editorial))
  with check (public.is_editor() and exists (select 1 from public.translation_resources r where r.id = resource_id and r.is_editorial));

grant insert, update, delete on public.discovery_categories to authenticated;
create policy discovery_categories_editor_write on public.discovery_categories for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- ---------------------------------------------------------------------
-- Contenus éditoriaux avec statut : public = publiés ; éditeurs = tout
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['sources','narrations','commentaries','contextual_analyses','word_relations',
    'verse_relations','thematic_groups','statistical_analyses','discoveries','learning_paths']
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for select to anon, authenticated using (status = 'publie' or public.is_editor())$p$, t || '_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_editor())', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_editor()) with check (public.is_editor())', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_editor())', t || '_delete', t);
  end loop;
end $$;

-- Tables liées : visibles si le parent est visible
create or replace function internal.parent_visible(p_table text, p_id bigint) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  if public.is_editor() then return true; end if;
  execute format('select exists(select 1 from public.%I where id = $1 and status = ''publie'')', p_table) into ok using p_id;
  return ok;
end $$;
grant usage on schema internal to anon, authenticated;
grant execute on function internal.parent_visible(text, bigint) to anon, authenticated;

do $$
declare
  r record;
begin
  for r in select * from (values
    ('bibliographic_references','sources','source_id'),
    ('narration_variants','narrations','narration_id'),
    ('chains_of_transmission','narrations','narration_id'),
    ('narration_sources','narrations','narration_id'),
    ('verse_narrations','narrations','narration_id'),
    ('thematic_group_items','thematic_groups','group_id'),
    ('discovery_links','discoveries','discovery_id'),
    ('discovery_edges','discoveries','discovery_id'),
    ('discovery_sources','discoveries','discovery_id'),
    ('learning_path_steps','learning_paths','path_id')
  ) as x(child, parent, fk)
  loop
    execute format('grant select on public.%I to anon, authenticated', r.child);
    execute format('grant insert, update, delete on public.%I to authenticated', r.child);
    execute format('create policy %I on public.%I for select to anon, authenticated using (internal.parent_visible(%L, %I))', r.child || '_read', r.child, r.parent, r.fk);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_editor()) with check (public.is_editor())', r.child || '_write', r.child);
  end loop;
end $$;

-- Narrateurs : lecture publique, écriture éditeurs
grant select on public.narrators to anon, authenticated;
grant insert, update, delete on public.narrators to authenticated;
create policy narrators_read on public.narrators for select to anon, authenticated using (true);
create policy narrators_write on public.narrators for all to authenticated using (public.is_editor()) with check (public.is_editor());

-- ---------------------------------------------------------------------
-- Profils
-- ---------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (display_name, role) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- Données personnelles : chaque utilisateur ne voit que les siennes
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['favorites','user_notes','saved_explorations','user_progress'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_owner', t);
  end loop;
end $$;
grant select on public.saved_verses to authenticated;

-- ---------------------------------------------------------------------
-- Journal et historique : lecture éditeurs, écriture par déclencheurs seulement
-- ---------------------------------------------------------------------
grant select on public.audit_logs, public.revision_history to authenticated;
create policy audit_logs_read on public.audit_logs for select to authenticated using (public.is_editor());
create policy revision_history_read on public.revision_history for select to authenticated using (public.is_editor());

grant usage, select on all sequences in schema public to authenticated;

-- ---------------------------------------------------------------------
-- Fonctions d'analyse déterministes (lecture seule, invoquées via RPC)
-- ---------------------------------------------------------------------
create or replace function public.root_distribution(p_root integer)
returns table (surah_id smallint, occurrences bigint)
language sql stable set search_path = public as $$
  select v.surah_id, count(*)::bigint
  from public.occurrences o join public.verses v on v.id = o.verse_id
  where o.root_id = p_root
  group by v.surah_id order by v.surah_id
$$;

create or replace function public.word_distribution(p_word integer)
returns table (surah_id smallint, occurrences bigint)
language sql stable set search_path = public as $$
  select v.surah_id, count(*)::bigint
  from public.occurrences o join public.verses v on v.id = o.verse_id
  where o.word_id = p_word
  group by v.surah_id order by v.surah_id
$$;

-- Racines co-présentes dans les mêmes versets que la racine donnée
create or replace function public.root_cooccurrences(p_root integer, p_limit integer default 20)
returns table (root_id integer, root_ar text, shared_verses bigint, total_occurrences integer)
language sql stable set search_path = public as $$
  with vs as (select distinct verse_id from public.occurrences where root_id = p_root)
  select r.id, r.root_ar, count(distinct o.verse_id)::bigint, r.occurrence_count
  from vs join public.occurrences o on o.verse_id = vs.verse_id
  join public.roots r on r.id = o.root_id
  where o.root_id <> p_root
  group by r.id, r.root_ar, r.occurrence_count
  order by 3 desc, r.occurrence_count asc
  limit least(greatest(p_limit, 1), 60)
$$;

-- Positions relatives des occurrences (dimension positionnelle)
create or replace function public.root_positions(p_root integer)
returns table (occurrence_id integer, surah_id smallint, ayah smallint, word_position smallint,
               verse_word_count smallint, surah_verse_count smallint, global_index integer)
language sql stable set search_path = public as $$
  select o.id, v.surah_id, v.ayah, o.position, v.word_count, s.verse_count, o.id
  from public.occurrences o
  join public.verses v on v.id = o.verse_id
  join public.surahs s on s.id = v.surah_id
  where o.root_id = p_root
  order by o.id
  limit 5000
$$;

create or replace function public.corpus_stats()
returns table (surahs bigint, verses bigint, occurrences bigint, words bigint, roots bigint, morph bigint)
language sql stable set search_path = public as $$
  select (select count(*) from public.surahs), (select count(*) from public.verses),
         (select count(*) from public.occurrences), (select count(*) from public.words),
         (select count(*) from public.roots), (select count(*) from public.morphological_annotations)
$$;

grant execute on function public.root_distribution(integer), public.word_distribution(integer),
  public.root_cooccurrences(integer, integer), public.root_positions(integer), public.corpus_stats()
  to anon, authenticated;
grant execute on function public.is_editor(), public.is_admin(), public.current_role_name() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Référentiels
-- ---------------------------------------------------------------------
insert into public.imams (id, name_ar, name_fr, title_ar, title_fr) values
  (1,  'علي بن أبي طالب', 'ʿAlī ibn Abī Ṭālib', 'أمير المؤمنين', 'Amīr al-Muʾminīn'),
  (2,  'الحسن بن علي', 'al-Ḥasan ibn ʿAlī', 'المجتبى', 'al-Mujtabā'),
  (3,  'الحسين بن علي', 'al-Ḥusayn ibn ʿAlī', 'سيد الشهداء', 'Sayyid al-Shuhadāʾ'),
  (4,  'علي بن الحسين', 'ʿAlī ibn al-Ḥusayn', 'زين العابدين', 'Zayn al-ʿĀbidīn'),
  (5,  'محمد بن علي', 'Muḥammad ibn ʿAlī', 'الباقر', 'al-Bāqir'),
  (6,  'جعفر بن محمد', 'Jaʿfar ibn Muḥammad', 'الصادق', 'al-Ṣādiq'),
  (7,  'موسى بن جعفر', 'Mūsā ibn Jaʿfar', 'الكاظم', 'al-Kāẓim'),
  (8,  'علي بن موسى', 'ʿAlī ibn Mūsā', 'الرضا', 'al-Riḍā'),
  (9,  'محمد بن علي', 'Muḥammad ibn ʿAlī', 'الجواد', 'al-Jawād'),
  (10, 'علي بن محمد', 'ʿAlī ibn Muḥammad', 'الهادي', 'al-Hādī'),
  (11, 'الحسن بن علي', 'al-Ḥasan ibn ʿAlī', 'العسكري', 'al-ʿAskarī'),
  (12, 'محمد بن الحسن', 'Muḥammad ibn al-Ḥasan', 'المهدي', 'al-Mahdī')
on conflict (id) do nothing;

insert into public.discovery_categories (slug, name, description, sort) values
  ('lexicale', 'Correspondance lexicale', 'Relations entre mots ou formes.', 1),
  ('racines', 'Correspondance entre racines', 'Relations entre familles lexicales.', 2),
  ('contextuelle', 'Correspondance contextuelle', 'Usages comparés selon le contexte.', 3),
  ('thematique', 'Correspondance thématique', 'Passages réunis par un thème.', 4),
  ('structurelle', 'Correspondance structurelle', 'Architecture, organisation, construction.', 5),
  ('positionnelle', 'Correspondance positionnelle', 'Places et distances des occurrences.', 6),
  ('repetition', 'Répétition', 'Expressions ou formules répétées.', 7),
  ('symetrie', 'Symétrie', 'Constructions en miroir.', 8),
  ('opposition', 'Opposition', 'Termes ou passages en contraste.', 9),
  ('association', 'Association entre mots', 'Mots qui apparaissent ensemble.', 10),
  ('numerique', 'Correspondance numérique', 'Comptages — toujours avec méthode et limites.', 11),
  ('exegetique', 'Correspondance exégétique', 'Éclairages issus des narrations.', 12),
  ('passages-eloignes', 'Passages éloignés', 'Relations entre passages distants.', 13)
on conflict (slug) do nothing;
