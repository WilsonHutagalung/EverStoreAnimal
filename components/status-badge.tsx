import type { OrderStatus, PaymentStatus, SnakeStatus } from "@/lib/types";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SNAKE_STATUS_STYLE,
} from "@/lib/format";

export function SnakeStatusBadge({
  status,
  className = "",
}: {
  status: SnakeStatus;
  className?: string;
}) {
  const style = SNAKE_STATUS_STYLE[status];
  return (
    <span
      className={`stamp-badge inline-flex items-center gap-0.5 sm:gap-1 rounded-full border px-0.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold leading-none ${style.className} ${className}`}
    >
      <span className={`h-0.5 w-0.5 sm:h-1 sm:w-1 rounded-full ${style.dotClass}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`stamp-badge inline-flex items-center rounded-full border px-2.5 py-1 ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`stamp-badge inline-flex items-center rounded-full border px-2.5 py-1 ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
