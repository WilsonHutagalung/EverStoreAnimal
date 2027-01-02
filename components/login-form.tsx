"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import {
  loginAction,
  registerAction,
  type AuthActionState,
} from "@/lib/actions/auth";

const emptyState: AuthActionState = {};

function PasswordInput({
  name,
  placeholder,
  autoComplete,
  minLength,
}: {
  name: string;
  placeholder: string;
  autoComplete: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        name={name}
        required
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 pr-11 text-sm text-ink focus:border-moss focus:outline-none"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-moss transition-colors"
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function LoginForm({
  nextPath,
}: {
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
              tab === "login" ? "bg-moss text-cream" : "text-ink-muted hover:text-ink"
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
              tab === "register" ? "bg-moss text-cream" : "text-ink-muted hover:text-ink"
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
              <PasswordInput
                name="password"
                placeholder="Minimal 6 karakter"
                autoComplete="current-password"
                minLength={6}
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
              <PasswordInput
                name="password"
                placeholder="Min. 8 karakter, huruf besar & angka"
                autoComplete="new-password"
                minLength={8}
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
    </div>
  );
}
