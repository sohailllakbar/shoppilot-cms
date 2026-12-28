import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { OrderModel } from "../models/order.model.js";
import type { CustomersFileQuery, OrdersFileQuery } from "../validations/shopFiles.validation.js";
import { notTestOrderFilter } from "./analytics.service.js";
import { listEverybody } from "./customer.service.js";
import { withStoreDays } from "./storeDays.service.js";

// What the owner takes along as a spreadsheet, a part at a time. The admin writes the file (files/page.tsx there).

const ordersAtOnce = 1000;
const peopleAtOnce = 5000;

/** Without what only the shop's own computer needs. */
const orderFields = "customerName customerEmail customerPhone shippingAddress city deliveryNote items.name items.sku items.variantTitle items.price items.quantity items.total subtotal deliveryFee discount couponCode taxTotal totalAmount paidSoFar credits.card credits.end credits.amount credits.why refundedAmount paymentMethod paymentStatus status cameBack.at tracking source createdAt";

export const listOrdersForFile = async ({ from, to, after }: OrdersFileQuery) => {
  const { startDate, endDate } = await withStoreDays({ startDate: from ?? null, endDate: to ?? null });
  const orders = await OrderModel.find({
    ...notTestOrderFilter,
    ...(startDate || endDate ? { createdAt: { ...(startDate ? { $gte: startDate } : {}), ...(endDate ? { $lte: endDate } : {}) } } : {}),
    ...(after ? { _id: { $gt: after } } : {})
  })
    .sort({ _id: 1 })
    .limit(ordersAtOnce)
    .select(orderFields)
    .lean();
  return { orders, next: orders.length === ordersAtOnce ? String(orders.at(-1)!._id) : null };
};

export const listCustomersForFile = async ({ page }: CustomersFileQuery) => {
  const customers = await listEverybody(page, peopleAtOnce);
  const notes = await CustomerProfileModel.find({ email: { $in: customers.map(({ key }) => key) }, internalNotes: { $nin: ["", null] } }).select("email internalNotes").lean();
  const noteOf = new Map(notes.map(({ email, internalNotes }) => [email, internalNotes ?? ""]));
  return { customers: customers.map((person) => ({ ...person, notes: noteOf.get(person.key) ?? "" })), next: customers.length === peopleAtOnce ? page + 1 : null };
};
