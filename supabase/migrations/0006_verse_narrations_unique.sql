-- Un même lien verset–narration n'est enregistré qu'une fois (import ré-exécutable).
delete from public.verse_narrations a
  using public.verse_narrations b
  where a.narration_id = b.narration_id and a.verse_id = b.verse_id and a.id > b.id;
create unique index if not exists verse_narrations_unique_idx on public.verse_narrations (narration_id, verse_id);
