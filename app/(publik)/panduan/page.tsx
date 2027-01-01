import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqAccordion } from "@/components/faq-accordion";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Pertanyaan yang sering diajukan seputar pemesanan, pembayaran penuh, dan pengiriman satwa di EverStoreAnimal.",
};

const faqs = [
  {
    q: "Hewan apa saja yang tersedia di EverStoreAnimal?",
    a: "Kami menyediakan berbagai kategori satwa eksotis dan reptil ready stock: Snake, Lizard, Tortoise, Torto, Amfibi, Mamalia, Bird, dan Fish.",
  },
  {
    q: "Apakah melayani DP (uang muka) atau PO (pre-order)?",
    a: "Tidak. Kami hanya menjual hewan yang sudah ready stock. Pembelian dilakukan dengan pembayaran lunas dan hewan langsung disiapkan untuk pengiriman.",
  },
  {
    q: "Bagaimana cara memesan di website?",
    a: "Login ke akun Anda terlebih dahulu (tamu hanya dapat melihat katalog). Setelah login, pilih hewan lalu klik Pesan Sekarang atau Tambah ke Keranjang. Beberapa hewan dalam satu checkout otomatis digabung menjadi 1 pesanan dan 1 resi pengiriman.",
  },
  {
    q: "Apakah memasukkan hewan ke keranjang langsung mengurangi stok?",
    a: "Tidak. Stok tidak berkurang atau dikunci sebelum Anda mengirimkan bukti pembayaran.",
  },
  {
    q: "Bagaimana ketentuan ongkos kirim?",
    a: "Untuk pengiriman di Pulau Jawa mengikuti tarif ekspedisi satwa. Untuk pengiriman di Luar Pulau Jawa tersedia tarif 1 kg (Rp 160.000) dan 2 kg (Rp 200.000).",
  },
  {
    q: "Apa yang terjadi jika bukti transfer ditolak admin?",
    a: "Admin akan menuliskan alasan penolakan di halaman Akun & Pesanan Anda, dan status hewan akan dikembalikan menjadi Tersedia di katalog.",
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <header className="space-y-2 border-b border-ink/14 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          Pusat Informasi
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">
          Pertanyaan yang Sering Diajukan (FAQ)
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
          Informasi seputar kategori hewan, aturan pemesanan, keranjang, ongkos kirim, dan
          verifikasi pembayaran di {siteConfig.name}.
        </p>
      </header>

      <section id="faq" className="scroll-mt-24">
        <FaqAccordion items={faqs} />
      </section>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-moss p-6 sm:p-7 text-cream">
        <div className="space-y-1 text-center sm:text-left">
          <h2 className="text-lg font-bold">Siap memilih hewan koleksi Anda?</h2>
          <p className="text-sm text-cream/85">
            Telusuri katalog Snake, Lizard, Tortoise, Amfibi, Mamalia, Bird, hingga Fish.
          </p>
        </div>
        <Link
          href="/katalog?status=Tersedia"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-cream px-5 py-2.5 text-sm font-semibold text-moss hover:bg-paper-dark transition-colors"
        >
          Lihat Stok Tersedia
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
