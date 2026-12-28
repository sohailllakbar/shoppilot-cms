"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../components/listParts";
import { Toggle } from "../components/simpleForm";
import { SmallPhoto } from "../components/SmallPhoto";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useData } from "../lib/useData";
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
  const toast = useAdminToast();
  const { data, error, mutate } = useData<CollectionListResponse>("/api/collections?page=1&limit=100");
  const [isBusy, setIsBusy] = useState(false);
  const collections = data?.collections ?? [];

  const save = async (next: Collection[], changes: Array<[id: string, change: Partial<Collection>]>) => {
    setIsBusy(true);
    // Shown at once. When saving fails, the list goes back to what the store has.
    void mutate((current) => (current ? { ...current, collections: next } : current), { revalidate: false });
    try {
      await Promise.all(changes.map(([id, change]) => apiFetch(`/api/collections/${id}`, { method: "PATCH", body: JSON.stringify(change) })));
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      await mutate().catch(() => undefined);
      setIsBusy(false);
    }
  };

  const move = (from: number, to: number) => {
    const next = [...collections];
    next.splice(to, 0, ...next.splice(from, 1));
    void save(next.map((collection, sortOrder) => ({ ...collection, sortOrder })), next.flatMap((collection, sortOrder): Array<[string, Partial<Collection>]> => (collection.sortOrder === sortOrder ? [] : [[collection._id, { sortOrder }]])));
  };

  return (
    <ListPage>
      <PageHead title="Collections" action={<Link href="/collections/new" className={primaryButton}>Add a collection</Link>}>Pages of their own for some of your products, such as Eid gifts or New arrivals. The first ones stand on your home page.</PageHead>

      <ListState error={error} problem="Your collections could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!collections.length} empty="No collections yet. Start with “New arrivals”: it fills itself.">
        <ul className={`divide-y divide-zinc-800 ${listFrame}`}>
          {collections.map((collection, index) => (
            <li key={collection._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:flex-nowrap sm:p-5">
              <Link href={`/collections/${collection._id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <SmallPhoto src={collection.coverImage || collection.image} className="h-16 w-16 rounded-xl" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold leading-6 text-white underline-offset-4 group-hover:underline">{collection.name}</span>
                  <span className="block text-sm leading-6 text-zinc-400">{whatIsIn(collection)}</span>
                  {collection.productCount === 0 ? <span className="block text-sm leading-6 text-amber-300">Empty: no product fits</span> : <span className="block text-sm leading-6 text-zinc-400">{collection.productCount === 1 ? "1 product" : `${collection.productCount ?? "…"} products`}</span>}
                </span>
              </Link>
              <div className="ml-auto flex items-center gap-3">
                {collections.length > 1 ? (
                  <span className="flex">
                    <button type="button" disabled={isBusy || !index} aria-label={`Move ${collection.name} up`} onClick={() => move(index, index - 1)} className="grid h-11 w-11 place-items-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"><ArrowUp aria-hidden="true" className="h-5 w-5" /></button>
                    <button type="button" disabled={isBusy || index === collections.length - 1} aria-label={`Move ${collection.name} down`} onClick={() => move(index, index + 1)} className="grid h-11 w-11 place-items-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"><ArrowDown aria-hidden="true" className="h-5 w-5" /></button>
                  </span>
                ) : null}
                <Toggle label={collection.isActive ? "Shown" : "Hidden"} name={`Show ${collection.name} in the store`} checked={collection.isActive} onChange={(isActive) => void save(collections.map((each) => (each === collection ? { ...each, isActive } : each)), [[collection._id, { isActive }]])} />
              </div>
            </li>
          ))}
        </ul>
      </ListState>
    </ListPage>
  );
}
