import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
} from "lucide-react";
import { listReviews, listSnakes } from "@/lib/data/repository";
import { buildWhatsAppUrl, siteConfig } from "@/lib/site-config";
import { SPECIES_CATEGORIES } from "@/lib/types";
import { SpecimenCard } from "@/components/specimen-card";
import { ReviewsSection } from "@/components/reviews-section";

async function LatestSnakesGrid() {
  const snakes = await listSnakes();
  const featured = snakes.slice(0, 6);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {featured.map((snake) => (
        <SpecimenCard key={snake.id} snake={snake} />
      ))}
    </div>
  );
}

async function LatestReviewsBlock() {
  const reviews = await listReviews();
  return <ReviewsSection reviews={reviews.slice(0, 6)} title="Ulasan Pelanggan" />;
}

export const dynamic = "force-dynamic";

export default function HomePage() {
  const waHref = buildWhatsAppUrl(
    `Halo ${siteConfig.name}, saya ingin bertanya tentang ketersediaan stok hewan terbaru.`,
  );

  const steps = [
    {
      number: "01",
      title: "Pilih Hewan",
      desc: "Telusuri Snake, Lizard, Tortoise, Amfibi, Mamalia, Bird, hingga Fish lengkap dengan foto, video, dan riwayat makan.",
      icon: Sparkles,
    },
    {
      number: "02",
      title: "Login & Pesan",
      desc: "Login ke akun lalu klik Pesan Sekarang atau Tambah ke Keranjang. Beberapa hewan dalam 1 checkout menjadi 1 resi.",
      icon: ShoppingBag,
    },
    {
      number: "03",
      title: "Bayar Penuh & Unggah",
      desc: "Transfer lunas sesuai ongkir Jawa atau Luar Jawa, lalu unggah bukti bayar di halaman Akun.",
      icon: Upload,
    },
    {
      number: "04",
      title: "Verifikasi & Kirim",
      desc: "Setelah mutasi dikonfirmasi admin, status berubah menjadi Terjual dan pengiriman segera diproses.",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-20 pt-8 sm:pt-12 space-y-16 sm:space-y-20">
      {/* HERO — Tata letak modern split dengan kartu kategori */}
      <section className="grid gap-8 lg:grid-cols-12 lg:items-center rounded-3xl bg-paper border border-ink/10 p-6 sm:p-10 shadow-xs">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-ink">
            Koleksi <span className="text-moss">reptil & satwa eksotis</span> terdata rapi.
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-ink-muted max-w-xl">
            Hanya hewan ready stock yang kami tampilkan — mulai dari Snake, Lizard, Tortoise,
            Torto, Amfibi, Mamalia, Bird, hingga Fish. Semua hewan ready stock, siap kirim.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-moss px-6 py-3.5 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
            >
              Jelajahi Katalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/18 bg-cream px-6 py-3.5 text-sm font-semibold text-ink hover:border-moss/45 hover:text-moss transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-moss" aria-hidden="true" />
              Tanya via WhatsApp
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-paper-dark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-journal.jpg"
              alt="Koleksi satwa eksotis EverStoreAnimal"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Jelajahi per Kategori Spesies */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">
            Kategori Spesies
          </h2>
          <Link
            href="/katalog"
            className="text-xs font-semibold text-moss hover:underline underline-offset-4"
          >
            Semua kategori →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {SPECIES_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/katalog?category=${encodeURIComponent(cat)}`}
              className="flex items-center justify-center rounded-2xl border border-ink/12 bg-paper px-3 py-3 text-xs sm:text-sm font-semibold text-ink hover:border-moss hover:bg-moss-soft hover:text-moss transition-colors text-center"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Stok Terbaru */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-ink/12 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
              Koleksi Terbaru
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              Stok siap adopsi terkini
            </h2>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-moss hover:text-moss-dark"
          >
            Lihat semua katalog
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl border border-ink/10 bg-paper animate-pulse"
                />
              ))}
            </div>
          }
        >
          <LatestSnakesGrid />
        </Suspense>
      </section>

      {/* Cara Pemesanan */}
      <section className="space-y-8 rounded-3xl border border-ink/12 bg-paper p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
              Alur Pemesanan
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              Mudah, transparan, 1 resi per checkout
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Stok tidak berkurang sebelum bukti pembayaran dikirim. Anda juga bisa memesan
              langsung melalui WhatsApp.
            </p>
          </div>
          <Link
            href="/panduan"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink/15 bg-cream px-4 py-2 text-xs font-semibold text-ink hover:border-moss/40"
          >
            <HelpCircle className="h-3.5 w-3.5 text-moss" />
            Baca FAQ
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="flex flex-col gap-3 rounded-2xl border border-ink/10 bg-cream/75 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[0.12em] text-terracotta">
                    {step.number}
                  </span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-moss-soft text-moss">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                <p className="text-xs leading-relaxed text-ink-muted">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ulasan Pelanggan */}
      <Suspense fallback={<div className="h-48 rounded-2xl bg-paper animate-pulse" />}>
        <LatestReviewsBlock />
      </Suspense>
    </div>
  );
}
