import mongoose, { type ClientSession, type Types } from "mongoose";
import { getTenantContext } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel, type Order } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { addressFormOf, addressText, inSentence, phoneMistakes, readAddress, regionOn, type Address, type TypedAddress } from "../utils/address.js";
import { addAddress } from "./customerAddress.service.js";
import { deliveryCountries, normalizeCity, quoteDelivery } from "../utils/delivery.js";
import { readGift } from "../utils/gift.js";
import { sortCodes } from "../utils/gift-code.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { availablePaymentMethods } from "../utils/payment-methods.js";
import { checkPersonalText, variantSignature } from "../utils/personal-text.js";
import { assertOptionsChosen } from "../utils/product-options.js";
import { currentPrice } from "../utils/salePrices.js";
import { orderingClosedReason } from "../utils/store-open.js";
import { didCrossLowStockThreshold, LOW_STOCK_NOTIFY_THRESHOLD, notEnoughLeft } from "../utils/stock.js";
import { takeTurns } from "../utils/take-turns.js";
import { forgetContact } from "./cart.service.js";
import { rememberCostsLater } from "./costs.service.js";
import { applyCouponToAmount } from "./coupon.service.js";
import { planCredits, type PlannedCredit } from "./giftCard.service.js";
import { firstOrderSaving, isFirstOrder, readBagOffers, readGiftProducts, type FreeGift } from "./offer.service.js";
import { creditsOfNewOrder, takeCredits } from "./orderCredits.service.js";
import { readDeliveryRules } from "./shipping.service.js";
import { quoteTax } from "./tax.service.js";
import { sendNewOrderAlert, sendOrderConfirmation } from "./orderEmail.service.js";
import { takesCards } from "./paymentAccount.service.js";
import { tellLowStock, tellNewOrder } from "./shopNews.service.js";
import type { CheckoutInput, CheckoutSummaryInput } from "../validations/checkout.validation.js";

type ProductDocument = Product & {
  _id: Types.ObjectId;
};

type CheckoutItem = {
  product: Types.ObjectId;
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  variantId: string;
  variantTitle: string;
  sku: string;
  selectedOptions: Array<{
    optionId: string;
    optionLabel: string;
    valueId: string;
    valueLabel: string;
  }>;
  /** Effective stock read at build time, before this order's decrement — used to detect a low-stock threshold crossing. Not persisted on the order. */
  stockBeforeOrder: number;
  /** For taxes on some categories only. Not persisted on the order. */
  category: string;
};

type ProductVariantSnapshot = {
  id: string;
  title: string;
  optionSignature: string;
  sku?: string;
  price?: number | null;
  discountPrice?: number | null;
  stock: number;
  image?: string;
  enabled?: boolean;
};

/** A line of a bag, or of an order by hand. */
export type BagLine = {
  product: { toString: () => string };
  quantity: number;
  selectedOptions?: CheckoutItem["selectedOptions"] | null;
  variantId?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
};

/** What only an order by hand has. */
export type ByHand = {
  /** Taken along at the counter: no parcel, so no delivery. */
  isCounter: boolean;
  /** Something off that was agreed with the customer. */
  less: number;
  lessReason: string;
};

type LowStock = { name: string; productId: Types.ObjectId; stockAfter: number };

const getCartOrFail = async (userId: string, session?: ClientSession) => {
  const query = CartModel.findOne({ user: userId }).select("+remindedAt");
  const cart = session ? await query.session(session) : await query;

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, "Cart is empty");
  }

  return cart;
};

const variantSnapshot = (variant: unknown): ProductVariantSnapshot => {
  const plain = typeof (variant as { toObject?: () => unknown }).toObject === "function"
    ? (variant as { toObject: () => ProductVariantSnapshot }).toObject()
    : variant as ProductVariantSnapshot;

  return plain;
};

const resolveCartVariant = (product: ProductDocument, variantId = "", optionSignature = "") => {
  const variants = Array.isArray(product.variants) ? product.variants.map((variant) => variantSnapshot(variant)) : [];

  if (!variants.length) return null;

  const variant = variants.find((item) => item.enabled !== false && ((variantId && item.id === variantId) || item.optionSignature === optionSignature));
  if (!variant) {
    throw new ApiError(400, `${product.name} variant is no longer available`);
  }

  return variant;
};

const getSnapshotImage = (product: ProductDocument, variant?: ProductVariantSnapshot | null) => {
  if (variant?.image) return variant.image;

  return product.images[0] ?? "";
};

const assertCanOrder = async (isGuest: boolean) => {
  const settings = await SettingsModel.findOne({}).lean();
  // The storefront hides checkout too, but a page opened before the store closed can still send an order.
  const closedReason = orderingClosedReason(settings);
  if (closedReason) throw new ApiError(409, closedReason);
  if (isGuest && settings?.guestCheckoutEnabled === false) throw new ApiError(403, "Please sign in to place your order");
  return availablePaymentMethods(settings);
};

const readProductForCheckout = async (productId: string, session?: ClientSession) => {
  const query = ProductModel.findById(productId);
  const product = (session ? await query.session(session) : await query) as ProductDocument | null;

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (!product.isActive) {
    throw new ApiError(400, "Product is not available");
  }

  return product;
};

export const buildCheckoutItems = async (lines: BagLine[], session?: ClientSession) => {
  const items: CheckoutItem[] = [];
  // The same size can be in the bag twice, with two names engraved.
  const taken = new Map<string, number>();

  for (const cartItem of lines) {
    const product = await readProductForCheckout(cartItem.product.toString(), session);
    // Catches bags saved before a size was required, or whose size has since been removed.
    assertOptionsChosen(product, cartItem.selectedOptions ?? []);
    const selectedOptions = checkPersonalText(product, cartItem.selectedOptions ?? []);
    const variant = resolveCartVariant(product, cartItem.variantId ?? "", variantSignature(selectedOptions));
    const pile = `${String(product._id)}:${variant?.id ?? ""}`;
    const stock = variant?.stock ?? product.stock;
    const availableStock = stock - (taken.get(pile) ?? 0);

    if (cartItem.quantity > availableStock) {
      throw notEnoughLeft(product.name, stock);
    }
    taken.set(pile, (taken.get(pile) ?? 0) + cartItem.quantity);

    const price = currentPrice(product, variant);

    items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product, variant),
      price,
      quantity: cartItem.quantity,
      total: roundMoney(price * cartItem.quantity),
      variantId: variant?.id ?? cartItem.variantId ?? "",
      variantTitle: variant?.title ?? cartItem.variantTitle ?? "",
      sku: variant?.sku || cartItem.sku || product.sku,
      selectedOptions,
      stockBeforeOrder: availableStock,
      category: String(product.category)
    });
  }

  return items;
};

export const calculateOrderTotal = (subtotal: number, deliveryFee: number, discount: number, tax = 0) =>
  roundMoney(Math.max(subtotal + deliveryFee - discount, 0) + tax);

export const calculateCheckoutTotals = async (
  items: CheckoutItem[],
  input: Pick<CheckoutSummaryInput, "customerEmail" | "customerPhone" | "couponCode" | "country" | "region" | "city" | "gift"> & { paymentMethod?: Order["paymentMethod"] },
  userId: string | null,
  byHand?: ByHand
) => {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.total, 0));
  const { savings, saved, first, gift: freeGift } = await readBagOffers(items.map(({ product, price, quantity }) => ({ product: String(product), price, quantity })));
  const firstOrder = first ? { name: first.name, state: await isFirstOrder({ email: input.customerEmail, phone: input.customerPhone, userId, isByHand: Boolean(byHand) }) } : null;
  const firstSaving = first && firstOrder?.state === "yes" ? firstOrderSaving(first, roundMoney(subtotal - saved)) : 0;
  // Each works on what the ones before it have left, so nothing reduces the same money twice.
  const couponResult = input.couponCode ? await applyCouponToAmount(input.couponCode, roundMoney(subtotal - saved - firstSaving)) : null;
  const usual = [...savings.map(({ label, amount }) => ({ label, amount })), ...(first && firstSaving > 0 ? [{ label: first.name, amount: firstSaving }] : []), ...(couponResult?.discountAmount ? [{ label: `Code ${couponResult.code}`, amount: roundMoney(couponResult.discountAmount) }] : [])];
  // Never more off than there is to pay for the products.
  const less = Math.min(roundMoney(byHand?.less ?? 0), roundMoney(usual.reduce((left, line) => left - line.amount, subtotal)));
  const discountLines = [...usual, ...(less > 0 ? [{ label: byHand?.lessReason || "Special price", amount: less }] : [])];
  const discount = roundMoney(discountLines.reduce((sum, line) => sum + line.amount, 0));
  const rules = await readDeliveryRules();
  const countries = deliveryCountries(rules);
  // Nothing is sent from the counter, so it is always a sale at home.
  const addressForm = addressFormOf((!byHand?.isCounter && input.country) || countries[0]!);
  const city = addressForm.city === null ? addressForm.country : input.city;
  const quoted = quoteDelivery({ ...rules, country: addressForm.country, city, subtotal });
  const delivery = byHand?.isCounter ? { ...quoted, fee: 0, cityNeeded: false, cashOnDelivery: true, zoneName: null, estimatedDays: "", problem: "" } : quoted;
  const deliveryFee = delivery.fee;
  const gift = readGift(rules.settings, input.gift);
  const charged = await quoteTax({
    isEnabled: rules.settings?.taxEnabled === true,
    subtotal,
    discountAmount: discount,
    shippingFee: deliveryFee,
    country: quoted.country,
    isAbroad: quoted.isAbroad,
    isCounter: byHand?.isCounter,
    province: regionOn(addressForm, input.region),
    city,
    paymentMethod: input.paymentMethod,
    items: items.map((item) => ({ productId: String(item.product), categoryId: item.category, price: item.price, quantity: item.quantity }))
  });
  // Wrapping is one more line under the products, so every page, email and invoice already shows it.
  const tax = gift?.price ? { ...charged, lines: [...charged.lines, { label: "Gift wrapping", amount: gift.price, included: false, isTax: false }], added: roundMoney(charged.added + gift.price) } : charged;
  const totalAmount = calculateOrderTotal(subtotal, deliveryFee, discount, tax.added);

  return {
    couponResult,
    addressForm,
    /** The one that was asked for, or the country where that is one city. */
    city,
    /** What a message to the shopper calls the place: a price is for a city at home, and for the whole country elsewhere. */
    place: quoted.isAbroad ? inSentence(quoted.country) : city,
    delivery,
    /** All that the shop sends to, its own first. */
    countries,
    /** Cities with a price of their own, in the country that was asked for. */
    deliveryCities: quoted.isAbroad ? [] : [...new Set(rules.zones.flatMap((zone) => zone.cities.map(normalizeCity)))].sort(),
    deliveryFee,
    discount,
    discountLines,
    gift,
    freeGift,
    firstOrder,
    subtotal,
    tax,
    /** Delivery or tax depends on the city, and it is not known yet. */
    cityNeeded: !byHand?.isCounter && (delivery.cityNeeded || (tax.byCity && !city?.trim())),
    totalAmount
  };
};

type Asked = Parameters<typeof calculateCheckoutTotals>[1] & { giftCodes?: string[] };
type WithCredit = Awaited<ReturnType<typeof calculateCheckoutTotals>> & { credits: PlannedCredit[]; /** What the gift cards leave to pay. */ toPay: number; paymentMethod: Asked["paymentMethod"] };

/**
 * The totals, and what gift cards pay of them. Cards that pay for everything leave nothing for the
 * courier, so a charge for cash on delivery does not count then either.
 */
export const totalsWithCredit = async (items: CheckoutItem[], input: Asked, userId: string | null, byHand?: ByHand, session?: ClientSession): Promise<WithCredit> => {
  const { giftCodes, couponCode } = sortCodes(input);
  const asked = { ...input, couponCode };
  const planFor = async (totals: Awaited<ReturnType<typeof calculateCheckoutTotals>>) => {
    const credits = await planCredits(giftCodes, totals.totalAmount, session);
    return { credits, toPay: roundMoney(credits.reduce((left, { amount }) => left - amount, totals.totalAmount)) };
  };
  if (giftCodes.length) {
    const totals = await calculateCheckoutTotals(items, { ...asked, paymentMethod: "store_credit" }, userId, byHand);
    const plan = await planFor(totals);
    if (!plan.toPay) return { ...totals, ...plan, paymentMethod: "store_credit" };
  }
  const totals = await calculateCheckoutTotals(items, asked, userId, byHand);
  return { ...totals, ...(await planFor(totals)), paymentMethod: input.paymentMethod };
};

/** A free gift travels like everything else in the parcel: it leaves the stock, and comes back with a cancelled order. */
const freeItem = ({ product, name, image, sku, stock, category }: FreeGift): CheckoutItem => ({ product, name: `${name} (free gift)`, image, price: 0, quantity: 1, total: 0, variantId: "", variantTitle: "", sku, selectedOptions: [], stockBeforeOrder: stock, category });

export const calculateCheckoutSummary = async (userId: string, input: CheckoutSummaryInput, { isGuest = false } = {}) => {
  const cart = await getCartOrFail(userId);
  const items = await buildCheckoutItems(cart.items);
  const totals = await totalsWithCredit(items, input, isGuest ? null : userId);

  return {
    items: [...items, ...(totals.freeGift ? [freeItem(totals.freeGift)] : [])],
    /** An offer for first orders, and whether this is one: "ask" until the email and phone are there. */
    firstOrder: totals.firstOrder,
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.discount,
    discountLines: totals.discountLines,
    couponCode: totals.couponResult?.code ?? null,
    totalAmount: totals.totalAmount,
    /** Gift cards: what each one pays, and what is on it. */
    credits: totals.credits.map(({ code, end, amount, left }) => ({ code, end, amount, left })),
    toPay: totals.toPay,
    cityNeeded: totals.cityNeeded,
    gift: totals.gift,
    tax: totals.tax,
    /** `address`: the fields an address has in the country that was asked for. */
    delivery: { ...totals.delivery, countries: totals.countries, cities: totals.deliveryCities, address: totals.addressForm }
  };
};

/** Refuses an order the delivery rules do not allow, or whose total is not the one the shopper agreed to. */
export const assertDeliveryAllowed = (totals: WithCredit, input: Pick<CheckoutInput, "gift" | "expectedTotal" | "expectedToPay">) => {
  const { delivery } = totals;
  if (!delivery.isSentTo) throw new ApiError(400, delivery.problem, [{ field: "country", message: delivery.problem }]);
  if (totals.cityNeeded) throw new ApiError(400, "Please enter your city, so we can work out the total");
  if (input.gift && !totals.gift) throw new ApiError(409, "This store does not send gifts at the moment. Please check your order, then place it again.");
  if (delivery.problem) throw new ApiError(400, delivery.problem);
  if (totals.paymentMethod === "cash_on_delivery" && !delivery.cashOnDelivery) {
    throw new ApiError(400, `Cash on delivery is not available in ${totals.place}. Please choose another way to pay.`);
  }
  const isOther = (expected: number | undefined, real: number) => expected !== undefined && roundMoney(expected) !== real;
  // The same gift card may have paid for another order a moment ago.
  if (isOther(input.expectedTotal, totals.totalAmount) || isOther(input.expectedToPay, totals.toPay)) {
    throw new ApiError(409, "The total of your order has changed. Please check the new total, then place your order again.");
  }
};

type Who = Pick<CheckoutInput, "customerName" | "customerEmail" | "customerPhone" | "deliveryNote" | "paymentMethod">;

/** Where the parcel goes. Refuses an address that no courier in this country could use. */
export const addressForOrder = ({ addressForm, delivery }: Pick<WithCredit, "addressForm" | "delivery">, typed: TypedAddress & { customerPhone: string }): Address => {
  const { address, mistakes: wrongParts } = readAddress(addressForm.country, typed);
  const mistakes = [...(delivery.isAbroad ? phoneMistakes(typed.customerPhone) : []), ...wrongParts];
  if (mistakes.length) throw new ApiError(400, mistakes[0]!.message, mistakes);
  return address;
};

/**
 * What others may want at the same moment: the same pieces, the same free gift, a code that is for so many
 * people, and a gift card. Orders for the same things are written one after the other.
 */
export const wantedBy = async (products: string[], input: { couponCode?: string; giftCodes?: string[] }) => {
  const { couponCode, giftCodes } = sortCodes(input);
  const shop = getTenantContext()?.storeId ?? "";
  return [...products, ...(products.length ? await readGiftProducts() : []), ...[couponCode, ...giftCodes].filter(Boolean).map((code) => `${shop} ${code}`)];
};

/** Writes the order, takes its pieces out of the stock and its money off the gift cards. Only inside a transaction, so all of it happens or nothing. */
export const writeOrder = async (bought: CheckoutItem[], totals: WithCredit, input: Who, where: Address | null, more: Partial<Order>, session: ClientSession) => {
  const items = [...bought, ...(totals.freeGift ? [freeItem(totals.freeGift)] : [])];
  const [order] = await OrderModel.create(
    [
      {
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        // The city that set the fee is always the one on the parcel. Nothing is sent from the counter.
        ...(where ? { ...where, shippingAddress: addressText(where, totals.countries[0]) } : {}),
        deliveryNote: input.deliveryNote ?? "",
        gift: totals.gift,
        items: items.map(({ stockBeforeOrder: _stockBeforeOrder, category: _category, ...item }) => item),
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        discount: totals.discount,
        couponCode: totals.couponResult?.code ?? "",
        discountLines: totals.discountLines,
        taxLines: totals.tax.lines,
        taxTotal: totals.tax.added,
        totalAmount: totals.totalAmount,
        paymentMethod: totals.paymentMethod ?? input.paymentMethod,
        paymentStatus: "unpaid",
        ...creditsOfNewOrder(totals.credits, totals.toPay),
        status: "pending",
        shopperLanguage: getTenantContext()?.language ?? "",
        ...more
      }
    ],
    { session }
  );

  await takeCredits(order!._id, totals.credits, session);
  const lowStock: LowStock[] = [];
  for (const item of items) {
    if (item.variantId) {
      await ProductModel.updateOne(
        { _id: item.product, "variants.id": item.variantId },
        { $inc: { stock: -item.quantity, "variants.$.stock": -item.quantity } },
        { session }
      );
    } else {
      await ProductModel.updateOne(
        { _id: item.product },
        { $inc: { stock: -item.quantity } },
        { session }
      );
    }

    if (didCrossLowStockThreshold(item.stockBeforeOrder, item.quantity, LOW_STOCK_NOTIFY_THRESHOLD)) {
      lowStock.push({ name: item.name, productId: item.product, stockAfter: item.stockBeforeOrder - item.quantity });
    }
  }

  if (totals.couponResult) {
    await CouponModel.updateOne({ _id: totals.couponResult.coupon._id }, { $inc: { usedCount: 1 } }, { session });
  }

  return { order: order!, lowStock };
};

/** Never lets a message that could not be sent look like an order that failed. */
export const tellAboutLowStock = async (lowStock: LowStock[]) => {
  for (const { name, stockAfter, productId } of lowStock) {
    try {
      await tellLowStock(name, stockAfter, productId);
    } catch (error) {
      logger.error("Failed to create low-stock notification", { error: error instanceof Error ? error.message : String(error), productId: productId.toString() });
    }
  }
};

export const completeCheckout = async (userId: string, input: CheckoutInput, { isGuest = false } = {}) => {
  const [ways, hasCards, bag] = await Promise.all([assertCanOrder(isGuest), input.paymentMethod === "card" && takesCards(), CartModel.findOne({ user: userId }).select("items.product").lean()]);
  const things = await wantedBy((bag?.items ?? []).map(({ product }) => String(product)), input);
  const session = await mongoose.startSession();

  try {
    // Written inside the transaction, so TypeScript would otherwise think that it stays null.
    let createdOrder = null as Awaited<ReturnType<typeof writeOrder>>["order"] | null;
    let lowStock: LowStock[] = [];

    const writeAll = async () => {
      const cart = await getCartOrFail(userId, session);
      const bought = await buildCheckoutItems(cart.items, session);
      const totals = await totalsWithCredit(bought, input, isGuest ? null : userId, undefined, session);
      assertDeliveryAllowed(totals, input);
      const covered = totals.credits.length > 0 && !totals.toPay;
      if (!covered && !ways.includes(input.paymentMethod) && !hasCards) throw new ApiError(400, "Selected payment method is not available");
      const written = await writeOrder(bought, totals, input, addressForOrder(totals, input), { customer: isGuest ? null : new mongoose.Types.ObjectId(userId), isGuest, ...(cart.remindedAt ? { broughtBack: true } : {}), ...(!covered && input.paymentMethod === "card" ? { waitsForCard: true } : {}) }, session);
      // The database may run this more than once; only the last run counts.
      createdOrder = written.order;
      lowStock = written.lowStock;

      cart.items.splice(0, cart.items.length);
      cart.subtotal = 0;
      cart.totalItems = 0;
      forgetContact(cart);
      await cart.save({ session });
    };
    await takeTurns(things, () => session.withTransaction(writeAll));

    // Notifications are a side effect of a committed order, never a
    // precondition for one — fire them only after the transaction has
    // actually succeeded, and never let a notification failure surface as a
    // checkout failure (the order is already real at this point).
    if (createdOrder) {
      type PlacedOrder = Parameters<typeof sendNewOrderAlert>[0];
      const order = createdOrder as PlacedOrder & { _id: Types.ObjectId; toObject: () => PlacedOrder };

      rememberCostsLater(order as unknown as Parameters<typeof rememberCostsLater>[0]);
      // With a card, both hear about it when the money is there (letGo in cardDoor.service.ts).
      const isWaiting = Boolean((order as { waitsForCard?: boolean }).waitsForCard);
      // Not awaited: a slow mail server must not keep the shopper waiting on "Place order".
      if (!isWaiting) {
        void sendOrderConfirmation(order.toObject()).catch((error: unknown) => {
          logger.error("Failed to send order confirmation", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
        });
        void sendNewOrderAlert(order.toObject()).catch((error: unknown) => {
          logger.error("Failed to email the store about a new order", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
        });
      }

      if (input.keepAddress && !isGuest) {
        void addAddress(userId, input, { isFull: "forget the oldest" }).catch((error: unknown) => {
          logger.error("Failed to keep the address of an order", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
        });
      }

      try {
        if (!isWaiting) await tellNewOrder(order);
      } catch (error) {
        logger.error("Failed to create new-order notification", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
      }

      await tellAboutLowStock(lowStock);
    }

    return createdOrder;
  } finally {
    await session.endSession();
  }
};
