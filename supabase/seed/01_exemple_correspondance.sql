-- =====================================================================
-- Mathani — Données d’exemple (idempotent, exécuté après l’import) : un exemple de correspondance, en statut
-- « à vérifier » (non publié). Il ne contient que des observations
-- vérifiables, calculées sur le corpus importé, et sert à tester la chaîne
-- éditoriale. L'administrateur peut le publier, le modifier ou le supprimer.
-- =====================================================================
do $$
declare
  d_id bigint;
  r_id integer;
  n_refrain integer;
  n_root integer;
  n_root_55 integer;
  l_first bigint;
  l_last bigint;
  l_root bigint;
begin
  if not exists (select 1 from public.verses) then
    raise notice 'Corpus absent : exemple non créé (il le sera au prochain déploiement).';
    return;
  end if;
  -- créé une seule fois : s'il est supprimé par l'administrateur, il ne revient pas
  if exists (select 1 from internal.settings where key = 'seed_exemple_refrain_55') then return; end if;
  insert into internal.settings (key, value) values ('seed_exemple_refrain_55', now()::text);
  if exists (select 1 from public.discoveries where slug = 'exemple-refrain-sourate-55') then return; end if;

  select id, occurrence_count into r_id, n_root from public.roots where root_bw = 'Alw';
  select count(*) into n_refrain from public.verses v
    where v.text_search = (select text_search from public.verses where surah_id = 55 and ayah = 13);
  select count(*) into n_root_55 from public.occurrences o join public.verses v on v.id = o.verse_id
    where o.root_id = r_id and v.surah_id = 55;

  insert into public.discoveries (slug, title, question, summary, first_observations, relation_explanation, body,
      documentary_justification, limits, category_id, validation_level, status, visualization)
  values (
    'exemple-refrain-sourate-55',
    'Exemple — Le refrain de la sourate ar-Raḥmān',
    'Pourquoi une même phrase revient-elle ' || n_refrain || ' fois dans une seule sourate ?',
    'Dans la sourate 55, la phrase « فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ » revient comme un refrain. Cet exemple ne contient que des observations vérifiables dans le corpus ; il est proposé à l’équipe éditoriale pour vérification.',
    '- La phrase du verset [[55:13]] apparaît dans **' || n_refrain || '** versets du Coran, tous dans la sourate 55.' || E'\n' ||
    '- Première occurrence : [[55:13]] ; dernière : [[55:77]] ; la sourate compte 78 versets.' || E'\n' ||
    '- La racine ا ل و (« bienfaits », آلاء) compte **' || n_root || '** occurrences dans le Coran, dont **' || n_root_55 || '** dans cette sourate — chacune à l’intérieur du refrain.',
    'Dimension structurelle (répétition) et dimension positionnelle (régularité des retours entre 55:13 et 55:77) se recoupent ; la dimension lexicale montre que le terme آلاء est presque exclusivement porté par ce refrain.',
    'À compléter par l’équipe éditoriale : contexte de chaque retour du refrain, ce qui le précède (énumération des bienfaits, puis des avertissements), et confrontation aux sources.',
    'Comptages effectués sur le texte Tanzil uthmani 1.1 (égalité stricte du texte normalisé des versets) et sur la morphologie du Quranic Arabic Corpus v0.4 (racine du radical).',
    'Une répétition constatée n’établit pas, à elle seule, une intention ni une signification : elle constitue une observation (niveau 1). Les interprétations doivent être documentées par des sources avant toute publication.',
    (select id from public.discovery_categories where slug = 'repetition'),
    'observation', 'a_verifier', '{"type":"network"}'::jsonb
  ) returning id into d_id;

  insert into public.discovery_links (discovery_id, verse_id, role, sort)
    values (d_id, (select id from public.verses where surah_id = 55 and ayah = 13), 'première occurrence du refrain', 1)
    returning id into l_first;
  insert into public.discovery_links (discovery_id, verse_id, role, sort)
    values (d_id, (select id from public.verses where surah_id = 55 and ayah = 77), 'dernière occurrence du refrain', 2)
    returning id into l_last;
  insert into public.discovery_links (discovery_id, root_id, role, sort)
    values (d_id, r_id, 'terme pivot : آلاء', 3)
    returning id into l_root;
  insert into public.discovery_edges (discovery_id, from_link_id, to_link_id, label, relation_type)
    values (d_id, l_first, l_last, 'même texte', 'repetition');
  insert into public.discovery_sources (discovery_id, data_source_id, citation)
    select d_id, id, 'Comptages sur le corpus importé' from public.data_sources where slug in ('tanzil-uthmani', 'qac-morphology');
end $$;
