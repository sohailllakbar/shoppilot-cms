import { t } from "@shoppilot/shared";
import { useLoaderData } from "react-router-dom";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CollectionLoaderData } from "./loader";

export default function CollectionPage() {
  const { data, params, settingsData, categories, collections, filterOptions } = useLoaderData() as CollectionLoaderData;
  const { collection } = data;
  useDocumentMeta({ title: collection.metaTitle || collection.name, description: collection.metaDescription || collection.description || t("Browse {name}", { name: collection.name }), image: collection.ogImage || collection.image });

  return (
    <>
      <CatalogPageShell
        context="collection"
        label={t("Collection")}
        title={data.collection.name}
        description={data.collection.description || ""}
        basePath={`/collections/${data.collection.slug}`}
        params={params}
        products={data.products}
        total={data.pagination.total}
        links={collections.filter((item) => item.coverImage || item.slug === collection.slug).map((item) => ({ label: item.name, to: `/collections/${item.slug}` }))}
        currentLink={`/collections/${collection.slug}`}
        categories={categories}
        filterOptions={filterOptions}
        currency={settingsData.settings.currencySymbol || settingsData.settings.currency}
        heroImage={collection.image || collection.mobileImage}
        mobileHeroImage={collection.mobileImage}
      />
    </>
  );
}
