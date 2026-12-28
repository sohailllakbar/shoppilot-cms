import { apiFetch } from "../../lib/api";
import { withOwnPrices } from "../productData";
import type { Category, CategoryListResponse, Product, ProductListResponse } from "../types";

const pageSize = 100;

const readAll = async <TItem,>(path: string, readPage: (query: string) => Promise<{ items: TItem[]; pagination: { totalPages: number } } | undefined>) => {
  const first = await readPage(`${path}?page=1&limit=${pageSize}`);
  if (!first) throw new Error("The store sent an empty answer. Please try again.");
  const others = await Promise.all(Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, index) => readPage(`${path}?page=${index + 2}&limit=${pageSize}`)));
  return [first, ...others].flatMap((page) => page?.items ?? []);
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
