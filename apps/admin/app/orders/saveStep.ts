import { ask } from "../components/AskWindow";
import { apiFetch } from "../lib/api";
import { orderNumber, toCollect } from "./steps";
import type { Order, OrderDetailResponse, OrderStatus, Tracking } from "./types";

/** Moves an order on, or writes down that its money is there. Answers with the order as it is now. */
export const saveStep = async (order: Order, to: OrderStatus | "paid", tracking?: Tracking, paymentReference = "") => {
  const [path, body] = to === "paid" ? ["mark-paid", { paymentReference }] : ["status", { status: to, ...(tracking ? { tracking } : {}) }];
  const { data } = await apiFetch<OrderDetailResponse>(`/api/orders/${order._id}/${path}`, { method: "PATCH", body: JSON.stringify(body) });
  if (!data?.order) throw new Error("The store sent an empty answer. Please look at the order again.");
  return data.order;
};

/** Money is counted in the reports, so this is the one step that asks first. */
export const askForMoney = (orders: Order[], formatMoney: (amount: number) => string) => {
  const total = formatMoney(orders.reduce((sum, order) => sum + toCollect(order), 0));
  const from = orders.length === 1 ? `From ${orders[0]!.customerName}, for ${orderNumber(orders[0]!)}. The order is` : `For ${orders.length} orders. They are all`;
  return ask({ title: `Have you received ${total}?`, text: `${from} then marked as paid. You can undo this on the page of the order.`, yes: "Yes, I have the money", no: "Not yet" });
};
