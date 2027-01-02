"use client";

import { useEffect, useState, useCallback } from "react";
import { Bell } from "lucide-react";
import Link from "next/link";

interface AdminNotificationProps {
  initialCount?: number;
}

export function AdminNotificationBell({ initialCount = 0 }: AdminNotificationProps) {
  const [count, setCount] = useState(initialCount);
  const [animate, setAnimate] = useState(false);

  const requestPushPermission = useCallback(async () => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      await Notification.requestPermission();
    }
  }, []);

  const sendPushNotification = useCallback((title: string, body: string) => {
    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/images/logo.png",
        badge: "/images/logo.png",
      });
    }
  }, []);

  useEffect(() => {
    // Minta izin push notification saat komponen mount
    requestPushPermission();
  }, [requestPushPermission]);

  useEffect(() => {
    // Polling setiap 30 detik untuk cek pesanan baru
    const checkNewOrders = async () => {
      try {
        const res = await fetch("/api/admin/notifications");
        if (!res.ok) return;
        const data = await res.json() as { count: number; hasNew: boolean };

        if (data.count > count) {
          const diff = data.count - count;
          setAnimate(true);
          setTimeout(() => setAnimate(false), 1000);

          // Kirim push notification browser
          sendPushNotification(
            "🛍️ Pesanan Baru Masuk!",
            `${diff} pesanan baru menunggu verifikasi di EverStoreAnimal.`
          );
        }
        setCount(data.count);
      } catch {
        // ignore network error
      }
    };

    // Jalankan langsung dan setiap 30 detik
    checkNewOrders();
    const interval = setInterval(checkNewOrders, 30000);
    return () => clearInterval(interval);
  }, [count, sendPushNotification]);

  return (
    <Link
      href="/admin?tab=pesanan"
      className="relative inline-flex items-center justify-center rounded-full border border-ink/15 bg-paper p-2 text-ink hover:border-moss hover:text-moss transition-colors"
      title="Notifikasi pesanan"
    >
      <Bell className={`h-4 w-4 ${animate ? "animate-bounce" : ""}`} />
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-cream">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
