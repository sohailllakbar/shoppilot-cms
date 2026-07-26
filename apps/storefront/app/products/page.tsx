import { StorefrontShell } from "../components/StorefrontHeader";
import {
  buildCatalogFilterOptions,
  buildProductCatalogQuery,
  CatalogPageShell,
  normaliseCatalogPage,
  type CatalogParams
} from "../components/catalog/CatalogPage";
import { type Category, type ProductListResponse } from "../lib/storefront";
import { fetchStorefrontApi } from "../lib/server-fetch";

type Settings = {
  storeName: string;
  storeTagline: string;
  currency: string;
  currencySymbol: string;
};

type SettingsResponse = {
  settings: Settings;
};

type CategoryListResponse = {
  items: Category[];
};

const fallbackSettings: Settings = {
  storeName: "Store",
  storeTagline: "Curated products for everyday style",
  currency: "PKR",
  currencySymbol: "PKR"
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const params = await searchParams;
  const page = normaliseCatalogPage(params.page);
  const productQuery = buildProductCatalogQuery(params, page);

  const [settingsData, productsData, categoriesData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    fetchStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  const settings = { ...fallbackSettings, ...settingsData.settings };
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);

  return (
    <StorefrontShell label="Products">
      <CatalogPageShell
        context="products"
        label="Catalog"
        title="All Products"
        description={`Explore active products from ${settings.storeName}. Filter by category, price, availability, tags, and product attributes.`}
        basePath="/products"
        params={params}
        products={productsData.items}
        total={productsData.pagination.total}
        page={page}
        totalPages={productsData.pagination.totalPages || 1}
        categories={categories}
        filterOptions={filterOptions}
        currency={settings.currencySymbol || settings.currency}
        emptyTitle="No products available"
        emptyDescription="No products match this catalog view. Remove filters or browse again after new products are published."
      />
    </StorefrontShell>
  );
}
