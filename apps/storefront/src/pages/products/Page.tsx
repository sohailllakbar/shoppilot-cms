import { useLoaderData } from "react-router-dom";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { buildCatalogFilterOptions, CatalogPageShell } from "../../components/catalog/CatalogPage";
import { fallbackSettings, type ProductsLoaderData } from "./loader";

export { productsLoader } from "./loader";

export default function ProductsPage() {
  const { params, page, settingsData, productsData, categoriesData, filtersProductData } = useLoaderData() as ProductsLoaderData;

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
