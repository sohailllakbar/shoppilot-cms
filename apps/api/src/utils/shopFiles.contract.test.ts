import { describe, expect, it } from "vitest";
import { customersToCsv, daysOf, newsletterToCsv, ordersToCsv, soldToCsv, type FileCustomer, type FileOrder } from "../../../admin/app/files/shopFiles.js";

const order = {
  _id: "665f1a2b3c4d5e6f7a8b9c01", customerName: "=Hina", customerEmail: "", customerPhone: "03001234567", shippingAddress: "House 1, Street 2\nLahore", city: "Lahore",
  items: [{ name: "Ring", variantTitle: "Gold / 7", sku: "R-1", price: 1500, quantity: 2, total: 3000 }, { name: "Box", price: 100, quantity: 1, total: 100 }],
  subtotal: 3100, deliveryFee: 200, discount: 100, totalAmount: 3200, paymentMethod: "cash_on_delivery", paymentStatus: "paid", status: "delivered", source: "whatsapp", tracking: { courier: "TCS", number: "00779" }, createdAt: "2026-12-28T20:30:00.000Z"
} as unknown as FileOrder;

/** One line as the names of its columns and what stands under them. */
const read = (csv: string, line = 1) => {
  const rows = csv.replace(/^\uFEFF/, "").split("\r\n");
  const cells = (row: string) => [...row.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((found) => found[1]!.replace(/^"|"$/g, "").replace(/""/g, '"'));
  const names = cells(rows[0]!);
  return Object.fromEntries(cells(rows[line]!).slice(0, names.length).map((value, index) => [names[index], value]));
};

describe("the files an owner takes along", () => {
  it("has one line for each order, in the time of the shop", () => {
    expect(read(ordersToCsv([order], "Rs", "Asia/Karachi"))).toMatchObject({
      Order: "ORD-8B9C01", Date: "2026-12-29 01:30", "Where it is": "Delivered", Money: "Paid", "How they pay": "Cash on delivery", Name: "'=Hina", Phone: "0300 1234567", "Parcel number": "'00779", Pieces: "3", What: "2 x Ring (Gold / 7); 1 x Box",
      "Total (Rs)": "3200", "Received (Rs)": "3200", "Given back (Rs)": "0", "Came from": "WhatsApp"
    });
  });

  it("or one line for each product", () => {
    const csv = soldToCsv([order], "Rs", "Asia/Karachi");
    expect(csv.trim().split("\r\n")).toHaveLength(3);
    expect(read(csv)).toMatchObject({ Product: "Ring", Choice: "Gold / 7", SKU: "R-1", Pieces: "2", "Total (Rs)": "3000" });
  });

  it("holds the notes about a customer", () => {
    const person = { name: "Hina", phone: "0300", email: "h@example.invalid", tags: ["wholesale", "gold"], orders: 2, spent: 5000, cancelled: 0, joinedAt: null, lastOrderAt: "2026-12-28T20:30:00.000Z", notes: "Likes, gold" } as unknown as FileCustomer;
    expect(read(customersToCsv([person], "Rs", "Asia/Karachi"))).toMatchObject({ Name: "Hina", "Last order": "2026-12-29", "Account since": "", Tags: "wholesale, gold", "Your notes": "Likes, gold" });
  });

  it("keeps the first zero of a phone, which Excel would drop", () => {
    const phones = ["03001234567", "0300 1234567", "923001234567", "+92 300 1234567", "02135671234", ""];
    expect(phones.map((phone) => read(newsletterToCsv([{ email: "h@example.invalid", name: "", phone }])).Phone)).toEqual(["0300 1234567", "0300 1234567", "92300 1234567", "'+92 300 1234567", "0213 5671234", ""]);
  });

  it("knows the first and the last day of a period", () => {
    expect(daysOf("month", "2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(daysOf("lastMonth", "2027-01-31")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(daysOf("year", "2026-12-28")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(daysOf("lastYear", "2026-12-28")).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(daysOf("all", "2026-12-28")).toEqual({ from: "", to: "" });
  });
});
