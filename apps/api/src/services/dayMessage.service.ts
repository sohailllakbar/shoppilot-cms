import type { QueryFilter, Types } from "mongoose";
import { OrderModel, type Order } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { askAgainDays, dayMs, dueMessages, emptyOn, firstDayMessageRules, staysDays, type DayMessageRules, type DueMessage, type Parcel } from "../utils/day-messages.js";
import { comparablePhone, isSamePhone } from "../utils/phone-search.js";
import { rateCodeOf } from "../utils/rate-code.js";
import type { ListDayMessagesQuery, MarkDayMessageInput } from "../validations/dayMessage.validation.js";
import { notTestOrderFilter } from "./analytics.service.js";
import { readWhoSaidNo, sayNo } from "./saidNo.service.js";

/** Nothing in a shop lasts longer than this, and older orders are not looked at. */
const lookBackDays = 400;
const mostParcels = 500;
const mostShown = 100;
const writtenDays = 30;

const fields = "customerName customerPhone customerEmail person items.product items.name items.image items.quantity items.selectedOptions statusHistory dayMessages";
type Found = Pick<Order, "_id" | "customerName" | "customerPhone" | "customerEmail" | "person" | "items" | "statusHistory" | "dayMessages">;

const daysAgo = (days: number, now: Date) => new Date(now.getTime() - days * dayMs);
const deliveredOn = ({ statusHistory }: Pick<Found, "statusHistory">) => [...(statusHistory ?? [])].reverse().find(({ status }) => status === "delivered")?.at;

export const readDayMessageRules = async (): Promise<DayMessageRules> => {
  const settings = await SettingsModel.findOne({}).select("dayMessages").lean();
  return { ...firstDayMessageRules, ...settings?.dayMessages };
};

/** The parcels somebody could be written about: delivered, kept, and with a phone. */
const readParcels = async (rules: DayMessageRules, runningOut: Types.ObjectId[], now: Date): Promise<Found[]> => {
  const delivered = { status: "delivered", paymentStatus: { $ne: "refunded" }, customerPhone: { $gt: "" }, ...notTestOrderFilter } satisfies QueryFilter<Order>;
  const lately = Math.max(rules.reviewAfterDays, 1) + staysDays;
  const [fresh, used] = await Promise.all([
    rules.review || rules.thanks ? OrderModel.find({ ...delivered, statusHistory: { $elemMatch: { status: "delivered", at: { $gte: daysAgo(lately, now) } } } }).select(fields).sort({ createdAt: -1 }).limit(mostParcels).lean<Found[]>() : [],
    rules.refill && runningOut.length ? OrderModel.find({ ...delivered, createdAt: { $gte: daysAgo(lookBackDays, now) }, "items.product": { $in: runningOut } }).select(fields).sort({ createdAt: -1 }).limit(mostParcels).lean<Found[]>() : []
  ]);
  const all = [...new Map([...fresh, ...used].map((order) => [String(order._id), order])).values()].filter((order) => comparablePhone(order.customerPhone).length >= 7 && deliveredOn(order));
  // Whoever sends something back has other things on their mind.
  const givenBack = new Set((await ReturnRequestModel.find({ orderId: { $in: all.map(({ _id }) => _id) }, requestStatus: { $nin: ["rejected", "cancelled"] } }).distinct("orderId")).map(String));
  return all.filter(({ _id }) => !givenBack.has(String(_id)));
};

const readDue = async (now: Date): Promise<{ rules: DayMessageRules; due: DueMessage[]; orders: Map<string, Found>; products: Map<string, { slug: string; lastsDays?: number | null }> }> => {
  const [rules, saidNo, used] = await Promise.all([
    readDayMessageRules(),
    readWhoSaidNo(),
    // What is sold out cannot be ordered again.
    ProductModel.find({ lastsDays: { $gt: 0 }, isActive: true, stock: { $gt: 0 } }).select("lastsDays").lean()
  ]);
  const found = (await readParcels(rules, used.map(({ _id }) => _id), now)).filter((order) => !saidNo(order));
  const orders = new Map(found.map((order) => [String(order._id), order]));
  if (!found.length) return { rules, due: [], orders, products: new Map() };

  const keys = [...new Set(found.flatMap(({ person, customerEmail }) => [person, customerEmail]).filter((key): key is string => Boolean(key)))];
  const phones = [...new Set(found.map(({ customerPhone }) => customerPhone))];
  const [others, lately, reviews, products] = await Promise.all([
    // Everything else these people bought.
    OrderModel.find({ ...notTestOrderFilter, status: { $ne: "cancelled" }, $or: [{ customerPhone: { $in: phones } }, ...(keys.length ? [{ customerEmail: { $in: keys } }, { person: { $in: keys } }] : [])] })
      .select("customerPhone customerEmail person status createdAt items.product").sort({ createdAt: 1 }).lean(),
    OrderModel.find({ "dayMessages.at": { $gte: daysAgo(askAgainDays, now) } }).select("customerPhone dayMessages").lean(),
    ReviewModel.find({ $or: [{ order: { $in: found.map(({ _id }) => _id) } }, ...(keys.length ? [{ customerEmail: { $in: keys } }] : [])] }).select("product order customerEmail").lean(),
    ProductModel.find({ _id: { $in: found.flatMap(({ items }) => items.map(({ product }) => product)) }, isActive: true }).select("slug lastsDays").lean()
  ]);
  const productOf = new Map(products.map((product) => [String(product._id), product]));

  const before = new Map<string, Array<{ at: Date; kind: DueMessage["kind"] }>>();
  for (const { customerPhone, dayMessages } of lately) {
    const phone = comparablePhone(customerPhone);
    before.set(phone, [...(before.get(phone) ?? []), ...(dayMessages ?? []).filter(({ isSkipped }) => !isSkipped)]);
  }

  const parcels = found.map((order): Parcel => {
    const id = String(order._id);
    const theirs = others.filter((other) => isSamePhone(other.customerPhone, order.customerPhone) || (order.customerEmail && other.customerEmail === order.customerEmail) || (order.person && other.person === order.person));
    const at = theirs.findIndex(({ _id }) => _id.equals(order._id));
    const isNewest = !theirs.slice(at + 1).some(({ status }) => status === "delivered");
    // A product that is gone cannot be reviewed or ordered.
    const items = order.items.map(({ product, quantity }) => ({ product: String(product), quantity })).filter(({ product }) => productOf.has(product));
    return {
      id,
      person: comparablePhone(order.customerPhone),
      deliveredAt: deliveredOn(order)!,
      items,
      written: (order.dayMessages ?? []).map(({ kind, products: about, isSkipped }) => ({ kind, products: (about ?? []).map(String), isSkipped: Boolean(isSkipped) })),
      reviewed: reviews.filter((review) => (review.order ? review.order.equals(order._id) : Boolean(order.customerEmail) && review.customerEmail === order.customerEmail)).map(({ product }) => String(product)),
      number: isNewest ? theirs.slice(0, at + 1).filter(({ status }) => status === "delivered").length : 0,
      orderedAgain: [...new Set(theirs.slice(at + 1).flatMap((other) => other.items.map(({ product }) => String(product))))]
    };
  }).filter(({ items }) => items.length);

  const lasts = new Map(used.map(({ _id, lastsDays }) => [String(_id), lastsDays!]));
  return { rules, due: dueMessages({ parcels, rules, lasts, before, now }), orders, products: productOf };
};

const describe = (order: Found, about: string[], products: Map<string, { slug: string }>) => ({
  order: String(order._id),
  orderNumber: `ORD-${String(order._id).slice(-6).toUpperCase()}`,
  customerName: order.customerName,
  customerPhone: order.customerPhone,
  deliveredAt: deliveredOn(order) ?? null,
  items: [...new Map(order.items.filter(({ product }) => about.includes(String(product))).map((item) => [String(item.product), item])).values()].map(({ product, name, image, selectedOptions }) => ({ product: String(product), slug: products.get(String(product))?.slug ?? "", name, image, selectedOptions }))
});

const readWritten = async (now: Date) => {
  const since = daysAgo(writtenDays, now);
  const orders = await OrderModel.find({ "dayMessages.at": { $gte: since } }).select(fields).sort({ createdAt: -1 }).limit(mostParcels).lean<Found[]>();
  return orders
    .flatMap((order) => (order.dayMessages ?? []).filter(({ at, isSkipped }) => !isSkipped && at >= since).map(({ kind, products, at }) => ({ order, kind, about: products?.length ? products.map(String) : order.items.map(({ product }) => String(product)), at })))
    .sort((a, b) => b.at.getTime() - a.at.getTime());
};

/** Who to write to today, and who was written to in the last 30 days. */
export const listDayMessages = async ({ folder }: ListDayMessagesQuery) => {
  const now = new Date();
  const [{ rules, due, orders, products }, written, reviewsBack, runningOut] = await Promise.all([readDue(now), readWritten(now), ReviewModel.countDocuments({ isBuyer: true, createdAt: { $gte: daysAgo(writtenDays, now) } }), ProductModel.countDocuments({ lastsDays: { $gt: 0 } })]);
  return {
    rules,
    folders: { open: due.length, written: written.length },
    /** Reviews of the last 30 days that came from the link in a message. */
    reviewsBack,
    /** How many products say how long they last. Without one, nobody can be told that something runs out. */
    runningOut,
    messages:
      folder === "written"
        ? written.slice(0, mostShown).map(({ order, kind, about, at }) => ({ ...describe(order, about, new Map()), kind, writtenAt: at, rateCode: "", number: 0, emptyOn: null }))
        : due.slice(0, mostShown).map(({ parcel, kind, products: about }) => ({
            ...describe(orders.get(parcel.id)!, about, products),
            kind,
            writtenAt: null,
            rateCode: kind === "review" ? rateCodeOf(parcel.id) : "",
            /** Which order of theirs it was, for the thank-you. */
            number: parcel.number,
            /** The first of these products that is empty. */
            emptyOn: kind === "refill" ? new Date(Math.min(...about.map((product) => emptyOn(parcel, product, products.get(product)?.lastsDays ?? 0).getTime()))) : null
          }))
  };
};

/** Writes down that a message was sent, or left out this time. Whoever of the team is second hears that it was done. */
export const markDayMessage = async (orderId: string, { kind, products, written, isSkipped }: MarkDayMessageInput, userId: string) => {
  const same = { kind, ...(kind === "refill" ? { products: { $in: products } } : {}) };
  if (!written) {
    const { matchedCount } = await OrderModel.updateOne({ _id: orderId }, { $pull: { dayMessages: same } }, { timestamps: false });
    if (!matchedCount) throw new ApiError(404, "Order not found");
    return;
  }
  const order = await OrderModel.findOne({ _id: orderId, status: "delivered" }).select("items.product").lean();
  if (!order) throw new ApiError(404, "Order not found");
  if (kind === "refill" && !products.length) throw new ApiError(400, "Please say which products run out");
  if (products.some((product) => !order.items.some((item) => String(item.product) === product))) throw new ApiError(400, "This product is not in the order");
  const { matchedCount } = await OrderModel.updateOne({ _id: orderId, dayMessages: { $not: { $elemMatch: same } } }, { $push: { dayMessages: { kind, products, isSkipped, at: new Date(), by: userId } } }, { timestamps: false, runValidators: true });
  if (!matchedCount) throw new ApiError(409, "Somebody of your team wrote to this person already");
};

/** They told the shop that they do not want messages like these. */
export const customerSaidNo = async (orderId: string) => {
  const order = await OrderModel.findById(orderId).select("customerEmail customerPhone person").lean();
  if (!order) throw new ApiError(404, "Order not found");
  await sayNo(order);
};
