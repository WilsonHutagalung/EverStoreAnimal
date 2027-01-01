-- =========================================================================
-- Skema Database Toko Ball Python (PRD Draf 2 - 30 Desember 2026)
-- Mendukung: Tahap 1 (MVP) & Tahap 2 (Akun, Kunci 24 Jam, Bukti, Verifikasi)
-- Jalankan di Supabase SQL Editor atau via `supabase db push`
-- =========================================================================

create extension if not exists pgcrypto;

-- 1. Tabel Profil Pengguna (terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'buyer' check (role in ('buyer', 'admin')),
  created_at timestamptz not null default now()
);

-- Fungsi pembantu admin (security definer agar aman dipakai dalam kebijakan RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Trigger otomatis membuat profil saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'buyer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Tabel Ular (Spesimen)
create table if not exists public.snakes (
  id uuid primary key default gen_random_uuid(),
  collection_no text not null unique,
  slug text not null unique,
  morph text not null,
  genetics text[] not null default '{}',
  sex text not null check (sex in ('Jantan', 'Betina')),
  weight_grams integer not null check (weight_grams > 0),
  hatch_date date not null,
  price integer not null check (price > 0),
  status text not null default 'Tersedia' check (status in ('Tersedia', 'Dikunci', 'Terjual')),
  locked_until timestamptz,
  locked_by uuid references public.profiles(id) on delete set null,
  feeder_info text not null default '',
  temperament text not null default 'Tenang',
  description text not null default '',
  feeding_logs jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_snakes_status on public.snakes(status);
create index if not exists idx_snakes_morph on public.snakes(morph);
create index if not exists idx_snakes_created_at on public.snakes(created_at desc);

-- 3. Tabel Foto Ular
create table if not exists public.snake_photos (
  id uuid primary key default gen_random_uuid(),
  snake_id uuid not null references public.snakes(id) on delete cascade,
  url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_snake_photos_snake_id on public.snake_photos(snake_id, sort_order);

-- 4. Tabel Pesanan
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  snake_id uuid not null references public.snakes(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  amount integer not null check (amount > 0),
  order_status text not null default 'menunggu_bayar' check (
    order_status in (
      'menunggu_bayar',
      'menunggu_verifikasi',
      'terverifikasi',
      'dikirim',
      'selesai',
      'ditolak',
      'kedaluwarsa',
      'dibatalkan'
    )
  ),
  shipping_name text not null,
  shipping_phone text not null,
  shipping_address text not null,
  tracking_number text,
  admin_notes text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Jaminan keras di tingkat database: SATU ULAR TIDAK BISA DIPESAN DUA ORANG sekaligus
create unique index if not exists uniq_active_order_per_snake
  on public.orders(snake_id)
  where order_status in ('menunggu_bayar', 'menunggu_verifikasi', 'terverifikasi', 'dikirim', 'selesai');

create index if not exists idx_orders_buyer_id on public.orders(buyer_id, created_at desc);

-- 5. Tabel Pembayaran (Bukti Transfer)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  proof_path text not null,
  bank_sender text not null default '',
  account_name text not null default '',
  amount integer not null check (amount > 0),
  status text not null default 'menunggu' check (status in ('menunggu', 'disetujui', 'ditolak')),
  review_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Trigger updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_snakes_updated_at on public.snakes;
create trigger trg_snakes_updated_at before update on public.snakes
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
  for each row execute function public.touch_updated_at();

-- =========================================================================
-- 6. Fungsi Atomik Penguncian, Pembayaran, Verifikasi, dan Kedaluwarsa
-- =========================================================================

-- Melepas semua kunci 24 jam yang lewat TANPA bukti bayar
create or replace function public.release_expired_locks()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  released_count integer := 0;
begin
  -- Tandai pesanan menunggu_bayar yang melewati expires_at sebagai kedaluwarsa
  with expired as (
    update public.orders o
    set order_status = 'kedaluwarsa',
        admin_notes = coalesce(o.admin_notes, 'Kedaluwarsa otomatis setelah 24 jam tanpa bukti bayar.')
    where o.order_status = 'menunggu_bayar'
      and o.expires_at < now()
      and not exists (
        select 1 from public.payments p where p.order_id = o.id
      )
    returning o.snake_id
  )
  update public.snakes s
  set status = 'Tersedia',
      locked_until = null,
      locked_by = null
  from expired e
  where s.id = e.snake_id
    and s.status = 'Dikunci';

  get diagnostics released_count = row_count;

  -- Pengaman tambahan bila status ular terlanjur dikunci dengan locked_until lewat
  update public.snakes s
  set status = 'Tersedia',
      locked_until = null,
      locked_by = null
  where s.status = 'Dikunci'
    and s.locked_until is not null
    and s.locked_until < now()
    and not exists (
      select 1 from public.orders o
      where o.snake_id = s.id
        and o.order_status = 'menunggu_verifikasi'
    );

  return released_count;
end;
$$;

-- Mengunci ular secara atomik (SELECT FOR UPDATE) agar tidak bentrok
create or replace function public.lock_snake_and_create_order(
  p_snake_id uuid,
  p_shipping_name text,
  p_shipping_phone text,
  p_shipping_address text
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_snake public.snakes;
  v_order public.orders;
  v_expires timestamptz := now() + interval '24 hours';
  v_code text;
begin
  if v_user_id is null then
    raise exception 'Silakan login terlebih dahulu.';
  end if;

  -- Bersihkan kunci kedaluwarsa terlebih dahulu
  perform public.release_expired_locks();

  -- Kunci baris ular secara eksklusif hingga transaksi selesai
  select * into v_snake
  from public.snakes
  where id = p_snake_id
  for update;

  if not found then
    raise exception 'Spesimen ular tidak ditemukan.';
  end if;

  if v_snake.status <> 'Tersedia' then
    raise exception 'Maaf, ular ini sedang % dan tidak dapat dipesan.', lower(v_snake.status);
  end if;

  v_code := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 5));

  update public.snakes
  set status = 'Dikunci',
      locked_until = v_expires,
      locked_by = v_user_id
  where id = v_snake.id;

  insert into public.orders (
    order_code, snake_id, buyer_id, amount, order_status,
    shipping_name, shipping_phone, shipping_address, expires_at
  )
  values (
    v_code, v_snake.id, v_user_id, v_snake.price, 'menunggu_bayar',
    trim(p_shipping_name), trim(p_shipping_phone), trim(p_shipping_address), v_expires
  )
  returning * into v_order;

  return v_order;
end;
$$;

-- Unggah bukti bayar -> status menjadi menunggu_verifikasi & kunci bertahan sampai admin memutuskan
create or replace function public.submit_payment_proof(
  p_order_id uuid,
  p_proof_path text,
  p_bank_sender text,
  p_account_name text
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders;
  v_payment public.payments;
begin
  if v_user_id is null then
    raise exception 'Silakan login terlebih dahulu.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found or (v_order.buyer_id <> v_user_id and not public.is_admin()) then
    raise exception 'Pesanan tidak ditemukan.';
  end if;

  if v_order.order_status <> 'menunggu_bayar' then
    raise exception 'Status pesanan tidak memungkinkan unggah bukti baru.';
  end if;

  insert into public.payments (
    order_id, buyer_id, proof_path, bank_sender, account_name, amount, status
  )
  values (
    v_order.id, v_order.buyer_id, p_proof_path, trim(p_bank_sender), trim(p_account_name), v_order.amount, 'menunggu'
  )
  on conflict (order_id) do update
  set proof_path = excluded.proof_path,
      bank_sender = excluded.bank_sender,
      account_name = excluded.account_name,
      status = 'menunggu',
      review_note = null
  returning * into v_payment;

  update public.orders
  set order_status = 'menunggu_verifikasi'
  where id = v_order.id;

  -- Hapus batas locked_until karena bukti sudah diunggah:
  -- kunci berlaku sampai admin memutuskan (PRD Bagian 5)
  update public.snakes
  set status = 'Dikunci',
      locked_until = null
  where id = v_order.snake_id;

  return v_payment;
end;
$$;

-- Verifikasi pembayaran oleh admin (setujui / tolak)
create or replace function public.review_payment(
  p_payment_id uuid,
  p_decision text,
  p_note text default null
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments;
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat memverifikasi pembayaran.';
  end if;

  if p_decision not in ('disetujui', 'ditolak') then
    raise exception 'Keputusan tidak valid.';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Data pembayaran tidak ditemukan.';
  end if;

  select * into v_order from public.orders where id = v_payment.order_id for update;

  update public.payments
  set status = p_decision,
      review_note = p_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = v_payment.id
  returning * into v_payment;

  if p_decision = 'disetujui' then
    update public.orders
    set order_status = 'terverifikasi',
        admin_notes = coalesce(p_note, admin_notes)
    where id = v_order.id;

    update public.snakes
    set status = 'Terjual',
        locked_until = null
    where id = v_order.snake_id;
  else
    update public.orders
    set order_status = 'ditolak',
        admin_notes = coalesce(p_note, admin_notes)
    where id = v_order.id;

    update public.snakes
    set status = 'Tersedia',
        locked_until = null,
        locked_by = null
    where id = v_order.snake_id;
  end if;

  return v_payment;
end;
$$;

-- =========================================================================
-- 7. Row Level Security (RLS)
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.snakes enable row level security;
alter table public.snake_photos enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;

-- Profiles: hanya pemilik & admin
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- Snakes & foto ular: publik bisa melihat, hanya admin bisa ubah
create policy "snakes_public_read" on public.snakes
  for select using (true);
create policy "snakes_admin_write" on public.snakes
  for all using (public.is_admin()) with check (public.is_admin());

create policy "snake_photos_public_read" on public.snake_photos
  for select using (true);
create policy "snake_photos_admin_write" on public.snake_photos
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders: hanya pemilik pesanan & admin
create policy "orders_select_own_or_admin" on public.orders
  for select using (buyer_id = auth.uid() or public.is_admin());
create policy "orders_insert_own" on public.orders
  for insert with check (buyer_id = auth.uid());
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- Payments (bukti transfer): hanya pemilik & admin
create policy "payments_select_own_or_admin" on public.payments
  for select using (buyer_id = auth.uid() or public.is_admin());
create policy "payments_insert_own" on public.payments
  for insert with check (buyer_id = auth.uid());
create policy "payments_admin_update" on public.payments
  for update using (public.is_admin()) with check (public.is_admin());

-- =========================================================================
-- 8. Storage Buckets & Policies
-- =========================================================================
insert into storage.buckets (id, name, public)
values ('snake-photos', 'snake-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- Foto ular: semua bisa lihat, hanya admin bisa unggah/hapus
create policy "snake_photos_bucket_read" on storage.objects
  for select using (bucket_id = 'snake-photos');
create policy "snake_photos_bucket_admin_write" on storage.objects
  for insert with check (bucket_id = 'snake-photos' and public.is_admin());
create policy "snake_photos_bucket_admin_delete" on storage.objects
  for delete using (bucket_id = 'snake-photos' and public.is_admin());

-- Bukti transfer (privat): path wajib diawali user_id/
create policy "payment_proofs_owner_or_admin_read" on storage.objects
  for select using (
    bucket_id = 'payment-proofs'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );
create policy "payment_proofs_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'payment-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- =========================================================================
-- 9. Jadwal Otomatis (aktifkan ekstensi pg_cron di Supabase Dashboard)
-- =========================================================================
-- select cron.schedule(
--   'release-expired-ball-python-locks',
--   '*/5 * * * *',
--   $$ select public.release_expired_locks(); $$
-- );
