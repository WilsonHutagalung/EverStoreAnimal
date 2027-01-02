"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, User, ShieldCheck, LogOut, ShoppingCart } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { useCart } from "./cart-provider";
import type { Profile } from "@/lib/types";
import { logoutAction } from "@/lib/actions/auth";
import { AdminNotificationBell } from "./admin-notification";

interface SiteHeaderClientProps {
  user: Profile | null;
}

const navLinks = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog" },
  { href: "/panduan", label: "FAQ" },
  { href: "/tentang", label: "Tentang" },
];

export function SiteHeaderClient({ user }: SiteHeaderClientProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { items } = useCart();

  return (
    <header className="sticky top-0 z-40 bg-cream/92 backdrop-blur-md border-b border-ink/12">
      <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-10">
        <Link
          href="/"
          className="focus-visible:outline-moss rounded-lg shrink-0"
          onClick={() => setOpen(false)}
        >
          <BrandMark />
        </Link>

        {/* Navigasi desktop — tepat di tengah */}
        <nav
          className="hidden md:flex items-center gap-1 md:absolute md:left-1/2 md:-translate-x-1/2"
          aria-label="Navigasi utama"
        >
          {navLinks.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-moss text-cream"
                    : "text-ink-muted hover:text-ink hover:bg-paper-dark/60"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Aksi akun & keranjang desktop */}
        <div className="hidden md:flex items-center gap-2.5">
          {user && (
            <Link
              href="/keranjang"
              className="relative inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-paper px-3.5 py-2 text-xs font-medium text-ink hover:border-moss/40 transition-colors"
              aria-label={`Keranjang (${items.length} item)`}
            >
              <ShoppingCart className="h-3.5 w-3.5 text-moss" aria-hidden="true" />
              <span>Keranjang</span>
              {items.length > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-cream">
                  {items.length}
                </span>
              )}
            </Link>
          )}
          {user ? (
            <>
              {user.role === "admin" && (
                <>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-full border border-moss/30 bg-moss-soft px-3.5 py-2 text-xs font-semibold text-moss hover:bg-moss hover:text-cream transition-colors"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Admin
                  </Link>
                  <AdminNotificationBell />
                </>
              )}
              <Link
                href="/akun"
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-paper px-3.5 py-2 text-xs font-medium text-ink hover:border-moss/40 transition-colors"
              >
                <User className="h-3.5 w-3.5 text-moss" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{user.full_name}</span>
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-full border border-ink/12 p-2 text-ink-muted hover:text-terracotta hover:border-terracotta/35 transition-colors"
                  title="Keluar"
                  aria-label="Keluar"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-moss px-4 py-2 text-sm font-medium text-cream hover:bg-moss-dark transition-colors"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              Login
            </Link>
          )}
        </div>

        {/* Tombol keranjang & menu mobile */}
        <div className="flex md:hidden items-center gap-2">
          {user && (
            <Link
              href="/keranjang"
              className="relative inline-flex items-center justify-center rounded-xl border border-ink/15 bg-paper p-2 text-ink"
              aria-label={`Keranjang (${items.length} item)`}
            >
              <ShoppingCart className="h-5 w-5 text-moss" />
              {items.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-cream">
                  {items.length}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-ink/15 bg-paper p-2 text-ink"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu drawer mobile */}
      {open && (
        <div className="md:hidden border-t border-ink/10 bg-paper px-4 py-4 space-y-3 shadow-sm">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
            {navLinks.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
                    active ? "bg-moss text-cream" : "text-ink hover:bg-paper-dark/60"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="my-1 border-t border-ink/10" />
            {user ? (
              <>
                <Link
                  href="/akun"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-ink hover:bg-paper-dark/60"
                >
                  <User className="h-4 w-4 text-moss" />
                  Akun & Pesanan ({user.full_name})
                </Link>
                {user.role === "admin" && (
                  <>
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-moss bg-moss-soft"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Dashboard Admin
                    </Link>
                    <div className="px-4 py-1">
                      <AdminNotificationBell />
                    </div>
                  </>
                )}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-terracotta hover:bg-terracotta-soft"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </button>
                </form>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-moss px-4 py-2.5 text-sm font-medium text-cream"
              >
                <User className="h-4 w-4" />
                Login / Daftar
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
