import { apiFetch } from "../../lib/api";
import type { CostList, CostProduct } from "../../earnings/types";
import { withOwnPrices } from "../productData";
import type { Category, CategoryListResponse, Product, ProductListResponse } from "../types";

const pageSize = 100;

const readAll = async <TItem,>(path: string, readPage: (query: string) => Promise<{ items: TItem[]; pagination: { totalPages: number } } | undefined>) => {
  const first = await readPage(`${path}?page=1&limit=${pageSize}`);
  if (!first) throw new Error("The store sent an empty answer. Please try again.");
  const others = await Promise.all(Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, index) => readPage(`${path}?page=${index + 2}&limit=${pageSize}`)));
  return [first, ...others].flatMap((page) => page?.items ?? []);
};

/** What each product costs the owner, for the file. */
export const loadCosts = async () => {
  const products = await readAll<CostProduct>("/api/earnings/costs", async (path) => {
    const { data } = await apiFetch<CostList>(path);
    return data && { items: data.products, pagination: data.pagination };
  });
  return new Map(products.flatMap(({ _id, cost }) => (cost === null ? [] : [[_id, cost] as const])));
};

/** All products and categories, for a file. */
export const loadCatalog = async () => {
  const [products, categories] = await Promise.all([
    readAll<Product>("/api/products", async (path) => (await apiFetch<ProductListResponse>(path)).data),
    readAll<Category>("/api/categories", async (path) => (await apiFetch<CategoryListResponse>(path)).data)
  ]);
  // The file holds the owner's own prices, so saving it back after a sale does not make the sale permanent.
  return { products: products.map(withOwnPrices), categories };
};
