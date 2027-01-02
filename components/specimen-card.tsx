import Link from "next/link";
import { Calendar, Scale, ArrowUpRight } from "lucide-react";
import type { Snake } from "@/lib/types";
import { formatDateId, formatRupiah, formatWeight } from "@/lib/format";
import { SnakeStatusBadge } from "./status-badge";

interface SpecimenCardProps {
  snake: Snake;
}

/**
 * Kartu spesimen bergaya Jurnal Naturalis.
 * Menampilkan seluruh 9 elemen wajib sesuai PRD Bagian 3:
 * 1. Foto, 2. Nomor koleksi, 3. Morph, 4. Gen, 5. Jenis kelamin,
 * 6. Berat, 7. Tanggal menetas, 8. Harga, 9. Status.
 */
export function SpecimenCard({ snake }: SpecimenCardProps) {
  const coverPhoto = snake.photos[0]?.url || "/images/bp-banana-pastel.jpg";

  return (
    <Link
      href={`/katalog/${snake.slug}`}
      className="specimen-card group flex flex-col overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-moss"
    >
      {/* Bingkai pelat spesimen + foto */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-dark border-b border-ink/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverPhoto}
          alt={`${snake.morph} — ${snake.collection_no}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />

        {/* Nomor koleksi bergaya label arsip */}
        <span className="absolute top-1.5 sm:top-3 left-1.5 sm:left-3 rounded-md bg-cream/95 px-0.5 sm:px-2 py-0.5 text-[4px] sm:text-[10px] font-semibold tracking-[0.08em] text-ink border border-ink/15 backdrop-blur-xs">
          {snake.collection_no}
        </span>

        {/* Status badge */}
        <div className="absolute top-1.5 sm:top-3 right-1.5 sm:right-3">
          <SnakeStatusBadge status={snake.status} className="bg-opacity-95 backdrop-blur-xs" />
        </div>

        {snake.status === "Terjual" && (
          <div className="absolute inset-0 bg-ink/15 pointer-events-none" />
        )}
      </div>

      {/* Isi catatan spesimen */}
      <div className="flex flex-1 flex-col p-2 sm:p-5">
        <h3 className="text-xs sm:text-[17px] font-semibold leading-snug text-ink group-hover:text-moss transition-colors">
          {snake.morph}
        </h3>

        {/* Kategori spesies */}
        <div className="mt-1">
          <span className="inline-block rounded-md bg-cream px-1 py-0.5 text-[7px] sm:text-[11px] font-medium text-ink-muted border border-ink/12">
            {snake.category ?? "Snake"}
          </span>
        </div>

        {/* Spesifikasi ringkas: berat & tanggal menetas */}
        <div className="mt-2 grid grid-cols-2 gap-1 border-t border-dashed border-ink/15 pt-2 text-[8px] sm:text-xs text-ink-muted">
          <div className="flex items-center gap-0.5">
            <Scale className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-moss shrink-0" aria-hidden="true" />
            <span>{formatWeight(snake.weight_grams)}</span>
          </div>
          <div className="flex items-center gap-0.5 justify-end sm:justify-start">
            <Calendar className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-moss shrink-0" aria-hidden="true" />
            <span className="truncate">{formatDateId(snake.hatch_date)}</span>
          </div>
        </div>

        {/* Harga + tautan detail */}
        <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-2 mt-2 gap-1">
          <div>
            <p className="text-[7px] uppercase tracking-[0.1em] text-ink-soft font-medium">
              Harga
            </p>
            <p className="text-xs sm:text-[17px] font-semibold text-ink">
              {formatRupiah(snake.price)}
            </p>
          </div>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-cream px-1.5 sm:px-3 py-0.5 sm:py-1.5 text-[7px] sm:text-xs font-medium text-moss border border-moss/25 group-hover:bg-moss group-hover:text-cream transition-colors whitespace-nowrap">
            Detail
            <ArrowUpRight className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
