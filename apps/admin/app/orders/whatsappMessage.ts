import { discountLinesOf, personalTextId } from "@shoppilot/shared";
import { toCollect } from "./steps";
import type { Order } from "./types";

/** Where the money goes, and the page to write its number on. */
type PayContext = { bankDetails?: string; link: string };
const afterSending = (orderNumber: string, link: string) => `Write ${orderNumber} with it. When it is sent, please write the number of the transfer here: ${link}`;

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
export const takenOrderMessage = (order: Order, { storeName, orderNumber, formatMoney, bankDetails, link }: MessageContext & PayContext): string => {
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
    ...(!isPaid && order.paymentMethod === "bank_transfer" && bankDetails?.trim() ? ["", "Please send the money to:", bankDetails.trim(), "", afterSending(orderNumber, link)] : []),
    "",
    "If anything is not right, please tell us here."
  ].join("\n");
};

/** Asks for a part of the money before the parcel leaves. */
export const advanceMessage = (order: Order, { storeName, orderNumber, formatMoney, bankDetails, link }: MessageContext & PayContext, amount: number): string =>
  [
    `${hello(order, storeName)} Thank you for your order ${orderNumber}.`,
    "",
    `Before we send it, we ask for ${formatMoney(amount)} in advance. ${order.paymentMethod === "cash_on_delivery" ? `The rest, ${formatMoney(toCollect(order) - amount)}, you pay when it arrives.` : `The rest is ${formatMoney(toCollect(order) - amount)}.`}`,
    ...(bankDetails?.trim() ? ["", "Please send it to:", bankDetails.trim(), "", afterSending(orderNumber, link)] : ["", "Please reply here, and we tell you how."])
  ].join("\n");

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
        isCashDue ? `Please keep ${formatMoney(toCollect(order))} ready for the rider.` : ""
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "delivered":
      return `${start} Your order ${orderNumber} was delivered. We hope you love it. If anything is not right, please tell us here.`;
    case "cancelled":
      if (order.cameBack) return `${start} The parcel with your order ${orderNumber} came back to us. Was something wrong? If you still want it, please reply here, and we send it again.`;
      return `${start} Your order ${orderNumber} was cancelled. If this is a mistake, please reply here.`;
  }
};
