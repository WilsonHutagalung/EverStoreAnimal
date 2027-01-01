import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LoginForm } from "@/components/login-form";
import { getCurrentUserProfile } from "@/lib/data/repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Login & Daftar",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUserProfile(), searchParams]);
  if (user) {
    redirect(params.next && params.next.startsWith("/") ? params.next : user.role === "admin" ? "/admin" : "/akun");
  }

  return <LoginForm demoMode={!isSupabaseConfigured()} nextPath={params.next} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-12 sm:py-16 space-y-6">
        <div className="space-y-2 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft hover:text-moss"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Beranda
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Login ke Akun
          </h1>
          <p className="text-sm text-ink-muted">
            Login untuk memesan ular, mengunggah bukti pembayaran, dan melacak pesanan Anda.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-80 rounded-3xl border border-ink/10 bg-paper animate-pulse" />
          }
        >
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
