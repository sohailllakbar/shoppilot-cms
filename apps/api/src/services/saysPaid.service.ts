import type { Types } from "mongoose";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { priceText } from "../utils/habits.js";
import { roundMoney } from "../utils/money.js";
import { bookedAs, sameReference } from "../utils/pay-to.js";
import type { SayPaidInput } from "../validations/order.validation.js";
import { createSystemNotification } from "./notification.service.js";
import { findOrder, publicOrderNumber } from "./orderTracking.service.js";
import { createPaymentOfOrder, shopperSource } from "./payment.service.js";

/** One transfer pays one order. A number that stands on another order is a mistake, or a trick. */
const findOtherOrder = async (orderId: Types.ObjectId, reference: string) => {
  const same = sameReference(reference);
  const other = same && (await PaymentTransactionModel.findOne({ orderId: { $nin: [orderId, null] }, paymentReference: same, paymentStatus: { $nin: ["failed", "cancelled"] } }).select("orderId").lean());
  return other ? `ORD-${String(other.orderId).slice(-6).toUpperCase()}` : "";
};

/**
 * "I have sent the money", from the page of an order. It proves nothing: the payment waits under "To check" until
 * somebody has looked in the account. A second word before that corrects the first one.
 */
export const sayPaid = async (input: SayPaidInput) => {
  const order = await findOrder(input);
  if (order.status === "cancelled" || !["unpaid", "failed"].includes(order.paymentStatus)) throw new ApiError(409, "This order does not wait for money. Please open the page again.");

  const [settings, usedFor] = await Promise.all([SettingsModel.findOne({}).select("payTo currencySymbol").lean(), findOtherOrder(order._id, input.reference)]);
  const account = settings?.payTo?.find(({ number }) => number === input.payTo);
  const amount = roundMoney(input.amount);
  const says = { at: new Date(), amount, reference: input.reference, payTo: account?.name ?? "", state: "waiting" as const };
  const about = { source: shopperSource, payTo: account ? `${account.name}, ${account.number}` : "", usedFor };

  // Taking the turn first: two taps at the same moment are one payment.
  const isFirst = await OrderModel.findOneAndUpdate({ _id: order._id, "saysPaid.state": { $ne: "waiting" } }, { saysPaid: says });
  if (!isFirst) {
    const corrected = await PaymentTransactionModel.findOneAndUpdate(
      { orderId: order._id, paymentStatus: "pending", "metadata.source": shopperSource },
      { amount, paymentReference: input.reference, ...bookedAs(account), "metadata.payTo": about.payTo, "metadata.usedFor": usedFor }
    );
    if (corrected) await OrderModel.updateOne({ _id: order._id, "saysPaid.state": "waiting" }, { saysPaid: says });
    return says;
  }

  try {
    await createPaymentOfOrder(order, { amount, ...bookedAs(account), paymentStatus: "pending", paymentReference: input.reference, internalNotes: "", metadata: about }, null);
  } catch (error) {
    await OrderModel.updateOne({ _id: order._id }, order.saysPaid ? { saysPaid: order.saysPaid } : { $unset: { saysPaid: 1 } });
    throw error;
  }
  await createSystemNotification({
    title: "Somebody says they have paid",
    message: `${order.customerName}: ${priceText(settings?.currencySymbol || "Rs", amount)} for ${publicOrderNumber(order)}. Please look in your account.`,
    category: "payment",
    type: "info",
    actionUrl: `/orders/${String(order._id)}`,
    actionLabel: "Look at the order",
    entityType: "order",
    entityId: String(order._id)
  });
  return says;
};
