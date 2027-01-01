import { initialOrders, initialPaymentMethods, initialPayments, initialProfiles, initialReviews, initialSnakes } from "./seed";
import type { Order, Payment, PaymentMethod, Profile, Review, Snake } from "@/lib/types";

interface DemoState {
  seedVersion?: number;
  profiles: Profile[];
  snakes: Snake[];
  orders: Order[];
  payments: Payment[];
  paymentMethods: PaymentMethod[];
  reviews: Review[];
}

const GLOBAL_KEY = "__everstore_ball_python_demo_state__";
const SEED_VERSION = 6;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getDemoState(skipExpireCheck = false): DemoState {
  const g = globalThis as unknown as Record<string, DemoState | undefined>;
  if (!g[GLOBAL_KEY] || g[GLOBAL_KEY]!.seedVersion !== SEED_VERSION) {
    g[GLOBAL_KEY] = {
      seedVersion: SEED_VERSION,
      profiles: clone(initialProfiles),
      snakes: clone(initialSnakes),
      orders: clone(initialOrders),
      payments: clone(initialPayments),
      paymentMethods: clone(initialPaymentMethods),
      reviews: clone(initialReviews),
    };
  }
  if (!g[GLOBAL_KEY]!.paymentMethods) {
    g[GLOBAL_KEY]!.paymentMethods = clone(initialPaymentMethods);
  }
  if (!g[GLOBAL_KEY]!.reviews) {
    g[GLOBAL_KEY]!.reviews = clone(initialReviews);
  }
  if (!skipExpireCheck) {
    releaseDemoExpiredLocks(g[GLOBAL_KEY]!);
  }
  return g[GLOBAL_KEY]!;
}

/**
 * Simulasi pg_cron `release_expired_locks()` pada Mode Demo:
 * melepas ular berstatus Dikunci bila sudah lewat 24 jam TANPA bukti bayar.
 */
export function releaseDemoExpiredLocks(state: DemoState) {
  const now = Date.now();
  for (const order of state.orders) {
    if (order.order_status !== "menunggu_bayar") continue;
    const hasPayment = state.payments.some((p) => p.order_id === order.id);
    if (hasPayment) continue;
    if (new Date(order.expires_at).getTime() < now) {
      order.order_status = "kedaluwarsa";
      order.admin_notes =
        order.admin_notes || "Kedaluwarsa otomatis setelah 24 jam tanpa bukti bayar.";
      order.updated_at = new Date().toISOString();
      const ids = order.snake_ids?.length ? order.snake_ids : [order.snake_id];
      for (const sid of ids) {
        const snake = state.snakes.find((s) => s.id === sid);
        if (snake && snake.status === "Dikunci") {
          snake.status = "Tersedia";
          snake.locked_until = null;
          snake.locked_by = null;
          snake.updated_at = new Date().toISOString();
        }
      }
    }
  }
}

export function hydrateDemoOrder(state: DemoState, order: Order): Order {
  const ids = order.snake_ids?.length ? order.snake_ids : [order.snake_id];
  const snakes = state.snakes.filter((s) => ids.includes(s.id));
  const snake = snakes[0];
  const buyer = state.profiles.find((p) => p.id === order.buyer_id);
  const payment = state.payments.find((p) => p.order_id === order.id) ?? null;
  return {
    ...order,
    snake,
    snakes,
    buyer,
    payment,
  };
}
