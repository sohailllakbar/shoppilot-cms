import type { Metadata } from "next";
import Link from "next/link";
import { StorefrontShell } from "../components/StorefrontHeader";
import { fallbackImage, productImage, type Category, type ProductListResponse } from "../lib/storefront";
import { fetchStorefrontApi } from "../lib/server-fetch";

type CategoryWithCount = Category & {
  productCount: number;
  featuredImage: string;
};

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse product categories"
};

export default async function CategoriesPage() {
  const [categoriesData, productsData] = await Promise.all([
    fetchStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=100&isActive=true", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", {
      items: [],
      pagination: { page: 1, limit: 100, total: 0, totalPages: 1 }
    })
  ]);

  const categories: CategoryWithCount[] = categoriesData.items
    .filter((category) => category.isActive !== false)
    .map((category) => {
      const categoryProducts = productsData.items.filter((product) => {
        const productCategory = product.category;
        const categoryId = typeof productCategory === "string" ? productCategory : productCategory?._id;
        const categorySlug = typeof productCategory === "string" ? "" : productCategory?.slug;
        return categoryId === category._id || categorySlug === category.slug;
      });

      return {
        ...category,
        productCount: categoryProducts.length,
        featuredImage: category.image || (categoryProducts[0] ? productImage(categoryProducts[0]) : fallbackImage)
      };
    });

  return (
    <StorefrontShell label="Categories">
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,rgba(180,140,90,0.14),transparent_34%),#fff]">
        <div className="mx-auto max-w-[1500px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#806f5f]">Categories</p>
          <div className="mt-4 grid gap-7 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div>
              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">Shop by Category</h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Explore products by category, then refine by price, availability, tags, and product attributes inside each catalog view.</p>
            </div>
            <Link href="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 shadow-sm transition hover:border-slate-950 hover:bg-slate-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">View all products</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-16">
        {categories.length ? (
          <div className="grid grid-cols-1 gap-5 min-[430px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 2xl:grid-cols-4">
            {categories.map((category) => (
              <Link key={category._id} href={`/categories/${category.slug}`} className="group overflow-hidden rounded-3xl border border-[#e8dfd2] bg-white shadow-[0_16px_45px_rgba(69,48,27,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(69,48,27,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
                <div className="relative aspect-[3/4] overflow-hidden bg-slate-100 sm:aspect-[4/5]">
                  <div className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-[1.06] group-focus-visible:scale-[1.06]" style={{ backgroundImage: `url(${category.featuredImage})` }} aria-label={category.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-2xl bg-white/95 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg backdrop-blur-sm">{category.productCount} product{category.productCount === 1 ? "" : "s"}</span>
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                    <h2 className="text-2xl font-semibold tracking-[-0.02em]">{category.name}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-white/80">{category.description || `Explore products from ${category.name}.`}</p>
                    <span className="mt-5 inline-flex min-h-11 items-center justify-center rounded-2xl bg-white px-5 py-2 text-xs font-black uppercase tracking-[0.14em] text-slate-950 shadow-lg transition group-hover:-translate-y-0.5 group-hover:bg-slate-950 group-hover:text-white">Shop now</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d8cbb9] bg-white p-10 text-center shadow-[0_18px_50px_rgba(69,48,27,0.07)] sm:p-14">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">No categories</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">No categories available</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">Categories are being prepared. Browse all products while the catalog is organized.</p>
            <Link href="/products" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Browse products</Link>
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}
