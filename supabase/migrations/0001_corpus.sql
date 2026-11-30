-- =====================================================================
-- Mathani — Migration 0001 : Couche 1 — Corpus de référence
-- Le texte coranique de référence n'est jamais modifiable depuis
-- l'application : aucune politique d'écriture, et un déclencheur bloque
-- toute mise à jour des colonnes textuelles de référence.
-- =====================================================================

create extension if not exists pg_trgm;
create extension if not exists unaccent;

create schema if not exists internal;

-- ---------------------------------------------------------------------
-- Provenance des données importées
-- ---------------------------------------------------------------------
create table public.data_sources (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  name          text not null,
  url           text not null,
  author        text,
  version       text,
  imported_at   timestamptz,
  license       text not null,
  reuse_terms   text not null,
  restrictions  text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.data_sources is 'Provenance, version et licence de chaque ressource importée.';

create table public.quran_text_versions (
  id              bigint generated always as identity primary key,
  code            text not null unique,
  data_source_id  bigint not null references public.data_sources(id),
  script          text not null,             -- uthmani | simple-clean
  description     text,
  is_reference    boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index quran_text_versions_one_reference on public.quran_text_versions (is_reference) where is_reference;

-- ---------------------------------------------------------------------
-- Sourates et versets
-- ---------------------------------------------------------------------
create table public.surahs (
  id                smallint primary key check (id between 1 and 114),
  name_ar           text not null,
  name_translit     text not null,
  name_en           text not null,
  name_fr           text,
  revelation_type   text not null check (revelation_type in ('Meccan','Medinan')),
  revelation_order  smallint not null check (revelation_order between 1 and 114),
  verse_count       smallint not null,
  word_count        integer not null default 0,
  rukus             smallint,
  first_verse_id    integer not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.verses (
  id               integer primary key,      -- index global 1..6236
  surah_id         smallint not null references public.surahs(id),
  ayah             smallint not null check (ayah > 0),
  text_uthmani     text not null,            -- copie verbatim Tanzil (reference)
  text_clean       text not null,            -- Tanzil simple-clean (recherche)
  text_search      text not null,            -- normalisation dérivée (index)
  basmala_prefix   boolean not null default false,
  word_count       smallint not null,
  juz              smallint check (juz between 1 and 30),
  hizb_quarter     smallint check (hizb_quarter between 1 and 240),
  page             smallint check (page between 1 and 604),
  sajda            text,                     -- recommended | obligatory
  text_version_id  bigint not null references public.quran_text_versions(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (surah_id, ayah)
);
create index verses_surah_idx on public.verses (surah_id, ayah);
create index verses_search_trgm on public.verses using gin (text_search gin_trgm_ops);

-- ---------------------------------------------------------------------
-- Lexique : racines, mots (lemmes), formes, occurrences
-- ---------------------------------------------------------------------
create table public.roots (
  id               integer generated always as identity primary key,
  root_ar          text not null unique,     -- ex. « ر ح م »
  root_bw          text not null unique,     -- translittération QAC
  letters          text not null,            -- forme compacte « رحم » (recherche)
  occurrence_count integer not null default 0,
  lemma_count      integer not null default 0,
  surah_count      smallint not null default 0,
  meaning_fr       text,                     -- annotation éditoriale
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index roots_letters_idx on public.roots (letters);

create table public.words (
  id               integer generated always as identity primary key,
  lemma_ar         text not null,
  lemma_bw         text not null,
  root_id          integer references public.roots(id),
  pos              text,                     -- catégorie QAC principale
  lemma_search     text not null,
  occurrence_count integer not null default 0,
  definition_fr    text,                     -- annotation éditoriale
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (lemma_bw, pos)
);
comment on table public.words is 'Entrées lexicales (lemmes) issues du Quranic Arabic Corpus.';
create index words_root_idx on public.words (root_id);
create index words_search_trgm on public.words using gin (lemma_search gin_trgm_ops);

create table public.word_forms (
  id               integer generated always as identity primary key,
  form_search      text not null unique,     -- forme normalisée (sans voyelles)
  occurrence_count integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index word_forms_trgm on public.word_forms using gin (form_search gin_trgm_ops);

create table public.occurrences (
  id               integer primary key,      -- index global 1..N dans le Coran
  verse_id         integer not null references public.verses(id),
  position         smallint not null check (position > 0),
  text             text not null,            -- token verbatim du texte Tanzil
  trailing_marks   text,                     -- signes de pause qui suivent
  word_form_id     integer not null references public.word_forms(id),
  word_id          integer references public.words(id),
  root_id          integer references public.roots(id),
  pos              text,
  qac_location     text,                     -- « s:v:w » dans le QAC v0.4
  qac_match        text not null default 'exact' check (qac_match in ('exact','partial')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (verse_id, position)
);
create index occurrences_root_idx on public.occurrences (root_id, id);
create index occurrences_word_idx on public.occurrences (word_id, id);
create index occurrences_form_idx on public.occurrences (word_form_id, id);

create table public.morphological_annotations (
  id               integer generated always as identity primary key,
  occurrence_id    integer not null references public.occurrences(id),
  segment          smallint not null,
  kind             text not null check (kind in ('PREFIX','STEM','SUFFIX')),
  form_ar          text not null,
  form_bw          text not null,
  tag              text not null,
  features         jsonb not null default '{}'::jsonb,
  raw              text not null,            -- chaîne de traits QAC d'origine
  data_source_id   bigint not null references public.data_sources(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (occurrence_id, segment)
);
create index morph_occ_idx on public.morphological_annotations (occurrence_id);

-- Prévu pour l'import ultérieur du Treebank syntaxique (non importé en V1)
create table public.syntactic_annotations (
  id               bigint generated always as identity primary key,
  occurrence_id    integer references public.occurrences(id),
  verse_id         integer not null references public.verses(id),
  relation         text not null,
  head_occurrence_id integer references public.occurrences(id),
  details          jsonb not null default '{}'::jsonb,
  data_source_id   bigint references public.data_sources(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Traductions (ressources et textes)
create table public.translation_resources (
  id               bigint generated always as identity primary key,
  code             text not null unique,
  language         text not null,
  name             text not null,
  translator       text,
  data_source_id   bigint references public.data_sources(id),
  is_editorial     boolean not null default false, -- saisie par l'équipe
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create table public.translations (
  id               bigint generated always as identity primary key,
  resource_id      bigint not null references public.translation_resources(id) on delete cascade,
  verse_id         integer not null references public.verses(id),
  text             text not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (resource_id, verse_id)
);

-- ---------------------------------------------------------------------
-- Protection du texte de référence
-- ---------------------------------------------------------------------
create or replace function internal.forbid_reference_text_update() returns trigger
language plpgsql as $$
begin
  if current_setting('mathani.corpus_import', true) = 'on' then
    return new;
  end if;
  if tg_table_name = 'verses' and (new.text_uthmani is distinct from old.text_uthmani or new.surah_id is distinct from old.surah_id or new.ayah is distinct from old.ayah) then
    raise exception 'Le texte coranique de référence ne peut pas être modifié (%).', old.id;
  end if;
  if tg_table_name = 'occurrences' and (new.text is distinct from old.text or new.verse_id is distinct from old.verse_id or new.position is distinct from old.position) then
    raise exception 'Les occurrences du texte de référence ne peuvent pas être modifiées (%).', old.id;
  end if;
  return new;
end $$;

create trigger verses_protect before update on public.verses
  for each row execute function internal.forbid_reference_text_update();
create trigger occurrences_protect before update on public.occurrences
  for each row execute function internal.forbid_reference_text_update();

-- updated_at automatique
create or replace function internal.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
