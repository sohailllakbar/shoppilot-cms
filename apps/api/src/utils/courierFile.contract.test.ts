import { describe, expect, it } from "vitest";
import { cityOf, courierFile, readNumbers, readPaid } from "../../../admin/app/courier/courierFile";
import type { Order } from "../../../admin/app/orders/types";
import { splitAddress } from "./person.js";

const order = (end: string, changes: Partial<Order> = {}) => ({
  _id: `6a50000000000000000${end.toLowerCase()}`.padStart(24, "6"), customerName: "Hina Malik", customerEmail: "", customerPhone: "0300 1234567", shippingAddress: "House 5, Street 2, Lahore", city: "Lahore", status: "processing", paymentStatus: "unpaid", paymentMethod: "cash_on_delivery", totalAmount: 4500,
  items: [{ product: "1", name: "Dress", image: "", price: 2250, quantity: 2, total: 4500, selectedOptions: [{ optionId: "size", optionLabel: "Size", valueId: "m", valueLabel: "M" }] }], ...changes
}) as unknown as Order;
const hina = order("0ABC12");
const bilal = order("0DEF34", { customerName: "Bilal", customerPhone: "+92 321 7654321", totalAmount: 1200, tracking: { courier: "Quick", number: "7799999999" } });
const sara = order("0AAA56", { customerPhone: "0333 5555555", totalAmount: 800, paymentStatus: "paid" });
const all = [hina, bilal, sara];
const numbers = (text: string) => { const { found, unknown } = readNumbers(text, all); return [[...found.entries()].map(([id, number]) => `${id.slice(-6).toUpperCase()} ${number}`), unknown]; };
const paid = (text: string) => { const list = readPaid(text, all); return [[...list.paid].map((id) => id.slice(-6).toUpperCase()), [...list.different].map((id) => id.slice(-6).toUpperCase()), list.unknown]; };

describe("the file for the courier", () => {
  it("has one row for each parcel, and collects nothing that is paid", () => {
    const [heading, first, , third] = courierFile([{ ...hina, deliveryNote: "Call first" }, bilal, sara], { currency: "PKR", country: "Pakistan" }).replace("\uFEFF", "").split("\r\n");
    expect(heading).toBe("Order,Name,Phone,Address,City,Pieces,Products,Cash to collect,Note,Tracking number");
    expect(first).toBe('ORD-0ABC12,Hina Malik,03001234567,"House 5, Street 2, Lahore",Lahore,2,2 × Dress (M),4500,Call first,');
    expect(third).toContain(",0,,");
  });

  it("has the state and the postcode in columns of their own, where addresses have them", () => {
    const [heading, first, second] = courierFile([{ ...hina, shippingAddress: "1 Main St, Boston, MA 02108", city: "Boston", region: "MA", postcode: "02108" }, bilal], { currency: "USD" }).replace("\uFEFF", "").split("\r\n");
    expect(heading).toBe("Order,Name,Phone,Address,City,State or region,Postcode,Pieces,Products,Cash to collect,Note,Tracking number");
    expect(first).toContain(',"1 Main St, Boston, MA 02108",Boston,MA,02108,2,');
    expect(second).toContain(",Lahore,,,2,");
  });

  it("names the country as soon as one parcel leaves that of the shop", () => {
    const shop = { currency: "PKR", country: "Pakistan" };
    const abroad = { ...hina, customerPhone: "+44 20 7946 0000", shippingAddress: "1 High Street, London SW1A 1AA, United Kingdom", city: "London", postcode: "SW1A 1AA", country: "United Kingdom" };
    const [heading, first, second] = courierFile([abroad, bilal], shop).replace("\uFEFF", "").split("\r\n");
    expect(heading).toBe("Order,Name,Phone,Address,City,Postcode,Country,Pieces,Products,Cash to collect,Note,Tracking number");
    expect(first).toContain('Hina Malik,00442079460000,"1 High Street, London SW1A 1AA, United Kingdom",London,SW1A 1AA,United Kingdom,2,');
    expect(second).toContain(",Lahore,,Pakistan,2,");
    expect(courierFile([{ ...hina, country: "Pakistan" }], shop)).not.toContain("Country");
  });

  it("does not tell the courier what is in a gift", () => {
    expect(courierFile([{ ...hina, gift: { isWrapped: true, message: "", price: 0 } }], { currency: "PKR" })).toContain(",2,Gift,4500,");
  });

  it("finds the city of an older order as the API does", () => {
    for (const shippingAddress of ["House 5, Street 2, Lahore", "House 5, Street 12", "Near the big mosque", "Shop 9, Rahim Yar Khan"]) expect(cityOf({ shippingAddress })).toBe(splitAddress(shippingAddress).city);
  });
});

describe("a courier's list with postcodes in it", () => {
  const mumbai = order("0ABC12", { shippingAddress: "12 Marine Drive, Mumbai, Maharashtra 400001", city: "Mumbai", postcode: "400001" });
  it("does not take one for the number of the parcel", () => {
    expect([...readNumbers("ORD-0ABC12 400001", [mumbai]).found]).toEqual([]);
    expect([...readNumbers("ORD-0ABC12 400001 IN55512", [mumbai]).found.values()]).toEqual(["IN55512"]);
  });
  it("does not take one for an amount", () => {
    expect([...readPaid("ORD-0ABC12, 400001", [mumbai]).paid]).toEqual([mumbai._id]);
    expect([...readPaid("ORD-0ABC12, 400001, 4000", [mumbai]).different]).toEqual([mumbai._id]);
  });
});

describe("the tracking numbers in a courier's list", () => {
  it("reads lines out of a message", () => {
    expect(numbers("ORD-0ABC12 7712345678\n0321 7654321: KHI-4455667\nORD-FFFFFF 111111111")).toEqual([["0ABC12 7712345678"], 2]);
    expect(numbers("ORD0ABC12: 7712345678\n03217654321: KHI-4455667")).toEqual([["0ABC12 7712345678", "0DEF34 KHI-4455667"], 0]);
  });

  it("reads a file with a heading, whatever else is in it", () => {
    expect(numbers("Date,CN No,Reference,Consignee,Phone,COD\n28-12-2026,7712345678,ORD-0ABC12,Hina Malik,03001234567,4500\n28-12-2026,7712345679,,Bilal,923217654321,\"1,200\"")).toEqual([["0ABC12 7712345678", "0DEF34 7712345679"], 0]);
  });

  it("takes no phone, date or amount for a tracking number", () => {
    expect(numbers("Order\tPhone\tAmount\tBooked\tNumber\nORD-0ABC12\t03001234567\t4500\t28/12/2026\t7712345678")).toEqual([["0ABC12 7712345678"], 0]);
    expect(numbers("ORD-0ABC12 03001234567 4500")).toEqual([[], 1]);
  });

  it("does not guess between two orders with the same phone", () => {
    expect(readNumbers("03001234567 7712345678", [hina, order("0BBB78")]).unknown).toBe(1);
  });
});

describe("what a courier has paid", () => {
  it("ticks what fits, and shows what does not", () => {
    expect(paid("Tracking,COD,Charges\n7799999999,1200,180\nORD-0ABC12,4000,180\n5550001112,900,180")).toEqual([["0DEF34"], ["0ABC12"], 1]);
    expect(paid("ORD-0ABC12\n7799999999")).toEqual([["0ABC12", "0DEF34"], [], 0]);
    expect(paid("Order,COD,Charges\nORD-0ABC12,500,180")).toEqual([[], ["0ABC12"], 0]);
    expect(paid("ORD-0ABC12 Rs 4,500/-")).toEqual([["0ABC12"], [], 0]);
  });
});
