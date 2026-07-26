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
import { type Category, type ProductListResponse } from "../../lib/storefront";
import { fetchStorefrontApi } from "../../lib/server-fetch";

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
          <div className="group relative min-h-52 overflow-hidden rounded-3xl border border-[#e8dfd2] bg-slate-100 bg-cover bg-center shadow-[0_20px_55px_rgba(69,48,27,0.12)] lg:min-h-64" style={{ backgroundImage: `url(${category.image})` }} role="img" aria-label={category.name}>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-white/70">Shop the category</p>
              <p className="mt-1 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{category.name}</p>
            </div>
          </div>
        ) : undefined}
      />
    </StorefrontShell>
  );
}
