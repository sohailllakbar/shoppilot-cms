import type { SizeChart } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { resolveStoreSlugFromHost, storeSlugHeaderName } from "./store-slug";

export type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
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
};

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
export const fallbackImage = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80";
// Reads get long enough for a slow phone connection. Writes get longer, because giving up
// on an order the server is still creating invites the shopper to place it twice.
const apiTimeoutMs = 15000;
const apiWriteTimeoutMs = 30000;

export class StorefrontApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const formatMoney = (value: number, currency: string = storeCurrencySymbol) => `${currency} ${new Intl.NumberFormat("en-PK", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value)}`;

// Store settings the shell needs on every page (currency, SEO defaults, logo), fetched once and shared.
export type SiteSettings = {
  storeName?: string;
  currency?: string;
  currencySymbol?: string;
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  logo?: string;
  favicon?: string;
  primaryColor?: string;
  secondaryColor?: string;
  language?: string;
  taxEnabled?: boolean;
  guestCheckoutEnabled?: boolean;
  returnDays?: number;
  cashOnDeliveryEnabled?: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
  storeEmail?: string;
  supportEmail?: string;
  storePhone?: string;
  isStoreActive?: boolean;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
};

let siteSettingsRequest: Promise<SiteSettings> | null = null;
export const loadSiteSettings = (): Promise<SiteSettings> => {
  siteSettingsRequest ??= fetchStorefrontApi<{ settings?: SiteSettings }>("/api/settings", {}, 0)
    .then((payload) => payload.settings ?? {})
    .catch(() => {
      siteSettingsRequest = null;
      return {};
    });
  return siteSettingsRequest;
};

/**
 * The ways a customer can really pay, as the API's payment-methods.ts decides them: bank transfer needs
 * account details, and card is not offered because no payment company is connected.
 */
export const paymentOptions = (settings: Pick<SiteSettings, "cashOnDeliveryEnabled" | "bankTransferEnabled" | "bankTransferDetails"> | null) => [
  ...(settings?.cashOnDeliveryEnabled !== false ? [{ value: "cash_on_delivery", label: "Cash on delivery" }] : []),
  ...(settings?.bankTransferEnabled === true && settings.bankTransferDetails?.trim() ? [{ value: "bank_transfer", label: "Bank transfer" }] : [])
];

export type StoreStatus = { state: "open" | "paused" | "closed"; message: string; settings: SiteSettings };

/** "paused": customers may look around but not order. "closed": they only see the store's message. */
export function useStoreStatus(): StoreStatus {
  const [settings, setSettings] = useState<SiteSettings>({});
  useEffect(() => {
    let alive = true;
    void loadSiteSettings().then((loaded) => {
      if (alive) setSettings(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);
  return {
    state: settings.maintenanceMode === true ? "closed" : settings.isStoreActive === false ? "paused" : "open",
    message: settings.maintenanceMessage?.trim() || "Please check back soon.",
    settings
  };
}

// The store's own currency symbol. Pages that format money without receiving settings (cart,
// checkout, account) use this so they never show a hard-coded "Rs".
let storeCurrencySymbol = "Rs";
const currencyListeners = new Set<(symbol: string) => void>();

const loadStoreCurrency = () =>
  loadSiteSettings().then((settings) => {
    const next = settings.currencySymbol?.trim() || settings.currency?.trim();
    if (next && next !== storeCurrencySymbol) {
      storeCurrencySymbol = next;
      currencyListeners.forEach((listener) => listener(next));
    }
  });

export function useStoreCurrency() {
  const [symbol, setSymbol] = useState(storeCurrencySymbol);
  useEffect(() => {
    currencyListeners.add(setSymbol);
    void loadStoreCurrency();
    return () => {
      currencyListeners.delete(setSymbol);
    };
  }, []);
  return symbol;
}

export const productImage = (product: Product) => product.images?.[0] || fallbackImage;

export const categoryName = (category: Product["category"]) => (typeof category === "string" ? "Catalog" : category?.name ?? "Catalog");

const createTimeoutSignal = (ms = apiTimeoutMs) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cleanup: () => clearTimeout(timeout) };
};

// This is a browser-only SPA now, so every request is a direct browser fetch —
// there's no server tier left to resolve the tenant from the Host header, so
// the store slug always comes from the page's own hostname.
export const resolveCurrentStoreSlug = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  return resolveStoreSlugFromHost(window.location.host) ?? undefined;
};

const scopedStorageKey = (baseKey: string, storeSlug = resolveCurrentStoreSlug()) =>
  storeSlug ? `${baseKey}:${storeSlug}` : baseKey;

// Kept so a store slug can still be folded into the URL (the API ignores the
// param; the header stays authoritative) — harmless now that there's no
// server data cache to key by URL, but avoids touching every call site.
export const withStoreCacheKey = (path: string, storeSlug?: string) => {
  if (!storeSlug) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}_store=${encodeURIComponent(storeSlug)}`;
};

const recentAnswerMs = 30 * 1000;
const recentAnswers = new Map<string, { answer: Promise<unknown>; askedAt: number }>();

/**
 * Public reads are shared for a short time: the header, the footer and the page all need the settings,
 * and going back to a list should not load it again. Prices and stock are checked again at checkout.
 */
const readRecent = async <TData>(path: string, resolvedSlug: string | undefined): Promise<TData | undefined> => {
  const url = withStoreCacheKey(path, resolvedSlug);
  let recent = recentAnswers.get(url);
  if (!recent || Date.now() - recent.askedAt > recentAnswerMs) {
    if (recentAnswers.size > 100) recentAnswers.clear();
    recent = { answer: requestStorefrontApi<TData>(url, {}, "", resolvedSlug).then((payload) => payload.data), askedAt: Date.now() };
    recentAnswers.set(url, recent);
    const asked = recent;
    // A failure is never kept, so trying again really tries again.
    recent.answer.catch(() => {
      if (recentAnswers.get(url) === asked) recentAnswers.delete(url);
    });
  }
  // A copy, because one page sorting its list must not change it for the next page.
  return structuredClone(await recent.answer) as TData | undefined;
};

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
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      signal: options.signal ?? timeout.signal,
      headers: {
        // Only with a body: on a plain read it would cost an extra CORS round trip.
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(resolvedSlug ? { [storeSlugHeaderName]: resolvedSlug } : {}),
        ...options.headers
      }
    });
    const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<TData>;
    // The general message is only "Validation failed"; the first field says what to correct.
    if (!response.ok || !payload.success) throw new StorefrontApiError(payload.errors?.[0]?.message || payload.message || "Request failed", response.status);
    return payload;
  } catch (requestError) {
    if (requestError instanceof StorefrontApiError) throw requestError;
    // fetch's own failures ("signal is aborted", "Failed to fetch") mean nothing to a shopper.
    throw new StorefrontApiError("We could not reach the store. Check your connection and try again.", 0);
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
