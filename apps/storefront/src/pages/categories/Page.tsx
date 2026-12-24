import { responsiveImage } from "@shoppilot/shared";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import type { CategoriesLoaderData } from "./loader";

export { categoriesLoader } from "./loader";

export default function CategoriesPage() {
  useDocumentMeta({ title: "Categories" });
  const { categories } = useLoaderData() as CategoriesLoaderData;

  return (
    <>
      <PageBanner title="Shop by Category" current="Categories" />

      <section className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-10 lg:px-10">
        {categories.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {categories.map((category, index) => (
              <Link key={category._id} to={`/categories/${category.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-sm bg-slate-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/40">
                {category.featuredImage ? <img {...responsiveImage(category.featuredImage, [320, 480, 640, 800], 640)} sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" alt="" loading={index < 4 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" /> : null}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-center text-white sm:p-5">
                  <h2 className="line-clamp-2 text-base font-semibold sm:text-xl">{category.name}</h2>
                  <p className="mt-0.5 text-xs text-white/80">{category.productCount} product{category.productCount === 1 ? "" : "s"}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <h2 className="text-xl font-semibold text-slate-950">No categories yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">You can still browse everything we have.</p>
            <Link to="/products" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">Browse products</Link>
          </div>
        )}
      </section>
    </>
  );
}
