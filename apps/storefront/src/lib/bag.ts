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

const sendToBag = async (path: string, body: unknown) => {
  const send = () => requestStorefrontApi<{ guestToken?: string }>(path, { method: "POST", body: JSON.stringify(body) }, getShopperToken());
  const response = await send().catch((cause: unknown) => {
    if (!isExpiredShopper(cause) || !getShopperToken()) throw cause;
    // Carry on as a guest rather than stopping somebody who wants to buy.
    forgetShopper();
    return send();
  });
  if (response.data?.guestToken) setStorefrontStorageItem(guestBagKey, response.data.guestToken);
};

let lastAdd: Promise<unknown> = Promise.resolve();
type About = { name: string; price: number };

/** Works with or without an account. One at a time, so two quick taps cannot start two guest bags. */
const addInTurn = (path: string, body: unknown, added: Array<{ item: BagItem; about: About }>) => {
  const add = lastAdd.then(() => sendToBag(path, body));
  lastAdd = add.catch(() => undefined);
  // With the name and price, the owner's ads learn that it was added.
  if (added.length) void add.then(() => trackMoment({ kind: "add", lines: added.map(({ item, about }) => ({ id: item.product, quantity: item.quantity, ...about })) }), () => undefined);
  return add;
};

export const addToBag = (item: BagItem, about?: About) => addInTurn("/api/cart", item, about ? [{ item, about }] : []);

/** A set, or a few products at once: all of them are added, or none. */
export const addSeveralToBag = (added: Array<{ item: BagItem; about: About }>) => addInTurn("/api/cart/together", { items: added.map(({ item }) => item) }, added);

/** The link in a message from the shop. What this browser has in its bag already comes first. */
export const openBagFromLink = async (code: string) => {
  if (getCustomerToken()) return;
  const own = getGuestToken();
  const current = own ? await requestStorefrontApi<{ cart?: { items: unknown[] } }>("/api/cart", {}, own).catch(() => null) : null;
  if (current?.data?.cart?.items.length) return;
  const { data } = await requestStorefrontApi<{ guestToken: string }>("/api/cart/open", { method: "POST", body: JSON.stringify({ code }) });
  if (data?.guestToken) setStorefrontStorageItem(guestBagKey, data.guestToken);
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
