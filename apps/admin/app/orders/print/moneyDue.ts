import { say } from "@shoppilot/shared";
import { toCollect } from "../steps";
import type { Order } from "../types";

/** What the person handing over the parcel must know about money. `collect` is null when there is nothing to take. */
export const moneyDue = (order: Pick<Order, "status" | "paymentStatus" | "paymentMethod" | "totalAmount" | "paidSoFar">): { collect: number | null; text: string; warning: boolean } => {
  if (order.status === "cancelled") return { collect: null, text: say("Cancelled order. Do not send."), warning: true };
  if (order.paymentStatus === "refunded") return { collect: null, text: "Money was given back. Check before sending.", warning: true };
  if (order.paymentStatus === "paid") return { collect: null, text: "Paid. Collect nothing.", warning: false };
  if (order.paymentMethod !== "cash_on_delivery") return { collect: null, text: "Payment not received yet. Check before sending.", warning: true };
  return { collect: toCollect(order), text: "Cash to collect", warning: false };
};
