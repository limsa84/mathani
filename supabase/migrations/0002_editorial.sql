-- =====================================================================
-- Mathani — Migration 0002 : profils, couches analytique et exégétique,
-- correspondances, parcours, espace utilisateur, administration.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.content_status as enum ('brouillon','a_verifier','valide','publie','archive');
create type public.user_role as enum ('user','editor','admin');
create type public.validation_level as enum (
  'observation',          -- 1. Observation vérifiable
  'resultat_statistique', -- 2. Résultat statistique
  'relation_documentee',  -- 3. Relation documentée
  'hypothese',            -- 4. Hypothèse interprétative
  'conclusion_etayee'     -- 5. Conclusion étayée par des sources
);
create type public.verification_status as enum ('a_documenter','source_identifiee','a_verifier','verifiee','publiee');
create type public.interpretive_layer as enum ('zahir','siyaq','tawil','batin');

-- ---------------------------------------------------------------------
-- Profils et rôles
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  role          public.user_role not null default 'user',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table internal.settings (
  key   text primary key,
  value text not null
);

create or replace function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user'::public.user_role)
$$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('editor','admin'))
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Création automatique du profil ; promotion admin si l'e-mail figure dans
-- la liste ADMIN_EMAILS (synchronisée par le script de déploiement).
create or replace function internal.handle_new_user() returns trigger
language plpgsql security definer set search_path = public, internal as $$
declare
  admins text;
begin
  select value into admins from internal.settings where key = 'admin_emails';
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    case when admins is not null and lower(new.email) = any (string_to_array(lower(replace(admins,' ','')), ','))
         then 'admin'::public.user_role else 'user'::public.user_role end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function internal.handle_new_user();

-- Un utilisateur ne peut pas changer son propre rôle
create or replace function internal.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin()
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and auth.uid() is not null then
    raise exception 'Modification du rôle non autorisée';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function internal.protect_profile_role();

-- ---------------------------------------------------------------------
-- Bibliothèque : ouvrages / sources bibliographiques
-- ---------------------------------------------------------------------
create table public.sources (
  id            bigint generated always as identity primary key,
  title         text not null,
  title_ar      text,
  author        text,
  author_ar     text,
  editor        text,
  edition       text,
  year          text,
  url           text,
  description   text,
  status        public.content_status not null default 'brouillon',
  created_by    uuid references auth.users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.bibliographic_references (
  id            bigint generated always as identity primary key,
  source_id     bigint not null references public.sources(id) on delete restrict,
  volume        text,
  page          text,
  chapter       text,
  number        text,
  citation      text,           -- forme normalisée de la référence
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Couche 3 — Exégèse des douze Imams
-- ---------------------------------------------------------------------
create table public.imams (
  id        smallint primary key check (id between 1 and 12),
  name_ar   text not null,
  name_fr   text not null,
  title_ar  text,
  title_fr  text
);

create table public.narrators (
  id          bigint generated always as identity primary key,
  name_ar     text not null,
  name_fr     text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.narrations (
  id                       bigint generated always as identity primary key,
  slug                     text unique,
  title                    text,
  text_ar                  text not null,
  text_fr                  text,
  imam_id                  smallint references public.imams(id),
  source_id                bigint references public.sources(id) on delete restrict,
  volume                   text,
  page                     text,
  chapter                  text,
  number                   text,
  chain_text               text,           -- isnad tel que rapporté dans la source
  layers                   public.interpretive_layer[] not null default '{}',
  editorial_explanation    text,           -- explication éditoriale
  researcher_interpretation text,          -- interprétation du chercheur
  authenticity_assessment  text,           -- évaluation documentée
  verification_status      public.verification_status not null default 'a_documenter',
  status                   public.content_status not null default 'brouillon',
  created_by               uuid references auth.users(id),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint narration_publish_requires_source check (
    status <> 'publie' or (source_id is not null and verification_status in ('verifiee','publiee'))
  )
);
comment on constraint narration_publish_requires_source on public.narrations is
  'Une narration ne peut être publiée que si sa source est renseignée et vérifiée.';

create table public.narration_variants (
  id            bigint generated always as identity primary key,
  narration_id  bigint not null references public.narrations(id) on delete cascade,
  text_ar       text not null,
  text_fr       text,
  source_id     bigint references public.sources(id) on delete restrict,
  volume        text,
  page          text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.chains_of_transmission (
  id            bigint generated always as identity primary key,
  narration_id  bigint not null references public.narrations(id) on delete cascade,
  position      smallint not null,
  narrator_id   bigint not null references public.narrators(id) on delete restrict,
  link_note     text,
  unique (narration_id, position)
);

create table public.narration_sources (
  narration_id  bigint not null references public.narrations(id) on delete cascade,
  reference_id  bigint not null references public.bibliographic_references(id) on delete cascade,
  note          text,
  primary key (narration_id, reference_id)
);

create table public.verse_narrations (
  id             bigint generated always as identity primary key,
  narration_id   bigint not null references public.narrations(id) on delete cascade,
  verse_id       integer not null references public.verses(id),
  occurrence_id  integer references public.occurrences(id),
  word_id        integer references public.words(id),
  layer          public.interpretive_layer,
  note           text,
  created_at     timestamptz not null default now()
);
create index verse_narrations_verse_idx on public.verse_narrations (verse_id);
create index verse_narrations_narr_idx on public.verse_narrations (narration_id);

create table public.commentaries (
  id            bigint generated always as identity primary key,
  title         text not null,
  body          text not null,
  author        text,
  verse_id      integer references public.verses(id),
  narration_id  bigint references public.narrations(id) on delete cascade,
  reference_id  bigint references public.bibliographic_references(id),
  status        public.content_status not null default 'brouillon',
  created_by    uuid references auth.users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Couche 2 — Analyse
-- ---------------------------------------------------------------------
create table public.contextual_analyses (
  id                   bigint generated always as identity primary key,
  occurrence_id        integer not null references public.occurrences(id),
  contextual_meaning   text,
  discourse_function   text,
  grammatical_note     text,
  research_notes       text,
  validation_level     public.validation_level not null default 'observation',
  status               public.content_status not null default 'brouillon',
  created_by           uuid references auth.users(id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index contextual_occ_idx on public.contextual_analyses (occurrence_id);

-- Relations lexicales et sémantiques entre mots (lemmes) ou entre racines
create table public.word_relations (
  id               bigint generated always as identity primary key,
  from_word_id     integer references public.words(id),
  to_word_id       integer references public.words(id),
  from_root_id     integer references public.roots(id),
  to_root_id       integer references public.roots(id),
  relation_type    text not null,   -- proche, oppose, derive, champ_lexical, associe, ...
  description      text,
  validation_level public.validation_level not null default 'observation',
  status           public.content_status not null default 'brouillon',
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint word_relations_endpoints check (
    (from_word_id is not null and to_word_id is not null and from_root_id is null and to_root_id is null)
    or (from_root_id is not null and to_root_id is not null and from_word_id is null and to_word_id is null)
  )
);

-- Relations entre versets/passages (contextuelles, thématiques, structurelles)
create table public.verse_relations (
  id               bigint generated always as identity primary key,
  from_verse_id    integer not null references public.verses(id),
  to_verse_id      integer not null references public.verses(id),
  relation_type    text not null,   -- thematique, structurelle, symetrie, opposition, repetition, ...
  description      text,
  validation_level public.validation_level not null default 'observation',
  status           public.content_status not null default 'brouillon',
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.thematic_groups (
  id           bigint generated always as identity primary key,
  slug         text not null unique,
  title        text not null,
  description  text,
  status       public.content_status not null default 'brouillon',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create table public.thematic_group_items (
  id           bigint generated always as identity primary key,
  group_id     bigint not null references public.thematic_groups(id) on delete cascade,
  verse_id     integer references public.verses(id),
  word_id      integer references public.words(id),
  root_id      integer references public.roots(id),
  note         text,
  constraint thematic_item_one check (num_nonnulls(verse_id, word_id, root_id) = 1)
);

create table public.statistical_analyses (
  id               bigint generated always as identity primary key,
  title            text not null,
  method           text not null,
  corpus_version   text not null,
  counting_rules   text not null,
  limits           text not null,
  parameters       jsonb not null default '{}'::jsonb,
  results          jsonb not null default '{}'::jsonb,
  status           public.content_status not null default 'brouillon',
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Correspondances / découvertes
-- ---------------------------------------------------------------------
create table public.discovery_categories (
  id           bigint generated always as identity primary key,
  slug         text not null unique,
  name         text not null,
  description  text,
  sort         smallint not null default 0
);

create table public.discoveries (
  id                       bigint generated always as identity primary key,
  slug                     text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title                    text not null,
  question                 text not null,          -- question de départ
  summary                  text,                   -- présentation vulgarisée
  first_observations       text,
  body                     text,                   -- description approfondie (markdown)
  relation_explanation     text,
  documentary_justification text,
  limits                   text,                   -- limites et questions ouvertes
  category_id              bigint references public.discovery_categories(id),
  validation_level         public.validation_level not null default 'observation',
  status                   public.content_status not null default 'brouillon',
  featured                 boolean not null default false,
  featured_rank            smallint,
  visualization            jsonb not null default '{"type":"network"}'::jsonb,
  published_at             timestamptz,
  created_by               uuid references auth.users(id),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index discoveries_status_idx on public.discoveries (status, featured);

-- Liens : versets, occurrences, mots, racines, narrations
create table public.discovery_links (
  id             bigint generated always as identity primary key,
  discovery_id   bigint not null references public.discoveries(id) on delete cascade,
  verse_id       integer references public.verses(id),
  occurrence_id  integer references public.occurrences(id),
  word_id        integer references public.words(id),
  root_id        integer references public.roots(id),
  narration_id   bigint references public.narrations(id) on delete cascade,
  role           text,          -- ex. « passage A », « terme pivot »
  note           text,
  sort           smallint not null default 0,
  constraint discovery_link_one check (num_nonnulls(verse_id, occurrence_id, word_id, root_id, narration_id) = 1)
);
create index discovery_links_disc_idx on public.discovery_links (discovery_id, sort);
create index discovery_links_verse_idx on public.discovery_links (verse_id);
create index discovery_links_root_idx on public.discovery_links (root_id);

-- Relations explicites entre éléments d'une correspondance (arêtes du graphe)
create table public.discovery_edges (
  id             bigint generated always as identity primary key,
  discovery_id   bigint not null references public.discoveries(id) on delete cascade,
  from_link_id   bigint not null references public.discovery_links(id) on delete cascade,
  to_link_id     bigint not null references public.discovery_links(id) on delete cascade,
  label          text,
  relation_type  text
);

create table public.discovery_sources (
  id             bigint generated always as identity primary key,
  discovery_id   bigint not null references public.discoveries(id) on delete cascade,
  source_id      bigint references public.sources(id) on delete restrict,
  data_source_id bigint references public.data_sources(id),
  citation       text,
  note           text,
  constraint discovery_source_one check (num_nonnulls(source_id, data_source_id) >= 1)
);

-- ---------------------------------------------------------------------
-- Parcours
-- ---------------------------------------------------------------------
create table public.learning_paths (
  id           bigint generated always as identity primary key,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null,
  summary      text,
  format       text,     -- racine, deux_termes, mot_sourates, passage, thematique, interpretations, narration
  status       public.content_status not null default 'brouillon',
  featured     boolean not null default false,
  created_by   uuid references auth.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create table public.learning_path_steps (
  id            bigint generated always as identity primary key,
  path_id       bigint not null references public.learning_paths(id) on delete cascade,
  position      smallint not null,
  title         text not null,
  body          text,
  verse_id      integer references public.verses(id),
  root_id       integer references public.roots(id),
  word_id       integer references public.words(id),
  discovery_id  bigint references public.discoveries(id) on delete set null,
  narration_id  bigint references public.narrations(id) on delete set null,
  visualization text,   -- distribution | network | none
  unique (path_id, position)
);

-- ---------------------------------------------------------------------
-- Espace utilisateur
-- ---------------------------------------------------------------------
create table public.favorites (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  item_type   text not null check (item_type in ('verse','discovery','root','word','narration','path')),
  item_key    text not null,     -- ex. « 2:255 », slug, id
  label       text,
  created_at  timestamptz not null default now(),
  unique (user_id, item_type, item_key)
);
-- Versets sauvegardés : vue sur les favoris de type verset
create view public.saved_verses with (security_invoker = true) as
  select f.id, f.user_id, f.item_key as verse_ref, f.created_at from public.favorites f where f.item_type = 'verse';

create table public.user_notes (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  target_type text not null check (target_type in ('verse','discovery','root','word','narration','path','free')),
  target_key  text,
  body        text not null check (char_length(body) <= 20000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.saved_explorations (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title       text not null,
  path        text not null check (path ~ '^/'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.user_progress (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  path_id       bigint not null references public.learning_paths(id) on delete cascade,
  last_position smallint not null default 1,
  completed_at  timestamptz,
  updated_at    timestamptz not null default now(),
  unique (user_id, path_id)
);

-- ---------------------------------------------------------------------
-- Administration : journal et historique des révisions
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  table_name  text not null,
  record_id   text,
  created_at  timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.revision_history (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   text not null,
  operation   text not null,
  snapshot    jsonb not null,     -- état AVANT la modification
  actor_id    uuid,
  created_at  timestamptz not null default now()
);
create index revision_history_record_idx on public.revision_history (table_name, record_id, created_at desc);

create or replace function internal.audit_and_revise() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rid text;
begin
  rid := coalesce((to_jsonb(coalesce(new, old))->>'id'), '');
  insert into public.audit_logs (actor_id, action, table_name, record_id)
  values (auth.uid(), lower(tg_op), tg_table_name, rid);
  if tg_op in ('UPDATE','DELETE') then
    insert into public.revision_history (table_name, record_id, operation, snapshot, actor_id)
    values (tg_table_name, rid, lower(tg_op), to_jsonb(old), auth.uid());
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['sources','bibliographic_references','narrations','narration_variants','narrators',
    'commentaries','contextual_analyses','word_relations','verse_relations','thematic_groups','statistical_analyses',
    'discoveries','discovery_links','discovery_sources','discovery_edges','learning_paths','learning_path_steps',
    'chains_of_transmission','verse_narrations','discovery_categories','translations']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function internal.audit_and_revise()', t || '_audit', t);
  end loop;
  foreach t in array array['data_sources','quran_text_versions','surahs','verses','roots','words','word_forms','occurrences',
    'morphological_annotations','syntactic_annotations','translation_resources','translations','profiles','sources',
    'bibliographic_references','narrators','narrations','narration_variants','commentaries','contextual_analyses',
    'word_relations','verse_relations','thematic_groups','statistical_analyses','discoveries','learning_paths',
    'user_notes','saved_explorations','user_progress']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function internal.touch_updated_at()', t || '_touch', t);
  end loop;
end $$;

-- Publication : date automatique
create or replace function internal.set_published_at() returns trigger
language plpgsql as $$
begin
  if new.status = 'publie' and (tg_op = 'INSERT' or old.status is distinct from 'publie') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;
create trigger discoveries_published_at before insert or update on public.discoveries
  for each row execute function internal.set_published_at();
