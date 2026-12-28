import { discountLinesOf, personalTextId, type ShopLanguage } from "@shoppilot/shared";
import { helloTo, sayIn, type Say } from "../lib/shopperWords";
import { cardMoney, toCollect } from "./steps";
import type { Order } from "./types";

/** Where the money goes, and the page to write its number on. */
type PayContext = { bankDetails?: string; link: string };
const afterSending = (say: Say, number: string, link: string) => say("Write {number} with it. When it is sent, please write the number of the transfer here: {link}", { number, link });

type MessageContext = { storeName: string; orderNumber: string; formatMoney: (value: number) => string; language?: ShopLanguage };

const discountName = (label: string, say: Say) => {
  const code = /^Discount \((.+)\)$/.exec(label)?.[1];
  return code ? say("Discount ({code})", { code }) : label === "Discount" ? say("Discount") : label;
};

/** "2 × Lawn Suit (M, Black)" */
export const itemLine = (item: Order["items"][number]) => {
  // "M, Black" explains itself. A name to engrave does not.
  const chosen = item.selectedOptions?.map((option) => (option.optionId === personalTextId ? `${option.optionLabel}: ${option.valueLabel}` : option.valueLabel)).filter(Boolean).join(", ");
  return `${item.quantity} × ${item.name}${chosen ? ` (${chosen})` : ""}`;
};

/** What it costs, and what is left of it when a gift card has paid a part. */
const sumLines = (order: Order, say: Say, formatMoney: MessageContext["formatMoney"], isStrong = false) => {
  const mark = isStrong ? "*" : "";
  const isPaid = order.paymentStatus === "paid";
  const how = isPaid && isStrong ? ` (${say("paid, thank you")})` : !isPaid && order.paymentMethod === "cash_on_delivery" ? ` (${say("cash on delivery")})` : "";
  const total = `${mark}${say("Total: {amount}", { amount: formatMoney(order.totalAmount) })}${mark}`;
  const byCard = cardMoney(order);
  return byCard && !isPaid ? [total, say("{amount} is paid with a gift card.", { amount: formatMoney(byCard) }), `${mark}${say("Left to pay: {amount}", { amount: formatMoney(toCollect(order)) })}${mark}${how}`] : [`${total}${how}`];
};

/** For an order somebody in the shop just wrote down: everything once more, so a mistake is found before the parcel leaves. */
export const takenOrderMessage = (order: Order, { storeName, orderNumber, formatMoney, language, bankDetails, link }: MessageContext & PayContext): string => {
  const say = sayIn(language);
  const lines = discountLinesOf(order).map(({ label, amount }) => `${discountName(label, say)}: − ${formatMoney(amount)}`);
  const added = (order.taxLines ?? []).filter(({ included }) => !included).map(({ label, amount }) => `${label}: ${formatMoney(amount)}`);
  const isPaid = order.paymentStatus === "paid";
  return [
    `${helloTo(order.customerName, storeName, say)} ${say("Thank you for your order {number}.", { number: orderNumber })}`,
    "",
    ...order.items.map((item) => `${itemLine(item)}: ${item.total ? formatMoney(item.total) : say("free")}`),
    ...lines,
    say("Delivery: {amount}", { amount: order.deliveryFee ? formatMoney(order.deliveryFee) : say("free") }),
    ...added,
    ...sumLines(order, say, formatMoney, true),
    "",
    say("We send it to: {address}", { address: order.shippingAddress }),
    ...(!isPaid && order.paymentMethod === "bank_transfer" && bankDetails?.trim() ? ["", say("Please send the money to:"), bankDetails.trim(), "", afterSending(say, orderNumber, link)] : []),
    "",
    say("If anything is not right, please tell us here.")
  ].join("\n");
};

/** Asks for a part of the money before the parcel leaves. */
export const advanceMessage = (order: Order, { storeName, orderNumber, formatMoney, language, bankDetails, link }: MessageContext & PayContext, amount: number): string => {
  const say = sayIn(language);
  const rest = { amount: formatMoney(toCollect(order) - amount) };
  return [
    `${helloTo(order.customerName, storeName, say)} ${say("Thank you for your order {number}.", { number: orderNumber })}`,
    "",
    `${say("Before we send it, we ask for {amount} in advance.", { amount: formatMoney(amount) })} ${order.paymentMethod === "cash_on_delivery" ? say("The rest, {amount}, you pay when it arrives.", rest) : say("The rest is {amount}.", rest)}`,
    ...(bankDetails?.trim() ? ["", say("Please send it to:"), bankDetails.trim(), "", afterSending(say, orderNumber, link)] : ["", say("Please reply here, and we tell you how.")])
  ].join("\n");
};

/** A ready message for where the order is now. The owner reads it in WhatsApp, and can change it, before sending. */
export const orderWhatsappMessage = (order: Order, { storeName, orderNumber: number, formatMoney, language }: MessageContext): string => {
  const say = sayIn(language);
  const start = helloTo(order.customerName, storeName, say);
  const isCashDue = order.paymentMethod === "cash_on_delivery" && order.paymentStatus !== "paid";

  switch (order.status) {
    case "pending":
      return [
        `${start} ${say("Thank you for your order {number}.", { number })}`,
        "",
        ...order.items.map(itemLine),
        ...sumLines(order, say, formatMoney),
        say("Address: {address}", { address: order.shippingAddress }),
        "",
        say("Please reply YES to confirm your order.")
      ].join("\n");
    case "confirmed":
    case "processing":
      return `${start} ${say("Your order {number} is confirmed and we are getting it ready.", { number })}`;
    case "shipped": {
      const { courier, number: trackingNumber, url } = order.tracking ?? {};
      return [
        `${start} ${courier ? say("Your order {number} is on its way with {courier}.", { number, courier }) : say("Your order {number} is on its way.", { number })}`,
        trackingNumber ? say("Tracking number: {number}", { number: trackingNumber }) : "",
        url ?? "",
        isCashDue ? say("Please keep {amount} ready for the rider.", { amount: formatMoney(toCollect(order)) }) : ""
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "delivered":
      return `${start} ${say("Your order {number} was delivered. We hope you love it. If anything is not right, please tell us here.", { number })}`;
    case "cancelled":
      if (order.cameBack) return `${start} ${say("The parcel with your order {number} came back to us. Was something wrong? If you still want it, please reply here, and we send it again.", { number })}`;
      return `${start} ${say("Your order {number} was cancelled. If this is a mistake, please reply here.", { number })}`;
  }
};
