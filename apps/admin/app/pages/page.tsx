"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton } from "../components/listParts";
import { Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useData } from "../lib/useData";
import { plainWords } from "../lib/writtenText";
import { unfinished } from "./pageData";
import type { CmsPage, PageListResponse } from "./types";

export default function TextPages() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Pages />
      </AdminLayout>
    </AuthGuard>
  );
}

function Pages() {
  const toast = useAdminToast();
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<PageListResponse>(`/api/pages?page=${page}&limit=25&sortBy=title&sortOrder=asc`);
  const pages = data?.pages ?? [];

  const show = async (item: CmsPage, isShown: boolean) => {
    const status = isShown ? "published" : "draft";
    const write = (next: CmsPage["status"]) => void mutate((current) => (current ? { ...current, pages: current.pages.map((each) => (each._id === item._id ? { ...each, status: next } : each)) } : current), { revalidate: false });
    write(status);
    try {
      await apiFetch(`/api/pages/${item._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
    } catch (cause) {
      write(item.status);
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    }
  };

  return (
    <ListPage>
      <PageHead title="About, policies and more" action={<Link href="/pages/new" className={primaryButton}>Add a page</Link>}>Pages with text, such as About us, delivery and privacy. Put them in <Link href="/navigation" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">your menus</Link>, so shoppers find them.</PageHead>

      <ListState error={error} problem="Your pages could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!pages.length} empty="No pages yet. Start with About us: people buy from people they know.">
        <ul className={listFrame}>
          {pages.map((item) => (
            <li key={item._id} className="flex items-center gap-4 p-4 sm:p-5">
              <Link href={`/pages/${item._id}`} className="group min-w-0 flex-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <span className="block break-words font-semibold leading-6 text-strong underline-offset-4 group-hover:underline">{item.title}</span>
                <span className="line-clamp-1 text-sm leading-6 text-zinc-400">{item.excerpt || plainWords(item.content)}</span>
                {unfinished(item.content).length ? <span className="block text-sm leading-6 text-amber-300">Some words in brackets are still to fill in</span> : null}
              </Link>
              <Toggle label={item.status === "published" ? "Shown" : "Hidden"} name={`Show ${item.title} in the store`} checked={item.status === "published"} onChange={(isShown) => void show(item, isShown)} />
            </li>
          ))}
        </ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}
