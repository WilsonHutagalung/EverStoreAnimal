import type { OrderStatus, PaymentStatus, SnakeStatus } from "./types";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatRupiah(amount: number): string {
  return idrFormatter.format(amount);
}

export function formatDateId(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return dateFormatter.format(date);
}

export function formatDateTimeId(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return `${dateTimeFormatter.format(date)} WIB`;
}

export function formatWeight(grams: number): string {
  return `${grams.toLocaleString("id-ID")} g`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getTimeRemainingLabel(expiresAt?: string | null): string | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Batas pembayaran berakhir";
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours} jam ${minutes} menit tersisa`;
  return `${Math.max(1, minutes)} menit tersisa`;
}

export const SNAKE_STATUS_STYLE: Record<
  SnakeStatus,
  { label: string; className: string; dotClass: string }
> = {
  Tersedia: {
    label: "Tersedia",
    className: "bg-moss-soft text-moss border-moss/30",
    dotClass: "bg-moss",
  },
  Dikunci: {
    label: "Dipesan",
    className: "bg-terracotta-soft text-terracotta-dark border-terracotta/35",
    dotClass: "bg-terracotta",
  },
  Terjual: {
    label: "Terjual",
    className: "bg-paper-dark text-ink-muted border-ink/20",
    dotClass: "bg-ink-soft",
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; className: string }
> = {
  menunggu_bayar: {
    label: "Menunggu Pembayaran",
    description: "Stok diamankan 24 jam. Silakan selesaikan pembayaran penuh dan unggah bukti transfer.",
    className: "bg-terracotta-soft text-terracotta-dark border-terracotta/35",
  },
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    description: "Bukti transfer sudah diterima. Stok tetap diamankan sampai admin mengonfirmasi pembayaran.",
    className: "bg-[#EFE8D1] text-[#6B5416] border-[#B4943A]/40",
  },
  terverifikasi: {
    label: "Diproses",
    description: "Pembayaran dikonfirmasi. Admin sedang menyiapkan pengiriman spesimen.",
    className: "bg-moss-soft text-moss border-moss/35",
  },
  dikirim: {
    label: "Dikirim",
    description: "Pesanan sedang dalam perjalanan sesuai jadwal ekspedisi.",
    className: "bg-moss-soft text-moss-dark border-moss/45",
  },
  selesai: {
    label: "Selesai",
    description: "Pesanan telah diterima pembeli.",
    className: "bg-moss text-cream border-moss",
  },
  ditolak: {
    label: "Ditolak",
    description: "Pembayaran belum sesuai atau ditolak admin. Stok otomatis tersedia kembali.",
    className: "bg-[#F4DFDB] text-[#8E3224] border-[#B5583A]/40",
  },
  kedaluwarsa: {
    label: "Batal Otomatis",
    description: "Batas waktu pembayaran 24 jam telah berakhir. Stok otomatis tersedia kembali.",
    className: "bg-paper-dark text-ink-muted border-ink/20",
  },
  dibatalkan: {
    label: "Dibatalkan",
    description: "Pesanan dibatalkan dan stok kembali tersedia.",
    className: "bg-paper-dark text-ink-muted border-ink/20",
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  menunggu: {
    label: "Menunggu",
    className: "bg-[#EFE8D1] text-[#6B5416] border-[#B4943A]/40",
  },
  disetujui: {
    label: "Disetujui",
    className: "bg-moss-soft text-moss border-moss/35",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-[#F4DFDB] text-[#8E3224] border-[#B5583A]/40",
  },
};
