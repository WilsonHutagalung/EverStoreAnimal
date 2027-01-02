"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, ShieldCheck, User } from "lucide-react";
import {
  demoLoginAction,
  loginAction,
  registerAction,
  type AuthActionState,
} from "@/lib/actions/auth";

const emptyState: AuthActionState = {};

export function LoginForm({
  demoMode,
  nextPath,
}: {
  demoMode: boolean;
  nextPath?: string;
}) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [loginState, loginFormAction, loginPending] = useActionState(loginAction, emptyState);
  const [registerState, registerFormAction, registerPending] = useActionState(
    registerAction,
    emptyState,
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-ink/15 bg-paper p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Toggle Masuk / Daftar */}
        <div
          className="grid grid-cols-2 rounded-xl bg-cream p-1 border border-ink/12"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "login"}
            onClick={() => setTab("login")}
            className={`rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "login"
                ? "bg-moss text-cream"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "register"}
            onClick={() => setTab("register")}
            className={`rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "register"
                ? "bg-moss text-cream"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {tab === "login" ? (
          <form action={loginFormAction} className="space-y-4">
            {nextPath && <input type="hidden" name="next" value={nextPath} />}

            {loginState.error && (
              <div className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-3 text-xs text-terracotta-dark">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{loginState.error}</span>
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Email
              </span>
              <input
                type="email"
                name="email"
                required
                placeholder="nama@email.com"
                autoComplete="email"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Kata Sandi
              </span>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                autoComplete="current-password"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={loginPending}
              className="w-full rounded-xl bg-moss py-3 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {loginPending && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
              )}
              {loginPending ? "Memproses..." : "Login"}
            </button>
          </form>
        ) : (
          <form action={registerFormAction} className="space-y-4">
            {registerState.error && (
              <div className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-3 text-xs text-terracotta-dark">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{registerState.error}</span>
              </div>
            )}
            {registerState.success && (
              <div className="flex items-start gap-2 rounded-xl border border-moss/30 bg-moss-soft px-3.5 py-3 text-xs text-moss-dark">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{registerState.success}</span>
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Nama Lengkap
              </span>
              <input
                type="text"
                name="fullName"
                required
                placeholder="Sesuai penerima paket"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Nomor WhatsApp
              </span>
              <input
                type="tel"
                name="phone"
                required
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Email
              </span>
              <input
                type="email"
                name="email"
                required
                placeholder="nama@email.com"
                autoComplete="email"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">
                Kata Sandi
              </span>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                placeholder="Min. 8 karakter, huruf besar & angka"
                autoComplete="new-password"
                className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm text-ink focus:border-moss focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={registerPending}
              className="w-full rounded-xl bg-moss py-3 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {registerPending && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
              )}
              {registerPending ? "Mendaftarkan..." : "Buat Akun Pembeli"}
            </button>
          </form>
        )}
      </div>

      {/* Tombol akses cepat */}
      {demoMode && (
        <div className="rounded-2xl border border-ink/14 bg-paper p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-moss">
            Akses Cepat Akun
          </p>
          <p className="text-xs leading-relaxed text-ink-muted">
            Login langsung untuk mencoba alur pemesanan pembeli atau pengelolaan stok admin:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <form action={demoLoginAction.bind(null, "buyer", nextPath)}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink/15 bg-cream px-4 py-2.5 text-xs font-semibold text-ink hover:border-moss hover:text-moss transition-colors"
              >
                <User className="h-4 w-4 text-moss" />
                Login sebagai Pembeli
              </button>
            </form>
            <form action={demoLoginAction.bind(null, "admin", undefined)}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-cream hover:bg-terracotta-dark transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                Login sebagai Admin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
