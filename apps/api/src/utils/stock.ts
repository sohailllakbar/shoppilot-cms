import type { ClientSession, Types } from "mongoose";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "./api-error.js";

// Matches the dashboard's default low-stock threshold (see
// productAnalyticsSchema in analytics.validation.ts) — kept as a literal
// here rather than imported so this notification's meaning ("about to hit
// the same threshold analytics warns about") stays correct even if a future
// change makes that default configurable per-store.
export const LOW_STOCK_NOTIFY_THRESHOLD = 5;

// Pure so the crossing rule (fire once, right when a restock-worthy line is
// first crossed, not on every order while it stays low) can be unit tested
// without a database.
export const didCrossLowStockThreshold = (stockBefore: number, quantity: number, threshold: number) => {
  const stockAfter = stockBefore - quantity;
  return stockBefore > threshold && stockAfter <= threshold;
};

/** A shopper reads this at the worst moment, so it says plainly what is left. */
export const notEnoughLeft = (name: string, left: number) => new ApiError(400, left > 0 ? `Only ${left} left of ${name}` : `Sorry, ${name} is sold out`);

type ProductDocument = Product & { _id: Types.ObjectId };

type ProductVariantSnapshot = {
  id: string;
  stock: number;
  enabled?: boolean;
};

const variantSnapshot = (variant: unknown): ProductVariantSnapshot => {
  const plain =
    typeof (variant as { toObject?: () => unknown }).toObject === "function"
      ? (variant as { toObject: () => ProductVariantSnapshot }).toObject()
      : (variant as ProductVariantSnapshot);

  return plain;
};

/** Resolves an order line's variant by id, rejecting a disabled or missing one. Returns null for a non-variant product (no variantId given). */
export const resolveOrderItemVariant = (product: ProductDocument, variantId = ""): ProductVariantSnapshot | null => {
  if (!variantId) return null;

  const variants = Array.isArray(product.variants) ? product.variants.map((variant) => variantSnapshot(variant)) : [];
  const variant = variants.find((item) => item.enabled !== false && item.id === variantId);

  if (!variant) {
    throw new ApiError(400, `${product.name} variant is no longer available`);
  }

  return variant;
};

export const getAvailableStock = (product: ProductDocument, variant: ProductVariantSnapshot | null) =>
  variant ? variant.stock : product.stock;

/**
 * Shared by every order-creation path (checkout.service.ts's authenticated
 * cart checkout and order.service.ts's public guest-order path) so stock
 * correctness can't drift between them the way it did before F: previously
 * only the cart checkout actually decremented stock, letting the public
 * order path oversell indefinitely.
 *
 * Validates the requested quantity against real, current stock and
 * decrements it atomically within the given session (must be inside an
 * active transaction — the caller creates the Order document in the same
 * transaction so a stock reservation can never persist without a matching
 * order, or vice versa). Throws 400 if there isn't enough stock.
 */
export const reserveProductStock = async (
  productId: string,
  variantId: string | undefined,
  quantity: number,
  session: ClientSession
): Promise<{ productName: string; productObjectId: Types.ObjectId; stockBefore: number }> => {
  const product = (await ProductModel.findById(productId).session(session)) as ProductDocument | null;

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const variant = resolveOrderItemVariant(product, variantId);
  const availableStock = getAvailableStock(product, variant);

  if (quantity > availableStock) {
    throw notEnoughLeft(product.name, availableStock);
  }

  if (variant) {
    await ProductModel.updateOne(
      { _id: product._id, "variants.id": variant.id },
      { $inc: { stock: -quantity, "variants.$.stock": -quantity } },
      { session }
    );
  } else {
    await ProductModel.updateOne({ _id: product._id }, { $inc: { stock: -quantity } }, { session });
  }

  return { productName: product.name, productObjectId: product._id, stockBefore: availableStock };
};

/** Puts an order line back on the shelf. Must run in the same transaction as the order change that caused it. */
export const releaseProductStock = async (productId: Types.ObjectId | string, variantId: string | null | undefined, quantity: number, session: ClientSession) => {
  if (variantId) {
    const updated = await ProductModel.updateOne(
      { _id: productId, "variants.id": variantId },
      { $inc: { stock: quantity, "variants.$.stock": quantity } },
      { session }
    );
    if (updated.matchedCount) return;
  }
  // No variant, or it was removed since. A deleted product simply matches nothing.
  await ProductModel.updateOne({ _id: productId }, { $inc: { stock: quantity } }, { session });
};
