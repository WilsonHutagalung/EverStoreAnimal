import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserProfile, getSnakeBySlug } from "@/lib/data/repository";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata: Metadata = {
  title: "Form Pemesanan",
};

async function OrderContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [snake, user] = await Promise.all([
    getSnakeBySlug(slug),
    getCurrentUserProfile(),
  ]);

  if (!user) {
    redirect(`/login?next=/pesan/${slug}`);
  }

  if (!snake) {
    notFound();
  }

  if (snake.status !== "Tersedia") {
    return (
      <div className="rounded-3xl border border-terracotta/30 bg-terracotta-soft p-8 text-center space-y-3 max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-terracotta-dark">
          Hewan tidak tersedia untuk dipesan
        </h1>
        <p className="text-sm text-ink-muted">
          <strong>{snake.morph}</strong> saat ini berstatus{" "}
          <strong>{snake.status === "Dikunci" ? "Dipesan" : snake.status}</strong>.
        </p>
        <Link
          href={`/katalog/${snake.slug}`}
          className="inline-flex rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-cream"
        >
          Kembali ke Detail
        </Link>
      </div>
    );
  }

  return <CheckoutForm snake={snake} user={user} />;
}

export default function OrderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-moss"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      <Suspense
        fallback={
          <div className="h-96 rounded-3xl border border-ink/10 bg-paper animate-pulse" />
        }
      >
        <OrderContent params={params} />
      </Suspense>
    </div>
  );
}
