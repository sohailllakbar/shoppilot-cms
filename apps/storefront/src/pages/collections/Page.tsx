import { useLoaderData } from "react-router-dom";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CollectionLoaderData } from "./loader";

export { collectionDetailLoader } from "./loader";

export default function CollectionPage() {
  const { data, params, page, settingsData, categories, filterOptions } = useLoaderData() as CollectionLoaderData;
  const { collection } = data;
  useDocumentMeta({ title: collection.metaTitle || collection.name, description: collection.metaDescription || collection.description || `Browse ${collection.name}`, image: collection.ogImage || collection.image });

  return (
    <>
      <CatalogPageShell
        context="collection"
        label="Collection"
        title={data.collection.name}
        description={data.collection.description || "Explore products selected for this collection."}
        basePath={`/collections/${data.collection.slug}`}
        params={params}
        products={data.products}
        total={data.pagination.total}
        page={page}
        totalPages={data.pagination.totalPages || 1}
        categories={categories}
        filterOptions={filterOptions}
        currency={settingsData.settings.currencySymbol || settingsData.settings.currency}
        emptyTitle="No products found in this collection"
        emptyDescription="Try removing filters, adjusting the price range, or browsing all products in the catalog."
        heroImage={collection.image || collection.mobileImage}
        mobileHeroImage={collection.mobileImage}
      />
    </>
  );
}
