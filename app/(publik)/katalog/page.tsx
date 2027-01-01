import type { Metadata } from "next";
import { Suspense } from "react";
import { listMorphOptions, listSnakes } from "@/lib/data/repository";
import { CatalogClient } from "@/components/catalog-client";

export const metadata: Metadata = {
  title: "Katalog Stok",
  description:
    "Filter katalog ball python ready stock berdasarkan morph, gen, jenis kelamin, harga, dan status.",
};

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<{ morph?: string; status?: string; category?: string }>;
}) {
  const params = await searchParams;
  const [snakes, morphOptions] = await Promise.all([
    listSnakes(),
    listMorphOptions(),
  ]);

  return (
    <CatalogClient
      key={`${params.category || "semua"}-${params.status || "semua"}`}
      snakes={snakes}
      morphOptions={morphOptions}
      initialMorph={params.morph || "semua"}
      initialStatus={params.status || "semua"}
      initialCategory={params.category || "semua"}
    />
  );
}

export default function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ morph?: string; status?: string; category?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <header className="space-y-2 border-b border-ink/14 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          Indeks Koleksi
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">Katalog Hewan & Reptil</h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
          Setiap kartu memuat foto, nomor koleksi, jenis/morph, gen, jenis kelamin, berat,
          tanggal menetas, harga, dan status ketersediaan terbaru.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-36 rounded-2xl border border-ink/10 bg-paper animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl border border-ink/10 bg-paper animate-pulse"
                />
              ))}
            </div>
          </div>
        }
      >
        <CatalogContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
