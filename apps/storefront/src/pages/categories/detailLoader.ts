import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { loadCatalogFilters, type CatalogFilterOptions } from "../../components/catalog/filters";
import { loadProductList } from "../../components/catalog/lists";
import { readCatalogParams, type CatalogParams } from "../../components/catalog/query";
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
  categories: Category[];
  params: CatalogParams;
  settingsData: SettingsResponse;
  productsData: ProductListResponse;
  filterOptions: CatalogFilterOptions;
};

export async function categoryDetailLoader({ params, request }: { params: { slug?: string }; request: Request }): Promise<CategoryDetailLoaderData> {
  const slug = params.slug ?? "";
  const queryParams = readCatalogParams(request);

  const { category, categories } = await loadCategory(slug);
  if (!category) {
    throw new Response("Not Found", { status: 404 });
  }

  const [settingsData, productsData, filterOptions] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    loadProductList({ ...queryParams, category: category._id }),
    loadCatalogFilters({ category: category._id })
  ]);

  return { category, categories, params: queryParams, settingsData, productsData, filterOptions };
}
