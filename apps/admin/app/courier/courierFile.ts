import { whatsappNumber, say } from "@shoppilot/shared";
import { toCsv } from "../lib/csv";
import { moneyDue } from "../orders/print/moneyDue";
import { orderNumber, toCollect } from "../orders/steps";
import type { Order } from "../orders/types";
import { itemLine } from "../orders/whatsappMessage";
import { parseCsv } from "../products/spreadsheet/productFile";

// What goes to the courier as a file, and what comes back from them as a list.

/** Couriers want the number as people dial it at home: 03001234567. One of another country keeps its country code. */
const homePhone = (phone: string, currency?: string) => {
  const full = whatsappNumber(phone, currency);
  if (currency === "PKR" && /^92\d{10}$/.test(full)) return `0${full.slice(2)}`;
  return phone.trim().replace(/^\+/, "00").replace(/\D/g, "");
};

/** The city stands alone on newer orders. On older ones it is the last part of the address. */
export const cityOf = ({ city, shippingAddress }: Pick<Order, "city" | "shippingAddress">) => {
  if (city) return city;
  const last = shippingAddress.slice(shippingAddress.lastIndexOf(",") + 1).trim();
  return shippingAddress.includes(",") && /^[\p{L}\p{M} .'-]{2,40}$/u.test(last) ? last : "";
};

export const piecesOf = ({ items }: Pick<Order, "items">) => items.reduce((sum, item) => sum + item.quantity, 0);

/** More columns, only where addresses have them. The country only when a parcel leaves that of the shop. */
const moreOfPlace = (orders: Order[], home: string) => [
  ...([["State or region", "region"], [say("Postcode"), "postcode"]] as const).filter(([, part]) => orders.some((order) => order[part])),
  ...(orders.some(({ country }) => country && country !== home) ? [["Country", "country"] as const] : [])
];

/** `home`: the country of the shop. Orders from before the address had parts do not name one. */
export const courierFile = (orders: Order[], { currency, country: home = "" }: { currency?: string; country?: string } = {}, more = moreOfPlace(orders, home)) =>
  toCsv([
    ["Order", "Name", "Phone", "Address", "City", ...more.map(([heading]) => heading), "Pieces", "Products", "Cash to collect", "Note", "Tracking number"],
    ...orders.map((order) => [
      orderNumber(order),
      order.customerName,
      homePhone(order.customerPhone, currency),
      order.shippingAddress.replace(/\s*\n\s*/g, ", "),
      cityOf(order),
      ...more.map(([, part]) => order[part] || (part === "country" ? home : "")),
      piecesOf(order),
      order.gift ? "Gift" : order.items.map(itemLine).join("; "),
      moneyDue(order).collect ?? 0,
      order.deliveryNote ?? "",
      order.tracking?.number ?? ""
    ])
  ]);

const digits = (text: string) => text.replace(/\D/g, "");
const samePhone = (cell: string, phone: string) => digits(cell).length >= 7 && digits(phone).length >= 7 && digits(cell).slice(-10) === digits(phone).slice(-10);
const isDate = (cell: string) => /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(cell);
/** "Rs 4,500.00" is 4500. Null for what is no amount. */
const amountOf = (cell: string) => {
  const text = cell.replace(/^[^\d-]{0,5}\s*/, "").replace(/\s*(\/-|[A-Z]{3})$/i, "").replace(/,/g, "");
  return /^\d{1,8}(\.\d{1,2})?$/.test(text) ? Number(text) : null;
};

/** One line of the list as its parts: a row of a file, or words after each other in a message. */
const readRows = (text: string) =>
  // "Rs 4,500" is one amount. In a file, "500,180" is two.
  parseCsv(text.replace(/(?<= |\bRs\.?|\b[A-Z]{3})\d{1,3}(?:,\d{3})+(?!\d)/g, (amount) => amount.replace(/,/g, ""))).map(({ cells }) => {
    const parts = cells.map((cell) => cell.trim()).filter(Boolean);
    return { cells: cells.map((cell) => cell.trim()), parts: parts.length > 1 ? parts : (parts[0] ?? "").split(/[\s:;,|]+/).filter(Boolean) };
  });

/** Whose parcel a line is about: by the order number, the tracking number, or a phone that only one of them has. */
const findOrder = (parts: string[], orders: Order[]) => {
  const number = parts.join(" ").match(/\bORD-?([\dA-F]{6})\b/i)?.[1]?.toUpperCase();
  if (number) return orders.find(({ _id }) => _id.slice(-6).toUpperCase() === number);
  const tracked = orders.find(({ tracking }) => tracking?.number && parts.some((part) => part.toLowerCase() === tracking.number!.toLowerCase()));
  if (tracked) return tracked;
  const called = orders.filter(({ customerPhone }) => parts.some((part) => samePhone(part, customerPhone)));
  return called.length === 1 ? called[0] : undefined;
};

/** 400001 is no parcel number, and no amount. */
const isPostcode = (cell: string, { postcode }: Order) => Boolean(postcode) && cell.toUpperCase() === postcode;

const numberHeading = /track|consign|\bcn\b|c\.?n\.? ?(no|num|#)|awb|waybill|shipment/i;

/** The tracking numbers in a list from the courier, and how many lines belong to none of these orders. */
export const readNumbers = (text: string, orders: Order[]) => {
  const rows = readRows(text);
  const heading = rows[0] && !findOrder(rows[0].parts, orders) ? rows[0].cells : [];
  const column = heading.findIndex((cell) => numberHeading.test(cell));
  const found = new Map<string, string>();
  let unknown = 0;
  rows.forEach(({ cells, parts }, index) => {
    const order = findOrder(parts, orders);
    if (!order) {
      if (index || !heading.some((cell) => /\p{L}{2}/u.test(cell))) unknown += 1;
      return;
    }
    const candidates = parts.filter((part) => /^[A-Z\d-]{6,40}$/i.test(part) && digits(part).length >= 5 && !/^ORD-?[\dA-F]{6}$/i.test(part) && !samePhone(part, order.customerPhone) && !isDate(part) && !isPostcode(part, order) && amountOf(part) !== toCollect(order));
    const number = (column >= 0 ? cells[column] : "") || candidates.sort((a, b) => b.length - a.length)[0] || "";
    if (number) found.set(order._id, number.slice(0, 80));
    else unknown += 1;
  });
  return { found, unknown };
};

/** The parcels a courier has paid for. `different`: the list has another amount than the order. */
export const readPaid = (text: string, orders: Order[]) => {
  const rows = readRows(text);
  const paid = new Set<string>();
  const different = new Set<string>();
  let unknown = 0;
  rows.forEach(({ parts }, index) => {
    const order = findOrder(parts, orders);
    if (!order) {
      if (index || parts.some((part) => digits(part).length >= 6)) unknown += 1;
      return;
    }
    const amounts = parts.filter((part) => part !== order.tracking?.number && !samePhone(part, order.customerPhone) && !isDate(part) && !isPostcode(part, order)).map(amountOf).filter((amount) => amount !== null && amount > 0);
    // A list without any amounts only says which parcels. One with several also has the courier's own fee.
    if (amounts.length && !amounts.some((amount) => Math.abs(amount! - toCollect(order)) < 1)) different.add(order._id);
    else paid.add(order._id);
  });
  return { paid, different, unknown };
};

export const daysSince = (value: string | undefined, now = Date.now()) => (value ? Math.max(0, Math.floor((now - new Date(value).getTime()) / 86_400_000)) : 0);
