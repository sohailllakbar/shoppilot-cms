const day = 24 * 60 * 60 * 1000;

type Line = { price: number; quantity: number };
type ReturnableOrder = {
  status: string;
  subtotal: number;
  totalAmount: number;
  deliveryFee: number;
  gift?: { price?: number | null } | null;
  statusHistory?: Array<{ status: string; at: Date }> | null;
};

/**
 * The last moment a shopper may ask for a return, counted from the latest delivery. Null when the shop
 * takes none, or when nobody knows when the order arrived.
 */
export const returnDeadline = (order: Pick<ReturnableOrder, "status" | "statusHistory">, days: number): Date | null => {
  if (order.status !== "delivered" || !(days > 0)) return null;
  const delivered = order.statusHistory?.filter((entry) => entry.status === "delivered").at(-1);
  return delivered ? new Date(new Date(delivered.at).getTime() + days * day) : null;
};

/** What the shopper really paid for these pieces: with their share of a coupon and of the tax, without delivery and gift wrapping. */
export const refundFor = (order: Pick<ReturnableOrder, "subtotal" | "totalAmount" | "deliveryFee" | "gift">, line: Line) => {
  const share = order.subtotal > 0 ? Math.max(0, order.totalAmount - order.deliveryFee - (order.gift?.price ?? 0)) / order.subtotal : 0;
  return Math.round(line.price * line.quantity * share * 100) / 100;
};
