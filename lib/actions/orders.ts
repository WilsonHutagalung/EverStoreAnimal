"use server";
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState } from "@/lib/data/demo-store";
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
    return {
      ok: false,
      error: "Silakan masuk ke akun terlebih dahulu untuk melakukan pemesanan.",
    };
  }
  const buyerId = user.id;

  const snakeIdsRaw =
    String(formData.get("snakeIds") || formData.get("snakeId") || "");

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

  const snakeIds = parsed.data.snakeIdsRaw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (snakeIds.length === 0) {
    return { ok: false, error: "Pilih minimal 1 hewan untuk dipesan." };
  }

  const shippingCost = SHIPPING_COST_MAP[parsed.data.shippingZone];

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const snakesToOrder = snakeIds.map((id) => state.snakes.find((s) => s.id === id));

    if (snakesToOrder.some((s) => !s)) {
      return { ok: false, error: "Salah satu hewan tidak ditemukan di katalog." };
    }

    const unavailable = snakesToOrder.find((s) => s!.status !== "Tersedia");
    if (unavailable) {
      return {
        ok: false,
        error: `Maaf, ${unavailable.morph} sedang ${unavailable.status === "Dikunci" ? "dipesan" : "terjual"} dan tidak dapat dipesan.`,
      };
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
    const newOrderId = crypto.randomUUID();
    const validSnakes = snakesToOrder.filter((s): s is NonNullable<typeof s> => Boolean(s));
    const subtotal = validSnakes.reduce((sum, s) => sum + s.price, 0);

    // 1 Checkout = 1 Pesanan = 1 Pembayaran = 1 Resi (meskipun keranjang > 1 hewan)
    // Stok TIDAK berkurang/dikunci sebelum ada pembayaran
    state.orders.unshift({
      id: newOrderId,
      order_code: `ORD-${dateStamp}-${randomSuffix}`,
      snake_id: validSnakes[0].id,
      snake_ids: validSnakes.map((s) => s.id),
      buyer_id: buyerId,
      amount: subtotal + shippingCost,
      shipping_zone: parsed.data.shippingZone,
      shipping_cost: shippingCost,
      order_status: "menunggu_bayar",
      shipping_name: parsed.data.shippingName.trim(),
      shipping_phone: parsed.data.shippingPhone.trim(),
      shipping_address: parsed.data.shippingAddress.trim(),
      tracking_number: null,
      admin_notes: null,
      expires_at: expires.toISOString(),
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    });

    for (const snake of validSnakes) {
      revalidatePath(`/katalog/${snake.slug}`);
    }

    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/akun");
    revalidatePath("/admin");

    return {
      ok: true,
      orderId: newOrderId,
      message:
        "Pesanan berhasil dibuat (1 resi pengiriman). Stok tetap tersedia sampai bukti pembayaran dikirim.",
    };
  }

  if (!user) {
    return { ok: false, error: "Silakan login terlebih dahulu untuk membuat pesanan." };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

  let firstOrderId: string | undefined;
  for (const snakeId of snakeIds) {
    const { data, error } = await supabase.rpc("lock_snake_and_create_order", {
      p_snake_id: snakeId,
      p_user_id: user.id,
      p_shipping_name: parsed.data.shippingName,
      p_shipping_phone: parsed.data.shippingPhone,
      p_shipping_address: parsed.data.shippingAddress,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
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

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const order = state.orders.find((o) => o.id === parsed.data.orderId);
    if (!order || (order.buyer_id !== user.id && user.role !== "admin")) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }
    if (order.order_status !== "menunggu_bayar") {
      return { ok: false, error: "Status pesanan tidak dapat menerima bukti baru." };
    }

    const existing = state.payments.find((p) => p.order_id === order.id);
    if (existing) {
      existing.proof_path = parsed.data.proofDataUrl;
      existing.proof_url = parsed.data.proofDataUrl;
      existing.bank_sender = parsed.data.bankSender.trim();
      existing.account_name = parsed.data.accountName.trim();
      existing.status = "menunggu";
      existing.review_note = null;
    } else {
      state.payments.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        buyer_id: order.buyer_id,
        proof_path: parsed.data.proofDataUrl,
        proof_url: parsed.data.proofDataUrl,
        bank_sender: parsed.data.bankSender.trim(),
        account_name: parsed.data.accountName.trim(),
        amount: order.amount,
        status: "menunggu",
        created_at: new Date().toISOString(),
      });
    }

    order.order_status = "menunggu_verifikasi";
    order.updated_at = new Date().toISOString();

    // Amankan semua hewan dalam pesanan ini sampai admin memutuskan
    const targetIds = order.snake_ids?.length ? order.snake_ids : [order.snake_id];
    for (const sid of targetIds) {
      const snake = state.snakes.find((s) => s.id === sid);
      if (snake) {
        snake.status = "Dikunci";
        snake.locked_until = null;
        snake.locked_by = order.buyer_id;
        snake.updated_at = new Date().toISOString();
      }
    }

    revalidatePath("/akun");
    revalidatePath("/admin");
    revalidatePath("/katalog");

    return {
      ok: true,
      message: "Bukti transfer diterima. Status pesanan menjadi Menunggu Verifikasi.",
    };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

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

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  revalidatePath("/akun");
  revalidatePath("/admin");
  revalidatePath("/katalog");

  return {
    ok: true,
    message: "Bukti transfer berhasil dikirim. Menunggu verifikasi admin.",
  };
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

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const payment = state.payments.find((p) => p.id === paymentId);
    if (!payment) return { ok: false, error: "Data pembayaran tidak ditemukan." };
    const order = state.orders.find((o) => o.id === payment.order_id);
    if (!order) return { ok: false, error: "Pesanan terkait tidak ditemukan." };
    const targetIds = order.snake_ids?.length ? order.snake_ids : [order.snake_id];

    payment.status = decision;
    payment.review_note = note || (decision === "disetujui" ? "Mutasi masuk terverifikasi." : "Bukti transfer tidak sesuai.");
    payment.reviewed_by = user.id;
    payment.reviewed_at = new Date().toISOString();

    if (decision === "disetujui") {
      order.order_status = "terverifikasi";
      for (const sid of targetIds) {
        const snake = state.snakes.find((s) => s.id === sid);
        if (snake) {
          snake.status = "Terjual";
          snake.locked_until = null;
          snake.updated_at = new Date().toISOString();
        }
      }
    } else {
      order.order_status = "ditolak";
      for (const sid of targetIds) {
        const snake = state.snakes.find((s) => s.id === sid);
        if (snake) {
          snake.status = "Tersedia";
          snake.locked_until = null;
          snake.locked_by = null;
          snake.updated_at = new Date().toISOString();
        }
      }
    }
    order.admin_notes = payment.review_note;
    order.updated_at = new Date().toISOString();

    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/akun");
    revalidatePath("/admin");

    return {
      ok: true,
      message:
        decision === "disetujui"
          ? "Pembayaran disetujui. Status ular berubah menjadi Terjual."
          : "Pembayaran ditolak. Ular kembali ke status Tersedia.",
    };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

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

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };

    order.order_status = orderStatus;
    order.tracking_number = trackingNumber || null;
    order.admin_notes = adminNotes || null;
    order.updated_at = new Date().toISOString();

    const targetIds = order.snake_ids?.length ? order.snake_ids : [order.snake_id];
    for (const sid of targetIds) {
      const snake = state.snakes.find((s) => s.id === sid);
      if (snake) {
        if (orderStatus === "dibatalkan" || orderStatus === "ditolak" || orderStatus === "kedaluwarsa") {
          snake.status = "Tersedia";
          snake.locked_until = null;
          snake.locked_by = null;
        } else if (orderStatus === "terverifikasi" || orderStatus === "dikirim" || orderStatus === "selesai") {
          snake.status = "Terjual";
          snake.locked_until = null;
        }
        snake.updated_at = new Date().toISOString();
      }
    }

    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/akun");
    revalidatePath("/admin");
    return { ok: true, message: "Status pesanan diperbarui." };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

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
