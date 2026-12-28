import mongoose, { type ClientSession, type Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { normalizeCity, quoteDelivery } from "../utils/delivery.js";
import { readGift } from "../utils/gift.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { availablePaymentMethods } from "../utils/payment-methods.js";
import { checkPersonalText, variantSignature } from "../utils/personal-text.js";
import { assertOptionsChosen } from "../utils/product-options.js";
import { currentPrice } from "../utils/salePrices.js";
import { orderingClosedReason } from "../utils/store-open.js";
import { didCrossLowStockThreshold, LOW_STOCK_NOTIFY_THRESHOLD } from "../utils/stock.js";
import { applyCouponToAmount } from "./coupon.service.js";
import { createSystemNotification } from "./notification.service.js";
import { readSavings } from "./offer.service.js";
import { readDeliveryRules } from "./shipping.service.js";
import { quoteTax } from "./tax.service.js";
import { sendNewOrderAlert, sendOrderConfirmation } from "./orderEmail.service.js";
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

const formatMoney = (amount: number) => `Rs ${Math.round(amount).toLocaleString("en-PK")}`;

const notifyNewOrder = async (customerName: string, totalAmount: number, orderId: Types.ObjectId) => {
  await createSystemNotification({
    title: "New order placed",
    message: `${customerName} placed an order for ${formatMoney(totalAmount)}.`,
    category: "order",
    type: "success",
    actionUrl: `/orders/${orderId.toString()}`,
    actionLabel: "View order",
    entityType: "order",
    entityId: orderId.toString()
  });
};

const notifyLowStockCrossing = async (productName: string, stockAfter: number, productId: Types.ObjectId) => {
  await createSystemNotification({
    title: "Product running low on stock",
    message: `${productName} has ${stockAfter} unit${stockAfter === 1 ? "" : "s"} left after this order.`,
    category: "stock",
    type: "warning",
    priority: "high",
    actionUrl: `/products/${productId.toString()}`,
    actionLabel: "Review stock",
    entityType: "product",
    entityId: productId.toString()
  });
};

const getCartOrFail = async (userId: string, session?: ClientSession) => {
  const query = CartModel.findOne({ user: userId });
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

const assertCanOrder = async (paymentMethod: CheckoutInput["paymentMethod"], isGuest: boolean) => {
  const settings = await SettingsModel.findOne({}).lean();
  // The storefront hides checkout too, but a page opened before the store closed can still send an order.
  const closedReason = orderingClosedReason(settings);
  if (closedReason) throw new ApiError(409, closedReason);
  if (isGuest && settings?.guestCheckoutEnabled === false) throw new ApiError(403, "Please sign in to place your order");

  if (!availablePaymentMethods(settings).includes(paymentMethod)) {
    throw new ApiError(400, "Selected payment method is not available");
  }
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

const buildCheckoutItems = async (cart: Cart, session?: ClientSession) => {
  const items: CheckoutItem[] = [];
  // The same size can be in the bag twice, with two names engraved.
  const taken = new Map<string, number>();

  for (const cartItem of cart.items) {
    const product = await readProductForCheckout(cartItem.product.toString(), session);
    // Catches bags saved before a size was required, or whose size has since been removed.
    assertOptionsChosen(product, cartItem.selectedOptions ?? []);
    const selectedOptions = checkPersonalText(product, cartItem.selectedOptions ?? []);
    const variant = resolveCartVariant(product, cartItem.variantId, variantSignature(selectedOptions));
    const pile = `${String(product._id)}:${variant?.id ?? ""}`;
    const stock = variant?.stock ?? product.stock;
    const availableStock = stock - (taken.get(pile) ?? 0);

    if (cartItem.quantity > availableStock) {
      throw new ApiError(400, `Only ${stock} items available in stock for ${product.name}`);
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

const calculateCheckoutTotals = async (
  items: CheckoutItem[],
  input: CheckoutSummaryInput | CheckoutInput
) => {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.total, 0));
  const offers = await readSavings(items.map(({ product, price, quantity }) => ({ product: String(product), price, quantity })));
  const saved = roundMoney(offers.reduce((sum, offer) => sum + offer.amount, 0));
  // A code works on what is left after the offers, so the two never reduce the same money.
  const couponResult = input.couponCode ? await applyCouponToAmount(input.couponCode, roundMoney(subtotal - saved)) : null;
  const discountLines = [...offers.map(({ label, amount }) => ({ label, amount })), ...(couponResult?.discountAmount ? [{ label: `Code ${couponResult.code}`, amount: roundMoney(couponResult.discountAmount) }] : [])];
  const discount = roundMoney(discountLines.reduce((sum, line) => sum + line.amount, 0));
  const rules = await readDeliveryRules();
  const delivery = quoteDelivery({ ...rules, city: input.city, subtotal });
  const deliveryFee = delivery.fee;
  const gift = readGift(rules.settings, input.gift);
  const charged = await quoteTax({
    isEnabled: rules.settings?.taxEnabled === true,
    subtotal,
    discountAmount: discount,
    shippingFee: deliveryFee,
    city: input.city,
    paymentMethod: input.paymentMethod,
    items: items.map((item) => ({ productId: String(item.product), categoryId: item.category, price: item.price, quantity: item.quantity }))
  });
  // Wrapping is one more line under the products, so every page, email and invoice already shows it.
  const tax = gift?.price ? { ...charged, lines: [...charged.lines, { label: "Gift wrapping", amount: gift.price, included: false }], added: roundMoney(charged.added + gift.price) } : charged;
  const totalAmount = calculateOrderTotal(subtotal, deliveryFee, discount, tax.added);

  return {
    couponResult,
    delivery,
    deliveryCities: [...new Set(rules.zones.flatMap((zone) => zone.cities.map(normalizeCity)))].sort(),
    deliveryFee,
    discount,
    discountLines,
    gift,
    subtotal,
    tax,
    /** Delivery or tax depends on the city, and it is not known yet. */
    cityNeeded: delivery.cityNeeded || (tax.byCity && !input.city?.trim()),
    totalAmount
  };
};

export const calculateCheckoutSummary = async (userId: string, input: CheckoutSummaryInput) => {
  const cart = await getCartOrFail(userId);
  const items = await buildCheckoutItems(cart);
  const totals = await calculateCheckoutTotals(items, input);

  return {
    items,
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.discount,
    discountLines: totals.discountLines,
    couponCode: totals.couponResult?.code ?? input.couponCode ?? null,
    totalAmount: totals.totalAmount,
    cityNeeded: totals.cityNeeded,
    gift: totals.gift,
    tax: totals.tax,
    delivery: { ...totals.delivery, cities: totals.deliveryCities }
  };
};

/** Refuses an order the delivery rules do not allow, or whose total is not the one the shopper agreed to. */
const assertDeliveryAllowed = (totals: Awaited<ReturnType<typeof calculateCheckoutTotals>>, input: CheckoutInput) => {
  const { delivery } = totals;
  if (totals.cityNeeded) throw new ApiError(400, "Please enter your city, so we can work out the total");
  if (input.gift && !totals.gift) throw new ApiError(409, "This store does not send gifts at the moment. Please check your order, then place it again.");
  if (delivery.problem) throw new ApiError(400, delivery.problem);
  if (input.paymentMethod === "cash_on_delivery" && !delivery.cashOnDelivery) {
    throw new ApiError(400, `Cash on delivery is not available in ${input.city}. Please choose another way to pay.`);
  }
  if (input.expectedTotal !== undefined && roundMoney(input.expectedTotal) !== totals.totalAmount) {
    throw new ApiError(409, "The total of your order has changed. Please check the new total, then place your order again.");
  }
};

export const completeCheckout = async (userId: string, input: CheckoutInput, { isGuest = false } = {}) => {
  await assertCanOrder(input.paymentMethod, isGuest);
  const session = await mongoose.startSession();

  try {
    let createdOrder = null;
    const lowStockCrossings: Array<{ name: string; productId: Types.ObjectId; stockAfter: number }> = [];

    await session.withTransaction(async () => {
      // The database may run this more than once; only the last run counts.
      lowStockCrossings.length = 0;
      const cart = await getCartOrFail(userId, session);
      const items = await buildCheckoutItems(cart, session);
      const totals = await calculateCheckoutTotals(items, input);
      assertDeliveryAllowed(totals, input);
      const [order] = await OrderModel.create(
        [
          {
            customer: isGuest ? null : userId,
            isGuest,
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            customerPhone: input.customerPhone,
            // The city that set the fee is always the one on the parcel.
            shippingAddress: input.city ? `${input.shippingAddress}, ${input.city}` : input.shippingAddress,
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
            paymentMethod: input.paymentMethod,
            paymentStatus: "unpaid",
            status: "pending"
          }
        ],
        { session }
      );

      createdOrder = order;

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
          lowStockCrossings.push({
            name: item.name,
            productId: item.product,
            stockAfter: item.stockBeforeOrder - item.quantity
          });
        }
      }

      if (totals.couponResult) {
        await CouponModel.updateOne(
          { _id: totals.couponResult.coupon._id },
          { $inc: { usedCount: 1 } },
          { session }
        );
      }

      cart.items.splice(0, cart.items.length);
      cart.subtotal = 0;
      cart.totalItems = 0;
      await cart.save({ session });
    });

    // Notifications are a side effect of a committed order, never a
    // precondition for one — fire them only after the transaction has
    // actually succeeded, and never let a notification failure surface as a
    // checkout failure (the order is already real at this point).
    if (createdOrder) {
      type PlacedOrder = Parameters<typeof sendNewOrderAlert>[0];
      const order = createdOrder as PlacedOrder & { _id: Types.ObjectId; toObject: () => PlacedOrder };

      // Not awaited: a slow mail server must not keep the shopper waiting on "Place order".
      void sendOrderConfirmation(order.toObject()).catch((error: unknown) => {
        logger.error("Failed to send order confirmation", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
      });
      void sendNewOrderAlert(order.toObject()).catch((error: unknown) => {
        logger.error("Failed to email the store about a new order", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
      });

      try {
        await notifyNewOrder(order.customerName, order.totalAmount, order._id);
      } catch (error) {
        logger.error("Failed to create new-order notification", { error: error instanceof Error ? error.message : String(error), orderId: order._id.toString() });
      }

      for (const crossing of lowStockCrossings) {
        try {
          await notifyLowStockCrossing(crossing.name, crossing.stockAfter, crossing.productId);
        } catch (error) {
          logger.error("Failed to create low-stock notification", { error: error instanceof Error ? error.message : String(error), productId: crossing.productId.toString() });
        }
      }
    }

    return createdOrder;
  } finally {
    await session.endSession();
  }
};
