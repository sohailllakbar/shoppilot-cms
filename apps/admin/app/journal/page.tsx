"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox } from "../components/listParts";
import { Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { storefrontUrl } from "../lib/storefront";
import { useData } from "../lib/useData";
import { useStoreSettings } from "../lib/useMoney";
import { articleState } from "./articleData";
import type { ArticleCard, ArticleDetailResponse, ArticleListResponse } from "./types";

export default function JournalScreen() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Journal />
      </AdminLayout>
    </AuthGuard>
  );
}

const linkClass = "font-semibold text-emerald-400 underline-offset-4 hover:underline";

function Journal() {
  const toast = useAdminToast();
  const timeZone = useStoreSettings()?.timezone;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, error, isLoading, mutate } = useData<ArticleListResponse>(`/api/articles?page=${page}&limit=20${search ? `&search=${encodeURIComponent(search)}` : ""}`);
  const articles = data?.articles ?? [];

  const show = async (item: ArticleCard, isShown: boolean) => {
    const write = (patch: Partial<ArticleCard>) => void mutate((current) => (current ? { ...current, articles: current.articles.map((each) => (each._id === item._id ? { ...each, ...patch } : each)) } : current), { revalidate: false });
    const status = isShown ? "published" : "draft";
    write({ status });
    try {
      const saved = await apiFetch<ArticleDetailResponse>(`/api/articles/${item._id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      write({ publishedAt: saved.data?.article.publishedAt ?? item.publishedAt });
    } catch (cause) {
      write({ status: item.status });
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    }
  };

  return (
    <ListPage>
      <PageHead title="Journal" store={articles.length ? ["See it in your store", storefrontUrl("/journal")] : undefined} action={<Link href="/journal/new" className={primaryButton}>Write an article</Link>}>
        Tips, stories and gift ideas, each with the products it talks about. Google shows them to people who do not know your store yet. Put the journal in <Link href="/navigation" className={linkClass}>your menus</Link> or on <Link href="/website-builder" className={linkClass}>your home page</Link>.
      </PageHead>

      {search || (data?.pagination.total ?? 0) > 8 ? <SearchBox label="Search your articles" placeholder="Title or topic" onSearch={(next) => { setSearch(next); setPage(1); }} /> : null}

      <ListState error={error} problem="Your articles could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!articles.length} empty={search ? "No article has these words." : "No articles yet. Start with a question that your customers ask you often."}>
        <ul className={listFrame}>
          {articles.map((item) => {
            const state = articleState(item, timeZone);
            return (
              <li key={item._id} className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
                <Link href={`/journal/${item._id}`} className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.photo ? <img src={item.photo} alt="" loading="lazy" className="h-14 w-16 shrink-0 rounded-lg object-cover sm:h-16 sm:w-24" /> : <span className="h-14 w-16 shrink-0 rounded-lg bg-zinc-800 sm:h-16 sm:w-24" />}
                  <span className="min-w-0">
                    <span className="block break-words font-semibold leading-6 text-strong underline-offset-4 group-hover:underline">{item.title}</span>
                    <span className="block text-sm leading-6 text-zinc-400">{item.topic ? `${item.topic} · ` : ""}<span className={state.isWaiting ? "text-amber-300" : ""}>{state.text}</span></span>
                  </span>
                </Link>
                <Toggle label="" name={`Show ${item.title} in the store`} checked={item.status === "published"} onChange={(isShown) => void show(item, isShown)} />
              </li>
            );
          })}
        </ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}
