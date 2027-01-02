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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(AUTH_SESSION_COOKIE)?.value;

    if (!accessToken) {
      return NextResponse.json({ status: null }, { status: 401 });
    }

    const client = await getServiceClient();

    // Ambil order berdasarkan ID dan user ID dari token
    const { verifyToken } = await import("@/lib/auth/jwt");
    const payload = await verifyToken(accessToken);
    
    if (!payload?.sub) {
      return NextResponse.json({ status: null }, { status: 401 });
    }

    const { data: order } = await client
      .from("orders")
      .select("id, order_status, updated_at")
      .eq("id", id)
      .eq("buyer_id", payload.sub)
      .single();

    if (!order) {
      return NextResponse.json({ status: null }, { status: 404 });
    }

    return NextResponse.json({
      status: order.order_status,
      lastStatus: order.order_status,
      updatedAt: order.updated_at,
    });
  } catch {
    return NextResponse.json({ status: null }, { status: 500 });
  }
}
