"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/data/repository";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export interface ReviewActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

const reviewSchema = z.object({
  snakeId: z.string().optional(),
  productLabel: z.string().default(""),
  reviewerName: z.string().min(2, "Nama pengulas minimal 2 karakter."),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, "Ulasan minimal 5 karakter."),
  imageDataUrl: z.string().optional(),
});

export async function submitReviewAction(
  _prev: ReviewActionResult,
  formData: FormData,
): Promise<ReviewActionResult> {
  const parsed = reviewSchema.safeParse({
    snakeId: formData.get("snakeId") ? String(formData.get("snakeId")) : undefined,
    productLabel: String(formData.get("productLabel") || ""),
    reviewerName: formData.get("reviewerName"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
    imageDataUrl: formData.get("imageDataUrl")
      ? String(formData.get("imageDataUrl"))
      : undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Periksa kembali ulasan Anda.",
    };
  }

  const supabase = await getServiceClient();
  if (!supabase) return { ok: false, error: "Koneksi database belum tersedia." };

  const { error } = await supabase.from("reviews").insert({
    snake_id: parsed.data.snakeId || null,
    product_label: parsed.data.productLabel.trim() || "EverStoreAnimal",
    reviewer_name: parsed.data.reviewerName.trim(),
    rating: parsed.data.rating,
    comment: parsed.data.comment.trim(),
    image_url: parsed.data.imageDataUrl?.trim() || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/katalog");
  return { ok: true, message: "Terima kasih! Ulasan Anda berhasil ditambahkan." };
}
