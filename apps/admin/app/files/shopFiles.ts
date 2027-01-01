import { say } from "@shoppilot/shared";
import { keepDigits, spacedPhone, toCsv } from "../lib/csv";
import { toStoreDay } from "../lib/storeDay";
import type { Customer } from "../customers/types";
import { cameFrom, cardMoney, methodName, orderNumber, paymentText, stateName } from "../orders/steps";
import type { Order } from "../orders/types";

/** What the file with orders gets from the API: everything but the photos. */
export type FileOrder = Omit<Order, "items"> & { items: Array<{ name: string; sku?: string; variantTitle?: string; price: number; quantity: number; total: number }>; refundedAmount?: number; taxTotal?: number };
export type FileCustomer = Customer & { notes: string };

export type Period = "all" | "month" | "lastMonth" | "year" | "lastYear" | "own";
export const periodNames: Array<[value: Period, name: string]> = [["all", "All orders"], ["month", "This month"], ["lastMonth", "Last month"], ["year", "This year"], ["lastYear", "Last year"], ["own", "Choose the days"]];

/** The first and the last day of a period, for `today` in the time of the shop, such as "2026-12-28". */
export const daysOf = (period: Period, today: string): { from: string; to: string } => {
  const [year, month] = today.split("-").map(Number) as [number, number];
  const days = (first: number, last: number) => {
    const text = (date: Date) => date.toISOString().slice(0, 10);
    // Day 0 of the next month is the last one of this month.
    return { from: text(new Date(Date.UTC(year, first, 1))), to: text(new Date(Date.UTC(year, last + 1, 0))) };
  };
  if (period === "month") return days(month - 1, month - 1);
  if (period === "lastMonth") return days(month - 2, month - 2);
  if (period === "year") return days(0, 11);
  if (period === "lastYear") return days(-12, -1);
  return { from: "", to: "" };
};

const nameOf = ({ name, variantTitle }: FileOrder["items"][number]) => (variantTitle ? `${name} (${variantTitle})` : name);
/** A day and a time that every spreadsheet understands, in the time of the shop. */
const momentOf = (value: string, timeZone?: string) => `${toStoreDay(value, timeZone)} ${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(value))}`;

export const ordersToCsv = (orders: FileOrder[], symbol: string, timeZone?: string) =>
  toCsv([
    ["Order", "Date", "Where it is", "Money", "How they pay", "Name", "Phone", "Email", "City", "Address", "Pieces", "What", `Products (${symbol})`, `Discount (${symbol})`, "Coupon", `Delivery (${symbol})`, `Tax and charges (${symbol})`, `Total (${symbol})`, `Received (${symbol})`, `Of this by gift card (${symbol})`, `Given back (${symbol})`, say("Courier"), say("Parcel number"), "Came from", say("Note for the courier")],
    ...orders.map((order) => [
      orderNumber(order), momentOf(order.createdAt, timeZone), stateName(order), paymentText(order).text, methodName[order.paymentMethod], order.customerName, spacedPhone(order.customerPhone), order.customerEmail, order.city ?? "", order.shippingAddress,
      order.items.reduce((sum, { quantity }) => sum + quantity, 0), order.items.map((item) => `${item.quantity} x ${nameOf(item)}`).join("; "),
      order.subtotal, order.discount, order.couponCode ?? "", order.deliveryFee, order.taxTotal ?? 0, order.totalAmount,
      // Orders from before payments were written down one by one only say "paid".
      order.paidSoFar || (order.paymentStatus === "paid" || order.paymentStatus === "refunded" ? order.totalAmount : 0), cardMoney(order), order.refundedAmount ?? 0,
      order.tracking?.courier ?? "", keepDigits(order.tracking?.number ?? ""), cameFrom(order, true) || "Your store", order.deliveryNote ?? ""
    ])
  ]);

/** One line for each product, to count what sells. */
export const soldToCsv = (orders: FileOrder[], symbol: string, timeZone?: string) =>
  toCsv([
    ["Order", "Date", "Where it is", "Name", "City", "Product", "Choice", "SKU", "Pieces", `Price (${symbol})`, `Total (${symbol})`],
    ...orders.flatMap((order) => order.items.map((item) => [orderNumber(order), momentOf(order.createdAt, timeZone), stateName(order), order.customerName, order.city ?? "", item.name, item.variantTitle ?? "", keepDigits(item.sku ?? ""), item.quantity, item.price, item.total]))
  ]);

/** The people who want news. */
export const newsletterToCsv = (people: Array<{ email: string; name: string; phone: string }>) => toCsv([["Email", "Name", "Phone"], ...people.map(({ email, name, phone }) => [email, name, spacedPhone(phone)])]);

export const customersToCsv = (customers: FileCustomer[], symbol: string, timeZone?: string) =>
  toCsv([
    ["Name", "Phone", "Email", "Orders", `Bought (${symbol})`, say("Cancelled"), "Came back", "Last order", "Account since", "Tags", "Your notes"],
    ...customers.map((person) => [person.name, spacedPhone(person.phone), person.email, person.orders, person.spent, person.cancelled, person.cameBack ?? 0, toStoreDay(person.lastOrderAt, timeZone), toStoreDay(person.joinedAt, timeZone), person.tags.join(", "), person.notes])
  ]);
