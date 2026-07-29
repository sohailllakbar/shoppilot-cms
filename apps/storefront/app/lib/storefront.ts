import { resolveStoreSlugFromHost, storeSlugHeaderName } from "./store-slug";

export type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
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
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  category?: string | Pick<Category, "_id" | "name" | "slug"> | null;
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
  pagination: Pagination;
};

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const customerTokenKey = "shoppilot_customer_token";
export const fallbackImage = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80";
const apiTimeoutMs = 3500;

export const formatMoney = (value: number, currency = "Rs") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;

export const productImage = (product: Product) => product.images?.[0] || fallbackImage;

export const categoryName = (category: Product["category"]) => (typeof category === "string" ? "Catalog" : category?.name ?? "Catalog");

type StorefrontFetchOptions = RequestInit & {
  next?: {
    revalidate: number;
  };
};

const createTimeoutSignal = () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), apiTimeoutMs);
  return { signal: controller.signal, cleanup: () => clearTimeout(timeout) };
};

// Direct browser fetches to the API cross an origin boundary Next.js middleware
// never sees, so client-side calls resolve their own store slug from the page's
// hostname. Server-side calls (Server Components) can't reach `window`, so they
// pass the slug explicitly instead — see lib/server-fetch.ts.
const resolveClientStoreSlug = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  return resolveStoreSlugFromHost(window.location.host) ?? undefined;
};

export const resolveCurrentStoreSlug = () => resolveClientStoreSlug();

const scopedStorageKey = (baseKey: string, storeSlug = resolveClientStoreSlug()) =>
  storeSlug ? `${baseKey}:${storeSlug}` : baseKey;

// Next.js's fetch data cache does not reliably key cached entries by custom
// request headers, only by the URL/method/body — two stores hitting the same
// path with only X-Store-Slug differing can otherwise collide and serve one
// store's cached response to another. Folding the slug into the URL itself
// (a param the API ignores; the header stays authoritative for auth) forces
// each store onto its own cache entry.
export const withStoreCacheKey = (path: string, storeSlug?: string) => {
  if (!storeSlug) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}_store=${encodeURIComponent(storeSlug)}`;
};

export async function fetchStorefrontApi<TData>(path: string, fallback: TData, revalidate = 60, storeSlug?: string) {
  const timeout = createTimeoutSignal();
  const resolvedSlug = storeSlug ?? resolveClientStoreSlug();
  try {
    const requestOptions: StorefrontFetchOptions = revalidate > 0 ? { next: { revalidate }, signal: timeout.signal } : { cache: "no-store", signal: timeout.signal };
    if (resolvedSlug) {
      requestOptions.headers = { [storeSlugHeaderName]: resolvedSlug };
    }
    const response = await fetch(`${apiBaseUrl}${withStoreCacheKey(path, resolvedSlug)}`, requestOptions);
    const payload = (await response.json()) as ApiResponse<TData>;
    if (!response.ok || !payload.success || !payload.data) return fallback;
    return payload.data;
  } catch {
    return fallback;
  } finally {
    timeout.cleanup();
  }
}

export async function requestStorefrontApi<TData>(path: string, options: RequestInit = {}, token = "", storeSlug?: string) {
  const timeout = createTimeoutSignal();
  const resolvedSlug = storeSlug ?? resolveClientStoreSlug();
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      signal: options.signal ?? timeout.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(resolvedSlug ? { [storeSlugHeaderName]: resolvedSlug } : {}),
        ...options.headers
      }
    });
    const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<TData>;
    if (!response.ok || !payload.success) throw new Error(payload.message || "Request failed");
    return payload;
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
