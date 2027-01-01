import { io } from "next/cache";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDemoState, hydrateDemoOrder } from "./demo-store";
import type { Order, Payment, PaymentMethod, Profile, Review, Snake, SnakeFilterParams, SnakePhoto } from "@/lib/types";

export const DEMO_SESSION_COOKIE = "everstoreanimal_demo_uid";
export const AUTH_SESSION_COOKIE = "everstoreanimal_uid";
export const REFRESH_TOKEN_COOKIE = "everstoreanimal_rt";

async function getServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

function filterAndSortSnakes(snakes: Snake[], params: SnakeFilterParams = {}): Snake[] {
  let result = [...snakes];

  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    result = result.filter(
      (s) =>
        s.collection_no.toLowerCase().includes(q) ||
        s.morph.toLowerCase().includes(q) ||
        s.genetics.some((g) => g.toLowerCase().includes(q)) ||
        s.description.toLowerCase().includes(q),
    );
  }

  if (params.category && params.category !== "semua") {
    result = result.filter(
      (s) => (s.category ?? "Snake").toLowerCase() === params.category!.toLowerCase(),
    );
  }

  if (params.morph && params.morph !== "semua") {
    const m = params.morph.toLowerCase();
    result = result.filter(
      (s) =>
        s.morph.toLowerCase().includes(m) ||
        s.genetics.some((g) => g.toLowerCase().includes(m)),
    );
  }

  if (params.status && params.status !== "semua") {
    result = result.filter((s) => s.status === params.status);
  }

  if (typeof params.minPrice === "number" && params.minPrice > 0) {
    result = result.filter((s) => s.price >= params.minPrice!);
  }

  if (typeof params.maxPrice === "number" && params.maxPrice > 0) {
    result = result.filter((s) => s.price <= params.maxPrice!);
  }

  switch (params.sort) {
    case "price_asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "weight_desc":
      result.sort((a, b) => b.weight_grams - a.weight_grams);
      break;
    default:
      result.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }

  return result;
}

function mapSupabaseSnake(row: Record<string, unknown>): Snake {
  const rawPhotos = Array.isArray(row.snake_photos) ? (row.snake_photos as SnakePhoto[]) : [];
  const photos = [...rawPhotos].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return {
    id: String(row.id),
    collection_no: String(row.collection_no),
    slug: String(row.slug),
    category: (row.category as Snake["category"]) ?? "Snake",
    morph: String(row.morph),
    genetics: Array.isArray(row.genetics) ? row.genetics.map(String) : [],
    sex: (row.sex as Snake["sex"]) ?? "Jantan",
    weight_grams: Number(row.weight_grams ?? 0),
    hatch_date: String(row.hatch_date),
    price: Number(row.price ?? 0),
    status: (row.status as Snake["status"]) ?? "Tersedia",
    locked_until: row.locked_until ? String(row.locked_until) : null,
    locked_by: row.locked_by ? String(row.locked_by) : null,
    feeder_info: String(row.feeder_info ?? ""),
    temperament: String(row.temperament ?? "Tenang"),
    description: String(row.description ?? ""),
    feeding_logs: Array.isArray(row.feeding_logs)
      ? (row.feeding_logs as Snake["feeding_logs"])
      : [],
    is_featured: Boolean(row.is_featured),
    photos,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function getCurrentUserProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const uid = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (!uid) return null;
    await io();
    const state = getDemoState(true);
    return state.profiles.find((p) => p.id === uid) ?? null;
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_SESSION_COOKIE)?.value;
  if (!accessToken) return null;

  // Verifikasi JWT
  const { verifyToken } = await import("@/lib/auth/jwt");
  const payload = await verifyToken(accessToken);

  // Kalau access token expired, coba refresh
  if (!payload) {
    const { refreshAccessToken } = await import("@/lib/actions/auth");
    const refreshed = await refreshAccessToken();
    if (!refreshed) return null;

    // Baca access token baru
    const newCookieStore = await cookies();
    const newAccessToken = newCookieStore.get(AUTH_SESSION_COOKIE)?.value;
    if (!newAccessToken) return null;

    const newPayload = await verifyToken(newAccessToken);
    if (!newPayload) return null;

    return {
      id: newPayload.sub,
      email: newPayload.email,
      full_name: "",
      phone: "",
      role: newPayload.role as "buyer" | "admin",
      created_at: "",
    };
  }

  // Ambil data profil lengkap dari database
  const client = await getServiceClient();
  const { data: profile } = await client
    .from("profiles")
    .select("id, email, full_name, phone, role, created_at")
    .eq("id", payload.sub)
    .maybeSingle();

  if (!profile) return null;
  return profile as Profile;
}

export async function listSnakes(params: SnakeFilterParams = {}): Promise<Snake[]> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState();
    return filterAndSortSnakes(state.snakes, params);
  }

  const client = await getServiceClient();
  await client.rpc("release_expired_locks").then(() => undefined, () => undefined);

  const { data, error } = await client
    .from("snakes")
    .select("*, snake_photos(id, snake_id, url, caption, sort_order)")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const mapped = data.map((row) => mapSupabaseSnake(row as Record<string, unknown>));
  return filterAndSortSnakes(mapped, params);
}

export async function getSnakeBySlug(slug: string): Promise<Snake | null> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState();
    return (
      state.snakes.find(
        (s) => s.slug === slug || s.id === slug || s.collection_no.toLowerCase() === slug.toLowerCase(),
      ) ?? null
    );
  }

  const client = await getServiceClient();
  await client.rpc("release_expired_locks").then(() => undefined, () => undefined);

  const { data } = await client
    .from("snakes")
    .select("*, snake_photos(id, snake_id, url, caption, sort_order)")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;
  return mapSupabaseSnake(data as Record<string, unknown>);
}

export async function listMorphOptions(): Promise<string[]> {
  const snakes = await listSnakes();
  const set = new Set<string>();
  for (const s of snakes) {
    s.genetics.forEach((g) => {
      const cleaned = g.replace(/^\d+%\s*(Pos\s*)?Het\s*/i, "").replace(/\(Pos\)/i, "").trim();
      if (cleaned) set.add(cleaned);
    });
    const baseMorph = s.morph.split("(")[0].trim();
    if (baseMorph) set.add(baseMorph);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
}

async function attachSignedProofUrl(
  client: Awaited<ReturnType<typeof getServiceClient>>,
  payment: Payment | null,
): Promise<Payment | null> {
  if (!payment?.proof_path) return payment;
  if (payment.proof_path.startsWith("http") || payment.proof_path.startsWith("data:")) {
    return { ...payment, proof_url: payment.proof_path };
  }
  const { data } = await client.storage
    .from("payment-proofs")
    .createSignedUrl(payment.proof_path, 3600);
  return { ...payment, proof_url: data?.signedUrl ?? null };
}

export async function listOrdersForBuyer(buyerId: string): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState();
    return state.orders
      .filter((o) => o.buyer_id === buyerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((o) => hydrateDemoOrder(state, o));
  }

  const client = await getServiceClient();
  await client.rpc("release_expired_locks").then(() => undefined, () => undefined);

  const { data, error } = await client
    .from("orders")
    .select("*, snakes(*, snake_photos(id, snake_id, url, caption, sort_order)), payments(*)")
    .eq("buyer_id", buyerId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const orders: Order[] = [];
  for (const row of data as Record<string, unknown>[]) {
    const snakeRow = row.snakes as Record<string, unknown> | null;
    const rawPayment = Array.isArray(row.payments)
      ? (row.payments[0] as Payment | undefined) ?? null
      : (row.payments as Payment | null) ?? null;

    orders.push({
      id: String(row.id),
      order_code: String(row.order_code),
      snake_id: String(row.snake_id),
      buyer_id: String(row.buyer_id),
      amount: Number(row.amount),
      order_status: row.order_status as Order["order_status"],
      shipping_name: String(row.shipping_name),
      shipping_phone: String(row.shipping_phone),
      shipping_address: String(row.shipping_address),
      tracking_number: row.tracking_number ? String(row.tracking_number) : null,
      admin_notes: row.admin_notes ? String(row.admin_notes) : null,
      expires_at: String(row.expires_at),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      snake: snakeRow ? mapSupabaseSnake(snakeRow) : undefined,
      payment: await attachSignedProofUrl(client, rawPayment),
    });
  }
  return orders;
}

export async function listAllOrdersAdmin(): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState();
    return [...state.orders]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((o) => hydrateDemoOrder(state, o));
  }

  const client = await getServiceClient();
  await client.rpc("release_expired_locks").then(() => undefined, () => undefined);

  const { data, error } = await client
    .from("orders")
    .select(
      "*, snakes(*, snake_photos(id, snake_id, url, caption, sort_order)), profiles(id, email, full_name, phone, role, created_at), payments(*)",
    )
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const orders: Order[] = [];
  for (const row of data as Record<string, unknown>[]) {
    const snakeRow = row.snakes as Record<string, unknown> | null;
    const buyerRow = row.profiles as Profile | null;
    const rawPayment = Array.isArray(row.payments)
      ? (row.payments[0] as Payment | undefined) ?? null
      : (row.payments as Payment | null) ?? null;

    orders.push({
      id: String(row.id),
      order_code: String(row.order_code),
      snake_id: String(row.snake_id),
      buyer_id: String(row.buyer_id),
      amount: Number(row.amount),
      order_status: row.order_status as Order["order_status"],
      shipping_name: String(row.shipping_name),
      shipping_phone: String(row.shipping_phone),
      shipping_address: String(row.shipping_address),
      tracking_number: row.tracking_number ? String(row.tracking_number) : null,
      admin_notes: row.admin_notes ? String(row.admin_notes) : null,
      expires_at: String(row.expires_at),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      snake: snakeRow ? mapSupabaseSnake(snakeRow) : undefined,
      buyer: buyerRow ?? undefined,
      payment: await attachSignedProofUrl(client, rawPayment),
    });
  }
  return orders;
}

export async function getCatalogSummary() {
  const snakes = await listSnakes();
  return {
    total: snakes.length,
    available: snakes.filter((s) => s.status === "Tersedia").length,
    locked: snakes.filter((s) => s.status === "Dikunci").length,
    sold: snakes.filter((s) => s.status === "Terjual").length,
  };
}

export async function listPaymentMethods(onlyActive = false): Promise<PaymentMethod[]> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState(true);
    const list = onlyActive
      ? state.paymentMethods.filter((m) => m.is_active)
      : state.paymentMethods;
    return [...list];
  }

  const client = await getServiceClient();
  const query = client
    .from("payment_methods")
    .select("*")
    .order("created_at", { ascending: true });

  if (onlyActive) {
    query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as PaymentMethod[];
}

export async function listReviews(snakeId?: string): Promise<Review[]> {
  if (!isSupabaseConfigured()) {
    await io();
    const state = getDemoState();
    const list = snakeId
      ? state.reviews.filter((r) => r.snake_id === snakeId)
      : state.reviews;
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  const client = await getServiceClient();

  const query = client
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false });

  if (snakeId) {
    query.eq("snake_id", snakeId);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as Review[];
}
