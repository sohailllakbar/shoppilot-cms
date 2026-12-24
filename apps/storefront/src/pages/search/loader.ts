import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { buildProductCatalogQuery, cleanCatalogParam, hasCatalogFilters, normaliseCatalogPage, type CatalogParams } from "../../components/catalog/CatalogPage";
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
  filtersProductData: ProductListResponse;
};

export async function searchLoader({ request }: { request: Request }): Promise<SearchLoaderData> {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams) as CatalogParams;
  const term = cleanCatalogParam(params.q);
  const page = normaliseCatalogPage(params.page);
  const productQuery = buildProductCatalogQuery(params, page);
  const shouldShowResults = Boolean(term || hasCatalogFilters(params));

  const [settingsData, productsData, categoriesData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { storeName: "Store", currency: "PKR", currencySymbol: "Rs" } }),
    shouldShowResults
      ? loadStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } })
      : loadStorefrontApi<ProductListResponse>("/api/products?page=1&limit=8&isActive=true&isFeatured=true", { items: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  return { params, term, page, shouldShowResults, settingsData, productsData, categoriesData, filtersProductData };
}
