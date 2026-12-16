-- =====================================================================
-- Mathani — Traductions à numérotation propre
--
-- Certaines traductions anciennes (ex. Kazimirski, 1840-1869) suivent une
-- numérotation des versets différente de la numérotation de référence
-- (Tanzil, comput koufi). Les rattacher verset par verset produirait des
-- attributions fausses. Elles sont donc conservées avec la numérotation de
-- leur édition, par sourate, et affichées comme telles.
-- =====================================================================

create table public.translation_passages (
  id           bigint generated always as identity primary key,
  resource_id  bigint not null references public.translation_resources(id) on delete cascade,
  surah_id     smallint not null references public.surahs(id),
  number       smallint not null,          -- numéro du verset dans l'édition traduite
  text         text not null,
  created_at   timestamptz not null default now(),
  unique (resource_id, surah_id, number)
);
create index translation_passages_surah on public.translation_passages (surah_id, resource_id, number);
comment on table public.translation_passages is
  'Texte d''une traduction selon la numérotation de son édition (non alignée verset par verset sur le texte de référence).';

alter table public.translation_passages enable row level security;
grant select on public.translation_passages to anon, authenticated;
create policy translation_passages_read on public.translation_passages for select to anon, authenticated using (true);

-- Précisions sur la ressource : numérotation et état de l'alignement
alter table public.translation_resources
  add column if not exists numbering text not null default 'reference',   -- 'reference' | 'edition'
  add column if not exists notes text;
