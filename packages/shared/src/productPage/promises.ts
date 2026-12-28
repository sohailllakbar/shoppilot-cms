import { ownWords } from "../storePromises";

export type PromiseId = "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";
export type ProductPromiseIcon = "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
export type ProductPromise = { id: PromiseId; enabled: boolean; order: number; title: string; text: string; icon: ProductPromiseIcon; settings: Record<string, unknown> };

/** Delivery, returns and payment write themselves from the store's settings while their text is empty. */
export const standardPromises: ProductPromise[] = [
  { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "", icon: "truck", settings: {} },
  { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "", icon: "refresh", settings: {} },
  { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield", settings: {} },
  { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support", settings: {} },
  { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge", settings: {} },
  { id: "payment", enabled: true, order: 5, title: "Payment options", text: "", icon: "payment", settings: {} }
];

/** What a store had before each promise had a title and a text of its own. */
type OlderSettings = {
  productPageShippingInfoTitle?: string;
  productPageShippingInfoText?: string;
  productPageCareInfoTitle?: string;
  productPageCareInfoText?: string;
  productPageShowShippingInfo?: boolean;
  productPageShowAskQuestion?: boolean;
};

/** Older stores saved the help for choosing under the title of the washing instructions. */
const helpTitle = (title: string | undefined) => (title?.trim() === "Care instructions" ? "" : title?.trim() ?? "");

/** The promises near the button in the owner's order, with the owner's words where there are any. */
export const productPromises = (saved: Array<Partial<ProductPromise>> | undefined, older: OlderSettings = {}): ProductPromise[] => {
  const hasSaved = Boolean(saved?.length);
  return standardPromises
    .map((standard) => {
      const own = saved?.find(({ id }) => id === standard.id);
      const isDelivery = standard.id === "delivery";
      const isSupport = standard.id === "support";
      const wasShown = isDelivery ? older.productPageShowShippingInfo !== false : isSupport ? older.productPageShowAskQuestion !== false : standard.enabled;
      const olderTitle = isDelivery ? ownWords(older.productPageShippingInfoTitle) : isSupport ? helpTitle(older.productPageCareInfoTitle) : "";
      const olderText = isDelivery ? ownWords(older.productPageShippingInfoText) : isSupport ? ownWords(older.productPageCareInfoText) : "";
      return {
        ...standard,
        enabled: own?.enabled ?? (hasSaved ? standard.enabled : wasShown),
        order: own?.order ?? standard.order,
        title: (isSupport ? helpTitle(own?.title) : own?.title) || olderTitle || standard.title,
        text: ownWords(own?.text) || olderText || standard.text,
        icon: own?.icon || standard.icon,
        settings: own?.settings ?? {}
      };
    })
    .sort((first, second) => first.order - second.order)
    .map((promise, order) => ({ ...promise, order }));
};
