"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/data/repository";
import { slugify } from "@/lib/format";
import { SPECIES_CATEGORIES, type FeedingLog, type SnakeStatus } from "@/lib/types";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export interface SnakeActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

const snakeSchema = z.object({
  id: z.string().optional(),
  collection_no: z.string().min(2, "Nomor koleksi wajib diisi."),
  category: z.enum(SPECIES_CATEGORIES).default("Snake"),
  morph: z.string().min(2, "Nama hewan/morph wajib diisi."),
  geneticsRaw: z.string().optional().default(""),
  sex: z.enum(["Jantan", "Betina"]).optional().default("Jantan"),
  weight_grams: z.coerce.number().int().positive("Berat harus lebih dari 0 gram."),
  hatch_date: z.string().min(4, "Tanggal menetas wajib diisi."),
  price: z.coerce.number().int().positive("Harga harus lebih dari Rp 0."),
  status: z.enum(["Tersedia", "Dikunci", "Terjual"]).default("Tersedia"),
  feeder_info: z.string().default(""),
  temperament: z.string().default("Tenang"),
  description: z.string().default(""),
  photoDataUrl: z.string().optional(),
  photoDataUrlsJson: z.string().optional(),
  photoCaption: z.string().optional(),
  videoUrl: z.string().optional(),
  videoDataUrl: z.string().optional(),
  is_featured: z.boolean().optional(),
  newFeedingDate: z.string().optional(),
  newFeedingPrey: z.string().optional(),
  newFeedingResult: z.enum(["Makan", "Menolak", "Ganti Kulit"]).optional(),
});

export async function upsertSnakeAction(
  _prev: SnakeActionResult,
  formData: FormData,
): Promise<SnakeActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const parsed = snakeSchema.safeParse({
    id: formData.get("id") ? String(formData.get("id")) : undefined,
    collection_no: formData.get("collection_no"),
    category: formData.get("category") || "Snake",
    morph: formData.get("morph"),
    geneticsRaw: String(formData.get("geneticsRaw") || ""),
    sex: (formData.get("sex") as "Jantan" | "Betina") || "Jantan",
    weight_grams: formData.get("weight_grams"),
    hatch_date: formData.get("hatch_date"),
    price: formData.get("price"),
    status: formData.get("status") || "Tersedia",
    feeder_info: String(formData.get("feeder_info") || ""),
    temperament: String(formData.get("temperament") || "Tenang"),
    description: String(formData.get("description") || ""),
    photoDataUrl: formData.get("photoDataUrl") ? String(formData.get("photoDataUrl")) : undefined,
    photoDataUrlsJson: formData.get("photoDataUrlsJson") ? String(formData.get("photoDataUrlsJson")) : undefined,
    photoCaption: formData.get("photoCaption") ? String(formData.get("photoCaption")) : undefined,
    videoUrl: formData.get("videoUrl") ? String(formData.get("videoUrl")) : undefined,
    videoDataUrl: formData.get("videoDataUrl") ? String(formData.get("videoDataUrl")) : undefined,
    is_featured: formData.get("is_featured") === "on",
    newFeedingDate: formData.get("newFeedingDate") ? String(formData.get("newFeedingDate")) : undefined,
    newFeedingPrey: formData.get("newFeedingPrey") ? String(formData.get("newFeedingPrey")) : undefined,
    newFeedingResult: formData.get("newFeedingResult") ? (String(formData.get("newFeedingResult")) as FeedingLog["result"]) : undefined,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data belum lengkap." };
  }

  const genetics = parsed.data.geneticsRaw.split(",").map((g) => g.trim()).filter(Boolean);
  const slug = `${slugify(parsed.data.collection_no)}-${slugify(parsed.data.morph)}`;

  const uploadedDataUrls: string[] = [];
  if (parsed.data.photoDataUrlsJson) {
    try {
      const arr = JSON.parse(parsed.data.photoDataUrlsJson);
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (typeof item === "string" && item.trim()) uploadedDataUrls.push(item.trim());
        }
      }
    } catch { /* ignore */ }
  }
  if (uploadedDataUrls.length === 0 && parsed.data.photoDataUrl?.trim()) {
    uploadedDataUrls.push(parsed.data.photoDataUrl.trim());
  }

  const supabase = await getServiceClient();

  const payload = {
    collection_no: parsed.data.collection_no.trim().toUpperCase(),
    slug,
    category: parsed.data.category,
    morph: parsed.data.morph.trim(),
    genetics,
    sex: parsed.data.sex,
    weight_grams: parsed.data.weight_grams,
    hatch_date: parsed.data.hatch_date,
    price: parsed.data.price,
    status: parsed.data.status,
    feeder_info: parsed.data.feeder_info.trim(),
    temperament: parsed.data.temperament.trim(),
    description: parsed.data.description.trim(),
    is_featured: Boolean(parsed.data.is_featured),
  };

  let snakeId = parsed.data.id;
  if (snakeId) {
    const { error } = await supabase.from("snakes").update(payload).eq("id", snakeId);
    if (error) return { ok: false, error: error.message };

    // Hapus URL eksternal lama saat edit
    await supabase.from("snake_photos").delete().eq("snake_id", snakeId).like("url", "http%");
  } else {
    const { data, error } = await supabase.from("snakes").insert(payload).select("id").single();
    if (error || !data) return { ok: false, error: error?.message ?? "Gagal menambah hewan." };
    snakeId = String(data.id);
  }

  // Upload foto
  for (let i = 0; i < uploadedDataUrls.length; i++) {
    const dataUrl = uploadedDataUrls[i];
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
      const filePath = `${snakeId}/${Date.now()}-${i}.${ext}`;
      const buffer = Buffer.from(match[2], "base64");
      const { error: uploadErr } = await supabase.storage
        .from("snake-photos")
        .upload(filePath, buffer, { contentType: mimeType, upsert: true });
      if (!uploadErr) {
        const { data: pub } = supabase.storage.from("snake-photos").getPublicUrl(filePath);
        await supabase.from("snake_photos").insert({
          snake_id: snakeId,
          url: pub.publicUrl,
          caption: parsed.data.photoCaption?.trim() || "",
          sort_order: i,
        });
      }
    }
  }

  // Insert video URL
  if (parsed.data.videoUrl?.trim()) {
    const { data: existingPhotos } = await supabase
      .from("snake_photos").select("sort_order").eq("snake_id", snakeId)
      .order("sort_order", { ascending: false }).limit(1);
    const nextOrder = existingPhotos?.[0]?.sort_order != null ? existingPhotos[0].sort_order + 1 : 0;
    await supabase.from("snake_photos").insert({
      snake_id: snakeId,
      url: parsed.data.videoUrl.trim(),
      caption: "Video",
      sort_order: nextOrder,
    });
  }

  // Upload file video
  if (parsed.data.videoDataUrl?.trim()) {
    const match = parsed.data.videoDataUrl.match(/^data:(video\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const ext = mimeType.includes("webm") ? "webm" : mimeType.includes("quicktime") ? "mov" : "mp4";
      const filePath = `${snakeId}/video-${Date.now()}.${ext}`;
      const buffer = Buffer.from(match[2], "base64");
      const { error: uploadErr } = await supabase.storage
        .from("snake-photos").upload(filePath, buffer, { contentType: mimeType, upsert: true });
      if (!uploadErr) {
        const { data: pub } = supabase.storage.from("snake-photos").getPublicUrl(filePath);
        const { data: existingPhotos } = await supabase
          .from("snake_photos").select("sort_order").eq("snake_id", snakeId)
          .order("sort_order", { ascending: false }).limit(1);
        const nextOrder = existingPhotos?.[0]?.sort_order != null ? existingPhotos[0].sort_order + 1 : 0;
        await supabase.from("snake_photos").insert({
          snake_id: snakeId, url: pub.publicUrl, caption: "Video", sort_order: nextOrder,
        });
      }
    }
  }

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/admin");
  return { ok: true, message: "Data spesimen berhasil disimpan." };
}

export async function updateSnakeStatusAction(formData: FormData): Promise<SnakeActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const snakeId = String(formData.get("snakeId") ?? "");
  const status = String(formData.get("status") ?? "") as SnakeStatus;
  if (!snakeId || !["Tersedia", "Dikunci", "Terjual"].includes(status)) {
    return { ok: false, error: "Status tidak valid." };
  }

  const supabase = await getServiceClient();
  const { error } = await supabase
    .from("snakes")
    .update({ status, ...(status === "Tersedia" ? { locked_until: null, locked_by: null } : {}) })
    .eq("id", snakeId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/admin");
  return { ok: true, message: "Status spesimen diperbarui." };
}

export async function deleteSnakeAction(formData: FormData): Promise<SnakeActionResult> {
  const user = await getCurrentUserProfile();
  if (!user || user.role !== "admin") {
    return { ok: false, error: "Akses ditolak. Khusus admin." };
  }

  const snakeId = String(formData.get("snakeId") ?? "");
  if (!snakeId) return { ok: false, error: "ID spesimen kosong." };

  const supabase = await getServiceClient();
  const { error } = await supabase.from("snakes").delete().eq("id", snakeId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/admin");
  return { ok: true, message: "Spesimen dihapus." };
}
