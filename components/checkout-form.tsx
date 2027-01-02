"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, MapPin, Truck } from "lucide-react";
import { lockSnakeAction, type ActionResult } from "@/lib/actions/orders";
import type { Profile, ShippingZone, Snake } from "@/lib/types";
import { formatRupiah } from "@/lib/format";
import { useCart } from "./cart-provider";

interface RegionItem {
  id: string;
  name: string;
}

const JAWA_PROVINCE_IDS = new Set(["31", "32", "33", "34", "35", "36"]);

let localRegenciesCache: Record<string, RegionItem[]> | null = null;

async function fetchRegions(
  type: "provinces" | "regencies" | "districts" | "villages",
  parentId?: string,
): Promise<RegionItem[]> {
  // Provinsi & Kota/Kabupaten dibaca langsung dari static asset public/data/wilayah/
  // (cepat, aman di Cloudflare Workers & Vercel, tanpa ketergantungan API luar)
  if (type === "provinces") {
    try {
      const res = await fetch("/data/wilayah/provinces.json");
      if (res.ok) {
        const data = (await res.json()) as RegionItem[];
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch {
      // Lanjut ke fallback
    }
  }

  if (type === "regencies" && parentId) {
    try {
      if (!localRegenciesCache) {
        const res = await fetch("/data/wilayah/regencies.json");
        if (res.ok) {
          localRegenciesCache = (await res.json()) as Record<string, RegionItem[]>;
        }
      }
      const list = localRegenciesCache?.[parentId];
      if (Array.isArray(list) && list.length > 0) return list;
    } catch {
      // Lanjut ke fallback
    }
  }

  const qs = parentId ? `?type=${type}&parentId=${parentId}` : `?type=${type}`;
  try {
    const res = await fetch(`/api/wilayah${qs}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as RegionItem[];
      if (
        Array.isArray(data) &&
        data.length > 0 &&
        !data.some((d) => d.name === "KOTA / KABUPATEN UTAMA")
      ) {
        return data;
      }
    }
  } catch {
    // Lanjut coba langsung dari browser
  }

  const path =
    type === "provinces"
      ? "provinces.json"
      : `${type}/${parentId}.json`;

  for (const base of [
    "https://www.emsifa.com/api-wilayah-indonesia/api",
    "https://emsifa.github.io/api-wilayah-indonesia/api",
  ]) {
    try {
      const res = await fetch(`${base}/${path}`);
      if (res.ok) {
        const data = (await res.json()) as RegionItem[];
        if (Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch {
      // Coba mirror berikutnya
    }
  }

  return [];
}

const initialActionState: ActionResult = { ok: false };

function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CheckoutForm({
  snake,
  user,
}: {
  snake?: Snake;
  user: Profile | null;
}) {
  const { items: cartItems, clearCart } = useCart();
  const [state, formAction, isPending] = useActionState(lockSnakeAction, initialActionState);

  const checkoutItems = snake
    ? [
        {
          snakeId: snake.id,
          slug: snake.slug,
          collectionNo: snake.collection_no,
          morph: snake.morph,
          category: snake.category ?? "Snake",
          price: snake.price,
          photoUrl: snake.photos[0]?.url || "/images/bp-banana-pastel.jpg",
        },
      ]
    : cartItems;

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  // Cascading region dropdowns
  const [provinces, setProvinces] = useState<RegionItem[]>([]);
  const [regencies, setRegencies] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<RegionItem[]>([]);
  const [villages, setVillages] = useState<RegionItem[]>([]);

  const [provinceId, setProvinceId] = useState("");
  const [regencyId, setRegencyId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [villageId, setVillageId] = useState("");

  const [loadingRegion, setLoadingRegion] = useState<string | null>(null);

  const [street, setStreet] = useState("");
  const [rt, setRt] = useState("");
  const [rw, setRw] = useState("");
  const [postalCode, setPostalCode] = useState("");

  // Redirect ke pembayaran setelah order berhasil
  useEffect(() => {
    if (state.ok && state.orderId) {
      const timer = setTimeout(() => {
        window.location.href = `/akun?tab=pesanan&orderId=${state.orderId}`;
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [state.ok, state.orderId]);
  const [shippingZone, setShippingZone] = useState<ShippingZone>("jawa");
  const [discountCode, setDiscountCode] = useState("");
  const [discountMsg, setDiscountMsg] = useState<string | null>(null);
  const [locStatus, setLocStatus] = useState<string | null>(null);

  useEffect(() => {
    fetchRegions("provinces").then((data) => {
      if (data.length > 0) setProvinces(data);
    });
  }, []);

  useEffect(() => {
    if (state.ok && !snake) {
      clearCart();
    }
  }, [state.ok, snake, clearCart]);

  async function handleProvinceChange(id: string) {
    setProvinceId(id);
    setRegencyId("");
    setDistrictId("");
    setVillageId("");
    setRegencies([]);
    setDistricts([]);
    setVillages([]);

    if (!id) return;
    if (JAWA_PROVINCE_IDS.has(id)) {
      setShippingZone("jawa");
    } else if (shippingZone === "jawa") {
      setShippingZone("luar_jawa_1kg");
    }

    setLoadingRegion("regencies");
    try {
      const data = await fetchRegions("regencies", id);
      setRegencies(data);
    } finally {
      setLoadingRegion(null);
    }
  }

  async function handleRegencyChange(id: string) {
    setRegencyId(id);
    setDistrictId("");
    setVillageId("");
    setDistricts([]);
    setVillages([]);

    if (!id) return;
    setLoadingRegion("districts");
    try {
      const data = await fetchRegions("districts", id);
      setDistricts(data);
    } finally {
      setLoadingRegion(null);
    }
  }

  async function handleDistrictChange(id: string) {
    setDistrictId(id);
    setVillageId("");
    setVillages([]);

    if (!id) return;
    setLoadingRegion("villages");
    try {
      const data = await fetchRegions("villages", id);
      setVillages(data);
    } finally {
      setLoadingRegion(null);
    }
  }

  const provinceName = provinces.find((p) => p.id === provinceId)?.name ?? "";
  const regencyName = regencies.find((r) => r.id === regencyId)?.name ?? "";
  const districtName = districts.find((d) => d.id === districtId)?.name ?? "";
  const villageName = villages.find((v) => v.id === villageId)?.name ?? "";

  const subtotal = checkoutItems.reduce((sum, item) => sum + item.price, 0);
  const shippingCost =
    shippingZone === "luar_jawa_1kg"
      ? 160000
      : shippingZone === "luar_jawa_2kg"
        ? 200000
        : 0;
  const totalPay = subtotal + shippingCost;

  const composedAddress = [
    street.trim(),
    rt || rw ? `RT ${rt || "-"}/RW ${rw || "-"}` : "",
    villageName ? `Kel. ${toTitleCase(villageName)}` : "",
    districtName ? `Kec. ${toTitleCase(districtName)}` : "",
    regencyName ? toTitleCase(regencyName) : "",
    provinceName ? toTitleCase(provinceName) : "",
    postalCode.trim(),
  ]
    .filter(Boolean)
    .join(", ");

  function handleUseLocation() {
    if (!navigator.geolocation) {
      setLocStatus("Browser tidak mendukung deteksi lokasi.");
      return;
    }
    setLocStatus("Mengambil lokasi...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        setStreet((prev) => (prev ? `${prev}\nTitik lokasi: ${coords}` : `Titik lokasi: ${coords}`));
        setLocStatus("Koordinat ditambahkan ke alamat.");
      },
      () => {
        setLocStatus("Izin lokasi ditolak. Silakan isi alamat secara manual.");
      },
      { timeout: 8000 },
    );
  }

  function handleApplyDiscount() {
    if (!discountCode.trim()) {
      setDiscountMsg("Masukkan kode diskon terlebih dahulu.");
      return;
    }
    setDiscountMsg("Kode diskon tidak ditemukan atau tidak berlaku.");
  }

  if (state.ok) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-moss/30 bg-paper p-8 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-10 w-10 text-moss" />
        <h2 className="text-xl font-bold text-ink">Pesanan berhasil dibuat!</h2>
        <p className="text-sm text-ink-muted leading-relaxed">
          {state.message} Silakan lanjutkan pembayaran penuh di halaman Akun.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/akun"
            className="rounded-full bg-moss px-6 py-3 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
          >
            Lanjut ke Pembayaran
          </Link>
          <Link
            href="/katalog"
            className="rounded-full border border-ink/20 bg-cream px-6 py-3 text-sm font-semibold text-ink hover:border-moss transition-colors"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-ink/20 bg-paper p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-ink">Keranjang masih kosong</h2>
        <p className="text-sm text-ink-muted">
          Pilih hewan dari katalog terlebih dahulu sebelum melanjutkan pemesanan.
        </p>
        <Link
          href="/katalog"
          className="inline-flex rounded-full bg-moss px-6 py-2.5 text-sm font-semibold text-cream"
        >
          Lihat Katalog
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input
        type="hidden"
        name="snakeIds"
        value={checkoutItems.map((i) => i.snakeId).join(",")}
      />
      <input type="hidden" name="shippingName" value={fullName} />
      <input type="hidden" name="shippingPhone" value={phone} />
      <input type="hidden" name="shippingAddress" value={composedAddress} />
      <input type="hidden" name="shippingZone" value={shippingZone} />

      <div className="flex items-center gap-5 text-xs sm:text-sm">
        <span className="font-semibold text-ink">
          <em className="not-italic text-ink-soft mr-1">1</em> Data & Pengiriman
        </span>
        <span className="text-ink-soft">
          <em className="not-italic mr-1">2</em> Pembayaran Penuh
        </span>
      </div>

      {state.error && (
        <div className="flex items-start gap-2 rounded-2xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-xs sm:text-sm text-terracotta-dark">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Kolom kiri: Form alamat dengan dropdown wilayah berjenjang */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUseLocation}
              className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-moss" />
              Pakai lokasi saya
            </button>
            {locStatus && <span className="text-xs text-ink-soft">{locStatus}</span>}
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Nama lengkap</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Nomor HP (WhatsApp)</span>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xx atau 62xx"
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft focus:border-moss focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
            />
            <span className="block text-[11px] text-ink-soft pl-1">
              Dipakai untuk akun dan nota pesananmu
            </span>
          </label>

          {/* Dropdown Wilayah Berjenjang */}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Wilayah pengiriman (Provinsi)</span>
            <select
              value={provinceId}
              onChange={(e) => handleProvinceChange(e.target.value)}
              required
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
            >
              <option value="">Pilih provinsi</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {toTitleCase(p.name)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Kota/kabupaten</span>
            <select
              value={regencyId}
              onChange={(e) => handleRegencyChange(e.target.value)}
              disabled={!provinceId || loadingRegion === "regencies"}
              required
              className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink disabled:opacity-60 focus:border-moss focus:outline-none"
            >
              <option value="">
                {!provinceId
                  ? "Pilih provinsi dulu"
                  : loadingRegion === "regencies"
                    ? "Memuat kota/kabupaten..."
                    : "Pilih kota/kabupaten"}
              </option>
              {regencies.map((r) => (
                <option key={r.id} value={r.id}>
                  {toTitleCase(r.name)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">Kecamatan</span>
              <select
                value={districtId}
                onChange={(e) => handleDistrictChange(e.target.value)}
                disabled={!regencyId || loadingRegion === "districts"}
                required
                className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink disabled:opacity-60 focus:border-moss focus:outline-none"
              >
                <option value="">
                  {!regencyId
                    ? "Pilih kota dulu"
                    : loadingRegion === "districts"
                      ? "Memuat kecamatan..."
                      : "Pilih kecamatan"}
                </option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {toTitleCase(d.name)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">Kelurahan/desa</span>
              <select
                value={villageId}
                onChange={(e) => setVillageId(e.target.value)}
                disabled={!districtId || loadingRegion === "villages"}
                required
                className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink disabled:opacity-60 focus:border-moss focus:outline-none"
              >
                <option value="">
                  {!districtId
                    ? "Pilih kecamatan dulu"
                    : loadingRegion === "villages"
                      ? "Memuat kelurahan..."
                      : "Pilih kelurahan/desa"}
                </option>
                {villages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {toTitleCase(v.name)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Pilihan Ongkos Kirim (2 zona: Pulau Jawa & Luar Pulau Jawa) */}
          <div className="space-y-2 pt-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Truck className="h-3.5 w-3.5 text-moss" />
              Ongkos Kirim
            </span>
            <div className="grid grid-cols-1 gap-2.5">
              <label
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm transition-colors ${
                  shippingZone === "jawa"
                    ? "border-moss bg-moss-soft/70 text-ink"
                    : "border-ink/18 bg-paper text-ink-muted hover:border-moss/40"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="zonePicker"
                    checked={shippingZone === "jawa"}
                    onChange={() => setShippingZone("jawa")}
                    className="accent-moss"
                  />
                  <div>
                    <p className="font-semibold text-ink">Di Pulau Jawa</p>
                  </div>
                </div>
                <span className="font-semibold text-moss">Sesuai alamat</span>
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm transition-colors ${
                  shippingZone === "luar_jawa_1kg"
                    ? "border-moss bg-moss-soft/70 text-ink"
                    : "border-ink/18 bg-paper text-ink-muted hover:border-moss/40"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="zonePicker"
                    checked={shippingZone === "luar_jawa_1kg"}
                    onChange={() => setShippingZone("luar_jawa_1kg")}
                    className="accent-moss"
                  />
                  <div>
                    <p className="font-semibold text-ink">Di Luar Pulau Jawa (1 kg)</p>
                    <p className="text-[11px] text-ink-soft">Tarif paket satwa 1 kg</p>
                  </div>
                </div>
                <span className="font-semibold text-ink">{formatRupiah(160000)}</span>
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm transition-colors ${
                  shippingZone === "luar_jawa_2kg"
                    ? "border-moss bg-moss-soft/70 text-ink"
                    : "border-ink/18 bg-paper text-ink-muted hover:border-moss/40"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="zonePicker"
                    checked={shippingZone === "luar_jawa_2kg"}
                    onChange={() => setShippingZone("luar_jawa_2kg")}
                    className="accent-moss"
                  />
                  <div>
                    <p className="font-semibold text-ink">Di Luar Pulau Jawa (2 kg)</p>
                    <p className="text-[11px] text-ink-soft">Tarif paket satwa 2 kg</p>
                  </div>
                </div>
                <span className="font-semibold text-ink">{formatRupiah(200000)}</span>
              </label>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Jalan, nomor rumah, patokan</span>
            <textarea
              rows={3}
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full rounded-3xl border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">RT</span>
              <input
                type="text"
                value={rt}
                onChange={(e) => setRt(e.target.value)}
                className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">RW</span>
              <input
                type="text"
                value={rw}
                onChange={(e) => setRw(e.target.value)}
                className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">Kode pos</span>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full rounded-full border border-ink/20 bg-paper px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Kolom kanan: Daftar hewan + Ringkasan biaya (1 resi) */}
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-ink/15 bg-paper p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-dashed border-ink/12 pb-2 text-xs text-ink-soft">
              <span>Item Pesanan ({checkoutItems.length})</span>
              <span className="font-semibold text-moss">1 Resi Pengiriman</span>
            </div>
            {checkoutItems.map((item) => (
              <div key={item.snakeId} className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.photoUrl}
                  alt={item.morph}
                  className="h-16 w-16 rounded-xl object-cover border border-ink/12 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-ink truncate">{item.morph}</h2>
                  <p className="text-xs text-ink-soft">
                    {item.category} · {item.collectionNo}
                  </p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-ink/15 bg-paper p-6 space-y-5">
            <h3 className="text-lg font-semibold text-ink">Ringkasan biaya</h3>

            <dl className="space-y-3 text-sm border-b border-ink/12 pb-4">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">
                  Harga hewan ({checkoutItems.length} ekor)
                </dt>
                <dd className="font-medium text-ink">{formatRupiah(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Pembayaran</dt>
                <dd className="font-medium text-moss">Pembayaran Lunas</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Ongkir (1 resi)</dt>
                <dd className="font-medium text-ink">
                  {shippingZone === "jawa"
                    ? "Sesuai tarif ekspedisi"
                    : formatRupiah(shippingCost)}
                </dd>
              </div>
            </dl>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-ink">Bayar sekarang</span>
              <span className="text-2xl font-bold text-ink">{formatRupiah(totalPay)}</span>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-ink-muted">
                Kode diskon <span className="text-ink-soft">(kalau ada)</span>
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => {
                    setDiscountCode(e.target.value);
                    setDiscountMsg(null);
                  }}
                  className="flex-1 rounded-full border border-ink/20 bg-cream px-4 py-2 text-sm text-ink focus:border-moss focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyDiscount}
                  className="rounded-full border border-ink/20 bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
                >
                  Pakai
                </button>
              </div>
              {discountMsg && <p className="text-[11px] text-terracotta">{discountMsg}</p>}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-full bg-moss py-3.5 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60 transition-colors"
            >
              {isPending ? "Memproses pesanan..." : "Buat pesanan"}
            </button>
            <p className="text-[11px] leading-relaxed text-ink-soft text-center">
              Stok tidak berkurang sebelum bukti pembayaran dikirim.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
