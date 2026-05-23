import type { Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import type { AddCartItemInput, UpdateCartItemInput } from "../validations/cart.validation.js";

type ProductDocument = Product & {
  _id: Types.ObjectId;
};

const emptyCart = {
  items: [],
  subtotal: 0,
  totalItems: 0
};

const recalculateCart = (cart: Cart) => {
  for (const item of cart.items) {
    item.total = item.price * item.quantity;
  }

  cart.subtotal = cart.items.reduce((sum, item) => sum + item.total, 0);
  cart.totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
};

const readProduct = async (productId: string) => {
  const product = (await ProductModel.findById(productId)) as ProductDocument | null;

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (!product.isActive) {
    throw new ApiError(400, "Product is not available");
  }

  return product;
};

const ensureStockAvailable = (product: ProductDocument, quantity: number) => {
  if (quantity > product.stock) {
    throw new ApiError(400, `Only ${product.stock} items available in stock`);
  }
};

const getSnapshotPrice = (product: ProductDocument) => {
  return product.discountPrice ?? product.price;
};

const getSnapshotImage = (product: ProductDocument) => {
  return product.images[0] ?? "";
};

const getOrCreateCart = async (userId: string) => {
  const cart = await CartModel.findOne({ user: userId });

  if (cart) {
    return cart;
  }

  return CartModel.create({
    user: userId,
    ...emptyCart
  });
};

export const addProductToCart = async (userId: string, input: AddCartItemInput) => {
  const product = await readProduct(input.product);
  const cart = await getOrCreateCart(userId);
  const existingItem = cart.items.find((item) => item.product.toString() === input.product);
  const nextQuantity = (existingItem?.quantity ?? 0) + input.quantity;

  ensureStockAvailable(product, nextQuantity);

  if (existingItem) {
    existingItem.quantity = nextQuantity;
    existingItem.price = getSnapshotPrice(product);
    existingItem.name = product.name;
    existingItem.image = getSnapshotImage(product);
  } else {
    cart.items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product),
      price: getSnapshotPrice(product),
      quantity: input.quantity,
      total: getSnapshotPrice(product) * input.quantity
    });
  }

  recalculateCart(cart);
  await cart.save();

  return cart;
};

export const getCart = async (userId: string) => {
  const cart = await CartModel.findOne({ user: userId }).populate(
    "items.product",
    "name slug price discountPrice images stock isActive"
  );

  return (
    cart ?? {
      ...emptyCart
    }
  );
};

export const updateCartItemQuantity = async (
  userId: string,
  productId: string,
  input: UpdateCartItemInput
) => {
  const cart = await CartModel.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, "Cart item not found");
  }

  const itemIndex = cart.items.findIndex((item) => item.product.toString() === productId);

  if (itemIndex === -1) {
    throw new ApiError(404, "Cart item not found");
  }

  if (input.quantity === 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    const product = await readProduct(productId);

    ensureStockAvailable(product, input.quantity);

    const item = cart.items[itemIndex];
    if (!item) {
      throw new ApiError(404, "Cart item not found");
    }

    item.quantity = input.quantity;
    item.price = getSnapshotPrice(product);
    item.name = product.name;
    item.image = getSnapshotImage(product);
  }

  recalculateCart(cart);
  await cart.save();

  return cart;
};

export const removeProductFromCart = async (userId: string, productId: string) => {
  const cart = await CartModel.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, "Cart item not found");
  }

  const itemIndex = cart.items.findIndex((item) => item.product.toString() === productId);

  if (itemIndex === -1) {
    throw new ApiError(404, "Cart item not found");
  }

  cart.items.splice(itemIndex, 1);

  recalculateCart(cart);
  await cart.save();

  return cart;
};

export const clearCart = async (userId: string) => {
  const cart = await getOrCreateCart(userId);

  cart.items.splice(0, cart.items.length);
  cart.subtotal = 0;
  cart.totalItems = 0;

  await cart.save();

  return cart;
};
