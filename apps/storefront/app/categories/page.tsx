import type { Metadata } from "next";
import Link from "next/link";
import { StorefrontShell } from "../components/StorefrontHeader";
import { fetchStorefrontApi, fallbackImage, productImage, type Category, type ProductListResponse } from "../lib/storefront";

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
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Categories</p>
          <div className="mt-3 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Shop by Category</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">Explore products by category, then refine by price, availability, tags, and product attributes inside each catalog view.</p>
            </div>
            <Link href="/products" className="rounded-full border border-slate-300 px-5 py-3 text-center text-sm font-bold text-slate-700 transition hover:bg-slate-50">View all products</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        {categories.length ? (
          <div className="grid grid-cols-1 gap-5 min-[430px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {categories.map((category) => (
              <Link key={category._id} href={`/categories/${category.slug}`} className="group overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
                  <div className="absolute inset-0 bg-cover bg-center transition duration-500 group-hover:scale-[1.04]" style={{ backgroundImage: `url(${category.featuredImage})` }} aria-label={category.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm">{category.productCount} product{category.productCount === 1 ? "" : "s"}</span>
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <h2 className="text-xl font-semibold">{category.name}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-5 text-white/80">{category.description || `Explore products from ${category.name}.`}</p>
                    <span className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-slate-950 transition group-hover:bg-slate-950 group-hover:text-white">Shop now</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">No categories</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">No categories available</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">Categories are being prepared. Browse all products while the catalog is organized.</p>
            <Link href="/products" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">Browse products</Link>
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}
