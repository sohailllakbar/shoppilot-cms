import { inShopperLanguage, learnWords, t, tMessage } from "@shoppilot/shared";
import type { PayToAccount, PersonalText, PhotoStoryRow, ProductBeforeAfter, SizeChart, TrackingSettings, Words } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { readFirstAnswers } from "./firstAnswers";
import { inLanguage, type PageLanguage } from "./language";
import { resolveStoreSlugFromHost, shopOfPage, storeSlugHeaderName } from "./store-slug";

export type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
  /** What the owner's texts in this answer are in the shop's second language. */
  words?: Record<string, string>;
  errors?: Array<{ field: string; message: string }>;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Category = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive?: boolean;
  liveProductCount?: number;
  /** The category's own photo, or one of its products. */
  coverImage?: string;
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  /** The size chart only comes with a single product, not with lists. */
  category?: string | (Pick<Category, "_id" | "name" | "slug"> & { sizeChart?: SizeChart | null }) | null;
  price: number;
  discountPrice?: number | null;
  /** The last moment of the sale this price belongs to. */
  saleEndsAt?: string | null;
  images: string[];
  sizes?: string[];
  colors?: string[];
  attributes?: ProductAttributeValue[];
  options?: ProductOption[];
  variants?: ProductVariant[];
  stock: number;
  sku?: string;
  tags?: string[];
  isFeatured?: boolean;
  isActive?: boolean;
  saleLabel?: string;
  /** Whole products on the product page; only ids in lists. */
  goesWith?: Array<Product | string>;
  photoStory?: PhotoStoryRow[];
  beforeAfter?: ProductBeforeAfter | null;
  personalText?: PersonalText | null;
};

/** Products that cost less when they are bought together: so many percent off, or a price of their own. */
export type ProductSet = { _id: string; name: string; percent: number | null; price: number | null; products: Product[] };

/** Another offer that counts for this product, in the owner's words. */
export type ProductOffer = { _id: string; kind: "more" | "gift" | "first"; name: string };

export type ProductAttributeValue = {
  id: string;
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "boolean" | "select" | "multiSelect" | "color" | "measurement" | "url";
  groupLabel?: string;
  value?: string | number | boolean | string[] | null;
  measurement?: { value: number; unit: string } | null;
  unit?: string;
  showOnStorefront?: boolean;
  order?: number;
};

export type ProductOptionChoice = {
  id: string;
  label: string;
  value: string;
  colorHex?: string;
  image?: string;
  order?: number;
  enabled?: boolean;
};

export type ProductOption = {
  id: string;
  name: string;
  key: string;
  type: "select" | "button" | "color";
  required?: boolean;
  showOnStorefront?: boolean;
  supportLabel?: string;
  supportUrl?: string;
  order?: number;
  choices: ProductOptionChoice[];
  source?: "definition" | "legacy" | "custom";
};

export type ProductVariantOptionValue = {
  optionId: string;
  optionLabel: string;
  valueId: string;
  valueLabel: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  optionSignature: string;
  optionValues: ProductVariantOptionValue[];
  sku?: string;
  price?: number | null;
  discountPrice?: number | null;
  stock: number;
  image?: string;
  enabled?: boolean;
};

export type Collection = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  /** The collection's own photo, or one of its products. */
  coverImage?: string;
  /** Used on phones, when the store has added one. */
  mobileImage?: string;
  metaTitle?: string;
  metaDescription?: string;
  /** Shown when a link to this collection is shared. */
  ogImage?: string;
  sourceType?: string;
  isActive?: boolean;
};

export type CollectionDetailResponse = {
  collection: Collection;
  products: Product[];
  pagination: Pagination;
};

export type ProductListResponse = {
  items: Product[];
  /** Set when nothing answered every searched word, so these answer only some of them. */
  closestMatches?: boolean;
  pagination: Pagination;
};

export const apiBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
export const customerTokenKey = "shoppilot_customer_token";
/** Shown where a photo is missing. Use it through `StorePhoto`. */
export const noPhotoImage = "/no-photo.svg";
// Reads get long enough for a slow phone connection. Writes get longer, because giving up
// on an order the server is still creating invites the shopper to place it twice.
const apiTimeoutMs = 15000;
const apiWriteTimeoutMs = 30000;

export class StorefrontApiError extends Error {
  /** `fields`: what is wrong with which field, under the names that the API uses. */
  constructor(message: string, readonly status: number, readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

export const formatMoney = (value: number, currency: string = storeCurrency()) => `${currency} ${new Intl.NumberFormat("en-PK", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value)}`;

// Store settings the shell needs on every page (currency, SEO defaults, logo), fetched once and shared.
export type SiteSettings = {
  storeName?: string;
  currency?: string;
  currencySymbol?: string;
  timezone?: string;
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  logo?: string;
  favicon?: string;
  storeType?: string;
  storeLook?: string;
  primaryColor?: string;
  secondaryColor?: string;
  language?: string;
  secondLanguage?: string;
  taxEnabled?: boolean;
  guestCheckoutEnabled?: boolean;
  /** The shop has given out gift cards, so the checkout asks for them too. */
  hasGiftCards?: boolean;
  returnDays?: number;
  cashOnDeliveryEnabled?: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
  payTo?: PayToAccount[];
  payNote?: string;
  storeEmail?: string;
  supportEmail?: string;
  storePhone?: string;
  isStoreActive?: boolean;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  privacyPolicyUrl?: string;
} & TrackingSettings;

/** The address shoppers can write to. A new shop still has a sample one, which must never be shown. */
export const shopEmail = (settings: Pick<SiteSettings, "supportEmail" | "storeEmail">) =>
  [settings.supportEmail, settings.storeEmail].find((email) => email && !/@example\.com$/i.test(email)) ?? "";

let siteSettingsRequest: Promise<SiteSettings> | null = null;
/** Remembered for as long as the page is open. The store's server draws pages of many shops, so it remembers nothing. */
export const loadSiteSettings = (): Promise<SiteSettings> => {
  if (currentDrawing()) return fetchStorefrontApi<{ settings?: SiteSettings }>("/api/settings", {}, 0).then(({ settings = {} }) => settings);
  siteSettingsRequest ??= fetchStorefrontApi<{ settings?: SiteSettings }>("/api/settings", {}, 0)
    .then((payload) => payload.settings ?? {})
    .catch(() => {
      siteSettingsRequest = null;
      return {};
    });
  return siteSettingsRequest;
};

export { paymentNames, paymentOptions, paymentWords } from "@shoppilot/shared";

export type StoreStatus = { state: "open" | "paused" | "closed"; message: string; settings: SiteSettings };

/** "paused": customers may look around but not order. "closed": they only see the store's message. */
export function useStoreStatus(): StoreStatus {
  const settings = useAnswer<{ settings?: SiteSettings }>("/api/settings")?.settings ?? {};
  return {
    state: settings.maintenanceMode === true ? "closed" : settings.isStoreActive === false ? "paused" : "open",
    message: settings.maintenanceMessage?.trim() || t("Please check back soon."),
    settings
  };
}

// The store's own currency symbol. Pages that format money without receiving settings (cart,
// checkout, account) use this so they never show a hard-coded "Rs".
let storeCurrencySymbol = "";
const currencyListeners = new Set<(symbol: string) => void>();

const currencyOf = (settings?: SiteSettings) => settings?.currencySymbol?.trim() || settings?.currency?.trim() || "";
const storeCurrency = () => storeCurrencySymbol || currencyOf(knownAnswer<{ settings?: SiteSettings }>("/api/settings")?.settings) || "Rs";

const loadStoreCurrency = () =>
  loadSiteSettings().then((settings) => {
    const next = currencyOf(settings);
    if (next && next !== storeCurrencySymbol) {
      storeCurrencySymbol = next;
      currencyListeners.forEach((listener) => listener(next));
    }
  });

export function useStoreCurrency() {
  const [symbol, setSymbol] = useState(storeCurrency);
  useEffect(() => {
    currencyListeners.add(setSymbol);
    void loadStoreCurrency();
    return () => {
      currencyListeners.delete(setSymbol);
    };
  }, []);
  return symbol;
}

export const productImage = (product: Pick<Product, "images">) => product.images?.find(Boolean) ?? "";

export const categoryName = (category: Product["category"]) => (typeof category === "string" ? t("Catalog") : category?.name ?? t("Catalog"));

const createTimeoutSignal = (ms = apiTimeoutMs) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cleanup: () => clearTimeout(timeout) };
};

/** What the store's web server draws a page with (server/draw.tsx). In the browser there is none. */
export type Drawing = { origin: string; answers: Record<string, unknown>; language: PageLanguage; words?: Words };
let currentDrawing: () => Drawing | undefined = () => undefined;
export const setDrawing = (read: typeof currentDrawing) => {
  currentDrawing = read;
};

export const siteOrigin = () => currentDrawing()?.origin ?? window.location.origin;

/** The store is named by the page itself, or by its address. */
export const resolveCurrentStoreSlug = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  return document.documentElement.getAttribute(shopOfPage) ?? resolveStoreSlugFromHost(window.location.host) ?? undefined;
};

const scopedStorageKey = (baseKey: string, storeSlug = resolveCurrentStoreSlug()) =>
  storeSlug ? `${baseKey}:${storeSlug}` : baseKey;

/** A plain read names the store in the address: a header would cost an extra round trip for every new address. */
const withStore = (path: string, storeSlug?: string) => (storeSlug ? `${path}${path.includes("?") ? "&" : "?"}_store=${encodeURIComponent(storeSlug)}` : path);

const recentAnswerMs = 30 * 1000;
const recentAnswers = new Map<string, { answer: Promise<unknown>; value?: unknown; askedAt: number }>();

for (const [path, value] of Object.entries(readFirstAnswers())) {
  recentAnswers.set(withStore(path, resolveCurrentStoreSlug()), { answer: Promise.resolve(value), value, askedAt: Date.now() });
}

/** For the ones that were asked before the language of the page was known. */
export const forgetAnswers = () => recentAnswers.clear();

/** Answers for as long as this page is open, whatever the API says (triedDesign.ts). */
export const keepAnswers = (answers: Record<string, unknown>) => {
  for (const [path, value] of Object.entries(answers)) recentAnswers.set(withStore(path, resolveCurrentStoreSlug()), { answer: Promise.resolve(value), value, askedAt: Infinity });
};

/**
 * Public reads are shared for a short time: the header, the footer and the page all need the settings,
 * and going back to a list should not load it again. Prices and stock are checked again at checkout.
 */
const readShared = async (path: string, resolvedSlug: string | undefined): Promise<unknown> => {
  const drawing = currentDrawing();
  // The server only draws with what it has. Anything else is asked for by the browser, later.
  if (drawing) return path in drawing.answers ? drawing.answers[path] : new Promise(() => undefined);

  const url = withStore(path, resolvedSlug);
  let recent = recentAnswers.get(url);
  if (!recent || Date.now() - recent.askedAt > recentAnswerMs) {
    if (recentAnswers.size > 100) recentAnswers.clear();
    const asked: typeof recent = { answer: requestStorefrontApi<unknown>(path, {}, "", resolvedSlug).then((payload) => payload.data), value: recent?.value, askedAt: Date.now() };
    recentAnswers.set(url, asked);
    asked.answer.then(
      (value) => {
        asked.value = value;
      },
      // A failure is never kept, so trying again really tries again.
      () => {
        if (recentAnswers.get(url) === asked) recentAnswers.delete(url);
      }
    );
    recent = asked;
  }
  return recent.answer;
};

// A copy, because one page sorting its list must not change it for the next page.
const readRecent = async <TData>(path: string, resolvedSlug: string | undefined) => structuredClone(await readShared(path, resolvedSlug)) as TData | undefined;

/** An answer that is already here. */
const knownAnswer = <TData>(path: string) => {
  const drawing = currentDrawing();
  return (drawing ? drawing.answers[path] : recentAnswers.get(withStore(path, resolveCurrentStoreSlug()))?.value) as TData | undefined;
};

/** For what is around every page, such as the header: drawn at once when the answer is already here. Only read it, never change it. */
export function useAnswer<TData>(path: string): TData | undefined {
  const [answer, setAnswer] = useState(() => knownAnswer<TData>(path));
  useEffect(() => {
    let alive = true;
    readShared(path, resolveCurrentStoreSlug()).then(
      (next) => {
        if (alive && next) setAnswer(next as TData);
      },
      () => undefined
    );
    return () => {
      alive = false;
    };
  }, [path]);
  return answer;
}

/** For extras a page can leave out: gives `fallback` when anything goes wrong. */
export async function fetchStorefrontApi<TData>(path: string, fallback: TData, _revalidate = 60, storeSlug?: string): Promise<TData> {
  try {
    return (await readRecent<TData>(path, storeSlug ?? resolveCurrentStoreSlug())) || fallback;
  } catch {
    return fallback;
  }
}

const retryDelayMs = 800;
const quickFailureMs = 3000;

/**
 * For the data a page cannot do without. `fallback` is only for an answer of "there is none" (a 4xx);
 * when the store cannot be reached this throws, so an outage never looks like an empty shop.
 * Use fetchStorefrontApi for extras the page can simply leave out.
 */
export async function loadStorefrontApi<TData>(path: string, fallback: TData): Promise<TData> {
  const startedAt = Date.now();
  const load = async () => {
    try {
      return (await readRecent<TData>(path, resolveCurrentStoreSlug())) ?? fallback;
    } catch (cause) {
      if (cause instanceof StorefrontApiError && cause.status >= 400 && cause.status < 500 && cause.status !== 408 && cause.status !== 429) return fallback;
      throw cause;
    }
  };

  try {
    return await load();
  } catch (cause) {
    // One quiet retry covers a brief drop. After a long wait the shopper should hear about it instead.
    if (Date.now() - startedAt > quickFailureMs) throw cause;
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    return load();
  }
}

export async function requestStorefrontApi<TData>(path: string, options: RequestInit = {}, token = "", storeSlug?: string) {
  const isWrite = Boolean(options.method && options.method !== "GET");
  const timeout = createTimeoutSignal(isWrite ? apiWriteTimeoutMs : apiTimeoutMs);
  const resolvedSlug = storeSlug ?? resolveCurrentStoreSlug();
  // With a token the browser asks for permission anyway, so there the header costs nothing.
  const isPlainRead = !isWrite && !token;
  try {
    const asked = inLanguage(path);
    const response = await fetch(`${apiBaseUrl}${isPlainRead ? withStore(asked, resolvedSlug) : asked}`, {
      ...options,
      signal: options.signal ?? timeout.signal,
      headers: {
        // Only with a body: on a plain read it would cost an extra CORS round trip.
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(resolvedSlug && !isPlainRead ? { [storeSlugHeaderName]: resolvedSlug } : {}),
        ...options.headers
      }
    });
    const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<TData>;
    // The general message is only "Validation failed"; the first field says what to correct.
    if (!response.ok || !payload.success) throw new StorefrontApiError(tMessage(payload.errors?.[0]?.message || payload.message || "This did not work. Please try again."), response.status, Object.fromEntries((payload.errors ?? []).map(({ field, message }) => [field, tMessage(message)])));
    learnWords(payload.words);
    return { ...payload, data: inShopperLanguage(payload.data) };
  } catch (requestError) {
    if (requestError instanceof StorefrontApiError) throw requestError;
    // fetch's own failures ("signal is aborted", "Failed to fetch") mean nothing to a shopper.
    throw new StorefrontApiError(t("We could not reach the store. Check your connection and try again."), 0);
  } finally {
    timeout.cleanup();
  }
}

export const getCustomerToken = () => window.localStorage.getItem(scopedStorageKey(customerTokenKey)) ?? "";

export const saveCustomerToken = (token: string) => window.localStorage.setItem(scopedStorageKey(customerTokenKey), token);

export const clearCustomerToken = () => window.localStorage.removeItem(scopedStorageKey(customerTokenKey));

export const getStorefrontStorageItem = (baseKey: string) => window.localStorage.getItem(scopedStorageKey(baseKey));

export const setStorefrontStorageItem = (baseKey: string, value: string) =>
  window.localStorage.setItem(scopedStorageKey(baseKey), value);

export const removeStorefrontStorageItem = (baseKey: string) => window.localStorage.removeItem(scopedStorageKey(baseKey));
