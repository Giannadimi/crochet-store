import { Badge } from "@/components/Badge";
import type { FulfillmentStage, StoredOrder } from "@/lib/orders";

/** Short names for the studio. Customers see the longer ones in lib/tracking.ts. */
export const STAGE_LABELS: Record<FulfillmentStage, string> = {
  received: "New",
  making: "Making",
  packing: "Packing",
  shipped: "Shipped",
  delivered: "Delivered",
};

const STAGE_TONES = { received: "blue", making: "purple", packing: "amber", shipped: "green", delivered: "grey" } as const;

export function OrderBadge({ order }: { order: Pick<StoredOrder, "status" | "stage"> }) {
  if (order.status === "payment_failed") return <Badge tone="red">Payment failed</Badge>;
  if (order.status !== "paid") return <Badge>Unpaid</Badge>;
  return <Badge tone={STAGE_TONES[order.stage]}>{STAGE_LABELS[order.stage]}</Badge>;
}
