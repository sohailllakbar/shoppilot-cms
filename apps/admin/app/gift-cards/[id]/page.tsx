"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead } from "../../components/listParts";
import { RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { refreshData, useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { when } from "../../orders/steps";
import { cardState, kindName, moveText } from "../cardText";
import type { GiftCard, GiftCardMove, GiftCardResponse } from "../types";
import { useStoreDay } from "../useStoreDay";
import { CardAbout } from "./CardAbout";
import { ChangeAmount } from "./ChangeAmount";
import { SendCard } from "./SendCard";

export default function OneGiftCard() {
  return (
    <AuthGuard>
      <AdminLayout>
        <CardDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function CardDetail() {
  const { id } = useParams<{ id: string }>();
  const toast = useAdminToast();
  const day = useStoreDay();
  const may = getStoredUser()?.staffTier !== "viewer";
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, mutate } = useData<GiftCardResponse>(`/api/gift-cards/${id}`);
  const card = data?.card._id === id ? data.card : null;

  /** Every button of this page. Answers whether it worked. */
  const send = async (path: string, method: "POST" | "PATCH", change: object, done: string) => {
    setIsBusy(true);
    try {
      const { data: next } = await apiFetch<GiftCardResponse>(`/api/gift-cards/${id}${path}`, { method, body: JSON.stringify(change) });
      await mutate(next, { revalidate: false });
      void refreshData("/api/gift-cards?");
      toast.success(done);
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      void mutate();
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const stop = async () => {
    if (!card) return;
    if (!card.isStopped && !(await ask({ title: "Stop this card?", text: "Nobody can pay with it any more. The money on it stays, and you can let it work again.", yes: "Stop it", danger: true }))) return;
    void send("", "PATCH", { isStopped: !card.isStopped }, card.isStopped ? "The card works again." : "The card is stopped.");
  };

  return (
    <ListPage>
      <PageHead title={card ? card.name || `Gift card …${card.end}` : "Gift card"} back={["All gift cards", "/gift-cards"]}>{card ? `${kindName[card.kind]} · ${day(card.createdAt)}${card.name ? ` · …${card.end}` : ""}` : null}</PageHead>
      <ListState error={error} problem="This gift card could not load. Please try again." onRetry={() => void mutate()} isLoading={!card} isEmpty={false} empty={null}>
        {card ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
            <div className="min-w-0 space-y-6">
              <Balance card={card} />
              {may && card.code && card.state === "open" ? <SendCard card={{ ...card, code: card.code }} /> : null}
              <Panel title="What happened with it">
                <ul className="divide-y divide-zinc-800">{[...card.moves].reverse().map((move, index) => <Move key={`${move.at}-${index}`} move={move} />)}</ul>
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              {may ? (
                <>
                  <CardAbout key={`${card._id}-${card.validUntil}`} card={card} isBusy={isBusy} onSave={(change) => send("", "PATCH", change, "Saved.")} />
                  <ChangeAmount left={card.left} isBusy={isBusy} onSave={(amount, note) => send("/change", "POST", { amount, note }, amount > 0 ? "It is on the card now." : "It is off the card.")} />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm leading-6 text-zinc-400">{card.isStopped ? "Nobody can pay with this card." : "Lost, or given out by mistake?"}</p>
                    <RowButton danger={!card.isStopped} disabled={isBusy} onClick={() => void stop()}>{card.isStopped ? "Let it work again" : "Stop this card"}</RowButton>
                  </div>
                </>
              ) : (
                <Panel title="Who has it">
                  <div className="space-y-1 p-4 text-sm leading-6 text-zinc-300 sm:p-5">
                    <p className="font-semibold text-strong">{card.name || "No name on it"}</p>
                    {[card.phone, card.email].filter(Boolean).map((line) => <p key={line} className="break-words">{line}</p>)}
                    {card.message ? <p className="whitespace-pre-wrap break-words pt-2">“{card.message}”</p> : null}
                    <p className="pt-2 text-zinc-400">Only the owner or a manager sees the code, because whoever has it can pay with it.</p>
                  </div>
                </Panel>
              )}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}

/** What is left, large. */
function Balance({ card }: { card: GiftCard }) {
  const { formatMoney } = useMoney();
  const day = useStoreDay();
  const state = cardState(card, day);
  return (
    <section aria-label="What is left" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-7">
      <p className="text-sm font-semibold text-zinc-400">Left on it</p>
      <p className="mt-1 break-words text-4xl font-semibold tracking-tight text-strong sm:text-5xl">{formatMoney(card.left)}</p>
      <p className="mt-2 text-sm leading-6 text-zinc-400"><span className={`font-semibold ${state.tone}`}>{state.text}</span>{card.left === card.amount ? "" : ` · it began with ${formatMoney(card.amount)}`}</p>
      {card.state === "expired" ? <p className="mt-2 text-sm leading-6 text-zinc-400">Choose a later last day, and it works again.</p> : null}
      {card.returnRequest ? <Link href={`/returns/${card.returnRequest}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">See the return</Link> : null}
    </section>
  );
}

function Move({ move }: { move: GiftCardMove }) {
  const { formatMoney } = useMoney();
  return (
    <li className="flex items-start justify-between gap-4 px-4 py-3 text-sm leading-6 sm:px-5">
      <span className="min-w-0">
        <span className="block font-semibold text-strong">{moveText(move)}{move.order ? <> <Link href={`/orders/${move.order}`} className="underline underline-offset-4 hover:text-emerald-300">ORD-{move.order.slice(-6).toUpperCase()}</Link></> : null}</span>
        {move.note ? <span className="block break-words text-zinc-300">{move.note}</span> : null}
        <span className="block text-zinc-400">{when(move.at)}{move.by ? ` · ${move.by}` : ""}</span>
      </span>
      <span className={`shrink-0 font-semibold ${move.amount < 0 ? "text-zinc-300" : "text-emerald-300"}`}>{move.amount < 0 ? "− " : "+ "}{formatMoney(Math.abs(move.amount))}</span>
    </li>
  );
}
