-- Tambahan kolom kategori spesies, ongkos kirim, dan tabel ulasan (reviews)
alter table public.snakes
  add column if not exists category text not null default 'Snake';

alter table public.orders
  add column if not exists shipping_zone text default 'jawa',
  add column if not exists shipping_cost integer not null default 0;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  snake_id uuid references public.snakes(id) on delete set null,
  product_label text not null default '',
  reviewer_name text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

create policy "reviews_public_read" on public.reviews
  for select using (true);

create policy "reviews_public_insert" on public.reviews
  for insert with check (true);
