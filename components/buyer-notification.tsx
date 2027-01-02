"use client";

import { useEffect, useState } from "react";

interface BuyerNotificationProps {
  orderId: string;
}

export function BuyerNotification({ orderId }: BuyerNotificationProps) {
  const [mounted, setMounted] = useState(false);
  const [lastStatus, setLastStatus] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!mounted || !("Notification" in window)) return;

    const checkOrderStatus = async () => {
      try {
        const res = await fetch(`/api/buyer/orders/${orderId}`);
        if (!res.ok) return;
        const data = await res.json() as { status: string };
        if (lastStatus && lastStatus !== data.status) {
          sendNotification(data.status);
        }
        setLastStatus(data.status);
      } catch {
        // ignore
      }
    };

    checkOrderStatus();
    const interval = setInterval(checkOrderStatus, 30000);
    return () => clearInterval(interval);
  }, [mounted, orderId, lastStatus]);

  function sendNotification(status: string) {
    if (Notification.permission !== "granted") return;

    const messages: Record<string, { title: string; body: string }> = {
      menunggu_verifikasi: {
        title: "💳 Pesanan Diterima",
        body: "Pesanan Anda telah diterima. Menunggu verifikasi pembayaran dari admin.",
      },
      diverifikasi: {
        title: "✅ Pembayaran Terverifikasi",
        body: "Pembayaran Anda telah dikonfirmasi. Pesanan sedang diproses.",
      },
      diproses: {
        title: "📦 Sedang Diproses",
        body: "Pesanan Anda sedang dikemas dan siap untuk dikirim.",
      },
      dikirim: {
        title: "🚚 Sedang Dikirim",
        body: "Pesanan Anda sudah dikirim. Segera sampai di tangan Anda.",
      },
      selesai: {
        title: "🎉 Pesanan Selesai",
        body: "Pesanan Anda telah diterima. Terima kasih telah berbelanja!",
      },
      ditolak: {
        title: "❌ Pesanan Ditolak",
        body: "Pembayaran ditolak. Silakan hubungi admin untuk info lebih lanjut.",
      },
    };

    const msg = messages[status] ?? {
      title: "Update Pesanan",
      body: `Status pesanan berubah menjadi: ${status}`,
    };

    new Notification(msg.title, {
      body: msg.body,
      icon: "/images/logo.png",
    });
  }

  return null;
}
