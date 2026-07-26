import mongoose, { type ClientSession, type Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { applyCouponToAmount } from "./coupon.service.js";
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

const getSnapshotPrice = (product: ProductDocument, variant?: ProductVariantSnapshot | null) => {
  if (variant && variant.price !== null && variant.price !== undefined) {
    return variant.discountPrice ?? variant.price;
  }

  return product.discountPrice ?? product.price;
};

const getSnapshotImage = (product: ProductDocument, variant?: ProductVariantSnapshot | null) => {
  if (variant?.image) return variant.image;

  return product.images[0] ?? "";
};

const assertPaymentMethodEnabled = async (paymentMethod: CheckoutInput["paymentMethod"]) => {
  const settings = await SettingsModel.findOne({}).lean();
  const isEnabled =
    paymentMethod === "cash_on_delivery"
      ? settings?.cashOnDeliveryEnabled !== false
      : paymentMethod === "bank_transfer"
        ? settings?.bankTransferEnabled === true
        : settings?.onlinePaymentEnabled === true;

  if (!isEnabled) {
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

  for (const cartItem of cart.items) {
    const product = await readProductForCheckout(cartItem.product.toString(), session);
    const variant = resolveCartVariant(product, cartItem.variantId, cartItem.optionSignature);
    const availableStock = variant?.stock ?? product.stock;

    if (cartItem.quantity > availableStock) {
      throw new ApiError(400, `Only ${availableStock} items available in stock for ${product.name}`);
    }

    const price = getSnapshotPrice(product, variant);

    items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product, variant),
      price,
      quantity: cartItem.quantity,
      total: price * cartItem.quantity,
      variantId: variant?.id ?? cartItem.variantId ?? "",
      variantTitle: variant?.title ?? cartItem.variantTitle ?? "",
      sku: variant?.sku || cartItem.sku || product.sku,
      selectedOptions: cartItem.selectedOptions ?? []
    });
  }

  return items;
};

// Pure so it can be unit tested without a database — every client store's
// checkout total depends on getting this right.
export const calculateDeliveryFee = (subtotal: number, baseDeliveryFee: number, freeDeliveryThreshold: number) => {
  const normalizedBaseFee = Math.max(0, baseDeliveryFee);
  const normalizedThreshold = Math.max(0, freeDeliveryThreshold);

  if (normalizedThreshold > 0 && subtotal >= normalizedThreshold) {
    return 0;
  }

  return normalizedBaseFee;
};

export const calculateOrderTotal = (subtotal: number, deliveryFee: number, discount: number) =>
  Math.max(subtotal + deliveryFee - discount, 0);

const calculateCheckoutTotals = async (
  items: CheckoutItem[],
  input: CheckoutSummaryInput | CheckoutInput
) => {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const couponResult = input.couponCode ? await applyCouponToAmount(input.couponCode, subtotal) : null;
  const discount = couponResult?.discountAmount ?? 0;
  const settings = await SettingsModel.findOne({}).lean();
  const deliveryFee = calculateDeliveryFee(subtotal, settings?.deliveryFee ?? 0, settings?.freeDeliveryThreshold ?? 0);
  const totalAmount = calculateOrderTotal(subtotal, deliveryFee, discount);

  return {
    couponResult,
    deliveryFee,
    discount,
    subtotal,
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
    couponCode: totals.couponResult?.code ?? input.couponCode ?? null,
    totalAmount: totals.totalAmount
  };
};

export const completeCheckout = async (userId: string, input: CheckoutInput) => {
  await assertPaymentMethodEnabled(input.paymentMethod);
  const session = await mongoose.startSession();

  try {
    let createdOrder = null;

    await session.withTransaction(async () => {
      const cart = await getCartOrFail(userId, session);
      const items = await buildCheckoutItems(cart, session);
      const totals = await calculateCheckoutTotals(items, input);
      const [order] = await OrderModel.create(
        [
          {
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            customerPhone: input.customerPhone,
            shippingAddress: input.shippingAddress,
            items,
            subtotal: totals.subtotal,
            deliveryFee: totals.deliveryFee,
            discount: totals.discount,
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

    return createdOrder;
  } finally {
    await session.endSession();
  }
};
