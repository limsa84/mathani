-- Import de narrations depuis une source externe (Bab el-Madina) :
-- identifiants externes stables (import idempotent) et jugements des narrateurs.
alter table public.narrations add column if not exists external_ref text unique;
alter table public.narrators  add column if not exists external_ref text unique;
alter table public.narrators  add column if not exists reliability text;        -- classe du jugement (ex. thiqa_imami, daif)
alter table public.narrators  add column if not exists reliability_label text;  -- libellé arabe (ex. ثقة، ضعيف)
alter table public.narrators  add column if not exists reliability_sources text; -- ouvrages de rijal cités
alter table public.sources    add column if not exists external_ref text unique;

create index if not exists narrations_status_idx on public.narrations (status);
create index if not exists narrations_imam_idx on public.narrations (imam_id);
