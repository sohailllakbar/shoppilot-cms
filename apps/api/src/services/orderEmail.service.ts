import type { Types } from "mongoose";
import { env } from "../config/env.js";
import { OrderModel } from "../models/order.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { giftCardEmail, isEmailedReturnDecision, isEmailedStatus, newOrderAlertEmail, orderConfirmationEmail, orderStatusEmail, paymentAnswerEmail, returnDecisionEmail, type OrderEmailDetails } from "../utils/email-templates.js";
import { speaker, type Speaker } from "../utils/email-words.js";
import { isAmerican, localeOf } from "../utils/habits.js";
import { sendEmail } from "../utils/mailer.js";
import { roundMoney } from "../utils/money.js";
import { languageFor } from "../utils/shop-language.js";
import { shopUrlOf } from "../utils/shop-url.js";
import { safeTimeZone } from "../utils/timezone.js";
import { ownWordsIn } from "./ownWords.service.js";

export type ConfirmableOrder = Omit<OrderEmailDetails, "orderNumber"> & {
  _id: Types.ObjectId | string;
  storeId: Types.ObjectId | string;
  customerEmail: string;
  isGuest?: boolean;
  /** The one the shopper used, when it is not the first of the shop. */
  shopperLanguage?: string | null;
};

// New stores start with an example.com placeholder, which must never be shown or written to.
export const realAddress = (email?: string | null) => (email && !/@example\.com$/i.test(email) ? email : "");

const loadStore = async (storeId: Types.ObjectId | string, wanted?: string | null) => {
  const [settings, store] = await Promise.all([
    SettingsModel.findOne({}).select("storeName currencySymbol supportEmail storeEmail bankTransferDetails language secondLanguage timezone country").lean(),
    StoreModel.findById(storeId).select("name slug ownAddress")
  ]);
  if (!store) return null;
  const { language, prefix } = languageFor(settings, wanted);

  return {
    language,
    shopUrl: `${shopUrlOf(store)}${prefix}`,
    storeName: settings?.storeName || store.name,
    currency: settings?.currencySymbol || "Rs",
    supportEmail: realAddress(settings?.supportEmail),
    storeEmail: realAddress(settings?.storeEmail),
    bankDetails: settings?.bankTransferDetails?.trim() ?? "",
    timeZone: safeTimeZone(settings?.timezone),
    country: settings?.country ?? ""
  };
};

/** Same short number the storefront and the admin show. */
const shortNumber = (orderId: unknown) => `ORD-${String(orderId).slice(-6).toUpperCase()}`;
const trackingLink = (shopUrl: string, orderNumber: string) => ({ label: "Track your order" as const, url: `${shopUrl}/track-order?order=${orderNumber}` });

type NamedItem = { name: string; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> | null };

/** Knows the names of what was bought in the language of the shopper. */
const speakerFor = async ({ language, country }: { language: Speaker["language"]; country: string }, items: NamedItem[], labels: string[] = []) =>
  speaker(language, await ownWordsIn([...items.flatMap(({ name, selectedOptions }) => [name, name.replace(/ \(free gift\)$/, ""), ...(selectedOptions ?? []).flatMap(({ optionLabel, valueLabel }) => [optionLabel, valueLabel])]), ...labels], language), isAmerican(country));

const loadSender = async (order: ConfirmableOrder) => {
  const shop = await loadStore(order.storeId, order.shopperLanguage);
  if (!shop) return null;
  const { shopUrl, language: _, ...sender } = shop;
  const orderNumber = shortNumber(order._id);

  return {
    ...sender,
    speak: await speakerFor(shop, order.items, [...(order.discountLines ?? []), ...(order.taxLines ?? [])].map(({ label }) => label)),
    // A guest has no account page to look at.
    ordersLink: order.isGuest ? trackingLink(shopUrl, orderNumber) : { label: "View your orders" as const, url: `${shopUrl}/account` },
    order: { ...order, orderNumber }
  };
};

/** Somebody who ordered by phone may have given no email. */
const deliver = async (to: string, supportEmail: string, content: { subject: string; html: string; text: string }) =>
  to !== "" && sendEmail({ to, ...(supportEmail ? { replyTo: supportEmail } : {}), ...content });

/** Emails the shopper a copy of an order that has already been saved. Returns false when it could not be sent. */
export const sendOrderConfirmation = async (order: ConfirmableOrder) => {
  const details = await loadSender(order);
  return details ? deliver(order.customerEmail, details.supportEmail, orderConfirmationEmail(details)) : false;
};

/** Tells the shopper about a status they care about. "pending" and "processing" are internal steps and send nothing. */
export const sendOrderStatusUpdate = async (order: ConfirmableOrder & { status: string; source?: string | null; cameBack?: object | null }) => {
  if (order.source === "test" || !isEmailedStatus(order.status)) return false;
  const details = await loadSender(order);
  return details ? deliver(order.customerEmail, details.supportEmail, orderStatusEmail({ ...details, status: order.status, hasComeBack: Boolean(order.cameBack) })) : false;
};

/** Tells the shopper whether the money they wrote about is here. */
export const sendPaymentAnswer = async (payment: { orderId?: Types.ObjectId | null; amount: number; paymentReference?: string | null }, isHere: boolean) => {
  const order = payment.orderId ? await OrderModel.findById(payment.orderId).lean() : null;
  const details = order?.customerEmail ? await loadSender(order) : null;
  if (!order || !details) return false;
  const left = roundMoney(Math.max(0, order.totalAmount - (order.paidSoFar ?? 0)));
  const about = { orderNumber: details.order.orderNumber, amount: payment.amount, reference: payment.paymentReference ?? "", left, isLeftForCourier: order.paymentMethod === "cash_on_delivery" };
  return deliver(order.customerEmail, details.supportEmail, paymentAnswerEmail({ ...details, orderLink: details.ordersLink, payment: about, isHere }));
};

type DecidedReturn = {
  storeId: Types.ObjectId | string;
  orderId?: Types.ObjectId | string | null;
  customerEmail: string;
  requestNumber: string;
  requestType: string;
  requestStatus: string;
  rejectionReason?: string;
  refundedAmount: number;
  items: Array<{ name: string; quantity: number }>;
};

/** Tells the shopper that the shop has accepted, rejected or refunded a return. Other steps send nothing. */
export const sendReturnDecision = async (request: DecidedReturn, credits: Array<{ code: string; amount: number }> = []) => {
  if (!isEmailedReturnDecision(request.requestStatus)) return false;
  const order = request.orderId ? await OrderModel.findById(request.orderId).select("shopperLanguage").lean() : null;
  const shop = await loadStore(request.storeId, order?.shopperLanguage);
  if (!shop) return false;
  // The tracking page shows the request and works with or without an account.
  const orderLink = request.orderId ? trackingLink(shop.shopUrl, shortNumber(request.orderId)) : null;
  return deliver(request.customerEmail, shop.supportEmail, returnDecisionEmail({ ...shop, speak: await speakerFor(shop, request.items), orderLink, request, decision: request.requestStatus, credits }));
};

type EmailedCard = { storeId: Types.ObjectId | string; code: string; left: number; kind: string; message?: string | null; email: string; validUntil?: Date | null };

const dayIn = { ur: "ur-PK-u-nu-latn", ar: "ar-u-nu-latn" } as const;

/** Sends the code to the person it is for. The link opens the card in the store; the part after # never reaches a server. */
export const sendGiftCard = async (card: EmailedCard) => {
  const shop = await loadStore(card.storeId);
  if (!shop) return false;
  const until = card.validUntil ? new Intl.DateTimeFormat(shop.language === "en" ? localeOf(shop.country) : dayIn[shop.language], { day: "numeric", month: "long", year: "numeric", timeZone: shop.timeZone }).format(card.validUntil) : "";
  const about = { code: card.code, left: card.left, message: card.message?.trim() ?? "", isCredit: card.kind === "return" };
  return deliver(card.email, shop.supportEmail, giftCardEmail({ ...shop, speak: speaker(shop.language, undefined, isAmerican(shop.country)), card: about, until, url: `${shop.shopUrl}/gift-card#${card.code}` }));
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
  const content = newOrderAlertEmail({ ...details, isAmericanShop: isAmerican(details.country), order: { ...order, ...details.order }, orderUrl: `${env.adminUrl.replace(/\/+$/, "")}/orders/${order._id}` });

  // Replying goes straight to the shopper. One email each, so owners do not see each other's address.
  const results = await Promise.all(recipients.map((to) => sendEmail({ to, replyTo: order.customerEmail, ...content })));
  return results.some(Boolean);
};
