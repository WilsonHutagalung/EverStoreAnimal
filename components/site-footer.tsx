import Link from "next/link";
import { BrandMark } from "./brand-mark";
import { siteConfig, buildWhatsAppUrl } from "@/lib/site-config";

export function SiteFooter() {
  const waHref = buildWhatsAppUrl(
    `Halo ${siteConfig.name}, saya ingin bertanya mengenai stok ball python ready stock.`,
  );

  return (
    <footer className="mt-auto border-t border-ink/15 bg-paper/75">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="journal-double-rule mb-10" aria-hidden="true" />

        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandMark />
            <p className="text-sm leading-relaxed text-ink-muted max-w-sm">
              Katalog satwa eksotis dan reptil ready stock (Snake, Lizard, Tortoise, Amfibi,
              Mamalia, Bird, Fish) dengan transaksi transparan dan hewan siap kirim.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Halaman
            </h2>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link href="/" className="hover:text-moss transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/katalog" className="hover:text-moss transition-colors">
                  Katalog Stok
                </Link>
              </li>
              <li>
                <Link href="/panduan" className="hover:text-moss transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/akun" className="hover:text-moss transition-colors">
                  Lacak Pesanan (Akun)
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="hover:text-moss transition-colors">
                  Tentang Kami
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Kontak & Catatan
            </h2>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                WhatsApp:{" "}
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-moss underline underline-offset-4 hover:text-moss-dark"
                >
                  {siteConfig.whatsappDisplay}
                </a>
              </li>
              <li>Email: {siteConfig.email}</li>
              <li>Instagram: {siteConfig.instagram}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-ink/10 pt-6 text-xs text-ink-soft">
          <p>© 2024–2027 {siteConfig.name}</p>
        </div>
      </div>
    </footer>
  );
}
