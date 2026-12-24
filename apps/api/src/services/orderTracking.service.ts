import { OrderModel } from "../models/order.model.js";
import { ApiError } from "../utils/api-error.js";
import type { TrackOrderInput } from "../validations/order.validation.js";

const trackableDays = 180;

/** The last ten digits, so 0300 1234567 and +92 300 1234567 are the same phone. */
export const comparablePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export const isSamePhone = (a: string, b: string) => comparablePhone(a).length >= 7 && comparablePhone(a) === comparablePhone(b);

/** "ORD-ABC123", "#abc123" and "abc 123" all give "abc123"; anything else gives null. */
export const readOrderCode = (orderNumber: string) => {
  const code = orderNumber.replace(/^\s*#?\s*(ord)?/i, "").replace(/[\s-]/g, "").toLowerCase();
  return /^[a-f\d]{6}$/.test(code) ? code : null;
};

/**
 * For anybody who knows the order number and the phone it was placed with. Order numbers are short, so
 * the answer leaves out the address, the email and the name, and never says which of the two was wrong.
 */
export const trackOrder = async ({ orderNumber, phone }: TrackOrderInput) => {
  const code = readOrderCode(orderNumber);
  const matches = code
    ? await OrderModel.find({
        createdAt: { $gte: new Date(Date.now() - trackableDays * 24 * 60 * 60 * 1000) },
        $expr: { $eq: [{ $substrBytes: [{ $toString: "$_id" }, 18, 6] }, code] }
      }).lean()
    : [];
  const order = matches.find((match) => isSamePhone(match.customerPhone, phone));
  if (!order) throw new ApiError(404, "We could not find this order. Please check the order number and the phone number you ordered with.");

  return {
    orderNumber: `ORD-${code!.toUpperCase()}`,
    status: order.status,
    statusHistory: order.statusHistory ?? [],
    tracking: { courier: order.tracking?.courier ?? "", number: order.tracking?.number ?? "", url: order.tracking?.url ?? "" },
    createdAt: order.createdAt,
    items: order.items.map(({ name, image, quantity, selectedOptions }) => ({ name, image, quantity, selectedOptions })),
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus
  };
};
