import { fetchStorefrontApi } from "../../lib/storefront";

export type CatalogFilterOption = {
  label: string;
  value: string;
};

export type CatalogFilterOptions = {
  sizes: string[];
  colors: { label: string; hex: string }[];
  price: { min: number; max: number } | null;
  /** Something has a lower price than usual. */
  hasSale?: boolean;
  tags: CatalogFilterOption[];
  attributes: CatalogFilterOption[];
};

const noFilterOptions: CatalogFilterOptions = { sizes: [], colors: [], tags: [], attributes: [], price: null };

/** What can be chosen in the filter panel, for the whole shop, one category or one collection. */
export const loadCatalogFilters = async (scope: { category?: string; collection?: string } = {}): Promise<CatalogFilterOptions> => {
  const query = new URLSearchParams(scope).toString();
  const data = await fetchStorefrontApi<{ filters: CatalogFilterOptions }>(`/api/products/filters${query ? `?${query}` : ""}`, { filters: noFilterOptions });
  return data.filters;
};
