"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../components/listParts";
import { useData } from "../lib/useData";
import { when } from "../orders/steps";
import type { ContactMessage, ContactMessageListResponse, MessageFolder } from "./types";

const nothing: Record<MessageFolder, string> = {
  open: "Nothing to answer. Well done!",
  answered: "Messages come here when you have answered them.",
  spam: "No spam."
};

export default function MessagesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Messages />
      </AdminLayout>
    </AuthGuard>
  );
}

function Messages() {
  const [folder, setFolder] = useState<MessageFolder>("open");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<ContactMessageListResponse>(`/api/contact/messages?${new URLSearchParams({ page: String(page), limit: "20", folder, ...(search ? { search } : {}) })}`, 60);
  const { summary, messages = [] } = data ?? {};

  return (
    <ListPage>
      <PageHead title="Messages">What people wrote to your store. Open one to answer it.</PageHead>

      <div className="space-y-3">
        <Tabs<MessageFolder>
          label="Which messages"
          value={folder}
          onChange={(next) => {
            setFolder(next);
            setPage(1);
          }}
          tabs={[["open", "To answer", summary?.open], ["answered", "Answered", summary?.answered], ["spam", "Spam", summary?.spam]]}
        />
        <SearchBox
          label="Find a message"
          placeholder="Name, phone, email or a word"
          onSearch={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
      </div>

      <ListState error={error} problem="Your messages could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!messages.length} empty={search ? `No message found for “${search}”.` : nothing[folder]}>
        <ul className={listFrame}>{messages.map((message) => <MessageRow key={message._id} message={message} />)}</ul>
      </ListState>
      {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
    </ListPage>
  );
}

function MessageRow({ message }: { message: ContactMessage }) {
  return (
    <li>
      <Link href={`/contact/${message._id}`} className="flex gap-3 p-4 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:gap-4 sm:p-5">
        <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${message.isRead ? "bg-transparent" : "bg-emerald-400"}`}>{message.isRead ? null : <span className="sr-only">New</span>}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className={`break-words leading-6 ${message.isRead ? "font-medium text-zinc-200" : "font-semibold text-strong"}`}>{message.name}</span>
            <span className="text-sm leading-6 text-zinc-500">{when(message.createdAt)}</span>
          </span>
          <span className="mt-0.5 block break-words text-sm leading-6 text-zinc-300">{message.subject}</span>
          <span className="line-clamp-2 break-words text-sm leading-6 text-zinc-500">{message.message}</span>
        </span>
      </Link>
    </li>
  );
}
