import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_SESSION_COOKIE } from "@/lib/data/repository";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(AUTH_SESSION_COOKIE)?.value;
    if (!accessToken) {
      return NextResponse.json({ count: 0 }, { status: 401 });
    }

    const { verifyToken } = await import("@/lib/auth/jwt");
    const payload = await verifyToken(accessToken);
    if (!payload || payload.role !== "admin") {
      return NextResponse.json({ count: 0 }, { status: 403 });
    }

    const client = await getServiceClient();

    // Hitung pesanan yang butuh perhatian admin
    const { count } = await client
      .from("orders")
      .select("*", { count: "exact", head: true })
      .in("order_status", ["menunggu_bayar", "menunggu_verifikasi"]);

    return NextResponse.json({ count: count ?? 0, hasNew: (count ?? 0) > 0 });
  } catch {
    return NextResponse.json({ count: 0 }, { status: 500 });
  }
}
