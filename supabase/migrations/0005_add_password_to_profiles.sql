-- Tambah kolom password ke tabel profiles untuk custom auth
-- Menghilangkan dependency terhadap Supabase Auth

alter table public.profiles
  add column if not exists password_hash text,
  drop constraint if exists profiles_id_fkey;

-- Ubah id dari foreign key ke UUID primary key biasa (tidak terhubung auth.users)
alter table public.profiles
  alter column id drop default,
  add constraint profiles_id_check check (id is not null);

-- Buat index untuk email lookup (faster login)
create index if not exists idx_profiles_email on public.profiles(email);
