"use client";

import Link from "next/link";
import { useActionState, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  Package,
  CreditCard,
  ClipboardList,
  Plus,
  Download,
  ExternalLink,
  LogOut,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ImagePlus,
  Pencil,
  Trash2,
  Truck,
  X,
  Menu,
  Landmark,
} from "lucide-react";
import {
  deleteSnakeAction,
  updateSnakeStatusAction,
  upsertSnakeAction,
  type SnakeActionResult,
} from "@/lib/actions/snakes";
import {
  reviewPaymentAction,
  updateOrderShippingAction,
} from "@/lib/actions/orders";
import { logoutAction } from "@/lib/actions/auth";
import {
  deletePaymentMethodAction,
  togglePaymentMethodAction,
  upsertPaymentMethodAction,
  type PaymentMethodActionResult,
} from "@/lib/actions/payment-methods";
import { compressImageToDataUrl } from "@/lib/image-compress";
import {
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  formatWeight,
} from "@/lib/format";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  SnakeStatusBadge,
} from "./status-badge";
import { siteConfig } from "@/lib/site-config";
import {
  SPECIES_CATEGORIES,
  type Order,
  type PaymentMethod,
  type Snake,
  type SnakeStatus,
} from "@/lib/types";

interface AdminDashboardProps {
  snakes: Snake[];
  orders: Order[];
  paymentMethods: PaymentMethod[];
  adminName?: string;
  demoMode: boolean;
}

type AdminTab = "dashboard" | "ular" | "pembayaran" | "pesanan" | "rekening";

const initialSnakeAction: SnakeActionResult = { ok: false };
const initialPmAction: PaymentMethodActionResult = { ok: false };

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminDashboard({
  snakes,
  orders,
  paymentMethods,
  adminName = "Admin",
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [editingPm, setEditingPm] = useState<PaymentMethod | null>(null);
  const [pmState, pmFormAction, pmPending] = useActionState(
    async (prev: PaymentMethodActionResult, fd: FormData) => {
      const res = await upsertPaymentMethodAction(prev, fd);
      if (res.ok) {
        setEditingPm(null);
        setToast({ kind: "ok", text: res.message ?? "Rekening tersimpan." });
      }
      return res;
    },
    initialPmAction,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingSnake, setEditingSnake] = useState<Snake | null>(null);
  const [photoDataUrls, setPhotoDataUrls] = useState<string[]>([]);
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);
  const [videoDataUrl, setVideoDataUrl] = useState<string>("");
  const [videoInfo, setVideoInfo] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [upsertState, upsertFormAction, upsertPending] = useActionState(
    async (prev: SnakeActionResult, fd: FormData) => {
      const res = await upsertSnakeAction(prev, fd);
      if (res.ok) {
        setShowForm(false);
        setEditingSnake(null);
        setPhotoDataUrls([]);
        setPhotoInfo(null);
        setVideoDataUrl("");
        setVideoInfo(null);
        setToast({ kind: "ok", text: res.message ?? "Tersimpan." });
      }
      return res;
    },
    initialSnakeAction,
  );

  const pendingPayments = useMemo(
    () => orders.filter((o) => o.payment?.status === "menunggu"),
    [orders],
  );

  const stats = useMemo(
    () => ({
      total: snakes.length,
      available: snakes.filter((s) => s.status === "Tersedia").length,
      locked: snakes.filter((s) => s.status === "Dikunci").length,
      sold: snakes.filter((s) => s.status === "Terjual").length,
      pendingPay: pendingPayments.length,
    }),
    [snakes, pendingPayments],
  );

  async function handlePhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    try {
      const results = await Promise.all(
        files.map((f) => compressImageToDataUrl(f, 1200, 0.8)),
      );
      const urls = results.map((r) => r.dataUrl);
      const totalKb = results.reduce((sum, r) => sum + r.sizeKb, 0);
      setPhotoDataUrls((prev) => [...prev, ...urls]);
      setPhotoInfo(`${urls.length} foto ditambahkan (${totalKb} KB total)`);
    } catch (err) {
      setToast({
        kind: "err",
        text: err instanceof Error ? err.message : "Gagal memproses foto.",
      });
    }
  }

  function handleVideoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setToast({
        kind: "err",
        text: "Ukuran video terlalu besar (maks. 20 MB). Untuk file lebih besar, gunakan link YouTube/TikTok/Instagram.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setVideoDataUrl(String(reader.result));
      setVideoInfo(`${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
    };
    reader.onerror = () => {
      setToast({ kind: "err", text: "Gagal membaca file video." });
    };
    reader.readAsDataURL(file);
  }

  function scrollToForm() {
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function openNewForm() {
    setTab("ular");
    setEditingSnake(null);
    setPhotoDataUrls([]);
    setPhotoInfo(null);
    setVideoDataUrl("");
    setVideoInfo(null);
    setShowForm(true);
    setSidebarOpen(false);
    scrollToForm();
  }

  function openEditForm(snake: Snake) {
    setTab("ular");
    setEditingSnake(snake);
    setPhotoDataUrls([]);
    setPhotoInfo(null);
    setVideoDataUrl("");
    setVideoInfo(null);
    setShowForm(true);
    setSidebarOpen(false);
    scrollToForm();
  }

  function selectTab(next: AdminTab) {
    setTab(next);
    setSidebarOpen(false);
  }

  function exportOrdersCsv() {
    const header = [
      "order_code",
      "tanggal",
      "nomor_koleksi",
      "morph",
      "pembeli",
      "telepon",
      "alamat",
      "nominal_idr",
      "status_pesanan",
      "status_bayar",
      "resi",
    ];
    const rows = orders.map((o) => [
      o.order_code,
      o.created_at,
      o.snake?.collection_no ?? "",
      o.snake?.morph ?? "",
      o.shipping_name,
      o.shipping_phone,
      `"${o.shipping_address.replace(/"/g, '""')}"`,
      String(o.amount),
      o.order_status,
      o.payment?.status ?? "",
      o.tracking_number ?? "",
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadFile(
      `cadangan-pesanan-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      "text/csv;charset=utf-8",
    );
  }

  function exportBackupJson() {
    const payload = JSON.stringify(
      { exported_at: new Date().toISOString(), snakes, orders },
      null,
      2,
    );
    downloadFile(
      `cadangan-toko-${new Date().toISOString().slice(0, 10)}.json`,
      payload,
      "application/json",
    );
  }

  async function handleQuickStatus(snakeId: string, status: SnakeStatus) {
    const fd = new FormData();
    fd.set("snakeId", snakeId);
    fd.set("status", status);
    const res = await updateSnakeStatusAction(fd);
    setToast({ kind: res.ok ? "ok" : "err", text: res.message || res.error || "" });
  }

  async function handleDelete(snake: Snake) {
    if (!window.confirm(`Hapus ${snake.collection_no} (${snake.morph}) dari katalog?`)) return;
    const fd = new FormData();
    fd.set("snakeId", snake.id);
    const res = await deleteSnakeAction(fd);
    setToast({ kind: res.ok ? "ok" : "err", text: res.message || res.error || "" });
  }

  async function handleReview(paymentId: string, decision: "disetujui" | "ditolak", note: string) {
    const fd = new FormData();
    fd.set("paymentId", paymentId);
    fd.set("decision", decision);
    fd.set("note", note);
    const res = await reviewPaymentAction(fd);
    setToast({ kind: res.ok ? "ok" : "err", text: res.message || res.error || "" });
  }

  const pageTitle =
    tab === "dashboard"
      ? "Dashboard"
      : tab === "ular"
        ? "Kelola Hewan"
        : tab === "pembayaran"
          ? "Verifikasi Pembayaran"
          : tab === "rekening"
            ? "Metode Pembayaran"
            : "Daftar Pesanan";

  const initialChar = (adminName[0] || "A").toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#161917] text-[#E6E4DD]">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt={siteConfig.name}
            className="h-9 w-9 rounded-lg object-contain bg-white/95 p-0.5 shrink-0"
          />
          <div className="min-w-0 leading-tight">
            <p className="text-sm font-semibold text-white truncate">{siteConfig.name}</p>
            <p className="text-[11px] text-white/50 truncate">Admin Panel</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-white/60 hover:text-white"
          aria-label="Tutup sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Menu Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Menu admin">
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Utama
          </p>
          <button
            type="button"
            onClick={() => selectTab("dashboard")}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "dashboard"
                ? "bg-white/12 text-white"
                : "text-white/65 hover:bg-white/6 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            Dashboard
          </button>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Transaksi
          </p>
          <button
            type="button"
            onClick={() => selectTab("pembayaran")}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "pembayaran"
                ? "bg-white/12 text-white"
                : "text-white/65 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 shrink-0" />
              Verifikasi Bayar
            </span>
            {pendingPayments.length > 0 && (
              <span className="rounded-full bg-terracotta px-2 py-0.5 text-[10px] font-bold text-white">
                {pendingPayments.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => selectTab("pesanan")}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "pesanan"
                ? "bg-white/12 text-white"
                : "text-white/65 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <ClipboardList className="h-4 w-4 shrink-0" />
              Pesanan
            </span>
            <span className="text-[11px] text-white/45">{orders.length}</span>
          </button>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Master Data
          </p>
          <button
            type="button"
            onClick={() => selectTab("ular")}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "ular"
                ? "bg-white/12 text-white"
                : "text-white/65 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Package className="h-4 w-4 shrink-0" />
              Kelola Hewan
            </span>
            <span className="text-[11px] text-white/45">{snakes.length}</span>
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white transition-colors"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Tambah Hewan
          </button>
          <button
            type="button"
            onClick={() => selectTab("rekening")}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "rekening"
                ? "bg-white/12 text-white"
                : "text-white/65 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Landmark className="h-4 w-4 shrink-0" />
              Metode Pembayaran
            </span>
            <span className="text-[11px] text-white/45">{paymentMethods.length}</span>
          </button>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Laporan & Toko
          </p>
          <button
            type="button"
            onClick={exportOrdersCsv}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white transition-colors"
          >
            <Download className="h-4 w-4 shrink-0" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={exportBackupJson}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white transition-colors"
          >
            <Download className="h-4 w-4 shrink-0" />
            Ekspor JSON
          </button>
          <Link
            href="/"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 hover:bg-white/6 hover:text-white transition-colors"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            Lihat Etalase
          </Link>
        </div>
      </nav>

      {/* Profile Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white">
            {initialChar}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-semibold text-white truncate">{adminName}</p>
            <p className="text-[11px] text-white/45">Admin</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg p-1.5 text-white/55 hover:bg-white/10 hover:text-white transition-colors"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-cream">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink/10 bg-paper/95 backdrop-blur-sm px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-ink/15 p-2 text-ink"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-ink">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-cream px-3 py-1 text-xs text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
              {siteConfig.name}
            </span>
            <span className="rounded-full border border-ink/15 bg-paper px-3 py-1 text-xs font-semibold text-ink">
              Admin
            </span>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-8 space-y-6 max-w-6xl w-full mx-auto">
          {toast && (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
                toast.kind === "ok"
                  ? "border-moss/30 bg-moss-soft text-moss-dark"
                  : "border-terracotta/35 bg-terracotta-soft text-terracotta-dark"
              }`}
            >
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Tutup notifikasi">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Welcome Banner (tampil di tab Dashboard) */}
          {tab === "dashboard" && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-ink">
                  Selamat Datang, {adminName}
                </h2>
                <p className="text-sm text-ink-muted">
                  Ringkasan stok hewan, verifikasi pembayaran, dan aktivitas pesanan toko hari
                  ini.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={openNewForm}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition-colors"
                >
                  Tambah Hewan →
                </button>
                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#18201B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-moss transition-colors"
                >
                  Export Laporan
                </button>
              </div>
            </div>
          )}

          {/* Metric Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="rounded-2xl border border-ink/10 bg-paper p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-terracotta">
                <span className="h-2 w-2 rounded-full bg-terracotta" />
                Total Hewan
              </p>
              <p className="text-3xl font-bold text-ink">{stats.total}</p>
              <p className="text-[11px] text-ink-soft">Aktif di katalog</p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-paper p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-moss">
                <span className="h-2 w-2 rounded-full bg-moss" />
                Tersedia
              </p>
              <p className="text-3xl font-bold text-ink">{stats.available}</p>
              <p className="text-[11px] text-moss">Siap dipesan</p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-paper p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#B07A1F]">
                <span className="h-2 w-2 rounded-full bg-[#B07A1F]" />
                Dipesan
              </p>
              <p className="text-3xl font-bold text-ink">{stats.locked}</p>
              <p className="text-[11px] text-[#B07A1F]">Menunggu keputusan</p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-paper p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#2A6F97]">
                <span className="h-2 w-2 rounded-full bg-[#2A6F97]" />
                Terjual
              </p>
              <p className="text-3xl font-bold text-ink">{stats.sold}</p>
              <p className="text-[11px] text-[#2A6F97]">Selesai terjual</p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-paper p-4 space-y-2 col-span-2 sm:col-span-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#9B2C2C]">
                <span className="h-2 w-2 rounded-full bg-[#9B2C2C]" />
                Verifikasi
              </p>
              <p className="text-3xl font-bold text-ink">{stats.pendingPay}</p>
              <p className="text-[11px] text-[#9B2C2C]">Bukti masuk</p>
            </div>
          </div>

          {/* TAB: DASHBOARD OVERVIEW */}
          {tab === "dashboard" && (
            <div className="rounded-2xl border border-ink/10 bg-paper overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-6 py-4">
                <div>
                  <h3 className="text-base font-semibold text-ink">Stok Katalog Terbaru</h3>
                  <p className="text-xs text-ink-soft">
                    Daftar hewan terbaru yang tercatat di sistem.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("ular")}
                  className="text-xs font-semibold text-terracotta hover:underline underline-offset-4"
                >
                  Lihat Semua →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-ink/10 bg-cream/60 text-[11px] uppercase tracking-[0.08em] text-ink-soft">
                      <th className="py-3 px-6 font-semibold">Hewan</th>
                      <th className="py-3 px-4 font-semibold">Kategori</th>
                      <th className="py-3 px-4 font-semibold">Berat</th>
                      <th className="py-3 px-4 font-semibold">Harga</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-6 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/8">
                    {snakes.slice(0, 8).map((snake) => (
                      <tr key={snake.id} className="hover:bg-cream/40 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={snake.photos[0]?.url || "/images/bp-banana-pastel.jpg"}
                              alt={snake.morph}
                              className="h-9 w-9 rounded-full object-cover border border-ink/10 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-ink truncate">{snake.morph}</p>
                              <p className="text-[11px] text-ink-soft">{snake.collection_no}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-ink-muted">
                          {snake.category ?? "Snake"}
                        </td>
                        <td className="py-3.5 px-4 text-ink-muted">
                          {formatWeight(snake.weight_grams)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-ink">
                          {formatRupiah(snake.price)}
                        </td>
                        <td className="py-3.5 px-4">
                          <SnakeStatusBadge status={snake.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => openEditForm(snake)}
                            className="inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-cream px-2.5 py-1.5 text-xs font-medium text-ink hover:border-moss"
                          >
                            <Pencil className="h-3 w-3 text-moss" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: KELOLA HEWAN */}
          {tab === "ular" && (
            <div className="space-y-5">
              {showForm && (
                <form
                  ref={formRef}
                  key={editingSnake?.id ?? "new"}
                  action={upsertFormAction}
                  className="rounded-2xl border border-moss/30 bg-paper p-5 sm:p-6 space-y-4 shadow-sm scroll-mt-24"
                >
                  <div className="flex items-center justify-between border-b border-dashed border-ink/15 pb-3">
                    <h2 className="text-base font-bold text-ink">
                      {editingSnake
                        ? `Edit Spesimen ${editingSnake.collection_no}`
                        : "Tambah Spesimen Baru"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="text-xs text-ink-soft hover:text-ink"
                    >
                      Batal
                    </button>
                  </div>

                  {editingSnake && <input type="hidden" name="id" value={editingSnake.id} />}
                  <input
                    type="hidden"
                    name="photoDataUrlsJson"
                    value={JSON.stringify(photoDataUrls)}
                  />
                  <input type="hidden" name="videoDataUrl" value={videoDataUrl} />

                  {upsertState.error && (
                    <div className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-2.5 text-xs text-terracotta-dark">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{upsertState.error}</span>
                    </div>
                  )}

                  {/* Upload multi-foto HP dengan kompresi otomatis */}
                  <div className="space-y-3">
                    <label className="flex cursor-pointer flex-col sm:flex-row items-center gap-4 rounded-xl border border-dashed border-moss/35 bg-cream/75 p-4 hover:bg-moss-soft/35 transition-colors">
                      <span className="inline-flex h-16 w-20 items-center justify-center rounded-lg bg-moss-soft text-moss shrink-0">
                        <ImagePlus className="h-6 w-6" />
                      </span>
                      <div className="text-center sm:text-left">
                        <p className="text-sm font-semibold text-ink">
                          Tambah / Pilih Banyak Foto Sekaligus
                        </p>
                        <p className="text-xs text-ink-soft mt-0.5">
                          {photoInfo ?? "Bisa pilih beberapa foto sekaligus untuk slider detail."}
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePhotoPick}
                        className="sr-only"
                      />
                    </label>

                    {photoDataUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {photoDataUrls.map((url, idx) => (
                          <div key={idx} className="relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Foto baru ${idx + 1}`}
                              className="h-16 w-20 rounded-lg object-cover border border-ink/15"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPhotoDataUrls((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="absolute -top-1.5 -right-1.5 rounded-full bg-terracotta p-0.5 text-cream"
                              aria-label="Hapus foto ini"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Nomor Koleksi</span>
                      <input
                        name="collection_no"
                        defaultValue={editingSnake?.collection_no ?? ""}
                        placeholder="BP-2026-007"
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Nama / Morph</span>
                      <input
                        name="morph"
                        defaultValue={editingSnake?.morph ?? ""}
                        placeholder="Mis. Banana Enchi"
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-xs font-semibold text-ink">Kategori Spesies</span>
                      <select
                        name="category"
                        defaultValue={editingSnake?.category ?? "Snake"}
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      >
                        {SPECIES_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Berat (gram)</span>
                      <input
                        name="weight_grams"
                        type="number"
                        min={1}
                        defaultValue={editingSnake?.weight_grams ?? 150}
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Tanggal Menetas</span>
                      <input
                        name="hatch_date"
                        type="date"
                        defaultValue={editingSnake?.hatch_date ?? "2026-09-01"}
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Harga (Rp)</span>
                      <input
                        name="price"
                        type="number"
                        min={1000}
                        step={50000}
                        defaultValue={editingSnake?.price ?? 2500000}
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-ink">Status Stok</span>
                      <select
                        name="status"
                        defaultValue={editingSnake?.status ?? "Tersedia"}
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      >
                        <option value="Tersedia">Tersedia</option>
                        <option value="Dikunci">Dipesan</option>
                        <option value="Terjual">Terjual</option>
                      </select>
                    </label>

                    <div className="space-y-3 sm:col-span-2 rounded-xl border border-dashed border-ink/20 bg-cream/65 p-4">
                      <p className="text-xs font-semibold text-ink">
                        Video Hewan (Opsional — pilih file langsung atau tempel link)
                      </p>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-medium text-ink-muted">
                          Link YouTube / TikTok / Instagram / MP4
                        </span>
                        <input
                          name="videoUrl"
                          type="url"
                          placeholder="https://youtube.com/... · https://tiktok.com/... · https://instagram.com/reel/..."
                          className="w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-sm text-ink focus:border-moss focus:outline-none"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-moss/35 bg-paper px-3.5 py-2 text-xs font-semibold text-moss hover:bg-moss-soft transition-colors">
                          <span>Pilih File Video (MP4/WebM/MOV)</span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,video/*"
                            onChange={handleVideoPick}
                            className="sr-only"
                          />
                        </label>
                        {videoInfo && (
                          <span className="inline-flex items-center gap-2 text-xs text-ink-muted">
                            {videoInfo}
                            <button
                              type="button"
                              onClick={() => {
                                setVideoDataUrl("");
                                setVideoInfo(null);
                              }}
                              className="text-terracotta hover:underline"
                            >
                              Hapus
                            </button>
                          </span>
                        )}
                      </div>
                    </div>

                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-xs font-semibold text-ink">Deskripsi</span>
                      <textarea
                        name="description"
                        rows={3}
                        defaultValue={editingSnake?.description ?? ""}
                        placeholder="Catatan kondisi atau garis indukan..."
                        className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-xl border border-ink/15 bg-cream px-4 py-2.5 text-sm font-medium text-ink"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={upsertPending}
                      className="rounded-xl bg-moss px-5 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60"
                    >
                      {upsertPending ? "Menyimpan..." : "Simpan Spesimen"}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 gap-3">
                {snakes.map((snake) => (
                  <div
                    key={snake.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-ink/10 bg-paper p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={snake.photos[0]?.url || "/images/bp-banana-pastel.jpg"}
                      alt={snake.morph}
                      className="h-20 w-full sm:w-28 rounded-xl object-cover border border-ink/10 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold tracking-[0.08em] text-terracotta">
                          {snake.collection_no}
                        </span>
                        <SnakeStatusBadge status={snake.status} />
                      </div>
                      <h3 className="text-base font-semibold text-ink truncate">
                        {snake.morph}
                      </h3>
                      <p className="text-xs text-ink-muted">
                        {snake.category ?? "Snake"} · {formatWeight(snake.weight_grams)} · Menetas{" "}
                        {formatDateId(snake.hatch_date)} ·{" "}
                        <strong className="text-ink">{formatRupiah(snake.price)}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Ubah status ${snake.collection_no}`}
                        value={snake.status}
                        onChange={(e) =>
                          handleQuickStatus(snake.id, e.target.value as SnakeStatus)
                        }
                        className="rounded-xl border border-ink/15 bg-cream px-2.5 py-2 text-xs font-medium text-ink"
                      >
                        <option value="Tersedia">Tersedia</option>
                        <option value="Dikunci">Dipesan</option>
                        <option value="Terjual">Terjual</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openEditForm(snake)}
                        className="inline-flex items-center gap-1 rounded-xl border border-ink/15 bg-cream px-3 py-2 text-xs font-medium text-ink hover:border-moss"
                      >
                        <Pencil className="h-3.5 w-3.5 text-moss" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(snake)}
                        className="inline-flex items-center justify-center rounded-xl border border-ink/15 bg-cream p-2 text-terracotta hover:bg-terracotta-soft"
                        aria-label={`Hapus ${snake.collection_no}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: METODE PEMBAYARAN / REKENING */}
          {tab === "rekening" && (
            <div className="space-y-6">
              <form
                key={editingPm?.id ?? "new-pm"}
                action={pmFormAction}
                className="rounded-2xl border border-ink/12 bg-paper p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-dashed border-ink/15 pb-3">
                  <h2 className="text-base font-bold text-ink">
                    {editingPm ? `Edit ${editingPm.name}` : "Tambah Rekening / Metode Pembayaran"}
                  </h2>
                  {editingPm && (
                    <button
                      type="button"
                      onClick={() => setEditingPm(null)}
                      className="text-xs text-ink-soft hover:text-ink"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                {editingPm && <input type="hidden" name="id" value={editingPm.id} />}

                {pmState.error && (
                  <div className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-2.5 text-xs text-terracotta-dark">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{pmState.error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-ink">Bank / Metode</span>
                    <input
                      name="name"
                      defaultValue={editingPm?.name ?? ""}
                      placeholder="Mis. Bank BRI / BCA / QRIS"
                      required
                      className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-ink">Nomor Rekening / Tujuan</span>
                    <input
                      name="account_number"
                      defaultValue={editingPm?.account_number ?? ""}
                      placeholder="0000 01 000000 50 0"
                      required
                      className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-ink">Atas Nama</span>
                    <input
                      name="account_name"
                      defaultValue={editingPm?.account_name ?? ""}
                      placeholder="EverStoreAnimal"
                      required
                      className="w-full rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink focus:border-moss focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      name="is_active"
                      defaultChecked={editingPm ? editingPm.is_active : true}
                      className="accent-moss h-4 w-4"
                    />
                    Aktif (tampil di halaman pembeli)
                  </label>
                  <button
                    type="submit"
                    disabled={pmPending}
                    className="rounded-xl bg-moss px-5 py-2.5 text-xs sm:text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60"
                  >
                    {pmPending
                      ? "Menyimpan..."
                      : editingPm
                        ? "Simpan Perubahan"
                        : "Tambah Metode"}
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-2xl border border-ink/12 bg-paper p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-base font-bold text-moss">{pm.name}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            pm.is_active
                              ? "bg-moss-soft text-moss"
                              : "bg-paper-dark text-ink-soft"
                          }`}
                        >
                          {pm.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="text-lg font-bold text-ink tracking-wide">
                        {pm.account_number}
                      </p>
                      <p className="text-xs text-ink-muted">a.n. {pm.account_name}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-ink/12 pt-3">
                      <button
                        type="button"
                        onClick={() => setEditingPm(pm)}
                        className="inline-flex items-center gap-1 rounded-xl border border-ink/15 bg-cream px-3 py-1.5 text-xs font-medium text-ink hover:border-moss"
                      >
                        <Pencil className="h-3.5 w-3.5 text-moss" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const fd = new FormData();
                          fd.set("id", pm.id);
                          const res = await togglePaymentMethodAction(fd);
                          setToast({
                            kind: res.ok ? "ok" : "err",
                            text: res.message || res.error || "",
                          });
                        }}
                        className="rounded-xl border border-ink/15 bg-cream px-3 py-1.5 text-xs font-medium text-ink hover:border-moss"
                      >
                        {pm.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Hapus metode ${pm.name}?`)) return;
                          const fd = new FormData();
                          fd.set("id", pm.id);
                          const res = await deletePaymentMethodAction(fd);
                          setToast({
                            kind: res.ok ? "ok" : "err",
                            text: res.message || res.error || "",
                          });
                        }}
                        className="inline-flex items-center justify-center rounded-xl border border-ink/15 bg-cream p-1.5 text-terracotta hover:bg-terracotta-soft ml-auto"
                        aria-label={`Hapus ${pm.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: VERIFIKASI PEMBAYARAN */}
          {tab === "pembayaran" && (
            <div className="space-y-4">
              {pendingPayments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink/20 bg-paper px-6 py-12 text-center text-sm text-ink-muted">
                  Tidak ada bukti transfer yang menunggu verifikasi saat ini.
                </div>
              ) : (
                pendingPayments.map((order) => {
                  const pay = order.payment!;
                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-ink/12 bg-paper p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/15 pb-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                            {order.order_code}
                          </p>
                          <h3 className="text-base font-bold text-ink">
                            {(order.snakes?.length
                              ? order.snakes
                              : order.snake
                                ? [order.snake]
                                : []
                            )
                              .map((s) => `${s.collection_no} (${s.morph})`)
                              .join(", ")}
                          </h3>
                        </div>
                        <PaymentStatusBadge status={pay.status} />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-12 items-start">
                        <div className="sm:col-span-4">
                          {pay.proof_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={pay.proof_url}
                              alt={`Bukti bayar ${order.order_code}`}
                              className="w-full max-h-60 rounded-xl border border-ink/15 object-contain bg-cream"
                            />
                          ) : (
                            <div className="flex h-36 items-center justify-center rounded-xl border border-ink/12 bg-cream text-xs text-ink-soft">
                              Bukti tidak tersedia
                            </div>
                          )}
                        </div>
                        <div className="sm:col-span-8 space-y-3 text-sm">
                          <p className="text-ink-muted">
                            Transfer dari <strong className="text-ink">{pay.bank_sender}</strong>{" "}
                            a.n. <strong className="text-ink">{pay.account_name}</strong> sebesar{" "}
                            <strong className="text-moss">{formatRupiah(pay.amount)}</strong>.
                          </p>
                          <p className="text-xs text-ink-soft">
                            Penerima: {order.shipping_name} ({order.shipping_phone}) ·{" "}
                            {order.shipping_address}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleReview(
                                  pay.id,
                                  "disetujui",
                                  "Mutasi terkonfirmasi, pengiriman disiapkan.",
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-moss px-4 py-2.5 text-xs font-semibold text-cream hover:bg-moss-dark"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Setujui (Terjual)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleReview(
                                  pay.id,
                                  "ditolak",
                                  "Mutasi tidak ditemukan atau nominal tidak sesuai.",
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/40 bg-terracotta-soft px-4 py-2.5 text-xs font-semibold text-terracotta-dark hover:bg-terracotta hover:text-cream transition-colors"
                            >
                              <XCircle className="h-4 w-4" />
                              Tolak (Tersedia)
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* TAB: PESANAN */}
          {tab === "pesanan" && (
            <div className="space-y-3">
              {orders.map((order) => (
                <form
                  key={order.id}
                  action={async (fd) => {
                    const res = await updateOrderShippingAction(fd);
                    setToast({
                      kind: res.ok ? "ok" : "err",
                      text: res.message || res.error || "",
                    });
                  }}
                  className="rounded-2xl border border-ink/12 bg-paper p-5 space-y-3"
                >
                  <input type="hidden" name="orderId" value={order.id} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                        {order.order_code} · {formatDateTimeId(order.created_at)}
                      </p>
                      <h3 className="text-sm sm:text-base font-bold text-ink">
                        {(order.snakes?.length
                          ? order.snakes
                          : order.snake
                            ? [order.snake]
                            : []
                        )
                          .map((s) => `${s.collection_no} (${s.morph})`)
                          .join(", ")}{" "}
                        · {formatRupiah(order.amount)}
                      </h3>
                      <p className="text-xs text-ink-muted">
                        {order.shipping_name} ({order.shipping_phone}) · {order.shipping_address}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.order_status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-dashed border-ink/15">
                    <select
                      name="orderStatus"
                      defaultValue={order.order_status}
                      className="sm:col-span-3 rounded-xl border border-ink/15 bg-cream px-3 py-2 text-xs text-ink"
                    >
                      <option value="menunggu_bayar">Menunggu Pembayaran</option>
                      <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                      <option value="terverifikasi">Diproses</option>
                      <option value="dikirim">Dikirim</option>
                      <option value="selesai">Selesai</option>
                      <option value="ditolak">Ditolak</option>
                      <option value="kedaluwarsa">Batal Otomatis</option>
                      <option value="dibatalkan">Dibatalkan</option>
                    </select>
                    <input
                      name="trackingNumber"
                      defaultValue={order.tracking_number ?? ""}
                      placeholder="Nomor resi ekspedisi"
                      className="sm:col-span-3 rounded-xl border border-ink/15 bg-cream px-3 py-2 text-xs text-ink"
                    />
                    <input
                      name="adminNotes"
                      defaultValue={order.admin_notes ?? ""}
                      placeholder="Catatan admin"
                      className="sm:col-span-4 rounded-xl border border-ink/15 bg-cream px-3 py-2 text-xs text-ink"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-moss px-3 py-2 text-xs font-semibold text-cream hover:bg-moss-dark"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Simpan
                    </button>
                  </div>
                </form>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
