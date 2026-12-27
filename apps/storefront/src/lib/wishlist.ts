import { useCallback, useSyncExternalStore } from "react";
import { clearCustomerToken, getCustomerToken, getStorefrontStorageItem, removeStorefrontStorageItem, requestStorefrontApi, setStorefrontStorageItem, StorefrontApiError, type Product } from "./storefront";

/**
 * One list of saved products for every heart on the page. Somebody without an account keeps it on
 * this device; signing in moves it into the account.
 */
const guestKey = "shoppilot_guest_wishlist";
const maxSaved = 100;
const nothing: readonly string[] = [];

type WishlistAnswer = { wishlist: Array<{ product: Product | null }> };

let saved = nothing;
let changes = 0;
let lastChange: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

const show = (next: readonly string[]) => {
  saved = next.length ? next : nothing;
  changes += 1;
  listeners.forEach((listener) => listener());
};

const onlyIds = (values: unknown[]) => [...new Set(values.filter((id): id is string => typeof id === "string" && /^[a-f\d]{24}$/i.test(id)))].slice(0, maxSaved);

const readGuestList = (): string[] => {
  try {
    const value: unknown = JSON.parse(getStorefrontStorageItem(guestKey) || "[]");
    return Array.isArray(value) ? onlyIds(value) : [];
  } catch {
    return [];
  }
};

const keepOnDevice = (ids: readonly string[]) => {
  try {
    if (ids.length) setStorefrontStorageItem(guestKey, JSON.stringify(ids.slice(0, maxSaved)));
    else removeStorefrontStorageItem(guestKey);
  } catch {
    // Storage can be full or blocked; the hearts then last until the page is closed.
  }
};

const hasStatus = (cause: unknown, status: number) => cause instanceof StorefrontApiError && cause.status === status;

const readAccountList = async (token: string) => {
  const { data } = await requestStorefrontApi<WishlistAnswer>("/api/wishlist", {}, token);
  return (data?.wishlist ?? []).flatMap(({ product }) => (product ? [product] : []));
};

/** Reads the list again, for example after signing in or out. */
export const refreshWishlist = async () => {
  // A heart that is just being saved is not in the account yet.
  await lastChange;
  const token = getCustomerToken();
  if (!token) {
    show(readGuestList());
    return;
  }
  const before = changes;
  try {
    const products = await readAccountList(token);
    // A heart that was tapped meanwhile knows better.
    if (before === changes) show(products.map(({ _id }) => _id));
  } catch (cause) {
    if (before === changes && hasStatus(cause, 401)) show(readGuestList());
  }
};

/** Products by id, in the same order. What left the shop is missing. */
const loadProducts = async (ids: string[]) => {
  const { data } = await requestStorefrontApi<{ items: Product[] }>(`/api/products?ids=${ids.join(",")}&limit=${maxSaved}&sort=newest`);
  const found = new Map((data?.items ?? []).map((product) => [product._id, product]));
  return ids.flatMap((id) => found.get(id) ?? []);
};

/** A list that somebody sent as a link: /wishlist?list=id,id */
export const loadSharedProducts = async (list: string) => {
  const ids = onlyIds(list.split(","));
  return ids.length ? loadProducts(ids) : [];
};

/** The saved products themselves, newest first, with today's price and stock. */
export const loadSavedProducts = async (): Promise<Product[]> => {
  const token = getCustomerToken();
  if (token) {
    try {
      const products = await readAccountList(token);
      show(products.map(({ _id }) => _id));
      return products;
    } catch (cause) {
      if (!hasStatus(cause, 401)) throw cause;
      // The sign-in has ended. What this device keeps is still here.
      clearCustomerToken();
    }
  }
  const ids = readGuestList();
  if (!ids.length) {
    show(nothing);
    return [];
  }
  const products = await loadProducts(ids);
  // A product that left the shop would make the number beside the heart wrong for ever.
  keepOnDevice(products.map(({ _id }) => _id));
  show(products.map(({ _id }) => _id));
  return products;
};

const change = async (productId: string, isSaved: boolean) => {
  const token = getCustomerToken();
  if (token) {
    try {
      await (isSaved
        ? requestStorefrontApi("/api/wishlist", { method: "POST", body: JSON.stringify({ product: productId }) }, token)
        : requestStorefrontApi(`/api/wishlist/${productId}`, { method: "DELETE" }, token));
      return;
    } catch (cause) {
      // It already is the way the shopper wants it.
      if (hasStatus(cause, isSaved ? 409 : 404)) return;
      if (!hasStatus(cause, 401)) throw cause;
      clearCustomerToken();
    }
  }
  const others = readGuestList().filter((id) => id !== productId);
  keepOnDevice(isSaved ? [productId, ...others] : others);
};

const withProduct = (productId: string, isSaved: boolean) => {
  const others = saved.filter((id) => id !== productId);
  return isSaved ? [productId, ...others] : others;
};

/** The heart answers at once. When the shop could not be reached it goes back, and the reason is thrown. */
export const saveProduct = async (productId: string, isSaved: boolean) => {
  show(withProduct(productId, isSaved));
  // One after the other, so a quick second tap cannot overtake the first.
  const mine = lastChange.then(() => change(productId, isSaved));
  lastChange = mine.catch(() => undefined);
  try {
    await mine;
  } catch (cause) {
    show(withProduct(productId, !isSaved));
    throw cause;
  }
};

export const clearWishlist = async () => {
  await lastChange;
  const token = getCustomerToken();
  if (token) await requestStorefrontApi("/api/wishlist", { method: "DELETE" }, token);
  else keepOnDevice(nothing);
  show(nothing);
};

/** Moves the list of this device into the account that was just opened. */
export const moveGuestWishlist = async (token: string) => {
  const products = readGuestList();
  if (!products.length) return;
  try {
    await requestStorefrontApi("/api/wishlist/merge", { method: "POST", body: JSON.stringify({ products }) }, token);
    keepOnDevice(nothing);
  } catch (cause) {
    // After a dropped connection it is tried at the next sign-in. A list that was refused never works.
    if (hasStatus(cause, 400)) keepOnDevice(nothing);
  }
};

const refresh = () => void refreshWishlist();

const subscribe = (listener: () => void) => {
  if (!listeners.size) {
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("focus", refresh);
    window.removeEventListener("storage", refresh);
  };
};

/** The ids of the saved products, newest first. */
export const useSavedIds = () => useSyncExternalStore(subscribe, () => saved, () => nothing);

export const useIsSaved = (productId: string) => useSyncExternalStore(subscribe, useCallback(() => saved.includes(productId), [productId]), () => false);
