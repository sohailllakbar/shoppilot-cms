import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StorefrontShell } from "../../components/StorefrontHeader";
import {
  buildCatalogFilterOptions,
  buildProductCatalogQuery,
  CatalogPageShell,
  normaliseCatalogPage,
  type CatalogParams
} from "../../components/catalog/CatalogPage";
import { fetchStorefrontApi, type Category, type ProductListResponse } from "../../lib/storefront";

type RouteParams = {
  slug: string;
};

type SettingsResponse = {
  settings: {
    currency: string;
    currencySymbol: string;
  };
};

type CategoryListResponse = {
  items: Category[];
};

const loadCategory = async (slug: string) => {
  const categoriesData = await fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100&isActive=true", { items: [] });
  const category = categoriesData.items.find((item) => item.slug === slug && item.isActive !== false);
  return { category, categories: categoriesData.items.filter((item) => item.isActive !== false) };
};

export async function generateMetadata({ params }: { params: Promise<RouteParams> }): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await loadCategory(slug);
  if (!category) {
    return {
      title: "Category not found",
      description: "Browse product categories"
    };
  }
  return {
    title: category.name,
    description: category.description || `Browse products in ${category.name}`
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<RouteParams>; searchParams: Promise<CatalogParams> }) {
  const [{ slug }, queryParams] = await Promise.all([params, searchParams]);
  const { category } = await loadCategory(slug);
  if (!category) notFound();

  const page = normaliseCatalogPage(queryParams.page);
  const productQuery = buildProductCatalogQuery({ ...queryParams, category: category._id }, page);

  const [settingsData, productsData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    fetchStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<ProductListResponse>(`/api/products?page=1&limit=100&isActive=true&category=${category._id}`, { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);

  return (
    <StorefrontShell label="Category">
      <CatalogPageShell
        context="category"
        label="Category"
        title={category.name}
        description={category.description || "Explore active products in this category."}
        basePath={`/categories/${category.slug}`}
        params={queryParams}
        products={productsData.items}
        total={productsData.pagination.total}
        page={page}
        totalPages={productsData.pagination.totalPages || 1}
        categories={[]}
        filterOptions={filterOptions}
        currency={settingsData.settings.currencySymbol || settingsData.settings.currency}
        emptyTitle="No products found in this category"
        emptyDescription="Try removing filters, adjusting the price range, or browsing all products in the catalog."
        heroMedia={category.image ? (
          <div className="min-h-44 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 bg-cover bg-center shadow-sm lg:min-h-56" style={{ backgroundImage: `url(${category.image})` }} aria-label={category.name} />
        ) : undefined}
      />
    </StorefrontShell>
  );
}
