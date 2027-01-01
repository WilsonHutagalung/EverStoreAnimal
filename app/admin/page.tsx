import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import {
  getCurrentUserProfile,
  listAllOrdersAdmin,
  listPaymentMethods,
  listSnakes,
} from "@/lib/data/repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminContent() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream p-6">
        <div className="max-w-md w-full rounded-2xl border border-terracotta/30 bg-terracotta-soft p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-terracotta-dark">Akses Khusus Admin</h1>
          <p className="text-sm text-ink-muted">
            Akun <strong>{user.email}</strong> terdaftar sebagai pembeli. Halaman ini hanya dapat
            diakses oleh pemilik toko.
          </p>
          <div className="pt-2">
            <Link
              href="/akun"
              className="inline-flex rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-cream"
            >
              Ke Akun Pembeli
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [snakes, orders, paymentMethods] = await Promise.all([
    listSnakes(),
    listAllOrdersAdmin(),
    listPaymentMethods(false),
  ]);

  return (
    <AdminDashboard
      snakes={snakes}
      orders={orders}
      paymentMethods={paymentMethods}
      adminName={user.full_name}
      demoMode={!isSupabaseConfigured()}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex bg-cream">
          <div className="hidden lg:block w-64 bg-[#161917]" />
          <div className="flex-1 p-8">
            <div className="h-32 rounded-2xl bg-paper animate-pulse" />
          </div>
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
