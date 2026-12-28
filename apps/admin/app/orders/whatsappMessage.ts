import { personalTextId } from "@shoppilot/shared";
import type { Order } from "./types";

type MessageContext = { storeName: string; orderNumber: string; formatMoney: (value: number) => string };

/** "2 × Lawn Suit (M, Black)" */
export const itemLine = (item: Order["items"][number]) => {
  // "M, Black" explains itself. A name to engrave does not.
  const chosen = item.selectedOptions?.map((option) => (option.optionId === personalTextId ? `${option.optionLabel}: ${option.valueLabel}` : option.valueLabel)).filter(Boolean).join(", ");
  return `${item.quantity} × ${item.name}${chosen ? ` (${chosen})` : ""}`;
};

/** A ready message for where the order is now. The owner reads it in WhatsApp, and can change it, before sending. */
export const orderWhatsappMessage = (order: Order, { storeName, orderNumber, formatMoney }: MessageContext): string => {
  const hello = `Hello ${order.customerName.trim().split(/\s+/)[0] || "there"}, this is ${storeName}.`;
  const total = formatMoney(order.totalAmount);
  const isCashDue = order.paymentMethod === "cash_on_delivery" && order.paymentStatus !== "paid";

  switch (order.status) {
    case "pending":
      return [
        `${hello} Thank you for your order ${orderNumber}.`,
        "",
        ...order.items.map(itemLine),
        `Total: ${total}${isCashDue ? " (cash on delivery)" : ""}`,
        `Address: ${order.shippingAddress}`,
        "",
        "Please reply YES to confirm your order."
      ].join("\n");
    case "confirmed":
    case "processing":
      return `${hello} Your order ${orderNumber} is confirmed and we are getting it ready.`;
    case "shipped": {
      const { courier, number, url } = order.tracking ?? {};
      return [
        `${hello} Your order ${orderNumber} is on its way${courier ? ` with ${courier}` : ""}.`,
        number ? `Tracking number: ${number}` : "",
        url ?? "",
        isCashDue ? `Please keep ${total} ready for the rider.` : ""
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "delivered":
      return `${hello} Your order ${orderNumber} was delivered. We hope you love it. If anything is not right, please tell us here.`;
    case "cancelled":
      return `${hello} Your order ${orderNumber} was cancelled. If this is a mistake, please reply here.`;
  }
};
