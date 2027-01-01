"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hash, verify } from "argon2";
import { signAccessToken, signRefreshToken, verifyToken } from "@/lib/auth/jwt";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState } from "@/lib/data/demo-store";
import { DEMO_ADMIN_ID, DEMO_BUYER_ID } from "@/lib/data/seed";
import { DEMO_SESSION_COOKIE, AUTH_SESSION_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/data/repository";


export interface AuthActionState {
  error?: string;
  success?: string;
}

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
  next: z.string().optional(),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Nama lengkap minimal 2 karakter."),
  phone: z.string().min(8, "Nomor WhatsApp minimal 8 digit."),
  email: z.string().email("Format email tidak valid."),
  password: z.string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .regex(/[A-Z]/, "Kata sandi harus mengandung huruf besar.")
    .regex(/[0-9]/, "Kata sandi harus mengandung angka."),
});

function sanitizeNextPath(next?: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/akun";
  return next;
}

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

async function setAuthCookies(profile: { id: string; email: string; role: string }) {
  const cookieStore = await cookies();

  const accessToken = await signAccessToken({
    sub: profile.id,
    email: profile.email,
    role: profile.role,
  });

  const refreshToken = await signRefreshToken({
    sub: profile.id,
    email: profile.email,
    role: profile.role,
  });

  // Access token: 15 menit
  cookieStore.set(AUTH_SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

  // Refresh token: 7 hari
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function refreshAccessToken(): Promise<boolean> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) return false;

  const payload = await verifyToken(refreshToken);
  if (!payload || payload.type !== "refresh") return false;

  const accessToken = await signAccessToken({
    sub: payload.sub,
    email: payload.email,
    role: payload.role,
  });

  cookieStore.set(AUTH_SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

  return true;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data masuk belum lengkap." };
  }

  const nextPath = sanitizeNextPath(parsed.data.next);

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const matched = state.profiles.find(
      (p) => p.email.toLowerCase() === parsed.data.email.toLowerCase(),
    );
    const cookieStore = await cookies();

    if (matched) {
      cookieStore.set(DEMO_SESSION_COOKIE, matched.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      redirect(matched.role === "admin" && !parsed.data.next ? "/admin" : nextPath);
    }

    const newId = crypto.randomUUID();
    state.profiles.push({
      id: newId,
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.email.split("@")[0] || "Pembeli Demo",
      phone: "",
      role: "buyer",
      created_at: new Date().toISOString(),
    });
    cookieStore.set(DEMO_SESSION_COOKIE, newId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    redirect(nextPath);
  }

  const client = await getServiceClient();

  // Rate limiting: cek login gagal dalam 15 menit terakhir
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await client
    .from("login_attempts")
    .select("*", { count: "exact", head: true })
    .eq("email", parsed.data.email.toLowerCase())
    .eq("success", false)
    .gte("created_at", fifteenMinsAgo);

  if ((count ?? 0) >= 5) {
    return { error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." };
  }

  const { data: profile, error: queryError } = await client
    .from("profiles")
    .select("id, password_hash, role, email")
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (queryError || !profile || !profile.password_hash) {
    try { await client.from("login_attempts").insert({ email: parsed.data.email.toLowerCase(), success: false }); } catch { /* ignore */ }
    return { error: "Email atau kata sandi tidak sesuai." };
  }

  const passwordMatch = await verify(profile.password_hash, parsed.data.password);
  if (!passwordMatch) {
    try { await client.from("login_attempts").insert({ email: parsed.data.email.toLowerCase(), success: false }); } catch { /* ignore */ }
    return { error: "Email atau kata sandi tidak sesuai." };
  }

  // Catat login berhasil
  try { await client.from("login_attempts").insert({ email: parsed.data.email.toLowerCase(), success: true }); } catch { /* ignore */ }

  // Set JWT cookies
  await setAuthCookies({
    id: profile.id,
    email: profile.email,
    role: profile.role,
  });

  if (!parsed.data.next && profile.role === "admin") {
    redirect("/admin");
  }

  redirect(nextPath);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Periksa kembali data pendaftaran." };
  }

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const existing = state.profiles.find(
      (p) => p.email.toLowerCase() === parsed.data.email.toLowerCase(),
    );
    if (existing) {
      return { error: "Email sudah terdaftar. Silakan masuk." };
    }
    const newId = crypto.randomUUID();
    state.profiles.push({
      id: newId,
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.fullName.trim(),
      phone: parsed.data.phone.trim(),
      role: "buyer",
      created_at: new Date().toISOString(),
    });
    const cookieStore = await cookies();
    cookieStore.set(DEMO_SESSION_COOKIE, newId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    redirect("/akun");
  }

  const client = await getServiceClient();

  const { data: existing } = await client
    .from("profiles")
    .select("id")
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (existing) {
    return { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." };
  }

  const passwordHash = await hash(parsed.data.password);
  const userId = crypto.randomUUID();

  const { error: insertError } = await client
    .from("profiles")
    .insert({
      id: userId,
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.fullName.trim(),
      phone: parsed.data.phone.trim(),
      password_hash: passwordHash,
      role: "buyer",
    });

  if (insertError) {
    return { error: `Gagal membuat akun: ${insertError.message}` };
  }

  // Setelah registrasi berhasil, arahkan ke halaman login dengan pesan sukses
  return {
    success: "Akun berhasil dibuat! Silakan login dengan email dan kata sandi Anda.",
  };
}

export async function demoLoginAction(role: "buyer" | "admin", nextPath?: string) {
  if (isSupabaseConfigured()) {
    redirect("/login");
  }
  const cookieStore = await cookies();
  cookieStore.set(
    DEMO_SESSION_COOKIE,
    role === "admin" ? DEMO_ADMIN_ID : DEMO_BUYER_ID,
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    },
  );
  if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
    redirect(nextPath);
  }
  redirect(role === "admin" ? "/admin" : "/akun");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_SESSION_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  cookieStore.delete(DEMO_SESSION_COOKIE);
  redirect("/");
}
