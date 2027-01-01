# Website Toko Ball Python — EverStoreAnimal

Dibangun berdasarkan **PRD Website Toko Ball Python (Draf 2 · 30 Desember 2026)** dengan desain **Jurnal Naturalis**:
- Latar: Krem kertas `#F4EFE3`
- Teks: Cokelat tua `#2B241C`
- Warna utama: Hijau lumut `#2F4A36`
- Aksen: Terakota `#B5583A`
- Font: **Poppins**

## Menjalankan Secara Lokal (Mode Demo)

Aplikasi langsung berjalan tanpa perlu kredensial database terlebih dahulu (Mode Demo lokal):

```bash
npm run dev
```

Buka `http://localhost:3000`. Pada halaman **Masuk**, tersedia tombol akses cepat:
- **Masuk sbg Pembeli Demo** → uji kunci ular 24 jam, unggah bukti transfer, dan lacak pesanan.
- **Masuk sbg Admin Demo** → uji tambah/edit ular dengan kompresi foto HP, ubah status, verifikasi pembayaran, dan ekspor CSV/JSON.

## Menghubungkan ke Supabase

1. Buat proyek di Supabase, lalu jalankan isi file `supabase/migrations/0001_init.sql` pada SQL Editor.
2. Salin `.env.example` ke `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Daftar akun pemilik toko melalui halaman `/login`, lalu ubah role di tabel `public.profiles` menjadi `admin`.
4. Aktifkan ekstensi `pg_cron` dan buka komentar jadwal `release_expired_locks()` di akhir migrasi SQL agar kunci 24 jam tanpa bukti otomatis dilepas tiap 5 menit.

## Deploy ke Cloudflare Workers (OpenNext)

```bash
npm install -D @opennextjs/cloudflare wrangler
```

Sesuaikan `open-next.config.ts` dan `wrangler.jsonc`, lalu uji build sejak awal (mengingat dukungan `proxy.ts` di Cloudflare masih eksperimental):

```bash
npx @opennextjs/cloudflare build
npx wrangler deploy
```

## Hal yang Perlu Diputuskan (PRD Bagian 10)

Ubah nama toko, nomor WhatsApp, rekening bank, area kirim, garansi, dan kebijakan legalitas di satu file: `lib/site-config.ts`.
