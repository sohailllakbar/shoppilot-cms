"use client";

import type { PublicDeliveryZone } from "@shoppilot/shared";
import { useState } from "react";
import useSWR from "swr";
import { apiFetch } from "../../../lib/api";
import { getToken } from "../../../lib/auth";
import { isEasternHere, examplePrice } from "../../../lib/local";
import type { Product, ProductDetailResponse, ProductListResponse } from "../../../products/types";
import type { ProductPageForm } from "./productPageForm";

/** Shown until the store has a product of its own. */
export const exampleProduct: Product = {
  _id: "example",
  get name() { return isEasternHere() ? "Printed Lawn Dress" : "Printed Linen Dress"; },
  slug: "",
  shortDescription: "A light dress for warm days.",
  description: "A light dress for warm days.",
  category: { _id: "example", name: "Dresses", slug: "dresses" },
  get price() { return examplePrice(5900, 59); },
  get discountPrice() { return examplePrice(4900, 49); },
  images: [],
  sizes: ["S", "M", "L"],
  colors: ["Black", "Sand"],
  stock: 4,
  sku: "DRESS-01",
  tags: ["new"],
  isFeatured: false,
  isActive: true,
  saleLabel: "Sale",
  metaTitle: "",
  metaDescription: "",
  createdAt: "",
  updatedAt: ""
};

const hasOptions = (product: Product) => Boolean(product.options?.length || product.sizes.length || product.colors.length);

/** One with photos and sizes shows the most of the page. */
export const bestForPreview = (products: Product[]) =>
  products.find((product) => product.images.length > 1 && hasOptions(product)) ??
  products.find((product) => product.images.length > 0 && hasOptions(product)) ??
  products.find((product) => product.images.length > 0) ??
  products[0];

const loadProducts = (path: string) => apiFetch<ProductListResponse>(path).then((response) => response.data?.items ?? []);

/** The store's own products, and the one the owner wants to see the page with. */
export function usePreviewProduct() {
  // The token is part of each key: an owner who opens another store must not see this store's products.
  const token = getToken();
  const [chosenId, choose] = useState("");
  const list = useSWR(["/api/products?page=1&limit=50&isActive=true", token], ([path]) => loadProducts(path));
  const listed = list.data?.find((product) => product._id === chosenId) ?? bestForPreview(list.data ?? []);

  // The same call as the store's product page. It also brings the size chart of the category.
  const single = useSWR(listed ? [`/api/products/slug/${encodeURIComponent(listed.slug)}`, token] : null, ([path]) =>
    apiFetch<ProductDetailResponse>(path).then((response) => response.data?.product ?? null)
  );

  return {
    products: list.data ?? null,
    product: listed ? (single.data?._id === listed._id ? single.data : listed) : null,
    isLoading: !list.data && !list.error,
    hasFailed: !list.data && Boolean(list.error),
    retry: () => void list.mutate(),
    choose
  };
}

/** The products under "You may also like", asked for the same way as the store does. Null while loading. */
export function useRelatedProducts(product: Product, form: Pick<ProductPageForm, "productPageRelatedSource" | "productPageRelatedLimit" | "productPageShowRelatedProducts">): Product[] | null {
  const limit = Math.min(12, Math.max(1, form.productPageRelatedLimit || 4));
  const query = new URLSearchParams({ page: "1", limit: String(limit + 1), isActive: "true" });
  const category = typeof product.category === "string" ? product.category : product.category?._id;
  if (form.productPageRelatedSource === "same_category" && category) query.set("category", category);
  if (form.productPageRelatedSource === "featured") query.set("isFeatured", "true");

  const isWanted = form.productPageShowRelatedProducts && product._id !== exampleProduct._id;
  const { data } = useSWR(isWanted ? [`/api/products?${query.toString()}`, getToken()] : null, ([path]) => loadProducts(path), { keepPreviousData: true });
  return data ? data.filter((item) => item._id !== product._id).slice(0, limit) : null;
}

/** Null when unknown: then no delivery price is named at all, like in the store. */
export function useDeliveryZones(): PublicDeliveryZone[] | null {
  const { data } = useSWR(["/api/shipping/zones/active", getToken()], ([path]) =>
    apiFetch<{ zones: PublicDeliveryZone[] | null }>(path).then((response) => response.data?.zones ?? null)
  );
  return data ?? null;
}
