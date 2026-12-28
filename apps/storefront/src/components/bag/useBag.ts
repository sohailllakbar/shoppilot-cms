import { t } from "@shoppilot/shared";
import { useRef, useState } from "react";
import { addToBag, forgetShopper, getShopperToken, isExpiredShopper, type BagItem } from "../../lib/bag";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { requestStorefrontApi } from "../../lib/storefront";
import { saveProduct } from "../../lib/wishlist";

export type BagLine = {
  product: string | { _id: string; slug?: string };
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  selectedOptions?: BagItem["selectedOptions"];
  optionSignature?: string;
  variantId?: string;
};

/** Something that is nearly reached: one more piece, or a little more money. */
export type BagHint = { offer: string; kind: "more" | "gift" | "first"; name: string; percent?: number; product?: string; missing?: number };

export type Bag = {
  items: BagLine[];
  /** The products alone, before any offer. */
  subtotal: number;
  totalItems: number;
  /** What the offers of the store take off, such as a set. */
  offers: Array<{ offer: string; label: string; amount: number }>;
  discount: number;
  /** What is left to pay, before delivery. */
  total: number;
  freeGift: { name: string; image: string } | null;
  hints: BagHint[];
};

const emptyBag: Bag = { items: [], subtotal: 0, totalItems: 0, offers: [], discount: 0, total: 0, freeGift: null, hints: [] };

export const productIdOf = (line: BagLine) => (typeof line.product === "string" ? line.product : line.product._id);
export const lineKey = (line: BagLine) => `${productIdOf(line)}-${line.optionSignature ?? "default"}`;

const words = (cause: unknown, otherwise: string) => (cause instanceof Error ? cause.message : otherwise);

/** The bag of this shopper, for the page and for the window over the page. */
export function useBag() {
  const [bag, setBag] = useState<Bag>(emptyBag);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  /** The line that is being saved. */
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  /** What was just taken out, so one tap brings it back. */
  const [removed, setRemoved] = useState<{ line: BagLine; isInWishlist: boolean } | null>(null);
  // Only the first load names the page of each product, so later answers borrow it.
  const slugs = useRef(new Map<string, string>());

  const show = (next?: Bag) => {
    const answer = next ?? emptyBag;
    for (const { product } of answer.items) if (typeof product !== "string" && product.slug) slugs.current.set(product._id, product.slug);
    setBag(answer);
  };

  const load = async () => {
    const token = getShopperToken();
    setError("");
    setRemoved(null);
    if (!token) {
      show();
      setState("ready");
      return;
    }
    setState((current) => (current === "ready" ? current : "loading"));
    try {
      const response = await requestStorefrontApi<{ cart: Bag }>("/api/cart", {}, token);
      show(response.data?.cart);
      setState("ready");
    } catch (cause) {
      // A sign-in or a guest bag that is too old starts empty. Anything else must not look like an empty bag.
      if (isExpiredShopper(cause)) {
        forgetShopper();
        show();
        setState("ready");
        return;
      }
      setError(words(cause, t("Your bag could not load. Please try again.")));
      setState("failed");
    }
  };

  const save = async (key: string, work: () => Promise<void>, otherwise: string) => {
    setBusy(key);
    setError("");
    try {
      await work();
      notifyCartUpdated();
    } catch (cause) {
      setError(words(cause, otherwise));
    } finally {
      setBusy("");
    }
  };

  const setQuantity = (line: BagLine, quantity: number) =>
    save(lineKey(line), async () => {
      setRemoved(null);
      const response = await requestStorefrontApi<{ cart: Bag }>(`/api/cart/${productIdOf(line)}`, { method: "PATCH", body: JSON.stringify({ quantity, optionSignature: line.optionSignature }) }, getShopperToken());
      show(response.data?.cart);
    }, t("We could not change your bag. Please try again."));

  const takeOut = async (line: BagLine) => {
    const query = line.optionSignature ? `?optionSignature=${encodeURIComponent(line.optionSignature)}` : "";
    const response = await requestStorefrontApi<{ cart: Bag }>(`/api/cart/${productIdOf(line)}${query}`, { method: "DELETE" }, getShopperToken());
    show(response.data?.cart);
  };

  const remove = (line: BagLine) =>
    save(lineKey(line), async () => {
      await takeOut(line);
      setRemoved({ line, isInWishlist: false });
    }, t("We could not take this out. Please try again."));

  const moveToWishlist = (line: BagLine) =>
    save(lineKey(line), async () => {
      await saveProduct(productIdOf(line), true);
      await takeOut(line);
      setRemoved({ line, isInWishlist: true });
    }, t("We could not move this. Please try again."));

  const clear = () =>
    save("clear", async () => {
      setRemoved(null);
      const response = await requestStorefrontApi<{ cart: Bag }>("/api/cart", { method: "DELETE" }, getShopperToken());
      show(response.data?.cart);
    }, t("We could not empty your bag. Please try again."));

  const undo = () => {
    if (!removed) return Promise.resolve();
    const { line } = removed;
    return save("undo", async () => {
      await addToBag({ product: productIdOf(line), quantity: line.quantity, selectedOptions: line.selectedOptions, selectedVariantId: line.variantId || undefined });
      setRemoved(null);
      const response = await requestStorefrontApi<{ cart: Bag }>("/api/cart", {}, getShopperToken());
      show(response.data?.cart);
    }, t("We could not bring this back. Please add it again."));
  };

  return { bag, state, busy, error, removed, load, setQuantity, remove, moveToWishlist, clear, undo, slugOf: (line: BagLine) => slugs.current.get(productIdOf(line)) };
}

export type UsedBag = ReturnType<typeof useBag>;
