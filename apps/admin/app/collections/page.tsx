"use client";

import Link from "next/link";
import { AdminLayout } from "../components/AdminLayout";
import { Arrows } from "../components/Arrows";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../components/listParts";
import { Toggle } from "../components/simpleForm";
import { SmallPhoto } from "../components/SmallPhoto";
import { here } from "../lib/local";
import { useData } from "../lib/useData";
import { useOrderedList } from "../lib/useOrderedList";
import { sources } from "./collectionData";
import type { Collection, CollectionListResponse } from "./types";

export default function CollectionsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Collections />
      </AdminLayout>
    </AuthGuard>
  );
}

const whatIsIn = ({ sourceType, linkedCategory }: Collection) => (sourceType === "category" && linkedCategory && typeof linkedCategory === "object" ? linkedCategory.name : sourceType === "manual" ? "Chosen by you" : sources.find(({ id }) => id === sourceType)?.name ?? "");

function Collections() {
  const { data, error, mutate } = useData<CollectionListResponse>("/api/collections?page=1&limit=100");
  const collections = data?.collections ?? [];
  const { isBusy, move, change } = useOrderedList<Collection>("/api/collections", collections, (next) => void mutate((current) => (current ? { ...current, collections: next } : current), { revalidate: false }), () => mutate());

  return (
    <ListPage>
      <PageHead title="Collections" action={<Link href="/collections/new" className={primaryButton}>Add a collection</Link>}>Pages of their own for some of your products, such as {here().feast} gifts or New arrivals. The first ones stand on your home page.</PageHead>

      <ListState error={error} problem="Your collections could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!collections.length} empty="No collections yet. Start with “New arrivals”: it fills itself.">
        <ul className={listFrame}>
          {collections.map((collection, index) => (
            <li key={collection._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:flex-nowrap sm:p-5">
              <Link href={`/collections/${collection._id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <SmallPhoto src={collection.coverImage || collection.image} className="h-16 w-16 rounded-xl" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold leading-6 text-strong underline-offset-4 group-hover:underline">{collection.name}</span>
                  <span className="block text-sm leading-6 text-zinc-400">{whatIsIn(collection)}</span>
                  {collection.productCount === 0 ? <span className="block text-sm leading-6 text-amber-300">Empty: no product fits</span> : <span className="block text-sm leading-6 text-zinc-400">{collection.productCount === 1 ? "1 product" : `${collection.productCount ?? "…"} products`}</span>}
                </span>
              </Link>
              <div className="ml-auto flex items-center gap-3">
                <Arrows name={collection.name} index={index} count={collections.length} isBusy={isBusy} onMove={move} />
                <Toggle label={collection.isActive ? "Shown" : "Hidden"} name={`Show ${collection.name} in the store`} checked={collection.isActive} onChange={(isActive) => change(collection, { isActive })} />
              </div>
            </li>
          ))}
        </ul>
      </ListState>
    </ListPage>
  );
}
