import { t } from "@shoppilot/shared";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useLoaderData } from "react-router-dom";
import { ProductCard } from "../../components/ProductCard";
import { CatalogPageShell } from "../../components/catalog/CatalogPage";
import type { Category, Product } from "../../lib/storefront";
import type { SearchLoaderData } from "./loader";
import { Say } from "../../components/Say";

export default function SearchPage() {
  useDocumentMeta({ title: t("Search") });
  const { params, term, shouldShowResults, settingsData, productsData, categoriesData, filterOptions } = useLoaderData() as SearchLoaderData;

  const settings = settingsData.settings;
  const products = productsData.items;
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const currency = settings.currencySymbol || settings.currency;

  return (
    <>
      <CatalogPageShell
        context="search"
        label={t("Search")}
        title={term ? <Say text="Search results for: {term}" parts={{ term: <span className="break-words">{`“${term}”`}</span> }} /> : t("What are you looking for?")}
        description=""
        basePath="/search"
        params={params}
        products={products}
        total={productsData.pagination.total}
        note={productsData.closestMatches ? t("Nothing matches all of \"{term}\". These are the closest products.", { term }) : undefined}
        categories={categories}
        filterOptions={filterOptions}
        currency={currency}
        startState={!shouldShowResults ? <SearchStart products={products} categories={categories} currency={currency} /> : undefined}
      />
    </>
  );
}

function SearchStart({ products, categories, currency }: { products: Product[]; categories: Category[]; currency: string }) {
  return (
    <div className="space-y-10">
      {categories.length ? <section aria-labelledby="search-by-category" className="text-center">
        <h2 id="search-by-category" className="heading text-xl">{t("Shop by category")}</h2>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {categories.slice(0, 8).map((category) => (
            <Link key={category._id} to={`/categories/${category.slug}`} className="inline-flex min-h-11 items-center rounded-control border border-slate-300 bg-white px-5 text-sm text-slate-700 transition-colors hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
              {category.name}
            </Link>
          ))}
        </div>
      </section> : null}
      {products.length ? (
        <section aria-labelledby="search-featured">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="search-featured" className="heading text-2xl sm:text-[2rem]">{t("You may like these")}</h2>
            <Link to="/products" className="link-quiet underline">{t("See all")}</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product._id} product={product} currency={currency} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
