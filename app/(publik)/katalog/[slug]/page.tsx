import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Calendar, Scale } from "lucide-react";
import { getCurrentUserProfile, getSnakeBySlug, listReviews, listSnakes } from "@/lib/data/repository";
import { formatDateId, formatWeight } from "@/lib/format";
import { SnakeGallery } from "@/components/snake-gallery";
import { SnakeStatusBadge } from "@/components/status-badge";
import { LockOrderPanel } from "@/components/lock-order-panel";
import { SpecimenCard } from "@/components/specimen-card";
import { ReviewsSection } from "@/components/reviews-section";

export const metadata: Metadata = {
  title: "Detail Spesimen",
};

async function DetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [snake, user, allSnakes, allReviews] = await Promise.all([
    getSnakeBySlug(slug),
    getCurrentUserProfile(),
    listSnakes(),
    listReviews(),
  ]);

  if (!snake) {
    notFound();
  }

  const snakeReviews = allReviews.filter((r) => r.snake_id === snake.id);
  const displayReviews = snakeReviews.length > 0 ? snakeReviews : allReviews.slice(0, 3);

  const related = allSnakes
    .filter((item) => item.id !== snake.id)
    .slice(0, 3);

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/katalog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-moss transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog
        </Link>
        <span className="rounded-md border border-ink/15 bg-paper px-4 sm:px-2.5 py-2 sm:py-1 text-base sm:text-xs font-semibold tracking-[0.08em] text-ink">
          Arsip {snake.collection_no}
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Galeri slider */}
        <div className="lg:col-span-7">
          <SnakeGallery photos={snake.photos} title={`${snake.morph} — ${snake.collection_no}`} />
        </div>

        {/* Kolom kanan sticky: Identitas Spesimen + Panel Order */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-ink/14 bg-paper p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
                  {snake.collection_no}
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-bold leading-tight text-ink">
                  {snake.morph}
                </h1>
              </div>
              <SnakeStatusBadge status={snake.status} />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-md border border-ink/15 bg-cream px-2.5 py-1 text-xs font-medium text-ink-muted">
                {snake.category ?? "Snake"}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 border-t border-dashed border-ink/15 pt-4 text-center">
              <div className="rounded-xl bg-cream/80 p-3 border border-ink/10">
                <dt className="text-[10px] uppercase tracking-[0.08em] text-ink-soft font-semibold flex items-center justify-center gap-1">
                  <Scale className="h-3 w-3 text-moss" />
                  Berat
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {formatWeight(snake.weight_grams)}
                </dd>
              </div>
              <div className="rounded-xl bg-cream/80 p-3 border border-ink/10">
                <dt className="text-[10px] uppercase tracking-[0.08em] text-ink-soft font-semibold flex items-center justify-center gap-1">
                  <Calendar className="h-3 w-3 text-moss" />
                  Menetas
                </dt>
                <dd className="mt-1 text-xs sm:text-sm font-semibold text-ink leading-tight">
                  {formatDateId(snake.hatch_date)}
                </dd>
              </div>
            </dl>
          </div>

          <LockOrderPanel snake={snake} user={user} />
        </aside>
      </div>

      {/* Ulasan pembeli */}
      <ReviewsSection
        reviews={displayReviews}
        snakeId={snake.id}
        productLabel={`${snake.morph} (${snake.collection_no})`}
        isLoggedIn={!!user}
      />

      {/* Spesimen lainnya */}
      {related.length > 0 && (
        <section className="space-y-5 border-t border-ink/14 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-ink">Spesimen lainnya di katalog</h2>
            <Link
              href="/katalog"
              className="text-sm font-semibold text-moss hover:text-moss-dark"
            >
              Semua stok →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((item) => (
              <SpecimenCard key={item.id} snake={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function SnakeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 h-[460px] rounded-2xl bg-paper animate-pulse border border-ink/10" />
            <div className="lg:col-span-5 h-[420px] rounded-2xl bg-paper animate-pulse border border-ink/10" />
          </div>
        }
      >
        <DetailContent params={params} />
      </Suspense>
    </div>
  );
}
