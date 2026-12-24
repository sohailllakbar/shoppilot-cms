import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { buildProductCatalogQuery, cleanCatalogParam, hasCatalogFilters, normaliseCatalogPage, loadCatalogFilters, readCatalogParams, type CatalogFilterOptions, type CatalogParams } from "../../components/catalog/CatalogPage";
import { type Category, type ProductListResponse } from "../../lib/storefront";

export type SettingsResponse = {
  settings: {
    storeName: string;
    currency: string;
    currencySymbol: string;
  };
};

export type CategoryListResponse = {
  items: Category[];
};

export type SearchLoaderData = {
  params: CatalogParams;
  term: string;
  page: number;
  shouldShowResults: boolean;
  settingsData: SettingsResponse;
  productsData: ProductListResponse;
  categoriesData: CategoryListResponse;
  filterOptions: CatalogFilterOptions;
};

export async function searchLoader({ request }: { request: Request }): Promise<SearchLoaderData> {
  const params = readCatalogParams(request);
  const term = cleanCatalogParam(params.q);
  const page = normaliseCatalogPage(params.page);
  const productQuery = buildProductCatalogQuery(params, page);
  const shouldShowResults = Boolean(term || hasCatalogFilters(params));

  const [settingsData, productsData, categoriesData, filterOptions] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { storeName: "Store", currency: "PKR", currencySymbol: "Rs" } }),
    shouldShowResults
      ? loadStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } })
      : loadStorefrontApi<ProductListResponse>("/api/products?page=1&limit=8&isActive=true&isFeatured=true", { items: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    loadCatalogFilters()
  ]);

  return { params, term, page, shouldShowResults, settingsData, productsData, categoriesData, filterOptions };
}
