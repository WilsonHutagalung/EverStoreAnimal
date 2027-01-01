"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatRupiah } from "@/lib/format";

export function CartClient() {
  const { items, removeItem, clearCart } = useCart();
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/14 pb-5">
        <div className="space-y-1">
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft hover:text-moss"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Lanjut Belanja
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Keranjang Belanja ({items.length})
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            Memasukkan hewan ke keranjang tidak mengurangi stok sampai ada pembayaran.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-terracotta hover:underline underline-offset-4"
          >
            Kosongkan Keranjang
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/20 bg-paper px-6 py-16 text-center space-y-4">
          <ShoppingCart className="mx-auto h-10 w-10 text-ink-soft" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-ink">Keranjang masih kosong</p>
            <p className="text-sm text-ink-muted">
              Pilih hewan yang tersedia di katalog dan tambahkan ke keranjang Anda.
            </p>
          </div>
          <Link
            href="/katalog?status=Tersedia"
            className="inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
          >
            Lihat Katalog Stok
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-3">
            {items.map((item) => (
              <div
                key={item.snakeId}
                className="flex items-center gap-4 rounded-2xl border border-ink/14 bg-paper p-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.photoUrl}
                  alt={item.morph}
                  className="h-20 w-24 rounded-xl object-cover border border-ink/12 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
                    {item.category} · {item.collectionNo}
                  </p>
                  <Link
                    href={`/katalog/${item.slug}`}
                    className="block text-base font-semibold text-ink hover:text-moss truncate"
                  >
                    {item.morph}
                  </Link>
                  <p className="text-sm font-bold text-ink">{formatRupiah(item.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.snakeId)}
                  className="rounded-xl border border-ink/12 bg-cream p-2.5 text-terracotta hover:bg-terracotta-soft transition-colors"
                  aria-label={`Hapus ${item.morph}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-5 rounded-3xl border border-ink/15 bg-paper p-6 space-y-5">
            <h2 className="text-lg font-bold text-ink">Ringkasan Keranjang</h2>
            <div className="space-y-2.5 text-sm border-b border-dashed border-ink/15 pb-4">
              <div className="flex justify-between">
                <span className="text-ink-muted">Jumlah item</span>
                <span className="font-semibold text-ink">{items.length} ekor</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Subtotal hewan</span>
                <span className="font-bold text-ink">{formatRupiah(subtotal)}</span>
              </div>
            </div>
            <Link
              href="/pesan"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-moss px-5 py-3.5 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
            >
              Lanjut ke Pemesanan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="text-[11px] leading-relaxed text-ink-soft">
              Ongkos kirim (Pulau Jawa ikut TIKI / Luar Pulau Jawa 1 kg Rp 160 rb, 2 kg Rp 200 rb)
              dipilih di halaman pemesanan.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
