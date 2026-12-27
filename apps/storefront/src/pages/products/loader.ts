import { fetchStorefrontApi } from "../../lib/storefront";
import { loadCatalogFilters, type CatalogFilterOptions } from "../../components/catalog/filters";
import { loadProductList } from "../../components/catalog/lists";
import { readCatalogParams, type CatalogParams } from "../../components/catalog/query";
import type { Category, ProductListResponse } from "../../lib/storefront";

export type Settings = {
  storeName: string;
  storeTagline: string;
  currency: string;
  currencySymbol: string;
};

export type SettingsResponse = {
  settings: Settings;
};

export type CategoryListResponse = {
  items: Category[];
};

export const fallbackSettings: Settings = {
  storeName: "Store",
  storeTagline: "Curated products for everyday style",
  currency: "PKR",
  currencySymbol: "PKR"
};

export type ProductsLoaderData = {
  params: CatalogParams;
  settingsData: SettingsResponse;
  productsData: ProductListResponse;
  categoriesData: CategoryListResponse;
  filterOptions: CatalogFilterOptions;
};

export async function productsLoader({ request }: { request: Request }): Promise<ProductsLoaderData> {
  const params = readCatalogParams(request);

  const [settingsData, productsData, categoriesData, filterOptions] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    loadProductList(params),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    loadCatalogFilters()
  ]);

  return { params, settingsData, productsData, categoriesData, filterOptions };
}
