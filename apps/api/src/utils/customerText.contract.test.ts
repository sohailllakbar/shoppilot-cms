import { expect, it } from "vitest";
import { addressOf, customerAddress, greeting, ordersText } from "../../../admin/app/customers/customerText";

it("says in words what a person ordered", () => {
  expect(ordersText({ orders: 1, open: 0, cancelled: 0 })).toBe("1 order");
  expect(ordersText({ orders: 3, open: 1, cancelled: 2 })).toBe("3 orders, 1 still open, 2 cancelled");
  expect(ordersText({ orders: 0, open: 0, cancelled: 1 })).toBe("1 cancelled");
  expect(ordersText({ orders: 0, open: 0, cancelled: 0 })).toBe("Nothing bought yet");
});

it("greets a person by name, and never by an email address", () => {
  expect(greeting("Hira", "Demo")).toBe("Hello Hira, this is Demo. ");
  expect(greeting("a@b.com", "")).toBe("Hello, this is our store. ");
  expect(customerAddress({ key: "a+b@c.com" })).toBe("/customers/a%2Bb%40c.com");
  expect([addressOf({ customerEmail: "a@b.com", customerPhone: "0300 1234567" }), addressOf({ customerEmail: "", customerPhone: "+92 300 1234567" }), addressOf({ customerEmail: "", customerPhone: "" })]).toEqual(["/customers/a%40b.com", "/customers/3001234567", ""]);
});
