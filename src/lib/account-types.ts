export type AccountOrderItem = {
  name: string;
  options: string | null;
  quantity: number;
  price: number;
  imageUrl: string | null;
};

export type AccountOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalGhs: number;
  address: string;
  city: string | null;
  createdAt: string;
  items: AccountOrderItem[];
};

export const ORDER_STEPS = ["pending", "processing", "shipped", "delivered"] as const;

export function orderStepIndex(status: string) {
  const i = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);
  return i < 0 ? 0 : i;
}

export function statusLabel(status: string) {
  switch (status) {
    case "pending":
      return "Order placed";
    case "processing":
      return "Being prepared";
    case "shipped":
      return "Out for delivery";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}
