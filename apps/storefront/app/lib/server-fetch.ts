import { headers } from "next/headers";
import { fetchStorefrontApi as baseFetchStorefrontApi } from "./storefront";
import { storeSlugHeaderName } from "./store-slug";

/**
 * Server Component-only helpers. `next/headers` can only run in a request
 * scope, so this file must never be imported from a "use client" component —
 * import fetchStorefrontApi from "./storefront" directly there instead, where
 * it resolves the store slug from window.location on its own.
 */
export const getRequestStoreSlug = async (): Promise<string | undefined> => {
  const headerList = await headers();
  return headerList.get(storeSlugHeaderName) ?? undefined;
};

export async function fetchStorefrontApi<TData>(path: string, fallback: TData, revalidate = 60): Promise<TData> {
  const storeSlug = await getRequestStoreSlug();
  return baseFetchStorefrontApi(path, fallback, revalidate, storeSlug);
}
