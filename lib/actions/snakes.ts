"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState } from "@/lib/data/demo-store";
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
  feeder_info: z.string().default("Tikus rat fuzzy (frozen-thawed) 1× per 7 hari"),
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
    photoDataUrlsJson: formData.get("photoDataUrlsJson")
      ? String(formData.get("photoDataUrlsJson"))
      : undefined,
    photoCaption: formData.get("photoCaption") ? String(formData.get("photoCaption")) : undefined,
    videoUrl: formData.get("videoUrl") ? String(formData.get("videoUrl")) : undefined,
    videoDataUrl: formData.get("videoDataUrl")
      ? String(formData.get("videoDataUrl"))
      : undefined,
    is_featured: formData.get("is_featured") === "on",
    newFeedingDate: formData.get("newFeedingDate")
      ? String(formData.get("newFeedingDate"))
      : undefined,
    newFeedingPrey: formData.get("newFeedingPrey")
      ? String(formData.get("newFeedingPrey"))
      : undefined,
    newFeedingResult: formData.get("newFeedingResult")
      ? (String(formData.get("newFeedingResult")) as FeedingLog["result"])
      : undefined,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data ular belum lengkap." };
  }

  const genetics = parsed.data.geneticsRaw
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);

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
    } catch {
      // Abaikan JSON tidak valid
    }
  }
  if (uploadedDataUrls.length === 0 && parsed.data.photoDataUrl?.trim()) {
    uploadedDataUrls.push(parsed.data.photoDataUrl.trim());
  }

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const now = new Date().toISOString();

    if (parsed.data.id) {
      const target = state.snakes.find((s) => s.id === parsed.data.id);
      if (!target) return { ok: false, error: "Spesimen tidak ditemukan." };

      target.collection_no = parsed.data.collection_no.trim().toUpperCase();
      target.slug = slug;
      target.category = parsed.data.category;
      target.morph = parsed.data.morph.trim();
      target.genetics = genetics;
      target.sex = parsed.data.sex;
      target.weight_grams = parsed.data.weight_grams;
      target.hatch_date = parsed.data.hatch_date;
      target.price = parsed.data.price;
      target.status = parsed.data.status;
      target.feeder_info = parsed.data.feeder_info.trim();
      target.temperament = parsed.data.temperament.trim();
      target.description = parsed.data.description.trim();
      target.is_featured = Boolean(parsed.data.is_featured);
      target.updated_at = now;

      if (uploadedDataUrls.length > 0) {
        const newPhotos = uploadedDataUrls.map((url, idx) => ({
          id: crypto.randomUUID(),
          snake_id: target.id,
          url,
          media_type: "image" as const,
          sort_order: idx,
        }));
        target.photos = [...newPhotos, ...target.photos];
      }

      if (parsed.data.videoDataUrl?.trim()) {
        target.photos.push({
          id: crypto.randomUUID(),
          snake_id: target.id,
          url: parsed.data.videoDataUrl.trim(),
          media_type: "video",
          sort_order: target.photos.length,
        });
      }

      if (parsed.data.videoUrl?.trim()) {
        target.photos.push({
          id: crypto.randomUUID(),
          snake_id: target.id,
          url: parsed.data.videoUrl.trim(),
          media_type: "video",
          sort_order: target.photos.length,
        });
      }

      if (parsed.data.newFeedingDate && parsed.data.newFeedingPrey) {
        target.feeding_logs.unshift({
          date: parsed.data.newFeedingDate,
          prey: parsed.data.newFeedingPrey.trim(),
          result: parsed.data.newFeedingResult ?? "Makan",
        });
      }

      revalidatePath("/");
      revalidatePath("/katalog");
      revalidatePath(`/katalog/${target.slug}`);
      revalidatePath("/admin");

      return { ok: true, message: `Data ${target.collection_no} berhasil diperbarui.` };
    }

    const exists = state.snakes.some(
      (s) => s.collection_no.toLowerCase() === parsed.data.collection_no.trim().toLowerCase(),
    );
    if (exists) {
      return { ok: false, error: "Nomor koleksi sudah dipakai spesimen lain." };
    }

    const id = crypto.randomUUID();
    const initialLogs: FeedingLog[] =
      parsed.data.newFeedingDate && parsed.data.newFeedingPrey
        ? [
            {
              date: parsed.data.newFeedingDate,
              prey: parsed.data.newFeedingPrey.trim(),
              result: parsed.data.newFeedingResult ?? "Makan",
            },
          ]
        : [];

    state.snakes.unshift({
      id,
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
      feeding_logs: initialLogs,
      is_featured: Boolean(parsed.data.is_featured),
      photos: [
        ...(uploadedDataUrls.length > 0
          ? uploadedDataUrls.map((url, idx) => ({
              id: crypto.randomUUID(),
              snake_id: id,
              url,
              media_type: "image" as const,
              sort_order: idx,
            }))
          : [
              {
                id: crypto.randomUUID(),
                snake_id: id,
                url: "/images/bp-banana-pastel.jpg",
                media_type: "image" as const,
                sort_order: 0,
              },
            ]),
        ...(parsed.data.videoDataUrl?.trim()
          ? [
              {
                id: crypto.randomUUID(),
                snake_id: id,
                url: parsed.data.videoDataUrl.trim(),
                media_type: "video" as const,
                sort_order: Math.max(1, uploadedDataUrls.length),
              },
            ]
          : []),
        ...(parsed.data.videoUrl?.trim()
          ? [
              {
                id: crypto.randomUUID(),
                snake_id: id,
                url: parsed.data.videoUrl.trim(),
                media_type: "video" as const,
                sort_order: Math.max(2, uploadedDataUrls.length + 1),
              },
            ]
          : []),
      ],
      created_at: now,
      updated_at: now,
    });

    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/admin");
    return { ok: true, message: `Spesimen ${parsed.data.collection_no.toUpperCase()} ditambahkan ke katalog.` };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

  const payload = {
    collection_no: parsed.data.collection_no.trim().toUpperCase(),
    slug,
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

    // Hapus semua foto/video lama yang berupa URL eksternal (bukan storage)
    await supabase
      .from("snake_photos")
      .delete()
      .eq("snake_id", snakeId)
      .like("url", "http%");
  } else {
    const { data, error } = await supabase.from("snakes").insert(payload).select("id").single();
    if (error || !data) return { ok: false, error: error?.message ?? "Gagal menambah ular." };
    snakeId = String(data.id);
  }

  // Insert video URL baru jika ada
  console.log("videoUrl:", parsed.data.videoUrl);
  if (parsed.data.videoUrl?.trim()) {
    const { data: existingPhotos } = await supabase
      .from("snake_photos")
      .select("sort_order")
      .eq("snake_id", snakeId)
      .order("sort_order", { ascending: false })
      .limit(1);
    const nextOrder = existingPhotos?.[0]?.sort_order != null
      ? existingPhotos[0].sort_order + 1
      : 0;
    await supabase.from("snake_photos").insert({
      snake_id: snakeId,
      url: parsed.data.videoUrl.trim(),
      caption: "Video",
      sort_order: nextOrder,
    });
  }

  // Upload file video langsung jika ada
  if (parsed.data.videoDataUrl?.trim()) {
    const match = parsed.data.videoDataUrl.match(/^data:(video\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const ext = mimeType.includes("webm") ? "webm" : mimeType.includes("quicktime") ? "mov" : "mp4";
      const filePath = `${snakeId}/video-${Date.now()}.${ext}`;
      const buffer = Buffer.from(match[2], "base64");
      const { error: uploadErr } = await supabase.storage
        .from("snake-photos")
        .upload(filePath, buffer, { contentType: mimeType, upsert: true });
      if (!uploadErr) {
        const { data: pub } = supabase.storage.from("snake-photos").getPublicUrl(filePath);
        const { data: existingPhotos } = await supabase
          .from("snake_photos")
          .select("sort_order")
          .eq("snake_id", snakeId)
          .order("sort_order", { ascending: false })
          .limit(1);
        const nextOrder = existingPhotos?.[0]?.sort_order != null
          ? existingPhotos[0].sort_order + 1
          : 0;
        await supabase.from("snake_photos").insert({
          snake_id: snakeId,
          url: pub.publicUrl,
          caption: "Video",
          sort_order: nextOrder,
        });
      }
    }
  }

  if (parsed.data.photoDataUrl?.startsWith("data:image/")) {
    const match = parsed.data.photoDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
      const filePath = `${snakeId}/${Date.now()}.${ext}`;
      const buffer = Buffer.from(match[2], "base64");
      const { error: uploadErr } = await supabase.storage
        .from("snake-photos")
        .upload(filePath, buffer, { contentType: mimeType, upsert: true });
      if (!uploadErr) {
        const { data: pub } = supabase.storage.from("snake-photos").getPublicUrl(filePath);
        await supabase.from("snake_photos").insert({
          snake_id: snakeId,
          url: pub.publicUrl,
          caption: parsed.data.photoCaption?.trim() || "Foto spesimen",
          sort_order: 0,
        });
      }
    }
  }

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/admin");
  return { ok: true, message: "Data spesimen berhasil disimpan ke Supabase." };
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

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const snake = state.snakes.find((s) => s.id === snakeId);
    if (!snake) return { ok: false, error: "Spesimen tidak ditemukan." };
    snake.status = status;
    if (status === "Tersedia") {
      snake.locked_until = null;
      snake.locked_by = null;
    }
    snake.updated_at = new Date().toISOString();
    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath(`/katalog/${snake.slug}`);
    revalidatePath("/admin");
    return { ok: true, message: `Status ${snake.collection_no} diubah ke ${status}.` };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

  const { error } = await supabase
    .from("snakes")
    .update({
      status,
      ...(status === "Tersedia" ? { locked_until: null, locked_by: null } : {}),
    })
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

  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    state.snakes = state.snakes.filter((s) => s.id !== snakeId);
    revalidatePath("/");
    revalidatePath("/katalog");
    revalidatePath("/admin");
    return { ok: true, message: "Spesimen dihapus dari katalog demo." };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi Supabase belum tersedia." };

  const { error } = await supabase.from("snakes").delete().eq("id", snakeId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/admin");
  return { ok: true, message: "Spesimen dihapus." };
}
