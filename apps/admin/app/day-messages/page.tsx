"use client";

import { whatsappLink } from "@shoppilot/shared";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { useCouponChoice } from "../components/CouponChoice";
import { listFrame, ListPage, ListState, PageHead, Tabs } from "../components/listParts";
import { SmallPhoto } from "../components/SmallPhoto";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { writeDate } from "../lib/local";
import { writingTo } from "../lib/shopperWords";
import { storefrontUrl } from "../lib/storefront";
import { refreshData, useData } from "../lib/useData";
import { useStoreSettings } from "../lib/useMoney";
import { when } from "../orders/steps";
import { dayMessage, ordinal, pageOf, type DayMessageKind } from "./message";
import { Rules, type DayMessageRules } from "./Rules";

type Folder = "open" | "written";
type Message = {
  order: string;
  orderNumber: string;
  kind: DayMessageKind;
  customerName: string;
  customerPhone: string;
  deliveredAt: string | null;
  writtenAt: string | null;
  items: Array<{ product: string; slug: string; name: string; image: string; selectedOptions?: Array<{ valueLabel: string }> }>;
  rateCode: string;
  number: number;
  emptyOn: string | null;
};
type DayMessages = { rules: DayMessageRules; folders: Record<Folder, number>; reviewsBack: number; runningOut: number; messages: Message[] };

const day = (value: string) => writeDate(value, { day: "numeric", month: "short" });
const titles: Record<DayMessageKind, string> = { review: "How is it?", refill: "Nearly empty", thanks: "Say thank you" };

const reasonOf = ({ kind, deliveredAt, emptyOn, number, writtenAt }: Message) => {
  if (writtenAt) return `${titles[kind]} · Written: ${when(writtenAt)}`;
  if (kind === "refill" && emptyOn) return `Empty about ${day(emptyOn)}`;
  if (kind === "thanks") return `Their ${ordinal(number)} order arrived`;
  return deliveredAt ? `Has it since ${day(deliveredAt)}` : "";
};

export default function DayMessagesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <DayMessagesList />
      </AdminLayout>
    </AuthGuard>
  );
}

function DayMessagesList() {
  const toast = useAdminToast();
  const store = useStoreSettings();
  const mayWrite = getStoredUser()?.staffTier !== "viewer";
  const [folder, setFolder] = useState<Folder>("open");
  const [busyId, setBusyId] = useState("");
  const { data, error, mutate, isValidating } = useData<DayMessages>(`/api/day-messages?folder=${folder}`, 60);
  const { coupon, field } = useCouponChoice(folder === "open" && Boolean(data?.messages.some(({ kind }) => kind !== "review")), "It stands in “Nearly empty” and “Say thank you”. You can still change the words in WhatsApp.");
  const idOf = ({ order, kind, items }: Message) => `${order} ${kind} ${items.map(({ product }) => product).join()}`;

  const act = async (message: Message, path: "written" | "no-messages", body: object, done: string) => {
    setBusyId(idOf(message));
    try {
      await apiFetch(`/api/day-messages/${message.order}/${path}`, { method: "POST", body: JSON.stringify(body) });
      toast.success(done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      // Both folders: this one, and the one it moved to.
      await refreshData("/api/day-messages");
      setBusyId("");
    }
  };

  const mark = (message: Message, change: { written?: boolean; isSkipped?: boolean }, done: string) =>
    act(message, "written", { kind: message.kind, ...(message.kind === "refill" ? { products: message.items.map(({ product }) => product) } : {}), ...change }, done);

  const saidNo = async (message: Message) => {
    if (await ask({ title: `No more messages for ${message.customerName}?`, text: "They never show here again, and not under “Bags left behind”. News about their own orders still comes. You can allow it again on their page.", yes: "No more messages", danger: true })) void act(message, "no-messages", {}, `${message.customerName} gets no more messages.`);
  };

  const linkFor = (message: Message) =>
    store
      ? whatsappLink(message.customerPhone, {
          currency: store.currency,
          text: dayMessage({ kind: message.kind, customerName: message.customerName, storeName: store.storeName || "our store", items: message.items, number: message.number, link: storefrontUrl(pageOf(message.kind, message.rateCode, message.items)), code: coupon, language: writingTo(store).language })
        })
      : "";

  const isAllOff = data && !data.rules.review && !data.rules.refill && !data.rules.thanks;

  return (
    <ListPage isNarrow>
      <PageHead title="Messages of the day">Ask how it is, tell them when something is nearly empty, and say thank you. The message is ready: one tap, and you send it.</PageHead>

      {data?.reviewsBack ? (
        <p className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-base leading-7 text-emerald-100">
          In the last 30 days, <Link href="/reviews" className="font-semibold underline underline-offset-4">{data.reviewsBack} {data.reviewsBack === 1 ? "review" : "reviews"}</Link> came from your messages.
        </p>
      ) : null}

      <Tabs label="Which messages" value={folder} onChange={setFolder} tabs={[["open", "To write", data?.folders.open], ["written", "You wrote", data?.folders.written]]} />
      {folder === "open" && mayWrite ? field : null}

      <ListState error={error} problem="The messages could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isValidating && Boolean(busyId)} isEmpty={!data?.messages.length} empty={folder === "written" ? "You have not written to anybody in the last 30 days." : isAllOff ? "All messages are switched off. You can switch them on below." : "Nobody to write to today. New ones show here by themselves."}>
        <ul className={listFrame}>
          {data?.messages.map((message) => {
            const id = idOf(message);
            const href = folder === "open" && mayWrite ? linkFor(message) : "";
            const isBusy = busyId === id;
            const wrote = `Marked: you wrote to ${message.customerName}.`;
            return (
              <li key={`${id} ${message.writtenAt}`} className="p-4 sm:p-5">
                {folder === "open" ? <p className={`text-sm font-semibold ${message.kind === "refill" ? "text-amber-300" : message.kind === "thanks" ? "text-emerald-300" : "text-sky-300"}`}>{titles[message.kind]}</p> : null}
                <h2 className="break-words text-lg font-semibold text-strong">{message.customerName}</h2>
                <p className="text-sm leading-6 text-zinc-400">{reasonOf(message)} · <Link href={`/orders/${message.order}`} className="inline-flex min-h-11 items-center text-zinc-300 underline underline-offset-4">{message.orderNumber}</Link></p>
                <ul className="space-y-2">
                  {message.items.slice(0, 3).map((item) => (
                    <li key={item.product} className="flex items-center gap-3 text-sm leading-6 text-zinc-300">
                      <SmallPhoto src={item.image} className="h-12 w-10 rounded-lg" />
                      <span className="min-w-0 break-words">{item.name}{item.selectedOptions?.length ? ` (${item.selectedOptions.map(({ valueLabel }) => valueLabel).join(", ")})` : ""}</span>
                    </li>
                  ))}
                  {message.items.length > 3 ? <li className="text-sm leading-6 text-zinc-400">and {message.items.length - 3} more</li> : null}
                </ul>
                {folder === "open" && store && mayWrite && !href ? <p className="mt-3 text-sm leading-6 text-amber-300">This number does not work with WhatsApp: <a href={`tel:${message.customerPhone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{message.customerPhone}</a></p> : null}
                {mayWrite ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => void mark(message, {}, wrote)} className="inline-flex min-h-11 items-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">Write on WhatsApp</a> : null}
                    {folder === "open" && !href ? <RowButton disabled={isBusy} onClick={() => void mark(message, {}, wrote)}>I have called</RowButton> : null}
                    {folder === "open" ? <RowButton disabled={isBusy} onClick={() => void mark(message, { isSkipped: true }, "Not this time. It is off the list.")}>Not this time</RowButton> : <RowButton disabled={isBusy} onClick={() => void mark(message, { written: false }, "Back on the list.")}>I did not send it</RowButton>}
                    <RowButton danger disabled={isBusy} onClick={() => void saidNo(message)}>They said no</RowButton>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </ListState>

      {data && mayWrite ? (
        <details className="group rounded-3xl border border-zinc-800 bg-zinc-950">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-4 font-semibold text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:px-5 [&::-webkit-details-marker]:hidden">Which messages, and when<ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180" /></summary>
          <div className="space-y-5 border-t border-zinc-800 p-4 sm:p-5">
            <Rules key={JSON.stringify(data.rules)} rules={data.rules} runningOut={data.runningOut} onSaved={() => void mutate()} />
            <p className="border-t border-zinc-800 pt-5 text-sm leading-6 text-zinc-400">Everybody gets at most one message in a week, and never the same one twice. Nothing is sent by itself: you always press the button.</p>
          </div>
        </details>
      ) : null}
    </ListPage>
  );
}
