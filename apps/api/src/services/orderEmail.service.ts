import type { Types } from "mongoose";
import { env } from "../config/env.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { isEmailedStatus, newOrderAlertEmail, orderConfirmationEmail, orderStatusEmail, type OrderEmailDetails } from "../utils/email-templates.js";
import { sendEmail } from "../utils/mailer.js";

export type ConfirmableOrder = Omit<OrderEmailDetails, "orderNumber"> & {
  _id: Types.ObjectId | string;
  storeId: Types.ObjectId | string;
  customerEmail: string;
  isGuest?: boolean;
};

// New stores start with an example.com placeholder, which must never be shown or written to.
export const realAddress = (email?: string | null) => (email && !/@example\.com$/i.test(email) ? email : "");

const loadSender = async (order: ConfirmableOrder) => {
  const [settings, store] = await Promise.all([
    SettingsModel.findOne({}).select("storeName currencySymbol supportEmail storeEmail bankTransferDetails").lean(),
    StoreModel.findById(order.storeId).select("name slug")
  ]);
  if (!store) return null;
  const shopUrl = env.storefrontUrl.replace("{slug}", store.slug).replace(/\/+$/, "");
  // Same short number the storefront and the admin show.
  const orderNumber = `ORD-${String(order._id).slice(-6).toUpperCase()}`;

  return {
    storeName: settings?.storeName || store.name,
    currency: settings?.currencySymbol || "Rs",
    supportEmail: realAddress(settings?.supportEmail),
    storeEmail: realAddress(settings?.storeEmail),
    bankDetails: settings?.bankTransferDetails?.trim() ?? "",
    // A guest has no account page to look at.
    ordersLink: order.isGuest ? { label: "Track your order", url: `${shopUrl}/track-order?order=${orderNumber}` } : { label: "View your orders", url: `${shopUrl}/account` },
    order: { ...order, orderNumber }
  };
};

const deliver = (to: string, supportEmail: string, content: { subject: string; html: string; text: string }) =>
  sendEmail({ to, ...(supportEmail ? { replyTo: supportEmail } : {}), ...content });

/** Emails the shopper a copy of an order that has already been saved. Returns false when it could not be sent. */
export const sendOrderConfirmation = async (order: ConfirmableOrder) => {
  const details = await loadSender(order);
  return details ? deliver(order.customerEmail, details.supportEmail, orderConfirmationEmail(details)) : false;
};

/** Tells the shopper about a status they care about. "pending" and "processing" are internal steps and send nothing. */
export const sendOrderStatusUpdate = async (order: ConfirmableOrder & { status: string; source?: string | null }) => {
  if (order.source === "test" || !isEmailedStatus(order.status)) return false;
  const details = await loadSender(order);
  return details ? deliver(order.customerEmail, details.supportEmail, orderStatusEmail({ ...details, status: order.status })) : false;
};

/**
 * Tells the shop that a customer has just ordered. Goes to the store email from Settings, or to the
 * owner accounts while that is not filled in, so a new shop never misses its first order.
 */
export const sendNewOrderAlert = async (order: ConfirmableOrder & { customerName: string; customerPhone: string }) => {
  const details = await loadSender(order);
  if (!details) return false;

  const recipients = details.storeEmail
    ? [details.storeEmail]
    : (await UserModel.find({ storeId: order.storeId, role: { $in: ["super_admin", "store_admin"] }, staffTier: "owner", isActive: true }).select("email").lean()).map((owner) => owner.email);
  const content = newOrderAlertEmail({ ...details, order: { ...order, ...details.order }, orderUrl: `${env.adminUrl.replace(/\/+$/, "")}/orders/${order._id}` });

  // Replying goes straight to the shopper. One email each, so owners do not see each other's address.
  const results = await Promise.all(recipients.map((to) => sendEmail({ to, replyTo: order.customerEmail, ...content })));
  return results.some(Boolean);
};
