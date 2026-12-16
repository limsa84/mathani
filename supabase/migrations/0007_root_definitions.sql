-- Définitions lexicographiques des racines (sources classiques citées).
create table if not exists public.root_definitions (
  id         bigint generated always as identity primary key,
  root_id    integer not null references public.roots(id) on delete cascade,
  source     text not null,              -- ex. maqayis
  headword   text,                       -- entrée telle qu'elle figure dans l'ouvrage
  volume     smallint,
  page       text,
  text_ar    text not null,              -- texte de l'article, tel quel
  created_at timestamptz not null default now(),
  unique (root_id, source)
);
alter table public.root_definitions enable row level security;
grant select on public.root_definitions to anon, authenticated;
drop policy if exists root_definitions_read on public.root_definitions;
create policy root_definitions_read on public.root_definitions for select using (true);
