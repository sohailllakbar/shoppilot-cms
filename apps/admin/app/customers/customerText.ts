import type { Customer } from "./types";

export const customerAddress = (email: string) => `/customers/${encodeURIComponent(email)}`;

/** "3 orders, 1 still open" */
export const ordersText = ({ orders, open, cancelled }: Pick<Customer, "orders" | "open" | "cancelled">) =>
  [
    orders ? `${orders} ${orders === 1 ? "order" : "orders"}` : cancelled ? "" : "Nothing bought yet",
    orders && open ? `${open} still open` : "",
    cancelled ? `${cancelled} cancelled` : ""
  ].filter(Boolean).join(", ");

/** The start of a WhatsApp message. The owner writes the rest. */
export const greeting = (name: string, storeName?: string) => `Hello ${name.includes("@") ? "" : name}`.trimEnd() + `, this is ${storeName || "our store"}. `;
