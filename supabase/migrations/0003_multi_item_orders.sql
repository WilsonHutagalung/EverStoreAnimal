-- Mendukung 1 pesanan (1 resi) untuk beberapa hewan sekaligus dari keranjang
alter table public.orders
  add column if not exists snake_ids uuid[] not null default '{}';
