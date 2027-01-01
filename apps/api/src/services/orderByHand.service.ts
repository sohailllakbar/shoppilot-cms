import mongoose, { type HydratedDocument, type Types } from "mongoose";
import { OrderModel, type Order } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { UserModel, type StaffTier } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { availablePaymentMethods } from "../utils/payment-methods.js";
import { tierCan } from "../utils/permissions.js";
import { ordersOfSomebody, personKey, splitAddress } from "../utils/person.js";
import { comparablePhone, phonePattern } from "../utils/phone-search.js";
import { escapeRegex } from "../utils/search.js";
import { takeTurns } from "../utils/take-turns.js";
import type { QuoteByHandInput, TakeByHandInput } from "../validations/orderByHand.validation.js";
import { notTestOrderFilter } from "./analytics.service.js";
import { addressForOrder, assertDeliveryAllowed, buildCheckoutItems, tellAboutLowStock, totalsWithCredit, wantedBy, writeOrder, type BagLine, type ByHand } from "./checkout.service.js";
import { rememberCostsLater } from "./costs.service.js";
import { sendOrderConfirmation } from "./orderEmail.service.js";
import { markOrderAsPaid } from "./payment.service.js";

/**
 * Orders that somebody in the shop writes down: from WhatsApp, the phone, a message, or at the counter.
 * Prices, offers, delivery, taxes and stock come from the same code as in the store.
 */

type Staff = { userId: string; staffTier: StaffTier | null };

const linesOf = ({ items }: QuoteByHandInput): BagLine[] => items.map(({ selectedVariantId, ...line }) => ({ ...line, variantId: selectedVariantId }));
const byHandOf = ({ from, less, lessReason }: QuoteByHandInput): ByHand => ({ isCounter: from === "counter", less, lessReason });
const moneyOf = ({ country, region, city, couponCode, giftCodes, paymentMethod, customerEmail, customerPhone }: QuoteByHandInput) => ({ country, region, city, couponCode, giftCodes, paymentMethod, customerEmail, customerPhone, gift: null });

const assertRealProducts = async (ids: Types.ObjectId[]) => {
  const sample = await ProductModel.findOne({ _id: { $in: ids }, isSample: true }).select("name").lean();
  if (sample) throw new ApiError(409, `“${sample.name}” is only a sample. Add your own products first.`);
};

export const quoteOrderByHand = async (input: QuoteByHandInput) => {
  const bought = await buildCheckoutItems(linesOf(input));
  const totals = await totalsWithCredit(bought, moneyOf(input), null, byHandOf(input));
  const { delivery, freeGift } = totals;
  const noCash = totals.paymentMethod === "cash_on_delivery" && !delivery.cashOnDelivery;

  return {
    items: bought.map(({ name, image, price, quantity, total, selectedOptions }) => ({ name, image, price, quantity, total, selectedOptions })),
    freeGift: freeGift ? { name: freeGift.name, image: freeGift.image } : null,
    subtotal: totals.subtotal,
    discount: totals.discount,
    discountLines: totals.discountLines,
    deliveryFee: totals.deliveryFee,
    estimatedDays: delivery.estimatedDays,
    taxLines: totals.tax.lines,
    /** Taxes that come on top once the state is there. */
    taxWaiting: totals.tax.waiting,
    totalAmount: totals.totalAmount,
    credits: totals.credits.map(({ end, amount, left }) => ({ end, amount, left })),
    toPay: totals.toPay,
    countries: totals.countries,
    cities: totals.deliveryCities,
    /** The fields an address has in the country that was asked for. */
    address: totals.addressForm,
    cityNeeded: totals.cityNeeded,
    /** Why it cannot be sent like this. Empty when it can. */
    problem: delivery.problem || (noCash ? `Cash on delivery is not available in ${totals.place}. Please choose another way to pay.` : "")
  };
};

/** Somebody without an email is the person who gave this phone before, or else the phone itself. */
const personOf = async (phone: string) => {
  const key = comparablePhone(phone);
  if (key.length < 7) return undefined;
  const before = await OrderModel.findOne({ customerPhone: phonePattern(key)! }).sort({ createdAt: -1 }).select("customerEmail person").lean();
  return before?.customerEmail || before?.person || key;
};


export const takeOrderByHand = async (input: TakeByHandInput, { userId, staffTier }: Staff) => {
  const isCounter = input.from === "counter";
  if (!tierCan(staffTier, "orders", "manage") && (input.less > 0 || (input.isPaid && !isCounter))) {
    throw new ApiError(403, "Only the owner or a manager can give something off, or say that money has arrived");
  }
  const findTicket = () => OrderModel.findOne({ ticket: input.ticket });
  const already = await findTicket();
  if (already) return already;

  const [settings, staff, person] = await Promise.all([SettingsModel.findOne({}).lean(), UserModel.findById(userId).select("name").lean(), input.customerEmail ? undefined : personOf(input.customerPhone)]);
  if (isCounter ? input.paymentMethod === "cash_on_delivery" : !availablePaymentMethods(settings).includes(input.paymentMethod)) throw new ApiError(400, "Please choose another way to pay");

  const status = isCounter ? "delivered" : "confirmed";
  const things = await wantedBy(input.items.map(({ product }) => product), input);
  const session = await mongoose.startSession();
  let written: Awaited<ReturnType<typeof writeOrder>> | null = null;
  try {
    const writeAll = async () => {
      const bought = await buildCheckoutItems(linesOf(input), session);
      await assertRealProducts(bought.map(({ product }) => product));
      const totals = await totalsWithCredit(bought, moneyOf(input), null, byHandOf(input), session);
      assertDeliveryAllowed(totals, { ...input, gift: null });
      written = await writeOrder(
        bought,
        totals,
        { ...input, customerName: input.customerName || "At the counter" },
        isCounter ? null : addressForOrder(totals, input),
        { customer: null, isGuest: true, source: input.from, takenBy: { user: new mongoose.Types.ObjectId(userId), name: staff?.name ?? "" }, ticket: input.ticket, status, statusHistory: [{ status, at: new Date() }], ...(person ? { person } : {}) } as Partial<Order>,
        session
      );
    };
    await takeTurns(things, () => session.withTransaction(writeAll));
  } catch (error) {
    // Two taps at the same moment: the other one was quicker, and may have taken the last piece for this very order.
    const twin = await findTicket();
    if (twin) return twin;
    throw error;
  } finally {
    await session.endSession();
  }

  const { order, lowStock } = written as unknown as { order: HydratedDocument<Order>; lowStock: Parameters<typeof tellAboutLowStock>[0] };
  rememberCostsLater(order);
  if (order.customerEmail) {
    void sendOrderConfirmation(order.toObject()).catch((error: unknown) => logger.error("Failed to send order confirmation", { error: error instanceof Error ? error.message : String(error), orderId: order.id }));
  }
  await tellAboutLowStock(lowStock);
  if ((!isCounter && !input.isPaid) || order.paymentStatus === "paid") return order;
  try {
    return (await markOrderAsPaid(order.id, { paymentReference: "" }, userId)) ?? order;
  } catch (error) {
    // The order is there and the stock is right. The order page still has the button for the money.
    logger.error("Failed to record the money of an order by hand", { error: error instanceof Error ? error.message : String(error), orderId: order.id });
    return order;
  }
};

const mostPeople = 6;

type Parcel = { shippingAddress: string; street?: string; country?: string; city?: string; region?: string; postcode?: string; addressCode?: string };

/** Older orders only have the whole address, so the city is cut off its end. */
const lastParcel = ({ shippingAddress = "", street, country = "", city = "", region = "", postcode = "", addressCode = "" }: Partial<Parcel> = {}) =>
  street ? { address: street, country, city, region, postcode, addressCode } : { ...splitAddress(shippingAddress, city), country: "", region: "", postcode: "", addressCode: "" };

/** People who ordered before, by a part of the name, the phone or the email, with where the last parcel went. */
export const findPeople = async (search: string) => {
  const words = new RegExp(escapeRegex(search), "i");
  const phone = phonePattern(search);
  const rows = await OrderModel.aggregate<{ _id: string; name: string; phone: string; email: string; orders: number; cameBack: number; lastOrderAt: Date; parcel?: Parcel }>([
    { $match: { ...notTestOrderFilter, $and: [ordersOfSomebody, { $or: [{ customerName: words }, { customerEmail: words }, ...(phone ? [{ customerPhone: phone }] : [])] }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: personKey,
        name: { $first: "$customerName" },
        phone: { $first: "$customerPhone" },
        email: { $max: "$customerEmail" },
        // A sale at the counter has no address, so the newest one that has one.
        parcels: { $push: { $cond: [{ $gt: ["$shippingAddress", ""] }, { shippingAddress: "$shippingAddress", street: "$street", country: "$country", city: "$city", region: "$region", postcode: "$postcode", addressCode: "$addressCode" }, "$$REMOVE"] } },
        orders: { $sum: 1 },
        cameBack: { $sum: { $cond: [{ $gt: ["$cameBack.at", null] }, 1, 0] } },
        lastOrderAt: { $first: "$createdAt" }
      }
    },
    { $sort: { lastOrderAt: -1, _id: 1 } },
    { $limit: mostPeople },
    { $set: { parcel: { $first: "$parcels" } } },
    { $project: { name: 1, phone: 1, email: 1, orders: 1, cameBack: 1, lastOrderAt: 1, parcel: 1 } }
  ]);

  return rows.map(({ _id, parcel, ...person }) => ({ key: _id, ...person, ...lastParcel(parcel) }));
};
