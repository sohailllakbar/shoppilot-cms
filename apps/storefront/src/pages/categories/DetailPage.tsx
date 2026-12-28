import { t } from "@shoppilot/shared";
import { useLoaderData } from "react-router-dom";
import { shopLinks } from "../../components/catalog/CatalogLinks";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CategoryDetailLoaderData } from "./detailLoader";

export default function CategoryPage() {
  const { category, categories, params, settingsData, productsData, filterOptions } = useLoaderData() as CategoryDetailLoaderData;
  useDocumentMeta({ title: category.name, description: category.description || t("Browse products in {name}", { name: category.name }) });

  return (
    <>
      <CatalogPageShell
        context="category"
        label={t("Category")}
        title={category.name}
        description={category.description || ""}
        basePath={`/categories/${category.slug}`}
        params={params}
        products={productsData.items}
        total={productsData.pagination.total}
        links={shopLinks(categories)}
        currentLink={`/categories/${category.slug}`}
        categories={[]}
        filterOptions={filterOptions}
        currency={settingsData.settings.currencySymbol || settingsData.settings.currency}
        heroImage={category.image}
      />
    </>
  );
}
