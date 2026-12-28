import { describe, expect, it } from "vitest";
import { takeByHandSchema } from "../validations/orderByHand.validation.js";
import { splitAddress } from "./person.js";

describe("splitAddress", () => {
  it("knows the city of a new order, and finds it in an old one", () => {
    expect(splitAddress("House 5, Street 2, Lahore", "Lahore")).toEqual({ address: "House 5, Street 2", city: "Lahore" });
    expect(splitAddress("House 5, Street 2, lahore", "Lahore")).toEqual({ address: "House 5, Street 2", city: "Lahore" });
    expect(splitAddress("House 5, Street 2, D.G. Khan")).toEqual({ address: "House 5, Street 2", city: "D.G. Khan" });
    expect(splitAddress("Haus 7, Köln")).toEqual({ address: "Haus 7", city: "Köln" });
  });

  it("does not take a house number or a street for a city", () => {
    expect(splitAddress("Lahore, House 5")).toEqual({ address: "Lahore, House 5", city: "" });
    expect(splitAddress("House 5 Street 2")).toEqual({ address: "House 5 Street 2", city: "" });
    expect(splitAddress("")).toEqual({ address: "", city: "" });
    expect(splitAddress("House 5", "Lahore")).toEqual({ address: "House 5", city: "Lahore" });
  });
});

describe("what an order by hand needs", () => {
  const item = { product: "a".repeat(24), quantity: 1 };
  const base = { ticket: "4fd4a1c2-6c0e-4a5b-9d7a-0a0a0a0a0a0a", items: [item], paymentMethod: "cash_on_delivery" };
  const problems = (body: object) => {
    const answer = takeByHandSchema.safeParse({ body });
    return answer.success ? [] : answer.error.issues.map(({ path }) => path.at(-1));
  };

  it("is a name, a phone and an address for a parcel, and nothing of that at the counter", () => {
    expect(problems({ ...base, from: "whatsapp", customerName: "Hina", customerPhone: "0300 1234567", shippingAddress: "House 5" })).toEqual([]);
    expect(problems({ ...base, from: "phone" })).toEqual(["customerName", "customerPhone", "shippingAddress"]);
    expect(problems({ ...base, from: "phone", customerName: "Hina", customerPhone: "0300", shippingAddress: "House 5" })).toEqual(["customerPhone"]);
    expect(problems({ ...base, from: "counter", paymentMethod: "cash" })).toEqual([]);
  });

  it("never needs an email, but a wrong one is said", () => {
    expect(problems({ ...base, from: "counter", customerEmail: "" })).toEqual([]);
    expect(problems({ ...base, from: "counter", customerEmail: "hina@" })).toEqual(["customerEmail"]);
  });

  it("has products, a known place it came from, and never less than nothing off", () => {
    expect(problems({ ...base, from: "counter", items: [] })).toEqual(["items"]);
    expect(problems({ ...base, from: "storefront" })).toContain("from");
    expect(problems({ ...base, from: "counter", less: -5 })).toEqual(["less"]);
    expect(problems({ ...base, from: "counter", ticket: "1" })).toEqual(["ticket"]);
  });
});
