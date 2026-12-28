"use client";

import Link from "next/link";
import { AdminLayout } from "../components/AdminLayout";
import { Arrows } from "../components/Arrows";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../components/listParts";
import { Toggle } from "../components/simpleForm";
import { SmallPhoto } from "../components/SmallPhoto";
import { useData } from "../lib/useData";
import { useOrderedList } from "../lib/useOrderedList";
import { useStoreType } from "../lib/useStoreType";
import type { Category, CategoryListResponse } from "./types";

export default function CategoriesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Categories />
      </AdminLayout>
    </AuthGuard>
  );
}

function Categories() {
  const type = useStoreType();
  const { data, error, mutate } = useData<CategoryListResponse>("/api/categories?page=1&limit=100");
  const categories = data?.items ?? [];
  const { isBusy, move, change } = useOrderedList<Category>("/api/categories", categories, (next) => void mutate((current) => (current ? { ...current, items: next } : current), { revalidate: false }), () => mutate());

  return (
    <ListPage>
      <PageHead title="Categories" action={<Link href="/categories/new" className={primaryButton}>Add a category</Link>}>Groups of products, for example {type.categoryExamples.slice(0, 2).join(" or ")}. Shoppers use them to look around, in this order.</PageHead>

      <ListState error={error} problem="Your categories could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!categories.length} empty={`No categories yet. Start with ${type.categoryExamples[0] ?? "your most important one"}.`}>
        <ul className={listFrame}>
          {categories.map((category, index) => (
            <li key={category._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:flex-nowrap sm:p-5">
              <Link href={`/categories/${category._id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <SmallPhoto src={category.coverImage || category.image} className="h-16 w-16 rounded-xl" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold leading-6 text-strong underline-offset-4 group-hover:underline">{category.name}</span>
                  <span className={`block text-sm leading-6 ${category.productCount ? "text-zinc-400" : "text-amber-300"}`}>{category.productCount === 1 ? "1 product" : category.productCount ? `${category.productCount} products` : "No products yet"}</span>
                  {category.hasSizeChart ? <span className="block text-sm leading-6 text-zinc-400">With a size chart</span> : null}
                </span>
              </Link>
              <div className="ml-auto flex items-center gap-3">
                <Arrows name={category.name} index={index} count={categories.length} isBusy={isBusy} onMove={move} />
                <Toggle label={category.isActive ? "Shown" : "Hidden"} name={`Show ${category.name} in the store`} checked={category.isActive} onChange={(isActive) => change(category, { isActive })} />
              </div>
            </li>
          ))}
        </ul>
      </ListState>
    </ListPage>
  );
}
