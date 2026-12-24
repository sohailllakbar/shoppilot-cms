import { useLoaderData } from "react-router-dom";
import { buildCatalogFilterOptions, CatalogPageShell } from "../../components/catalog/CatalogPage";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CategoryDetailLoaderData } from "./detailLoader";

export { categoryDetailLoader } from "./detailLoader";

export default function CategoryPage() {
  const { category, params, page, settingsData, productsData, filtersProductData } = useLoaderData() as CategoryDetailLoaderData;
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);
  useDocumentMeta({ title: category.name, description: category.description || `Browse products in ${category.name}` });

  return (
    <>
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
        heroImage={category.image}
      />
    </>
  );
}
