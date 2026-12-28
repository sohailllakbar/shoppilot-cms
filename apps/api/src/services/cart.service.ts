import type { Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import { checkPersonalText, lineSignature, variantSignature } from "../utils/personal-text.js";
import { assertOptionsChosen } from "../utils/product-options.js";
import { currentPrice } from "../utils/salePrices.js";
import { notEnoughLeft } from "../utils/stock.js";
import type { AddCartItemInput, UpdateCartItemInput } from "../validations/cart.validation.js";

type ProductDocument = Product & {
  _id: Types.ObjectId;
};

type SelectedOptionSnapshot = NonNullable<AddCartItemInput["selectedOptions"]>[number];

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

const emptyCart = {
  items: [],
  subtotal: 0,
  totalItems: 0
};

const guestCartDays = 30;
const guestCartExpiry = () => new Date(Date.now() + guestCartDays * 24 * 60 * 60 * 1000);

type CartOptions = { isGuest?: boolean; /** Add as many as there are left, instead of refusing. */ capToStock?: boolean };

/** An empty bag is nobody's any more: there is nothing left to write about. */
export const forgetContact = (cart: Cart) => {
  cart.contact = null;
  cart.remindedAt = null;
};

const recalculateCart = (cart: Cart) => {
  for (const item of cart.items) {
    item.total = roundMoney(item.price * item.quantity);
  }

  cart.subtotal = roundMoney(cart.items.reduce((sum, item) => sum + item.total, 0));
  cart.totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  if (cart.expiresAt) cart.expiresAt = guestCartExpiry();
  if (!cart.items.length) forgetContact(cart);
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

const ensureStockAvailable = (availableStock: number, quantity: number, productName: string) => {
  if (quantity > availableStock) {
    throw notEnoughLeft(productName, availableStock);
  }
};

const getSnapshotImage = (product: ProductDocument, variant?: ProductVariantSnapshot | null) => {
  if (variant?.image) return variant.image;

  return product.images[0] ?? "";
};

const variantSnapshot = (variant: unknown): ProductVariantSnapshot => {
  const plain = typeof (variant as { toObject?: () => unknown }).toObject === "function"
    ? (variant as { toObject: () => ProductVariantSnapshot }).toObject()
    : variant as ProductVariantSnapshot;

  return plain;
};

const resolveSelectedVariant = (
  product: ProductDocument,
  selectedOptions: SelectedOptionSnapshot[],
  selectedVariantId = ""
) => {
  const signature = variantSignature(selectedOptions);
  const variants = Array.isArray(product.variants) ? product.variants.map((variant) => variantSnapshot(variant)) : [];

  if (!variants.length) return null;

  const variant = variants.find((item) => (
    item.enabled !== false && (
      (selectedVariantId && item.id === selectedVariantId) ||
      item.optionSignature === signature
    )
  ));

  if (!variant) {
    throw new ApiError(400, "Selected product variant is not available");
  }

  return variant;
};

/** One product can be in the bag twice, with two names engraved. They come from the same pile. */
const countInCart = (cart: Cart, productId: string, variantId = "", except?: Cart["items"][number]) =>
  cart.items.reduce((sum, item) => (item !== except && item.product.toString() === productId && (item.variantId ?? "") === variantId ? sum + item.quantity : sum), 0);

const findCartItemIndex = (cart: Cart, productId: string, signature?: string) => {
  return cart.items.findIndex((item) => {
    if (item.product.toString() !== productId) return false;
    if (signature === undefined) return true;
    return (item.optionSignature ?? "") === signature;
  });
};

const getOrCreateCart = async (userId: string, isGuest = false) => {
  const cart = await CartModel.findOne({ user: userId });

  if (cart) {
    return cart;
  }

  return CartModel.create({
    user: userId,
    ...(isGuest ? { expiresAt: guestCartExpiry() } : {}),
    ...emptyCart
  });
};

/** Whether this product can be bought like this. Nothing is saved yet. */
const checkItem = async (input: AddCartItemInput) => {
  const product = await readProduct(input.product);
  assertOptionsChosen(product, input.selectedOptions);
  const selectedOptions = checkPersonalText(product, input.selectedOptions);
  return { input, product, selectedOptions, selectedVariant: resolveSelectedVariant(product, selectedOptions, input.selectedVariantId) };
};

const putInCart = (cart: Cart, { input, product, selectedOptions, selectedVariant }: Awaited<ReturnType<typeof checkItem>>, capToStock = false) => {
  const signature = lineSignature(selectedOptions);
  const existingItem = cart.items.find((item) => item.product.toString() === input.product && item.optionSignature === signature);
  const alreadyInCart = countInCart(cart, input.product, selectedVariant?.id);
  const stock = selectedVariant?.stock ?? product.stock;
  const quantity = capToStock ? Math.min(input.quantity, stock - alreadyInCart) : input.quantity;
  if (quantity <= 0) return;

  ensureStockAvailable(stock, alreadyInCart + quantity, product.name);

  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.price = currentPrice(product, selectedVariant);
    existingItem.name = product.name;
    existingItem.image = getSnapshotImage(product, selectedVariant);
    (existingItem as unknown as { selectedOptions: AddCartItemInput["selectedOptions"] }).selectedOptions = selectedOptions;
    existingItem.optionSignature = signature;
    existingItem.variantId = selectedVariant?.id ?? "";
    existingItem.variantTitle = selectedVariant?.title ?? "";
    existingItem.sku = selectedVariant?.sku || product.sku;
  } else {
    const price = currentPrice(product, selectedVariant);
    cart.items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product, selectedVariant),
      price,
      quantity,
      total: price * quantity,
      selectedOptions,
      optionSignature: signature,
      variantId: selectedVariant?.id ?? "",
      variantTitle: selectedVariant?.title ?? "",
      sku: selectedVariant?.sku || product.sku
    });
  }
};

/** Puts one or several products in the bag: all of them, or none when one cannot be bought. */
export const addToCart = async (userId: string, inputs: AddCartItemInput[], { isGuest = false, capToStock = false }: CartOptions = {}) => {
  const items = [];
  for (const input of inputs) items.push(await checkItem(input));
  // After the checks, so a refused product does not leave an empty bag behind.
  const cart = await getOrCreateCart(userId, isGuest);
  for (const item of items) putInCart(cart, item, capToStock);
  recalculateCart(cart);
  await cart.save();

  return cart;
};

export const addProductToCart = (userId: string, input: AddCartItemInput, options: CartOptions = {}) => addToCart(userId, [input], options);

type PricedCartProduct = Pick<ProductDocument, "price" | "discountPrice"> & { variants?: Array<Pick<ProductVariantSnapshot, "id" | "optionSignature" | "price" | "discountPrice">> };

/** A product may have become cheaper or dearer since it was put in the bag. Checkout asks today's price, so the bag shows it too. */
const refreshPrices = (cart: Cart) => {
  let hasChanged = false;
  for (const item of cart.items) {
    const product = item.product as unknown as PricedCartProduct | null;
    if (!product) continue;
    const variants = product.variants ?? [];
    const variant = variants.find(({ id, optionSignature }) => (item.variantId && id === item.variantId) || optionSignature === variantSignature(item.selectedOptions));
    // This size is gone: checkout says so.
    if (variants.length && !variant) continue;
    const price = currentPrice(product, variant);
    if (price === item.price) continue;
    item.price = price;
    hasChanged = true;
  }
  if (hasChanged) recalculateCart(cart);
  return hasChanged;
};

export const getCart = async (userId: string) => {
  const cart = await CartModel.findOne({ user: userId }).populate(
    "items.product",
    "name slug price discountPrice images stock isActive variants.id variants.optionSignature variants.price variants.discountPrice"
  );
  if (!cart) return { ...emptyCart };

  if (refreshPrices(cart)) await cart.save();
  const answer = cart.toObject();
  // Only needed for the price, and there can be hundreds of them.
  for (const { product } of answer.items) if (product) delete (product as unknown as PricedCartProduct).variants;
  return answer;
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

  const itemIndex = findCartItemIndex(cart, productId, input.optionSignature);

  if (itemIndex === -1) {
    throw new ApiError(404, "Cart item not found");
  }

  if (input.quantity === 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    const product = await readProduct(productId);
    const item = cart.items[itemIndex];
    if (!item) {
      throw new ApiError(404, "Cart item not found");
    }

    const selectedVariant = resolveSelectedVariant(product, item.selectedOptions ?? [], item.variantId);
    ensureStockAvailable(selectedVariant?.stock ?? product.stock, countInCart(cart, productId, selectedVariant?.id, item) + input.quantity, product.name);

    item.quantity = input.quantity;
    item.price = currentPrice(product, selectedVariant);
    item.name = product.name;
    item.image = getSnapshotImage(product, selectedVariant);
    item.variantId = selectedVariant?.id ?? "";
    item.variantTitle = selectedVariant?.title ?? "";
    item.sku = selectedVariant?.sku || product.sku;
  }

  recalculateCart(cart);
  await cart.save();

  return cart;
};

export const removeProductFromCart = async (userId: string, productId: string, optionSignature?: string) => {
  const cart = await CartModel.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, "Cart item not found");
  }

  const itemIndex = findCartItemIndex(cart, productId, optionSignature);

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
  recalculateCart(cart);
  await cart.save();

  return cart;
};

/** Moves a guest's bag into their account after they sign in. Items that can no longer be bought are left out. */
export const mergeGuestCart = async (userId: string, guestId: string) => {
  // Taken away first, so a repeated request cannot add everything twice.
  const guestCart = await CartModel.findOneAndDelete({ user: guestId, expiresAt: { $exists: true } }).select("+contact +remindedAt");

  for (const item of guestCart?.items ?? []) {
    try {
      await addProductToCart(userId, {
        product: item.product.toString(),
        quantity: item.quantity,
        selectedOptions: item.selectedOptions.map(({ optionId, optionLabel, valueId, valueLabel }) => ({ optionId, optionLabel, valueId, valueLabel })),
        selectedVariantId: item.variantId ?? ""
      }, { capToStock: true });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }

  // The shop may have written about it already, and must not write again because somebody signed in.
  if (guestCart?.contact) await CartModel.updateOne({ user: userId, "items.0": { $exists: true }, contact: null }, { $set: { contact: { ...guestCart.toObject().contact, code: "" }, remindedAt: guestCart.remindedAt ?? null } });

  return getCart(userId);
};
