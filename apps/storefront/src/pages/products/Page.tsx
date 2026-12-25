import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { useLoaderData } from "react-router-dom";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import { fallbackSettings, type ProductsLoaderData } from "./loader";

export default function ProductsPage() {
  useDocumentMeta({ title: "All products" });
  const { params, page, settingsData, productsData, categoriesData, filterOptions } = useLoaderData() as ProductsLoaderData;

  const settings = { ...fallbackSettings, ...settingsData.settings };
  const categories = categoriesData.items.filter((category) => category.isActive !== false);

  return (
    <>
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
      />
    </>
  );
}
