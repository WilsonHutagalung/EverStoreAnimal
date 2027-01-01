import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { siteConfig, buildWhatsAppUrl } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: `Kenali lebih dekat ${siteConfig.name} — toko reptil & satwa eksotis ready stock terpercaya.`,
};

export default function TentangPage() {
  const waHref = buildWhatsAppUrl(`Halo ${siteConfig.name}, saya ingin mengetahui lebih lanjut tentang toko Anda.`);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 pb-20 pt-10 sm:pt-14 space-y-14">

      {/* Header */}
      <section className="space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          Tentang Kami
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink leading-tight">
          {siteConfig.name}
        </h1>
        <p className="text-base leading-relaxed text-ink-muted max-w-2xl">
          Berdiri sejak 2024, kami adalah toko reptil dan satwa eksotis yang berfokus pada transparansi dan kepercayaan.
          Setiap hewan yang kami tampilkan adalah stok nyata yang siap kirim — lengkap dengan foto,
          video, dan riwayat makan.
        </p>
      </section>

      {/* Values */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {[
          {
            icon: ShieldCheck,
            title: "Transparan & Terpercaya",
            desc: "Semua informasi hewan ditampilkan secara jujur — berat, tanggal menetas, riwayat makan, dan kondisi terkini.",
          },
          {
            icon: Sparkles,
            title: "Ready Stock",
            desc: "Hanya hewan yang sudah ada dan siap kirim yang kami tampilkan di katalog.",
          },
          {
            icon: Heart,
            title: "Kesejahteraan Hewan",
            desc: "Setiap hewan dirawat dengan standar yang baik sebelum dikirim ke pemilik baru.",
          },
          {
            icon: MessageCircle,
            title: "Layanan Responsif",
            desc: "Tim kami siap membantu melalui WhatsApp untuk pertanyaan seputar stok dan pengiriman.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex gap-4 rounded-2xl border border-ink/12 bg-paper p-5"
            >
              <div className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-moss-soft text-moss">
                <Icon className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                <p className="text-xs leading-relaxed text-ink-muted">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Kontak */}
      <section className="rounded-2xl border border-ink/12 bg-paper p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-ink">Hubungi Kami</h2>
        <ul className="space-y-2 text-sm text-ink-muted">
          <li>
            WhatsApp:{" "}
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-moss underline underline-offset-4 hover:text-moss-dark"
            >
              {siteConfig.whatsappDisplay}
            </a>
          </li>
          <li>Email: {siteConfig.email}</li>
          <li>Instagram: {siteConfig.instagram}</li>
        </ul>
        <div className="flex gap-3 pt-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Chat WhatsApp
          </a>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-cream px-5 py-2.5 text-sm font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
          >
            Lihat Katalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

    </div>
  );
}
