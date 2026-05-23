import mongoose, { type ClientSession, type Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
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
};

const getCartOrFail = async (userId: string, session?: ClientSession) => {
  const query = CartModel.findOne({ user: userId });
  const cart = session ? await query.session(session) : await query;

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, "Cart is empty");
  }

  return cart;
};

const getSnapshotPrice = (product: ProductDocument) => {
  return product.discountPrice ?? product.price;
};

const getSnapshotImage = (product: ProductDocument) => {
  return product.images[0] ?? "";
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

    if (cartItem.quantity > product.stock) {
      throw new ApiError(400, `Only ${product.stock} items available in stock for ${product.name}`);
    }

    const price = getSnapshotPrice(product);

    items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product),
      price,
      quantity: cartItem.quantity,
      total: price * cartItem.quantity
    });
  }

  return items;
};

const calculateCheckoutTotals = async (
  items: CheckoutItem[],
  input: CheckoutSummaryInput | CheckoutInput
) => {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const couponResult = input.couponCode ? await applyCouponToAmount(input.couponCode, subtotal) : null;
  const discount = couponResult?.discountAmount ?? 0;
  const totalAmount = Math.max(subtotal + input.deliveryFee - discount, 0);

  return {
    couponResult,
    deliveryFee: input.deliveryFee,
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
        await ProductModel.updateOne(
          { _id: item.product },
          { $inc: { stock: -item.quantity } },
          { session }
        );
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
