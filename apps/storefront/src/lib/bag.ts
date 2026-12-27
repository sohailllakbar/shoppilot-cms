import { clearCustomerToken, getCustomerToken, getStorefrontStorageItem, removeStorefrontStorageItem, requestStorefrontApi, saveCustomerToken, setStorefrontStorageItem, StorefrontApiError } from "./storefront";
import { trackMoment } from "./tracking";
import { moveGuestWishlist } from "./wishlist";

const guestBagKey = "shoppilot_guest_bag";

const getGuestToken = () => getStorefrontStorageItem(guestBagKey) ?? "";

/** The signed-in customer, or else this browser's guest bag. Empty until a guest adds something. */
export const getShopperToken = () => getCustomerToken() || getGuestToken();

/** After the server refused the token: the sign-in has ended, or the guest bag is too old. */
export const forgetShopper = () => {
  if (getCustomerToken()) clearCustomerToken();
  else removeStorefrontStorageItem(guestBagKey);
};

export const isExpiredShopper = (cause: unknown) => cause instanceof StorefrontApiError && cause.status === 401;

export type BagItem = {
  product: string;
  quantity: number;
  selectedOptions?: Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>;
  selectedVariantId?: string;
};

const sendItem = async (item: BagItem) => {
  const send = () => requestStorefrontApi<{ guestToken?: string }>("/api/cart", { method: "POST", body: JSON.stringify(item) }, getShopperToken());
  const response = await send().catch((cause: unknown) => {
    if (!isExpiredShopper(cause) || !getShopperToken()) throw cause;
    // Carry on as a guest rather than stopping somebody who wants to buy.
    forgetShopper();
    return send();
  });
  if (response.data?.guestToken) setStorefrontStorageItem(guestBagKey, response.data.guestToken);
};

let lastAdd: Promise<unknown> = Promise.resolve();

/**
 * Works with or without an account. One at a time, so two quick taps cannot start two guest bags.
 * With the name and price, the owner's ads learn that it was added.
 */
export const addToBag = (item: BagItem, about?: { name: string; price: number }) => {
  const add = lastAdd.then(() => sendItem(item));
  lastAdd = add.catch(() => undefined);
  if (about) void add.then(() => trackMoment({ kind: "add", lines: [{ id: item.product, quantity: item.quantity, ...about }] }), () => undefined);
  return add;
};

/** Saves the sign-in and moves what the shopper collected as a guest into their account. */
export const startCustomerSession = async (token: string) => {
  saveCustomerToken(token);
  await Promise.all([moveGuestBag(token), moveGuestWishlist(token)]);
};

const moveGuestBag = async (token: string) => {
  const guestToken = getGuestToken();
  if (!guestToken) return;
  try {
    await requestStorefrontApi("/api/cart/merge", { method: "POST", body: JSON.stringify({ guestToken }) }, token);
    removeStorefrontStorageItem(guestBagKey);
  } catch (cause) {
    // Refused means there is nothing left to move. After a dropped connection it is tried at the next sign-in.
    if (cause instanceof StorefrontApiError && cause.status >= 400 && cause.status < 500 && cause.status !== 429) removeStorefrontStorageItem(guestBagKey);
  }
};
