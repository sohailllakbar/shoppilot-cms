"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../components/listParts";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { toStoreDay } from "../lib/storeDay";
import { refreshData, useData } from "../lib/useData";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { cardState, kindName } from "./cardText";
import { NewCard, type NewCardPayload } from "./NewCard";
import type { GiftCardListResponse, GiftCardResponse, GiftCardRow, GiftCardShow } from "./types";
import { useStoreDay } from "./useStoreDay";

export default function GiftCardsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <GiftCards />
      </AdminLayout>
    </AuthGuard>
  );
}

const nothing: Record<GiftCardShow, string> = {
  open: "No card with money on it. Make the first one: a present for a good customer, or one that somebody buys for a friend.",
  over: "Nothing here. Cards that are spent, ended or stopped come here.",
  all: "No gift cards yet."
};

function GiftCards() {
  const router = useRouter();
  const toast = useAdminToast();
  const { formatMoney, symbol } = useMoney();
  const store = useStoreSettings();
  const may = getStoredUser()?.staffTier !== "viewer";
  const [show, setShow] = useState<GiftCardShow>("open");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLElement>(null);
  const { data, error, mutate, isLoading } = useData<GiftCardListResponse>(`/api/gift-cards?${new URLSearchParams({ show, page: String(page), limit: "20", ...(search ? { search } : {}) })}`);

  const save = async (payload: NewCardPayload) => {
    setIsSaving(true);
    setFormError("");
    try {
      const { data: made } = await apiFetch<GiftCardResponse & { isEmailed: boolean }>("/api/gift-cards", { method: "POST", body: JSON.stringify(payload) });
      if (!made) throw new Error("No answer");
      if (payload.sendEmail && !made.isEmailed) toast.error("The card is ready, but the email could not be sent. Send it on WhatsApp, or try the email again.");
      else toast.success(made.isEmailed ? `The card is ready, and an email went to ${payload.email}.` : "The card is ready.");
      void refreshData("/api/gift-cards?");
      if (payload.paidBy) void refreshData("/api/payments");
      router.push(`/gift-cards/${made.card._id}`);
    } catch (cause) {
      setFormError(getApiErrorMessage(cause, "The card could not be made. Please try again."));
      setIsSaving(false);
    }
  };

  return (
    <ListPage>
      <PageHead title="Gift cards and credit" action={may ? <button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={`${primaryButton} lg:hidden`}>New gift card</button> : undefined}>
        Money that can only be spent in your store. Shoppers type the code at the checkout, and what they do not spend stays on the card.
      </PageHead>
      <div className={may ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]" : ""}>
        <section aria-label="Your gift cards" className="min-w-0 space-y-4">
          {data?.open.count ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
              <p className="text-3xl font-semibold tracking-tight text-strong">{formatMoney(data.open.worth)}</p>
              <p className="mt-1 text-sm leading-6 text-zinc-400">can still be spent, on {data.open.count === 1 ? "1 card" : `${data.open.count} cards`}. You give goods for it later, so do not count it as earned.</p>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Tabs label="Which cards?" value={show} onChange={(next) => { setShow(next); setPage(1); }} tabs={[["open", "With money", data?.counts.open], ["over", "Over", data?.counts.over], ["all", "All", data?.counts.all]]} />
            <SearchBox label="Search gift cards" placeholder="Name or code" onSearch={(next) => { setSearch(next); setPage(1); }} />
          </div>
          <ListState error={error} problem="Your gift cards could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!data?.cards.length} empty={search ? `Nothing found for “${search}”.` : nothing[show]}>
            <ul className={listFrame}>{data?.cards.map((card) => <CardRow key={card._id} card={card} />)}</ul>
          </ListState>
          {data ? <Pager page={page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
        </section>
        {may ? (
          <section ref={formRef} aria-label="New gift card" className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
            <h2 className="text-xl font-semibold text-strong">New gift card</h2>
            <NewCard today={toStoreDay(new Date().toISOString(), store?.timezone)} currency={store?.currency} symbol={symbol} formatMoney={formatMoney} isSaving={isSaving} error={formError} onSave={(payload) => void save(payload)} />
          </section>
        ) : null}
      </div>
    </ListPage>
  );
}

function CardRow({ card }: { card: GiftCardRow }) {
  const { formatMoney } = useMoney();
  const day = useStoreDay();
  const state = cardState(card, day);
  return (
    <li>
      <Link href={`/gift-cards/${card._id}`} className="flex min-h-20 items-center justify-between gap-4 px-4 py-4 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:px-5">
        <span className="min-w-0">
          <span className="block break-words font-semibold leading-6 text-strong">{card.name || kindName[card.kind]}</span>
          <span className="mt-0.5 block text-sm leading-6 text-zinc-400">…{card.end}{card.name ? ` · ${kindName[card.kind]}` : ""} · <span className="whitespace-nowrap">{day(card.createdAt)}</span></span>
          <span className={`block text-sm font-semibold leading-6 ${state.tone}`}>{state.text}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className={`block text-base font-semibold ${card.state === "open" ? "text-strong" : "text-zinc-500"}`}>{formatMoney(card.left)}</span>
          {card.left < card.amount ? <span className="block text-sm leading-6 text-zinc-400">of {formatMoney(card.amount)}</span> : null}
        </span>
      </Link>
    </li>
  );
}
