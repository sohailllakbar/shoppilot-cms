import type { QueryFilter, Types } from "mongoose";
import { CategoryModel } from "../models/category.model.js";
import { OfferModel, type Offer } from "../models/offer.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import { readOffers, type BagLine, type Saving } from "../utils/offerSavings.js";
import { comparablePhone, phonePattern } from "../utils/phone-search.js";
import { reducedPrice } from "../utils/salePrices.js";
import { lowestPrice, setSaving } from "../utils/setPrice.js";
import type { CreateOfferInput, UpdateOfferInput } from "../validations/offer.validation.js";
import { saleStatus } from "./sale.service.js";
import { withStoreDays } from "./storeDays.service.js";

const maxInSet = 6;
const priceFields = "price discountPrice variants.price variants.discountPrice variants.enabled";
const choiceFields = "sizes colors options.required options.showOnStorefront options.choices.enabled personalText";
// What a card needs, and what the choice of a size and colour needs.
const shopFields = "name slug price discountPrice saleEndsAt images sizes colors options variants stock personalText saleLabel";

const runningNow = (now = new Date()): QueryFilter<Offer> => ({
  isActive: true,
  $and: [{ $or: [{ startDate: null }, { startDate: { $lte: now } }] }, { $or: [{ endDate: null }, { endDate: { $gte: now } }] }]
});

const readById = async (ids: unknown[], fields: string, only: object = {}) =>
  new Map((await ProductModel.find({ _id: { $in: ids }, ...only }).select(fields).lean()).map((product) => [String(product._id), product as Product]));

/** Nobody can choose a size for something that comes by itself. */
const needsChoice = (product: Product) =>
  Boolean(product.variants?.length || product.sizes?.length || product.colors?.length || product.personalText?.isRequired || product.options?.some((option) => option.required !== false && option.showOnStorefront !== false && option.choices.length));

export type FreeGift = { product: Types.ObjectId; name: string; image: string; sku: string; stock: number; category: string };

/** The products that go into parcels for free at the moment. */
export const readGiftProducts = async () => {
  const gifts = await OfferModel.find({ ...runningNow(), kind: "gift" }).select("products").lean();
  return gifts.flatMap(({ products }) => products.map(String));
};

/** What the offers do with these lines. Works it out from today's prices, never from what a browser says. */
export const readBagOffers = async (lines: BagLine[]) => {
  const nothing = { savings: [] as Saving[], saved: 0, gift: null as FreeGift | null, hints: [] as object[], first: null as Offer | null };
  if (!lines.length) return nothing;
  const running = await OfferModel.find(runningNow()).sort({ _id: 1 }).limit(200).lean<Offer[]>();
  if (!running.length) return nothing;

  const inBag = new Set(lines.map(({ product }) => product));
  const of = (kind: Offer["kind"]) => running.filter((offer) => offer.kind === kind);
  const completeSets = of("set").filter(({ products }) => products.length > 1 && products.every((id) => inBag.has(String(id))));
  const gifts = of("gift");
  const products = await readById([...inBag, ...gifts.flatMap((offer) => offer.products)], `name images sku stock isActive category ${choiceFields} ${priceFields}`);

  const { savings, oneMore } = readOffers(lines, {
    sets: completeSets
      .filter((set) => set.products.every((id) => products.has(String(id))))
      .map(({ _id, name, percent, price, products: ids }) => ({ id: String(_id), name, percent, price, products: ids.map((id) => ({ id: String(id), lowest: lowestPrice(products.get(String(id))!) })) })),
    more: of("more").map((offer) => {
      const chosen = new Set(offer.products.map(String));
      const includes = (id: string) => offer.scope === "all" || (offer.scope === "category" ? String(products.get(id)?.category) === String(offer.category) : chosen.has(id));
      return { id: String(offer._id), name: offer.name, buy: offer.buy ?? 1, free: offer.free ?? 1, percent: offer.percent ?? 100, includes };
    })
  });
  const saved = roundMoney(savings.reduce((sum, { amount }) => sum + amount, 0));
  const toPay = roundMoney(lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0) - saved);

  // One gift for each order: the one of the highest amount that is reached and still there.
  const inBagOf = (id: string) => lines.reduce((sum, { product, quantity }) => (product === id ? sum + quantity : sum), 0);
  const givable = gifts
    .flatMap((offer) => {
      const product = products.get(String(offer.products[0]));
      return product?.isActive && !needsChoice(product) && product.stock > inBagOf(String(product._id)) ? [{ offer, product, from: offer.amount ?? 0 }] : [];
    })
    .sort((one, other) => one.from - other.from);
  const given = givable.filter(({ from }) => from <= toPay).at(-1);
  const next = givable.find(({ from }) => from > toPay);

  return {
    savings,
    saved,
    gift: given ? { product: given.product._id, name: given.product.name, image: given.product.images[0] ?? "", sku: given.product.sku, stock: given.product.stock, category: String(given.product.category) } : null,
    /** What is worth telling a shopper: one more piece, or a little more money. */
    hints: [
      ...oneMore.map(({ id, name, percent }) => ({ offer: id, kind: "more", name, percent })),
      ...(next ? [{ offer: String(next.offer._id), kind: "gift", name: next.offer.name, product: next.product.name, missing: roundMoney(next.from - toPay) }] : [])
    ],
    first: of("first")[0] ?? null
  };
};

/** How much a first order costs less. Never more than there is to pay. */
export const firstOrderSaving = ({ percent, amount }: Pick<Offer, "percent" | "amount">, toPay: number) => roundMoney(percent ? toPay - reducedPrice(toPay, percent) : Math.min(amount ?? 0, toPay));

export type Shopper = { email?: string; phone?: string; userId?: string | null; /** Written down in the shop: there the phone is enough. */ isByHand?: boolean };
const isKnown = ({ email, phone, isByHand }: Shopper) => comparablePhone(phone ?? "").length >= 7 && (isByHand || Boolean(email?.includes("@")));

/** "ask" while nobody knows who orders, "yes" for somebody who never ordered here, otherwise "no". Cancelled orders do not count. */
export const isFirstOrder = async (shopper: Shopper): Promise<"ask" | "yes" | "no"> => {
  if (!isKnown(shopper)) return "ask";
  const phone = phonePattern(shopper.phone!.replace(/[^\d+\s().-]/g, ""));
  const email = shopper.email?.trim().toLowerCase();
  const before = await OrderModel.exists({
    status: { $ne: "cancelled" },
    $or: [...(email ? [{ customerEmail: email }] : []), ...(shopper.userId ? [{ customer: shopper.userId }] : []), ...(phone ? [{ customerPhone: phone }] : [])]
  });
  return before ? "no" : "yes";
};

type AnyBag = { items: Array<{ product: unknown; price: number; quantity: number }>; subtotal: number };
const idOf = (product: unknown) => String((product as { _id?: unknown } | null)?._id ?? product);

/** The bag as shoppers see it: with what they save, what comes for free, and what is left to pay. */
export const withOffers = async <Bag extends AnyBag>(bag: Bag | (Bag & { toObject: () => Bag })) => {
  const plain = "toObject" in bag ? bag.toObject() : bag;
  const { savings, saved, gift, hints, first } = await readBagOffers(plain.items.map(({ product, price, quantity }) => ({ product: idOf(product), price, quantity })));
  return {
    ...plain,
    offers: savings,
    discount: saved,
    total: roundMoney(Math.max(0, plain.subtotal - saved)),
    freeGift: gift && { name: gift.name, image: gift.image },
    hints: [...hints, ...(first ? [{ offer: String(first._id), kind: "first", name: first.name }] : [])]
  };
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

/** The other offers that a product page can tell about. The sets have a box of their own. */
export const getOffersOf = async (product: { _id: unknown; category?: unknown }) => {
  const offers = await OfferModel.find({
    kind: { $ne: "set" },
    ...runningNow(),
    $or: [{ kind: { $in: ["gift", "first"] } }, { scope: "all" }, { scope: "category", category: idOf(product.category) }, { scope: "products", products: product._id as Types.ObjectId }]
  })
    .sort({ kind: -1, _id: 1 })
    .limit(20)
    .lean();
  const gifts = await readById(offers.filter(({ kind }) => kind === "gift").flatMap((offer) => offer.products), `stock isActive ${choiceFields} variants.enabled`);
  const isThere = (offer: (typeof offers)[number]) => {
    const gift = gifts.get(String(offer.products[0]));
    return offer.kind !== "gift" || Boolean(gift?.isActive && gift.stock > 0 && !needsChoice(gift));
  };
  return offers.filter(isThere).slice(0, 4).map(({ _id, kind, name }) => ({ _id, kind, name }));
};

const forTeam = async (offers: Offer[]) => {
  const [products, categories] = await Promise.all([
    readById(offers.flatMap((offer) => offer.products), `name images isActive stock ${choiceFields} ${priceFields}`),
    CategoryModel.find({ _id: { $in: offers.flatMap(({ category }) => category ?? []) } }).select("name").lean()
  ]);
  const names = new Map(categories.map(({ _id, name }) => [String(_id), name]));
  return offers.map((offer) => {
    const parts = offer.products.flatMap((id) => products.get(String(id)) ?? []).map((product) => ({ _id: product._id, name: product.name, images: product.images.slice(0, 1), isActive: product.isActive, stock: product.stock, lowest: lowestPrice(product), needsChoice: needsChoice(product) }));
    const apart = roundMoney(parts.reduce((sum, { lowest }) => sum + lowest, 0));
    return {
      ...offer,
      status: saleStatus(offer),
      products: parts,
      /** Products of this offer that were deleted. */
      missing: offer.products.length - parts.length,
      /** Empty when the category was deleted. */
      categoryName: names.get(String(offer.category)) ?? "",
      ...(offer.kind === "set" ? { apart, together: roundMoney(apart - setSaving(offer, parts.map(({ lowest }) => ({ price: lowest, lowest })))) } : {})
    };
  });
};

export const listOffers = async () => forTeam(await OfferModel.find().sort({ createdAt: -1 }).limit(100).lean());

type Terms = Pick<Offer, "kind" | "products" | "percent" | "price" | "amount" | "buy" | "free" | "scope" | "category">;
const nothingElse = { products: [], percent: null, price: null, amount: null, buy: null, free: null, scope: "all", category: null };
const refuse = (message: string) => {
  throw new ApiError(400, message);
};

const readProducts = async (offer: Terms) => {
  const products = await readById(offer.products, `name ${choiceFields} ${priceFields}`);
  if (products.size !== offer.products.length) refuse("One of these products is not there any more");
  return [...products.values()];
};

/** Whether the offer makes sense, and only the fields that its kind uses. */
const readTerms = async (offer: Terms) => {
  if (offer.kind === "set") {
    if (offer.products.length < 2) refuse("Choose at least 2 products");
    if (offer.products.length > maxInSet) refuse(`A set can have up to ${maxInSet} products`);
    if (Boolean(offer.percent) === Boolean(offer.price)) refuse("Choose percent off, or a price for the set");
    if ((offer.percent ?? 0) > 90) refuse("Percent off cannot be more than 90");
    const lowest = (await readProducts(offer)).map((product) => ({ price: lowestPrice(product), lowest: lowestPrice(product) }));
    if (setSaving(offer, lowest) <= 0) refuse("One by one, these products do not cost more than this. Choose a lower price for the set");
    return { products: offer.products, percent: offer.percent, price: offer.price };
  }
  if (offer.kind === "more") {
    if (!offer.buy || !offer.free) refuse("Say how many they buy, and how many are free");
    if (offer.scope === "products") {
      if (!offer.products.length) refuse("Choose the products of this offer");
      await readProducts(offer);
    }
    if (offer.scope === "category" && !(await CategoryModel.exists({ _id: offer.category }))) refuse("Choose the category of this offer");
    return { buy: offer.buy, free: offer.free, percent: offer.percent ?? 100, scope: offer.scope, ...(offer.scope === "products" ? { products: offer.products } : {}), ...(offer.scope === "category" ? { category: offer.category } : {}) };
  }
  if (offer.kind === "gift") {
    if (!offer.amount) refuse("Say from which amount the gift is free");
    if (offer.products.length !== 1) refuse("Choose the product that is the gift");
    const [gift] = await readProducts(offer);
    if (needsChoice(gift!)) refuse(`${gift!.name} has sizes or other choices. Choose a gift that is the same for everybody`);
    return { amount: offer.amount, products: offer.products };
  }
  if (Boolean(offer.percent) === Boolean(offer.amount)) refuse("Choose percent off, or an amount");
  if ((offer.percent ?? 0) > 90) refuse("Percent off cannot be more than 90");
  return { percent: offer.percent, amount: offer.amount };
};

const saveOffer = async (offer: InstanceType<typeof OfferModel>, isChecked: boolean) => {
  if (isChecked) {
    if (offer.startDate && offer.endDate && offer.endDate < offer.startDate) refuse("The last day must be after the first day");
    offer.set({ ...nothingElse, ...(await readTerms(offer.toObject())) });
  }
  // Two prices for a first order cannot both be true.
  if (offer.kind === "first" && offer.isActive && (await OfferModel.exists({ _id: { $ne: offer._id }, kind: "first", isActive: true, $or: [{ endDate: null }, { endDate: { $gte: new Date() } }] }))) {
    throw new ApiError(409, "You already have an offer for first orders. Change that one, or switch it off first");
  }
  await offer.save();
  return (await forTeam([offer.toObject()]))[0];
};

const findOffer = async (id: string) => {
  const offer = await OfferModel.findById(id);
  if (!offer) throw new ApiError(404, "Offer not found");
  return offer;
};

export const createOffer = async (input: CreateOfferInput) => saveOffer(new OfferModel(await withStoreDays(input)), true);

export const updateOffer = async (id: string, input: UpdateOfferInput) => {
  const offer = await findOffer(id);
  offer.set(await withStoreDays(input));
  // An old offer can always be switched off, also when one of its products is gone.
  return saveOffer(offer, Object.keys(input).some((field) => field !== "isActive"));
};

export const deleteOffer = async (id: string) => {
  await (await findOffer(id)).deleteOne();
};
