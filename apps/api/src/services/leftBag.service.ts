import { randomBytes } from "node:crypto";
import { requireStoreId } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { OrderModel } from "../models/order.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { signGuestToken } from "../utils/jwt.js";
import { roundMoney } from "../utils/money.js";
import { isSamePhone } from "../utils/phone-search.js";
import { readWhoSaidNo } from "./saidNo.service.js";
import type { BagContactInput, ListLeftBagsQuery } from "../validations/leftBag.validation.js";

const hour = 60 * 60 * 1000;
const day = 24 * hour;
/** Somebody may only have gone to look for their card, or for another size. */
const quietMs = hour;
/** After this the number is forgotten. */
const keepMs = 30 * day;
const mostBags = 100;

const isEnabled = async () => (await SettingsModel.findOne({}).select("bagRemindersEnabled").lean())?.bagRemindersEnabled === true;

/** Keeps who is at the checkout with their bag, when the shop uses this. The page tells them so. */
export const rememberShopper = async (userId: string, { customerName, customerPhone, customerEmail }: BagContactInput) => {
  if (!(await isEnabled())) return { saved: false };
  const cart = await CartModel.findOne({ user: userId }).select("+contact");
  if (!cart?.items.length) return { saved: false };
  cart.contact = { name: customerName, phone: customerPhone, email: customerEmail, code: cart.contact?.code || randomBytes(12).toString("base64url"), at: new Date() };
  await cart.save();
  return { saved: true };
};

/** The link in the message opens the same bag, also in another browser. Only a guest's: an account opens by signing in. */
export const openBagByCode = async (code: string) => {
  const cart = await CartModel.findOne({ "contact.code": code, "contact.at": { $gte: new Date(Date.now() - keepMs) }, expiresAt: { $exists: true } }).select("user items");
  if (!cart?.items.length) throw new ApiError(404, "This bag is not there any more");
  return { guestToken: signGuestToken({ guestId: String(cart.user), storeId: requireStoreId() }) };
};

const forgetOldOnes = () => CartModel.updateMany({ "contact.at": { $lt: new Date(Date.now() - keepMs) } }, { $set: { contact: null, remindedAt: null } }, { timestamps: false });

const readLeftBags = async () => {
  const now = Date.now();
  const bags = await CartModel.find({ "contact.at": { $gte: new Date(now - keepMs) }, "items.0": { $exists: true }, updatedAt: { $lte: new Date(now - quietMs) } })
    .select("+contact +remindedAt")
    .sort({ updatedAt: -1 })
    .limit(500)
    .lean();
  if (!bags.length) return [];

  // Some people start again on another device and order there. Nobody should write to them.
  const first = Math.min(...bags.map(({ contact }) => contact!.at.getTime()));
  const [orders, saidNo] = await Promise.all([OrderModel.find({ createdAt: { $gte: new Date(first) }, status: { $ne: "cancelled" } }).select("customerEmail customerPhone createdAt").lean(), readWhoSaidNo()]);
  return bags.filter(({ contact }) => !saidNo({ customerEmail: contact!.email, customerPhone: contact!.phone }) && !orders.some((order) => order.createdAt >= contact!.at && (isSamePhone(order.customerPhone, contact!.phone) || (contact!.email && order.customerEmail === contact!.email))));
};

const readBroughtBack = async () => {
  const [found] = await OrderModel.aggregate<{ orders: number; total: number }>([
    { $match: { broughtBack: true, status: { $ne: "cancelled" }, createdAt: { $gte: new Date(Date.now() - keepMs) } } },
    { $group: { _id: null, orders: { $sum: 1 }, total: { $sum: "$totalAmount" } } }
  ]);
  return { orders: found?.orders ?? 0, total: roundMoney(found?.total ?? 0) };
};

export const listLeftBags = async ({ folder }: ListLeftBagsQuery) => {
  await forgetOldOnes();
  const [enabled, all, broughtBack] = await Promise.all([isEnabled(), readLeftBags(), readBroughtBack()]);
  const written = all.filter(({ remindedAt }) => remindedAt);
  const open = all.filter(({ remindedAt }) => !remindedAt);
  return {
    isEnabled: enabled,
    folders: { open: open.length, written: written.length },
    /** Orders of the last 30 days that came after a message. */
    broughtBack,
    bags: (folder === "written" ? written : open).slice(0, mostBags).map(({ _id, contact, items, subtotal, updatedAt, remindedAt, expiresAt }) => ({
      _id,
      customerName: contact!.name,
      customerPhone: contact!.phone,
      customerEmail: contact!.email,
      /** Opens this bag from a link. Empty for somebody with an account, who signs in. */
      code: expiresAt ? contact!.code : "",
      items: items.map(({ product, name, image, quantity, selectedOptions }) => ({ product, name, image, quantity, selectedOptions })),
      total: subtotal,
      leftAt: updatedAt,
      remindedAt: remindedAt ?? null
    }))
  };
};

/** One message for one bag. Whoever of the team is second hears that somebody wrote already. */
export const markBagWritten = async (id: string, isWritten: boolean) => {
  const { matchedCount } = await CartModel.updateOne({ _id: id, "contact.at": { $exists: true }, ...(isWritten ? { remindedAt: null } : {}) }, { $set: { remindedAt: isWritten ? new Date() : null } }, { timestamps: false });
  if (matchedCount) return;
  if (await CartModel.exists({ _id: id, "contact.at": { $exists: true } })) throw new ApiError(409, "Somebody of your team wrote to this person already");
  throw new ApiError(404, "This bag is not there any more");
};

/** For somebody who does not want a message: the bag stays theirs, only the number is forgotten. */
export const forgetBagContact = async (id: string) => {
  const { matchedCount } = await CartModel.updateOne({ _id: id, "contact.at": { $exists: true } }, { $set: { contact: null, remindedAt: null } }, { timestamps: false });
  if (!matchedCount) throw new ApiError(404, "This bag is not there any more");
};
