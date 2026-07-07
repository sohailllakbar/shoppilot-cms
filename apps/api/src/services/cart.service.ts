import type { Types } from "mongoose";
import { CartModel, type Cart } from "../models/cart.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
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

const ensureStockAvailable = (availableStock: number, quantity: number, productName: string) => {
  if (quantity > availableStock) {
    throw new ApiError(400, `Only ${availableStock} items available in stock for ${productName}`);
  }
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

const optionSignature = (selectedOptions: AddCartItemInput["selectedOptions"] = []) =>
  selectedOptions
    .map((option) => `${option.optionId}:${option.valueId}`)
    .sort()
    .join("|");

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
  const signature = optionSignature(selectedOptions);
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

const validateSelectedOptions = (product: ProductDocument, selectedOptions: AddCartItemInput["selectedOptions"] = []) => {
  const productOptions = Array.isArray(product.options) ? product.options.filter((option) => option.showOnStorefront !== false) : [];
  const selectedMap = new Map(selectedOptions.map((option) => [option.optionId, option.valueId]));

  for (const option of productOptions) {
    if (option.required && !selectedMap.has(option.id)) {
      throw new ApiError(400, `Please select ${option.name}`);
    }
    const selectedValue = selectedMap.get(option.id);
    if (!selectedValue) continue;
    const validChoice = option.choices.some((choice) => choice.enabled !== false && choice.id === selectedValue);
    if (!validChoice) throw new ApiError(400, `${option.name} selection is not available`);
  }
};

const findCartItemIndex = (cart: Cart, productId: string, signature?: string) => {
  return cart.items.findIndex((item) => {
    if (item.product.toString() !== productId) return false;
    if (signature === undefined) return true;
    return (item.optionSignature ?? "") === signature;
  });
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
  validateSelectedOptions(product, input.selectedOptions);
  const selectedVariant = resolveSelectedVariant(product, input.selectedOptions, input.selectedVariantId);
  const signature = optionSignature(input.selectedOptions);
  const existingItem = cart.items.find((item) => item.product.toString() === input.product && item.optionSignature === signature);
  const nextQuantity = (existingItem?.quantity ?? 0) + input.quantity;

  ensureStockAvailable(selectedVariant?.stock ?? product.stock, nextQuantity, product.name);

  if (existingItem) {
    existingItem.quantity = nextQuantity;
    existingItem.price = getSnapshotPrice(product, selectedVariant);
    existingItem.name = product.name;
    existingItem.image = getSnapshotImage(product, selectedVariant);
    (existingItem as unknown as { selectedOptions: AddCartItemInput["selectedOptions"] }).selectedOptions = input.selectedOptions;
    existingItem.optionSignature = signature;
    existingItem.variantId = selectedVariant?.id ?? "";
    existingItem.variantTitle = selectedVariant?.title ?? "";
    existingItem.sku = selectedVariant?.sku || product.sku;
  } else {
    const price = getSnapshotPrice(product, selectedVariant);
    cart.items.push({
      product: product._id,
      name: product.name,
      image: getSnapshotImage(product, selectedVariant),
      price,
      quantity: input.quantity,
      total: price * input.quantity,
      selectedOptions: input.selectedOptions,
      optionSignature: signature,
      variantId: selectedVariant?.id ?? "",
      variantTitle: selectedVariant?.title ?? "",
      sku: selectedVariant?.sku || product.sku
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
    ensureStockAvailable(selectedVariant?.stock ?? product.stock, input.quantity, product.name);

    item.quantity = input.quantity;
    item.price = getSnapshotPrice(product, selectedVariant);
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
  cart.subtotal = 0;
  cart.totalItems = 0;

  await cart.save();

  return cart;
};
