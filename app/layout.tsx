import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/site-config";
import { CartProvider } from "@/components/cart-provider";
import { AmbientSnake } from "@/components/ambient-snake";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — Katalog Reptil & Satwa Eksotis Ready Stock`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "everstoreanimal",
    "reptil",
    "snake",
    "lizard",
    "tortoise",
    "amfibi",
    "mamalia",
    "bird",
    "fish",
    "ready stock",
    "indonesia",
  ],
};

export const viewport: Viewport = {
  themeColor: "#F7F6F2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink font-sans">
        <CartProvider>
          <AmbientSnake />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
