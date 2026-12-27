import { fetchStorefrontApi } from "../../lib/storefront";
import { loadCatalogFilters, type CatalogFilterOptions } from "../../components/catalog/filters";
import { loadCollection } from "../../components/catalog/lists";
import { readCatalogParams, type CatalogParams } from "../../components/catalog/query";
import { collectionLinksPath } from "../../lib/firstAnswers";
import type { Category, Collection, CollectionDetailResponse } from "../../lib/storefront";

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
  settingsData: SettingsResponse;
  categories: Category[];
  collections: Collection[];
  filterOptions: CatalogFilterOptions;
};

export async function collectionDetailLoader({ params, request }: { params: { slug?: string }; request: Request }): Promise<CollectionLoaderData> {
  const slug = params.slug ?? "";
  const queryParams = readCatalogParams(request);

  const [data, settingsData, categoriesData, collectionsData, filterOptions] = await Promise.all([
    loadCollection(slug, queryParams),
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    fetchStorefrontApi<{ collections: Collection[] }>(collectionLinksPath, { collections: [] }),
    loadCatalogFilters({ collection: slug })
  ]);

  if (!data.collection._id) {
    throw new Response("Not Found", { status: 404 });
  }

  const categories = categoriesData.items.filter((category) => category.isActive !== false);

  return { data, params: queryParams, settingsData, categories, collections: collectionsData.collections, filterOptions };
}
