-- =========================================================================
-- 0004: Tabel payment_methods + Seed Data Lengkap EverStoreAnimal
-- Jalankan di Supabase SQL Editor SETELAH 0001, 0002, dan 0003.
-- Aman dijalankan ulang (idempotent).
-- =========================================================================

-- 1. Tabel Metode Pembayaran (Rekening / E-Wallet / QRIS)
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_number text not null,
  account_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.payment_methods enable row level security;

drop policy if exists "payment_methods_public_read" on public.payment_methods;
create policy "payment_methods_public_read" on public.payment_methods
  for select using (true);

drop policy if exists "payment_methods_admin_write" on public.payment_methods;
create policy "payment_methods_admin_write" on public.payment_methods
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.payment_methods (name, account_number, account_name, is_active)
select 'Bank BRI', '0000 01 000000 50 0', 'EverStoreAnimal', true
where not exists (select 1 from public.payment_methods where name = 'Bank BRI');

-- 2. Data Hewan / Spesimen (13 item di semua kategori spesies)
insert into public.snakes (
  id, collection_no, slug, category, morph, genetics, sex, weight_grams,
  hatch_date, price, status, feeder_info, temperament, description,
  feeding_logs, is_featured
) values
(
  '11111111-1111-4111-8111-111111110001',
  'BP-2026-001',
  'bp-2026-001-banana-pastel',
  'Snake',
  'Banana Pastel',
  array['Banana','Pastel','100% Het Pied'],
  'Jantan',
  185,
  '2026-08-14',
  2850000,
  'Tersedia',
  'Tikus rat fuzzy (frozen-thawed) 1× per 7 hari',
  'Sangat tenang, ramah pemula',
  'Individu Banana Pastel dengan kontras kuning lembut dan semburat lavender bersih.',
  '[{"date":"2026-12-23","prey":"Rat fuzzy 20g (F/T)","result":"Makan","notes":"Langsung menyambar"},{"date":"2026-12-16","prey":"Rat fuzzy 18g (F/T)","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110002',
  'BP-2026-002',
  'bp-2026-002-piebald',
  'Snake',
  'Piebald (Medium White)',
  array['Piebald','50% Pos Het Clown'],
  'Betina',
  240,
  '2026-07-03',
  5400000,
  'Tersedia',
  'Tikus rat pup (frozen-thawed) 1× per 7 hari',
  'Tenang dan responsif saat ditangani',
  'Betina Piebald dengan proporsi putih sekitar 55% dan pola sadel karamel-cokelat tua yang kontras.',
  '[{"date":"2026-12-25","prey":"Rat pup 28g (F/T)","result":"Makan"},{"date":"2026-12-18","prey":"Rat pup 26g (F/T)","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110003',
  'BP-2026-003',
  'bp-2026-003-blue-eyed-leucistic',
  'Snake',
  'Blue Eyed Leucistic (BEL)',
  array['Mojave','Lesser'],
  'Betina',
  210,
  '2026-07-28',
  4900000,
  'Tersedia',
  'Tikus rat fuzzy/pup (frozen-thawed) 1× per 7 hari',
  'Jinak, cocok untuk kolektor pemula',
  'Kombinasi Mojave × Lesser menghasilkan putih gading bersih dengan iris biru langit jernih.',
  '[{"date":"2026-12-24","prey":"Rat fuzzy 24g (F/T)","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110004',
  'BP-2026-004',
  'bp-2026-004-clown',
  'Snake',
  'Clown',
  array['Clown','Pastel (Pos)'],
  'Jantan',
  195,
  '2026-08-05',
  4200000,
  'Tersedia',
  'Tikus rat fuzzy (frozen-thawed) 1× per 7 hari',
  'Tenang dan mudah ditangani',
  'Clown dengan rona emas hangat dan corak sisi cokelat tua klasik.',
  '[{"date":"2026-12-26","prey":"Rat fuzzy 22g (F/T)","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110005',
  'BP-2026-005',
  'bp-2026-005-mojave',
  'Snake',
  'Mojave',
  array['Mojave','100% Het Ghost'],
  'Jantan',
  162,
  '2026-09-02',
  1650000,
  'Tersedia',
  'Tikus mice hopper (frozen-thawed) 1× per 6–7 hari',
  'Sangat ramah pemula',
  'Mojave klasik bernuansa zaitun-umber dan cokelat kopi dengan marking sisi krem bersih.',
  '[{"date":"2026-12-27","prey":"Mice hopper 16g (F/T)","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110006',
  'BP-2026-006',
  'bp-2026-006-hypo-ghost',
  'Snake',
  'Hypo (Orange Ghost)',
  array['Hypo','100% Het Pied'],
  'Betina',
  310,
  '2026-05-19',
  2950000,
  'Terjual',
  'Tikus rat weanling (frozen-thawed) 1× per 7 hari',
  'Tenang dan mapan',
  'Betina Hypo Ghost dengan efek matte lembut dan warna abu-taupe krem bersih.',
  '[{"date":"2026-12-10","prey":"Rat weanling 35g (F/T)","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110007',
  'LZ-2026-001',
  'lz-2026-001-bearded-dragon-hypo-red',
  'Lizard',
  'Bearded Dragon Hypo Red',
  array['Hypo','Red'],
  'Jantan',
  145,
  '2026-08-20',
  1850000,
  'Tersedia',
  'Jangkrik, dubia roach, dan sawi/pakcoy segar',
  'Jinak dan aktif',
  'Bearded Dragon warna merah hangat dengan kuku bening (hypo). Makan sayuran dan serangga lancar setiap hari.',
  '[{"date":"2026-12-28","prey":"Dubia roach 6 ekor + sawi","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110008',
  'TR-2026-001',
  'tr-2026-001-sulcata-tortoise',
  'Tortoise',
  'African Spurred Tortoise (Sulcata)',
  array['Normal'],
  'Jantan',
  220,
  '2026-06-10',
  1450000,
  'Tersedia',
  'Rumput gajah, daun kembang sepatu, pelet Mazuri',
  'Aktif dan sehat',
  'Sulcata captive bred dengan tempurung mulus simetris tanpa pyramiding, nafsu makan sangat baik.',
  '[{"date":"2026-12-29","prey":"Daun kembang sepatu + Mazuri","result":"Makan"}]'::jsonb,
  true
),
(
  '11111111-1111-4111-8111-111111110009',
  'TT-2026-001',
  'tt-2026-001-indian-star-torto',
  'Torto',
  'Indian Star Tortoise',
  array['High Contrast'],
  'Betina',
  190,
  '2026-05-12',
  2300000,
  'Tersedia',
  'Kaktus centong, sawi hijau, dan rumput segar',
  'Tenang',
  'Corak bintang kontras tinggi pada karapas, kondisi mata bersih dan pernapasan sehat.',
  '[{"date":"2026-12-28","prey":"Sawi & kaktus centong","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110010',
  'AM-2026-001',
  'am-2026-001-pacman-frog-albino',
  'Amfibi',
  'Pacman Frog Strawberry Albino',
  array['Albino'],
  'Jantan',
  65,
  '2026-09-15',
  420000,
  'Tersedia',
  'Jangkrik, cacing sutra, pelet khusus katak 2× seminggu',
  'Mudah dirawat',
  'Pacman Frog warna oranye-merah cerah, nafsu makan tinggi dan cocok untuk vivarium lembap.',
  '[{"date":"2026-12-27","prey":"Pelet katak + 2 jangkrik","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110011',
  'MM-2026-001',
  'mm-2026-001-sugar-glider-mosaic',
  'Mamalia',
  'Sugar Glider Mosaic',
  array['Mosaic'],
  'Betina',
  95,
  '2026-10-01',
  1250000,
  'Tersedia',
  'Bubur buah, apel, pepaya, dan ulat hongkong secukupnya',
  'Jinak bonding',
  'Sugar Glider Mosaic jinak, terbiasa dipegang dan diberi makan langsung dari tangan.',
  '[{"date":"2026-12-29","prey":"Bubur buah + apel potong","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110012',
  'BR-2026-001',
  'br-2026-001-sun-conure-jinak',
  'Bird',
  'Sun Conure (Handfed)',
  array['Normal'],
  'Jantan',
  115,
  '2026-08-28',
  2600000,
  'Tersedia',
  'Pelet parrot, biji-bijian, dan buah potong harian',
  'Sangat jinak, lolohan',
  'Sun Conure hasil handfed sehingga sangat jinak, bulu cerah lengkap dan responsif saat dipanggil.',
  '[{"date":"2026-12-29","prey":"Pelet parrot + pepaya","result":"Makan"}]'::jsonb,
  false
),
(
  '11111111-1111-4111-8111-111111110013',
  'FS-2026-001',
  'fs-2026-001-channa-maru-ys',
  'Fish',
  'Channa Maru Yellow Sentarum',
  array['Yellow Sentarum'],
  'Jantan',
  180,
  '2026-07-15',
  750000,
  'Tersedia',
  'Udang kupas, cacing tanah, dan pelet predator',
  'Mental bagus, flaring aktif',
  'Channa Maru Yellow Sentarum ukuran ~18 cm, bar simetris dan warna kuning mulai naik stabil.',
  '[{"date":"2026-12-29","prey":"Udang kupas 2 potong","result":"Makan"}]'::jsonb,
  false
)
on conflict (collection_no) do nothing;

-- 3. Foto & Video Slider
insert into public.snake_photos (snake_id, url, sort_order)
select v.snake_id::uuid, v.url, v.sort_order
from (values
  ('11111111-1111-4111-8111-111111110001', '/images/bp-banana-pastel.jpg', 0),
  ('11111111-1111-4111-8111-111111110001', '/images/bp-clown.jpg', 1),
  ('11111111-1111-4111-8111-111111110001', 'https://www.tiktok.com/@everstoreanimals/video/7696747237799382279', 2),
  ('11111111-1111-4111-8111-111111110002', '/images/bp-piebald.jpg', 0),
  ('11111111-1111-4111-8111-111111110002', '/images/bp-bel.jpg', 1),
  ('11111111-1111-4111-8111-111111110002', 'https://www.tiktok.com/@everstoreanimals/video/7696747237799382279', 2),
  ('11111111-1111-4111-8111-111111110003', '/images/bp-bel.jpg', 0),
  ('11111111-1111-4111-8111-111111110004', '/images/bp-clown.jpg', 0),
  ('11111111-1111-4111-8111-111111110004', 'https://www.tiktok.com/@everstoreanimals/video/7696747237799382279', 1),
  ('11111111-1111-4111-8111-111111110005', '/images/bp-mojave.jpg', 0),
  ('11111111-1111-4111-8111-111111110006', '/images/bp-hypo-ghost.jpg', 0),
  ('11111111-1111-4111-8111-111111110007', '/images/species-lizard.jpg', 0),
  ('11111111-1111-4111-8111-111111110008', '/images/species-tortoise.jpg', 0),
  ('11111111-1111-4111-8111-111111110009', '/images/species-torto.jpg', 0),
  ('11111111-1111-4111-8111-111111110010', '/images/species-amfibi.jpg', 0),
  ('11111111-1111-4111-8111-111111110011', '/images/species-mamalia.jpg', 0),
  ('11111111-1111-4111-8111-111111110012', '/images/species-bird.jpg', 0),
  ('11111111-1111-4111-8111-111111110013', '/images/species-fish.jpg', 0)
) as v(snake_id, url, sort_order)
where not exists (
  select 1 from public.snake_photos p
  where p.snake_id = v.snake_id::uuid and p.url = v.url
);

-- 4. Data Ulasan Awal
insert into public.reviews (snake_id, product_label, reviewer_name, rating, comment)
select v.snake_id::uuid, v.product_label, v.reviewer_name, v.rating, v.comment
from (values
  ('11111111-1111-4111-8111-111111110001', 'Banana Pastel (BP-2026-001)', 'Dimas Wijaya', 5, 'Packing aman dan rapi, ular datang aktif, sehat, dan langsung mau makan setelah adaptasi 5 hari.'),
  ('11111111-1111-4111-8111-111111110002', 'Piebald (BP-2026-002)', 'Nadia Kusuma', 5, 'Sesuai foto, riwayat makannya jelas banget jadi pemula seperti saya tidak bingung.'),
  ('11111111-1111-4111-8111-111111110006', 'Hypo (Orange Ghost) (BP-2026-006)', 'Raka Pratama', 5, 'Pengiriman lancar, admin responsif dan update status pesanan selalu jelas.')
) as v(snake_id, product_label, reviewer_name, rating, comment)
where not exists (
  select 1 from public.reviews r
  where r.reviewer_name = v.reviewer_name and r.product_label = v.product_label
);
