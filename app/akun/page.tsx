import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Clock, Landmark, PackageCheck, ShieldCheck, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { OrderStatusBadge } from "@/components/status-badge";
import { UploadProofForm } from "@/components/upload-proof-form";
import { BuyerNotification } from "@/components/buyer-notification";
import { getCurrentUserProfile, listOrdersForBuyer, listPaymentMethods } from "@/lib/data/repository";
import { siteConfig } from "@/lib/site-config";
import {
  formatDateTimeId,
  formatRupiah,
  getTimeRemainingLabel,
  ORDER_STATUS_META,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "Akun & Pesanan",
};

async function AccountContent() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/login?next=/akun");
  }

  const [orders, paymentMethods] = await Promise.all([
    listOrdersForBuyer(user.id),
    listPaymentMethods(true),
  ]);
  const displayBanks =
    paymentMethods.length > 0
      ? paymentMethods.map((m) => ({
          bank: m.name,
          accountNumber: m.account_number,
          accountName: m.account_name,
        }))
      : siteConfig.bankAccounts;

  return (
    <div className="space-y-8">
      {/* Header profil */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-ink/14 pb-6">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
            Akun Pembeli
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Halo, {user.full_name}
          </h1>
          <p className="text-sm text-ink-muted">
            {user.email} {user.phone ? `· ${user.phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta-dark transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              Buka Dashboard Admin
            </Link>
          )}
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 rounded-full border border-moss/35 bg-moss-soft px-4 py-2 text-xs font-semibold text-moss hover:bg-moss hover:text-cream transition-colors"
          >
            Lihat Katalog Stok
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Info rekening tujuan */}
      <section className="rounded-2xl border border-ink/14 bg-paper p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Landmark className="h-4 w-4 text-moss" />
          Rekening Pembayaran
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {displayBanks.map((acc) => (
            <div
              key={acc.bank}
              className="rounded-xl border border-ink/12 bg-cream/80 px-4 py-3 text-xs sm:text-sm"
            >
              <p className="font-semibold text-moss">{acc.bank}</p>
              <p className="font-bold text-ink tracking-wide mt-0.5">{acc.accountNumber}</p>
              <p className="text-xs text-ink-soft">a.n. {acc.accountName}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Daftar pesanan */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-ink">
          Pesanan & Pelacakan ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/20 bg-paper px-6 py-14 text-center space-y-3">
            <PackageCheck className="mx-auto h-8 w-8 text-ink-soft" />
            <p className="text-base font-semibold text-ink">Belum ada pesanan tercatat.</p>
            <p className="text-sm text-ink-muted">
              Pilih ball python berstatus Tersedia lalu klik Pesan Sekarang untuk checkout.
            </p>
            <Link
              href="/katalog?status=Tersedia"
              className="inline-flex items-center rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark"
            >
              Jelajahi Stok Tersedia
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.order_status];
              const remaining =
                order.order_status === "menunggu_bayar"
                  ? getTimeRemainingLabel(order.expires_at)
                  : null;

              const orderItems = order.snakes?.length
                ? order.snakes
                : order.snake
                  ? [order.snake]
                  : [];

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-ink/15 bg-paper p-5 sm:p-6 space-y-4"
                >
                  <BuyerNotification orderId={order.id} />
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-dashed border-ink/15 pb-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                        {order.order_code} · {formatDateTimeId(order.created_at)}
                        {orderItems.length > 1 ? ` · ${orderItems.length} ekor (1 resi)` : ""}
                      </p>
                      <h3 className="text-base sm:text-lg font-semibold text-ink mt-0.5">
                        {orderItems.length > 0 ? (
                          orderItems.map((item, idx) => (
                            <span key={item.id}>
                              {idx > 0 && ", "}
                              <Link
                                href={`/katalog/${item.slug}`}
                                className="hover:text-moss underline-offset-4 hover:underline"
                              >
                                {item.collection_no} — {item.morph}
                              </Link>
                            </span>
                          ))
                        ) : (
                          "Pesanan Hewan"
                        )}
                      </h3>
                    </div>
                    <OrderStatusBadge status={order.order_status} />
                  </div>

                  <div className="grid gap-4 md:grid-cols-12 items-start">
                    {order.snake?.photos[0] && (
                      <div className="md:col-span-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={order.snake.photos[0].url}
                          alt={order.snake.morph}
                          className="aspect-[4/3] w-full rounded-xl object-cover border border-ink/12"
                        />
                      </div>
                    )}

                    <div className="md:col-span-9 space-y-3 text-sm">
                      <p className="text-ink-muted leading-relaxed">{statusMeta.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="rounded-xl bg-cream/80 border border-ink/10 p-3">
                          <span className="text-ink-soft block">Total Lunas</span>
                          <strong className="text-sm text-ink mt-0.5 block">
                            {formatRupiah(order.amount)}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-cream/80 border border-ink/10 p-3">
                          <span className="text-ink-soft block">Penerima</span>
                          <strong className="text-ink mt-0.5 block">{order.shipping_name}</strong>
                          <span className="text-ink-soft">{order.shipping_phone}</span>
                        </div>
                        <div className="rounded-xl bg-cream/80 border border-ink/10 p-3">
                          <span className="text-ink-soft block">Resi / Catatan</span>
                          <strong className="text-ink mt-0.5 block">
                            {order.tracking_number || "Belum dikirim"}
                          </strong>
                        </div>
                      </div>

                      {remaining && (
                        <div className="inline-flex items-center gap-2 rounded-lg bg-terracotta-soft border border-terracotta/30 px-3 py-1.5 text-xs font-medium text-terracotta-dark">
                          <Clock className="h-3.5 w-3.5" />
                          Batas bayar: {formatDateTimeId(order.expires_at)} ({remaining})
                        </div>
                      )}

                      {order.admin_notes && (
                        <p className="rounded-xl border border-ink/12 bg-cream px-3.5 py-2.5 text-xs text-ink-muted">
                          <strong className="text-ink">Catatan admin:</strong> {order.admin_notes}
                        </p>
                      )}

                      {order.order_status === "menunggu_bayar" && (
                        <UploadProofForm orderId={order.id} />
                      )}

                      {order.payment?.proof_url && (
                        <div className="flex items-center gap-3 rounded-xl border border-ink/12 bg-cream/70 p-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={order.payment.proof_url}
                            alt="Bukti transfer terunggah"
                            className="h-14 w-14 rounded-lg object-cover border border-ink/15"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-ink">
                              Bukti dari {order.payment.bank_sender} a.n.{" "}
                              {order.payment.account_name}
                            </p>
                            <p className="text-ink-soft mt-0.5">
                              Status verifikasi: <strong>{order.payment.status}</strong>
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-10 sm:py-12">
        <Suspense
          fallback={
            <div className="h-96 rounded-2xl border border-ink/10 bg-paper animate-pulse" />
          }
        >
          <AccountContent />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
