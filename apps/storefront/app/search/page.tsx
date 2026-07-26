import Link from "next/link";
import { ProductCard } from "../components/ProductCard";
import { StorefrontShell } from "../components/StorefrontHeader";
import {
  buildCatalogFilterOptions,
  buildProductCatalogQuery,
  CatalogPageShell,
  cleanCatalogParam,
  hasCatalogFilters,
  normaliseCatalogPage,
  type CatalogParams
} from "../components/catalog/CatalogPage";
import { type Category, type Product, type ProductListResponse } from "../lib/storefront";
import { fetchStorefrontApi } from "../lib/server-fetch";

type SettingsResponse = {
  settings: {
    storeName: string;
    currency: string;
    currencySymbol: string;
  };
};

type CategoryListResponse = {
  items: Category[];
};

const popularSearches = ["dresses", "shirts", "kids", "bags", "shoes", "sale"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const params = await searchParams;
  const term = cleanCatalogParam(params.q);
  const page = normaliseCatalogPage(params.page);
  const productQuery = buildProductCatalogQuery(params, page);
  const shouldShowResults = Boolean(term || hasCatalogFilters(params));

  const [settingsData, productsData, categoriesData, filtersProductData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: { storeName: "Store", currency: "PKR", currencySymbol: "Rs" } }),
    shouldShowResults
      ? fetchStorefrontApi<ProductListResponse>(`/api/products?${productQuery.toString()}`, { items: [], pagination: { page, limit: 12, total: 0, totalPages: 1 } })
      : fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=8&isActive=true&isFeatured=true", { items: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 1 } }),
    fetchStorefrontApi<CategoryListResponse>("/api/categories?page=1&limit=100", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 1 } })
  ]);

  const settings = settingsData.settings;
  const products = productsData.items;
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);
  const currency = settings.currencySymbol || settings.currency;

  return (
    <StorefrontShell label="Search">
      <CatalogPageShell
        context="search"
        label="Search"
        title={term ? <>Search results for: <span className="font-medium text-slate-700">{term}</span></> : "Find the right product faster"}
        description={`Search products by name, category, SKU, tags, and product attributes across ${settings.storeName}.`}
        basePath="/search"
        params={params}
        products={products}
        total={productsData.pagination.total}
        page={page}
        totalPages={productsData.pagination.totalPages || 1}
        categories={categories}
        filterOptions={filterOptions}
        currency={currency}
        emptyTitle={term ? `No results found for "${term}"` : "No products match this search"}
        emptyDescription="Try different keywords, remove a category or price filter, or browse all active products."
        startState={!shouldShowResults ? <SearchStart products={products} currency={currency} /> : undefined}
      />
    </StorefrontShell>
  );
}

function SearchStart({ products, currency }: { products: Product[]; currency: string }) {
  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="overflow-hidden rounded-[2rem] border border-dashed border-[#d8cdbf] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.85),_transparent_38%),white] px-5 py-10 text-center shadow-[0_24px_65px_-45px_rgba(15,23,42,0.4)] sm:px-10 sm:py-14">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Start searching</p>
        <h2 className="mx-auto mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-4xl">Search by product, style, SKU, tag, or collection</h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Use specific words for better results, or start with one of the popular searches below.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {popularSearches.map((item) => (
            <Link key={item} href={`/search?q=${encodeURIComponent(item)}`} className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-[#ddd3c5] bg-white px-4 py-2.5 text-sm font-bold capitalize text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-950 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
              {item}
            </Link>
          ))}
        </div>
      </div>
      {products.length ? (
        <section className="rounded-3xl border border-[#e8dfd2] bg-white p-4 shadow-[0_20px_55px_-44px_rgba(15,23,42,0.4)] sm:p-6 lg:p-8">
          <div className="mb-6 flex flex-col gap-4 border-b border-[#eee7dc] pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Suggested</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Featured products</h2>
            </div>
            <Link href="/products" className="inline-flex min-h-11 items-center justify-center self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 sm:self-auto">View catalog</Link>
          </div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-7 min-[430px]:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 xl:gap-x-6 2xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product._id} product={product} currency={currency} compact showDescription={false} showStock={false} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
