import { useEffect, useState } from "react";
import { getShopperToken, isExpiredShopper } from "./bag";
import { requestStorefrontApi } from "./storefront";

const updatedEvent = "shoppilot-cart-updated";
export const openBagEvent = "shoppilot-open-bag";

/** After every change, so the number beside the bag is right. */
export const notifyCartUpdated = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(updatedEvent));
};

const open = (isAdded: boolean) => {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(openBagEvent, { detail: { isAdded } }));
};

/** Opens the bag over the page. */
export const openBag = () => open(false);

/** Call after a successful "add to bag": the bag opens and says so. */
export const notifyCartAdded = () => open(true);

export function useCartCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const loadCount = async () => {
      const token = getShopperToken();
      if (!token) {
        setCount(0);
        return;
      }
      try {
        const payload = await requestStorefrontApi<{ cart?: { totalItems?: number } }>("/api/cart", {}, token);
        setCount(payload.data?.cart?.totalItems ?? 0);
      } catch (error) {
        // After a lost connection the bag still has what was in it.
        if (isExpiredShopper(error)) setCount(0);
      }
    };

    void loadCount();
    window.addEventListener(updatedEvent, loadCount);
    window.addEventListener("focus", loadCount);
    return () => {
      window.removeEventListener(updatedEvent, loadCount);
      window.removeEventListener("focus", loadCount);
    };
  }, []);

  return count;
}
