"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { SPECIES_CATEGORIES, type Snake } from "@/lib/types";
import { SpecimenCard } from "./specimen-card";

interface CatalogClientProps {
  snakes: Snake[];
  morphOptions?: string[];
  initialMorph?: string;
  initialStatus?: string;
  initialCategory?: string;
}

const PRICE_RANGES = [
  { id: "semua", label: "Semua harga", min: 0, max: Infinity },
  { id: "under2", label: "< Rp 2 jt", min: 0, max: 2000000 },
  { id: "2to4", label: "Rp 2 – 4 jt", min: 2000000, max: 4000000 },
  { id: "over4", label: "> Rp 4 jt", min: 4000000, max: Infinity },
];

export function CatalogClient({
  snakes,
  initialStatus = "semua",
  initialCategory = "semua",
}: CatalogClientProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [status, setStatus] = useState(initialStatus);
  const [priceRange, setPriceRange] = useState("semua");
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc" | "weight_desc">("newest");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (category !== "semua" ? 1 : 0) +
    (status !== "semua" ? 1 : 0) +
    (priceRange !== "semua" ? 1 : 0);

  const filtered = useMemo(() => {
    const range = PRICE_RANGES.find((r) => r.id === priceRange) ?? PRICE_RANGES[0];
    let items = [...snakes];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      items = items.filter(
        (s) =>
          s.collection_no.toLowerCase().includes(q) ||
          s.morph.toLowerCase().includes(q) ||
          (s.category ?? "Snake").toLowerCase().includes(q),
      );
    }

    if (category !== "semua") {
      items = items.filter(
        (s) => (s.category ?? "Snake").toLowerCase() === category.toLowerCase(),
      );
    }

    if (status !== "semua") {
      items = items.filter((s) => s.status === status);
    }

    items = items.filter((s) => s.price >= range.min && s.price <= range.max);

    switch (sort) {
      case "price_asc":
        items.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        items.sort((a, b) => b.price - a.price);
        break;
      case "weight_desc":
        items.sort((a, b) => b.weight_grams - a.weight_grams);
        break;
      default:
        items.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    }

    return items;
  }, [snakes, query, category, status, priceRange, sort]);

  function resetAll() {
    setQuery("");
    setCategory("semua");
    setStatus("semua");
    setPriceRange("semua");
    setSort("newest");
  }

  return (
    <div className="space-y-6">
      {/* Bar pencarian + status cepat mobile-first */}
      <div className="rounded-2xl border border-ink/14 bg-paper p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nomor koleksi (BP-2026-001), morph, atau gen..."
              className="w-full rounded-xl border border-ink/15 bg-cream pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-moss focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex sm:hidden flex-1 items-center justify-center gap-2 rounded-xl border border-ink/15 bg-cream px-4 py-2.5 text-sm font-medium text-ink"
            >
              <SlidersHorizontal className="h-4 w-4 text-moss" />
              Filter
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-moss px-1.5 py-0.5 text-[10px] text-cream">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label="Urutkan spesimen"
              className="rounded-xl border border-ink/15 bg-cream px-3.5 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
            >
              <option value="newest">Terbaru</option>
              <option value="price_asc">Harga terendah</option>
              <option value="price_desc">Harga tertinggi</option>
              <option value="weight_desc">Berat terbesar</option>
            </select>
          </div>
        </div>

        {/* Filter status cepat */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { value: "semua", label: `Semua (${snakes.length})` },
            { value: "Tersedia", label: "Tersedia" },
            { value: "Dikunci", label: "Dipesan" },
            { value: "Terjual", label: "Terjual" },
          ].map((item) => {
            const active = status === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatus(item.value)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-moss bg-moss text-cream"
                    : "border-ink/15 bg-cream text-ink-muted hover:border-moss/40 hover:text-ink"
                }`}
              >
                {item.label}
                {item.value !== "semua" && (
                  <span className="ml-1 opacity-75">
                    ({snakes.filter((s) => s.status === item.value).length})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Filter detail: Kategori Spesies, Harga */}
        <div
          className={`${
            showFilters ? "grid" : "hidden sm:grid"
          } grid-cols-1 sm:grid-cols-2 gap-3 border-t border-dashed border-ink/15 pt-4`}
        >
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
              Kategori Spesies
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2 text-sm text-ink focus:border-moss focus:outline-none"
            >
              <option value="semua">Semua spesies</option>
              {SPECIES_CATEGORIES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
              Rentang Harga
            </span>
            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2 text-sm text-ink focus:border-moss focus:outline-none"
            >
              {PRICE_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {(activeFilterCount > 0 || query.trim()) && (
          <div className="flex items-center justify-between pt-1 text-xs text-ink-muted">
            <span>
              Menampilkan <strong className="text-ink">{filtered.length}</strong> spesimen
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 font-medium text-terracotta hover:text-terracotta-dark"
            >
              <X className="h-3.5 w-3.5" />
              Reset filter
            </button>
          </div>
        )}
      </div>

      {/* Daftar kartu spesimen */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-paper/70 px-6 py-16 text-center space-y-3">
          <p className="text-base font-semibold text-ink">
            Tidak ada spesimen yang sesuai filter.
          </p>
          <p className="text-sm text-ink-muted">
            Coba ubah pencarian morph, rentang harga, atau tampilkan semua status stok.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-2 inline-flex items-center rounded-full bg-moss px-5 py-2.5 text-sm font-medium text-cream hover:bg-moss-dark transition-colors"
          >
            Tampilkan semua stok
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((snake) => (
            <SpecimenCard key={snake.id} snake={snake} />
          ))}
        </div>
      )}
    </div>
  );
}
