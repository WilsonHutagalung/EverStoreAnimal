"use client";

import Link from "next/link";
import { ShoppingBag, ShoppingCart, MessageCircle, Clock, Check } from "lucide-react";
import type { Profile, Snake } from "@/lib/types";
import { buildWhatsAppUrl, siteConfig } from "@/lib/site-config";
import { formatDateTimeId, formatRupiah, getTimeRemainingLabel } from "@/lib/format";
import { useCart } from "./cart-provider";

interface LockOrderPanelProps {
  snake: Snake;
  user: Profile | null;
}

export function LockOrderPanel({ snake, user }: LockOrderPanelProps) {
  const { addItem, hasItem } = useCart();
  const inCart = hasItem(snake.id);

  const waUrl = buildWhatsAppUrl(
    `Halo ${siteConfig.name}, saya tertarik dengan ${snake.collection_no} (${snake.morph} · ${formatRupiah(snake.price)}). Apakah masih tersedia?`,
  );

  const lockCountdown =
    snake.status === "Dikunci" ? getTimeRemainingLabel(snake.locked_until) : null;

  function handleAddToCart() {
    addItem({
      snakeId: snake.id,
      slug: snake.slug,
      collectionNo: snake.collection_no,
      morph: snake.morph,
      category: snake.category ?? "Snake",
      price: snake.price,
      photoUrl: snake.photos[0]?.url || "/images/bp-banana-pastel.jpg",
    });
  }

  return (
    <div className="rounded-2xl border border-ink/15 bg-paper p-5 space-y-4">
      <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-ink/15 pb-3.5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.1em] text-ink-soft font-semibold">
            Harga (Pembayaran Penuh)
          </p>
          <p className="text-2xl font-bold text-ink mt-0.5">{formatRupiah(snake.price)}</p>
        </div>
        <span className="text-xs text-ink-muted font-medium">{snake.collection_no}</span>
      </div>

      {snake.status === "Terjual" && (
        <div className="rounded-xl border border-ink/15 bg-paper-dark p-4 text-sm text-ink-muted">
          Hewan ini sudah <strong className="text-ink">Terjual</strong> dan tersimpan sebagai
          arsip katalog. Jelajahi stok lain yang masih tersedia.
        </div>
      )}

      {snake.status === "Dikunci" && (
        <div className="rounded-xl border border-terracotta/30 bg-terracotta-soft p-4 space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-terracotta-dark">
            <Clock className="h-4 w-4" />
            Sedang dipesan pembeli lain
          </p>
          <p className="text-xs leading-relaxed text-ink-muted">
            {snake.locked_until ? (
              <>
                {lockCountdown ? `${lockCountdown} · ` : ""}Batas bayar{" "}
                {formatDateTimeId(snake.locked_until)}. Jika lewat 24 jam tanpa pembayaran,
                stok otomatis kembali <strong>Tersedia</strong>.
              </>
            ) : (
              "Pembeli sudah mengunggah bukti transfer dan menunggu konfirmasi admin."
            )}
          </p>
          {user && snake.locked_by === user.id && (
            <Link
              href="/akun"
              className="mt-2 inline-flex items-center text-xs font-semibold text-moss underline underline-offset-4"
            >
              Ini pesanan Anda — buka halaman Akun →
            </Link>
          )}
        </div>
      )}

      {snake.status === "Tersedia" && (
        <div className="space-y-2.5">
          {user ? (
            <>
              <Link
                href={`/pesan/${snake.slug}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                Pesan Sekarang
              </Link>

              {inCart ? (
                <Link
                  href="/keranjang"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-moss bg-moss-soft px-4 py-3 text-sm font-semibold text-moss transition-colors"
                >
                  <Check className="h-4 w-4" />
                  Sudah di Keranjang — Lihat
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-ink/20 bg-cream px-4 py-3 text-sm font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Tambah ke Keranjang
                </button>
              )}
            </>
          ) : (
            <Link
              href={`/login?next=/katalog/${snake.slug}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              Login untuk Memesan
            </Link>
          )}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-moss/35 bg-cream px-4 py-3 text-sm font-semibold text-moss hover:bg-moss-soft transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Order / Tanya via WhatsApp
          </a>
        </div>
      )}

      {snake.status !== "Tersedia" && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-ink/15 bg-cream px-4 py-2.5 text-xs font-medium text-ink-muted hover:text-moss hover:border-moss/35 transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          Tanyakan stok serupa via WhatsApp
        </a>
      )}

      <div className="border-t border-ink/10 pt-3 text-[11px] leading-relaxed text-ink-soft">
        <strong>Info:</strong> Ready stock saja. Pembayaran penuh, tanpa DP & tanpa PO. Stok
        tidak berkurang sebelum ada pembayaran.
      </div>
    </div>
  );
}
