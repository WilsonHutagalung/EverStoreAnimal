"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hash, verify } from "argon2";
import { signAccessToken, signRefreshToken, verifyToken } from "@/lib/auth/jwt";
import { AUTH_SESSION_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/data/repository";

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

  cookieStore.set(AUTH_SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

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
  const client = await getServiceClient();

  // Rate limiting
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

  try { await client.from("login_attempts").insert({ email: parsed.data.email.toLowerCase(), success: true }); } catch { /* ignore */ }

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

  return {
    success: "Akun berhasil dibuat! Silakan login dengan email dan kata sandi Anda.",
  };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_SESSION_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  redirect("/");
}
