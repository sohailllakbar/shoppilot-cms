import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import {
  buildProductCatalogQuery,
  normaliseCatalogPage,
  cleanCatalogParam,
  loadCatalogFilters,
  readCatalogParams,
  type CatalogFilterOptions,
  type CatalogParams
} from "../../components/catalog/CatalogPage";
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
  page: number;
  settingsData: SettingsResponse;
  productsData: ProductListResponse;
  categoriesData: CategoryListResponse;
  filterOptions: CatalogFilterOptions;
};

export async function productsLoader({ request }: { request: Request }): Promise<ProductsLoaderData> {
  const params = readCatalogParams(request);
  const page = normaliseCatalogPage(params.page);
  const productQuery = buildProductCatalogQuery(params, page);

  const [settingsData, productsData, categoriesData, filterOptions] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    loadStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    loadCatalogFilters()
  ]);

  return { params, page, settingsData, productsData, categoriesData, filterOptions };
}

export { cleanCatalogParam };
