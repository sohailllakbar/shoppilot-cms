import type { Receiver } from "../../lib/address";
import { getStorefrontStorageItem, removeStorefrontStorageItem, setStorefrontStorageItem } from "../../lib/storefront";

export type CheckoutDetails = Receiver & {
  customerEmail: string;
  deliveryNote: string;
  /** "yes" or empty, like everything else that is kept as text. */
  isGift: string;
  giftWrap: string;
  giftMessage: string;
};

export const emptyDetails: CheckoutDetails = { customerName: "", customerEmail: "", customerPhone: "", country: "", shippingAddress: "", city: "", region: "", postcode: "", addressCode: "", deliveryNote: "", isGift: "", giftWrap: "", giftMessage: "" };

const key = "shoppilot_checkout_details";

const parse = (text: string | null): CheckoutDetails | null => {
  try {
    const value: unknown = JSON.parse(text ?? "null");
    if (!value || typeof value !== "object") return null;
    const saved = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(emptyDetails).map((name) => [name, typeof saved[name] === "string" ? saved[name] : ""])) as CheckoutDetails;
  } catch {
    return null;
  }
};

/** What was typed in this tab a moment ago, or else what the shopper asked this device to remember. */
export const readDetails = (): { details: CheckoutDetails; isRemembered: boolean } => {
  const remembered = parse(getStorefrontStorageItem(key));
  let typed: CheckoutDetails | null = null;
  try {
    typed = parse(sessionStorage.getItem(key));
  } catch {
    // Storage can be blocked; the form then simply starts empty.
  }
  return { details: typed ?? remembered ?? emptyDetails, isRemembered: Boolean(remembered) };
};

/** Lives as long as the tab, so signing in or going back to the bag does not empty the form. */
export const keepTyped = (details: CheckoutDetails) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(details));
  } catch {
    // The same as above.
  }
};

/** After the order. The note and the gift were for that one parcel, so they are never kept. */
export const finishDetails = (details: CheckoutDetails, remember: boolean) => {
  try {
    sessionStorage.removeItem(key);
    if (remember) setStorefrontStorageItem(key, JSON.stringify({ ...details, deliveryNote: "", isGift: "", giftWrap: "", giftMessage: "" }));
    else removeStorefrontStorageItem(key);
  } catch {
    // An order that is placed must never fail on this.
  }
};
