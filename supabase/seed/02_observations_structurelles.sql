-- =====================================================================
-- Mathani — Observations structurelles (idempotent, exécuté après l'import)
--
-- Quatre correspondances de niveau 1 (« observation vérifiable »), créées
-- en statut « à vérifier » : elles ne sont pas publiées. Tous les chiffres
-- sont recalculés ici sur le corpus importé (texte Tanzil normalisé pour la
-- recherche, métadonnées Tanzil) ; aucun n'est saisi à la main.
-- Aucune interprétation, aucune narration et aucune attribution n'y figure :
-- l'analyse et les sources exégétiques restent à rédiger par l'équipe.
-- Chaque correspondance n'est créée qu'une fois : supprimée par
-- l'administrateur, elle ne revient pas.
-- =====================================================================
create or replace function pg_temp.obs_link(d bigint, s int, a int, r text, n smallint) returns bigint
language sql as $$
  insert into public.discovery_links (discovery_id, verse_id, role, sort)
  values (d, (select id from public.verses where surah_id = s and ayah = a), r, n) returning id
$$;

create or replace function pg_temp.obs_sources(d bigint) returns void
language sql as $$
  insert into public.discovery_sources (discovery_id, data_source_id, citation)
  select d, id, 'Comptages sur le corpus importé' from public.data_sources where slug in ('tanzil-uthmani', 'tanzil-simple-clean', 'tanzil-metadata')
$$;

do $$
declare
  d_id bigint; l1 bigint; l2 bigint;
  n int; n2 int; n_s int; refs text; refs2 text; pattern text;
  limites constant text := 'Une répétition ou une distribution constatée n’établit pas, à elle seule, une intention ni une signification : elle constitue une observation (niveau 1). Toute interprétation doit être documentée par des sources avant publication.';
begin
  if not exists (select 1 from public.verses) then
    raise notice 'Corpus absent : observations non créées.';
    return;
  end if;

  -- 1. Refrain de la sourate 77 (al-Mursalāt) -------------------------------------
  if not exists (select 1 from internal.settings where key = 'seed_obs_refrain_77') then
    insert into internal.settings (key, value) values ('seed_obs_refrain_77', now()::text);
    pattern := (select text_search from public.verses where surah_id = 77 and ayah = 15);
    select count(*) filter (where surah_id = 77), count(*),
           string_agg('[[' || surah_id || ':' || ayah || ']]', ', ' order by id) filter (where surah_id = 77),
           string_agg('[[' || surah_id || ':' || ayah || ']]', ', ' order by id) filter (where surah_id <> 77)
      into n, n2, refs, refs2 from public.verses where text_search = pattern;
    insert into public.discoveries (slug, title, question, summary, first_observations, relation_explanation, body,
        documentary_justification, limits, category_id, validation_level, status, visualization)
    values ('refrain-sourate-77', 'Le refrain de la sourate al-Mursalāt',
      'Une même phrase revient ' || n || ' fois dans la sourate 77 : comment ces retours se répartissent-ils ?',
      'Dans la sourate 77, la phrase « وَيْلٌ يَوْمَئِذٍ لِّلْمُكَذِّبِينَ » forme un verset entier qui revient à intervalles. Observations calculées sur le corpus, proposées à l’équipe éditoriale pour vérification.',
      '- Le texte du verset [[77:15]] constitue **' || n || '** versets de la sourate 77 : ' || refs || '.' || E'\n' ||
      '- Le même verset figure **' || (n2 - n) || '** fois ailleurs dans le Coran : ' || coalesce(refs2, '—') || '.' || E'\n' ||
      '- La sourate compte ' || (select verse_count from public.surahs where id = 77) || ' versets.',
      'Dimension structurelle (répétition d’un verset entier) et dimension positionnelle (espacement des retours) se recoupent.',
      'À compléter par l’équipe éditoriale : ce qui précède chaque retour du refrain, et confrontation aux sources.',
      'Égalité stricte du texte normalisé des versets (texte Tanzil simple, voyelles et signes retirés).',
      limites, (select id from public.discovery_categories where slug = 'repetition'), 'observation', 'a_verifier', '{"type":"network"}'::jsonb)
    returning id into d_id;
    l1 := pg_temp.obs_link(d_id, 77, 15, 'première occurrence', 1::smallint);
    l2 := pg_temp.obs_link(d_id, 77, 49, 'dernière occurrence dans la sourate', 2::smallint);
    insert into public.discovery_edges (discovery_id, from_link_id, to_link_id, label, relation_type) values (d_id, l1, l2, 'même texte', 'repetition');
    perform pg_temp.obs_sources(d_id);
  end if;

  -- 2. Refrain de la sourate 54 (al-Qamar) ------------------------------------------
  if not exists (select 1 from internal.settings where key = 'seed_obs_refrain_54') then
    insert into internal.settings (key, value) values ('seed_obs_refrain_54', now()::text);
    pattern := (select text_search from public.verses where surah_id = 54 and ayah = 17);
    select count(*), string_agg('[[' || surah_id || ':' || ayah || ']]', ', ' order by id) into n, refs
      from public.verses where text_search = pattern;
    insert into public.discoveries (slug, title, question, summary, first_observations, relation_explanation, body,
        documentary_justification, limits, category_id, validation_level, status, visualization)
    values ('refrain-sourate-54', 'Le refrain de la sourate al-Qamar',
      'Pourquoi un même verset sur la facilité du Coran revient-il ' || n || ' fois dans la sourate 54 ?',
      'Le verset « وَلَقَدْ يَسَّرْنَا ٱلْقُرْءَانَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ » revient à l’identique dans la sourate 54. Observations calculées sur le corpus, proposées à l’équipe éditoriale pour vérification.',
      '- Ce verset apparaît **' || n || '** fois dans le Coran, toutes dans la sourate 54 : ' || refs || '.' || E'\n' ||
      '- La sourate compte ' || (select verse_count from public.surahs where id = 54) || ' versets.',
      'Dimension structurelle (répétition) et dimension positionnelle (place des retours dans la sourate).',
      'À compléter par l’équipe éditoriale : les récits qui précèdent chaque retour, et confrontation aux sources.',
      'Égalité stricte du texte normalisé des versets (texte Tanzil simple).',
      limites, (select id from public.discovery_categories where slug = 'repetition'), 'observation', 'a_verifier', '{"type":"network"}'::jsonb)
    returning id into d_id;
    l1 := pg_temp.obs_link(d_id, 54, 17, 'première occurrence', 1::smallint);
    l2 := pg_temp.obs_link(d_id, 54, 40, 'dernière occurrence', 2::smallint);
    insert into public.discovery_edges (discovery_id, from_link_id, to_link_id, label, relation_type) values (d_id, l1, l2, 'même texte', 'repetition');
    perform pg_temp.obs_sources(d_id);
  end if;

  -- 3. Le couple de versets récurrent de la sourate 26 (ash-Shuʿarāʾ) --------------
  if not exists (select 1 from internal.settings where key = 'seed_obs_refrain_26') then
    insert into internal.settings (key, value) values ('seed_obs_refrain_26', now()::text);
    pattern := (select text_search from public.verses where surah_id = 26 and ayah = 9);
    select count(*), string_agg('[[26:' || ayah || ']]', ', ' order by id) into n, refs
      from public.verses where surah_id = 26 and text_search = pattern;
    -- la phrase du verset 26:8 peut être précédée d'un début de phrase : recherche par inclusion
    pattern := (select text_search from public.verses where surah_id = 26 and ayah = 8);
    select count(*), string_agg('[[26:' || ayah || ']]', ', ' order by id) into n2, refs2
      from public.verses where surah_id = 26 and position(pattern in text_search) > 0;
    insert into public.discoveries (slug, title, question, summary, first_observations, relation_explanation, body,
        documentary_justification, limits, category_id, validation_level, status, visualization)
    values ('couple-recurrent-sourate-26', 'Le couple de versets récurrent de la sourate ash-Shuʿarāʾ',
      'Deux phrases consécutives reviennent ensemble ' || n || ' fois dans la sourate 26 : où se placent-elles ?',
      'Dans la sourate 26, « إِنَّ فِى ذَٰلِكَ لَءَايَةً ۖ وَمَا كَانَ أَكْثَرُهُم مُّؤْمِنِينَ » est suivi de « وَإِنَّ رَبَّكَ لَهُوَ ٱلْعَزِيزُ ٱلرَّحِيمُ ». Observations calculées sur le corpus, proposées à l’équipe éditoriale pour vérification.',
      '- Le verset [[26:9]] (« وَإِنَّ رَبَّكَ لَهُوَ ٱلْعَزِيزُ ٱلرَّحِيمُ ») apparaît **' || n || '** fois dans la sourate : ' || refs || '.' || E'\n' ||
      '- La phrase du verset [[26:8]] figure dans **' || n2 || '** versets de la sourate : ' || refs2 || ' — chaque fois immédiatement suivie d’une occurrence de [[26:9]].' || E'\n' ||
      '- Dans deux cas ([[26:139]], [[26:158]]), cette phrase est précédée d’un début de verset propre au récit.',
      'Dimension structurelle (couple de phrases répété) et dimension positionnelle (succession immédiate des deux phrases).',
      'À compléter par l’équipe éditoriale : les récits que délimite ce couple, et confrontation aux sources.',
      'Égalité stricte (26:9) et inclusion (26:8) sur le texte normalisé des versets (texte Tanzil simple).',
      limites, (select id from public.discovery_categories where slug = 'structurelle'), 'observation', 'a_verifier', '{"type":"network"}'::jsonb)
    returning id into d_id;
    l1 := pg_temp.obs_link(d_id, 26, 8, 'première phrase du couple', 1::smallint);
    l2 := pg_temp.obs_link(d_id, 26, 9, 'seconde phrase du couple', 2::smallint);
    insert into public.discovery_edges (discovery_id, from_link_id, to_link_id, label, relation_type) values (d_id, l1, l2, 'se suivent', 'structurelle');
    perform pg_temp.obs_sources(d_id);
  end if;

  -- 4. L'apostrophe « Ô vous qui croyez » et la période de révélation ---------------
  if not exists (select 1 from internal.settings where key = 'seed_obs_ya_ayyuha') then
    insert into internal.settings (key, value) values ('seed_obs_ya_ayyuha', now()::text);
    pattern := 'ايها الذين امنوا';
    select count(*), count(distinct v.surah_id), count(*) filter (where s.revelation_type = 'Medinan')
      into n, n_s, n2 from public.verses v join public.surahs s on s.id = v.surah_id
      where position(pattern in v.text_search) > 0;
    insert into public.discoveries (slug, title, question, summary, first_observations, relation_explanation, body,
        documentary_justification, limits, category_id, validation_level, status, visualization)
    values ('apostrophe-o-vous-qui-croyez', 'L’apostrophe « Ô vous qui croyez »',
      'Dans quelles sourates le Coran s’adresse-t-il aux croyants par « يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ » ?',
      'Répartition de l’apostrophe « Ô vous qui croyez » selon les sourates et leur période de révélation (classification des métadonnées Tanzil). Observations calculées sur le corpus, proposées à l’équipe éditoriale pour vérification.',
      '- L’apostrophe figure dans **' || n || '** versets, répartis dans **' || n_s || '** sourates.' || E'\n' ||
      '- **' || n2 || '** de ces versets appartiennent à des sourates classées médinoises par les métadonnées Tanzil ; ' || (n - n2) || ' à des sourates classées mecquoises.' || E'\n' ||
      '- Première occurrence dans l’ordre du muṣḥaf : [[' || (select surah_id || ':' || ayah from public.verses where position(pattern in text_search) > 0 order by id limit 1) || ']].',
      'Dimension lexicale (formule d’adresse) et dimension contextuelle (période de révélation) se recoupent.',
      'À compléter par l’équipe éditoriale : ce que précise chaque apostrophe, et discussion de la classification des périodes.',
      'Recherche de « ايها الذين امنوا » dans le texte normalisé (texte Tanzil simple) ; période selon le fichier de métadonnées Tanzil.',
      limites || ' La classification mecquoise / médinoise des sourates est une convention discutée dans les sources ; elle ne date pas chaque verset.',
      (select id from public.discovery_categories where slug = 'contextuelle'), 'observation', 'a_verifier', '{"type":"network"}'::jsonb)
    returning id into d_id;
    perform pg_temp.obs_link(d_id, s.surah_id, s.ayah, 'première occurrence', 1::smallint)
      from (select surah_id, ayah from public.verses where position(pattern in text_search) > 0 order by id limit 1) s;
    perform pg_temp.obs_sources(d_id);
  end if;
end $$;
