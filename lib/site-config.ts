/**
 * Konfigurasi terpusat toko.
 * Sesuai PRD Bagian 10 (Perlu diputuskan), nama toko, logo, nomor WhatsApp,
 * rekening bank, area kirim, garansi, dan kebijakan pengembalian dana masih
 * berupa placeholder sementara dan dapat diubah di satu file ini.
 */
export const siteConfig = {
  // Nama toko resmi (PRD Bagian 10)
  name: process.env.NEXT_PUBLIC_SITE_NAME || "EverStoreAnimal",
  tagline: "Katalog Reptil & Satwa Eksotis Ready Stock",
  description:
    "Katalog stok satwa eksotis dan reptil (Snake, Lizard, Tortoise, Amfibi, Mamalia, Bird, Fish) terdata rapi. Hanya hewan yang sudah ada yang dijual—pembayaran penuh, tanpa DP, tanpa PO.",
  editionLabel: "Katalog Edisi 2026",
  location: "Indonesia",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890",
  whatsappDisplay: "+62 812-3456-7890",
  email: "halo@everstoreanimal.com",
  instagram: "@everstoreanimal",
  lockDurationHours: 24,
  bankAccounts: [
    {
      bank: "Bank BRI",
      accountNumber: "0000 01 000000 50 0",
      accountName: "EverStoreAnimal",
    },
  ],
  shippingNote:
    "Area kirim, ekspedisi satwa, biaya karantina, dan garansi tiba hidup (DOA) dikonfirmasi sebelum pengiriman.",
  legalNote:
    "Ball python (Python regius) termasuk dalam daftar CITES Appendix II. Pastikan perizinan, dokumen angkut, dan aturan karantina satwa yang berlaku dipenuhi sebelum pengiriman.",
};

export function buildWhatsAppUrl(message: string): string {
  const digits = siteConfig.whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
