"use client";

/**
 * Kompresi foto langsung di browser (mobile-first, PRD Bagian 9).
 * Mengubah foto kamera HP berukuran 3–8 MB menjadi JPEG ringan (~150–300 KB)
 * sebelum dikirim ke Server Action / Supabase Storage.
 */
export async function compressImageToDataUrl(
  file: File,
  maxWidth = 1280,
  quality = 0.8,
): Promise<{ dataUrl: string; sizeKb: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("File bukan gambar yang valid."));
    el.src = dataUrl;
  });

  const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.round(img.width * ratio);
  const height = Math.round(img.height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas browser tidak tersedia untuk kompresi foto.");
  }

  ctx.fillStyle = "#F4EFE3";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressed = canvas.toDataURL("image/jpeg", quality);
  const sizeKb = Math.round(((compressed.length - 22) * 3) / 4 / 1024);
  return { dataUrl: compressed, sizeKb };
}
