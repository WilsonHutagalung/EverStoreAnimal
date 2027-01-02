"use client";

import { useActionState, useState } from "react";
import { Star, CheckCircle2, AlertCircle, ImagePlus } from "lucide-react";
import { submitReviewAction, type ReviewActionResult } from "@/lib/actions/reviews";
import { compressImageToDataUrl } from "@/lib/image-compress";
import type { Review } from "@/lib/types";
import { formatDateId } from "@/lib/format";

const initialState: ReviewActionResult = { ok: false };

export function ReviewsSection({
  reviews,
  snakeId,
  productLabel,
  title = "Ulasan Pembeli",
  isLoggedIn = false,
}: {
  reviews: Review[];
  snakeId?: string;
  productLabel?: string;
  title?: string;
  isLoggedIn?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(submitReviewAction, initialState);
  const [rating, setRating] = useState(5);
  const [showForm, setShowForm] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageInfo, setImageInfo] = useState<string | null>(null);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : "5.0";

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToDataUrl(file, 960, 0.78);
      setImageDataUrl(res.dataUrl);
      setImageInfo(`${res.sizeKb} KB`);
    } catch {
      setImageInfo("Gagal memproses gambar");
    }
  }

  return (
    <section className="space-y-6 border-t border-ink/12 pt-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
            Testimoni & Rating
          </p>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-ink">{title}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-moss-soft border border-moss/25 px-3 py-1 text-xs font-semibold text-moss">
              <Star className="h-3.5 w-3.5 fill-moss text-moss" />
              {avgRating} ({reviews.length})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              window.location.href = "/login?next=" + window.location.pathname;
              return;
            }
            setShowForm((v) => !v);
          }}
          className={`inline-flex shrink-0 items-center justify-center rounded-full border border-moss/35 bg-paper px-4 py-2 text-xs font-semibold transition-colors ${
            isLoggedIn
              ? "text-moss hover:bg-moss hover:text-cream cursor-pointer"
              : "text-ink-soft border-ink/20 cursor-not-allowed opacity-60"
          }`}
          disabled={!isLoggedIn}
        >
          {isLoggedIn ? (showForm ? "Tutup Form Ulasan" : "Tulis Ulasan") : "Login untuk Ulasan"}
        </button>
      </div>

      {showForm && isLoggedIn && (
        <form
          action={formAction}
          className="rounded-2xl border border-ink/12 bg-paper p-5 sm:p-6 space-y-4"
        >
          {snakeId && <input type="hidden" name="snakeId" value={snakeId} />}
          {productLabel && <input type="hidden" name="productLabel" value={productLabel} />}
          <input type="hidden" name="rating" value={rating} />
          <input type="hidden" name="imageDataUrl" value={imageDataUrl} />

          {state.error && (
            <div className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-2.5 text-xs text-terracotta-dark">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{state.error}</span>
            </div>
          )}

          {state.ok && (
            <div className="flex items-start gap-2 rounded-xl border border-moss/30 bg-moss-soft px-3.5 py-2.5 text-xs text-moss-dark">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{state.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-ink">Nama Anda</span>
              <input
                type="text"
                name="reviewerName"
                required
                placeholder="Nama panggilan / kota"
                className="w-full rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <div className="space-y-1">
              <span className="block text-xs font-semibold text-ink">Rating</span>
              <div className="flex items-center gap-1.5 pt-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Beri ${star} bintang`}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 transition-colors ${
                        star <= rating
                          ? "fill-terracotta text-terracotta"
                          : "text-ink/25"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-ink">Ulasan</span>
            <textarea
              name="comment"
              rows={3}
              required
              placeholder="Ceritakan pengalaman pengiriman, kondisi hewan, atau pelayanan..."
              className="w-full rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
            />
          </label>

          {/* Upload foto ulasan (opsional) */}
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink/20 bg-cream px-4 py-3 hover:border-moss transition-colors">
            {imageDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imageDataUrl}
                alt="Pratinjau foto ulasan"
                className="h-14 w-16 rounded-lg object-cover border border-ink/12 shrink-0"
              />
            ) : (
              <ImagePlus className="h-5 w-5 text-moss shrink-0" />
            )}
            <div className="text-xs">
              <p className="font-semibold text-ink">
                {imageDataUrl ? "Ganti foto ulasan" : "Tambahkan foto hewan (opsional)"}
              </p>
              <p className="text-ink-soft">
                {imageInfo ?? "Otomatis dikompres agar ringan diunggah"}
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="sr-only"
            />
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="rounded-full bg-moss px-6 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60 transition-colors"
          >
            {isPending ? "Mengirim..." : "Kirim Ulasan"}
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-ink-soft">
          Belum ada ulasan untuk item ini. Jadilah yang pertama memberi ulasan.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-ink/12 bg-paper p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${rev.rating} dari 5 bintang`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating
                            ? "fill-terracotta text-terracotta"
                            : "text-ink/20"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-ink-soft">
                    {formatDateId(rev.created_at)}
                  </span>
                </div>

                {rev.image_url && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={rev.image_url}
                    alt={`Foto ulasan ${rev.reviewer_name}`}
                    className="aspect-[16/10] w-full rounded-xl object-cover border border-ink/10"
                    loading="lazy"
                  />
                )}

                <p className="text-sm leading-relaxed text-ink-muted">“{rev.comment}”</p>
              </div>

              <div className="border-t border-dashed border-ink/12 pt-3 text-xs">
                <p className="font-semibold text-ink">{rev.reviewer_name}</p>
                {rev.product_label && (
                  <p className="text-[11px] text-ink-soft truncate mt-0.5">
                    {rev.product_label}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
