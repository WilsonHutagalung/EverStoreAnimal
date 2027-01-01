import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserProfile } from "@/lib/data/repository";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = {
  title: "Pemesanan Keranjang",
};

async function CartOrderContent() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/login?next=/pesan");
  }
  return <CheckoutForm user={user} />;
}

export default function CartOrderPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <Link
        href="/keranjang"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-moss"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Keranjang
      </Link>

      <Suspense
        fallback={
          <div className="h-96 rounded-3xl border border-ink/10 bg-paper animate-pulse" />
        }
      >
        <CartOrderContent />
      </Suspense>
    </div>
  );
}
