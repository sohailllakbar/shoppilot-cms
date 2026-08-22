import { useLoaderData } from "react-router-dom";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { buildCatalogFilterOptions, CatalogPageShell } from "../../components/catalog/CatalogPage";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CategoryDetailLoaderData } from "./detailLoader";

export { categoryDetailLoader } from "./detailLoader";

export default function CategoryPage() {
  const { category, params, page, settingsData, productsData, filtersProductData } = useLoaderData() as CategoryDetailLoaderData;
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);
  useDocumentMeta({ title: category.name, description: category.description || `Browse products in ${category.name}` });

  return (
    <StorefrontShell label="Category">
      <CatalogPageShell
        context="category"
        label="Category"
        title={category.name}
        description={category.description || "Explore active products in this category."}
        basePath={`/categories/${category.slug}`}
        params={params}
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
