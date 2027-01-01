import { OrderModel } from "../models/order.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { refundFor, returnDeadline } from "../utils/return-window.js";
import { isSamePhone } from "../utils/phone-search.js";
import { rateCodeOf } from "../utils/rate-code.js";
import { createSystemNotification } from "./notification.service.js";
import { createReturnRequest } from "./return.service.js";
import type { RequestReturnInput, TrackOrderInput } from "../validations/order.validation.js";

const trackableDays = 180;

/** "ORD-ABC123", "#abc123" and "abc 123" all give "abc123"; anything else gives null. */
export const readOrderCode = (orderNumber: string) => {
  const code = orderNumber.replace(/^\s*#?\s*(ord)?/i, "").replace(/[\s-]/g, "").toLowerCase();
  return /^[a-f\d]{6}$/.test(code) ? code : null;
};

/** Never says which of the two was wrong, because order numbers are short enough to guess. */
export const findOrder = async ({ orderNumber, phone }: TrackOrderInput) => {
  const code = readOrderCode(orderNumber);
  const matches = code
    ? await OrderModel.find({
        createdAt: { $gte: new Date(Date.now() - trackableDays * 24 * 60 * 60 * 1000) },
        $expr: { $eq: [{ $substrBytes: [{ $toString: "$_id" }, 18, 6] }, code] }
      }).lean()
    : [];
  const order = matches.find((match) => isSamePhone(match.customerPhone, phone));
  if (!order) throw new ApiError(404, "We could not find this order. Please check the order number and the phone number you ordered with.");
  return order;
};

type FoundOrder = Awaited<ReturnType<typeof findOrder>>;

export const publicOrderNumber = (order: FoundOrder) => `ORD-${String(order._id).slice(-6).toUpperCase()}`;

// A request that ended without the item going back leaves the shopper free to ask again.
const endedWithoutReturn = ["rejected", "cancelled"];

const readReturns = async (order: FoundOrder) => {
  const [settings, requests] = await Promise.all([
    SettingsModel.findOne().select("returnDays currency").lean(),
    ReturnRequestModel.find({ orderId: order._id }).sort({ createdAt: -1 }).select("requestNumber requestType requestStatus rejectionReason createdAt").lean()
  ]);
  const deadline = returnDeadline(order, settings?.returnDays ?? 0);
  return {
    currency: settings?.currency,
    latest: requests[0] ?? null,
    deadline,
    canAsk: Boolean(deadline && deadline.getTime() > Date.now()) && requests.every((request) => endedWithoutReturn.includes(request.requestStatus))
  };
};

/**
 * For anybody who knows the order number and the phone it was placed with, so the answer leaves out
 * the address, the email and the name.
 */
export const trackOrder = async (input: TrackOrderInput) => {
  const order = await findOrder(input);
  const { latest, deadline, canAsk } = await readReturns(order);

  return {
    orderNumber: publicOrderNumber(order),
    status: order.status,
    statusHistory: order.statusHistory ?? [],
    tracking: { courier: order.tracking?.courier ?? "", number: order.tracking?.number ?? "", url: order.tracking?.url ?? "" },
    createdAt: order.createdAt,
    items: order.items.map(({ name, image, quantity, selectedOptions }) => ({ name, image, quantity, selectedOptions })),
    totalAmount: order.totalAmount,
    paidSoFar: order.paidSoFar ?? 0,
    askedInAdvance: order.askedInAdvance ?? 0,
    saysPaid: order.saysPaid ?? null,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    /** Ordered with a card, and the money is not there yet. */
    waitsForCard: Boolean(order.waitsForCard) && order.paymentStatus !== "paid" && order.status !== "cancelled",
    /** Opens the page where they say how the things are, once they have them. */
    rateCode: order.status === "delivered" ? rateCodeOf(String(order._id)) : "",
    returns: {
      canAsk,
      until: canAsk ? deadline : null,
      request: latest && {
        number: latest.requestNumber,
        type: latest.requestType,
        status: latest.requestStatus,
        rejectionReason: latest.requestStatus === "rejected" ? latest.rejectionReason : ""
      }
    }
  };
};

/** A shopper asks to send items back. The shop decides: nothing is refunded or restocked here. */
export const requestReturn = async (input: RequestReturnInput) => {
  const order = await findOrder(input);
  const { canAsk, currency } = await readReturns(order);
  if (!canAsk) throw new ApiError(409, "A return cannot be requested for this order. Please contact the store.");

  const items = input.items.map(({ index, quantity }) => {
    const line = order.items[index];
    if (!line || quantity > line.quantity) throw new ApiError(400, "Please check the items and how many you want to send back");
    // The prices come from the order, never from the shopper.
    const refund = input.requestType === "exchange" ? 0 : refundFor(order, { price: line.price, quantity });
    const options = (line.selectedOptions ?? []).map((option) => `${option.optionLabel}: ${option.valueLabel}`).join(", ");
    return {
      productId: String(line.product),
      variantId: line.variantId ?? "",
      name: options ? `${line.name} (${options})` : line.name,
      sku: line.sku ?? "",
      quantity,
      unitPrice: line.price,
      reason: "",
      condition: "unknown" as const,
      requestedRefundAmount: refund,
      approvedRefundAmount: 0,
      snapshot: { image: line.image ?? "" }
    };
  });

  const request = await createReturnRequest({
    requestPrefix: "RET",
    orderId: String(order._id),
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    requestType: input.requestType,
    reason: input.reason,
    reasonDetails: input.details,
    items,
    orderTotal: order.totalAmount,
    requestedRefundAmount: items.reduce((sum, item) => sum + item.requestedRefundAmount, 0),
    currency: currency || "PKR",
    refundMethod: null,
    attachments: [],
    customerNotes: ""
  });

  // The request is saved already, so a failed notice must not tell the shopper that it failed.
  try {
    await createSystemNotification({
      title: input.requestType === "exchange" ? "A customer wants an exchange" : "A customer wants to return an item",
      message: `${order.customerName} sent request ${request.requestNumber} for order ${publicOrderNumber(order)}.`,
      category: "order",
      actionUrl: `/returns/${request.id}`,
      actionLabel: "Open request",
      entityType: "order",
      entityId: String(order._id)
    });
  } catch (error) {
    logger.error("Failed to create return-request notification", { error: error instanceof Error ? error.message : String(error), requestId: request.id });
  }

  return { requestNumber: request.requestNumber };
};
