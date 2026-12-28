import { t } from "@shoppilot/shared";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { useLoaderData } from "react-router-dom";
import { shopLinks } from "../../components/catalog/CatalogLinks";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import { fallbackSettings, type ProductsLoaderData } from "./loader";

export default function ProductsPage() {
  const { params, settingsData, productsData, categoriesData, filterOptions } = useLoaderData() as ProductsLoaderData;
  const isSale = params.sale === "true";
  useDocumentMeta({ title: isSale ? t("Sale") : t("All products") });

  const settings = { ...fallbackSettings, ...settingsData.settings };
  const categories = categoriesData.items.filter((category) => category.isActive !== false);

  return (
    <>
      <CatalogPageShell
        context="products"
        label={t("Catalog")}
        title={isSale ? t("Sale") : t("All products")}
        description={t("Explore active products from {storeName}. Filter by category, price, availability, tags, and product attributes.", { storeName: settings.storeName })}
        basePath="/products"
        params={params}
        products={productsData.items}
        total={productsData.pagination.total}
        links={shopLinks(categories, { hasSale: Boolean(filterOptions.hasSale) || isSale })}
        currentLink={isSale ? "/products?sale=true" : "/products"}
        categories={categories}
        filterOptions={filterOptions}
        currency={settings.currencySymbol || settings.currency}
      />
    </>
  );
}
