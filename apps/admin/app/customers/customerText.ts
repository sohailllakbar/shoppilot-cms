import type { ShopLanguage } from "@shoppilot/shared";
import { say } from "@shoppilot/shared";
import { sayIn } from "../lib/shopperWords";
import type { Customer } from "./types";

/** The page of a customer: by the email, or by the digits of the phone. */
export const customerAddress = ({ key }: Pick<Customer, "key">) => `/customers/${encodeURIComponent(key)}`;

/** The same from a record that only knows how to reach them. Empty for a sale to nobody the shop knows. */
export const addressOf = ({ customerEmail, customerPhone }: { customerEmail: string; customerPhone: string }) => {
  const digits = customerPhone.replace(/\D/g, "").slice(-10);
  const key = customerEmail || (digits.length >= 7 ? digits : "");
  return key ? customerAddress({ key }) : "";
};

/** "3 orders, 1 still open" */
export const ordersText = ({ orders, open, cancelled, cameBack = 0 }: Pick<Customer, "orders" | "open" | "cancelled" | "cameBack">) =>
  [
    orders ? `${orders} ${orders === 1 ? "order" : "orders"}` : cancelled ? "" : "Nothing bought yet",
    orders && open ? `${open} still open` : "",
    cancelled > cameBack ? say`${cancelled - cameBack} cancelled` : "",
    cameBack ? `${cameBack} came back` : ""
  ].filter(Boolean).join(", ");

/** The start of a WhatsApp message. The owner writes the rest. */
export const greeting = (name: string, storeName = "", language?: ShopLanguage) => {
  const say = sayIn(language);
  const store = storeName || "our store";
  return `${name && !name.includes("@") ? say("Hello {name}, this is {store}.", { name, store }) : say("Hello, this is {store}.", { store })} `;
};
