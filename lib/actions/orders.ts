"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/data/repository";
import type { OrderStatus, ShippingZone } from "@/lib/types";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  orderId?: string;
}

const SHIPPING_COST_MAP: Record<ShippingZone, number> = {
  jawa: 0,
  luar_jawa_1kg: 160000,
  luar_jawa_2kg: 200000,
};

const lockSchema = z.object({
  snakeIdsRaw: z.string().min(1, "Keranjang kosong."),
  shippingName: z.string().min(2, "Nama penerima wajib diisi."),
  shippingPhone: z.string().min(8, "Nomor WhatsApp penerima wajib diisi."),
  shippingAddress: z.string().min(10, "Alamat pengiriman lengkap wajib diisi."),
  shippingZone: z.enum(["jawa", "luar_jawa_1kg", "luar_jawa_2kg"]).default("jawa"),
});

export async function lockSnakeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUserProfile();
  if (!user) {
    return { ok: false, error: "Silakan masuk ke akun terlebih dahulu untuk melakukan pemesanan." };
  }

  const snakeIdsRaw = String(formData.get("snakeIds") || formData.get("snakeId") || "");
  const parsed = lockSchema.safeParse({
    snakeIdsRaw,
    shippingName: formData.get("shippingName"),
    shippingPhone: formData.get("shippingPhone"),
    shippingAddress: formData.get("shippingAddress"),
    shippingZone: formData.get("shippingZone") || "jawa",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data pengiriman belum lengkap." };
  }

  const snakeIds = parsed.data.snakeIdsRaw.split(",").map((id) => id.trim()).filter(Boolean);
  if (snakeIds.length === 0) {
    return { ok: false, error: "Pilih minimal 1 hewan untuk dipesan." };
  }

  const supabase = await getServiceClient();
  let firstOrderId: string | undefined;

  for (const snakeId of snakeIds) {
    const { data, error } = await supabase.rpc("lock_snake_and_create_order", {
      p_snake_id: snakeId,
      p_user_id: user.id,
      p_shipping_name: parsed.data.shippingName,
      p_shipping_phone: parsed.data.shippingPhone,
      p_shipping_address: parsed.data.shippingAddress,
    });

    if (error) return { ok: false, error: error.message };
    if (!firstOrderId && data?.id) firstOrderId = String(data.id);
  }

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/akun");
  revalidatePath("/admin");

  return {
    ok: true,
    orderId: firstOrderId,
    message: "Pesanan berhasil dibuat. Silakan lanjutkan pembayaran.",
  };
}

const proofSchema = z.object({
  orderId: z.string().min(1),
  bankSender: z.string().min(2, "Nama bank pengirim wajib diisi."),
  accountName: z.string().min(2, "Nama pemilik rekening pengirim wajib diisi."),
  proofDataUrl: z.string().min(10, "Harap unggah gambar bukti transfer."),
});

export async function submitPaymentProofAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUserProfile();
  if (!user) return { ok: false, error: "Silakan login terlebih dahulu." };

  const parsed = proofSchema.safeParse({
    orderId: formData.get("orderId"),
    bankSender: formData.get("bankSender"),
    accountName: formData.get("accountName"),
    proofDataUrl: formData.get("proofDataUrl"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data bukti bayar belum valid." };
  }

  const supabase = await getServiceClient();

  const match = parsed.data.proofDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    return { ok: false, error: "Format file bukti transfer harus berupa gambar." };
  }

  const mimeType = match[1];
  const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
  const buffer = Buffer.from(match[2], "base64");
  const filePath = `${user.id}/${parsed.data.orderId}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("payment-proofs")
    .upload(filePath, buffer, { contentType: mimeType, upsert: true });

  if (uploadError) {
    return { ok: false, error: `Gagal mengunggah bukti: ${uploadError.message}` };
  }

  const { error: rpcError } = await supabase.rpc("submit_payment_proof", {
    p_order_id: parsed.data.orderId,
    p_user_id: user.id,
    p_proof_path: filePath,
    p_bank_sender: parsed.data.bankSender,
    p_account_name: parsed.data.accountName,
  });

  if (rpcError) return { ok: false, error: rpcError.message };

  revalidatePath("/akun");
  revalidatePath("/admin");
  revalidatePath("/katalog");

  return { ok: true, message: "Bukti transfer berhasil dikirim. Menunggu verifikasi admin." };
}

export async function reviewPaymentAction(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const paymentId = String(formData.get("paymentId") ?? "");
  const decision = String(formData.get("decision") ?? "") as "disetujui" | "ditolak";
  const note = String(formData.get("note") ?? "").trim();

  if (!paymentId || (decision !== "disetujui" && decision !== "ditolak")) {
    return { ok: false, error: "Keputusan verifikasi tidak valid." };
  }

  const supabase = await getServiceClient();
  const { error } = await supabase.rpc("review_payment", {
    p_payment_id: paymentId,
    p_admin_id: user.id,
    p_decision: decision,
    p_note: note || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/akun");
  revalidatePath("/admin");

  return { ok: true, message: "Verifikasi pembayaran berhasil disimpan." };
}

export async function updateOrderShippingAction(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const orderId = String(formData.get("orderId") ?? "");
  const orderStatus = String(formData.get("orderStatus") ?? "") as OrderStatus;
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const adminNotes = String(formData.get("adminNotes") ?? "").trim();

  if (!orderId) return { ok: false, error: "ID pesanan tidak valid." };

  const supabase = await getServiceClient();
  const { error } = await supabase
    .from("orders")
    .update({
      order_status: orderStatus,
      tracking_number: trackingNumber || null,
      admin_notes: adminNotes || null,
    })
    .eq("id", orderId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/akun");
  revalidatePath("/admin");
  return { ok: true, message: "Status pesanan diperbarui." };
}
