import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import type { Order } from "../models/order.model.js";
import { freshStockNumbers, sellableStock } from "./inventory.service.js";
import { invoiceInputFromOrder } from "./invoice.service.js";
import { piecesLeftToReturn } from "./order.service.js";

const dress = {
  _id: new Types.ObjectId(),
  stock: 99,
  variants: [
    { id: "s", stock: 2, enabled: true },
    { id: "m", stock: 3, enabled: true },
    { id: "l", stock: 7, enabled: false }
  ]
};

describe("sellableStock", () => {
  it("reads one size, or every size that is on sale", () => {
    expect(sellableStock(dress, "m")).toBe(3);
    expect(sellableStock(dress, "")).toBe(5);
  });

  it("uses the product's own number when there are no sizes", () => {
    expect(sellableStock({ _id: dress._id, stock: 4, variants: [] }, "")).toBe(4);
  });

  it("is unknown when the product or the size is gone", () => {
    expect(sellableStock(undefined, "")).toBeNull();
    expect(sellableStock(dress, "xl")).toBeNull();
  });
});

describe("freshStockNumbers", () => {
  const record = { variantId: "m", quantity: 9, reservedQuantity: 2, lowStockThreshold: 3, stockStatus: "in_stock" as const };

  it("follows the product and keeps the pieces that are set aside", () => {
    expect(freshStockNumbers(record, dress)).toEqual({ quantity: 5, stockStatus: "low_stock" });
  });

  it("changes nothing when the record is right already, or the product is gone", () => {
    expect(freshStockNumbers({ ...record, quantity: 5, stockStatus: "low_stock" }, dress)).toBeNull();
    expect(freshStockNumbers(record, null)).toBeNull();
  });
});

describe("piecesLeftToReturn", () => {
  const product = new Types.ObjectId();
  const line = { product, variantId: "m", quantity: 3 };

  it("returns every piece when nothing came back yet", () => {
    expect(piecesLeftToReturn(line, [])).toBe(3);
  });

  it("leaves out pieces that a return already put on sale, of that size only", () => {
    const back = [
      { productId: String(product), variantId: "m", quantity: 1 },
      { productId: String(product), variantId: "s", quantity: 1 },
      { productId: String(new Types.ObjectId()), variantId: "m", quantity: 1 }
    ];
    expect(piecesLeftToReturn(line, back)).toBe(2);
    expect(piecesLeftToReturn(line, [...back, ...back, ...back, ...back])).toBe(0);
  });
});

describe("invoiceInputFromOrder", () => {
  const order = {
    _id: new Types.ObjectId(),
    customer: null,
    customerName: "Ayesha Khan",
    customerEmail: "ayesha@example.invalid",
    customerPhone: "0300 0000000",
    shippingAddress: "House 1, Karachi",
    items: [{ product: new Types.ObjectId(), name: "Lawn Dress", price: 2000, quantity: 2, total: 4000, sku: "LD", selectedOptions: [{ optionId: "size", optionLabel: "Size", valueId: "m", valueLabel: "Medium" }] }],
    subtotal: 4000,
    discount: 400,
    deliveryFee: 150,
    taxTotal: 360,
    taxLines: [{ label: "GST (10%)", amount: 360, included: false }],
    totalAmount: 4110,
    paymentMethod: "cash_on_delivery"
  } as unknown as Order;

  it("copies the amounts, the size and the tax lines", () => {
    const invoice = invoiceInputFromOrder(order, { currency: "PKR", received: 0 });
    expect(invoice).toMatchObject({ subtotal: 4000, discountAmount: 400, shippingFee: 150, taxAmount: 360, amountPaid: 0, invoiceStatus: "issued", paymentMethod: "cod" });
    expect(invoice.items[0]).toMatchObject({ name: "Lawn Dress (Size: Medium)", quantity: 2, unitPrice: 2000, total: 4000 });
    expect(invoice.taxBreakdown).toEqual([{ label: "GST (10%)", amount: 360, included: false }]);
  });

  it("never shows more money received than the order costs", () => {
    expect(invoiceInputFromOrder(order, { currency: "PKR", received: 9000 }).amountPaid).toBe(4110);
  });
});
