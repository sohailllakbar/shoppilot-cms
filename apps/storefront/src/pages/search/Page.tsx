import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useLoaderData } from "react-router-dom";
import { ProductCard } from "../../components/ProductCard";
import { buildCatalogFilterOptions, CatalogPageShell } from "../../components/catalog/CatalogPage";
import type { Category, Product } from "../../lib/storefront";
import type { SearchLoaderData } from "./loader";

export { searchLoader } from "./loader";

export default function SearchPage() {
  useDocumentMeta({ title: "Search" });
  const { params, term, page, shouldShowResults, settingsData, productsData, categoriesData, filtersProductData } = useLoaderData() as SearchLoaderData;

  const settings = settingsData.settings;
  const products = productsData.items;
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const filterOptions = buildCatalogFilterOptions(filtersProductData.items);
  const currency = settings.currencySymbol || settings.currency;

  return (
    <>
      <CatalogPageShell
        context="search"
        label="Search"
        title={term ? <>Search results for: <span className="break-words">&ldquo;{term}&rdquo;</span></> : "Find the right product faster"}
        description={`Search products by name, category, SKU, tags, and product attributes across ${settings.storeName}.`}
        basePath="/search"
        params={params}
        products={products}
        total={productsData.pagination.total}
        note={productsData.closestMatches ? `Nothing matches all of "${term}". These are the closest products.` : undefined}
        page={page}
        totalPages={productsData.pagination.totalPages || 1}
        categories={categories}
        filterOptions={filterOptions}
        currency={currency}
        emptyTitle={term ? `No results found for "${term}"` : "No products match this search"}
        emptyDescription="Try different keywords, remove a category or price filter, or browse all active products."
        startState={!shouldShowResults ? <SearchStart products={products} categories={categories} currency={currency} /> : undefined}
      />
    </>
  );
}

function SearchStart({ products, categories, currency }: { products: Product[]; categories: Category[]; currency: string }) {
  return (
    <div className="space-y-10">
      {categories.length ? <section aria-labelledby="search-by-category" className="text-center">
        <h2 id="search-by-category" className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Shop by category</h2>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {categories.slice(0, 8).map((category) => (
            <Link key={category._id} to={`/categories/${category.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
              {category.name}
            </Link>
          ))}
        </div>
      </section> : null}
      {products.length ? (
        <section aria-labelledby="search-featured">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="search-featured" className="text-2xl font-semibold tracking-[-0.02em] text-slate-950">Featured products</h2>
            <Link to="/products" className="inline-flex min-h-11 items-center text-sm font-bold text-slate-950 underline underline-offset-4">View all</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product._id} product={product} currency={currency} presentation="editorial" showDescription={false} showStock={false} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
