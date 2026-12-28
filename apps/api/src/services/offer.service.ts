import type { QueryFilter } from "mongoose";
import { OfferModel, type Offer } from "../models/offer.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import { offerSavings, type BagLine } from "../utils/offerSavings.js";
import { lowestPrice, setSaving } from "../utils/setPrice.js";
import type { CreateOfferInput, UpdateOfferInput } from "../validations/offer.validation.js";
import { saleStatus } from "./sale.service.js";
import { withStoreDays } from "./storeDays.service.js";

const priceFields = "price discountPrice variants.price variants.discountPrice variants.enabled";
// What a card needs, and what the choice of a size and colour needs.
const shopFields = "name slug price discountPrice saleEndsAt images sizes colors options variants stock personalText saleLabel";

const runningNow = (now = new Date()): QueryFilter<Offer> => ({
  isActive: true,
  $and: [{ $or: [{ startDate: null }, { startDate: { $lte: now } }] }, { $or: [{ endDate: null }, { endDate: { $gte: now } }] }]
});

const readById = async (ids: unknown[], fields: string, only: object = {}) =>
  new Map((await ProductModel.find({ _id: { $in: ids }, ...only }).select(fields).lean()).map((product) => [String(product._id), product]));

/** What the offers take off these lines. Works it out from today's prices, never from what a browser says. */
export const readSavings = async (lines: BagLine[]) => {
  const inBag = new Set(lines.map(({ product }) => product));
  if (inBag.size < 2) return [];
  const near = await OfferModel.find({ kind: "set", products: { $in: [...inBag] }, ...runningNow() }).sort({ _id: 1 }).lean();
  const sets = near.filter(({ products }) => products.length > 1 && products.every((id) => inBag.has(String(id))));
  if (!sets.length) return [];

  const products = await readById(sets.flatMap((set) => set.products), priceFields);
  return offerSavings(
    lines,
    sets
      .filter((set) => set.products.every((id) => products.has(String(id))))
      .map(({ _id, name, percent, price, products: ids }) => ({ id: String(_id), name, percent, price, products: ids.map((id) => ({ id: String(id), lowest: lowestPrice(products.get(String(id))!) })) }))
  );
};

type AnyBag = { items: Array<{ product: unknown; price: number; quantity: number }>; subtotal: number };
const idOf = (product: unknown) => String((product as { _id?: unknown } | null)?._id ?? product);

/** The bag as shoppers see it: with what they save, and what is left to pay. */
export const withOffers = async <Bag extends AnyBag>(bag: Bag | (Bag & { toObject: () => Bag })) => {
  const plain = "toObject" in bag ? bag.toObject() : bag;
  const offers = await readSavings(plain.items.map(({ product, price, quantity }) => ({ product: idOf(product), price, quantity })));
  const discount = roundMoney(offers.reduce((sum, offer) => sum + offer.amount, 0));
  return { ...plain, offers, discount, total: roundMoney(Math.max(0, plain.subtotal - discount)) };
};

/** The sets a shopper can buy now: every product is there, and they really cost less together. */
export const getLiveSets = async (productId?: string) => {
  const sets = await OfferModel.find({ kind: "set", ...runningNow(), ...(productId ? { products: productId } : {}) }).sort({ createdAt: -1 }).limit(productId ? 6 : 60).lean();
  if (!sets.length) return [];
  const products = await readById(sets.flatMap((set) => set.products), shopFields, { isActive: true, stock: { $gt: 0 } });
  return sets.flatMap(({ _id, name, percent, price, products: ids }) => {
    const parts = ids.flatMap((id) => products.get(String(id)) ?? []);
    const lowest = parts.map((product) => ({ price: lowestPrice(product), lowest: lowestPrice(product) }));
    return parts.length === ids.length && setSaving({ percent, price }, lowest) > 0 ? [{ _id, name, percent, price, products: parts }] : [];
  });
};

const forTeam = async (offers: Offer[]) => {
  const products = await readById(offers.flatMap((offer) => offer.products), `name images isActive stock ${priceFields}`);
  return offers.map((offer) => {
    const parts = offer.products.flatMap((id) => products.get(String(id)) ?? []).map((product) => ({ _id: product._id, name: product.name, images: product.images.slice(0, 1), isActive: product.isActive, stock: product.stock, lowest: lowestPrice(product) }));
    const apart = roundMoney(parts.reduce((sum, { lowest }) => sum + lowest, 0));
    return {
      ...offer,
      status: saleStatus(offer),
      products: parts,
      /** Products of this set that were deleted. */
      missing: offer.products.length - parts.length,
      apart,
      together: roundMoney(apart - setSaving(offer, parts.map(({ lowest }) => ({ price: lowest, lowest }))))
    };
  });
};

export const listOffers = async () => forTeam(await OfferModel.find().sort({ createdAt: -1 }).limit(100).lean());

const checkOffer = async (offer: Pick<Offer, "products" | "percent" | "price" | "startDate" | "endDate">) => {
  if (Boolean(offer.percent) === Boolean(offer.price)) throw new ApiError(400, "Choose percent off, or a price for the set");
  if (offer.startDate && offer.endDate && offer.endDate < offer.startDate) throw new ApiError(400, "The last day must be after the first day");
  const products = await readById(offer.products, priceFields);
  if (products.size !== offer.products.length) throw new ApiError(400, "One of these products is not there any more");
  const lowest = [...products.values()].map((product) => ({ price: lowestPrice(product), lowest: lowestPrice(product) }));
  if (setSaving(offer, lowest) <= 0) throw new ApiError(400, "One by one, these products do not cost more than this. Choose a lower price for the set");
};

const findOffer = async (id: string) => {
  const offer = await OfferModel.findById(id);
  if (!offer) throw new ApiError(404, "Offer not found");
  return offer;
};

export const createOffer = async (input: CreateOfferInput) => {
  const offer = new OfferModel(await withStoreDays(input));
  await checkOffer(offer);
  await offer.save();
  return (await forTeam([offer.toObject()]))[0];
};

export const updateOffer = async (id: string, input: UpdateOfferInput) => {
  const offer = await findOffer(id);
  offer.set(await withStoreDays(input));
  // An old set can always be switched off, also when one of its products is gone.
  if (Object.keys(input).some((field) => field !== "isActive")) await checkOffer(offer);
  await offer.save();
  return (await forTeam([offer.toObject()]))[0];
};

export const deleteOffer = async (id: string) => {
  await (await findOffer(id)).deleteOne();
};
