import type { Types } from "mongoose";
import { OrderModel } from "../models/order.model.js";
import { comparablePhone, isSamePhone, phonePattern } from "../utils/phone-search.js";

type Asked = { _id: Types.ObjectId; status: string; customerEmail?: string | null; customerPhone?: string | null };

/** Only while something can still be done about it: afterwards the sign would just be a stain on somebody. */
const openStatuses = ["pending", "confirmed", "processing"];

/**
 * How many parcels came back from the same person before, for each of these orders that is not sent yet. The same
 * email or the same phone is the same person. Only the shop sees it, and it stops nobody from ordering.
 */
export const cameBackBefore = async (orders: Asked[]) => {
  const open = orders.filter(({ status }) => openStatuses.includes(status));
  const emails = [...new Set(open.flatMap(({ customerEmail }) => customerEmail || []))];
  const phones = [...new Set(open.map(({ customerPhone }) => comparablePhone(customerPhone ?? "")).filter((phone) => phone.length >= 7))].map((phone) => phonePattern(phone)!);
  const counts = new Map<string, number>();
  if (!emails.length && !phones.length) return counts;

  const back = await OrderModel.find({
    "cameBack.at": { $exists: true },
    source: { $ne: "test" },
    $or: [...(emails.length ? [{ customerEmail: { $in: emails } }] : []), ...phones.map((customerPhone) => ({ customerPhone }))]
  }).select("customerEmail customerPhone").lean();
  for (const order of open) {
    const count = back.filter((each) => !each._id.equals(order._id) && ((order.customerEmail && each.customerEmail === order.customerEmail) || isSamePhone(each.customerPhone ?? "", order.customerPhone ?? ""))).length;
    if (count) counts.set(String(order._id), count);
  }
  return counts;
};
