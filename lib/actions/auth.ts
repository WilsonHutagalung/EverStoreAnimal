"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hash, verify } from "argon2";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState } from "@/lib/data/demo-store";
import { DEMO_ADMIN_ID, DEMO_BUYER_ID } from "@/lib/data/seed";
import { DEMO_SESSION_COOKIE, AUTH_SESSION_COOKIE } from "@/lib/data/repository";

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
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

function sanitizeNextPath(next?: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/akun";
  return next;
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

  // Gunakan service role key untuk bypass RLS
  const { createClient } = await import("@supabase/supabase-js");
  const adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: profile, error: queryError } = await adminClient
    .from("profiles")
    .select("id, password_hash, role, email")
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (queryError || !profile || !profile.password_hash) {
    return { error: "Email atau kata sandi tidak sesuai." };
  }

  const passwordMatch = await verify(profile.password_hash, parsed.data.password);
  if (!passwordMatch) {
    return { error: "Email atau kata sandi tidak sesuai." };
  }

  // Simpan user ID di cookie sebagai session
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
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

  // Gunakan service role key untuk bypass RLS
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  // Cek email sudah ada atau belum
  const { data: existing } = await client
    .from("profiles")
    .select("id")
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (existing) {
    return { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." };
  }

  // Hash password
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

  // Auto-login setelah registrasi
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect("/akun");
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
  cookieStore.delete(DEMO_SESSION_COOKIE);
  redirect("/");
}
