import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { loadCatalogFilters, type CatalogFilterOptions } from "../../components/catalog/filters";
import { buildCollectionCatalogQuery, normaliseCatalogPage, readCatalogParams, type CatalogParams } from "../../components/catalog/query";
import { type Category, type CollectionDetailResponse } from "../../lib/storefront";

export type SettingsResponse = {
  settings: {
    currency: string;
    currencySymbol: string;
  };
};

export type CategoryListResponse = {
  items: Category[];
};

export type CollectionLoaderData = {
  data: CollectionDetailResponse;
  params: CatalogParams;
  page: number;
  settingsData: SettingsResponse;
  categories: Category[];
  filterOptions: CatalogFilterOptions;
};

export async function collectionDetailLoader({ params, request }: { params: { slug?: string }; request: Request }): Promise<CollectionLoaderData> {
  const slug = params.slug ?? "";
  const queryParams = readCatalogParams(request);
  const page = normaliseCatalogPage(queryParams.page);
  const collectionQuery = buildCollectionCatalogQuery(queryParams, page);

  const [data, settingsData, categoriesData, filterOptions] = await Promise.all([
    loadStorefrontApi<CollectionDetailResponse>(`/api/collections/slug/${slug}?${collectionQuery.toString()}`, {
      collection: { _id: "", name: "", slug: "", description: "", image: "" },
      products: [],
      pagination: { page, limit: 12, total: 0, totalPages: 1 }
    }),
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    loadCatalogFilters({ collection: slug })
  ]);

  if (!data.collection._id) {
    throw new Response("Not Found", { status: 404 });
  }

  const categories = categoriesData.items.filter((category) => category.isActive !== false);

  return { data, params: queryParams, page, settingsData, categories, filterOptions };
}
