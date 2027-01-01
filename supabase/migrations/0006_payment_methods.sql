create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_number text not null,
  account_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant all privileges on table public.payment_methods to service_role;
alter table public.payment_methods enable row level security;
create policy "payment_methods_public_read" on public.payment_methods for select using (true);
