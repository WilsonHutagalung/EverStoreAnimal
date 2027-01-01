"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState } from "@/lib/data/demo-store";
import { getCurrentUserProfile } from "@/lib/data/repository";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export interface PaymentMethodActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

const schema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Nama bank / metode wajib diisi."),
  account_number: z.string().min(4, "Nomor rekening / nomor tujuan wajib diisi."),
  account_name: z.string().min(2, "Atas nama wajib diisi."),
  is_active: z.boolean().optional(),
});

export async function upsertPaymentMethodAction(
  _prev: PaymentMethodActionResult,
  formData: FormData,
): Promise<PaymentMethodActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const parsed = schema.safeParse({
    id: formData.get("id") ? String(formData.get("id")) : undefined,
    name: formData.get("name"),
    account_number: formData.get("account_number"),
    account_name: formData.get("account_name"),
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak lengkap." };
  }

  if (!isSupabaseConfigured()) {
    const state = getDemoState(true);
    if (parsed.data.id) {
      const target = state.paymentMethods.find((m) => m.id === parsed.data.id);
      if (!target) return { ok: false, error: "Metode pembayaran tidak ditemukan." };
      target.name = parsed.data.name.trim();
      target.account_number = parsed.data.account_number.trim();
      target.account_name = parsed.data.account_name.trim();
      target.is_active = Boolean(parsed.data.is_active);
      revalidatePath("/admin");
      revalidatePath("/akun");
      return { ok: true, message: `${target.name} berhasil diperbarui.` };
    }

    state.paymentMethods.push({
      id: crypto.randomUUID(),
      name: parsed.data.name.trim(),
      account_number: parsed.data.account_number.trim(),
      account_name: parsed.data.account_name.trim(),
      is_active: parsed.data.is_active ?? true,
      created_at: new Date().toISOString(),
    });
    revalidatePath("/admin");
    revalidatePath("/akun");
    return { ok: true, message: `${parsed.data.name.trim()} berhasil ditambahkan.` };
  }

  const client = await getServiceClient();
  if (parsed.data.id) {
    const { error } = await client
      .from("payment_methods")
      .update({
        name: parsed.data.name.trim(),
        account_number: parsed.data.account_number.trim(),
        account_name: parsed.data.account_name.trim(),
        is_active: Boolean(parsed.data.is_active),
      })
      .eq("id", parsed.data.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/admin");
    revalidatePath("/akun");
    return { ok: true, message: `${parsed.data.name.trim()} berhasil diperbarui.` };
  }

  const { error } = await client.from("payment_methods").insert({
    name: parsed.data.name.trim(),
    account_number: parsed.data.account_number.trim(),
    account_name: parsed.data.account_name.trim(),
    is_active: parsed.data.is_active ?? true,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  revalidatePath("/akun");
  return { ok: true, message: `${parsed.data.name.trim()} berhasil ditambahkan.` };
}

export async function togglePaymentMethodAction(
  formData: FormData,
): Promise<PaymentMethodActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }
  const id = String(formData.get("id") ?? "");
  if (!isSupabaseConfigured()) {
    const state = getDemoState(true);
    const target = state.paymentMethods.find((m) => m.id === id);
    if (!target) return { ok: false, error: "Tidak ditemukan." };
    target.is_active = !target.is_active;
    revalidatePath("/admin");
    revalidatePath("/akun");
    return {
      ok: true,
      message: `${target.name} ${target.is_active ? "diaktifkan" : "dinonaktifkan"}.`,
    };
  }
  const client = await getServiceClient();
  const { data: existing, error: fetchErr } = await client
    .from("payment_methods")
    .select("is_active, name")
    .eq("id", id)
    .maybeSingle();
  if (fetchErr || !existing) return { ok: false, error: "Metode pembayaran tidak ditemukan." };

  const newState = !existing.is_active;
  const { error } = await client
    .from("payment_methods")
    .update({ is_active: newState })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  revalidatePath("/akun");
  return {
    ok: true,
    message: `${existing.name} ${newState ? "diaktifkan" : "dinonaktifkan"}.`,
  };
}

export async function deletePaymentMethodAction(
  formData: FormData,
): Promise<PaymentMethodActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }
  const id = String(formData.get("id") ?? "");
  if (!isSupabaseConfigured()) {
    const state = getDemoState(true);
    state.paymentMethods = state.paymentMethods.filter((m) => m.id !== id);
    revalidatePath("/admin");
    revalidatePath("/akun");
    return { ok: true, message: "Metode pembayaran dihapus." };
  }
  const client = await getServiceClient();
  const { error } = await client.from("payment_methods").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  revalidatePath("/akun");
  return { ok: true, message: "Metode pembayaran dihapus." };
}
