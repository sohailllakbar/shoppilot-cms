import { cardsOnOrder, say } from "@shoppilot/shared";
import { writeDate } from "../lib/local";
import type { ComeBackReason, Order, OrderSource, OrderStatus, PaymentMethod } from "./types";

export const orderNumber = (order: Pick<Order, "_id">) => `ORD-${order._id.slice(-6).toUpperCase()}`;

/** The words for where an order is. They say what is left to do, not what a computer calls it. */
export const statusName: Record<OrderStatus, string> = { pending: "New", confirmed: "To pack", processing: "To send", shipped: "On its way", delivered: "Delivered", get cancelled() { return say("Cancelled"); } };
export const statusTone: Record<OrderStatus, string> = { pending: "text-amber-300", confirmed: "text-sky-300", processing: "text-sky-300", shipped: "text-violet-300", delivered: "text-emerald-300", cancelled: "text-zinc-400" };
export const methodName: Record<PaymentMethod, string> = { cash_on_delivery: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card", cash: "Cash", store_credit: "Gift card" };
const sourceName: Partial<Record<OrderSource, string>> = { whatsapp: "WhatsApp", phone: "Phone call", social: "Message", counter: "At the counter" };
/** "WhatsApp, written down by Sami". Empty for an order from the store. */
export const cameFrom = ({ source, takenBy }: Pick<Order, "source" | "takenBy">, isShort = false) => {
  const name = source ? sourceName[source] : "";
  return name && !isShort && takenBy?.name ? `${name}, written down by ${takenBy.name}` : name ?? "";
};
/** Under which address the customer list has the person of an order. Empty for a sale to nobody the shop knows. */
export const personOf = ({ customerEmail, person }: Pick<Order, "customerEmail" | "person">) => person || customerEmail;

export const comeBackReason: Record<ComeBackReason, string> = { refused: "Refused", nobody: "Nobody there", address: "Wrong address", other: "Something else" };
/** "Came back" says more than "Cancelled". */
export const stateName = ({ status, cameBack }: Pick<Order, "status" | "cameBack">) => (cameBack ? "Came back" : statusName[status]);
/** What is still to pay, after a part in advance. */
export const toCollect = ({ totalAmount, paidSoFar }: Pick<Order, "totalAmount" | "paidSoFar">) => Math.max(0, Math.round((totalAmount - (paidSoFar ?? 0)) * 100) / 100);

/** What each gift card paid. Money given back later is another line. */
export const cardsOf = ({ credits }: Pick<Order, "credits">) => cardsOnOrder(credits?.filter(({ why }) => why !== "returned"));
export const cardMoney = (order: Pick<Order, "credits">) => Math.round(cardsOf(order).reduce((sum, { amount }) => sum + amount, 0) * 100) / 100;
/** What came in as money, without the gift cards. */
export const moneyIn = (order: Pick<Order, "credits" | "paidSoFar">) => Math.max(0, Math.round(((order.paidSoFar ?? 0) - cardMoney(order)) * 100) / 100);

/** The road of an order. A cancelled one has left it. */
export const road: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

export type NextStep = { to: OrderStatus | "paid"; button: string; done: string };

const steps: Partial<Record<OrderStatus, NextStep>> = {
  pending: { to: "confirmed", button: "Confirm", done: "Confirmed" },
  confirmed: { to: "processing", button: "Packed", done: "Packed" },
  processing: { to: "shipped", button: "Sent", done: "Sent" },
  shipped: { to: "delivered", button: "Delivered", done: "Delivered" }
};

export const isMoneyMissing = (order: Pick<Order, "status" | "paymentStatus">) => order.status !== "cancelled" && (order.paymentStatus === "unpaid" || order.paymentStatus === "failed");

/** The one thing to do now, or null when nothing is left. */
export const nextStep = (order: Pick<Order, "status" | "paymentStatus">): NextStep | null => steps[order.status] ?? (order.status === "delivered" && isMoneyMissing(order) ? { to: "paid", button: "Money received", done: "Paid" } : null);

/** Is the money there? For cash on delivery that is no question before the parcel has arrived. */
export const paymentText = (order: Pick<Order, "status" | "paymentStatus" | "paymentMethod" | "paidSoFar" | "saysPaid">): { text: string; tone: string } => {
  if (order.paymentStatus === "paid") return { text: "Paid", tone: "text-emerald-300" };
  if (order.paymentStatus === "refunded") return { text: "Money given back", tone: "text-zinc-400" };
  if (order.saysPaid?.state === "waiting") return { text: "Says it is paid", tone: "text-sky-300" };
  if (order.paidSoFar) return order.status === "delivered" ? { text: "The rest is not here yet", tone: "text-amber-300" } : { text: "A part is paid", tone: order.status === "cancelled" ? "text-amber-300" : "text-sky-300" };
  if (order.status === "cancelled") return { text: "Not paid", tone: "text-zinc-400" };
  if (order.paymentStatus === "failed") return { text: "Payment failed", tone: "text-red-300" };
  if (order.paymentMethod === "cash_on_delivery") return order.status === "delivered" ? { text: "Cash not received yet", tone: "text-amber-300" } : { text: "Cash on delivery", tone: "text-zinc-400" };
  return { text: "Not paid yet", tone: "text-amber-300" };
};

/** "Today, 14:30", "Yesterday, 09:05" or "12 Dec, 18:20". */
export const when = (value: string, now = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const time = writeDate(date, { hour: "2-digit", minute: "2-digit" });
  const dayOf = (each: Date) => new Date(each.getFullYear(), each.getMonth(), each.getDate()).getTime();
  const days = Math.round((dayOf(now) - dayOf(date)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${writeDate(date, { day: "numeric", month: "short", ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) })}, ${time}`;
};
