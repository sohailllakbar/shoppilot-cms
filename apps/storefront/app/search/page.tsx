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
import { fetchStorefrontApi, type Category, type Product, type ProductListResponse } from "../lib/storefront";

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
        title={term ? <>Search results for: <span className="text-slate-600">{term}</span></> : "Find the right product faster"}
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
    <div className="space-y-6">
      <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-7 text-center shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Start searching</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">Search by product, style, SKU, tag, or collection</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">Use specific words for better results, or start with one of the popular searches below.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {popularSearches.map((item) => (
            <Link key={item} href={`/search?q=${encodeURIComponent(item)}`} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:text-slate-950">
              {item}
            </Link>
          ))}
        </div>
      </div>
      {products.length ? (
        <section>
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Suggested</p>
              <h2 className="mt-1 text-2xl font-semibold text-slate-950">Featured products</h2>
            </div>
            <Link href="/products" className="hidden text-sm font-bold text-slate-700 hover:text-slate-950 sm:inline">View catalog</Link>
          </div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-7 min-[430px]:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 2xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product._id} product={product} currency={currency} compact showDescription={false} showStock={false} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
