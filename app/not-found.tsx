import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="text-center space-y-6 max-w-md">
          <div className="text-8xl font-bold text-moss/20">404</div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-ink">Halaman Tidak Ditemukan</h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Halaman yang Anda cari tidak ada atau sudah dipindahkan.
              Mungkin hewan yang Anda cari sudah terjual?
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 bg-cream px-5 py-2.5 text-sm font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Link>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark transition-colors"
            >
              <Search className="h-4 w-4" />
              Lihat Katalog
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
