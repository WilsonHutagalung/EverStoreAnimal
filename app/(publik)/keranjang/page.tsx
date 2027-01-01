import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUserProfile } from "@/lib/data/repository";
import { CartClient } from "@/components/cart-client";

export const metadata: Metadata = {
  title: "Keranjang Belanja",
};

async function CartGuard() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/login?next=/keranjang");
  }
  return <CartClient />;
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12">
          <div className="h-72 rounded-3xl bg-paper animate-pulse" />
        </div>
      }
    >
      <CartGuard />
    </Suspense>
  );
}
