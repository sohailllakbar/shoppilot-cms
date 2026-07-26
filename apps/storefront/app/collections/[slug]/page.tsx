import { notFound } from "next/navigation";
import { StorefrontShell } from "../../components/StorefrontHeader";
import {
  buildCatalogFilterOptions,
  buildCollectionCatalogQuery,
  CatalogPageShell,
  normaliseCatalogPage,
  type CatalogParams
} from "../../components/catalog/CatalogPage";
import { type Category, type CollectionDetailResponse, type ProductListResponse } from "../../lib/storefront";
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

export default async function CollectionPage({ params, searchParams }: { params: Promise<RouteParams>; searchParams: Promise<CatalogParams> }) {
  const [{ slug }, queryParams] = await Promise.all([params, searchParams]);
  const page = normaliseCatalogPage(queryParams.page);
  const collectionQuery = buildCollectionCatalogQuery(queryParams, page);

  const [data, settingsData, categoriesData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<CollectionDetailResponse>(`/api/collections/slug/${slug}?${collectionQuery.toString()}`, {
      collection: { _id: "", name: "", slug: "", description: "", image: "" },
      products: [],
      pagination: { page, limit: 12, total: 0, totalPages: 1 }
    }),
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { currency: "PKR", currencySymbol: "PKR" } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  if (!data.collection._id) notFound();

  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);
  const collectionImage = data.collection.image;

  return (
    <StorefrontShell label="Collection">
      <CatalogPageShell
        context="collection"
        label="Collection"
        title={data.collection.name}
        description={data.collection.description || "Explore products selected for this collection."}
        basePath={`/collections/${data.collection.slug}`}
        params={queryParams}
        products={data.products}
        total={data.pagination.total}
        page={page}
        totalPages={data.pagination.totalPages || 1}
        categories={categories}
        filterOptions={filterOptions}
        currency={settingsData.settings.currencySymbol || settingsData.settings.currency}
        emptyTitle="No products found in this collection"
        emptyDescription="Try removing filters, adjusting the price range, or browsing all products in the catalog."
        heroMedia={collectionImage ? (
          <div className="relative min-h-52 overflow-hidden rounded-3xl border border-[#e8dfd2] bg-slate-100 bg-cover bg-center shadow-[0_20px_55px_rgba(69,48,27,0.12)] lg:min-h-64" style={{ backgroundImage: `url(${collectionImage})` }} role="img" aria-label={data.collection.name}>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-white/70">Curated collection</p>
              <p className="mt-1 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{data.collection.name}</p>
            </div>
          </div>
        ) : undefined}
      />
    </StorefrontShell>
  );
}
