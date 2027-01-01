"use client";

import { useActionState, useState } from "react";
import { Upload, CheckCircle2, AlertCircle, Image as ImageIcon } from "lucide-react";
import { submitPaymentProofAction, type ActionResult } from "@/lib/actions/orders";
import { compressImageToDataUrl } from "@/lib/image-compress";

const initialResult: ActionResult = { ok: false };

export function UploadProofForm({ orderId }: { orderId: string }) {
  const [state, formAction, isPending] = useActionState(
    submitPaymentProofAction,
    initialResult,
  );
  const [proofDataUrl, setProofDataUrl] = useState("");
  const [sizeInfo, setSizeInfo] = useState<string | null>(null);
  const [compressError, setCompressError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressError(null);
    try {
      const result = await compressImageToDataUrl(file, 1024, 0.78);
      setProofDataUrl(result.dataUrl);
      setSizeInfo(`${result.sizeKb} KB (terkompres otomatis)`);
    } catch (err) {
      setCompressError(err instanceof Error ? err.message : "Gagal memproses foto.");
    }
  }

  if (state.ok) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-moss/30 bg-moss-soft p-4 text-xs sm:text-sm text-moss-dark">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-moss mt-0.5" />
        <div>
          <p className="font-semibold">Bukti transfer terkirim!</p>
          <p className="text-ink-muted mt-0.5">{state.message}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-xl border border-terracotta/25 bg-cream/80 p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="proofDataUrl" value={proofDataUrl} />

      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-terracotta-dark">
        Unggah Bukti Transfer Lunas
      </p>

      {(state.error || compressError) && (
        <div className="flex items-start gap-2 rounded-lg border border-terracotta/30 bg-terracotta-soft px-3 py-2 text-xs text-terracotta-dark">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{compressError || state.error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-ink">Bank pengirim</span>
          <input
            type="text"
            name="bankSender"
            required
            placeholder="Mis. BCA / Mandiri / BRI"
            className="w-full rounded-lg border border-ink/15 bg-paper px-3 py-2 text-sm text-ink focus:border-moss focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-ink">Nama pemilik rekening</span>
          <input
            type="text"
            name="accountName"
            required
            placeholder="Sesuai mutasi rekening"
            className="w-full rounded-lg border border-ink/15 bg-paper px-3 py-2 text-sm text-ink focus:border-moss focus:outline-none"
          />
        </label>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-moss/35 bg-paper px-4 py-5 text-center hover:bg-moss-soft/40 transition-colors">
        {proofDataUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={proofDataUrl}
              alt="Pratinjau bukti transfer"
              className="max-h-40 rounded-lg border border-ink/15 object-contain"
            />
            <span className="text-xs font-medium text-moss">{sizeInfo} · Klik untuk ganti foto</span>
          </>
        ) : (
          <>
            <ImageIcon className="h-6 w-6 text-moss" />
            <span className="text-xs font-medium text-ink">
              Pilih tangkapan layar / foto struk transfer
            </span>
            <span className="text-[11px] text-ink-soft">
              Otomatis dikompres agar cepat diunggah dari HP
            </span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          required={!proofDataUrl}
        />
      </label>

      <button
        type="submit"
        disabled={isPending || !proofDataUrl}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-2.5 text-sm font-semibold text-cream hover:bg-moss-dark disabled:opacity-50 transition-colors"
      >
        <Upload className="h-4 w-4" />
        {isPending ? "Mengirim bukti..." : "Kirim Bukti Transfer"}
      </button>
    </form>
  );
}
