"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ContactButtons } from "../../components/ContactButtons";
import { ListPage, ListState, PageHead } from "../../components/listParts";
import { NotesBox } from "../../components/NotesBox";
import { RowButton } from "../../components/simpleForm";
import { addressOf } from "../../customers/customerText";
import { ListRow, Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { refreshData, useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { when } from "../../orders/steps";
import { reasonText, refundWays, wishText } from "../returnText";
import type { ReturnRequestResponse } from "../types";
import { ReturnSteps } from "./ReturnSteps";

export default function ReturnPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <ReturnDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function ReturnDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayAnswer = tier === "owner" || tier === "manager";
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, mutate } = useData<ReturnRequestResponse>(`/api/returns/${id}`);
  const request = data?.request._id === id ? data.request : null;
  const money = (amount: number) => formatMoney(amount, request?.currency);

  const send = async (path: string, change: object, done: string) => {
    setIsBusy(true);
    try {
      const { data: saved } = await apiFetch<ReturnRequestResponse>(`/api/returns/${id}${path}`, { method: "PATCH", body: JSON.stringify(change) });
      if (saved) void mutate(saved, { revalidate: false });
      void refreshData("/api/returns?");
      void refreshData("/api/orders");
      toast.success(done);
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!(await ask({ title: "Delete this return?", text: "You cannot undo this. The order stays, and its stock and money do not change.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/returns/${id}`, { method: "DELETE" });
      toast.success("The return was deleted.");
      router.replace("/returns");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The return could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  const isDone = request?.requestStatus === "refunded" || request?.requestStatus === "completed";
  const way = refundWays.find(([value]) => value === request?.refundMethod)?.[1];

  return (
    <ListPage>
      <PageHead title={request ? wishText(request.requestType) : "Return"} back={["All returns", "/returns"]}>{request ? `${request.customerName} · ${when(request.createdAt)} · ${request.requestNumber}` : null}</PageHead>

      <ListState error={error} problem="This return could not load. Please try again." onRetry={() => void mutate()} isLoading={!request} isEmpty={false} empty={null}>
        {request ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <ReturnSteps key={`${request._id}-${request.requestStatus}-${request.refundedAmount}`} request={request} mayAnswer={mayAnswer} isBusy={isBusy} onSend={send} />

              <Panel title="What comes back">
                <ul className="divide-y divide-zinc-800">
                  {request.items.map((item, index) => <ListRow key={`${item.sku}-${index}`} href={item.productId ? `/products/${item.productId}` : undefined} image={item.snapshot?.image ?? ""} title={item.name} text={`${item.quantity} × ${money(item.unitPrice)}`} end={item.requestedRefundAmount > 0 ? money(item.requestedRefundAmount) : ""} />)}
                </ul>
                {request.restockedAt ? <p className="border-t border-zinc-800 p-4 text-sm font-semibold text-emerald-300 sm:p-5">These are back on sale since {when(request.restockedAt)}.</p> : null}
              </Panel>
            </div>

            <div className="min-w-0 space-y-6">
              <Panel title="Why">
                <div className="space-y-2 p-4 text-base leading-7 text-zinc-300 sm:p-5">
                  <p className="font-semibold text-strong">{reasonText(request.reason)}</p>
                  {request.reasonDetails ? <p className="whitespace-pre-wrap break-words">“{request.reasonDetails}”</p> : null}
                  {request.customerNotes ? <p className="whitespace-pre-wrap break-words">“{request.customerNotes}”</p> : null}
                  {request.attachments.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center break-all text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">{file.fileName || "See what they sent"}</a>)}
                </div>
              </Panel>

              {request.refundedAmount > 0 ? (
                <Panel title="Money given back">
                  <div className="space-y-1 p-4 text-sm leading-6 text-zinc-300 sm:p-5">
                    <p className="text-2xl font-semibold text-strong">{money(request.refundedAmount)}</p>
                    <p>{[request.refundProcessedAt ? when(request.refundProcessedAt) : "", way ?? "", request.refundReference].filter(Boolean).join(" · ")}</p>
                    {request.creditCard ? <Link href={`/gift-cards/${request.creditCard}`} className="inline-flex min-h-11 items-center font-semibold text-emerald-400 underline-offset-4 hover:underline">See the card and send it</Link> : null}
                  </div>
                </Panel>
              ) : null}

              <Panel title="The customer">
                <div className="p-4 sm:p-5"><ContactButtons name={request.customerName} phone={request.customerPhone} email={request.customerEmail} about={(say) => say("It is about your return {number}.", { number: request.requestNumber })} subject={`Your return ${request.requestNumber}`} /></div>
                <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
                  {request.orderId ? <ListRow href={`/orders/${request.orderId}`} title="Their order" text={`ORD-${request.orderId.slice(-6).toUpperCase()}`} end="See it" /> : null}
                  <ListRow href={addressOf(request) || undefined} title={request.customerName} text={request.customerEmail || request.customerPhone} end={addressOf(request) ? "See more" : null} />
                </ul>
              </Panel>

              {mayAnswer ? <NotesBox key={request._id} value={request.adminNotes} placeholder="The box was open. Waits for the size L." isBusy={isBusy} onSave={(adminNotes) => send("", { adminNotes }, "Saved.")} /> : null}
              {mayAnswer && !isDone ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this return</RowButton></div> : null}
              {!mayAnswer ? <p className="text-sm leading-6 text-zinc-400">Only the owner or a manager can answer this. <Link href="/returns" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">All returns</Link></p> : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}
