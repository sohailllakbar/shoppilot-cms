import { discountLinesOf, personalTextId } from "@shoppilot/shared";
import type { Order } from "./types";

type MessageContext = { storeName: string; orderNumber: string; formatMoney: (value: number) => string };

/** "2 × Lawn Suit (M, Black)" */
export const itemLine = (item: Order["items"][number]) => {
  // "M, Black" explains itself. A name to engrave does not.
  const chosen = item.selectedOptions?.map((option) => (option.optionId === personalTextId ? `${option.optionLabel}: ${option.valueLabel}` : option.valueLabel)).filter(Boolean).join(", ");
  return `${item.quantity} × ${item.name}${chosen ? ` (${chosen})` : ""}`;
};

/** A ready message for where the order is now. The owner reads it in WhatsApp, and can change it, before sending. */
const hello = (order: Order, storeName: string) => `Hello ${order.customerName.trim().split(/\s+/)[0] || "there"}, this is ${storeName}.`;

/** For an order somebody in the shop just wrote down: everything once more, so a mistake is found before the parcel leaves. */
export const takenOrderMessage = (order: Order, { storeName, orderNumber, formatMoney, bankDetails }: MessageContext & { bankDetails?: string }): string => {
  const lines = discountLinesOf(order).map(({ label, amount }) => `${label}: − ${formatMoney(amount)}`);
  const added = (order.taxLines ?? []).filter(({ included }) => !included).map(({ label, amount }) => `${label}: ${formatMoney(amount)}`);
  const isPaid = order.paymentStatus === "paid";
  return [
    `${hello(order, storeName)} Thank you for your order ${orderNumber}.`,
    "",
    ...order.items.map((item) => `${itemLine(item)}: ${item.total ? formatMoney(item.total) : "free"}`),
    ...lines,
    `Delivery: ${order.deliveryFee ? formatMoney(order.deliveryFee) : "free"}`,
    ...added,
    `*Total: ${formatMoney(order.totalAmount)}*${isPaid ? " (paid, thank you)" : order.paymentMethod === "cash_on_delivery" ? " (cash on delivery)" : ""}`,
    "",
    `We send it to: ${order.shippingAddress}`,
    ...(!isPaid && order.paymentMethod === "bank_transfer" && bankDetails?.trim() ? ["", "Please send the money to:", bankDetails.trim(), `Write ${orderNumber} with it, and send us a photo of the receipt here.`] : []),
    "",
    "If anything is not right, please tell us here."
  ].join("\n");
};

export const orderWhatsappMessage = (order: Order, { storeName, orderNumber, formatMoney }: MessageContext): string => {
  const start = hello(order, storeName);
  const total = formatMoney(order.totalAmount);
  const isCashDue = order.paymentMethod === "cash_on_delivery" && order.paymentStatus !== "paid";

  switch (order.status) {
    case "pending":
      return [
        `${start} Thank you for your order ${orderNumber}.`,
        "",
        ...order.items.map(itemLine),
        `Total: ${total}${isCashDue ? " (cash on delivery)" : ""}`,
        `Address: ${order.shippingAddress}`,
        "",
        "Please reply YES to confirm your order."
      ].join("\n");
    case "confirmed":
    case "processing":
      return `${start} Your order ${orderNumber} is confirmed and we are getting it ready.`;
    case "shipped": {
      const { courier, number, url } = order.tracking ?? {};
      return [
        `${start} Your order ${orderNumber} is on its way${courier ? ` with ${courier}` : ""}.`,
        number ? `Tracking number: ${number}` : "",
        url ?? "",
        isCashDue ? `Please keep ${total} ready for the rider.` : ""
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "delivered":
      return `${start} Your order ${orderNumber} was delivered. We hope you love it. If anything is not right, please tell us here.`;
    case "cancelled":
      return `${start} Your order ${orderNumber} was cancelled. If this is a mistake, please reply here.`;
  }
};
