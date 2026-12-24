import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { buildProductCatalogQuery, normaliseCatalogPage, type CatalogParams } from "../../components/catalog/CatalogPage";
import type { Category, ProductListResponse } from "../../lib/storefront";

export type SettingsResponse = {
  settings: {
    currency: string;
    currencySymbol: string;
  };
};

export type CategoryListResponse = {
  items: Category[];
};

const loadCategory = async (slug: string) => {
  const categoriesData = await loadStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100&isActive=true", { items: [] });
  const category = categoriesData.items.find((item) => item.slug === slug && item.isActive !== false);
  return { category, categories: categoriesData.items.filter((item) => item.isActive !== false) };
};

export type CategoryDetailLoaderData = {
  category: Category;
  params: CatalogParams;
  page: number;
  settingsData: SettingsResponse;
  productsData: ProductListResponse;
  filtersProductData: ProductListResponse;
};

export async function categoryDetailLoader({ params, request }: { params: { slug?: string }; request: Request }): Promise<CategoryDetailLoaderData> {
  const slug = params.slug ?? "";
  const url = new URL(request.url);
  const queryParams = Object.fromEntries(url.searchParams) as CatalogParams;

  const { category } = await loadCategory(slug);
  if (!category) {
    throw new Response("Not Found", { status: 404 });
  }

  const page = normaliseCatalogPage(queryParams.page);
  const productQuery = buildProductCatalogQuery({ ...queryParams, category: category._id }, page);

  const [settingsData, productsData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    loadStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<ProductListResponse>(`/api/products?page=1&limit=100&isActive=true&category=${category._id}`, { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  return { category, params: queryParams, page, settingsData, productsData, filtersProductData };
}
